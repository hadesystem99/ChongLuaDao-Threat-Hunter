'use client';

import React from 'react';
import { ShieldAlert, AlertTriangle, ShieldCheck, HelpCircle, Layers, Activity } from 'lucide-react';
import { ScanStats } from '@/lib/types';

interface StatsBarProps {
  stats: ScanStats;
  isScanning: boolean;
  throttleCountdown?: number | null;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  stats,
  isScanning,
  throttleCountdown,
}) => {
  const percent = stats.total > 0 ? Math.round((stats.scanned / stats.total) * 100) : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '14px',
      }}>
        {/* Tổng số */}
        <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'rgba(56, 189, 248, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#38bdf8',
          }}>
            <Layers size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Tổng số URL
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f8fafc', lineHeight: 1.2 }}>
              {stats.total}
            </div>
          </div>
        </div>

        {/* Độc hại */}
        <div className="card" style={{
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          borderColor: stats.malicious > 0 ? 'var(--danger-border)' : 'var(--border)',
          background: stats.malicious > 0 ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-card)',
        }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'var(--danger-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ef4444',
          }}>
            <ShieldAlert size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#f87171', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
              Độc hại (Malicious)
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ef4444', lineHeight: 1.2 }}>
              {stats.malicious}
            </div>
          </div>
        </div>

        {/* Nghi vấn */}
        <div className="card" style={{
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          borderColor: stats.suspicious > 0 ? 'var(--warning-border)' : 'var(--border)',
          background: stats.suspicious > 0 ? 'rgba(245, 158, 11, 0.05)' : 'var(--bg-card)',
        }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'var(--warning-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#f59e0b',
          }}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
              Nghi vấn (Suspicious)
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f59e0b', lineHeight: 1.2 }}>
              {stats.suspicious}
            </div>
          </div>
        </div>

        {/* An toàn */}
        <div className="card" style={{
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: stats.clean > 0 ? 'rgba(16, 185, 129, 0.04)' : 'var(--bg-card)',
        }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'var(--success-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#10b981',
          }}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
              An toàn (Clean)
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981', lineHeight: 1.2 }}>
              {stats.clean}
            </div>
          </div>
        </div>

        {/* Lỗi / Chưa quét */}
        <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'rgba(255, 255, 255, 0.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#94a3b8',
          }}>
            <HelpCircle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Lỗi / Chưa rõ
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#cbd5e1', lineHeight: 1.2 }}>
              {stats.errors}
            </div>
          </div>
        </div>
      </div>

      {/* Tiến độ quét Bar */}
      {stats.total > 0 && (
        <div className="card" style={{ padding: '12px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={15} color={isScanning ? '#38bdf8' : '#94a3b8'} className={isScanning ? 'animate-pulse-slow' : ''} />
              <span style={{ fontWeight: 600, color: '#f1f5f9' }}>
                {isScanning ? 'Đang thực hiện quét phân tích...' : stats.scanned === stats.total ? 'Đã quét xong toàn bộ URL' : 'Sẵn sàng quét'}
              </span>
              {throttleCountdown !== null && throttleCountdown !== undefined && throttleCountdown > 0 && (
                <span className="badge badge-warning" style={{ fontSize: '0.72rem' }}>
                  ⏳ Nghỉ an toàn: còn {throttleCountdown}s
                </span>
              )}
            </div>
            <span className="font-mono" style={{ color: '#38bdf8', fontWeight: 700 }}>
              {stats.scanned} / {stats.total} ({percent}%)
            </span>
          </div>

          <div style={{
            width: '100%',
            height: '8px',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            borderRadius: '999px',
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${percent}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 50%, #34d399 100%)',
              borderRadius: '999px',
              transition: 'width 0.4s ease-out',
            }} />
          </div>
        </div>
      )}
    </div>
  );
};
