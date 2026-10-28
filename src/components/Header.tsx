'use client';

import React from 'react';
import Link from 'next/link';
import { Shield, Radio, Key, User, LogOut, LogIn, Database } from 'lucide-react';
import { ApiSettings } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';

interface HeaderProps {
  settings: ApiSettings;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onOpenSettings,
}) => {
  const { user, signOut, isConfigured } = useAuth();

  return (
    <header className="card" style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          width: '46px',
          height: '46px',
          borderRadius: '12px',
          background: 'linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 16px rgba(14, 165, 233, 0.4)',
          position: 'relative'
        }}>
          <Shield size={26} color="#ffffff" />
          <Radio size={14} color="#38bdf8" style={{ position: 'absolute', top: '6px', right: '6px' }} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc' }}>
              CHỐNG LỪA ĐẢO <span style={{ color: '#38bdf8' }}>THREAT HUNTER</span>
            </h1>
          </div>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '2px' }}>
            <strong style={{ color: '#e2e8f0' }}>Hades Security</strong>
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        {/* Action buttons */}
        <button
          onClick={onOpenSettings}
          className="btn btn-primary btn-sm"
          style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', border: '1px solid rgba(255, 255, 255, 0.15)' }}
        >
          <Key size={15} color="#38bdf8" />
          <span>Cấu hình</span>
        </button>

        {/* User Account / Login Button */}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '6px', borderLeft: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="badge badge-success" style={{ fontSize: '0.75rem', padding: '4px 8px' }}>
                <User size={12} />
                <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.email}
                </span>
              </span>
            </div>
            <button
              onClick={() => signOut()}
              className="btn btn-outline btn-sm"
              title="Đăng xuất khỏi hệ thống"
              style={{ padding: '5px 8px' }}
            >
              <LogOut size={13} color="#f87171" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="btn btn-sm"
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: 'white',
              border: '1px solid rgba(52, 211, 153, 0.3)',
            }}
          >
            <LogIn size={14} />
            <span>Đăng nhập</span>
          </Link>
        )}
      </div>
    </header>
  );
};
