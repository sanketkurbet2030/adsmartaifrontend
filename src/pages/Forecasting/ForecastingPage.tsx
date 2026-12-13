import { FormEvent, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  computeFinancialForecast,
  getExternalServiceStatus,
} from '../../services/analyticsService';
import { formatCurrency } from '../../utils/formatters';
import type { ForecastModelType, ForecastScenario } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

export default function ForecastingPage() {
  const {
    activeBrand,
    financialRecords,
    forecasts,
    currency,
    addFinancialRecord,
    removeFinancialRecord,
    saveForecast,
  } = useWorkspace();

  const serviceStatus = getExternalServiceStatus();
  const [scenario, setScenario] = useState<ForecastScenario>('baseline');
  const [modelType, setModelType] = useState<ForecastModelType>('Linear Regression');
  const [salesGrowthPct, setSalesGrowthPct] = useState(12);
  const [adSpendDeltaPct, setAdSpendDeltaPct] = useState(8);
  const [productCostDeltaPct, setProductCostDeltaPct] = useState(3);
  const [savingForecast, setSavingForecast] = useState(false);

  const [showAddLedger, setShowAddLedger] = useState(false);
  const [periodLabel, setPeriodLabel] = useState('2026-12');
  const [historicalSales, setHistoricalSales] = useState('1800000');
  const [productCosts, setProductCosts] = useState('640000');
  const [salaries, setSalaries] = useState('220000');
  const [packaging, setPackaging] = useState('52000');
  const [shipping, setShipping] = useState('84000');
  const [rent, setRent] = useState('65000');
  const [otherExpenses, setOtherExpenses] = useState('35000');
  const [advertisingExpenses, setAdvertisingExpenses] = useState('350000');

  const forecast = useMemo(
    () =>
      computeFinancialForecast({
        records: financialRecords,
        scenario,
        salesGrowthPct,
        adSpendDeltaPct,
        productCostDeltaPct,
      }),
    [financialRecords, scenario, salesGrowthPct, adSpendDeltaPct, productCostDeltaPct],
  );

  const handleAddRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBrand) return;
    await addFinancialRecord({
      brandId: activeBrand.id,
      periodLabel: periodLabel.trim(),
      historicalSales: Math.max(0, Number(historicalSales) || 0),
      productCosts: Math.max(0, Number(productCosts) || 0),
      salaries: Math.max(0, Number(salaries) || 0),
      packaging: Math.max(0, Number(packaging) || 0),
      shipping: Math.max(0, Number(shipping) || 0),
      rent: Math.max(0, Number(rent) || 0),
      otherExpenses: Math.max(0, Number(otherExpenses) || 0),
      advertisingExpenses: Math.max(0, Number(advertisingExpenses) || 0),
    });
    setShowAddLedger(false);
  };

  const handleSaveForecast = async () => {
    if (!activeBrand) return;
    setSavingForecast(true);
    try {
      await saveForecast({
        brandId: activeBrand.id,
        scenario,
        modelType: serviceStatus.fastApiConnected ? modelType : 'Scenario Projection',
        salesGrowthPct,
        adSpendDeltaPct,
        productCostDeltaPct,
        estimatedRevenue: Math.round(forecast.annualizedRevenue),
        estimatedExpenses: Math.round(forecast.annualizedExpenses),
        estimatedProfit: Math.round(forecast.annualizedProfit),
        profitMarginPct: Number(forecast.profitMarginPct.toFixed(2)),
        serviceStatus: serviceStatus.fastApiConnected ? 'connected' : 'demo-projection',
      });
    } finally {
      setSavingForecast(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Brand Profile Required"
        description="Select a brand profile to manage financial records and projections."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">
            Financial Forecasting
          </h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            Year-end revenue, operating expense, and net profit projection (advertising spend
            counted strictly once).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddLedger((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Monthly Ledger
        </button>
      </div>

      {/* ML Backend Transparency Notice */}
      <div className="bg-[#17231D] border border-[#D5B77A]/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-semibold text-[#D5B77A]">
            {serviceStatus.fastApiConnected
              ? `Python FastAPI ML Service Connected (${modelType})`
              : 'ML Analytics Service Disconnected — Showing Transparent Scenario Projection'}
          </span>
          <p className="text-[#A5B0A8] mt-0.5">
            Linear Regression and Random Forest Regression execute via the FastAPI service when
            configured. Current numbers reflect deterministic scenario math from your ledger.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="ml-model" className="text-[#A5B0A8]">
            Target Model:
          </label>
          <select
            id="ml-model"
            value={modelType}
            onChange={(e) => setModelType(e.target.value as ForecastModelType)}
            className="bg-[#101713] border border-[#2A3F33] rounded-lg px-2.5 py-1.5 text-[#F2F3EF]"
          >
            <option value="Linear Regression">Linear Regression</option>
            <option value="Random Forest Regression">Random Forest Regression</option>
          </select>
        </div>
      </div>

      {forecast.dataSufficiencyWarning && (
        <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/50 text-xs text-amber-200">
          <strong>Data Sufficiency & Uncertainty Notice:</strong> {forecast.dataSufficiencyWarning}
        </div>
      )}

      {showAddLedger && (
        <form
          onSubmit={handleAddRecord}
          className="bg-[#17231D] border border-[#2A3F33] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#F2F3EF]">
            Add Monthly Revenue & Expense Record
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-[#A5B0A8] mb-1">Period (YYYY-MM)</label>
              <input
                type="text"
                required
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Historical Sales</label>
              <input
                type="number"
                min={0}
                required
                value={historicalSales}
                onChange={(e) => setHistoricalSales(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Product Costs (COGS)</label>
              <input
                type="number"
                min={0}
                required
                value={productCosts}
                onChange={(e) => setProductCosts(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Salaries</label>
              <input
                type="number"
                min={0}
                required
                value={salaries}
                onChange={(e) => setSalaries(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Packaging</label>
              <input
                type="number"
                min={0}
                required
                value={packaging}
                onChange={(e) => setPackaging(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Shipping</label>
              <input
                type="number"
                min={0}
                required
                value={shipping}
                onChange={(e) => setShipping(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Rent</label>
              <input
                type="number"
                min={0}
                required
                value={rent}
                onChange={(e) => setRent(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Other Expenses</label>
              <input
                type="number"
                min={0}
                required
                value={otherExpenses}
                onChange={(e) => setOtherExpenses(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[#A5B0A8] mb-1">Advertising Expenses</label>
              <input
                type="number"
                min={0}
                required
                value={advertisingExpenses}
                onChange={(e) => setAdvertisingExpenses(e.target.value)}
                className="w-full px-3 py-2 bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] font-mono tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddLedger(false)}
              className="px-3.5 py-2 text-xs border border-[#2A3F33] rounded-lg text-[#A5B0A8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-[#16A34A] text-white rounded-lg"
            >
              Save Monthly Record
            </button>
          </div>
        </form>
      )}

      {/* Scenario Controls + Output KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#A5B0A8] mb-2">Scenario Preset</p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#101713] border border-[#24362C] rounded-lg">
              {(['conservative', 'baseline', 'optimistic'] as ForecastScenario[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScenario(s)}
                  className={`py-1.5 text-xs font-medium capitalize rounded-md transition-colors ${
                    scenario === s
                      ? 'bg-[#1E3027] text-[#F2F3EF]'
                      : 'text-[#A5B0A8] hover:text-[#F2F3EF]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#A5B0A8]">Sales Growth Assumption</span>
                <span className="font-mono tabular-nums text-[#F2F3EF]">{salesGrowthPct}%</span>
              </div>
              <input
                type="range"
                min={-20}
                max={60}
                value={salesGrowthPct}
                onChange={(e) => setSalesGrowthPct(Number(e.target.value))}
                className="w-full accent-[#16A34A]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#A5B0A8]">Advertising Spend Change</span>
                <span className="font-mono tabular-nums text-[#F2F3EF]">{adSpendDeltaPct}%</span>
              </div>
              <input
                type="range"
                min={-30}
                max={50}
                value={adSpendDeltaPct}
                onChange={(e) => setAdSpendDeltaPct(Number(e.target.value))}
                className="w-full accent-[#D5B77A]"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[#A5B0A8]">Product Cost Inflation</span>
                <span className="font-mono tabular-nums text-[#F2F3EF]">
                  {productCostDeltaPct}%
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={30}
                value={productCostDeltaPct}
                onChange={(e) => setProductCostDeltaPct(Number(e.target.value))}
                className="w-full accent-[#10B981]"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={savingForecast || financialRecords.length === 0}
            onClick={handleSaveForecast}
            className="w-full py-2.5 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-white rounded-lg"
          >
            {savingForecast ? 'Saving Snapshot...' : 'Save Forecast Snapshot'}
          </button>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
              <p className="text-xs text-[#A5B0A8]">Est. Year-End Revenue</p>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#F2F3EF] tabular-nums">
                {formatCurrency(forecast.annualizedRevenue, currency)}
              </p>
            </div>
            <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
              <p className="text-xs text-[#A5B0A8]">Est. Total Expenses</p>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#F2F3EF] tabular-nums">
                {formatCurrency(forecast.annualizedExpenses, currency)}
              </p>
            </div>
            <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
              <p className="text-xs text-[#A5B0A8]">Est. Net Profit / Loss</p>
              <p
                className={`mt-1.5 font-mono text-lg font-semibold tabular-nums ${
                  forecast.annualizedProfit >= 0 ? 'text-[#10B981]' : 'text-rose-400'
                }`}
              >
                {formatCurrency(forecast.annualizedProfit, currency)}
              </p>
            </div>
            <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-4">
              <p className="text-xs text-[#A5B0A8]">Est. Profit Margin</p>
              <p className="mt-1.5 font-mono text-lg font-semibold text-[#D5B77A] tabular-nums">
                {forecast.profitMarginPct.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
              Historical Sales & Projected Revenue vs Total Expenses
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecast.monthlyProjection}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#24362C" />
                  <XAxis dataKey="period" stroke="#A5B0A8" fontSize={11} />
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
                    dataKey="actualRevenue"
                    name="Historical Sales"
                    stroke="#10B981"
                    strokeWidth={2}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="forecastRevenue"
                    name="Projected Revenue"
                    stroke="#D5B77A"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="totalExpenses"
                    name="Total Expenses (incl. Ads)"
                    stroke="#94A3B8"
                    strokeWidth={1.8}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Ledger Table */}
      <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 overflow-x-auto">
        <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">
          Historical Financial Records ({financialRecords.length})
        </h2>
        {financialRecords.length === 0 ? (
          <p className="text-xs text-[#A5B0A8]">
            No financial records logged yet. Click &ldquo;Add Monthly Ledger&rdquo; above.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#24362C] text-[#A5B0A8]">
                <th className="py-2 pr-3">Period</th>
                <th className="py-2 px-3 text-right">Sales</th>
                <th className="py-2 px-3 text-right">COGS</th>
                <th className="py-2 px-3 text-right">Ops & Payroll</th>
                <th className="py-2 px-3 text-right">Ad Spend (1x)</th>
                <th className="py-2 px-3 text-right">Net Profit</th>
                <th className="py-2 pl-3 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24362C]">
              {financialRecords.map((r) => {
                const ops = r.salaries + r.packaging + r.shipping + r.rent + r.otherExpenses;
                const totalExp = r.productCosts + ops + r.advertisingExpenses;
                const profit = r.historicalSales - totalExp;
                return (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-mono text-[#F2F3EF]">{r.periodLabel}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(r.historicalSales, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(r.productCosts, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(ops, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#D5B77A]">
                      {formatCurrency(r.advertisingExpenses, currency)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                        profit >= 0 ? 'text-[#10B981]' : 'text-rose-400'
                      }`}
                    >
                      {formatCurrency(profit, currency)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeFinancialRecord(r.id)}
                        className="p-1 text-[#A5B0A8] hover:text-rose-400"
                        aria-label={`Delete ${r.periodLabel}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {forecasts.length > 0 && (
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#F2F3EF] mb-3">Saved Forecast Snapshots</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {forecasts.map((fc) => (
              <div key={fc.id} className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="font-mono uppercase text-[#D5B77A]">
                  {fc.scenario} · {fc.modelType}
                </p>
                <p className="mt-1 font-mono tabular-nums text-[#F2F3EF]">
                  Rev: {formatCurrency(fc.estimatedRevenue, currency)}
                </p>
                <p className="font-mono tabular-nums text-[#10B981]">
                  Profit: {formatCurrency(fc.estimatedProfit, currency)} (
                  {fc.profitMarginPct.toFixed(1)}%)
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
