import type {
  AggregateKPIs,
  CampaignPlatform,
  CampaignRecord,
  ComputedCampaignMetrics,
} from '../types';

/**
 * Computes safe campaign KPIs handling zero denominators and missing values.
 * Note: ROAS = Attributed Revenue / Ad Spend (attributed revenue per currency unit spent, NOT net profit).
 */
export function computeCampaignMetrics(campaign: CampaignRecord): ComputedCampaignMetrics {
  const impressions = Math.max(0, Number(campaign.impressions) || 0);
  const clicks = Math.max(0, Number(campaign.clicks) || 0);
  const spend = Math.max(0, Number(campaign.spend) || 0);
  const conversions = Math.max(0, Number(campaign.conversions) || 0);
  const revenue = Math.max(0, Number(campaign.revenue) || 0);

  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const cpc = clicks > 0 ? spend / clicks : 0;
  const conversionRate = clicks > 0 ? (conversions / clicks) * 100 : 0;
  const cpa = conversions > 0 ? spend / conversions : null;
  const roas = spend > 0 ? revenue / spend : 0;

  return {
    ...campaign,
    impressions,
    clicks,
    spend,
    conversions,
    revenue,
    ctr,
    cpc,
    conversionRate,
    cpa,
    roas,
  };
}

export function aggregateCampaignKPIs(campaigns: CampaignRecord[]): AggregateKPIs {
  const totals = campaigns.reduce(
    (acc, c) => {
      acc.totalSpend += Math.max(0, Number(c.spend) || 0);
      acc.totalImpressions += Math.max(0, Number(c.impressions) || 0);
      acc.totalClicks += Math.max(0, Number(c.clicks) || 0);
      acc.totalConversions += Math.max(0, Number(c.conversions) || 0);
      acc.totalRevenue += Math.max(0, Number(c.revenue) || 0);
      return acc;
    },
    {
      totalSpend: 0,
      totalImpressions: 0,
      totalClicks: 0,
      totalConversions: 0,
      totalRevenue: 0,
    },
  );

  const avgCtr =
    totals.totalImpressions > 0 ? (totals.totalClicks / totals.totalImpressions) * 100 : 0;
  const avgCpc = totals.totalClicks > 0 ? totals.totalSpend / totals.totalClicks : 0;
  const avgConversionRate =
    totals.totalClicks > 0 ? (totals.totalConversions / totals.totalClicks) * 100 : 0;
  const avgCpa =
    totals.totalConversions > 0 ? totals.totalSpend / totals.totalConversions : null;
  const roas = totals.totalSpend > 0 ? totals.totalRevenue / totals.totalSpend : 0;

  return {
    ...totals,
    avgCtr,
    avgCpc,
    avgConversionRate,
    avgCpa,
    roas,
  };
}

export interface TimeSeriesPoint {
  date: string;
  spend: number;
  revenue: number;
  conversions: number;
  clicks: number;
  impressions: number;
}

export function groupCampaignsByDate(campaigns: CampaignRecord[]): TimeSeriesPoint[] {
  const map = new Map<string, TimeSeriesPoint>();

  for (const c of campaigns) {
    const key = c.date || 'Unknown';
    const existing = map.get(key) ?? {
      date: key,
      spend: 0,
      revenue: 0,
      conversions: 0,
      clicks: 0,
      impressions: 0,
    };
    existing.spend += Number(c.spend) || 0;
    existing.revenue += Number(c.revenue) || 0;
    existing.conversions += Number(c.conversions) || 0;
    existing.clicks += Number(c.clicks) || 0;
    existing.impressions += Number(c.impressions) || 0;
    map.set(key, existing);
  }

  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export interface PlatformBreakdownItem {
  platform: CampaignPlatform;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  cpa: number | null;
  roas: number;
  sharePct: number;
}

export function groupCampaignsByPlatform(
  campaigns: CampaignRecord[],
): PlatformBreakdownItem[] {
  const map = new Map<
    CampaignPlatform,
    { spend: number; revenue: number; impressions: number; clicks: number; conversions: number }
  >();
  let grandSpend = 0;

  for (const c of campaigns) {
    const spend = Number(c.spend) || 0;
    grandSpend += spend;
    const prev = map.get(c.platform) ?? {
      spend: 0,
      revenue: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
    };
    prev.spend += spend;
    prev.revenue += Number(c.revenue) || 0;
    prev.impressions += Number(c.impressions) || 0;
    prev.clicks += Number(c.clicks) || 0;
    prev.conversions += Number(c.conversions) || 0;
    map.set(c.platform, prev);
  }

  return Array.from(map.entries())
    .map(([platform, d]) => ({
      platform,
      ...d,
      ctr: d.impressions > 0 ? (d.clicks / d.impressions) * 100 : 0,
      cpc: d.clicks > 0 ? d.spend / d.clicks : 0,
      cpa: d.conversions > 0 ? d.spend / d.conversions : null,
      roas: d.spend > 0 ? d.revenue / d.spend : 0,
      sharePct: grandSpend > 0 ? (d.spend / grandSpend) * 100 : 0,
    }))
    .sort((a, b) => b.spend - a.spend);
}
