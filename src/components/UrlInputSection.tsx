'use client';

import React, { useState } from 'react';
import { Clipboard, FileText, Trash2, Sparkles, Check, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { ScannedUrlItem } from '@/lib/types';
import { parseUrlsFromText } from '@/lib/url-parser';

interface UrlInputSectionProps {
  onParsedUrls: (items: ScannedUrlItem[]) => void;
  isScanning: boolean;
  totalParsed: number;
}

const SAMPLE_INPUT = `63817	
http://x49ap-xrg-v1zg-18txy-30-09-2026-hh.pages.dev/
CREATED	10/16/2026	

63816	
http://gfvsa-9y2-ntxb-xik1p-30-09-2026-hh.pages.dev/
CREATED	10/16/2026	

63815	
https://sp18ct-nelva-biz-torik-zumex.pages.dev/
CREATED	10/16/2026	

63814	
https://sp10ct10-gunvek-biz-qureva-pelko.pages.dev/
CREATED	10/16/2026	

63813	
https://qorzami-kxt-zelquro-p8t3hq91.pages.dev/
CREATED	10/16/2026	

63812	
http://berquni-kxt-qorfeta-p8t2fc63.pages.dev/
CREATED	10/16/2026	

63811	
http://ip7gs-njt-zwea-0re7c-30-09-2026-hh.pages.dev/
CREATED	10/16/2026`;

export const UrlInputSection: React.FC<UrlInputSectionProps> = ({
  onParsedUrls,
  isScanning,
  totalParsed,
}) => {
  const [inputText, setInputText] = useState('');
  const [deduplicate, setDeduplicate] = useState(true);
  const [copiedSample, setCopiedSample] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const handleTextChange = (text: string, dedup = deduplicate) => {
    setInputText(text);
    const parsed = parseUrlsFromText(text, dedup);
    onParsedUrls(parsed);
  };

  const handleLoadSample = () => {
    handleTextChange(SAMPLE_INPUT);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  const handlePasteClipboard = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        handleTextChange(clipText);
      }
    } catch (err) {
      alert('Trình duyệt cần quyền truy cập clipboard hoặc bạn có thể bấm Ctrl + V vào khung nhập liệu.');
    }
  };

  const handleClear = () => {
    setInputText('');
    onParsedUrls([]);
  };

  const toggleDedup = () => {
    const nextVal = !deduplicate;
    setDeduplicate(nextVal);
    handleTextChange(inputText, nextVal);
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: collapsed ? 0 : '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="btn btn-outline btn-sm"
            style={{ padding: '3px 6px', border: 'none', background: 'transparent' }}
            title={collapsed ? 'Mở rộng' : 'Thu nhỏ'}
          >
            {collapsed ? <ChevronDown size={16} color="#94a3b8" /> : <ChevronUp size={16} color="#94a3b8" />}
          </button>
          <FileText size={18} color="#38bdf8" />
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f1f5f9' }}>
            Dán dữ liệu thô (Logs / Bảng / Danh sách URL)
          </h2>
          {totalParsed > 0 && (
            <span className="badge badge-info animate-pulse-slow">
              ✨ Đã trích xuất {totalParsed} URLs
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={toggleDedup}
            className={`btn btn-sm ${deduplicate ? 'btn-outline' : 'btn-outline'}`}
            style={{ fontSize: '0.75rem', borderColor: deduplicate ? '#38bdf8' : 'var(--border)' }}
            title="Tự động lọc bỏ các URL trùng lặp trong dữ liệu"
          >
            <Filter size={13} color={deduplicate ? '#38bdf8' : '#94a3b8'} />
            <span>Lọc trùng lặp: {deduplicate ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSample}
            disabled={isScanning}
            className="btn btn-outline btn-sm"
            style={{ fontSize: '0.75rem' }}
          >
            {copiedSample ? <Check size={13} color="#34d399" /> : <Sparkles size={13} color="#fbbf24" />}
            <span>Dán mẫu của bạn (7 URLs)</span>
          </button>

          <button
            type="button"
            onClick={handlePasteClipboard}
            disabled={isScanning}
            className="btn btn-outline btn-sm"
            style={{ fontSize: '0.75rem' }}
          >
            <Clipboard size={13} />
            <span>Dán từ Clipboard</span>
          </button>

          {inputText && (
            <button
              type="button"
              onClick={handleClear}
              disabled={isScanning}
              className="btn btn-outline btn-sm"
              style={{ fontSize: '0.75rem', color: '#f87171' }}
              title="Xóa trắng toàn bộ nội dung"
            >
              <Trash2 size={13} />
              <span>Xóa</span>
            </button>
          )}
        </div>
      </div>

      {!collapsed && (<>
      <div style={{ position: 'relative' }}>
        <textarea
          className="textarea font-mono"
          rows={4}
          disabled={isScanning}
          placeholder="Dán dữ liệu thô vào đây... Ví dụ:
63817	
http://x49ap-xrg-v1zg-18txy-30-09-2026-hh.pages.dev/
CREATED	10/16/2026	

63816	
http://gfvsa-9y2-ntxb-xik1p-30-09-2026-hh.pages.dev/
CREATED	10/16/2026"
          value={inputText}
          onChange={(e) => handleTextChange(e.target.value)}
          style={{
            lineHeight: 1.5,
            fontSize: '0.82rem',
            resize: 'vertical',
            fontFamily: 'JetBrains Mono, monospace',
          }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8' }}>
        <span>Hỗ trợ: Bảng sao chép từ Excel/Google Sheets, chuỗi URL phân tách bằng dòng trống, log Chống Lừa Đảo.</span>
        <span>{inputText ? `${inputText.length} ký tự` : 'Sẵn sàng nhận dữ liệu'}</span>
      </div>
      </>)}
    </div>
  );
};
