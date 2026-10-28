# Chống Lừa Đảo - Threat Hunter 🛡️

Ứng dụng web chuyên dụng cho SOC / Chuyên viên An toàn thông tin để **trích xuất và tra cứu hàng loạt URL nghi vấn** qua cả **VirusTotal** và **urlscan.io**, tối ưu hóa sẵn sàng để deploy lên **Vercel**.

---

## 🚀 Tính năng nổi bật

1. **Phân tích dữ liệu thô thông minh:**
   - Hỗ trợ paste trực tiếp bảng tính Excel, Google Sheets, hoặc dữ liệu log có cấu trúc:
     ```text
     63817	
     http://x49ap-xrg-v1zg-18txy-30-09-2026-hh.pages.dev/
     CREATED	10/16/2026
     ```
   - Tự động nhận diện URL, mã ID bản ghi, ngày tạo và tên miền.
   - Hỗ trợ bật/tắt tính năng lọc trùng lặp URL (Deduplication).

2. **Tra cứu VirusTotal API v3:**
   - Tự động mã hóa Base64URL không padding theo chuẩn API v3 của VirusTotal.
   - Thống kê tỷ lệ cảnh báo độc hại (ví dụ: `14/92 Độc hại`), danh sách chi tiết các hãng bảo mật cảnh báo.
   - Nhận diện riêng hãng **ChongLuaDao** trong kết quả phân tích.
   - Cung cấp link trực tiếp đến trang báo cáo chi tiết của VirusTotal.

3. **Tra cứu urlscan.io API:**
   - Tìm kiếm lượt scan gần nhất của URL hoặc tên miền.
   - Hiển thị địa chỉ IP máy chủ, nhà mạng (ASN), quốc gia (GeoIP), điểm rủi ro.
   - Xem trước ảnh chụp màn hình (Screenshot) của trang web nghi vấn.

4. **Tránh lỗi CORS & Bảo vệ API Key:**
   - Được thiết kế với kiến trúc **Next.js Serverless Route Handlers** (`/api/scan/virustotal` và `/api/scan/urlscan`).
   - Browser không bao giờ bị chặn CORS khi gọi API.
   - Người dùng có thể nhập API Key trực tiếp trên giao diện (lưu theo tài khoản trên Supabase, bảng `user_settings`) hoặc cấu hình biến môi trường trên Vercel.

5. **Cơ chế chống nghẽn Rate Limit (VT Free Tier):**
   - Hỗ trợ thanh trượt điều tiết thời gian nghỉ (mặc định 15s cho tài khoản VirusTotal Free tier tối đa 4 requests/phút).
   - Tùy chọn số luồng xử lý song song (1, 2, 4).
   - Nút tạm dừng / tiếp tục quét theo ý muốn.

6. **Xuất báo cáo & Khai thác dữ liệu:**
   - Xuất file **CSV** tương thích hoàn hảo với Microsoft Excel.
   - Xuất file **JSON** đầy đủ chi tiết kỹ thuật.
   - Nút 1-click **Sao chép các link độc hại** để đưa vào firewall / proxy blocklist.

---

## 📦 Hướng dẫn cài đặt & Chạy cục bộ

```bash
# 1. Cài đặt thư viện
npm install

# 2. Khởi chạy máy chủ phát triển
npm run dev

# 3. Mở trình duyệt tại:
http://localhost:3000
```

---

---

## ⚡ Cơ sở dữ liệu & Xác thực (Supabase)

Ứng dụng tích hợp hệ thống xác thực người dùng và lưu trữ dữ liệu an toàn trên **Supabase**:
1. **Các trang chức năng:**
   - Đăng nhập & Đăng ký: `/login`
   - Quên mật khẩu: `/forgot-password`
   - Đặt lại mật khẩu: `/reset-password`
2. **Khởi tạo Database Schema:**
   - Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard).
   - Mở mục **SQL Editor**, dán toàn bộ mã trong file [supabase/schema.sql](file:///v:/Viber%20Code/ChongLuaDao%20Threat_%20Hunter/supabase/schema.sql) và bấm **Run**.
   - Bảng `scan_history` sẽ được kích hoạt sẵn Row Level Security (RLS) để bảo vệ dữ liệu riêng tư của từng người dùng.
3. **Cấu hình biến môi trường trên Vercel hoặc file `.env.local`:**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=ey...
   ```

---

## ☁️ Hướng dẫn Deploy lên Vercel

### Cách 1: Deploy qua GitHub (Khuyên dùng)
1. Đẩy mã nguồn này lên kho lưu trữ GitHub của bạn:
   ```bash
   git init
   git add .
   git commit -m "feat: ChongLuaDao Threat Hunter with Supabase Auth"
   git branch -M main
   git remote add origin https://github.com/<tai-khoan>/<ten-repo>.git
   git push -u origin main
   ```
2. Truy cập [vercel.com/new](https://vercel.com/new) và chọn **Import** repo vừa tạo.
3. Trong mục **Environment Variables**, thêm các biến sau:
   - `NEXT_PUBLIC_SUPABASE_URL`: URL dự án Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Anon Key của Supabase
   - `VIRUSTOTAL_API_KEY`: (Tùy chọn) Key VirusTotal
   - `URLSCAN_API_KEY`: (Tùy chọn) Key urlscan.io
4. Bấm **Deploy**. Vercel sẽ tự động build và cấp domain `https://<ten-du-an>.vercel.app`.

### Cách 2: Deploy bằng Vercel CLI
```bash
npm i -g vercel
vercel
```

---

## 🛡️ Thiết kế bảo mật
- Bảo vệ API Key và phòng chống lỗi CORS thông qua Serverless Route Handlers.
- Toàn bộ cơ sở dữ liệu trên Supabase được bảo vệ bởi Row Level Security (RLS). Người dùng chỉ có quyền đọc/ghi lịch sử quét của chính mình.

