'use client';

import React, { useState } from 'react';
import { X, ExternalLink, ShieldAlert, ShieldCheck, Copy, Check, Server, Globe, ImageIcon, FileCode } from 'lucide-react';
import { ScannedUrlItem } from '@/lib/types';

interface UrlDetailModalProps {
  item: ScannedUrlItem | null;
  onClose: () => void;
}

export const UrlDetailModal: React.FC<UrlDetailModalProps> = ({ item, onClose }) => {
  const [activeTab, setActiveTab] = useState<'vt' | 'urlscan' | 'json'>('vt');
  const [copied, setCopied] = useState(false);

  if (!item) return null;

  const vt = item.virustotal;
  const us = item.urlscan;

  // Filter engines that detected malicious or suspicious
  const detectedEngines: { name: string; category: string; result: string | null }[] = [];
  const cleanEngines: { name: string; category: string; result: string | null }[] = [];

  if (vt?.engines) {
    for (const [name, eng] of Object.entries(vt.engines)) {
      if (eng.category === 'malicious' || eng.category === 'suspicious') {
        detectedEngines.push({ name, category: eng.category, result: eng.result });
      } else {
        cleanEngines.push({ name, category: eng.category, result: eng.result });
      }
    }
  }

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(item, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="badge badge-info font-mono">{item.rawId ? `ID: ${item.rawId}` : 'Chi tiết URL'}</span>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
                Phân tích chuyên sâu mối đe dọa
              </h2>
            </div>
            <p className="font-mono" style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px', wordBreak: 'break-all' }}>
              {item.url}
            </p>
          </div>
          <button onClick={onClose} className="btn btn-outline btn-sm" style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          padding: '0 24px',
          background: 'rgba(0, 0, 0, 0.2)',
        }}>
          <button
            onClick={() => setActiveTab('vt')}
            style={{
              padding: '12px 16px',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'vt' ? '2px solid #38bdf8' : '2px solid transparent',
              color: activeTab === 'vt' ? '#38bdf8' : '#94a3b8',
              cursor: 'pointer',
            }}
          >
            🛡️ VirusTotal ({detectedEngines.length > 0 ? `${detectedEngines.length} Cảnh báo` : 'Dữ liệu'})
          </button>
          <button
            onClick={() => setActiveTab('urlscan')}
            style={{
              padding: '12px 16px',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'urlscan' ? '2px solid #38bdf8' : '2px solid transparent',
              color: activeTab === 'urlscan' ? '#38bdf8' : '#94a3b8',
              cursor: 'pointer',
            }}
          >
            🌐 urlscan.io ({us?.status === 'success' ? 'Đã phân tích' : 'Chưa có'})
          </button>
          <button
            onClick={() => setActiveTab('json')}
            style={{
              padding: '12px 16px',
              fontSize: '0.82rem',
              fontWeight: 600,
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'json' ? '2px solid #38bdf8' : '2px solid transparent',
              color: activeTab === 'json' ? '#38bdf8' : '#94a3b8',
              cursor: 'pointer',
              marginLeft: 'auto',
            }}
          >
            <FileCode size={14} style={{ display: 'inline', marginRight: '4px' }} />
            JSON Thô
          </button>
        </div>

        {/* Body Content */}
        <div style={{ padding: '24px', maxHeight: '60vh', overflowY: 'auto' }}>
          {/* TAB 1: VirusTotal */}
          {activeTab === 'vt' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {!vt || vt.status === 'idle' ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                  Chưa thực hiện tra cứu VirusTotal cho URL này.
                </div>
              ) : (
                <>
                  {/* Summary Stats */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                    gap: '10px',
                  }}>
                    <div className="card" style={{ padding: '10px 14px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#f87171' }}>ĐỘC HẠI</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ef4444' }}>{vt.malicious}</div>
                    </div>
                    <div className="card" style={{ padding: '10px 14px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#fbbf24' }}>NGHI VẤN</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#f59e0b' }}>{vt.suspicious}</div>
                    </div>
                    <div className="card" style={{ padding: '10px 14px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#34d399' }}>AN TOÀN</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#10b981' }}>{vt.harmless}</div>
                    </div>
                    <div className="card" style={{ padding: '10px 14px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>TỔNG SỐ HÃNG</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#f1f5f9' }}>{vt.total}</div>
                    </div>
                  </div>

                  {/* Highlight Chống Lừa Đảo */}
                  {vt.chongluadaoDetected ? (
                    <div style={{
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}>
                      <ShieldAlert size={24} color="#ef4444" />
                      <div>
                        <div style={{ fontWeight: 700, color: '#f87171' }}>Cảnh báo từ Chống Lừa Đảo (ChongLuaDao)</div>
                        <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                          Kết quả: <strong className="font-mono">{vt.chongluadaoResult || 'Phishing / Scam'}</strong>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* List of engines that flagged */}
                  <div>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '8px', color: '#f1f5f9' }}>
                      Các hãng an ninh cảnh báo ({detectedEngines.length}):
                    </h4>
                    {detectedEngines.length === 0 ? (
                      <p style={{ fontSize: '0.8rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.08)', padding: '10px 14px', borderRadius: 'var(--radius-md)' }}>
                        ✓ Không có hãng bảo mật nào phát hiện dấu hiệu độc hại trên VirusTotal.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '8px' }}>
                        {detectedEngines.map((eng) => (
                          <div
                            key={eng.name}
                            style={{
                              background: 'var(--bg-input)',
                              border: '1px solid var(--danger-border)',
                              borderRadius: 'var(--radius-sm)',
                              padding: '8px 12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px',
                            }}
                          >
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#f8fafc' }}>{eng.name}</span>
                            <span className="font-mono" style={{ fontSize: '0.72rem', color: '#f87171' }}>
                              {eng.result || eng.category}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* External Link */}
                  {vt.permalink && (
                    <div style={{ paddingTop: '8px' }}>
                      <a
                        href={vt.permalink}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                        style={{ display: 'inline-flex' }}
                      >
                        <span>Mở báo cáo đầy đủ trên VirusTotal</span>
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: urlscan.io */}
          {activeTab === 'urlscan' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {!us || us.status === 'idle' ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                  Chưa thực hiện tra cứu urlscan.io cho URL này.
                </div>
              ) : us.status === 'not_found' ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                  Chưa có bản ghi quét nào trên urlscan.io cho URL này.
                  {us.reportUrl && (
                    <div style={{ marginTop: '12px' }}>
                      <a href={us.reportUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                        Tìm kiếm trên urlscan.io ↗
                      </a>
                    </div>
                  )}
                </div>
              ) : us.status === 'error' ? (
                (() => {
                  const is400 = 
                    us.errorCode === 400 || 
                    us.httpStatus === 400 || 
                    us.error?.includes('400') || 
                    us.error?.toLowerCase().includes('dns error') ||
                    us.error?.toLowerCase().includes('could not resolve');

                  if (is400) {
                    return (
                      <div className="card" style={{ padding: '24px', background: 'rgba(245, 158, 11, 0.05)', borderColor: 'rgba(245, 158, 11, 0.35)', borderRadius: '10px' }}>
                        <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f59e0b', marginBottom: '6px' }}>
                          HTTP 400 Error
                        </h3>
                        <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#fbbf24', fontStyle: 'italic', marginBottom: '14px' }}>
                          DNS Error - Could not resolve domain
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: '1.6' }}>
                          <strong style={{ color: '#f8fafc' }}>Explanation</strong>
                          <p style={{ marginTop: '4px', color: '#94a3b8' }}>
                            {us.errorDetail || `The domain ${item.domain} could not be resolved to a valid IPv4/IPv6 address. We won't try to load it in the browser.`}
                          </p>
                        </div>
                        {us.reportUrl && (
                          <div style={{ marginTop: '16px' }}>
                            <a href={us.reportUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                              Xem trên urlscan.io ↗
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="card" style={{ padding: '20px', background: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.3)' }}>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#ef4444', marginBottom: '6px' }}>
                        Lỗi khi tra cứu urlscan.io
                      </h4>
                      <p style={{ fontSize: '0.82rem', color: '#f87171' }}>
                        {us.error || 'Không thể lấy thông tin từ urlscan.io'}
                      </p>
                    </div>
                  );
                })()
              ) : (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                    <div className="card" style={{ padding: '12px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>IP MÁY CHỦ</div>
                      <div className="font-mono" style={{ fontSize: '0.95rem', fontWeight: 600, color: '#38bdf8', marginTop: '2px' }}>
                        {us.ip || 'N/A'}
                      </div>
                    </div>
                    <div className="card" style={{ padding: '12px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>QUỐC GIA (GEOIP)</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#f1f5f9', marginTop: '2px' }}>
                        {us.country || 'N/A'}
                      </div>
                    </div>
                    <div className="card" style={{ padding: '12px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>NHÀ MẠNG (ASN)</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f1f5f9', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {us.asn || 'N/A'}
                      </div>
                    </div>
                    <div className="card" style={{ padding: '12px', background: 'var(--bg-input)' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>ĐIỂM NGUY HIỂM</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: us.malicious ? '#ef4444' : '#10b981', marginTop: '2px' }}>
                        {us.malicious ? 'Độc hại' : `Điểm: ${us.score ?? 0}`}
                      </div>
                    </div>
                  </div>

                  {/* Screenshot Preview */}
                  {us.screenshot && (
                    <div>
                      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '8px', color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <ImageIcon size={15} color="#38bdf8" />
                        Ảnh chụp trang web (Screenshot):
                      </h4>
                      <div style={{
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        border: '1px solid var(--border)',
                        background: '#000',
                      }}>
                        <img
                          src={us.screenshot}
                          alt={`Screenshot của ${item.url}`}
                          style={{ width: '100%', height: 'auto', maxHeight: '350px', objectFit: 'contain', display: 'block' }}
                        />
                      </div>
                    </div>
                  )}

                  {/* External Link */}
                  {us.reportUrl && (
                    <div style={{ paddingTop: '8px' }}>
                      <a
                        href={us.reportUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                        style={{ display: 'inline-flex' }}
                      >
                        <span>Mở báo cáo đầy đủ trên urlscan.io</span>
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 3: JSON */}
          {activeTab === 'json' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
                <button onClick={handleCopyJson} className="btn btn-outline btn-sm">
                  {copied ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                  <span>{copied ? 'Đã sao chép' : 'Sao chép JSON'}</span>
                </button>
              </div>
              <pre
                className="font-mono"
                style={{
                  background: 'var(--bg-input)',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.78rem',
                  color: '#94a3b8',
                  overflowX: 'auto',
                  border: '1px solid var(--border)',
                }}
              >
                {JSON.stringify(item, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'flex-end',
        }}>
          <button onClick={onClose} className="btn btn-primary">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
