import { jsPDF } from 'jspdf';
import type {
  AggregateKPIs,
  AlertRecord,
  BrandProfile,
  CampaignRecord,
  CurrencyCode,
  RecommendationRecord,
  ReportType,
} from '../types';
import { computeCampaignMetrics } from '../utils/kpiFormulas';
import { formatCurrency } from '../utils/formatters';

export function exportCampaignsCsv(
  campaigns: CampaignRecord[],
  brandName: string,
): void {
  const headers = [
    'Platform',
    'Campaign Name',
    'Date',
    'Objective',
    'Impressions',
    'Clicks',
    'Spend',
    'Conversions',
    'Attributed Revenue',
    'CTR (%)',
    'CPC',
    'CVR (%)',
    'CPA',
    'ROAS (x)',
  ];

  const rows = campaigns.map((c) => {
    const m = computeCampaignMetrics(c);
    return [
      m.platform,
      `"${m.campaignName.replace(/"/g, '""')}"`,
      m.date,
      m.objective,
      m.impressions,
      m.clicks,
      m.spend.toFixed(2),
      m.conversions,
      m.revenue.toFixed(2),
      m.ctr.toFixed(2),
      m.cpc.toFixed(2),
      m.conversionRate.toFixed(2),
      m.cpa !== null ? m.cpa.toFixed(2) : 'N/A',
      m.roas.toFixed(2),
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${brandName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_campaign_report.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportExecutivePdfReport(params: {
  title: string;
  reportType: ReportType;
  dateRangeLabel: string;
  brand: BrandProfile;
  kpis: AggregateKPIs;
  campaigns: CampaignRecord[];
  alerts: AlertRecord[];
  recommendations: RecommendationRecord[];
  currency: CurrencyCode;
}): void {
  const {
    title,
    reportType,
    dateRangeLabel,
    brand,
    kpis,
    campaigns,
    alerts,
    recommendations,
    currency,
  } = params;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  let y = 50;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('ADSMART AI — Executive Intelligence Report', margin, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 95, 92);
  doc.text(
    `${title}  |  Type: ${reportType}  |  Brand: ${brand.businessName}  |  Window: ${dateRangeLabel}`,
    margin,
    y,
  );
  y += 18;
  doc.setDrawColor(210, 210, 205);
  doc.line(margin, y, 550, y);
  y += 24;

  // KPI Summary
  doc.setTextColor(20, 25, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Campaign Performance Summary', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const kpiLines = [
    `Total Ad Spend: ${formatCurrency(kpis.totalSpend, currency)}     |     Attributed Revenue: ${formatCurrency(kpis.totalRevenue, currency)}`,
    `Impressions: ${kpis.totalImpressions.toLocaleString()}     |     Clicks: ${kpis.totalClicks.toLocaleString()}     |     Conversions: ${kpis.totalConversions.toLocaleString()}`,
    `Average CTR: ${kpis.avgCtr.toFixed(2)}%     |     Average CPC: ${formatCurrency(kpis.avgCpc, currency)}     |     Average CPA: ${kpis.avgCpa !== null ? formatCurrency(kpis.avgCpa, currency) : 'N/A'}`,
    `Blended ROAS: ${kpis.roas.toFixed(2)}x (Attributed revenue per currency unit spent — not net profit)`,
  ];
  for (const line of kpiLines) {
    doc.text(line, margin, y);
    y += 15;
  }

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`2. Campaign Breakdown (${campaigns.length} records)`, margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  for (const raw of campaigns.slice(0, 12)) {
    const m = computeCampaignMetrics(raw);
    if (y > 740) {
      doc.addPage();
      y = 50;
    }
    doc.text(
      `• [${m.platform}] ${m.campaignName.slice(0, 36)} — Spend: ${formatCurrency(m.spend, currency)}, Rev: ${formatCurrency(m.revenue, currency)}, ROAS: ${m.roas.toFixed(2)}x, Conv: ${m.conversions}`,
      margin,
      y,
    );
    y += 14;
  }

  y += 14;
  if (y > 700) {
    doc.addPage();
    y = 50;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`3. Active Alerts (${alerts.length}) & Recommendations (${recommendations.length})`, margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  for (const a of alerts.slice(0, 5)) {
    if (y > 740) {
      doc.addPage();
      y = 50;
    }
    doc.text(
      `[Alert: ${a.severity.toUpperCase()}] ${a.campaignName} — ${a.ruleName} (${a.observedValue})`,
      margin,
      y,
    );
    y += 14;
  }

  for (const r of recommendations.slice(0, 5)) {
    if (y > 740) {
      doc.addPage();
      y = 50;
    }
    doc.text(
      `[Rec: ${r.status.toUpperCase()}] ${r.campaignName} — ${r.suggestedAction.slice(0, 95)}`,
      margin,
      y,
    );
    y += 14;
  }

  y += 18;
  doc.setFontSize(8);
  doc.setTextColor(110, 115, 112);
  doc.text(
    'Generated by ADSMART AI. Note: Recommendations require human review and never modify live ad accounts automatically.',
    margin,
    Math.min(y, 790),
  );

  doc.save(`${brand.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_executive_report.pdf`);
}
