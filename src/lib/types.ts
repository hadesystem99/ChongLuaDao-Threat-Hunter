export interface VirusTotalEngineResult {
  category: string;
  result: string | null;
  method?: string;
  engine_name?: string;
}

export interface VirusTotalData {
  status: 'idle' | 'scanning' | 'success' | 'not_found' | 'error';
  malicious: number;
  suspicious: number;
  harmless: number;
  undetected: number;
  total: number;
  reputation?: number;
  permalink?: string;
  categories?: Record<string, string>;
  chongluadaoDetected?: boolean;
  chongluadaoResult?: string;
  engines?: Record<string, VirusTotalEngineResult>;
  error?: string;
  errorCode?: number;
  errorDetail?: string;
  lastAnalysisDate?: number;
}

export interface URLScanData {
  status: 'idle' | 'scanning' | 'success' | 'not_found' | 'submitted' | 'error';
  malicious: boolean;         // overall.malicious
  urlscanMalicious?: boolean; // verdicts.urlscan.malicious (verdict riêng của urlscan engine)
  verdictLabel?: string;      // verdicts.urlscan.verdict vd: "potentially malicious", "malicious"
  score?: number;
  categories?: string[];
  brands?: string[];          // thương hiệu bị nhắm đến, vd: "Vietcombank"
  tags?: string[];
  screenshot?: string;
  reportUrl?: string;
  ip?: string;
  asn?: string;
  country?: string;
  title?: string;
  httpStatus?: number;
  scanTime?: string;
  error?: string;
  errorCode?: number;
  errorDetail?: string;
  uuid?: string;
  isNewScan?: boolean;
  message?: string;
}

export type OverallVerdict = 'pending' | 'scanning' | 'malicious' | 'suspicious' | 'clean' | 'unknown' | 'error';

export interface ScannedUrlItem {
  id: string;
  rawId?: string;
  url: string;
  domain: string;
  date?: string;
  status: 'idle' | 'scanning' | 'done' | 'error';
  virustotal?: VirusTotalData;
  urlscan?: URLScanData;
  overallVerdict: OverallVerdict;
  scannedAt?: string;
}

export interface ApiSettings {
  virustotalApiKey: string;
  urlscanApiKey: string;
  urlscanVisibility: 'public' | 'unlisted' | 'private';
  delayBetweenRequestsMs: number;
  concurrency: number;
  autoSubmitUrlscan: boolean;
  autoSubmitVirusTotal: boolean;
}

export interface ScanStats {
  total: number;
  scanned: number;
  malicious: number;
  suspicious: number;
  clean: number;
  errors: number;
}
