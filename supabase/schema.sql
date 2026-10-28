-- ============================================================
-- HỆ THỐNG CHỐNG LỪA ĐẢO THREAT HUNTER - SUPABASE DATABASE SCHEMA
-- Hướng dẫn: Copy toàn bộ nội dung này và chạy trong SQL Editor
-- tại: https://supabase.com/dashboard/project/_/sql
-- File chạy lại nhiều lần được (idempotent).
--
-- TÀI KHOẢN ĐĂNG NHẬP
--   Thông tin đăng nhập (email + mật khẩu đã băm) do Supabase Auth lưu trong auth.users.
--   Ứng dụng KHÔNG có chức năng đăng ký. Quản trị viên tạo tài khoản tại:
--     Dashboard > Authentication > Users > Add user (tick "Auto Confirm User")
--   Để chặn người lạ tự đăng ký qua API, tắt đăng ký công khai tại:
--     Dashboard > Authentication > Sign In / Providers > Email > tắt "Allow new users to sign up"
-- ============================================================

-- 1. Bảng lưu trữ lịch sử quét URL
CREATE TABLE IF NOT EXISTS public.scan_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    raw_id TEXT,
    url TEXT NOT NULL,
    domain TEXT NOT NULL,
    date TEXT,
    overall_verdict TEXT NOT NULL,
    virustotal_data JSONB,
    urlscan_data JSONB,   -- gồm: status, malicious, verdictLabel, score, categories, brands, screenshot, reportUrl, uuid...
    scanned_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Index tăng tốc truy vấn theo người dùng, tên miền, kết luận và thời gian
CREATE INDEX IF NOT EXISTS idx_scan_history_user_id ON public.scan_history(user_id);
CREATE INDEX IF NOT EXISTS idx_scan_history_user_created ON public.scan_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scan_history_domain ON public.scan_history(domain);
CREATE INDEX IF NOT EXISTS idx_scan_history_verdict ON public.scan_history(overall_verdict);
CREATE INDEX IF NOT EXISTS idx_scan_history_created_at ON public.scan_history(created_at DESC);

-- 3. Bảo mật theo hàng (Row Level Security)
ALTER TABLE public.scan_history ENABLE ROW LEVEL SECURITY;

-- 4. Policy: chỉ thao tác trên lịch sử quét của chính mình
DROP POLICY IF EXISTS "Users can view their own scans" ON public.scan_history;
CREATE POLICY "Users can view their own scans"
    ON public.scan_history
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own scans" ON public.scan_history;
CREATE POLICY "Users can insert their own scans"
    ON public.scan_history
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own scans" ON public.scan_history;
CREATE POLICY "Users can delete their own scans"
    ON public.scan_history
    FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- ============================================================
-- CẤU HÌNH NGƯỜI DÙNG (API Key VirusTotal / urlscan, tốc độ quét...)
-- Mỗi người dùng một dòng, chỉ chủ sở hữu đọc/ghi được nhờ RLS.
-- Lưu ý: API Key lưu dạng văn bản thường trong cột JSONB; ai có quyền
-- service_role / quản trị dự án Supabase đều đọc được.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_settings (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own settings" ON public.user_settings;
CREATE POLICY "Users can view their own settings"
    ON public.user_settings FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own settings" ON public.user_settings;
CREATE POLICY "Users can insert their own settings"
    ON public.user_settings FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own settings" ON public.user_settings;
CREATE POLICY "Users can update their own settings"
    ON public.user_settings FOR UPDATE TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
