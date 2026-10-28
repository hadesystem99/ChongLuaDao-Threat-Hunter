'use client';

import React from 'react';
import { X, Cloud, Terminal, CheckCircle2, ExternalLink } from 'lucide-react';

interface VercelGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VercelGuideModal: React.FC<VercelGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Cloud size={22} color="#38bdf8" />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>
              Hướng dẫn Deploy lên Vercel trong 2 phút
            </h2>
          </div>
          <button onClick={onClose} className="btn btn-outline btn-sm" style={{ padding: '6px', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '0.86rem', color: '#cbd5e1', lineHeight: 1.6 }}>
          <p>
            Dự án này được tối ưu sẵn 100% cho <strong>Vercel Serverless Functions</strong> và Next.js App Router, giúp bạn không bị lỗi CORS khi gọi trực tiếp API của VirusTotal và urlscan.io.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Bước 1 */}
            <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#38bdf8', marginBottom: '6px' }}>
                <span style={{ background: '#0284c7', color: 'white', width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>1</span>
                Đẩy mã nguồn lên GitHub / GitLab
              </div>
              <pre className="font-mono" style={{ background: '#000', padding: '10px', borderRadius: '6px', fontSize: '0.78rem', color: '#94a3b8', overflowX: 'auto', marginTop: '6px' }}>
                git init{'\n'}
                git add .{'\n'}
                git commit -m &quot;feat: init ChongLuaDao Threat Hunter&quot;{'\n'}
                git branch -M main{'\n'}
                git remote add origin https://github.com/your-username/repo-name.git{'\n'}
                git push -u origin main
              </pre>
            </div>

            {/* Bước 2 */}
            <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#38bdf8', marginBottom: '6px' }}>
                <span style={{ background: '#0284c7', color: 'white', width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>2</span>
                Tạo Project mới trên Vercel
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Truy cập <a href="https://vercel.com/new" target="_blank" rel="noreferrer" style={{ color: '#38bdf8' }}>vercel.com/new</a>, bấm <strong>Import</strong> repository vừa tạo. Vercel sẽ tự động phát hiện framework Next.js mà không cần cấu hình gì thêm.
              </p>
            </div>

            {/* Bước 3 */}
            <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#38bdf8', marginBottom: '6px' }}>
                <span style={{ background: '#0284c7', color: 'white', width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>3</span>
                (Tùy chọn) Cấu hình Biến môi trường trên Vercel
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '8px' }}>
                Nếu bạn muốn cấu hình sẵn API Key cho toàn bộ người dùng website, hãy thêm 2 biến sau trong mục <strong>Environment Variables</strong> trên Vercel:
              </p>
              <ul style={{ listStyleType: 'disc', paddingLeft: '20px', fontSize: '0.8rem', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li><code className="font-mono" style={{ color: '#38bdf8' }}>VIRUSTOTAL_API_KEY</code>: Key từ VirusTotal API v3</li>
                <li><code className="font-mono" style={{ color: '#38bdf8' }}>URLSCAN_API_KEY</code>: Key từ urlscan.io (tùy chọn)</li>
              </ul>
              <p style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '6px' }}>
                * Nếu không điền biến môi trường trên Vercel, người dùng vẫn có thể nhập API Key trực tiếp trong nút &quot;Cấu hình&quot; trên giao diện web.
              </p>
            </div>

            {/* Bước 4 */}
            <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#10b981' }}>
                <CheckCircle2 size={18} color="#10b981" />
                Bấm nút Deploy!
              </div>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
                Chỉ sau 30-45 giây, bạn sẽ có một đường link website chạy thực tế dạng <code className="font-mono" style={{ color: '#34d399' }}>https://ten-du-an.vercel.app</code> hoàn toàn miễn phí.
              </p>
            </div>
          </div>
        </div>

        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'flex-end',
        }}>
          <button onClick={onClose} className="btn btn-primary">
            Đã hiểu, quay lại ứng dụng
          </button>
        </div>
      </div>
    </div>
  );
};
