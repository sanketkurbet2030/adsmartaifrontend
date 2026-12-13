import { Suspense, lazy, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Save } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  computeBudgetOptimizationPreview,
  getExternalServiceStatus,
} from '../../services/analyticsService';
import { formatCurrency } from '../../utils/formatters';
import type { CampaignPlatform } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

const BudgetAllocation3D = lazy(() => import('../../components/3d/BudgetAllocation3D'));

const CHANNEL_LIST: CampaignPlatform[] = [
  'Google Ads',
  'Instagram Ads',
  'Facebook Ads',
  'YouTube Ads',
  'LinkedIn Ads',
];

export default function BudgetPlannerPage() {
  const { activeBrand, campaigns, budgetPlans, currency, saveBudgetPlan } = useWorkspace();
  const serviceStatus = getExternalServiceStatus();

  const [planName, setPlanName] = useState('Monthly Channel Allocation Plan');
  const [totalBudget, setTotalBudget] = useState(
    String(activeBrand?.monthlyBudget ?? 300000),
  );
  const [selectedChannels, setSelectedChannels] = useState<CampaignPlatform[]>([
    'Google Ads',
    'Instagram Ads',
    'Facebook Ads',
    'YouTube Ads',
  ]);
  const [minPct, setMinPct] = useState('10');
  const [maxPct, setMaxPct] = useState('50');
  const [testingReservePct, setTestingReservePct] = useState('10');
  const [saving, setSaving] = useState(false);

  const toggleChannel = (ch: CampaignPlatform) => {
    setSelectedChannels((prev) =>
      prev.includes(ch)
        ? prev.length > 1
          ? prev.filter((item) => item !== ch)
          : prev
        : [...prev, ch],
    );
  };

  const simulation = useMemo(() => {
    return computeBudgetOptimizationPreview({
      totalBudget: Math.max(0, Number(totalBudget) || 0),
      selectedChannels,
      minPct: Math.max(0, Number(minPct) || 0),
      maxPct: Math.max(5, Number(maxPct) || 100),
      testingReservePct: Math.max(0, Math.min(50, Number(testingReservePct) || 0)),
      campaigns,
    });
  }, [totalBudget, selectedChannels, minPct, maxPct, testingReservePct, campaigns]);

  const handleSave = async (status: 'draft' | 'approved') => {
    if (!activeBrand) return;
    setSaving(true);
    try {
      const summary = simulation.allocations
        .map(
          (a) =>
            `${a.channel} ${a.proposedSharePct.toFixed(1)}% (${formatCurrency(a.proposedSpend, currency)})`,
        )
        .join(' · ');
      await saveBudgetPlan({
        brandId: activeBrand.id,
        planName: planName.trim() || 'Budget Plan',
        totalBudget: Math.max(0, Number(totalBudget) || 0),
        testingReservePct: Math.max(0, Math.min(50, Number(testingReservePct) || 0)),
        selectedChannels,
        allocationsSummary: summary.slice(0, 580),
        status,
      });
    } finally {
      setSaving(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Brand Profile Required"
        description="Select or create a brand profile to plan channel budgets."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Budget Planner</h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            Diminishing-returns channel allocation preview for {activeBrand.businessName}. All
            proposed allocations are estimates.
          </p>
        </div>

        <div className="text-xs px-3 py-1.5 rounded-lg bg-[#17231D] border border-[#24362C] text-[#A5B0A8]">
          Optimization Backend:{' '}
          <span className="text-[#D5B77A] font-medium">
            {serviceStatus.fastApiConnected
              ? 'FastAPI Connected'
              : 'Heuristic Preview (FastAPI Disconnected)'}
          </span>
        </div>
      </div>

      {/* Controls & 3D Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Plan Name</label>
              <input
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Total Monthly Budget</label>
              <input
                type="number"
                min={0}
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A5B0A8] mb-2">
              Selected Advertising Channels
            </label>
            <div className="flex flex-wrap gap-2">
              {CHANNEL_LIST.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    selectedChannels.includes(ch)
                      ? 'bg-[#1E3027] border-[#16A34A] text-[#F2F3EF]'
                      : 'bg-[#101713] border-[#2A3F33] text-[#A5B0A8]'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Min Channel (%)</label>
              <input
                type="number"
                min={0}
                max={50}
                value={minPct}
                onChange={(e) => setMinPct(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Max Channel (%)</label>
              <input
                type="number"
                min={10}
                max={100}
                value={maxPct}
                onChange={(e) => setMaxPct(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Testing Reserve (%)</label>
              <input
                type="number"
                min={0}
                max={50}
                value={testingReservePct}
                onChange={(e) => setTestingReservePct(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#24362C]">
            <div className="text-xs text-[#A5B0A8] font-mono tabular-nums">
              Allocatable: {formatCurrency(simulation.allocatableBudget, currency)} · Testing
              Reserve: {formatCurrency(simulation.testingReserveAmount, currency)}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#F2F3EF]"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('approved')}
                className="px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg"
              >
                Approve Plan
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F2F3EF]">
            3D Allocation Geometry (Estimated)
          </h2>
          <Suspense
            fallback={
              <div className="h-56 w-full rounded-xl bg-[#101713] border border-[#24362C]" />
            }
          >
            <BudgetAllocation3D
              allocations={simulation.allocations}
              testingReservePct={Number(testingReservePct) || 0}
            />
          </Suspense>

          {simulation.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/50 text-xs text-amber-200 space-y-1">
              {simulation.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          )}

          <ul className="text-[11px] text-[#A5B0A8] space-y-1 list-disc pl-4">
            {simulation.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Comparison Chart + Channel Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
            Current vs Proposed Spend (Estimate)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={simulation.allocations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                <XAxis dataKey="channel" stroke="#A5B0A8" fontSize={11} />
                <YAxis stroke="#A5B0A8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
                <Bar dataKey="currentSpend" name="Current Spend" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="proposedSpend" name="Proposed (Est.)" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#17231D] border border-[#24362C] rounded-xl p-6 overflow-x-auto">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
            Proposed Channel Distribution (Estimates)
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                <th className="py-2 pr-3">Channel</th>
                <th className="py-2 px-3 text-right">Current Spend</th>
                <th className="py-2 px-3 text-right">Proposed Share</th>
                <th className="py-2 px-3 text-right">Proposed Spend</th>
                <th className="py-2 px-3 text-right">Est. Marginal ROAS</th>
                <th className="py-2 pl-3 text-right">Est. Gross Return</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24362C]">
              {simulation.allocations.map((row) => (
                <tr key={row.channel}>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-[#F2F3EF]">{row.channel}</div>
                    <div className="text-[11px] text-[#A5B0A8]">{row.rationale}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#A5B0A8]">
                    {formatCurrency(row.currentSpend, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F2F3EF]">
                    {row.proposedSharePct.toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#10B981] font-semibold">
                    {formatCurrency(row.proposedSpend, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#D5B77A]">
                    {row.estimatedRoas.toFixed(2)}x
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#F2F3EF]">
                    {formatCurrency(row.estimatedIncrementalReturn, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saved Budget Plans */}
      {budgetPlans.length > 0 && (
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">Saved Budget Plans</h2>
          <div className="space-y-3">
            {budgetPlans.map((bp) => (
              <div
                key={bp.id}
                className="p-4 rounded-lg bg-[#101713] border border-[#24362C] flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#F2F3EF]">{bp.planName}</p>
                  <p className="mt-1 text-[#A5B0A8]">{bp.allocationsSummary}</p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-[#D5B77A]">{formatCurrency(bp.totalBudget, currency)}</p>
                  <p className="text-[#10B981] uppercase text-[11px]">{bp.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
