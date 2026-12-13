import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db, auth } from './config';
import { handleFirestoreError, OperationType } from './errorHandler';
import type {
  UserProfile,
  BrandProfile,
  CampaignRecord,
  UploadRecord,
  AnalyticsSnapshot,
  AlertRecord,
  RecommendationRecord,
  BudgetPlanRecord,
  FinancialRecord,
  ForecastRecord,
  ReportRecord,
} from '../types';

function clampString(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function nonNeg(val: number): number {
  return Number.isFinite(val) && val >= 0 ? val : 0;
}

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authenticated user required.');
  return uid;
}

// --- Users ---
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrUpdateUserProfile(
  uid: string,
  payload: Partial<UserProfile> & { displayName: string; email: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const existing = await getDoc(doc(db, 'users', uid));
    if (!existing.exists()) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName: clampString(payload.displayName, 120) || 'ADSMART User',
        email: clampString(payload.email, 160),
        companyName: clampString(payload.companyName, 120),
        roleTitle: clampString(payload.roleTitle, 80),
        currency: payload.currency ?? 'INR',
        themePreference: payload.themePreference ?? 'obsidian',
        emailAlertsEnabled: payload.emailAlertsEnabled ?? true,
        weeklyDigestEnabled: payload.weeklyDigestEnabled ?? true,
        onboardingCompleted: payload.onboardingCompleted ?? false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (payload.displayName !== undefined)
        updates.displayName = clampString(payload.displayName, 120) || 'ADSMART User';
      if (payload.companyName !== undefined)
        updates.companyName = clampString(payload.companyName, 120);
      if (payload.roleTitle !== undefined)
        updates.roleTitle = clampString(payload.roleTitle, 80);
      if (payload.currency !== undefined) updates.currency = payload.currency;
      if (payload.themePreference !== undefined)
        updates.themePreference = payload.themePreference;
      if (payload.emailAlertsEnabled !== undefined)
        updates.emailAlertsEnabled = payload.emailAlertsEnabled;
      if (payload.weeklyDigestEnabled !== undefined)
        updates.weeklyDigestEnabled = payload.weeklyDigestEnabled;
      if (payload.onboardingCompleted !== undefined)
        updates.onboardingCompleted = payload.onboardingCompleted;

      await updateDoc(doc(db, 'users', uid), updates);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Brands ---
export async function listUserBrands(uid: string): Promise<BrandProfile[]> {
  const path = 'brands';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BrandProfile, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBrandProfile(
  data: Omit<BrandProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'brands';
  try {
    const platforms = (data.preferredPlatforms.length ? data.preferredPlatforms : ['Google Ads'])
      .slice(0, 8)
      .map((p) => clampString(p, 40));
    const docRef = await addDoc(collection(db, path), {
      ownerUid: uid,
      businessName: clampString(data.businessName, 120),
      industry: clampString(data.industry, 80),
      productOrService: clampString(data.productOrService, 240),
      targetAudience: clampString(data.targetAudience, 240),
      preferredPlatforms: platforms,
      monthlyBudget: nonNeg(data.monthlyBudget),
      campaignObjective: data.campaignObjective,
      targetCpa: nonNeg(data.targetCpa),
      targetRoas: nonNeg(data.targetRoas),
      zeroConvSpendThreshold: nonNeg(data.zeroConvSpendThreshold ?? 5000),
      lowConvCtrThreshold: nonNeg(data.lowConvCtrThreshold ?? 1.0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBrandProfile(
  brandId: string,
  data: Partial<Omit<BrandProfile, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  const path = `brands/${brandId}`;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.businessName !== undefined)
      updates.businessName = clampString(data.businessName, 120);
    if (data.industry !== undefined) updates.industry = clampString(data.industry, 80);
    if (data.productOrService !== undefined)
      updates.productOrService = clampString(data.productOrService, 240);
    if (data.targetAudience !== undefined)
      updates.targetAudience = clampString(data.targetAudience, 240);
    if (data.preferredPlatforms !== undefined) {
      updates.preferredPlatforms = (
        data.preferredPlatforms.length ? data.preferredPlatforms : ['Google Ads']
      )
        .slice(0, 8)
        .map((p) => clampString(p, 40));
    }
    if (data.monthlyBudget !== undefined) updates.monthlyBudget = nonNeg(data.monthlyBudget);
    if (data.campaignObjective !== undefined)
      updates.campaignObjective = data.campaignObjective;
    if (data.targetCpa !== undefined) updates.targetCpa = nonNeg(data.targetCpa);
    if (data.targetRoas !== undefined) updates.targetRoas = nonNeg(data.targetRoas);
    if (data.zeroConvSpendThreshold !== undefined)
      updates.zeroConvSpendThreshold = nonNeg(data.zeroConvSpendThreshold);
    if (data.lowConvCtrThreshold !== undefined)
      updates.lowConvCtrThreshold = nonNeg(data.lowConvCtrThreshold);

    await updateDoc(doc(db, 'brands', brandId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBrandProfile(brandId: string): Promise<void> {
  const path = `brands/${brandId}`;
  try {
    await deleteDoc(doc(db, 'brands', brandId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Campaigns ---
export async function listUserCampaigns(uid: string): Promise<CampaignRecord[]> {
  const path = 'campaigns';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CampaignRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCampaignRecord(
  data: Omit<CampaignRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'campaigns';
  try {
    const payload: Record<string, unknown> = {
      ownerUid: uid,
      brandId: data.brandId,
      platform: data.platform,
      campaignName: clampString(data.campaignName, 160),
      date: clampString(data.date, 32),
      impressions: nonNeg(data.impressions),
      clicks: nonNeg(data.clicks),
      spend: nonNeg(data.spend),
      conversions: nonNeg(data.conversions),
      revenue: nonNeg(data.revenue),
      objective: clampString(data.objective, 64) || 'Conversions',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (data.uploadId && /^[a-zA-Z0-9_-]+$/.test(data.uploadId)) {
      payload.uploadId = data.uploadId;
    }
    const docRef = await addDoc(collection(db, path), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function batchCreateCampaignRecords(
  records: Array<Omit<CampaignRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>>,
): Promise<string[]> {
  const uid = requireUid();
  const path = 'campaigns';
  try {
    const createdIds: string[] = [];
    const chunkSize = 200;
    for (let i = 0; i < records.length; i += chunkSize) {
      const chunk = records.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const ref = doc(collection(db, path));
        createdIds.push(ref.id);
        const payload: Record<string, unknown> = {
          ownerUid: uid,
          brandId: item.brandId,
          platform: item.platform,
          campaignName: clampString(item.campaignName, 160),
          date: clampString(item.date, 32),
          impressions: nonNeg(item.impressions),
          clicks: nonNeg(item.clicks),
          spend: nonNeg(item.spend),
          conversions: nonNeg(item.conversions),
          revenue: nonNeg(item.revenue),
          objective: clampString(item.objective, 64) || 'Conversions',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.uploadId && /^[a-zA-Z0-9_-]+$/.test(item.uploadId)) {
          payload.uploadId = item.uploadId;
        }
        batch.set(ref, payload);
      }
      await batch.commit();
    }
    return createdIds;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCampaignRecord(
  campaignId: string,
  data: Partial<Omit<CampaignRecord, 'id' | 'ownerUid' | 'brandId' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.platform !== undefined) updates.platform = data.platform;
    if (data.campaignName !== undefined)
      updates.campaignName = clampString(data.campaignName, 160);
    if (data.date !== undefined) updates.date = clampString(data.date, 32);
    if (data.impressions !== undefined) updates.impressions = nonNeg(data.impressions);
    if (data.clicks !== undefined) updates.clicks = nonNeg(data.clicks);
    if (data.spend !== undefined) updates.spend = nonNeg(data.spend);
    if (data.conversions !== undefined) updates.conversions = nonNeg(data.conversions);
    if (data.revenue !== undefined) updates.revenue = nonNeg(data.revenue);
    if (data.objective !== undefined) updates.objective = clampString(data.objective, 64);

    await updateDoc(doc(db, 'campaigns', campaignId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampaignRecord(campaignId: string): Promise<void> {
  const path = `campaigns/${campaignId}`;
  try {
    await deleteDoc(doc(db, 'campaigns', campaignId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Uploads ---
export async function listUserUploads(uid: string): Promise<UploadRecord[]> {
  const path = 'uploads';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UploadRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUploadRecord(
  data: Omit<UploadRecord, 'id' | 'ownerUid' | 'createdAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'uploads';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      fileName: clampString(data.fileName, 180),
      fileType: data.fileType,
      fileSize: nonNeg(data.fileSize),
      storagePath: clampString(data.storagePath, 320),
      rowCount: nonNeg(data.rowCount),
      validCount: nonNeg(data.validCount),
      errorCount: nonNeg(data.errorCount),
      status: data.status,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Analytics Snapshots ---
export async function saveAnalyticsSnapshot(
  data: Omit<AnalyticsSnapshot, 'id' | 'ownerUid' | 'createdAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'analytics';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      periodLabel: clampString(data.periodLabel, 80),
      totalSpend: nonNeg(data.totalSpend),
      totalImpressions: nonNeg(data.totalImpressions),
      totalClicks: nonNeg(data.totalClicks),
      totalConversions: nonNeg(data.totalConversions),
      totalRevenue: nonNeg(data.totalRevenue),
      ctr: nonNeg(data.ctr),
      cpc: nonNeg(data.cpc),
      conversionRate: nonNeg(data.conversionRate),
      cpa: nonNeg(data.cpa),
      roas: nonNeg(data.roas),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Alerts ---
export async function listUserAlerts(uid: string): Promise<AlertRecord[]> {
  const path = 'alerts';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AlertRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAlertRecord(
  data: Omit<AlertRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'alerts';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      campaignId: data.campaignId,
      campaignName: clampString(data.campaignName, 160),
      severity: data.severity,
      ruleName: clampString(data.ruleName, 120),
      thresholdValue: clampString(data.thresholdValue, 64),
      observedValue: clampString(data.observedValue, 64),
      explanation: clampString(data.explanation, 400),
      suggestedAction: clampString(data.suggestedAction, 300),
      status: data.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAlertStatus(
  alertId: string,
  status: AlertRecord['status'],
): Promise<void> {
  const path = `alerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'alerts', alertId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Recommendations ---
export async function listUserRecommendations(uid: string): Promise<RecommendationRecord[]> {
  const path = 'recommendations';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RecommendationRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRecommendationRecord(
  data: Omit<RecommendationRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'recommendations';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      campaignId: data.campaignId,
      campaignName: clampString(data.campaignName, 160),
      priority: data.priority,
      issueIdentified: clampString(data.issueIdentified, 200),
      evidence: clampString(data.evidence, 300),
      explanation: clampString(data.explanation, 400),
      suggestedAction: clampString(data.suggestedAction, 300),
      estimatedImpact: clampString(data.estimatedImpact, 160),
      confidence: data.confidence,
      status: data.status,
      decisionNotes: clampString(data.decisionNotes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRecommendationDecision(
  recommendationId: string,
  status: RecommendationRecord['status'],
  decisionNotes?: string,
): Promise<void> {
  const path = `recommendations/${recommendationId}`;
  try {
    await updateDoc(doc(db, 'recommendations', recommendationId), {
      status,
      decisionNotes: clampString(decisionNotes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Budget Plans ---
export async function listUserBudgetPlans(uid: string): Promise<BudgetPlanRecord[]> {
  const path = 'budgetPlans';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BudgetPlanRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBudgetPlanRecord(
  data: Omit<BudgetPlanRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'budgetPlans';
  try {
    const channels = (data.selectedChannels.length ? data.selectedChannels : ['Google Ads'])
      .slice(0, 8)
      .map((c) => clampString(c, 40));
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      planName: clampString(data.planName, 120),
      totalBudget: nonNeg(data.totalBudget),
      testingReservePct: Math.min(100, nonNeg(data.testingReservePct)),
      selectedChannels: channels,
      allocationsSummary: clampString(data.allocationsSummary, 600),
      status: data.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Financial Records ---
export async function listUserFinancialRecords(uid: string): Promise<FinancialRecord[]> {
  const path = 'financialRecords';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FinancialRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFinancialRecord(
  data: Omit<FinancialRecord, 'id' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'financialRecords';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      periodLabel: clampString(data.periodLabel, 40),
      historicalSales: nonNeg(data.historicalSales),
      productCosts: nonNeg(data.productCosts),
      salaries: nonNeg(data.salaries),
      packaging: nonNeg(data.packaging),
      shipping: nonNeg(data.shipping),
      rent: nonNeg(data.rent),
      otherExpenses: nonNeg(data.otherExpenses),
      advertisingExpenses: nonNeg(data.advertisingExpenses),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFinancialRecord(recordId: string): Promise<void> {
  const path = `financialRecords/${recordId}`;
  try {
    await deleteDoc(doc(db, 'financialRecords', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Forecasts ---
export async function listUserForecasts(uid: string): Promise<ForecastRecord[]> {
  const path = 'forecasts';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ForecastRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createForecastRecord(
  data: Omit<ForecastRecord, 'id' | 'ownerUid' | 'createdAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'forecasts';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      scenario: data.scenario,
      modelType: data.modelType,
      salesGrowthPct: data.salesGrowthPct,
      adSpendDeltaPct: data.adSpendDeltaPct,
      productCostDeltaPct: data.productCostDeltaPct,
      estimatedRevenue: nonNeg(data.estimatedRevenue),
      estimatedExpenses: nonNeg(data.estimatedExpenses),
      estimatedProfit: data.estimatedProfit,
      profitMarginPct: data.profitMarginPct,
      serviceStatus: data.serviceStatus,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Reports ---
export async function listUserReports(uid: string): Promise<ReportRecord[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReportRecord(
  data: Omit<ReportRecord, 'id' | 'ownerUid' | 'createdAt'>,
): Promise<string> {
  const uid = requireUid();
  const path = 'reports';
  try {
    const ref = await addDoc(collection(db, path), {
      ownerUid: uid,
      brandId: data.brandId,
      title: clampString(data.title, 160),
      reportType: data.reportType,
      dateRangeLabel: clampString(data.dateRangeLabel, 80),
      summaryText: clampString(data.summaryText, 800),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
