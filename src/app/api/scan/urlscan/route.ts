import { NextRequest, NextResponse } from 'next/server';
import https from 'https';

export const runtime = 'nodejs';

// ─── HTTPS helper (tránh lỗi undici socket) ───────────────────────────────────
function httpsRequestOnce(options: https.RequestOptions, body?: string): Promise<{ status: number; data: string }> {
  return new Promise((resolve, reject) => {
    const req = https.request({ ...options, headers: { ...options.headers, 'Connection': 'close' } }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode || 0, data: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', reject);
    });
    req.setTimeout(20000, () => req.destroy(new Error('Request timeout')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// Lỗi mạng tạm thời (TLS bị ngắt, timeout...) khi nhiều luồng cùng gọi → thử lại với backoff
const TRANSIENT_CODES = ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EAI_AGAIN', 'EPIPE'];
const isTransient = (e: any) =>
  TRANSIENT_CODES.includes(e?.code) || /timeout|socket hang up|disconnected/i.test(e?.message || '');

async function httpsRequest(options: https.RequestOptions, body?: string, retries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await httpsRequestOnce(options, body);
    } catch (e: any) {
      if (attempt >= retries || !isTransient(e)) throw e;
      await new Promise((r) => setTimeout(r, 700 * attempt + Math.random() * 500));
    }
  }
}

// ─── BƯỚC 1: Submit URL để quét theo Scan API ────────────────────────────────
// Docs: https://docs.urlscan.io/apis/urlscan-openapi/scanning/submitscan
// Body: url (bắt buộc), visibility (public|unlisted|private), country (ISO 3166-1 alpha-2),
//       tags (tối đa 10), referer, customagent, overrideSafety
// Response 200: { uuid, visibility, url, country }
type ScanOptions = { visibility?: string; country?: string; tags?: string[] };
const VISIBILITIES = ['public', 'unlisted', 'private'];

async function submitScan(
  url: string,
  apiKey: string,
  opts: ScanOptions = {}
): Promise<{ uuid: string; reportUrl: string }> {
  const payload: Record<string, unknown> = {
    url,
    visibility: VISIBILITIES.includes(opts.visibility || '') ? opts.visibility : 'public',
  };
  if (opts.country && /^[a-z]{2}$/i.test(opts.country)) payload.country = opts.country.toLowerCase();
  if (Array.isArray(opts.tags) && opts.tags.length) payload.tags = opts.tags.slice(0, 10).map(String);
  const body = JSON.stringify(payload);
  const res = await httpsRequest(
    {
      hostname: 'urlscan.io',
      path: '/api/v1/scan',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        'api-key': apiKey,      // Đúng tên header theo URLScan API docs
        'User-Agent': 'ThreatHunter/1.0 (chongluadao.vn)',
      },
    },
    body
  );

  console.log('[urlscan] Submit response status:', res.status, '| body:', res.data.slice(0, 200));

  if (res.status === 429) throw new Error('RATE_LIMIT');
  if (res.status === 400) {
    let j: any = {};
    try { j = JSON.parse(res.data); } catch { /* */ }
    // urlscan trả { message, description, status } vd: "DNS Error - Could not resolve domain"
    const message = j.message || 'DNS Error - Could not resolve domain';
    const description = j.description || j.message || res.data.slice(0, 150);
    throw new Error(`BAD_REQUEST:${message}:::${description}`);
  }
  if (res.status === 401 || res.status === 403) throw new Error('API_KEY_INVALID');
  if (res.status !== 200) throw new Error(`Submit thất bại: HTTP ${res.status} - ${res.data.slice(0, 100)}`);

  const j = JSON.parse(res.data);
  if (!j.uuid) throw new Error('Submit thất bại: phản hồi thiếu uuid');
  return { uuid: j.uuid, reportUrl: j.result || `https://urlscan.io/result/${j.uuid}/` };
}

// ─── BƯỚC 2: Lấy kết quả scan theo UUID ──────────────────────────────────────
// Docs: GET https://urlscan.io/api/v1/result/{uuid}/
async function fetchResult(uuid: string, apiKey?: string): Promise<any> {
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'User-Agent': 'ThreatHunter/1.0 (chongluadao.vn)',
  };
  if (apiKey) headers['api-key'] = apiKey; // lowercase theo docs

  const res = await httpsRequest({
    hostname: 'urlscan.io',
    path: `/api/v1/result/${uuid}/`,
    method: 'GET',
    headers,
  });

  if (res.status === 404) return null; // Scan chưa hoàn thành
  if (res.status === 200) return JSON.parse(res.data);
  throw new Error(`Fetch result: HTTP ${res.status}`);
}

// ─── Parse kết quả urlscan thành dạng app cần ────────────────────────────────
function parseResult(result: any, reportUrl: string) {
  const overall = result.verdicts?.overall || {};
  const urlscanVerdict = result.verdicts?.urlscan || {};
  const page = result.page || {};
  const task = result.task || {};

  const isMalicious = Boolean(overall.malicious) || Boolean(urlscanVerdict.malicious);
  const verdictLabel: string =
    urlscanVerdict.verdict ||
    (isMalicious ? 'malicious' : '');

  return {
    status: 'success',
    malicious: isMalicious,
    urlscanMalicious: Boolean(urlscanVerdict.malicious),
    verdictLabel,
    score: overall.score ?? urlscanVerdict.score ?? 0,
    categories: [
      ...(overall.categories || []),
      ...(urlscanVerdict.categories || []),
    ].filter((v: string, i: number, a: string[]) => a.indexOf(v) === i),
    // brands là object { name, key, country, vertical }, không phải chuỗi
    brands: [
      ...(overall.brands || []),
      ...(urlscanVerdict.brands || []),
    ]
      .map((b: any) => (typeof b === 'string' ? b : b?.name || b?.key || ''))
      .filter((v: string, i: number, a: string[]) => v && a.indexOf(v) === i),
    tags: overall.tags || [],
    // Result JSON không có URL ảnh; ảnh nằm ở /screenshots/{uuid}.png
    screenshot: (result.task?.uuid || result._id) ? `https://urlscan.io/screenshots/${result.task?.uuid || result._id}.png` : undefined,
    reportUrl: result.result || reportUrl,
    ip: page.ip,
    asn: page.asnname || page.asn,
    country: page.country,
    title: page.title,
    httpStatus: page.status,
    scanTime: task.time,
    uuid: result._id || result.task?.uuid,
  };
}

// ─── MAIN API HANDLER ─────────────────────────────────────────────────────────
// Tách 2 action để mỗi request ngắn (phù hợp giới hạn serverless của Vercel):
//   { action: 'submit', url, apiKey?, visibility?, country?, tags? } → { status: 'submitted', uuid, reportUrl }
//   { action: 'result', uuid, apiKey? }                              → { status: 'scanning' } | kết quả đã parse
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action = 'submit', url, uuid, apiKey: clientApiKey, visibility, country, tags } = body;
    const apiKey = clientApiKey || process.env.URLSCAN_API_KEY;

    if (action === 'result') {
      if (!uuid || !/^[0-9a-f-]{36}$/i.test(uuid)) {
        return NextResponse.json({ error: 'uuid không hợp lệ' }, { status: 400 });
      }
      let result: any;
      try {
        result = await fetchResult(uuid, apiKey);
      } catch (e: any) {
        if (!isTransient(e)) throw e;
        result = null; // lỗi mạng tạm thời: client sẽ poll lại
      }
      if (!result) return NextResponse.json({ status: 'scanning', uuid });
      return NextResponse.json(parseResult(result, `https://urlscan.io/result/${uuid}/`));
    }

    if (!url) {
      return NextResponse.json({ error: 'Thiếu URL cần kiểm tra' }, { status: 400 });
    }

    const cleanUrl = String(url).trim();

    let domain = '';
    try {
      domain = new URL(cleanUrl).hostname;
    } catch {
      domain = cleanUrl.replace(/^https?:\/\//i, '').split('/')[0];
    }

    // Không có API Key: Trả hướng dẫn
    if (!apiKey) {
      return NextResponse.json({
        status: 'not_found',
        message: 'Cần API Key urlscan.io để gửi lệnh quét. Vào Cài đặt để nhập API Key (miễn phí tại urlscan.io).',
        malicious: false,
        score: 0,
        reportUrl: `https://urlscan.io/search/#page.domain%3A%22${encodeURIComponent(domain)}%22`,
      });
    }

    try {
      const { uuid: newUuid, reportUrl } = await submitScan(cleanUrl, apiKey, { visibility, country, tags });
      return NextResponse.json({
        status: 'submitted',
        isNewScan: true,
        uuid: newUuid,
        reportUrl,
        malicious: false,
        score: 0,
      });
    } catch (err: any) {
      if (err.message === 'RATE_LIMIT') {
        return NextResponse.json(
          { error: 'Vượt quá giới hạn API urlscan.io. Vui lòng chờ và thử lại.' },
          { status: 429 }
        );
      }
      if (err.message === 'API_KEY_INVALID') {
        return NextResponse.json(
          { error: 'API Key urlscan.io không hợp lệ hoặc hết hạn.' },
          { status: 401 }
        );
      }
      if (err.message?.startsWith('BAD_REQUEST:')) {
        return NextResponse.json(
          (() => {
            const raw = err.message.slice('BAD_REQUEST:'.length);
            const [msg, desc] = raw.includes(':::') ? raw.split(':::') : [raw, raw];
            return {
              error: `HTTP 400 Error: ${msg}`,
              errorCode: 400,
              errorMessage: msg,
              errorDetail: desc,
            };
          })(),
          { status: 400 }
        );
      }
      console.error('[urlscan] Submit error:', err.message);
      if (isTransient(err)) {
        return NextResponse.json(
          { error: 'Không kết nối được urlscan.io (mạng chập chờn). Hãy giảm số luồng hoặc quét lại.' },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: `Lỗi khi quét: ${err.message}` }, { status: 500 });
    }
  } catch (error: any) {
    console.error('URLScan Proxy Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Lỗi không xác định khi kết nối urlscan.io' },
      { status: 500 }
    );
  }
}
