import { useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { aggregateCampaignKPIs } from '../../utils/kpiFormulas';
import {
  exportCampaignsCsv,
  exportExecutivePdfReport,
} from '../../services/reportService';
import { formatCurrency } from '../../utils/formatters';
import type { ReportType } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

const REPORT_TYPES: ReportType[] = [
  'Campaign Summary',
  'Budget Proposal',
  'Financial Forecast',
  'Full Executive Brief',
];

export default function ReportsPage() {
  const {
    activeBrand,
    filteredCampaigns,
    alerts,
    recommendations,
    reports,
    dateRange,
    currency,
    logReport,
  } = useWorkspace();

  const [title, setTitle] = useState('Executive Performance Summary');
  const [reportType, setReportType] = useState<ReportType>('Full Executive Brief');
  const [generating, setGenerating] = useState(false);

  const kpis = useMemo(() => aggregateCampaignKPIs(filteredCampaigns), [filteredCampaigns]);
  const dateLabel =
    dateRange === 'all' ? 'All Recorded Dates' : `Last ${dateRange.toUpperCase()}`;

  const handleDownloadCsv = async () => {
    if (!activeBrand) return;
    exportCampaignsCsv(filteredCampaigns, activeBrand.businessName);
    await logReport({
      brandId: activeBrand.id,
      title: `${title.trim() || 'Campaign Report'} (CSV)`,
      reportType,
      dateRangeLabel: dateLabel,
      summaryText: `CSV export of ${filteredCampaigns.length} campaigns. Spend ${formatCurrency(kpis.totalSpend, currency)}, Revenue ${formatCurrency(kpis.totalRevenue, currency)}, ROAS ${kpis.roas.toFixed(2)}x.`,
    });
  };

  const handleExportPdf = async () => {
    if (!activeBrand) return;
    setGenerating(true);
    try {
      exportExecutivePdfReport({
        title: title.trim() || 'Executive Performance Summary',
        reportType,
        dateRangeLabel: dateLabel,
        brand: activeBrand,
        kpis,
        campaigns: filteredCampaigns,
        alerts,
        recommendations,
        currency,
      });
      await logReport({
        brandId: activeBrand.id,
        title: `${title.trim() || 'Executive Brief'} (PDF)`,
        reportType,
        dateRangeLabel: dateLabel,
        summaryText: `PDF brief covering ${filteredCampaigns.length} campaigns, ${alerts.length} alerts, and ${recommendations.length} recommendations. Blended ROAS ${kpis.roas.toFixed(2)}x.`,
      });
    } finally {
      setGenerating(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Brand Profile Required"
        description="Select a brand profile to generate and export reports."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Report Centre</h1>
        <p className="text-sm text-[#A5B0A8] mt-1">
          Generate executive CSV and PDF summaries for {activeBrand.businessName} ({dateLabel}).
        </p>
      </div>

      <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Report Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Report Scope</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-[#A5B0A8]">Campaigns Included</p>
            <p className="mt-1 font-mono tabular-nums text-[#F2F3EF]">
              {filteredCampaigns.length}
            </p>
          </div>
          <div>
            <p className="text-[#A5B0A8]">Total Ad Spend</p>
            <p className="mt-1 font-mono tabular-nums text-[#F2F3EF]">
              {formatCurrency(kpis.totalSpend, currency)}
            </p>
          </div>
          <div>
            <p className="text-[#A5B0A8]">Active Alerts</p>
            <p className="mt-1 font-mono tabular-nums text-[#D5B77A]">{alerts.length}</p>
          </div>
          <div>
            <p className="text-[#A5B0A8]">Recommendations</p>
            <p className="mt-1 font-mono tabular-nums text-[#10B981]">
              {recommendations.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={filteredCampaigns.length === 0}
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] disabled:opacity-50 text-[#F2F3EF] rounded-lg"
          >
            <Download className="w-3.5 h-3.5 text-[#D5B77A]" />
            Download CSV Report
          </button>

          <button
            type="button"
            disabled={generating}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-white rounded-lg"
          >
            <FileText className="w-3.5 h-3.5" />
            {generating ? 'Generating PDF...' : 'Export PDF Report'}
          </button>
        </div>
      </div>

      {/* Report History */}
      <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-[#F2F3EF] mb-4">Previous Reports</h2>
        {reports.length === 0 ? (
          <p className="text-xs text-[#A5B0A8]">No reports exported for this brand yet.</p>
        ) : (
          <div className="divide-y divide-[#24362C]">
            {reports.map((rep) => (
              <div key={rep.id} className="py-3.5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#F2F3EF]">{rep.title}</p>
                  <p className="text-xs text-[#D5B77A] mt-0.5">
                    {rep.reportType} · {rep.dateRangeLabel}
                  </p>
                  <p className="text-xs text-[#A5B0A8] mt-1">{rep.summaryText}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
