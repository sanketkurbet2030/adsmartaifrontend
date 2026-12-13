import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  aggregateCampaignKPIs,
  computeCampaignMetrics,
  groupCampaignsByPlatform,
} from '../../utils/kpiFormulas';
import { formatCurrency, formatNumber, formatPercent } from '../../utils/formatters';
import EmptyState from '../../components/ui/EmptyState';

type SortKey = 'spend' | 'revenue' | 'roas' | 'ctr' | 'conversions';

export default function AnalyticsPage() {
  const { activeBrand, filteredCampaigns, currency } = useWorkspace();
  const [sortKey, setSortKey] = useState<SortKey>('roas');
  const [showFormulas, setShowFormulas] = useState(false);

  const kpis = useMemo(() => aggregateCampaignKPIs(filteredCampaigns), [filteredCampaigns]);
  const platformStats = useMemo(
    () => groupCampaignsByPlatform(filteredCampaigns),
    [filteredCampaigns],
  );
  const rankedCampaigns = useMemo(() => {
    const computed = filteredCampaigns.map(computeCampaignMetrics);
    return computed.sort((a, b) => (b[sortKey] as number) - (a[sortKey] as number));
  }, [filteredCampaigns, sortKey]);

  if (!activeBrand || filteredCampaigns.length === 0) {
    return (
      <EmptyState
        title="No Campaign Data to Analyse"
        description="Import CSV/XLSX campaign records or add campaigns manually to inspect KPIs and channel performance."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">KPI Analytics</h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            {activeBrand.businessName} · ROAS represents attributed revenue per currency unit
            spent (not net profit).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFormulas((v) => !v)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#17231D] border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#D5B77A]"
        >
          <Info className="w-3.5 h-3.5" />
          {showFormulas ? 'Hide Metric Formulas' : 'Metric Definitions'}
        </button>
      </div>

      {showFormulas && (
        <div className="bg-[#17231D] border border-[#2A3F33] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <p className="font-semibold text-[#F2F3EF]">CTR</p>
            <p className="font-mono text-[#D5B77A] mt-1">(Clicks / Impressions) × 100</p>
            <p className="text-[#A5B0A8] mt-1">Click-through efficiency per impression.</p>
          </div>
          <div>
            <p className="font-semibold text-[#F2F3EF]">CPC</p>
            <p className="font-mono text-[#D5B77A] mt-1">Spend / Clicks</p>
            <p className="text-[#A5B0A8] mt-1">Average cost paid per ad click.</p>
          </div>
          <div>
            <p className="font-semibold text-[#F2F3EF]">Conversion Rate</p>
            <p className="font-mono text-[#D5B77A] mt-1">(Conversions / Clicks) × 100</p>
            <p className="text-[#A5B0A8] mt-1">Post-click conversion efficiency.</p>
          </div>
          <div>
            <p className="font-semibold text-[#F2F3EF]">CPA</p>
            <p className="font-mono text-[#D5B77A] mt-1">Spend / Conversions</p>
            <p className="text-[#A5B0A8] mt-1">Returns N/A safely when conversions = 0.</p>
          </div>
          <div>
            <p className="font-semibold text-[#F2F3EF]">ROAS</p>
            <p className="font-mono text-[#D5B77A] mt-1">Attributed Revenue / Spend</p>
            <p className="text-[#A5B0A8] mt-1">Gross attributed return, never net profit.</p>
          </div>
        </div>
      )}

      {/* Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
          <p className="text-xs text-[#A5B0A8]">Blended CTR</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#F2F3EF] tabular-nums">
            {formatPercent(kpis.avgCtr)}
          </p>
        </div>
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
          <p className="text-xs text-[#A5B0A8]">Blended CPC</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#F2F3EF] tabular-nums">
            {formatCurrency(kpis.avgCpc, currency)}
          </p>
        </div>
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
          <p className="text-xs text-[#A5B0A8]">Conversion Rate</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#F2F3EF] tabular-nums">
            {formatPercent(kpis.avgConversionRate)}
          </p>
        </div>
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
          <p className="text-xs text-[#A5B0A8]">Blended CPA</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#F2F3EF] tabular-nums">
            {kpis.avgCpa !== null ? formatCurrency(kpis.avgCpa, currency) : 'N/A'}
          </p>
        </div>
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
          <p className="text-xs text-[#A5B0A8]">Blended ROAS</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#D5B77A] tabular-nums">
            {kpis.roas.toFixed(2)}x
          </p>
        </div>
      </div>

      {/* Platform Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
            Platform Spend vs Revenue
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={platformStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                <XAxis dataKey="platform" stroke="#A5B0A8" fontSize={11} />
                <YAxis stroke="#A5B0A8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
                <Bar dataKey="spend" name="Spend" fill="#D5B77A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="revenue" name="Attributed Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#17231D] border border-[#24362C] rounded-xl p-6 overflow-x-auto">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
            Channel Efficiency Breakdown
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                <th className="py-2 pr-3">Platform</th>
                <th className="py-2 px-3 text-right">Spend</th>
                <th className="py-2 px-3 text-right">CTR</th>
                <th className="py-2 px-3 text-right">CPC</th>
                <th className="py-2 px-3 text-right">CPA</th>
                <th className="py-2 pl-3 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24362C]">
              {platformStats.map((p) => (
                <tr key={p.platform}>
                  <td className="py-3 pr-3 font-medium text-[#F2F3EF]">{p.platform}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatCurrency(p.spend, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatPercent(p.ctr)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatCurrency(p.cpc, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {p.cpa !== null ? formatCurrency(p.cpa, currency) : 'N/A'}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#D5B77A]">
                    {p.roas.toFixed(2)}x
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Campaign Ranking & Comparison Table */}
      <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="text-sm font-semibold text-[#F2F3EF]">Campaign Ranking Table</h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#A5B0A8]">Rank by:</span>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="bg-[#101713] border border-[#2A3F33] rounded-lg px-2.5 py-1.5 text-[#F2F3EF]"
            >
              <option value="roas">ROAS</option>
              <option value="revenue">Attributed Revenue</option>
              <option value="spend">Ad Spend</option>
              <option value="conversions">Conversions</option>
              <option value="ctr">CTR</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                <th className="py-2.5 pr-3">Rank</th>
                <th className="py-2.5 px-3">Campaign</th>
                <th className="py-2.5 px-3">Platform</th>
                <th className="py-2.5 px-3 text-right">Spend</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">CTR</th>
                <th className="py-2.5 px-3 text-right">CPC</th>
                <th className="py-2.5 px-3 text-right">CVR</th>
                <th className="py-2.5 px-3 text-right">CPA</th>
                <th className="py-2.5 pl-3 text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24362C]">
              {rankedCampaigns.map((c, idx) => (
                <tr key={c.id} className="hover:bg-[#1E3027]/40 transition-colors">
                  <td className="py-3 pr-3 font-mono tabular-nums text-[#D5B77A]">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-3 font-medium text-[#F2F3EF]">{c.campaignName}</td>
                  <td className="py-3 px-3 text-[#A5B0A8]">{c.platform}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatCurrency(c.spend, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatCurrency(c.revenue, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatPercent(c.ctr)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatCurrency(c.cpc, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatPercent(c.conversionRate)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {c.cpa !== null ? formatCurrency(c.cpa, currency) : 'N/A'}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-[#10B981]">
                    {c.roas.toFixed(2)}x
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
