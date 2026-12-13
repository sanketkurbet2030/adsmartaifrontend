import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { computeCampaignMetrics } from '../../utils/kpiFormulas';
import { formatCurrency, formatNumber, formatPercent } from '../../utils/formatters';
import type { CampaignPlatform, CampaignRecord } from '../../types';
import EmptyState from '../../components/ui/EmptyState';

const PLATFORMS: CampaignPlatform[] = [
  'Google Ads',
  'Instagram Ads',
  'Facebook Ads',
  'LinkedIn Ads',
  'YouTube Ads',
  'Other',
];

export default function CampaignsPage() {
  const {
    activeBrand,
    filteredCampaigns,
    currency,
    addCampaign,
    editCampaign,
    removeCampaign,
  } = useWorkspace();

  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CampaignRecord | null>(null);

  const [platform, setPlatform] = useState<CampaignPlatform>('Google Ads');
  const [campaignName, setCampaignName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [impressions, setImpressions] = useState('50000');
  const [clicks, setClicks] = useState('1800');
  const [spend, setSpend] = useState('25000');
  const [conversions, setConversions] = useState('52');
  const [revenue, setRevenue] = useState('92000');
  const [objective, setObjective] = useState('Conversions');
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const computed = filteredCampaigns.map(computeCampaignMetrics);
    if (platformFilter === 'ALL') return computed;
    return computed.filter((c) => c.platform === platformFilter);
  }, [filteredCampaigns, platformFilter]);

  const openAdd = () => {
    setEditing(null);
    setPlatform('Google Ads');
    setCampaignName('');
    setDate(new Date().toISOString().slice(0, 10));
    setImpressions('50000');
    setClicks('1800');
    setSpend('25000');
    setConversions('52');
    setRevenue('92000');
    setObjective('Conversions');
    setShowForm(true);
  };

  const openEdit = (c: CampaignRecord) => {
    setEditing(c);
    setPlatform(c.platform);
    setCampaignName(c.campaignName);
    setDate(c.date);
    setImpressions(String(c.impressions));
    setClicks(String(c.clicks));
    setSpend(String(c.spend));
    setConversions(String(c.conversions));
    setRevenue(String(c.revenue));
    setObjective(c.objective);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBrand) return;
    setSaving(true);
    try {
      const payload = {
        platform,
        campaignName: campaignName.trim(),
        date,
        impressions: Math.max(0, Number(impressions) || 0),
        clicks: Math.max(0, Number(clicks) || 0),
        spend: Math.max(0, Number(spend) || 0),
        conversions: Math.max(0, Number(conversions) || 0),
        revenue: Math.max(0, Number(revenue) || 0),
        objective: objective.trim() || 'Conversions',
      };
      if (editing) {
        await editCampaign(editing.id, payload);
      } else {
        await addCampaign({ ...payload, brandId: activeBrand.id });
      }
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  if (!activeBrand) {
    return (
      <EmptyState
        title="Select or Create a Brand"
        description="Campaigns are linked to a brand profile. Create a brand first."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Campaign Ledger</h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            {activeBrand.businessName} · {rows.length} campaign record(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            aria-label="Filter by platform"
            className="bg-[#17231D] border border-[#2A3F33] text-xs text-[#F2F3EF] rounded-lg px-3 py-2"
          >
            <option value="ALL">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Campaign
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#17231D] border border-[#2A3F33] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#24362C] pb-3">
            <h2 className="text-sm font-semibold text-[#F2F3EF]">
              {editing ? 'Edit Campaign Record' : 'Add Campaign Record'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-[#A5B0A8] hover:text-[#F2F3EF]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as CampaignPlatform)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Campaign Name</label>
              <input
                type="text"
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Impressions</label>
              <input
                type="number"
                min={0}
                required
                value={impressions}
                onChange={(e) => setImpressions(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Clicks</label>
              <input
                type="number"
                min={0}
                required
                value={clicks}
                onChange={(e) => setClicks(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Spend</label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={spend}
                onChange={(e) => setSpend(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Conversions</label>
              <input
                type="number"
                min={0}
                required
                value={conversions}
                onChange={(e) => setConversions(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Revenue</label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Objective</label>
              <input
                type="text"
                required
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs border border-[#2A3F33] rounded-lg text-[#A5B0A8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg"
            >
              {saving ? 'Saving...' : editing ? 'Update Record' : 'Save Campaign'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-[#17231D] border border-[#24362C] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#24362C] bg-[#131C17] text-[#A5B0A8]">
                <th className="py-3 px-4 font-medium">Campaign</th>
                <th className="py-3 px-3 font-medium">Platform</th>
                <th className="py-3 px-3 font-medium">Date</th>
                <th className="py-3 px-3 font-medium text-right">Impr.</th>
                <th className="py-3 px-3 font-medium text-right">Clicks</th>
                <th className="py-3 px-3 font-medium text-right">CTR</th>
                <th className="py-3 px-3 font-medium text-right">Spend</th>
                <th className="py-3 px-3 font-medium text-right">Conv.</th>
                <th className="py-3 px-3 font-medium text-right">CPA</th>
                <th className="py-3 px-3 font-medium text-right">ROAS</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24362C]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-[#A5B0A8]">
                    No campaigns match your current filter.
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id} className="hover:bg-[#1E3027]/40 transition-colors">
                    <td className="py-3 px-4 font-medium text-[#F2F3EF]">
                      <div>{c.campaignName}</div>
                      <div className="text-[11px] text-[#A5B0A8]">{c.objective}</div>
                    </td>
                    <td className="py-3 px-3 text-[#A5B0A8] whitespace-nowrap">{c.platform}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-[#A5B0A8] whitespace-nowrap">
                      {c.date}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatNumber(c.impressions)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatNumber(c.clicks)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatPercent(c.ctr)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(c.spend, currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {formatNumber(c.conversions)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {c.cpa !== null ? formatCurrency(c.cpa, currency) : 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#D5B77A]">
                      {c.roas.toFixed(2)}x
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 text-[#A5B0A8] hover:text-[#F2F3EF]"
                        aria-label={`Edit ${c.campaignName}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCampaign(c.id)}
                        className="p-1.5 text-[#A5B0A8] hover:text-rose-400"
                        aria-label={`Delete ${c.campaignName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
