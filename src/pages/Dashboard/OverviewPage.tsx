import { Suspense, lazy, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  aggregateCampaignKPIs,
  computeCampaignMetrics,
  groupCampaignsByDate,
  groupCampaignsByPlatform,
} from '../../utils/kpiFormulas';
import { formatCurrency, formatNumber, formatPercent, formatRatio } from '../../utils/formatters';
import EmptyState from '../../components/ui/EmptyState';

const DashboardEmblem3D = lazy(() => import('../../components/3d/DashboardEmblem3D'));

const PIE_COLORS = ['#10B981', '#D5B77A', '#34D399', '#8DA596', '#64748B'];

export default function OverviewPage() {
  const { isDemoMode } = useAuth();
  const {
    activeBrand,
    filteredCampaigns,
    alerts,
    recommendations,
    financialRecords,
    currency,
    loadingData,
    loadSampleStarterForUser,
  } = useWorkspace();
  const navigate = useNavigate();

  const kpis = useMemo(() => aggregateCampaignKPIs(filteredCampaigns), [filteredCampaigns]);
  const timeSeries = useMemo(() => groupCampaignsByDate(filteredCampaigns), [filteredCampaigns]);
  const platformStats = useMemo(
    () => groupCampaignsByPlatform(filteredCampaigns),
    [filteredCampaigns],
  );
  const computedCampaigns = useMemo(
    () => filteredCampaigns.map(computeCampaignMetrics),
    [filteredCampaigns],
  );

  const topCampaigns = useMemo(
    () => [...computedCampaigns].sort((a, b) => b.roas - a.roas).slice(0, 4),
    [computedCampaigns],
  );
  const underperforming = useMemo(
    () =>
      [...computedCampaigns]
        .filter((c) => c.roas < (activeBrand?.targetRoas ?? 3) || c.conversions === 0)
        .sort((a, b) => a.roas - b.roas)
        .slice(0, 4),
    [computedCampaigns, activeBrand],
  );

  const budgetUtilisationPct =
    activeBrand && activeBrand.monthlyBudget > 0
      ? Math.min(150, (kpis.totalSpend / activeBrand.monthlyBudget) * 100)
      : 0;

  const latestFinance = useMemo(() => {
    if (financialRecords.length === 0) return null;
    const sorted = [...financialRecords].sort((a, b) =>
      b.periodLabel.localeCompare(a.periodLabel),
    );
    const r = sorted[0];
    const totalExpenses =
      r.productCosts +
      r.salaries +
      r.packaging +
      r.shipping +
      r.rent +
      r.otherExpenses +
      r.advertisingExpenses;
    const netProfit = r.historicalSales - totalExpenses;
    return { period: r.periodLabel, sales: r.historicalSales, expenses: totalExpenses, netProfit };
  }, [financialRecords]);

  if (loadingData) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-[#17231D] rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-[#17231D] border border-[#24362C] rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!activeBrand) {
    return (
      <div className="py-12">
        <EmptyState
          title="No Brand Profile Found"
          description="Create your first brand profile with monthly budget and target KPIs to start analysing campaigns."
          actionLabel="Create Brand Profile"
          onAction={() => navigate('/onboarding')}
        />
      </div>
    );
  }

  if (filteredCampaigns.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">
            {activeBrand.businessName} · Overview
          </h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            {activeBrand.industry} · Target ROAS {activeBrand.targetRoas.toFixed(1)}x · Target CPA{' '}
            {formatCurrency(activeBrand.targetCpa, currency)}
          </p>
        </div>

        <EmptyState
          title="No Campaign Records in Selected View"
          description="Upload a CSV or XLSX export from Google Ads, Instagram, or Facebook Ads, or load a starter dataset into this brand."
          actionLabel="Upload Campaign Data"
          onAction={() => navigate('/dashboard/upload')}
          secondaryLabel={!isDemoMode ? 'Load Starter Sample Data' : undefined}
          onSecondary={!isDemoMode ? () => loadSampleStarterForUser() : undefined}
        />
      </div>
    );
  }

  const kpiCards = [
    { label: 'Total Ad Spend', value: formatCurrency(kpis.totalSpend, currency) },
    { label: 'Total Impressions', value: formatNumber(kpis.totalImpressions) },
    { label: 'Total Clicks', value: formatNumber(kpis.totalClicks) },
    { label: 'Total Conversions', value: formatNumber(kpis.totalConversions) },
    { label: 'Average CTR', value: formatPercent(kpis.avgCtr) },
    { label: 'Average CPC', value: formatCurrency(kpis.avgCpc, currency) },
    {
      label: 'Average CPA',
      value: kpis.avgCpa !== null ? formatCurrency(kpis.avgCpa, currency) : 'N/A',
    },
    {
      label: 'Blended ROAS',
      value: formatRatio(kpis.roas),
      note: 'Attributed revenue / ad spend',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Row with 3D Emblem */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8">
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
            Executive Overview · {activeBrand.industry}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F2F3EF]">
            {activeBrand.businessName}
          </h1>
          <p className="mt-1.5 text-sm text-[#A5B0A8]">
            Objective: {activeBrand.campaignObjective} · Monthly Budget:{' '}
            <span className="font-mono tabular-nums text-[#F2F3EF]">
              {formatCurrency(activeBrand.monthlyBudget, currency)}
            </span>{' '}
            · Target ROAS{' '}
            <span className="font-mono tabular-nums text-[#D5B77A]">
              {activeBrand.targetRoas.toFixed(1)}x
            </span>
          </p>
        </div>
        <div className="lg:col-span-4">
          <Suspense
            fallback={
              <div className="h-36 w-full rounded-lg bg-[#17231D] border border-[#24362C]" />
            }
          >
            <DashboardEmblem3D roasScore={kpis.roas} />
          </Suspense>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-[#17231D] border border-[#24362C] rounded-xl p-5"
          >
            <p className="text-xs text-[#A5B0A8]">{card.label}</p>
            <p className="mt-2 font-mono text-xl sm:text-2xl font-semibold text-[#F2F3EF] tabular-nums">
              {card.value}
            </p>
            {card.note && (
              <p className="mt-1 text-[11px] text-[#A5B0A8]">{card.note}</p>
            )}
          </div>
        ))}
      </div>

      {/* Charts Grid Row 1: Spend Over Time + Revenue vs Spend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">
              Advertising Spend Over Time
            </h2>
            <span className="text-xs text-[#A5B0A8] font-mono tabular-nums">
              {timeSeries.length} periods
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                <XAxis dataKey="date" stroke="#A5B0A8" fontSize={11} />
                <YAxis stroke="#A5B0A8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Ad Spend"
                  stroke="#D5B77A"
                  fill="#D5B77A"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">
              Attributed Revenue vs Advertising Spend
            </h2>
            <span className="text-xs text-[#A5B0A8]">ROAS is gross attributed return</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                <XAxis dataKey="date" stroke="#A5B0A8" fontSize={11} />
                <YAxis stroke="#A5B0A8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
                <Bar dataKey="revenue" name="Attributed Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="spend" name="Ad Spend" fill="#D5B77A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Grid Row 2: Platform Distribution + Conversion Trends + Campaign Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
            Platform Spend Distribution
          </h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={platformStats}
                  dataKey="spend"
                  nameKey="platform"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {platformStats.map((entry, idx) => (
                    <Cell key={entry.platform} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            {platformStats.map((p, idx) => (
              <div key={p.platform} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#A5B0A8]">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {p.platform}
                </span>
                <span className="font-mono tabular-nums text-[#F2F3EF]">
                  {p.sharePct.toFixed(1)}% · {p.roas.toFixed(2)}x
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">Conversion Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                <XAxis dataKey="date" stroke="#A5B0A8" fontSize={11} />
                <YAxis stroke="#A5B0A8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="conversions"
                  name="Conversions"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#10B981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
            Campaign ROAS Comparison
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={computedCampaigns.slice(0, 6).map((c) => ({
                  name: c.campaignName.slice(0, 16),
                  roas: Number(c.roas.toFixed(2)),
                }))}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                <XAxis type="number" stroke="#A5B0A8" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#A5B0A8" fontSize={10} width={96} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101713',
                    borderColor: '#2A3F33',
                    fontSize: '12px',
                    color: '#F2F3EF',
                  }}
                />
                <Bar dataKey="roas" name="ROAS (x)" fill="#D5B77A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Actionable Operational Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performing vs Underperforming */}
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">Top-Performing Campaigns</h2>
            <Link
              to="/dashboard/analytics"
              className="text-xs text-[#D5B77A] hover:underline inline-flex items-center gap-1"
            >
              Full Analytics <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[#24362C]">
            {topCampaigns.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-[#F2F3EF] truncate">{c.campaignName}</p>
                  <p className="text-[#A5B0A8]">
                    {c.platform} · {c.conversions} conv
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <p className="text-[#10B981] font-semibold">{c.roas.toFixed(2)}x ROAS</p>
                  <p className="text-[#A5B0A8]">{formatCurrency(c.spend, currency)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">
              Underperforming Campaigns
            </h2>
            <Link
              to="/dashboard/alerts"
              className="text-xs text-[#D5B77A] hover:underline inline-flex items-center gap-1"
            >
              Inspect Alerts <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[#24362C]">
            {underperforming.length === 0 ? (
              <p className="text-xs text-[#A5B0A8] py-4">
                All campaigns in the current filter meet or exceed your target ROAS.
              </p>
            ) : (
              underperforming.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#F2F3EF] truncate">{c.campaignName}</p>
                    <p className="text-[#A5B0A8]">
                      {c.platform} · {c.conversions} conv
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="text-rose-400 font-semibold">{c.roas.toFixed(2)}x ROAS</p>
                    <p className="text-[#A5B0A8]">{formatCurrency(c.spend, currency)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Summary Row: Budget Utilisation, Financial Overview, Alerts & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">Budget Utilisation</h2>
            <Link to="/dashboard/budget" className="text-xs text-[#D5B77A] hover:underline">
              Planner
            </Link>
          </div>
          <div>
            <div className="flex justify-between text-xs text-[#A5B0A8] mb-2">
              <span>Tracked Spend vs Monthly Cap</span>
              <span className="font-mono tabular-nums text-[#F2F3EF]">
                {budgetUtilisationPct.toFixed(1)}%
              </span>
            </div>
            <div className="h-2 bg-[#101713] rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  budgetUtilisationPct > 100 ? 'bg-amber-500' : 'bg-[#10B981]'
                }`}
                style={{ width: `${Math.min(100, budgetUtilisationPct)}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-[#A5B0A8] font-mono tabular-nums">
              {formatCurrency(kpis.totalSpend, currency)} /{' '}
              {formatCurrency(activeBrand.monthlyBudget, currency)}
            </p>
          </div>

          {latestFinance && (
            <div className="pt-4 border-t border-[#24362C] space-y-1.5">
              <p className="text-xs font-medium text-[#F2F3EF]">
                Latest Financial Period ({latestFinance.period})
              </p>
              <div className="flex justify-between text-xs">
                <span className="text-[#A5B0A8]">Revenue</span>
                <span className="font-mono tabular-nums text-[#F2F3EF]">
                  {formatCurrency(latestFinance.sales, currency)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#A5B0A8]">Net Profit (incl. Ads)</span>
                <span
                  className={`font-mono tabular-nums ${
                    latestFinance.netProfit >= 0 ? 'text-[#10B981]' : 'text-rose-400'
                  }`}
                >
                  {formatCurrency(latestFinance.netProfit, currency)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">Campaign Alerts</h2>
            <Link to="/dashboard/alerts" className="text-xs text-[#D5B77A] hover:underline">
              View All ({alerts.length})
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-[#A5B0A8] py-4">
              No active threshold alerts for this brand.
            </p>
          ) : (
            <div className="space-y-2.5">
              {alerts.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-lg bg-[#101713] border border-[#24362C] text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono uppercase text-[11px] ${
                        a.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    >
                      {a.severity}
                    </span>
                    <span className="text-[#A5B0A8]">{a.status}</span>
                  </div>
                  <p className="mt-1 font-medium text-[#F2F3EF] truncate">{a.campaignName}</p>
                  <p className="mt-0.5 text-[#A5B0A8] truncate">{a.ruleName}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">Latest Recommendations</h2>
            <Link
              to="/dashboard/recommendations"
              className="text-xs text-[#D5B77A] hover:underline"
            >
              Review Queue ({recommendations.length})
            </Link>
          </div>
          {recommendations.length === 0 ? (
            <p className="text-xs text-[#A5B0A8] py-4">
              Run recommendation analysis once campaign records are imported.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recommendations.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-lg bg-[#101713] border border-[#24362C] text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono uppercase text-[11px] text-[#D5B77A]">
                      {r.priority} priority
                    </span>
                    <span className="text-[#A5B0A8]">{r.status}</span>
                  </div>
                  <p className="mt-1 font-medium text-[#F2F3EF] truncate">{r.campaignName}</p>
                  <p className="mt-0.5 text-[#A5B0A8] truncate">{r.suggestedAction}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Campaigns Table */}
      <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#F2F3EF]">Recent Campaigns</h2>
          <Link to="/dashboard/campaigns" className="text-xs text-[#D5B77A] hover:underline">
            Manage All Campaigns
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                <th className="py-2.5 pr-4 font-medium">Campaign</th>
                <th className="py-2.5 px-3 font-medium">Platform</th>
                <th className="py-2.5 px-3 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium text-right">Spend</th>
                <th className="py-2.5 px-3 font-medium text-right">Conversions</th>
                <th className="py-2.5 pl-3 font-medium text-right">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24362C]">
              {computedCampaigns.slice(0, 6).map((c) => (
                <tr key={c.id} className="hover:bg-[#1E3027]/40 transition-colors">
                  <td className="py-3 pr-4 font-medium text-[#F2F3EF]">{c.campaignName}</td>
                  <td className="py-3 px-3 text-[#A5B0A8]">{c.platform}</td>
                  <td className="py-3 px-3 font-mono tabular-nums text-[#A5B0A8]">{c.date}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F2F3EF]">
                    {formatCurrency(c.spend, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F2F3EF]">
                    {formatNumber(c.conversions)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#D5B77A]">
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
