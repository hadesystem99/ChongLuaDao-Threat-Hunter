'use client';

import React, { useState } from 'react';
import { Play, Pause, RotateCw, Download, Copy, Check, ShieldAlert, FileSpreadsheet, FileCode, Database } from 'lucide-react';
import { ScannedUrlItem } from '@/lib/types';

interface ScanControlsProps {
  items: ScannedUrlItem[];
  isScanning: boolean;
  isPaused: boolean;
  onStartScan: () => void;
  onPauseScan: () => void;
  onResumeScan: () => void;
  onResetScan: () => void;
  onRescanErrorsOnly: () => void;
  onSaveToDatabase?: () => void;
  isSavingDb?: boolean;
}

export const ScanControls: React.FC<ScanControlsProps> = ({
  items,
  isScanning,
  isPaused,
  onStartScan,
  onPauseScan,
  onResumeScan,
  onResetScan,
  onRescanErrorsOnly,
  onSaveToDatabase,
  isSavingDb = false,
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const hasItems = items.length > 0;
  const hasErrors = items.some(i => i.status === 'error' || i.overallVerdict === 'error');
  const maliciousUrls = items.filter(i => i.overallVerdict === 'malicious').map(i => i.url);

  const exportCsv = () => {
    if (!hasItems) return;

    const headers = [
      'Record_ID',
      'URL',
      'Domain',
      'Date',
      'Overall_Verdict',
      'VT_Malicious',
      'VT_Suspicious',
      'VT_Harmless',
      'VT_Total_Engines',
      'VT_ChongLuaDao_Flag',
      'VT_Report_URL',
      'URLScan_Malicious',
      'URLScan_Score',
      'URLScan_IP',
      'URLScan_Country',
      'URLScan_Report_URL',
    ];

    const rows = items.map(item => [
      item.rawId || '',
      `"${item.url.replace(/"/g, '""')}"`,
      `"${item.domain}"`,
      item.date || '',
      item.overallVerdict,
      item.virustotal?.malicious ?? '',
      item.virustotal?.suspicious ?? '',
      item.virustotal?.harmless ?? '',
      item.virustotal?.total ?? '',
      item.virustotal?.chongluadaoDetected ? 'YES' : 'NO',
      item.virustotal?.permalink || '',
      item.urlscan?.malicious ? 'YES' : 'NO',
      item.urlscan?.score ?? '',
      item.urlscan?.ip || '',
      item.urlscan?.country || '',
      item.urlscan?.reportUrl || '',
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `threat-hunt-results-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    if (!hasItems) return;
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `threat-hunt-results-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      alert('Không thể sao chép vào bộ nhớ tạm.');
    }
  };

  return (
    <div className="card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
      {/* Primary Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        {!isScanning && (
          <button
            onClick={onStartScan}
            disabled={!hasItems}
            className="btn btn-primary"
            style={{ padding: '10px 22px', fontSize: '0.9rem' }}
          >
            <Play size={16} fill="white" />
            <span>Bắt đầu quét ({items.length} URLs)</span>
          </button>
        )}

        {isScanning && !isPaused && (
          <button
            onClick={onPauseScan}
            className="btn btn-warning"
            style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white' }}
          >
            <Pause size={16} />
            <span>Tạm dừng</span>
          </button>
        )}

        {isScanning && isPaused && (
          <button
            onClick={onResumeScan}
            className="btn btn-primary"
          >
            <Play size={16} />
            <span>Tiếp tục quét</span>
          </button>
        )}

        {hasErrors && !isScanning && (
          <button
            onClick={onRescanErrorsOnly}
            className="btn btn-outline btn-sm"
            style={{ color: '#fbbf24', borderColor: 'rgba(245, 158, 11, 0.4)' }}
          >
            <RotateCw size={14} />
            <span>Quét lại URL lỗi</span>
          </button>
        )}

        {!isScanning && items.some(i => i.status === 'done') && (
          <button
            onClick={onResetScan}
            className="btn btn-outline btn-sm"
          >
            <RotateCw size={14} />
            <span>Quét lại tất cả</span>
          </button>
        )}
      </div>

      {/* Export & Copy Tools */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {onSaveToDatabase && (
          <button
            onClick={onSaveToDatabase}
            disabled={!hasItems || isSavingDb}
            className="btn btn-sm"
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: 'white',
              border: '1px solid rgba(52, 211, 153, 0.3)',
            }}
            title="Lưu toàn bộ kết quả quét hiện tại vào cơ sở dữ liệu Supabase"
          >
            <Database size={14} />
            <span>{isSavingDb ? 'Đang lưu Supabase...' : 'Lưu vào Database'}</span>
          </button>
        )}

        <button
          onClick={exportCsv}
          disabled={!hasItems}
          className="btn btn-outline btn-sm"
          title="Xuất kết quả ra file Excel CSV"
        >
          <FileSpreadsheet size={14} color="#10b981" />
          <span>Xuất CSV</span>
        </button>

        <button
          onClick={exportJson}
          disabled={!hasItems}
          className="btn btn-outline btn-sm"
          title="Xuất file JSON chi tiết đầy đủ"
        >
          <FileCode size={14} color="#38bdf8" />
          <span>Xuất JSON</span>
        </button>

        {maliciousUrls.length > 0 && (
          <button
            onClick={() => copyToClipboard(maliciousUrls.join('\n'), 'malicious')}
            className="btn btn-sm"
            style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: '#f87171' }}
            title="Sao chép các URL độc hại để đưa vào danh sách chặn hoặc gửi báo cáo"
          >
            {copiedType === 'malicious' ? <Check size={14} /> : <ShieldAlert size={14} />}
            <span>Copy {maliciousUrls.length} link độc hại</span>
          </button>
        )}

        <button
          onClick={() => copyToClipboard(items.map(i => i.url).join('\n'), 'all')}
          disabled={!hasItems}
          className="btn btn-outline btn-sm"
          title="Sao chép toàn bộ danh sách URL"
        >
          {copiedType === 'all' ? <Check size={14} /> : <Copy size={14} />}
          <span>Copy tất cả link</span>
        </button>
      </div>
    </div>
  );
};
