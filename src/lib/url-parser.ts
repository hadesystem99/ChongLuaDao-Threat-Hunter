import { ScannedUrlItem } from './types';

/**
 * Phân tích và trích xuất danh sách URL cùng metadata từ văn bản đầu vào bất kỳ.
 * Hỗ trợ định dạng bảng tab, excel paste, log Chống Lừa Đảo, hoặc văn bản tự do.
 */
export function parseUrlsFromText(text: string, deduplicate = true): ScannedUrlItem[] {
  if (!text || !text.trim()) return [];

  const lines = text.split(/\r?\n/).map(l => l.trim());
  const results: ScannedUrlItem[] = [];
  const seenUrls = new Set<string>();

  // Regular expressions
  const urlRegex = /https?:\/\/[^\s"'<>\`]+/gi;
  const dateRegex = /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2})\b/;
  const idRegex = /^\b(\d{4,9})\b$/;

  // Thuật toán duyệt từng dòng để kết hợp ngữ cảnh ID và Date gần URL
  let currentRawId: string | undefined = undefined;
  let currentDate: string | undefined = undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    // Kiểm tra xem dòng có chứa ID đơn thuần hoặc bắt đầu bằng ID
    const idMatch = line.match(idRegex) || line.match(/^\s*#?(\d{4,9})\b[\t\s]+/);
    if (idMatch) {
      currentRawId = idMatch[1];
    }

    // Kiểm tra xem dòng có ngày tháng
    const dateMatch = line.match(dateRegex);
    if (dateMatch) {
      currentDate = dateMatch[1];
    }

    // Kiểm tra xem có URL trong dòng
    const foundUrls = line.match(urlRegex);
    if (foundUrls && foundUrls.length > 0) {
      for (const rawUrl of foundUrls) {
        // Chuẩn hóa URL, loại bỏ dấu chấm câu ở cuối nếu có
        let cleanUrl = rawUrl.trim();
        while (cleanUrl.endsWith('.') || cleanUrl.endsWith(',') || cleanUrl.endsWith(';') || cleanUrl.endsWith(')')) {
          cleanUrl = cleanUrl.slice(0, -1);
        }

        if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
          continue;
        }

        const normalizedKey = cleanUrl.toLowerCase().replace(/\/+$/, '');
        if (deduplicate && seenUrls.has(normalizedKey)) {
          continue;
        }
        seenUrls.add(normalizedKey);

        let domain = '';
        try {
          const parsed = new URL(cleanUrl);
          domain = parsed.hostname;
        } catch {
          domain = cleanUrl.split('/')[2] || cleanUrl;
        }

        // Kiểm tra xem dòng tiếp theo có ngày tháng không (như CREATED 10/16/2026)
        let itemDate = currentDate;
        if (!itemDate && i + 1 < lines.length) {
          const nextDateMatch = lines[i + 1].match(dateRegex);
          if (nextDateMatch) {
            itemDate = nextDateMatch[1];
          }
        }

        results.push({
          id: `item-${Date.now()}-${results.length + 1}-${Math.random().toString(36).substring(2, 7)}`,
          rawId: currentRawId,
          url: cleanUrl,
          domain,
          date: itemDate,
          status: 'idle',
          overallVerdict: 'pending',
        });

        // Reset ID sau khi đã gán vào URL
        currentRawId = undefined;
      }
    }
  }

  // Fallback: nếu lặp dòng không bắt được do text không xuống dòng đúng,
  // quét toàn bộ văn bản bằng regex tổng thể
  if (results.length === 0) {
    const allUrls = text.match(urlRegex) || [];
    for (const rawUrl of allUrls) {
      let cleanUrl = rawUrl.trim();
      while (cleanUrl.endsWith('.') || cleanUrl.endsWith(',') || cleanUrl.endsWith(';') || cleanUrl.endsWith(')')) {
        cleanUrl = cleanUrl.slice(0, -1);
      }
      const normalizedKey = cleanUrl.toLowerCase().replace(/\/+$/, '');
      if (deduplicate && seenUrls.has(normalizedKey)) continue;
      seenUrls.add(normalizedKey);

      let domain = '';
      try {
        domain = new URL(cleanUrl).hostname;
      } catch {
        domain = cleanUrl;
      }

      results.push({
        id: `item-${Date.now()}-${results.length + 1}-${Math.random().toString(36).substring(2, 7)}`,
        url: cleanUrl,
        domain,
        status: 'idle',
        overallVerdict: 'pending',
      });
    }
  }

  return results;
}
