'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { UrlInputSection } from '@/components/UrlInputSection';
import { StatsBar } from '@/components/StatsBar';
import { ScanControls } from '@/components/ScanControls';
import { ResultsTable } from '@/components/ResultsTable';
import { SettingsModal } from '@/components/SettingsModal';
import { UrlDetailModal } from '@/components/UrlDetailModal';
import { ScrollToTopButton } from '@/components/ScrollToTopButton';
import { ScannedUrlItem, ApiSettings, ScanStats, VirusTotalData, URLScanData, OverallVerdict } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

const DEFAULT_SETTINGS: ApiSettings = {
  virustotalApiKey: '',
  urlscanApiKey: '',
  urlscanVisibility: 'public',
  delayBetweenRequestsMs: 15000, // 15 giây an toàn cho Free tier 4 req/min của VirusTotal
  concurrency: 4,
  autoSubmitUrlscan: false,
  autoSubmitVirusTotal: false,
};

export default function Home() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ScannedUrlItem[]>([]);
  const [settings, setSettings] = useState<ApiSettings>(DEFAULT_SETTINGS);
  const [isScanning, setIsScanning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [throttleCountdown, setThrottleCountdown] = useState<number | null>(null);
  const [isSavingDb, setIsSavingDb] = useState(false);

  const [selectedDetailItem, setSelectedDetailItem] = useState<ScannedUrlItem | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Refs for tracking loop state across renders
  const isScanningRef = useRef(false);
  const isPausedRef = useRef(false);
  const itemsRef = useRef<ScannedUrlItem[]>([]);
  itemsRef.current = items;

  // Bắt buộc đăng nhập: chưa có phiên Supabase thì chuyển sang /login
  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [authLoading, user, router]);

  // Tải cấu hình: ưu tiên Supabase (theo tài khoản), lỗi/không có thì dùng bản lưu trên trình duyệt
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      let loaded: Partial<ApiSettings> | null = null;
      try {
        const { data } = await supabase
          .from('user_settings')
          .select('settings')
          .eq('user_id', user.id)
          .maybeSingle();
        if (data?.settings && Object.keys(data.settings).length) loaded = data.settings;
      } catch {
        // bảng chưa tạo hoặc lỗi mạng → dùng localStorage
      }
      if (!loaded) {
        try {
          const saved = localStorage.getItem('cld_threat_hunter_settings');
          if (saved) loaded = JSON.parse(saved);
        } catch {
          // ignore
        }
      }
      if (loaded && !cancelled) setSettings({ ...DEFAULT_SETTINGS, ...loaded });
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const saveSettings = async (newSettings: ApiSettings) => {
    setSettings(newSettings);
    try {
      localStorage.setItem('cld_threat_hunter_settings', JSON.stringify(newSettings));
    } catch {
      // ignore
    }
    if (!user) return;
    const { error } = await supabase.from('user_settings').upsert({
      user_id: user.id,
      settings: newSettings,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      alert('Không lưu được cấu hình lên Supabase: ' + error.message + '. Hãy chạy lại file supabase/schema.sql (bảng user_settings). Cấu hình vẫn được giữ trên trình duyệt này.');
    }
  };

  const handleParsedUrls = (newItems: ScannedUrlItem[]) => {
    setItems(newItems);
  };

  // Giới hạn VirusTotal dùng chung cho mọi luồng: mỗi request VT cách nhau delayBetweenRequestsMs.
  // urlscan không bị chặn bởi giới hạn này nên các luồng vẫn chạy song song.
  const nextVtAtRef = useRef(0);
  const waitVtSlot = async () => {
    const slot = Math.max(Date.now(), nextVtAtRef.current);
    nextVtAtRef.current = slot + settings.delayBetweenRequestsMs;
    let remaining = slot - Date.now();
    while (remaining > 0) {
      setThrottleCountdown(Math.ceil(remaining / 1000));
      await new Promise((r) => setTimeout(r, Math.min(500, remaining)));
      remaining = slot - Date.now();
    }
    setThrottleCountdown(null);
  };

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const vtError = (error: string): VirusTotalData => ({
    status: 'error', malicious: 0, suspicious: 0, harmless: 0, undetected: 0, total: 0, error,
  });

  // Tra cứu VirusTotal cho 1 URL (có điều tiết 4 req/phút)
  const runVirusTotal = async (item: ScannedUrlItem): Promise<VirusTotalData> => {
    try {
      await waitVtSlot();
      const vtRes = await fetch('/api/scan/virustotal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: item.url,
          apiKey: settings.virustotalApiKey,
          autoSubmit: settings.autoSubmitVirusTotal,
        }),
      });
      const vtJson = await vtRes.json();
      return vtRes.ok ? vtJson : vtError(vtJson.error || 'Lỗi tra cứu VirusTotal');
    } catch (e: any) {
      return vtError(e.message || 'Mất kết nối VirusTotal');
    }
  };

  // urlscan: submit rồi poll từng lần (mỗi request ngắn, tránh timeout serverless)
  const runUrlscan = async (item: ScannedUrlItem): Promise<URLScanData> => {
    try {
      const post = async (payload: Record<string, unknown>) => {
        const res = await fetch('/api/scan/urlscan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: settings.urlscanApiKey, ...payload }),
        });
        return { ok: res.ok, json: await res.json() };
      };

      const sub = await post({ action: 'submit', url: item.url, visibility: settings.urlscanVisibility });
      if (!sub.ok) {
        const is400 = sub.json.errorCode === 400 || sub.json.error?.includes('400') || sub.json.error?.includes('DNS Error');
        return { 
          status: 'error', 
          malicious: false, 
          error: sub.json.error || 'Lỗi tra cứu urlscan.io',
          errorCode: is400 ? 400 : undefined,
          errorDetail: sub.json.errorDetail || sub.json.errorMessage,
        };
      }
      if (sub.json.status !== 'submitted') return sub.json; // not_found (chưa có API key)

      // urlscan trả 404 đến khi scan xong; chờ ~6s rồi poll mỗi 3s, tối đa ~2 phút
      let data: URLScanData = { ...sub.json, status: 'not_found' };
      await sleep(6000);
      for (let i = 0; i < 40; i++) {
        const r = await post({ action: 'result', uuid: sub.json.uuid });
        if (r.ok && r.json.status !== 'scanning') {
          data = r.json;
          break;
        }
        await sleep(3000);
      }
      return data;
    } catch (e: any) {
      return { status: 'error', malicious: false, error: e.message || 'Mất kết nối urlscan.io' };
    }
  };

  // Tổng hợp kết luận chung (Overall Verdict)
  const buildResult = (item: ScannedUrlItem, vtData: VirusTotalData, urlscanData: URLScanData): ScannedUrlItem => {
    let overallVerdict: OverallVerdict = 'unknown';

    // urlscan "potentially malicious" → suspicious, urlscan.malicious = true → malicious
    const usVerdictLabel = (urlscanData.verdictLabel || '').toLowerCase();
    const usIsMalicious = urlscanData.malicious || (urlscanData as any).urlscanMalicious;
    const usIsPotentiallyMalicious = usIsMalicious && usVerdictLabel.includes('potentially');

    const isMalicious =
      (vtData.status === 'success' && vtData.malicious > 0) ||
      (urlscanData.status === 'success' && usIsMalicious && !usIsPotentiallyMalicious);

    const isSuspicious =
      (vtData.status === 'success' && vtData.suspicious > 0) ||
      (urlscanData.status === 'success' && usIsPotentiallyMalicious) ||
      (urlscanData.status === 'success' && !usIsMalicious && (urlscanData.score || 0) > 40);

    const isClean =
      (vtData.status === 'success' && vtData.malicious === 0 && vtData.suspicious === 0) ||
      (urlscanData.status === 'success' && !usIsMalicious && (urlscanData.score || 0) <= 40);

    const isError = vtData.status === 'error' && urlscanData.status === 'error';

    if (isMalicious) overallVerdict = 'malicious';
    else if (isSuspicious) overallVerdict = 'suspicious';
    else if (isClean) overallVerdict = 'clean';
    else if (isError) overallVerdict = 'error';

    return {
      ...item,
      status: isError ? 'error' : 'done',
      virustotal: vtData,
      urlscan: urlscanData,
      overallVerdict,
      scannedAt: new Date().toISOString(),
    };
  };

  // Tra cứu 1 URL cụ thể (dùng cho quét lại từng dòng): VT và urlscan chạy song song
  const scanSingleUrl = async (item: ScannedUrlItem): Promise<ScannedUrlItem> => {
    const [vtData, urlscanData] = await Promise.all([runVirusTotal(item), runUrlscan(item)]);
    return buildResult(item, vtData, urlscanData);
  };

  // Xử lý quét từng item trong hàng đợi
  const startScan = async () => {
    if (items.length === 0) return;

    if (!settings.virustotalApiKey) {
      setIsSettingsOpen(true);
      alert('Vui lòng nhập VirusTotal API Key trước khi quét. Bạn có thể đăng ký tài khoản miễn phí tại virustotal.com');
      return;
    }

    setIsScanning(true);
    setIsPaused(false);
    isScanningRef.current = true;
    isPausedRef.current = false;

    const currentList = [...itemsRef.current];
    nextVtAtRef.current = 0;

    // Hai hàng đợi độc lập: urlscan chạy nhiều luồng, VirusTotal chạy tuần tự theo giới hạn 4 req/phút.
    // Nhờ vậy urlscan không phải chờ lượt VT; dòng nào đủ cả 2 kết quả thì chốt kết luận.
    const pending = currentList
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => it.status !== 'done'); // đã quét xong thì bỏ qua
    const partial = new Map<number, { vt?: VirusTotalData; us?: URLScanData }>();

    setItems((prev) =>
      prev.map((item, idx) => (pending.some((p) => p.i === idx) ? { ...item, status: 'scanning' } : item))
    );

    const report = (i: number, part: { vt?: VirusTotalData; us?: URLScanData }) => {
      const cur = { ...partial.get(i), ...part };
      partial.set(i, cur);
      setItems((prev) =>
        prev.map((item, idx) => {
          if (idx !== i) return item;
          if (cur.vt && cur.us) return buildResult(item, cur.vt, cur.us);
          return { ...item, ...(cur.vt && { virustotal: cur.vt }), ...(cur.us && { urlscan: cur.us }) };
        })
      );
    };

    const makeWorker = (queue: typeof pending, run: (it: ScannedUrlItem) => Promise<VirusTotalData | URLScanData>, key: 'vt' | 'us') => {
      let cursor = 0;
      return async () => {
        while (isScanningRef.current) {
          while (isPausedRef.current && isScanningRef.current) await sleep(400);
          if (!isScanningRef.current) break;
          const next = queue[cursor++];
          if (!next) break;
          report(next.i, { [key]: await run(next.it) });
        }
      };
    };

    const usWorkers = Math.max(4, Math.min(settings.concurrency || 1, 8));
    await Promise.all([
      makeWorker(pending, runVirusTotal, 'vt')(),
      ...Array.from({ length: usWorkers }, ((w) => () => w())(makeWorker(pending, runUrlscan, 'us'))),
    ]);

    setIsScanning(false);
    isScanningRef.current = false;
    setThrottleCountdown(null);
  };

  const pauseScan = () => {
    setIsPaused(true);
    isPausedRef.current = true;
  };

  const resumeScan = () => {
    setIsPaused(false);
    isPausedRef.current = false;
  };

  const resetScan = () => {
    setIsScanning(false);
    setIsPaused(false);
    isScanningRef.current = false;
    isPausedRef.current = false;
    setThrottleCountdown(null);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'idle',
        virustotal: undefined,
        urlscan: undefined,
        overallVerdict: 'pending',
      }))
    );
  };

  const rescanErrorsOnly = async () => {
    setItems((prev) =>
      prev.map((item) =>
        item.status === 'error' || item.overallVerdict === 'error'
          ? { ...item, status: 'idle', overallVerdict: 'pending' }
          : item
      )
    );
    setTimeout(() => {
      startScan();
    }, 100);
  };

  const rescanSingle = async (targetItem: ScannedUrlItem) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === targetItem.id ? { ...item, status: 'scanning' } : item
      )
    );

    const updated = await scanSingleUrl(targetItem);

    setItems((prev) =>
      prev.map((item) => (item.id === targetItem.id ? updated : item))
    );
  };

  // Tính toán số liệu thống kê
  const stats: ScanStats = {
    total: items.length,
    scanned: items.filter((i) => i.status === 'done' || i.status === 'error').length,
    malicious: items.filter((i) => i.overallVerdict === 'malicious').length,
    suspicious: items.filter((i) => i.overallVerdict === 'suspicious').length,
    clean: items.filter((i) => i.overallVerdict === 'clean').length,
    errors: items.filter((i) => i.overallVerdict === 'error' || i.status === 'error').length,
  };

  const handleSaveToSupabase = async () => {
    if (!user) {
      if (confirm('Bạn cần đăng nhập để lưu kết quả vào cơ sở dữ liệu Supabase. Chuyển đến trang đăng nhập ngay?')) {
        router.push('/login');
      }
      return;
    }

    const itemsToSave = items.filter((i) => i.status === 'done' || i.overallVerdict !== 'pending');
    if (itemsToSave.length === 0) {
      alert('Chưa có kết quả quét nào để lưu. Hãy bấm "Bắt đầu quét" trước.');
      return;
    }

    setIsSavingDb(true);
    try {
      const records = itemsToSave.map((item) => ({
        user_id: user.id,
        raw_id: item.rawId || null,
        url: item.url,
        domain: item.domain,
        date: item.date || null,
        overall_verdict: item.overallVerdict,
        virustotal_data: item.virustotal || null,
        urlscan_data: item.urlscan || null,
        scanned_at: item.scannedAt || new Date().toISOString(),
      }));

      const { error } = await supabase.from('scan_history').insert(records);
      if (error) {
        alert('Lỗi lưu Supabase: ' + (error.message || 'Hãy đảm bảo bạn đã tạo bảng scan_history theo file supabase/schema.sql'));
      } else {
        alert(`✓ Đã lưu thành công ${records.length} bản ghi quét vào Supabase Database!`);
      }
    } catch (e: any) {
      alert('Lỗi: ' + (e.message || 'Không thể Lưu vào Database.'));
    } finally {
      setIsSavingDb(false);
    }
  };

  // Chưa xác định/không có phiên đăng nhập: không render giao diện chính
  if (authLoading || !user) {
    return (
      <main className="app-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: '#94a3b8', fontSize: '0.9rem' }}>
        Đang kiểm tra đăng nhập...

    </main>
    );
  }

  return (
    <main className="app-container">
      {/* Header */}
      <Header
        settings={settings}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Input Section */}
      <UrlInputSection
        onParsedUrls={handleParsedUrls}
        isScanning={isScanning}
        totalParsed={items.length}
      />

      {/* Stats Bar */}
      <StatsBar
        stats={stats}
        isScanning={isScanning}
        throttleCountdown={throttleCountdown}
      />

      {/* Scan Controls & Export */}
      <ScanControls
        items={items}
        isScanning={isScanning}
        isPaused={isPaused}
        onStartScan={startScan}
        onPauseScan={pauseScan}
        onResumeScan={resumeScan}
        onResetScan={resetScan}
        onRescanErrorsOnly={rescanErrorsOnly}
        onSaveToDatabase={handleSaveToSupabase}
        isSavingDb={isSavingDb}
      />

      {/* Results Table */}
      <ResultsTable
        items={items}
        onSelectDetail={(item) => setSelectedDetailItem(item)}
        onRescanSingle={rescanSingle}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={saveSettings}
      />

      {/* URL Detail Modal */}
      <UrlDetailModal
        item={selectedDetailItem}
        onClose={() => setSelectedDetailItem(null)}
      />

      {/* Button cuộn lên đầu trang */}
      <ScrollToTopButton />
    </main>
  );
}
