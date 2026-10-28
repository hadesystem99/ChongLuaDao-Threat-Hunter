'use client';

import React, { useState } from 'react';
import { 
  Copy, 
  Check, 
  Search, 
  Eye, 
  RotateCw, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle,
  Globe
} from 'lucide-react';
import { ScannedUrlItem, OverallVerdict } from '@/lib/types';

interface ResultsTableProps {
  items: ScannedUrlItem[];
  onSelectDetail: (item: ScannedUrlItem) => void;
  onRescanSingle: (item: ScannedUrlItem) => void;
}

export const ResultsTable: React.FC<ResultsTableProps> = ({
  items,
  onSelectDetail,
  onRescanSingle,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVerdict, setFilterVerdict] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hoveredImg, setHoveredImg] = useState<string | null>(null);

  const handleCopy = async (url: string, id: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.rawId && item.rawId.includes(searchQuery));

    if (!matchesSearch) return false;

    if (filterVerdict === 'all') return true;
    if (filterVerdict === 'malicious') return item.overallVerdict === 'malicious';
    if (filterVerdict === 'suspicious') return item.overallVerdict === 'suspicious';
    if (filterVerdict === 'clean') return item.overallVerdict === 'clean';
    if (filterVerdict === 'error') return item.overallVerdict === 'error' || item.status === 'error';
    if (filterVerdict === 'pending') return item.overallVerdict === 'pending' || item.status === 'idle';

    return true;
  });

  const getVerdictBadge = (verdict: OverallVerdict, status: string) => {
    if (status === 'scanning') {
      return (
        <span className="badge badge-info animate-pulse-slow">
          <RotateCw size={12} className="animate-spin" />
          Đang quét...
        </span>
      );
    }

    switch (verdict) {
      case 'malicious':
        return (
          <span className="badge badge-danger">
            <ShieldAlert size={12} />
            Độc hại (Phishing / Malware)
          </span>
        );
      case 'suspicious':
        return (
          <span className="badge badge-warning">
            <AlertTriangle size={12} />
            Nghi vấn
          </span>
        );
      case 'clean':
        return (
          <span className="badge badge-success">
            <ShieldCheck size={12} />
            An toàn
          </span>
        );
      case 'error':
        return (
          <span className="badge badge-danger" style={{ background: 'rgba(239, 68, 68, 0.08)' }}>
            Lỗi kết nối
          </span>
        );
      default:
        return (
          <span className="badge badge-neutral">
            Chờ quét
          </span>
        );
    }
  };

  if (items.length === 0) {
    return (
      <div className="card" style={{ padding: '48px 20px', textAlign: 'center', color: '#94a3b8' }}>
        <Globe size={42} color="#334155" style={{ margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: '#cbd5e1' }}>Chưa có danh sách URL nào</h3>
        <p style={{ fontSize: '0.85rem', marginTop: '6px', maxWidth: '440px', margin: '6px auto 0' }}>
          Hãy dán nội dung chứa URL vào khung phía trên hoặc bấm vào &quot;Dán mẫu của bạn (7 URLs)&quot; để bắt đầu trải nghiệm ngay.
        </p>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
      {/* Search and Filters toolbar */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        background: 'rgba(15, 23, 42, 0.6)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setFilterVerdict('all')}
            className={`btn btn-sm ${filterVerdict === 'all' ? 'btn-primary' : 'btn-outline'}`}
          >
            Tất cả ({items.length})
          </button>
          <button
            onClick={() => setFilterVerdict('malicious')}
            className={`btn btn-sm ${filterVerdict === 'malicious' ? 'btn-danger' : 'btn-outline'}`}
            style={{ color: filterVerdict === 'malicious' ? 'white' : '#f87171' }}
          >
            Độc hại ({items.filter(i => i.overallVerdict === 'malicious').length})
          </button>
          <button
            onClick={() => setFilterVerdict('suspicious')}
            className={`btn btn-sm ${filterVerdict === 'suspicious' ? 'btn-primary' : 'btn-outline'}`}
            style={{ color: filterVerdict === 'suspicious' ? 'white' : '#fbbf24' }}
          >
            Nghi vấn ({items.filter(i => i.overallVerdict === 'suspicious').length})
          </button>
          <button
            onClick={() => setFilterVerdict('clean')}
            className={`btn btn-sm ${filterVerdict === 'clean' ? 'btn-primary' : 'btn-outline'}`}
            style={{ color: filterVerdict === 'clean' ? 'white' : '#34d399' }}
          >
            An toàn ({items.filter(i => i.overallVerdict === 'clean').length})
          </button>
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative', minWidth: '240px' }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            type="text"
            className="input"
            placeholder="Lọc theo URL, tên miền hoặc ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '32px', fontSize: '0.8rem', padding: '7px 12px 7px 32px' }}
          />
        </div>
      </div>

      {/* Table Element */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border)', color: '#94a3b8', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <th style={{ padding: '12px 16px', width: '60px' }}># / ID</th>
              <th style={{ padding: '12px 16px' }}>URL &amp; Tên miền</th>
              <th style={{ padding: '12px 16px', minWidth: '190px' }}>VirusTotal</th>
              <th style={{ padding: '12px 16px', minWidth: '190px' }}>urlscan.io</th>
              <th style={{ padding: '12px 16px', minWidth: '150px' }}>Kết luận chung</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', minWidth: '120px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item, idx) => {
              const vt = item.virustotal;
              const us = item.urlscan;

              return (
                <tr
                  key={item.id}
                  style={{
                    borderBottom: '1px solid var(--border-subtle)',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  {/* # / ID */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                    <div className="font-mono" style={{ fontWeight: 600, color: '#cbd5e1' }}>
                      {item.rawId || `#${idx + 1}`}
                    </div>
                    {item.date && (
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                        {item.date}
                      </div>
                    )}
                  </td>

                  {/* URL */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top', maxWidth: '340px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span className="badge badge-neutral font-mono" style={{ fontSize: '0.72rem' }}>
                        {item.domain}
                      </span>
                      <button
                        onClick={() => handleCopy(item.url, item.id)}
                        className="btn btn-outline"
                        style={{ padding: '2px 5px', border: 'none', background: 'transparent' }}
                        title="Sao chép URL"
                      >
                        {copiedId === item.id ? <Check size={13} color="#34d399" /> : <Copy size={13} color="#64748b" />}
                      </button>
                    </div>
                  </td>

                  {/* VirusTotal Column */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                    {!vt || vt.status === 'idle' ? (
                      <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>Chưa tra cứu</span>
                    ) : vt.status === 'scanning' ? (
                      <span className="badge badge-info" style={{ fontSize: '0.72rem' }}>Đang tra cứu VT...</span>
                    ) : vt.status === 'not_found' ? (
                      <div>
                        <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>Chưa có trong VT</span>
                        {vt.permalink && (
                          <div style={{ marginTop: '4px' }}>
                            <a
                              href={vt.permalink}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: '0.7rem', color: '#38bdf8', textDecoration: 'none' }}
                            >
                              Gửi phân tích VT ↗
                            </a>
                          </div>
                        )}
                      </div>
                    ) : vt.status === 'error' ? (
                      <span className="badge badge-danger" style={{ fontSize: '0.72rem' }}>
                        Lỗi VT: {vt.error?.slice(0, 25)}...
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className={`badge ${vt.malicious > 0 ? 'badge-danger' : vt.suspicious > 0 ? 'badge-warning' : 'badge-success'}`}>
                            {vt.malicious > 0
                              ? `🔴 ${vt.malicious}/${vt.total} Độc hại`
                              : vt.suspicious > 0
                              ? `🟡 ${vt.suspicious}/${vt.total} Nghi vấn`
                              : `🟢 0/${vt.total} Sạch`}
                          </span>

                          {vt.chongluadaoDetected && (
                            <span className="badge badge-danger" style={{ background: '#7f1d1d', borderColor: '#ef4444' }} title="Chống Lừa Đảo đã định danh URL này">
                              🛡️ CLĐ Cảnh báo
                            </span>
                          )}
                        </div>

                        {vt.permalink && (
                          <a
                            href={vt.permalink}
                            target="_blank"
                            rel="noreferrer"
                            style={{ fontSize: '0.7rem', color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px' }}
                          >
                            Xem báo cáo VirusTotal ↗
                          </a>
                        )}
                      </div>
                    )}
                  </td>

                  {/* urlscan.io Column */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                    {!us || us.status === 'idle' ? (
                      <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>Chưa tra cứu</span>
                    ) : us.status === 'scanning' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span className="badge badge-info animate-pulse-slow" style={{ fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <RotateCw size={11} className="animate-spin" />
                          Đang quét...
                        </span>
                        <span style={{ fontSize: '0.68rem', color: '#64748b' }}>⏱ Chờ ~60 giây</span>
                      </div>
                    ) : us.status === 'not_found' ? (
                      <div>
                        <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>Chưa có scan</span>
                        {us.reportUrl && (
                          <div style={{ marginTop: '4px' }}>
                            <a
                              href={us.reportUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: '0.7rem', color: '#38bdf8', textDecoration: 'none' }}
                            >
                              Tìm trên urlscan ↗
                            </a>
                          </div>
                        )}
                      </div>
                    ) : us.status === 'error' ? (
                      <span className="badge badge-danger" style={{ fontSize: '0.72rem' }}>
                        Lỗi urlscan
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {/* Badge verdict - dùng verdictLabel thay vì chỉ boolean */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {(() => {
                            const label = (us.verdictLabel || '').toLowerCase();
                            const isMalicious = us.malicious || us.urlscanMalicious;
                            const isPotential = label.includes('potentially') || (isMalicious && label.includes('potentially'));

                            if (isMalicious && !isPotential) {
                              return <span className="badge badge-danger">🔴 Malicious</span>;
                            } else if (isPotential || (isMalicious)) {
                              return (
                                <span className="badge" style={{ background: 'rgba(249,115,22,0.15)', borderColor: '#f97316', color: '#fb923c', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 8px', borderRadius: '4px', border: '1px solid' }}>
                                  ⚠️ {label.includes('potentially') ? 'Potentially Malicious' : 'Suspicious'}
                                </span>
                              );
                            } else if ((us.score || 0) > 0) {
                              return <span className="badge badge-warning">🟡 Score: {us.score}</span>;
                            } else {
                              return <span className="badge badge-success">🟢 Clean</span>;
                            }
                          })()}
                        </div>

                        {/* Ảnh preview inline */}
                        {us.screenshot && (
                          <div
                            style={{ position: 'relative', display: 'inline-block' }}
                            onMouseEnter={() => setHoveredImg(us.screenshot!)}
                            onMouseLeave={() => setHoveredImg(null)}
                          >
                            <a href={us.reportUrl || '#'} target="_blank" rel="noreferrer" style={{ display: 'block' }}>
                              <img
                                src={us.screenshot}
                                alt="URLScan screenshot"
                                style={{
                                  width: '120px',
                                  height: '72px',
                                  objectFit: 'cover',
                                  borderRadius: '4px',
                                  border: `1px solid ${(us.malicious || us.urlscanMalicious) ? '#ef4444' : 'var(--border)'}`,
                                  display: 'block',
                                  cursor: 'pointer',
                                  transition: 'opacity 0.2s',
                                }}
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                              />
                            </a>
                            {hoveredImg === us.screenshot && (
                              <div style={{
                                position: 'fixed',
                                zIndex: 9999,
                                pointerEvents: 'none',
                                transform: 'translate(-50%, -110%)',
                                left: '50%',
                                top: '50%',
                                background: '#0f172a',
                                border: '2px solid var(--border)',
                                borderRadius: '8px',
                                padding: '4px',
                                boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
                              }}>
                                <img
                                  src={us.screenshot}
                                  alt="Preview lớn"
                                  style={{ width: '480px', height: '300px', objectFit: 'cover', borderRadius: '6px', display: 'block' }}
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {us.reportUrl && (
                          <a
                            href={us.reportUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ fontSize: '0.7rem', color: '#38bdf8', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px' }}
                          >
                            Xem báo cáo urlscan ↗
                          </a>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Kết luận chung */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top' }}>
                    {getVerdictBadge(item.overallVerdict, item.status)}
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top', textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                      <button
                        onClick={() => onSelectDetail(item)}
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                        title="Xem chi tiết các engine quét"
                      >
                        <Eye size={13} />
                        Chi tiết
                      </button>
                      <button
                        onClick={() => onRescanSingle(item)}
                        disabled={item.status === 'scanning'}
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                        title="Quét lại URL này"
                      >
                        <RotateCw size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
