export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';
export type ThemePreference = 'obsidian' | 'slate';
export type CampaignPlatform =
  | 'Google Ads'
  | 'Instagram Ads'
  | 'Facebook Ads'
  | 'LinkedIn Ads'
  | 'YouTube Ads'
  | 'Other';
export type CampaignObjective =
  | 'Awareness'
  | 'Traffic'
  | 'Leads'
  | 'Conversions'
  | 'Retention';
export type DateRangePreset = '7d' | '30d' | '90d' | 'all';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  companyName?: string;
  roleTitle?: string;
  currency: CurrencyCode;
  themePreference: ThemePreference;
  emailAlertsEnabled: boolean;
  weeklyDigestEnabled: boolean;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BrandProfile {
  id: string;
  ownerUid: string;
  businessName: string;
  industry: string;
  productOrService: string;
  targetAudience: string;
  preferredPlatforms: string[];
  monthlyBudget: number;
  campaignObjective: CampaignObjective;
  targetCpa: number;
  targetRoas: number;
  zeroConvSpendThreshold?: number;
  lowConvCtrThreshold?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CampaignRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  uploadId?: string;
  platform: CampaignPlatform;
  campaignName: string;
  date: string; // YYYY-MM-DD
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  revenue: number;
  objective: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComputedCampaignMetrics extends CampaignRecord {
  ctr: number; // %
  cpc: number;
  conversionRate: number; // %
  cpa: number | null;
  roas: number;
}

export interface AggregateKPIs {
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  totalRevenue: number;
  avgCtr: number;
  avgCpc: number;
  avgConversionRate: number;
  avgCpa: number | null;
  roas: number;
}

export interface UploadRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  fileName: string;
  fileType: 'csv' | 'xlsx';
  fileSize: number;
  storagePath: string;
  rowCount: number;
  validCount: number;
  errorCount: number;
  status: 'validated' | 'imported' | 'failed';
  createdAt?: unknown;
}

export interface AnalyticsSnapshot {
  id: string;
  ownerUid: string;
  brandId: string;
  periodLabel: string;
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  totalRevenue: number;
  ctr: number;
  cpc: number;
  conversionRate: number;
  cpa: number;
  roas: number;
  createdAt?: unknown;
}

export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved';

export interface AlertRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  campaignId: string;
  campaignName: string;
  severity: AlertSeverity;
  ruleName: string;
  thresholdValue: string;
  observedValue: string;
  explanation: string;
  suggestedAction: string;
  status: AlertStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type RecommendationPriority = 'high' | 'medium' | 'low';
export type RecommendationConfidence = 'high' | 'medium' | 'low';
export type RecommendationStatus =
  | 'pending'
  | 'saved'
  | 'reviewed'
  | 'accepted'
  | 'rejected';

export interface RecommendationRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  campaignId: string;
  campaignName: string;
  priority: RecommendationPriority;
  issueIdentified: string;
  evidence: string;
  explanation: string;
  suggestedAction: string;
  estimatedImpact: string;
  confidence: RecommendationConfidence;
  status: RecommendationStatus;
  decisionNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChannelAllocationProposal {
  channel: CampaignPlatform;
  currentSpend: number;
  currentSharePct: number;
  proposedSpend: number;
  proposedSharePct: number;
  estimatedRoas: number;
  estimatedIncrementalReturn: number;
  rationale: string;
}

export interface BudgetPlanRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  planName: string;
  totalBudget: number;
  testingReservePct: number;
  selectedChannels: string[];
  allocationsSummary?: string;
  status: 'draft' | 'approved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  periodLabel: string; // e.g., "2026-07"
  historicalSales: number;
  productCosts: number;
  salaries: number;
  packaging: number;
  shipping: number;
  rent: number;
  otherExpenses: number;
  advertisingExpenses: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ForecastScenario = 'optimistic' | 'baseline' | 'conservative';
export type ForecastModelType =
  | 'Linear Regression'
  | 'Random Forest Regression'
  | 'Scenario Projection';

export interface ForecastRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  scenario: ForecastScenario;
  modelType: ForecastModelType;
  salesGrowthPct: number;
  adSpendDeltaPct: number;
  productCostDeltaPct: number;
  estimatedRevenue: number;
  estimatedExpenses: number;
  estimatedProfit: number;
  profitMarginPct: number;
  serviceStatus: 'connected' | 'demo-projection';
  createdAt?: unknown;
}

export type ReportType =
  | 'Campaign Summary'
  | 'Budget Proposal'
  | 'Financial Forecast'
  | 'Full Executive Brief';

export interface ReportRecord {
  id: string;
  ownerUid: string;
  brandId: string;
  title: string;
  reportType: ReportType;
  dateRangeLabel: string;
  summaryText: string;
  createdAt?: unknown;
}

export interface ExternalServiceStatus {
  springBootConnected: boolean;
  fastApiConnected: boolean;
  springBootUrl: string | null;
  fastApiUrl: string | null;
}

export interface ParsedUploadRow {
  rowIndex: number;
  platform: string;
  campaignName: string;
  date: string;
  impressions: number | string;
  clicks: number | string;
  spend: number | string;
  conversions: number | string;
  revenue: number | string;
  objective: string;
  errors: string[];
  isValid: boolean;
}
