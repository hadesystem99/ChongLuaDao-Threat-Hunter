import { createClient } from '@supabase/supabase-js';

// Đọc URL và Anon Key từ biến môi trường
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Kiểm tra xem Supabase đã được cấu hình đầy đủ chưa
export const isSupabaseConfigured = () => {
  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('supabase_custom_url');
    const customKey = localStorage.getItem('supabase_custom_key');
    if (customUrl && customKey) return true;
  }
  return Boolean(supabaseUrl && supabaseAnonKey);
};

// Khởi tạo Supabase client hỗ trợ cả biến môi trường lẫn cấu hình người dùng nhập trực tiếp
export const getSupabaseClient = () => {
  let url = supabaseUrl;
  let key = supabaseAnonKey;

  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('supabase_custom_url');
    const customKey = localStorage.getItem('supabase_custom_key');
    if (customUrl && customKey) {
      url = customUrl;
      key = customKey;
    }
  }

  // Nếu chưa cấu hình, dùng placeholder an toàn để không crash ứng dụng khi render
  const safeUrl = url || 'https://placeholder-project.supabase.co';
  const safeKey = key || 'placeholder-anon-key';

  return createClient(safeUrl, safeKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
};

export const supabase = getSupabaseClient();
