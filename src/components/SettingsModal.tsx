'use client';

import React, { useState } from 'react';
import { X, Key, Eye, EyeOff, CheckCircle2, AlertTriangle, ExternalLink, Zap, ShieldAlert } from 'lucide-react';
import { ApiSettings } from '@/lib/types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ApiSettings;
  onSave: (newSettings: ApiSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [formData, setFormData] = useState<ApiSettings>(settings);
  const [showVtKey, setShowVtKey] = useState(false);
  const [showUrlscanKey, setShowUrlscanKey] = useState(false);

  const [testingVt, setTestingVt] = useState(false);
  const [vtTestResult, setVtTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [testingUrlscan, setTestingUrlscan] = useState(false);
  const [urlscanTestResult, setUrlscanTestResult] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleTestVt = async () => {
    if (!formData.virustotalApiKey) {
      setVtTestResult({ success: false, message: 'Vui lòng nhập API Key trước khi kiểm tra' });
      return;
    }
    setTestingVt(true);
    setVtTestResult(null);
    try {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: 'virustotal', apiKey: formData.virustotalApiKey }),
      });
      const data = await res.json();
      setVtTestResult({
        success: data.success,
        message: data.message || data.error || 'Lỗi kiểm tra',
      });
    } catch (e: any) {
      setVtTestResult({ success: false, message: e.message || 'Lỗi mạng khi kiểm tra' });
    } finally {
      setTestingVt(false);
    }
  };

  const handleTestUrlscan = async () => {
    if (!formData.urlscanApiKey) {
      setUrlscanTestResult({ success: false, message: 'Vui lòng nhập API Key trước khi kiểm tra' });
      return;
    }
    setTestingUrlscan(true);
    setUrlscanTestResult(null);
    try {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: 'urlscan', apiKey: formData.urlscanApiKey }),
      });
      const data = await res.json();
      setUrlscanTestResult({
        success: data.success,
        message: data.message || data.error || 'Lỗi kiểm tra',
      });
    } catch (e: any) {
      setUrlscanTestResult({ success: false, message: e.message || 'Lỗi mạng khi kiểm tra' });
    } finally {
      setTestingUrlscan(false);
    }
  };

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  const setFreeTierPreset = () => {
    setFormData(prev => ({
      ...prev,
      delayBetweenRequestsMs: 15000,
      concurrency: 1,
    }));
  };

  const setFastPreset = () => {
    setFormData(prev => ({
      ...prev,
      delayBetweenRequestsMs: 500,
      concurrency: 2,
    }));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Key size={20} color="#38bdf8" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Cấu hình & Tốc độ quét</h2>
          </div>
          <button
            onClick={onClose}
            className="btn btn-outline btn-sm"
            style={{ padding: '6px', borderRadius: '50%' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Note về lưu trữ an toàn */}
          <div style={{
            background: 'rgba(6, 182, 212, 0.08)',
            border: '1px solid rgba(6, 182, 212, 0.25)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            fontSize: '0.82rem',
            color: '#cbd5e1',
            lineHeight: 1.5,
          }}>
            🔒 <strong>Bảo mật:</strong> Cấu hình được lưu theo tài khoản của bạn trên Supabase (chỉ bạn đọc được nhờ RLS) và có bản dự phòng trên trình duyệt. API Key chỉ được chuyển tới endpoint máy chủ để tránh lỗi CORS khi truy vấn VirusTotal / urlscan.io. Bạn cũng có thể thiết lập trực tiếp biến môi trường <code className="font-mono">VIRUSTOTAL_API_KEY</code> trên Vercel.
          </div>

          {/* VirusTotal API Key */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f1f5f9' }}>
                VirusTotal API Key <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <a
                href="https://www.virustotal.com/gui/user/join"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                Lấy key miễn phí tại VirusTotal <ExternalLink size={12} />
              </a>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <input
                  type={showVtKey ? 'text' : 'password'}
                  className="input font-mono"
                  placeholder="Nhập 64 ký tự hex của VirusTotal API Key..."
                  value={formData.virustotalApiKey}
                  onChange={(e) => setFormData({ ...formData, virustotalApiKey: e.target.value.trim() })}
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowVtKey(!showVtKey)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {showVtKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleTestVt}
                disabled={testingVt || !formData.virustotalApiKey}
                style={{ whiteSpace: 'nowrap' }}
              >
                {testingVt ? 'Đang kiểm tra...' : 'Kiểm tra key'}
              </button>
            </div>
            {vtTestResult && (
              <div style={{
                fontSize: '0.78rem',
                color: vtTestResult.success ? '#34d399' : '#f87171',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginTop: '4px',
              }}>
                {vtTestResult.success ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                <span>{vtTestResult.message}</span>
              </div>
            )}
          </div>

          {/* urlscan.io API Key */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f1f5f9' }}>
                urlscan.io API Key <span style={{ color: '#94a3b8', fontWeight: 400 }}>(Tùy chọn)</span>
              </label>
              <a
                href="https://urlscan.io/user/signup"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                Lấy key tại urlscan.io <ExternalLink size={12} />
              </a>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <input
                  type={showUrlscanKey ? 'text' : 'password'}
                  className="input font-mono"
                  placeholder="Nhập API Key urlscan.io (bỏ trống nếu dùng Public Search)..."
                  value={formData.urlscanApiKey}
                  onChange={(e) => setFormData({ ...formData, urlscanApiKey: e.target.value.trim() })}
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowUrlscanKey(!showUrlscanKey)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {showUrlscanKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleTestUrlscan}
                disabled={testingUrlscan || !formData.urlscanApiKey}
                style={{ whiteSpace: 'nowrap' }}
              >
                {testingUrlscan ? 'Đang kiểm tra...' : 'Kiểm tra key'}
              </button>
            </div>
            {urlscanTestResult && (
              <div style={{
                fontSize: '0.78rem',
                color: urlscanTestResult.success ? '#34d399' : '#f87171',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginTop: '4px',
              }}>
                {urlscanTestResult.success ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                <span>{urlscanTestResult.message}</span>
              </div>
            )}

            {/* Visibility của scan urlscan */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
              <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Chế độ hiển thị kết quả scan:</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {(['public', 'unlisted', 'private'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setFormData({ ...formData, urlscanVisibility: v })}
                    className={`btn btn-sm ${formData.urlscanVisibility === v ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <p style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px' }}>
              public: ai cũng thấy · unlisted: chỉ người có link / nhà nghiên cứu · private: chỉ bạn.
            </p>
          </div>

          {/* Rate Limit Presets & Delay */}
          <div style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f1f5f9' }}>Điều tiết tốc độ quét (Rate Limiting)</span>
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>
                  Tài khoản VirusTotal miễn phí bị giới hạn <strong>4 requests / phút</strong> (cần nghỉ ~15 giây).
                </p>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  onClick={setFreeTierPreset}
                  className="btn btn-outline btn-sm"
                  style={{ fontSize: '0.72rem', borderColor: formData.delayBetweenRequestsMs >= 15000 ? '#38bdf8' : 'var(--border)' }}
                >
                  <ShieldAlert size={12} color="#fbbf24" />
                  VT Free (15s)
                </button>
                <button
                  type="button"
                  onClick={setFastPreset}
                  className="btn btn-outline btn-sm"
                  style={{ fontSize: '0.72rem', borderColor: formData.delayBetweenRequestsMs < 5000 ? '#38bdf8' : 'var(--border)' }}
                >
                  <Zap size={12} color="#38bdf8" />
                  Nhanh (0.5s)
                </button>
              </div>
            </div>

            {/* Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '6px' }}>
                <span>Thời gian nghỉ giữa các URL:</span>
                <span className="font-mono" style={{ color: '#38bdf8', fontWeight: 600 }}>
                  {(formData.delayBetweenRequestsMs / 1000).toFixed(1)} giây
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="20000"
                step="1000"
                value={formData.delayBetweenRequestsMs}
                onChange={(e) => setFormData({ ...formData, delayBetweenRequestsMs: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer' }}
              />
            </div>

            {/* Concurrency */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Số luồng song song:</span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[1, 2, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setFormData({ ...formData, concurrency: num })}
                    className={`btn btn-sm ${formData.concurrency === num ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    {num} luồng
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '10px',
        }}>
          <button onClick={onClose} className="btn btn-outline">
            Hủy
          </button>
          <button onClick={handleSave} className="btn btn-primary">
            Lưu cài đặt
          </button>
        </div>
      </div>
    </div>
  );
};
