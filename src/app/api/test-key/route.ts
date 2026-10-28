import { NextRequest, NextResponse } from 'next/server';
import https from 'https';

export const runtime = 'nodejs';

// Dùng module https (thay cho fetch/undici hay lỗi "fetch failed") + thử lại khi mạng chập chờn
function httpsGet(hostname: string, path: string, headers: Record<string, string>): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      { hostname, path, method: 'GET', headers: { ...headers, Connection: 'close', 'User-Agent': 'ThreatHunter/1.0' } },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode || 0, data: Buffer.concat(chunks).toString('utf8') }));
        res.on('error', reject);
      }
    );
    req.setTimeout(15000, () => req.destroy(new Error('Request timeout')));
    req.on('error', reject);
    req.end();
  });
}

async function getWithRetry(hostname: string, path: string, headers: Record<string, string>, retries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await httpsGet(hostname, path, headers);
    } catch (e: any) {
      if (attempt >= retries) throw e;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const { service, apiKey } = await req.json();

    if (!service || !apiKey) {
      return NextResponse.json({ success: false, error: 'Thiếu dịch vụ hoặc API Key' }, { status: 400 });
    }

    try {
      if (service === 'virustotal') {
        // Test key VT bằng cách kiểm tra 1 URL an toàn mẫu
        const urlId = Buffer.from('https://google.com').toString('base64url');
        const res = await getWithRetry('www.virustotal.com', `/api/v3/urls/${urlId}`, { 'x-apikey': apiKey });

        if (res.status === 200) {
          return NextResponse.json({ success: true, message: 'Kết nối VirusTotal API thành công! Key hợp lệ.' });
        } else if (res.status === 401 || res.status === 403) {
          return NextResponse.json({ success: false, error: 'API Key VirusTotal không hợp lệ.' }, { status: 401 });
        } else if (res.status === 429) {
          return NextResponse.json({ success: true, message: 'Key hợp lệ nhưng tạm thời bị giới hạn tốc độ (Rate Limit).' });
        } else {
          return NextResponse.json({ success: false, error: `Mã phản hồi từ VT: ${res.status}` }, { status: res.status });
        }
      }

      if (service === 'urlscan') {
        // Test urlscan bằng search đơn giản với header api-key
        const res = await getWithRetry('urlscan.io', '/api/v1/search/?q=domain:google.com&size=1', { 'api-key': apiKey });

        if (res.status === 200) {
          return NextResponse.json({ success: true, message: 'Kết nối urlscan.io API thành công! Key hợp lệ.' });
        } else if (res.status === 401 || res.status === 403) {
          return NextResponse.json({ success: false, error: 'API Key urlscan.io không hợp lệ.' }, { status: 401 });
        } else if (res.status === 429) {
          return NextResponse.json({ success: true, message: 'Key hợp lệ nhưng tạm thời bị giới hạn tốc độ (Rate Limit).' });
        } else {
          return NextResponse.json({ success: false, error: `Mã phản hồi từ urlscan.io: ${res.status}` }, { status: res.status });
        }
      }
    } catch (e: any) {
      return NextResponse.json(
        { success: false, error: `Không kết nối được tới ${service} (${e?.code || e?.message}). Kiểm tra mạng/VPN/proxy rồi thử lại.` },
        { status: 503 }
      );
    }

    return NextResponse.json({ success: false, error: 'Dịch vụ không xác định' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Lỗi kiểm tra key' }, { status: 500 });
  }
}
