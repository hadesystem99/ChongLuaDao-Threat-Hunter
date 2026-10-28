'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Mail, Lock, AlertCircle, CheckCircle2, Database, HelpCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { user, signIn, isConfigured } = useAuth();

  // Đã đăng nhập thì vào thẳng trang chính
  useEffect(() => {
    if (user) router.replace('/');
  }, [user, router]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal cấu hình Supabase nhanh nếu chưa set env
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customKey, setCustomKey] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isConfigured) {
      setErrorMsg('Chưa cấu hình Supabase URL và Anon Key. Bấm vào "Cấu hình Supabase" bên dưới để thiết lập.');
      return;
    }

    if (!email || !password) {
      setErrorMsg('Vui lòng điền đầy đủ email và mật khẩu.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await signIn(email, password);
      if (error) {
        setErrorMsg(error.message || 'Email hoặc mật khẩu không chính xác.');
      } else {
        setSuccessMsg('Đăng nhập thành công! Đang chuyển hướng...');
        setTimeout(() => router.push('/'), 800);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCustomSupabase = () => {
    if (!customUrl || !customKey) {
      alert('Vui lòng nhập cả Supabase URL và Anon Key');
      return;
    }
    localStorage.setItem('supabase_custom_url', customUrl.trim());
    localStorage.setItem('supabase_custom_key', customKey.trim());
    setShowConfigModal(false);
    window.location.reload();
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      zIndex: 1,
    }}>
      <div className="card" style={{
        maxWidth: '450px',
        width: '100%',
        padding: '36px 30px',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.7)',
        border: '1px solid rgba(56, 189, 248, 0.2)',
      }}>
        {/* Logo & Tiêu đề */}
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #0ea5e9 0%, #0369a1 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(14, 165, 233, 0.5)',
            marginBottom: '12px',
          }}>
            <Shield size={28} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
            Chống Lừa Đảo Threat Hunter
          </h1>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '4px' }}>
            Đăng nhập để tiếp tục
          </p>
        </div>

        {/* Cảnh báo cấu hình Supabase */}
        {!isConfigured && (
          <div style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: 'var(--radius-md)',
            padding: '12px',
            fontSize: '0.8rem',
            color: '#fbbf24',
            marginBottom: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              <Database size={15} />
              Cơ sở dữ liệu Supabase chưa kết nối
            </div>
            <p style={{ fontSize: '0.74rem', color: '#cbd5e1', lineHeight: 1.4 }}>
              Bạn có thể nhập URL và Anon Key của dự án Supabase để kích hoạt tính năng đăng nhập.
            </p>
            <button
              type="button"
              onClick={() => setShowConfigModal(true)}
              className="btn btn-outline btn-sm"
              style={{ alignSelf: 'flex-start', marginTop: '4px', borderColor: '#fbbf24', color: '#fbbf24', fontSize: '0.72rem' }}
            >
              Nhập cấu hình Supabase ngay ⚙️
            </button>
          </div>
        )}

        {/* Thông báo lỗi / thành công */}
        {errorMsg && (
          <div style={{
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger-border)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            fontSize: '0.8rem',
            color: '#f87171',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div style={{
            background: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            fontSize: '0.8rem',
            color: '#34d399',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#e2e8f0', marginBottom: '6px' }}>
              Địa chỉ Email
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="email"
                required
                className="input"
                placeholder="name@threat-hunter.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '38px' }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#e2e8f0' }}>
                Mật khẩu
              </label>
              {(
                <Link
                  href="/forgot-password"
                  style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'none' }}
                >
                  Quên mật khẩu?
                </Link>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="password"
                required
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '38px' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', marginTop: '6px', fontSize: '0.9rem' }}
          >
            {loading ? 'Đang xử lý...' : 'Đăng nhập'}
          </button>
        </form>

      </div>

      {/* Modal nhập Supabase Config nhanh */}
      {showConfigModal && (
        <div className="modal-overlay" onClick={() => setShowConfigModal(false)}>
          <div className="modal-content" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                <Database size={18} color="#38bdf8" />
                Cấu hình thông số Supabase
              </div>
            </div>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Lấy thông tin từ mục <strong>Project Settings &gt; API</strong> trong bảng điều khiển Supabase của bạn.
              </p>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#f1f5f9', display: 'block', marginBottom: '4px' }}>
                  Project URL
                </label>
                <input
                  type="text"
                  className="input font-mono"
                  placeholder="https://xyzcompany.supabase.co"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#f1f5f9', display: 'block', marginBottom: '4px' }}>
                  Anon Public Key
                </label>
                <input
                  type="password"
                  className="input font-mono"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={customKey}
                  onChange={(e) => setCustomKey(e.target.value)}
                />
              </div>
            </div>
            <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => setShowConfigModal(false)} className="btn btn-outline btn-sm">
                Đóng
              </button>
              <button onClick={handleSaveCustomSupabase} className="btn btn-primary btn-sm">
                Lưu cấu hình
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
