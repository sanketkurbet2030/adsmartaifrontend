import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  DEMO_ALERTS,
  DEMO_BRANDS,
  DEMO_BUDGET_PLANS,
  DEMO_CAMPAIGNS,
  DEMO_FINANCIAL_RECORDS,
  DEMO_RECOMMENDATIONS,
  DEMO_REPORTS,
  DEMO_UPLOADS,
} from '../services/demoData';
import {
  batchCreateCampaignRecords,
  createAlertRecord,
  createBrandProfile,
  createBudgetPlanRecord,
  createCampaignRecord,
  createFinancialRecord,
  createForecastRecord,
  createOrUpdateUserProfile,
  createRecommendationRecord,
  createReportRecord,
  createUploadRecord,
  deleteBrandProfile,
  deleteCampaignRecord,
  deleteFinancialRecord,
  listUserAlerts,
  listUserBrands,
  listUserBudgetPlans,
  listUserCampaigns,
  listUserFinancialRecords,
  listUserForecasts,
  listUserRecommendations,
  listUserReports,
  listUserUploads,
  updateAlertStatus,
  updateBrandProfile,
  updateCampaignRecord,
  updateRecommendationDecision,
} from '../firebase/firestore';
import {
  evaluateCampaignIssues,
  generateRuleBasedRecommendations,
} from '../services/analyticsService';
import { filterByDateRange } from '../utils/formatters';
import type {
  AlertRecord,
  BrandProfile,
  BudgetPlanRecord,
  CampaignRecord,
  CurrencyCode,
  DateRangePreset,
  FinancialRecord,
  ForecastRecord,
  RecommendationRecord,
  ReportRecord,
  ThemePreference,
  UploadRecord,
} from '../types';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface WorkspaceContextValue {
  brands: BrandProfile[];
  selectedBrandId: string;
  setSelectedBrandId: (id: string) => void;
  activeBrand: BrandProfile | null;
  dateRange: DateRangePreset;
  setDateRange: (preset: DateRangePreset) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  currency: CurrencyCode;
  themePreference: ThemePreference;
  loadingData: boolean;
  dataError: string | null;

  // Brand-scoped collections
  campaigns: CampaignRecord[];
  filteredCampaigns: CampaignRecord[];
  uploads: UploadRecord[];
  alerts: AlertRecord[];
  recommendations: RecommendationRecord[];
  budgetPlans: BudgetPlanRecord[];
  financialRecords: FinancialRecord[];
  forecasts: ForecastRecord[];
  reports: ReportRecord[];

  // Toast
  toasts: ToastNotice[];
  notify: (type: ToastNotice['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Actions
  reloadAll: () => Promise<void>;
  saveBrand: (data: Omit<BrandProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  editBrand: (brandId: string, data: Partial<Omit<BrandProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  removeBrand: (brandId: string) => Promise<void>;

  addCampaign: (data: Omit<CampaignRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  editCampaign: (id: string, data: Partial<Omit<CampaignRecord, 'id' | 'ownerUid' | 'brandId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  removeCampaign: (id: string) => Promise<void>;

  importCampaignBatch: (params: {
    brandId: string;
    fileName: string;
    fileType: 'csv' | 'xlsx';
    fileSize: number;
    storagePath: string;
    rowCount: number;
    errorCount: number;
    rows: Array<Omit<CampaignRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>>;
  }) => Promise<void>;

  acknowledgeAlert: (alertId: string) => Promise<void>;
  resolveAlert: (alertId: string) => Promise<void>;
  runIssueScan: () => Promise<number>;

  reviewRecommendation: (
    recId: string,
    status: RecommendationRecord['status'],
    notes?: string,
  ) => Promise<void>;
  generateRecommendationsFromData: () => Promise<number>;

  saveBudgetPlan: (data: Omit<BudgetPlanRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  addFinancialRecord: (data: Omit<FinancialRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  removeFinancialRecord: (id: string) => Promise<void>;
  saveForecast: (data: Omit<ForecastRecord, 'id' | 'ownerUid' | 'createdAt'>) => Promise<void>;
  logReport: (data: Omit<ReportRecord, 'id' | 'ownerUid' | 'createdAt'>) => Promise<void>;
  updatePreferences: (updates: {
    displayName?: string;
    companyName?: string;
    roleTitle?: string;
    currency?: CurrencyCode;
    themePreference?: ThemePreference;
    emailAlertsEnabled?: boolean;
    weeklyDigestEnabled?: boolean;
  }) => Promise<void>;
  loadSampleStarterForUser: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, userProfile, authReady, isDemoMode, refreshUserProfile } = useAuth();

  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [dateRange, setDateRange] = useState<DateRangePreset>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [allCampaigns, setAllCampaigns] = useState<CampaignRecord[]>([]);
  const [allUploads, setAllUploads] = useState<UploadRecord[]>([]);
  const [allAlerts, setAllAlerts] = useState<AlertRecord[]>([]);
  const [allRecommendations, setAllRecommendations] = useState<RecommendationRecord[]>([]);
  const [allBudgetPlans, setAllBudgetPlans] = useState<BudgetPlanRecord[]>([]);
  const [allFinancialRecords, setAllFinancialRecords] = useState<FinancialRecord[]>([]);
  const [allForecasts, setAllForecasts] = useState<ForecastRecord[]>([]);
  const [allReports, setAllReports] = useState<ReportRecord[]>([]);
  const [demoCurrency, setDemoCurrency] = useState<CurrencyCode>('INR');
  const [demoTheme, setDemoTheme] = useState<ThemePreference>('obsidian');
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const notify = useCallback((type: ToastNotice['type'], message: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reloadAll = useCallback(async () => {
    if (isDemoMode) {
      setBrands(DEMO_BRANDS);
      setAllCampaigns(DEMO_CAMPAIGNS);
      setAllUploads(DEMO_UPLOADS);
      setAllAlerts(DEMO_ALERTS);
      setAllRecommendations(DEMO_RECOMMENDATIONS);
      setAllBudgetPlans(DEMO_BUDGET_PLANS);
      setAllFinancialRecords(DEMO_FINANCIAL_RECORDS);
      setAllForecasts([]);
      setAllReports(DEMO_REPORTS);
      setSelectedBrandId((prev) =>
        DEMO_BRANDS.some((b) => b.id === prev) ? prev : DEMO_BRANDS[0].id,
      );
      setDataError(null);
      return;
    }

    if (!authReady || !user) {
      setBrands([]);
      setAllCampaigns([]);
      setAllUploads([]);
      setAllAlerts([]);
      setAllRecommendations([]);
      setAllBudgetPlans([]);
      setAllFinancialRecords([]);
      setAllForecasts([]);
      setAllReports([]);
      return;
    }

    setLoadingData(true);
    setDataError(null);
    try {
      const uid = user.uid;
      const [b, c, u, a, rec, bp, fin, fc, rep] = await Promise.all([
        listUserBrands(uid),
        listUserCampaigns(uid),
        listUserUploads(uid),
        listUserAlerts(uid),
        listUserRecommendations(uid),
        listUserBudgetPlans(uid),
        listUserFinancialRecords(uid),
        listUserForecasts(uid),
        listUserReports(uid),
      ]);
      setBrands(b);
      setAllCampaigns(c);
      setAllUploads(u);
      setAllAlerts(a);
      setAllRecommendations(rec);
      setAllBudgetPlans(bp);
      setAllFinancialRecords(fin);
      setAllForecasts(fc);
      setAllReports(rep);
      setSelectedBrandId((prev) => (b.some((item) => item.id === prev) ? prev : b[0]?.id ?? ''));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load workspace data.';
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  }, [isDemoMode, authReady, user]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  const activeBrand = useMemo(
    () => brands.find((b) => b.id === selectedBrandId) ?? brands[0] ?? null,
    [brands, selectedBrandId],
  );

  const brandIdFilter = activeBrand?.id ?? '';

  const campaigns = useMemo(
    () => allCampaigns.filter((c) => !brandIdFilter || c.brandId === brandIdFilter),
    [allCampaigns, brandIdFilter],
  );

  const filteredCampaigns = useMemo(() => {
    const dated = filterByDateRange(campaigns, dateRange);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dated;
    return dated.filter(
      (c) =>
        c.campaignName.toLowerCase().includes(q) ||
        c.platform.toLowerCase().includes(q) ||
        c.objective.toLowerCase().includes(q),
    );
  }, [campaigns, dateRange, searchQuery]);

  const uploads = useMemo(
    () => allUploads.filter((u) => !brandIdFilter || u.brandId === brandIdFilter),
    [allUploads, brandIdFilter],
  );
  const alerts = useMemo(
    () => allAlerts.filter((a) => !brandIdFilter || a.brandId === brandIdFilter),
    [allAlerts, brandIdFilter],
  );
  const recommendations = useMemo(
    () => allRecommendations.filter((r) => !brandIdFilter || r.brandId === brandIdFilter),
    [allRecommendations, brandIdFilter],
  );
  const budgetPlans = useMemo(
    () => allBudgetPlans.filter((b) => !brandIdFilter || b.brandId === brandIdFilter),
    [allBudgetPlans, brandIdFilter],
  );
  const financialRecords = useMemo(
    () => allFinancialRecords.filter((f) => !brandIdFilter || f.brandId === brandIdFilter),
    [allFinancialRecords, brandIdFilter],
  );
  const forecasts = useMemo(
    () => allForecasts.filter((f) => !brandIdFilter || f.brandId === brandIdFilter),
    [allForecasts, brandIdFilter],
  );
  const reports = useMemo(
    () => allReports.filter((r) => !brandIdFilter || r.brandId === brandIdFilter),
    [allReports, brandIdFilter],
  );

  const currency: CurrencyCode = isDemoMode ? demoCurrency : userProfile?.currency ?? 'INR';
  const themePreference: ThemePreference = isDemoMode
    ? demoTheme
    : userProfile?.themePreference ?? 'obsidian';

  // --- CRUD Actions (split cleanly between Demo Mode local state and Authenticated Firestore) ---
  const saveBrand = useCallback(
    async (data: Omit<BrandProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => {
      if (isDemoMode) {
        const newId = `demo-brand-${Date.now()}`;
        const created: BrandProfile = { ...data, id: newId, ownerUid: 'demo-user' };
        setBrands((prev) => [...prev, created]);
        setSelectedBrandId(newId);
        notify('success', `Brand "${data.businessName}" added to demo workspace.`);
        return newId;
      }
      const newId = await createBrandProfile(data);
      await reloadAll();
      setSelectedBrandId(newId);
      notify('success', `Brand "${data.businessName}" saved.`);
      return newId;
    },
    [isDemoMode, reloadAll, notify],
  );

  const editBrand = useCallback(
    async (
      brandId: string,
      data: Partial<Omit<BrandProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>>,
    ) => {
      if (isDemoMode) {
        setBrands((prev) => prev.map((b) => (b.id === brandId ? { ...b, ...data } : b)));
        notify('success', 'Demo brand updated.');
        return;
      }
      await updateBrandProfile(brandId, data);
      await reloadAll();
      notify('success', 'Brand settings updated.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const removeBrand = useCallback(
    async (brandId: string) => {
      if (isDemoMode) {
        setBrands((prev) => prev.filter((b) => b.id !== brandId));
        notify('info', 'Demo brand removed.');
        return;
      }
      await deleteBrandProfile(brandId);
      await reloadAll();
      notify('info', 'Brand profile deleted.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const addCampaign = useCallback(
    async (data: Omit<CampaignRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => {
      if (isDemoMode) {
        const created: CampaignRecord = {
          ...data,
          id: `demo-cmp-${Date.now()}`,
          ownerUid: 'demo-user',
        };
        setAllCampaigns((prev) => [created, ...prev]);
        notify('success', `Campaign "${data.campaignName}" added.`);
        return;
      }
      await createCampaignRecord(data);
      await reloadAll();
      notify('success', `Campaign "${data.campaignName}" saved.`);
    },
    [isDemoMode, reloadAll, notify],
  );

  const editCampaign = useCallback(
    async (
      id: string,
      data: Partial<Omit<CampaignRecord, 'id' | 'ownerUid' | 'brandId' | 'createdAt' | 'updatedAt'>>,
    ) => {
      if (isDemoMode) {
        setAllCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
        notify('success', 'Campaign updated.');
        return;
      }
      await updateCampaignRecord(id, data);
      await reloadAll();
      notify('success', 'Campaign updated.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const removeCampaign = useCallback(
    async (id: string) => {
      if (isDemoMode) {
        setAllCampaigns((prev) => prev.filter((c) => c.id !== id));
        notify('info', 'Campaign deleted.');
        return;
      }
      await deleteCampaignRecord(id);
      await reloadAll();
      notify('info', 'Campaign deleted.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const importCampaignBatch = useCallback(
    async (params: {
      brandId: string;
      fileName: string;
      fileType: 'csv' | 'xlsx';
      fileSize: number;
      storagePath: string;
      rowCount: number;
      errorCount: number;
      rows: Array<Omit<CampaignRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>>;
    }) => {
      if (isDemoMode) {
        const uplId = `demo-upl-${Date.now()}`;
        const newCampaigns: CampaignRecord[] = params.rows.map((r, i) => ({
          ...r,
          id: `demo-imp-${Date.now()}-${i}`,
          ownerUid: 'demo-user',
          uploadId: uplId,
        }));
        const newUpload: UploadRecord = {
          id: uplId,
          ownerUid: 'demo-user',
          brandId: params.brandId,
          fileName: params.fileName,
          fileType: params.fileType,
          fileSize: params.fileSize,
          storagePath: params.storagePath,
          rowCount: params.rowCount,
          validCount: params.rows.length,
          errorCount: params.errorCount,
          status: 'imported',
        };
        setAllCampaigns((prev) => [...newCampaigns, ...prev]);
        setAllUploads((prev) => [newUpload, ...prev]);
        notify('success', `Imported ${params.rows.length} validated campaign rows.`);
        return;
      }

      const uploadId = await createUploadRecord({
        brandId: params.brandId,
        fileName: params.fileName,
        fileType: params.fileType,
        fileSize: params.fileSize,
        storagePath: params.storagePath,
        rowCount: params.rowCount,
        validCount: params.rows.length,
        errorCount: params.errorCount,
        status: 'imported',
      });
      await batchCreateCampaignRecords(params.rows.map((r) => ({ ...r, uploadId })));
      await reloadAll();
      notify('success', `Imported ${params.rows.length} campaign records to Firestore.`);
    },
    [isDemoMode, reloadAll, notify],
  );

  const acknowledgeAlert = useCallback(
    async (alertId: string) => {
      if (isDemoMode) {
        setAllAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, status: 'acknowledged' } : a)),
        );
        notify('info', 'Alert acknowledged.');
        return;
      }
      await updateAlertStatus(alertId, 'acknowledged');
      await reloadAll();
      notify('info', 'Alert acknowledged.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const resolveAlert = useCallback(
    async (alertId: string) => {
      if (isDemoMode) {
        setAllAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, status: 'resolved' } : a)),
        );
        notify('success', 'Alert marked as resolved.');
        return;
      }
      await updateAlertStatus(alertId, 'resolved');
      await reloadAll();
      notify('success', 'Alert marked as resolved.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const runIssueScan = useCallback(async () => {
    if (!activeBrand) return 0;
    const detected = evaluateCampaignIssues(campaigns, activeBrand);
    const existingKeys = new Set(alerts.map((a) => `${a.campaignId}::${a.ruleName}`));
    const fresh = detected.filter((d) => !existingKeys.has(`${d.campaignId}::${d.ruleName}`));
    if (fresh.length === 0) {
      notify('info', 'No new rule threshold violations detected.');
      return 0;
    }
    if (isDemoMode) {
      const newItems: AlertRecord[] = fresh.map((f, i) => ({
        ...f,
        id: `demo-alt-scan-${Date.now()}-${i}`,
        ownerUid: 'demo-user',
      }));
      setAllAlerts((prev) => [...newItems, ...prev]);
      notify('success', `Detected ${fresh.length} new issue(s) against brand thresholds.`);
      return fresh.length;
    }
    for (const item of fresh) {
      await createAlertRecord(item);
    }
    await reloadAll();
    notify('success', `Detected and saved ${fresh.length} new alert(s).`);
    return fresh.length;
  }, [activeBrand, campaigns, alerts, isDemoMode, reloadAll, notify]);

  const reviewRecommendation = useCallback(
    async (recId: string, status: RecommendationRecord['status'], notes?: string) => {
      if (isDemoMode) {
        setAllRecommendations((prev) =>
          prev.map((r) =>
            r.id === recId
              ? { ...r, status, decisionNotes: notes ?? r.decisionNotes }
              : r,
          ),
        );
        notify('success', `Recommendation marked as ${status}.`);
        return;
      }
      await updateRecommendationDecision(recId, status, notes);
      await reloadAll();
      notify('success', `Recommendation marked as ${status}.`);
    },
    [isDemoMode, reloadAll, notify],
  );

  const generateRecommendationsFromData = useCallback(async () => {
    if (!activeBrand) return 0;
    const generated = generateRuleBasedRecommendations(campaigns, activeBrand);
    const existingKeys = new Set(
      recommendations.map((r) => `${r.campaignId}::${r.issueIdentified}`),
    );
    const fresh = generated.filter(
      (g) => !existingKeys.has(`${g.campaignId}::${g.issueIdentified}`),
    );
    if (fresh.length === 0) {
      notify('info', 'Recommendations are already up to date for current campaign records.');
      return 0;
    }
    if (isDemoMode) {
      const items: RecommendationRecord[] = fresh.map((f, i) => ({
        ...f,
        id: `demo-rec-gen-${Date.now()}-${i}`,
        ownerUid: 'demo-user',
      }));
      setAllRecommendations((prev) => [...items, ...prev]);
      notify('success', `Synthesized ${fresh.length} rule-based recommendation(s).`);
      return fresh.length;
    }
    for (const item of fresh) {
      await createRecommendationRecord(item);
    }
    await reloadAll();
    notify('success', `Created ${fresh.length} rule-based recommendation(s).`);
    return fresh.length;
  }, [activeBrand, campaigns, recommendations, isDemoMode, reloadAll, notify]);

  const saveBudgetPlan = useCallback(
    async (data: Omit<BudgetPlanRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => {
      if (isDemoMode) {
        setAllBudgetPlans((prev) => [
          { ...data, id: `demo-bp-${Date.now()}`, ownerUid: 'demo-user' },
          ...prev,
        ]);
        notify('success', `Budget plan "${data.planName}" saved.`);
        return;
      }
      await createBudgetPlanRecord(data);
      await reloadAll();
      notify('success', `Budget plan "${data.planName}" saved to Firestore.`);
    },
    [isDemoMode, reloadAll, notify],
  );

  const addFinancialRecord = useCallback(
    async (data: Omit<FinancialRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => {
      if (isDemoMode) {
        setAllFinancialRecords((prev) => [
          ...prev,
          { ...data, id: `demo-fin-${Date.now()}`, ownerUid: 'demo-user' },
        ]);
        notify('success', `Financial record for ${data.periodLabel} added.`);
        return;
      }
      await createFinancialRecord(data);
      await reloadAll();
      notify('success', `Financial record for ${data.periodLabel} saved.`);
    },
    [isDemoMode, reloadAll, notify],
  );

  const removeFinancialRecord = useCallback(
    async (id: string) => {
      if (isDemoMode) {
        setAllFinancialRecords((prev) => prev.filter((f) => f.id !== id));
        notify('info', 'Financial record removed.');
        return;
      }
      await deleteFinancialRecord(id);
      await reloadAll();
      notify('info', 'Financial record deleted.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const saveForecast = useCallback(
    async (data: Omit<ForecastRecord, 'id' | 'ownerUid' | 'createdAt'>) => {
      if (isDemoMode) {
        setAllForecasts((prev) => [
          { ...data, id: `demo-fc-${Date.now()}`, ownerUid: 'demo-user' },
          ...prev,
        ]);
        notify('success', 'Scenario projection snapshot saved.');
        return;
      }
      await createForecastRecord(data);
      await reloadAll();
      notify('success', 'Scenario projection saved to Firestore.');
    },
    [isDemoMode, reloadAll, notify],
  );

  const logReport = useCallback(
    async (data: Omit<ReportRecord, 'id' | 'ownerUid' | 'createdAt'>) => {
      if (isDemoMode) {
        setAllReports((prev) => [
          { ...data, id: `demo-rep-${Date.now()}`, ownerUid: 'demo-user' },
          ...prev,
        ]);
        notify('success', `Report "${data.title}" generated.`);
        return;
      }
      await createReportRecord(data);
      await reloadAll();
      notify('success', `Report "${data.title}" logged.`);
    },
    [isDemoMode, reloadAll, notify],
  );

  const updatePreferences = useCallback(
    async (updates: {
      displayName?: string;
      companyName?: string;
      roleTitle?: string;
      currency?: CurrencyCode;
      themePreference?: ThemePreference;
      emailAlertsEnabled?: boolean;
      weeklyDigestEnabled?: boolean;
    }) => {
      if (isDemoMode) {
        if (updates.currency) setDemoCurrency(updates.currency);
        if (updates.themePreference) setDemoTheme(updates.themePreference);
        notify('success', 'Demo preferences updated.');
        return;
      }
      if (!user) return;
      await createOrUpdateUserProfile(user.uid, {
        displayName: updates.displayName ?? userProfile?.displayName ?? 'ADSMART Member',
        email: user.email ?? userProfile?.email ?? 'member@adsmart.local',
        ...updates,
      });
      await refreshUserProfile();
      notify('success', 'Profile & preferences saved.');
    },
    [isDemoMode, user, userProfile, refreshUserProfile, notify],
  );

  const loadSampleStarterForUser = useCallback(async () => {
    if (isDemoMode || !user || !activeBrand) return;
    const starterCampaigns = DEMO_CAMPAIGNS.filter(
      (c) => c.brandId === 'demo-brand-veloce',
    )
      .slice(0, 6)
      .map((c) => ({
        brandId: activeBrand.id,
        platform: c.platform,
        campaignName: c.campaignName,
        date: c.date,
        impressions: c.impressions,
        clicks: c.clicks,
        spend: c.spend,
        conversions: c.conversions,
        revenue: c.revenue,
        objective: c.objective,
      }));
    await batchCreateCampaignRecords(starterCampaigns);
    const starterFinancial = DEMO_FINANCIAL_RECORDS.filter(
      (f) => f.brandId === 'demo-brand-veloce',
    ).slice(0, 4);
    for (const f of starterFinancial) {
      await createFinancialRecord({
        brandId: activeBrand.id,
        periodLabel: f.periodLabel,
        historicalSales: f.historicalSales,
        productCosts: f.productCosts,
        salaries: f.salaries,
        packaging: f.packaging,
        shipping: f.shipping,
        rent: f.rent,
        otherExpenses: f.otherExpenses,
        advertisingExpenses: f.advertisingExpenses,
      });
    }
    await reloadAll();
    notify('success', 'Loaded starter campaign & financial records into your brand.');
  }, [isDemoMode, user, activeBrand, reloadAll, notify]);

  return (
    <WorkspaceContext.Provider
      value={{
        brands,
        selectedBrandId,
        setSelectedBrandId,
        activeBrand,
        dateRange,
        setDateRange,
        searchQuery,
        setSearchQuery,
        currency,
        themePreference,
        loadingData,
        dataError,
        campaigns,
        filteredCampaigns,
        uploads,
        alerts,
        recommendations,
        budgetPlans,
        financialRecords,
        forecasts,
        reports,
        toasts,
        notify,
        dismissToast,
        reloadAll,
        saveBrand,
        editBrand,
        removeBrand,
        addCampaign,
        editCampaign,
        removeCampaign,
        importCampaignBatch,
        acknowledgeAlert,
        resolveAlert,
        runIssueScan,
        reviewRecommendation,
        generateRecommendationsFromData,
        saveBudgetPlan,
        addFinancialRecord,
        removeFinancialRecord,
        saveForecast,
        logReport,
        updatePreferences,
        loadSampleStarterForUser,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
