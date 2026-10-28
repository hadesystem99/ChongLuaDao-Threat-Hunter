'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  Copy, 
  Check, 
  Search, 
  Eye, 
  RotateCw, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle,
  Globe,
  ArrowDown,
  ArrowUp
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
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVerdict, setFilterVerdict] = useState<string>('all');
  const [hoveredImg, setHoveredImg] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Quản lý danh sách ID các URL đã được sao chép (giữ nguyên dấu tích)
  const [copiedIds, setCopiedIds] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem('cld_copied_url_ids');
        if (saved) return new Set(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
    return new Set();
  });

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
  };

  const handleCopy = async (url: string, id: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch {
      // ignore
    }

    setCopiedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      try {
        sessionStorage.setItem('cld_copied_url_ids', JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearCopiedMarks = () => {
    setCopiedIds(new Set());
    try {
      sessionStorage.removeItem('cld_copied_url_ids');
    } catch {
      // ignore
    }
  };

  // Map vị trí index gốc của từng item để đảm bảo thứ tự fallback ổn định
  const originalIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((item, index) => {
      map.set(item.id, index);
    });
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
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
      if (filterVerdict === 'http400') {
        const us = item.urlscan;
        return us && (us.errorCode === 400 || us.httpStatus === 400 || (us.error && us.error.includes('400')));
      }

      return true;
    });
  }, [items, searchQuery, filterVerdict]);

  // Sắp xếp theo ID, mặc định giảm dần (desc)
  const sortedAndFilteredItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      const rawA = a.rawId?.trim() ?? '';
      const rawB = b.rawId?.trim() ?? '';

      let diff = 0;

      if (rawA !== '' && rawB !== '') {
        const numA = Number(rawA);
        const numB = Number(rawB);
        if (!isNaN(numA) && !isNaN(numB)) {
          diff = numA - numB;
        } else {
          diff = rawA.localeCompare(rawB, undefined, { numeric: true, sensitivity: 'base' });
        }
      } else if (rawA !== '' && rawB === '') {
        return -1; // Item có ID luôn ưu tiên hiển thị trước
      } else if (rawA === '' && rawB !== '') {
        return 1;
      } else {
        const idxA = originalIndexMap.get(a.id) ?? 0;
        const idxB = originalIndexMap.get(b.id) ?? 0;
        diff = idxA - idxB;
      }

      return sortOrder === 'asc' ? diff : -diff;
    });
  }, [filteredItems, sortOrder, originalIndexMap]);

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
    <div className="card" style={{ padding: '0', overflow: 'hidden', position: 'relative' }}>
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
          <button
            onClick={() => setFilterVerdict('http400')}
            className={`btn btn-sm ${filterVerdict === 'http400' ? 'btn-warning' : 'btn-outline'}`}
            style={{ color: filterVerdict === 'http400' ? 'white' : '#f59e0b' }}
          >
            HTTP 400 ({items.filter(i => i.urlscan?.errorCode === 400 || i.urlscan?.httpStatus === 400 || (i.urlscan?.error && i.urlscan?.error.includes('400'))).length})
          </button>
        </div>

        {/* Toolbar bên phải: Đã sao chép counter & Nút sắp xếp ID & Tìm kiếm */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {copiedIds.size > 0 && (
            <button
              onClick={clearCopiedMarks}
              className="btn btn-sm btn-outline"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.74rem',
                color: '#34d399',
                borderColor: 'rgba(52, 211, 153, 0.35)',
                background: 'rgba(52, 211, 153, 0.08)',
              }}
              title="Nhấn để xóa dấu tích đã sao chép"
            >
              <Check size={13} color="#34d399" />
              <span>Đã copy {copiedIds.size}/{items.length} (Xóa dấu)</span>
            </button>
          )}

          <button
            onClick={toggleSortOrder}
            className="btn btn-sm btn-outline"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.78rem',
              borderColor: 'rgba(56, 189, 248, 0.35)',
              background: 'rgba(56, 189, 248, 0.08)',
              color: '#38bdf8',
            }}
            title="Đổi thứ tự sắp xếp theo ID (Giảm dần / Tăng dần)"
          >
            {sortOrder === 'desc' ? (
              <ArrowDown size={14} color="#38bdf8" />
            ) : (
              <ArrowUp size={14} color="#38bdf8" />
            )}
            <span>
              Sắp xếp ID: <strong style={{ color: '#38bdf8' }}>{sortOrder === 'desc' ? 'Giảm dần ↓' : 'Tăng dần ↑'}</strong>
            </span>
          </button>

          {/* Search Input */}
          <div style={{ position: 'relative', minWidth: '220px' }}>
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
      </div>

      {/* Table Element */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ background: 'rgba(255, 255, 255, 0.02)', borderBottom: '1px solid var(--border)', color: '#94a3b8', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              <th 
                onClick={toggleSortOrder}
                style={{ 
                  padding: '12px 16px', 
                  minWidth: '120px',
                  cursor: 'pointer',
                  userSelect: 'none',
                  transition: 'background 0.2s',
                }}
                title={`Sắp xếp theo ID (Hiện tại: ${sortOrder === 'desc' ? 'Giảm dần' : 'Tăng dần'} - Nhấn để đổi)`}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(56, 189, 248, 0.08)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span># / ID</span>
                  <span 
                    style={{ 
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: 'rgba(56, 189, 248, 0.15)',
                      color: '#38bdf8',
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      letterSpacing: '0',
                    }}
                  >
                    {sortOrder === 'desc' ? (
                      <>
                        <ArrowDown size={11} />
                        <span>Giảm dần</span>
                      </>
                    ) : (
                      <>
                        <ArrowUp size={11} />
                        <span>Tăng dần</span>
                      </>
                    )}
                  </span>
                </div>
              </th>
              <th style={{ padding: '12px 16px' }}>URL &amp; Tên miền (Bấm để copy)</th>
              <th style={{ padding: '12px 16px', minWidth: '190px' }}>VirusTotal</th>
              <th style={{ padding: '12px 16px', minWidth: '190px' }}>urlscan.io</th>
              <th style={{ padding: '12px 16px', minWidth: '150px' }}>Kết luận chung</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', minWidth: '120px' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {sortedAndFilteredItems.map((item, idx) => {
              const vt = item.virustotal;
              const us = item.urlscan;
              const isCopied = copiedIds.has(item.id);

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
                      {item.rawId || `#${(originalIndexMap.get(item.id) ?? idx) + 1}`}
                    </div>
                    {item.date && (
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                        {item.date}
                      </div>
                    )}
                  </td>

                  {/* URL - Bấm vào link/tên miền là copy luôn và dấu tích giữ nguyên */}
                  <td style={{ padding: '14px 16px', verticalAlign: 'top', maxWidth: '340px' }}>
                    <div
                      onClick={() => handleCopy(item.url, item.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        background: isCopied ? 'rgba(52, 211, 153, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                        border: `1px solid ${isCopied ? 'rgba(52, 211, 153, 0.45)' : 'var(--border)'}`,
                        transition: 'all 0.15s ease',
                        userSelect: 'none',
                      }}
                      title={isCopied ? `Đã sao chép: ${item.url} (Bấm để copy lại)` : `Bấm để sao chép URL: ${item.url}`}
                      onMouseEnter={(e) => {
                        if (!isCopied) {
                          e.currentTarget.style.borderColor = '#38bdf8';
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.08)';
                        } else {
                          e.currentTarget.style.background = 'rgba(52, 211, 153, 0.18)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isCopied) {
                          e.currentTarget.style.borderColor = 'var(--border)';
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                        } else {
                          e.currentTarget.style.background = 'rgba(52, 211, 153, 0.12)';
                        }
                      }}
                    >
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '0.74rem',
                          color: isCopied ? '#34d399' : '#cbd5e1',
                          fontWeight: isCopied ? 600 : 400,
                          wordBreak: 'break-all',
                        }}
                      >
                        {item.domain}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                        {isCopied ? (
                          <Check size={14} color="#34d399" />
                        ) : (
                          <Copy size={13} color="#64748b" />
                        )}
                      </span>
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
                      (() => {
                        const is400 = 
                          us.errorCode === 400 || 
                          us.httpStatus === 400 || 
                          us.error?.includes('400') || 
                          us.error?.toLowerCase().includes('dns error') ||
                          us.error?.toLowerCase().includes('could not resolve');

                        if (is400) {
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              <span 
                                className="badge" 
                                style={{ 
                                  background: 'rgba(245, 158, 11, 0.15)', 
                                  borderColor: '#f59e0b', 
                                  color: '#fbbf24', 
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  width: 'fit-content',
                                }}
                                title={us.errorDetail || "HTTP 400 Bad Request: DNS Error - Could not resolve domain"}
                              >
                                ⚠️ HTTP 400 Error
                              </span>
                              <span 
                                style={{ 
                                  fontSize: '0.7rem', 
                                  color: '#94a3b8',
                                  lineHeight: '1.25',
                                }}
                                title={us.errorDetail || us.error}
                              >
                                DNS Error - Could not resolve domain
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span className="badge badge-danger" style={{ fontSize: '0.72rem' }}>
                              Lỗi urlscan
                            </span>
                            {us.error && (
                              <span style={{ fontSize: '0.68rem', color: '#f87171', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={us.error}>
                                {us.error}
                              </span>
                            )}
                          </div>
                        );
                      })()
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
                            } else if (us.httpStatus === 400) {
                              return <span className="badge badge-warning" style={{ background: 'rgba(245, 158, 11, 0.15)', borderColor: '#f59e0b', color: '#fbbf24' }}>⚠️ HTTP 400 Error</span>;
                            } else if ((us.score || 0) > 0) {
                              return <span className="badge badge-warning">🟡 Score: {us.score}</span>;
                            } else {
                              return <span className="badge badge-success">🟢 Clean</span>;
                            }
                          })()}
                        </div>

                        {/* Ảnh preview inline thumbnail */}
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

      {/* Floating Screenshot Preview gắn trực tiếp vào document.body qua React Portal: 
          Đảm bảo 100% căn chính xác ở giữa màn hình (viewport), không bị ảnh hưởng bởi backdrop-filter/overflow của thẻ cha */}
      {mounted && hoveredImg && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            padding: '20px',
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          <div
            style={{
              background: '#0d1527',
              border: '2px solid rgba(56, 189, 248, 0.55)',
              borderRadius: '14px',
              padding: '14px',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.95), 0 0 35px rgba(56, 189, 248, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              maxWidth: 'min(92vw, 760px)',
              maxHeight: 'min(85vh, 540px)',
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
                padding: '0 4px',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                🔍 Ảnh chụp màn hình website (urlscan.io)
              </span>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                Di chuột ra ngoài để đóng
              </span>
            </div>

            <img
              src={hoveredImg}
              alt="Preview website screenshot"
              style={{
                maxWidth: 'min(88vw, 730px)',
                maxHeight: 'min(75vh, 460px)',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                borderRadius: '8px',
                display: 'block',
                background: '#020617',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
