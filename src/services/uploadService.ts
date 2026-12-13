import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { CampaignPlatform, ParsedUploadRow } from '../types';

export const REQUIRED_UPLOAD_FIELDS = [
  { key: 'platform', label: 'Platform' },
  { key: 'campaignName', label: 'Campaign Name' },
  { key: 'date', label: 'Date' },
  { key: 'impressions', label: 'Impressions' },
  { key: 'clicks', label: 'Clicks' },
  { key: 'spend', label: 'Spend' },
  { key: 'conversions', label: 'Conversions' },
  { key: 'revenue', label: 'Attributed Revenue' },
  { key: 'objective', label: 'Campaign Objective' },
] as const;

export type RequiredUploadFieldKey = (typeof REQUIRED_UPLOAD_FIELDS)[number]['key'];
export type ColumnMapping = Record<RequiredUploadFieldKey, string>;

const ALLOWED_PLATFORMS: CampaignPlatform[] = [
  'Google Ads',
  'Instagram Ads',
  'Facebook Ads',
  'LinkedIn Ads',
  'YouTube Ads',
  'Other',
];

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateUploadFile(file: File): { valid: boolean; fileType: 'csv' | 'xlsx' | null; error?: string } {
  const lower = file.name.toLowerCase();
  const isCsv = lower.endsWith('.csv');
  const isXlsx = lower.endsWith('.xlsx') || lower.endsWith('.xls');

  if (!isCsv && !isXlsx) {
    return { valid: false, fileType: null, error: 'Unsupported format. Please upload a .csv or .xlsx file.' };
  }
  if (file.size === 0) {
    return { valid: false, fileType: isCsv ? 'csv' : 'xlsx', error: 'The selected file is empty.' };
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return { valid: false, fileType: isCsv ? 'csv' : 'xlsx', error: 'File exceeds the 10 MB limit.' };
  }
  return { valid: true, fileType: isCsv ? 'csv' : 'xlsx' };
}

export async function parseRawSpreadsheet(file: File): Promise<{
  headers: string[];
  rows: Record<string, unknown>[];
}> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    return new Promise((resolve, reject) => {
      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const headers = results.meta.fields ?? [];
          resolve({ headers, rows: results.data ?? [] });
        },
        error: (err) => reject(err),
      });
    });
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Excel workbook contains no sheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

export function guessColumnMapping(headers: string[]): ColumnMapping {
  const findMatch = (aliases: string[]) => {
    const found = headers.find((h) =>
      aliases.some((a) => h.toLowerCase().replace(/[^a-z0-9]/g, '').includes(a)),
    );
    return found ?? '';
  };

  return {
    platform: findMatch(['platform', 'channel', 'source']),
    campaignName: findMatch(['campaignname', 'campaign', 'adset']),
    date: findMatch(['date', 'day', 'period']),
    impressions: findMatch(['impressions', 'impr', 'views']),
    clicks: findMatch(['clicks', 'linkclicks']),
    spend: findMatch(['spend', 'cost', 'adspend', 'amountspent']),
    conversions: findMatch(['conversions', 'conv', 'purchases', 'leads']),
    revenue: findMatch(['attributedrevenue', 'revenue', 'conversionvalue', 'sales']),
    objective: findMatch(['campaignobjective', 'objective', 'goal']),
  };
}

export function normalizePlatform(raw: string): CampaignPlatform | null {
  const val = raw.trim().toLowerCase();
  if (!val) return null;
  if (val.includes('google')) return 'Google Ads';
  if (val.includes('insta')) return 'Instagram Ads';
  if (val.includes('face') || val === 'fb' || val.includes('meta')) return 'Facebook Ads';
  if (val.includes('linked')) return 'LinkedIn Ads';
  if (val.includes('you')) return 'YouTube Ads';
  if (ALLOWED_PLATFORMS.some((p) => p.toLowerCase() === val)) {
    return ALLOWED_PLATFORMS.find((p) => p.toLowerCase() === val) ?? 'Other';
  }
  return 'Other';
}

function parseNumeric(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const cleaned = String(val).replace(/[₹$€£,\s]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function validateMappedRows(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping,
): ParsedUploadRow[] {
  return rows.map((row, idx) => {
    const errors: string[] = [];

    const rawPlatform = String(row[mapping.platform] ?? '').trim();
    const platformNorm = normalizePlatform(rawPlatform);
    if (!rawPlatform || !platformNorm) {
      errors.push('Missing Platform');
    }

    const campaignName = String(row[mapping.campaignName] ?? '').trim();
    if (!campaignName) {
      errors.push('Missing Campaign Name');
    }

    const rawDate = String(row[mapping.date] ?? '').trim();
    const parsedDate = Date.parse(rawDate);
    if (!rawDate || Number.isNaN(parsedDate)) {
      errors.push('Invalid or missing Date');
    }

    const impressions = parseNumeric(row[mapping.impressions]);
    if (impressions === null || impressions < 0) errors.push('Invalid Impressions');

    const clicks = parseNumeric(row[mapping.clicks]);
    if (clicks === null || clicks < 0) errors.push('Invalid Clicks');

    const spend = parseNumeric(row[mapping.spend]);
    if (spend === null || spend < 0) errors.push('Invalid Spend');

    const conversions = parseNumeric(row[mapping.conversions]);
    if (conversions === null || conversions < 0) errors.push('Invalid Conversions');

    const revenue = parseNumeric(row[mapping.revenue]);
    if (revenue === null || revenue < 0) errors.push('Invalid Revenue');

    const objective = String(row[mapping.objective] ?? '').trim();
    if (!objective) errors.push('Missing Objective');

    return {
      rowIndex: idx + 1,
      platform: platformNorm ?? rawPlatform,
      campaignName,
      date: !Number.isNaN(parsedDate)
        ? new Date(parsedDate).toISOString().slice(0, 10)
        : rawDate,
      impressions: impressions ?? String(row[mapping.impressions] ?? ''),
      clicks: clicks ?? String(row[mapping.clicks] ?? ''),
      spend: spend ?? String(row[mapping.spend] ?? ''),
      conversions: conversions ?? String(row[mapping.conversions] ?? ''),
      revenue: revenue ?? String(row[mapping.revenue] ?? ''),
      objective,
      errors,
      isValid: errors.length === 0,
    };
  });
}

export function downloadSampleCsvTemplate(): void {
  const sample = [
    'Platform,Campaign Name,Date,Impressions,Clicks,Spend,Conversions,Attributed Revenue,Campaign Objective',
    'Google Ads,Search — Core Brand Keywords,2026-12-01,125000,5400,48000,142,228000,Conversions',
    'Instagram Ads,Reels — Winter Product Launch,2026-12-03,240000,6120,52000,98,168000,Conversions',
    'Facebook Ads,Retargeting — Dynamic Catalog,2026-12-05,86000,3150,28500,84,151200,Conversions',
  ].join('\n');

  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'adsmart_campaign_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}
