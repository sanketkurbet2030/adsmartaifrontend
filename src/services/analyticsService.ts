import { computeCampaignMetrics, groupCampaignsByPlatform } from '../utils/kpiFormulas';
import type {
  AlertRecord,
  BrandProfile,
  CampaignPlatform,
  CampaignRecord,
  ChannelAllocationProposal,
  ExternalServiceStatus,
  FinancialRecord,
  ForecastScenario,
  RecommendationRecord,
} from '../types';

export function getExternalServiceStatus(): ExternalServiceStatus {
  const springBootUrl = import.meta.env.VITE_SPRING_API_URL || null;
  const fastApiUrl = import.meta.env.VITE_FASTAPI_ANALYTICS_URL || null;
  return {
    springBootConnected: Boolean(springBootUrl),
    fastApiConnected: Boolean(fastApiUrl),
    springBootUrl,
    fastApiUrl,
  };
}

/**
 * Transparent Rule-Based Issue Detection Engine.
 * Evaluates actual campaign records against brand thresholds—never fabricates alerts for empty data.
 */
export function evaluateCampaignIssues(
  campaigns: CampaignRecord[],
  brand: BrandProfile,
): Array<Omit<AlertRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>> {
  const alerts: Array<Omit<AlertRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>> = [];
  const zeroConvThreshold = brand.zeroConvSpendThreshold ?? 5000;
  const lowCtrThreshold = brand.lowConvCtrThreshold ?? 1.0;

  for (const raw of campaigns) {
    const c = computeCampaignMetrics(raw);

    // 1. Spending above threshold with zero conversions
    if (c.spend > zeroConvThreshold && c.conversions === 0) {
      alerts.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        severity: 'critical',
        ruleName: 'Spend Above Threshold With Zero Conversions',
        thresholdValue: `${zeroConvThreshold.toLocaleString()} max spend at 0 conv`,
        observedValue: `${Math.round(c.spend).toLocaleString()} spent · 0 conv`,
        explanation: `Campaign spent ${Math.round(c.spend).toLocaleString()} across ${c.clicks.toLocaleString()} clicks with 0 attributed conversions.`,
        suggestedAction:
          'Inspect conversion tracking pixel/tags and pause delivery until attribution is verified.',
        status: 'open',
      });
    }

    // 2. CPA exceeding configured business target
    if (c.cpa !== null && brand.targetCpa > 0 && c.cpa > brand.targetCpa * 1.25) {
      alerts.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        severity: c.cpa > brand.targetCpa * 2 ? 'critical' : 'warning',
        ruleName: 'CPA Exceeding Target CPA',
        thresholdValue: `${brand.targetCpa.toLocaleString()} target CPA`,
        observedValue: `${Math.round(c.cpa).toLocaleString()} observed CPA`,
        explanation: `Observed CPA is ${((c.cpa / brand.targetCpa - 1) * 100).toFixed(0)}% above your target CPA.`,
        suggestedAction:
          'Tighten audience targeting, exclude low-intent placements, and test refreshed ad creative.',
        status: 'open',
      });
    }

    // 3. ROAS below configured target
    if (c.spend > 0 && brand.targetRoas > 0 && c.roas < brand.targetRoas * 0.75) {
      alerts.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        severity: c.roas < 1 ? 'critical' : 'warning',
        ruleName: 'ROAS Below Configured Target',
        thresholdValue: `${brand.targetRoas.toFixed(2)}x target ROAS`,
        observedValue: `${c.roas.toFixed(2)}x observed ROAS`,
        explanation: `Attributed revenue return is ${c.roas.toFixed(2)}x vs ${brand.targetRoas.toFixed(2)}x brand benchmark.`,
        suggestedAction:
          'Trim bids on underperforming segments or reallocate budget toward higher-ROAS campaigns.',
        status: 'open',
      });
    }

    // 4. High clicks with persistently low conversions
    if (c.clicks >= 1000 && c.conversionRate < 0.75 && c.ctr >= lowCtrThreshold) {
      alerts.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        severity: 'warning',
        ruleName: 'High Clicks With Low Conversion Rate',
        thresholdValue: '>= 0.75% CVR',
        observedValue: `${c.conversionRate.toFixed(2)}% CVR (${c.clicks.toLocaleString()} clicks)`,
        explanation: `CTR is healthy (${c.ctr.toFixed(2)}%), but post-click conversion rate is ${c.conversionRate.toFixed(2)}%.`,
        suggestedAction:
          'Review landing-page message match, page speed, and checkout form friction.',
        status: 'open',
      });
    }
  }

  return alerts;
}

/**
 * Generates rule-grounded recommendations strictly from real campaign records.
 * Returns empty array if insufficient campaign data exists (never invents insights).
 */
export function generateRuleBasedRecommendations(
  campaigns: CampaignRecord[],
  brand: BrandProfile,
): Array<Omit<RecommendationRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>> {
  if (campaigns.length === 0) return [];

  const computed = campaigns.map(computeCampaignMetrics);
  const recs: Array<Omit<RecommendationRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>> = [];

  for (const c of computed) {
    const dataSufficiency = c.clicks >= 1000 && c.impressions >= 25000 ? 'high' : c.clicks >= 200 ? 'medium' : 'low';

    if (c.spend > (brand.zeroConvSpendThreshold ?? 5000) && c.conversions === 0) {
      recs.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        priority: 'high',
        issueIdentified: `Spend (${Math.round(c.spend).toLocaleString()}) with zero conversions`,
        evidence: `${c.impressions.toLocaleString()} impressions, ${c.clicks.toLocaleString()} clicks, 0 conversions.`,
        explanation:
          'Ad spend is accruing without conversion signal, indicating either broken tracking or severe audience-offer mismatch.',
        suggestedAction:
          'Verify conversion tag firing and pause ad set pending landing-page verification.',
        estimatedImpact: `Estimated ${Math.round(c.spend).toLocaleString()} waste prevention per cycle`,
        confidence: dataSufficiency,
        status: 'pending',
        decisionNotes: '',
      });
    } else if (c.roas > 0 && c.roas < brand.targetRoas * 0.65 && c.spend > 10000) {
      recs.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        priority: 'high',
        issueIdentified: `Sub-target ROAS (${c.roas.toFixed(2)}x vs ${brand.targetRoas.toFixed(2)}x target)`,
        evidence: `Spend ${Math.round(c.spend).toLocaleString()} generated ${Math.round(c.revenue).toLocaleString()} attributed revenue.`,
        explanation:
          'Return on ad spend sits materially below the configured efficiency threshold, compressing contribution margin.',
        suggestedAction:
          'Reduce spend allocation by 30-40% and narrow targeting to higher-intent segments.',
        estimatedImpact: 'Estimated +0.4x to +0.7x blended brand ROAS improvement (heuristic estimate)',
        confidence: dataSufficiency,
        status: 'pending',
        decisionNotes: '',
      });
    } else if (c.roas >= brand.targetRoas * 1.2 && c.conversions >= 25) {
      recs.push({
        brandId: brand.id,
        campaignId: c.id,
        campaignName: c.campaignName,
        priority: 'medium',
        issueIdentified: `High-efficiency campaign exceeding target (${c.roas.toFixed(2)}x ROAS)`,
        evidence: `${c.conversions} conversions at ${c.cpa ? Math.round(c.cpa).toLocaleString() : 'N/A'} CPA.`,
        explanation:
          'Campaign exceeds ROAS target with statistically meaningful conversion volume, indicating controlled scaling headroom.',
        suggestedAction:
          'Gradually increase daily budget by 15% while monitoring marginal CPA against diminishing returns.',
        estimatedImpact: `Estimated +${Math.round(c.conversions * 0.15)} additional conversions (estimate)`,
        confidence: dataSufficiency,
        status: 'pending',
        decisionNotes: '',
      });
    }
  }

  return recs;
}

/**
 * Diminishing-returns budget allocation preview.
 * Respects min/max channel constraints and testing reserve; clearly labeled as an estimate
 * when Python FastAPI optimization backend is not connected.
 */
export function computeBudgetOptimizationPreview(params: {
  totalBudget: number;
  selectedChannels: CampaignPlatform[];
  minPct: number;
  maxPct: number;
  testingReservePct: number;
  campaigns: CampaignRecord[];
}): {
  allocations: ChannelAllocationProposal[];
  testingReserveAmount: number;
  allocatableBudget: number;
  warnings: string[];
  assumptions: string[];
} {
  const { totalBudget, selectedChannels, minPct, maxPct, testingReservePct, campaigns } = params;
  const warnings: string[] = [];
  const assumptions: string[] = [
    'Applies concave diminishing-returns curve (square-root marginal saturation) per channel.',
    'All proposed allocations and marginal return figures are heuristic estimates pending Python FastAPI optimization solver.',
    'Testing reserve is ring-fenced before channel weighting.',
  ];

  const channels = selectedChannels.length > 0 ? selectedChannels : (['Google Ads'] as CampaignPlatform[]);
  const testingReserveAmount = (totalBudget * Math.max(0, Math.min(50, testingReservePct))) / 100;
  const allocatableBudget = Math.max(0, totalBudget - testingReserveAmount);
  const availablePct = 100 - Math.max(0, Math.min(50, testingReservePct));

  if (minPct * channels.length > availablePct) {
    warnings.push(
      `Minimum allocation (${minPct}% × ${channels.length} channels = ${minPct * channels.length}%) exceeds available post-reserve budget (${availablePct.toFixed(0)}%). Constraints normalized proportionally.`,
    );
  }
  if (maxPct * channels.length < availablePct) {
    warnings.push(
      `Maximum allocation cap (${maxPct}% × ${channels.length} channels = ${maxPct * channels.length}%) cannot absorb 100% of post-reserve budget. Surplus distributed evenly.`,
    );
  }

  const platformStats = groupCampaignsByPlatform(campaigns);
  const currentTotalSpend = platformStats.reduce((s, p) => s + p.spend, 0);

  // Score each channel by historical ROAS (fallback to neutral 2.5x if no campaign data yet)
  const rawScores = channels.map((ch) => {
    const stat = platformStats.find((p) => p.platform === ch);
    const baseRoas = stat && stat.roas > 0 ? stat.roas : 2.5;
    // Diminishing returns dampening factor: sqrt(roas) so top channel doesn't take 100%
    return {
      channel: ch,
      currentSpend: stat?.spend ?? 0,
      currentSharePct: currentTotalSpend > 0 && stat ? (stat.spend / currentTotalSpend) * 100 : 100 / channels.length,
      baseRoas,
      weight: Math.pow(Math.max(0.5, baseRoas), 0.75),
    };
  });

  const totalWeight = rawScores.reduce((s, r) => s + r.weight, 0) || 1;
  const effectiveMin = Math.min(minPct, availablePct / channels.length);
  const effectiveMax = Math.max(maxPct, availablePct / channels.length);

  // Bounded iterative water-filling allocation
  let shares = rawScores.map((r) => (r.weight / totalWeight) * availablePct);
  for (let iter = 0; iter < 6; iter++) {
    shares = shares.map((s) => Math.max(effectiveMin, Math.min(effectiveMax, s)));
    const sum = shares.reduce((a, b) => a + b, 0);
    const diff = availablePct - sum;
    if (Math.abs(diff) < 0.01) break;
    const adjustableIdx = shares
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => (diff > 0 ? s < effectiveMax - 0.01 : s > effectiveMin + 0.01));
    if (adjustableIdx.length === 0) break;
    const delta = diff / adjustableIdx.length;
    for (const { idx } of adjustableIdx) {
      shares[idx] = Math.max(effectiveMin, Math.min(effectiveMax, shares[idx] + delta));
    }
  }

  const allocations: ChannelAllocationProposal[] = rawScores.map((r, i) => {
    const sharePct = shares[i];
    const proposedSpend = (totalBudget * sharePct) / 100;
    // Concave diminishing return multiplier when scaling beyond current spend
    const scaleRatio = r.currentSpend > 0 ? proposedSpend / r.currentSpend : 1;
    const saturationPenalty = scaleRatio > 1 ? 1 / Math.pow(scaleRatio, 0.18) : 1.04;
    const estimatedRoas = r.baseRoas * saturationPenalty;
    const estimatedIncrementalReturn = proposedSpend * estimatedRoas;

    return {
      channel: r.channel,
      currentSpend: r.currentSpend,
      currentSharePct: r.currentSharePct,
      proposedSpend,
      proposedSharePct: sharePct,
      estimatedRoas,
      estimatedIncrementalReturn,
      rationale:
        r.currentSpend === 0
          ? 'Baseline exploratory weight (no prior spend records for channel).'
          : proposedSpend > r.currentSpend
            ? `Scaled +${(((proposedSpend - r.currentSpend) / r.currentSpend) * 100).toFixed(0)}% based on ${r.baseRoas.toFixed(2)}x historical ROAS with diminishing-returns cap.`
            : `Moderated to respect saturation and min/max channel guardrails.`,
    };
  });

  return {
    allocations,
    testingReserveAmount,
    allocatableBudget,
    warnings,
    assumptions,
  };
}

/**
 * Financial Forecasting Scenario Projection.
 * Ensures advertising expenditure is counted ONCE in total expenses.
 */
export function computeFinancialForecast(params: {
  records: FinancialRecord[];
  scenario: ForecastScenario;
  salesGrowthPct: number;
  adSpendDeltaPct: number;
  productCostDeltaPct: number;
}): {
  annualizedRevenue: number;
  annualizedExpenses: number;
  annualizedProfit: number;
  profitMarginPct: number;
  avgMonthlyRevenue: number;
  avgMonthlyExpenses: number;
  dataSufficiencyWarning: string | null;
  monthlyProjection: Array<{
    period: string;
    actualRevenue: number | null;
    forecastRevenue: number | null;
    totalExpenses: number;
    netProfit: number;
  }>;
} {
  const { records, scenario, salesGrowthPct, adSpendDeltaPct, productCostDeltaPct } = params;
  const sorted = [...records].sort((a, b) => a.periodLabel.localeCompare(b.periodLabel));

  const dataSufficiencyWarning =
    sorted.length < 3
      ? `Only ${sorted.length} monthly financial record(s) available. At least 6-12 months of ledger history are recommended before relying on Linear Regression or Random Forest predictions.`
      : sorted.length < 6
        ? `${sorted.length} monthly records detected. Confidence bands remain wide until 6+ historical periods are logged.`
        : null;

  if (sorted.length === 0) {
    return {
      annualizedRevenue: 0,
      annualizedExpenses: 0,
      annualizedProfit: 0,
      profitMarginPct: 0,
      avgMonthlyRevenue: 0,
      avgMonthlyExpenses: 0,
      dataSufficiencyWarning: 'No financial records available yet. Add at least one monthly financial record.',
      monthlyProjection: [],
    };
  }

  const count = sorted.length;
  const totals = sorted.reduce(
    (acc, r) => {
      acc.sales += r.historicalSales;
      acc.cogs += r.productCosts;
      acc.fixed += r.salaries + r.packaging + r.shipping + r.rent + r.otherExpenses;
      acc.ads += r.advertisingExpenses; // Counted ONCE
      return acc;
    },
    { sales: 0, cogs: 0, fixed: 0, ads: 0 },
  );

  const avgSales = totals.sales / count;
  const avgCogs = totals.cogs / count;
  const avgFixed = totals.fixed / count;
  const avgAds = totals.ads / count;

  const scenarioMultiplier =
    scenario === 'optimistic' ? 1.12 : scenario === 'conservative' ? 0.88 : 1.0;

  const effectiveSalesGrowth = (salesGrowthPct / 100) * scenarioMultiplier;
  const projectedMonthlySales = avgSales * (1 + effectiveSalesGrowth);
  const projectedMonthlyCogs = avgCogs * (1 + productCostDeltaPct / 100) * (1 + effectiveSalesGrowth * 0.6);
  const projectedMonthlyAds = avgAds * (1 + adSpendDeltaPct / 100);
  // Advertising expenses counted exactly ONCE
  const projectedMonthlyExpenses = projectedMonthlyCogs + avgFixed + projectedMonthlyAds;

  const annualizedRevenue = projectedMonthlySales * 12;
  const annualizedExpenses = projectedMonthlyExpenses * 12;
  const annualizedProfit = annualizedRevenue - annualizedExpenses;
  const profitMarginPct = annualizedRevenue > 0 ? (annualizedProfit / annualizedRevenue) * 100 : 0;

  const historicalPoints = sorted.map((r) => {
    const totalExp =
      r.productCosts +
      r.salaries +
      r.packaging +
      r.shipping +
      r.rent +
      r.otherExpenses +
      r.advertisingExpenses;
    return {
      period: r.periodLabel,
      actualRevenue: Math.round(r.historicalSales),
      forecastRevenue: null as number | null,
      totalExpenses: Math.round(totalExp),
      netProfit: Math.round(r.historicalSales - totalExp),
    };
  });

  const forecastPoints = Array.from({ length: 6 }, (_, idx) => {
    const stepFactor = 1 + (effectiveSalesGrowth * (idx + 1)) / 6;
    const rev = avgSales * stepFactor;
    const exp = avgCogs * (1 + productCostDeltaPct / 100) * stepFactor * 0.75 + avgCogs * 0.25 + avgFixed + projectedMonthlyAds;
    return {
      period: `Proj +${idx + 1}M`,
      actualRevenue: null as number | null,
      forecastRevenue: Math.round(rev),
      totalExpenses: Math.round(exp),
      netProfit: Math.round(rev - exp),
    };
  });

  return {
    annualizedRevenue,
    annualizedExpenses,
    annualizedProfit,
    profitMarginPct,
    avgMonthlyRevenue: projectedMonthlySales,
    avgMonthlyExpenses: projectedMonthlyExpenses,
    dataSufficiencyWarning,
    monthlyProjection: [...historicalPoints, ...forecastPoints],
  };
}
