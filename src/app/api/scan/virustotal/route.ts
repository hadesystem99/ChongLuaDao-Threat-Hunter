import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, apiKey: clientApiKey, autoSubmit = false } = body;

    if (!url) {
      return NextResponse.json({ error: 'Thiếu URL cần kiểm tra' }, { status: 400 });
    }

    const apiKey = clientApiKey || process.env.VIRUSTOTAL_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'Chưa cấu hình VirusTotal API Key. Vui lòng bấm vào "Cấu hình" ở góc trên để nhập API Key của bạn.',
        },
        { status: 400 }
      );
    }

    // Tạo URL identifier theo chuẩn VirusTotal API v3: base64url không padding
    const urlId = Buffer.from(url).toString('base64url');

    // 1. Kiểm tra báo cáo đã có sẵn trong VirusTotal
    const response = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      method: 'GET',
      headers: {
        'x-apikey': apiKey,
        'Accept': 'application/json',
      },
      cache: 'no-store',
    });

    if (response.status === 200) {
      const data = await response.json();
      const attributes = data.data?.attributes || {};
      const stats = attributes.last_analysis_stats || {
        malicious: 0,
        suspicious: 0,
        harmless: 0,
        undetected: 0,
        timeout: 0,
      };

      const results = attributes.last_analysis_results || {};
      const total = (stats.malicious || 0) + (stats.suspicious || 0) + (stats.harmless || 0) + (stats.undetected || 0);

      // Kiểm tra engine Chống Lừa Đảo trong danh sách phát hiện
      let chongluadaoDetected = false;
      let chongluadaoResult = '';
      if (results['ChongLuaDao']) {
        const cld = results['ChongLuaDao'];
        chongluadaoResult = cld.result || cld.category || 'clean';
        chongluadaoDetected = cld.category === 'malicious' || cld.category === 'suspicious';
      }

      return NextResponse.json({
        status: 'success',
        malicious: stats.malicious || 0,
        suspicious: stats.suspicious || 0,
        harmless: stats.harmless || 0,
        undetected: stats.undetected || 0,
        total,
        reputation: attributes.reputation || 0,
        permalink: `https://www.virustotal.com/gui/url/${urlId}`,
        categories: attributes.categories || {},
        chongluadaoDetected,
        chongluadaoResult,
        engines: results,
        lastAnalysisDate: attributes.last_analysis_date,
      });
    }

    if (response.status === 404) {
      // URL chưa được quét trên VT trước đây
      if (autoSubmit) {
        // Gửi URL để quét mới
        const submitRes = await fetch('https://www.virustotal.com/api/v3/urls', {
          method: 'POST',
          headers: {
            'x-apikey': apiKey,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `url=${encodeURIComponent(url)}`,
        });

        if (submitRes.ok) {
          const submitData = await submitRes.json();
          return NextResponse.json({
            status: 'not_found',
            message: 'URL đã được gửi lên VirusTotal để phân tích mới.',
            analysisId: submitData.data?.id,
            permalink: `https://www.virustotal.com/gui/url/${urlId}`,
            malicious: 0,
            suspicious: 0,
            harmless: 0,
            undetected: 0,
            total: 0,
          });
        }
      }

      return NextResponse.json({
        status: 'not_found',
        message: 'Chưa có dữ liệu phân tích trên VirusTotal cho URL này.',
        permalink: `https://www.virustotal.com/gui/url/${urlId}`,
        malicious: 0,
        suspicious: 0,
        harmless: 0,
        undetected: 0,
        total: 0,
      });
    }

    if (response.status === 429) {
      return NextResponse.json(
        {
          error: 'Vượt quá giới hạn API VirusTotal (Free tier tối đa 4 requests/phút). Vui lòng bật chế độ "Nghỉ 15s" hoặc thử lại sau ít phút.',
        },
        { status: 429 }
      );
    }

    if (response.status === 401 || response.status === 403) {
      return NextResponse.json(
        {
          error: 'VirusTotal API Key không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại trong Cài đặt.',
        },
        { status: 401 }
      );
    }

    const errText = await response.text();
    return NextResponse.json(
      { error: `VirusTotal trả về mã lỗi ${response.status}: ${errText}` },
      { status: response.status }
    );
  } catch (error: any) {
    console.error('VirusTotal Proxy Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Lỗi kết nối tới VirusTotal API' },
      { status: 500 }
    );
  }
}
