import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { formatCurrency } from '../../utils/formatters';
import type { BrandProfile, CampaignObjective } from '../../types';

const PLATFORMS = ['Google Ads', 'Instagram Ads', 'Facebook Ads', 'LinkedIn Ads', 'YouTube Ads'];
const OBJECTIVES: CampaignObjective[] = ['Awareness', 'Traffic', 'Leads', 'Conversions', 'Retention'];

export default function BrandsPage() {
  const {
    brands,
    selectedBrandId,
    setSelectedBrandId,
    currency,
    saveBrand,
    editBrand,
    removeBrand,
  } = useWorkspace();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('');
  const [industry, setIndustry] = useState('');
  const [productOrService, setProductOrService] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>(['Google Ads']);
  const [monthlyBudget, setMonthlyBudget] = useState('100000');
  const [campaignObjective, setCampaignObjective] = useState<CampaignObjective>('Conversions');
  const [targetCpa, setTargetCpa] = useState('500');
  const [targetRoas, setTargetRoas] = useState('3.0');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setBusinessName('');
    setIndustry('');
    setProductOrService('');
    setTargetAudience('');
    setPreferredPlatforms(['Google Ads', 'Instagram Ads']);
    setMonthlyBudget('150000');
    setCampaignObjective('Conversions');
    setTargetCpa('500');
    setTargetRoas('3.2');
    setShowForm(true);
  };

  const openEdit = (b: BrandProfile) => {
    setEditingId(b.id);
    setBusinessName(b.businessName);
    setIndustry(b.industry);
    setProductOrService(b.productOrService);
    setTargetAudience(b.targetAudience);
    setPreferredPlatforms(b.preferredPlatforms);
    setMonthlyBudget(String(b.monthlyBudget));
    setCampaignObjective(b.campaignObjective);
    setTargetCpa(String(b.targetCpa));
    setTargetRoas(String(b.targetRoas));
    setShowForm(true);
  };

  const togglePlatform = (p: string) => {
    setPreferredPlatforms((prev) =>
      prev.includes(p)
        ? prev.length > 1
          ? prev.filter((item) => item !== p)
          : prev
        : [...prev, p],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        businessName: businessName.trim(),
        industry: industry.trim(),
        productOrService: productOrService.trim(),
        targetAudience: targetAudience.trim(),
        preferredPlatforms,
        monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
        campaignObjective,
        targetCpa: Math.max(0, Number(targetCpa) || 0),
        targetRoas: Math.max(0, Number(targetRoas) || 0),
      };
      if (editingId) {
        await editBrand(editingId, payload);
      } else {
        await saveBrand(payload);
      }
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Brand Profiles</h1>
          <p className="text-sm text-[#A5B0A8] mt-1">
            Manage business benchmarks, target CPA/ROAS, and preferred advertising channels.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Brand Profile
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#17231D] border border-[#2A3F33] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#24362C]">
            <h2 className="text-base font-semibold text-[#F2F3EF]">
              {editingId ? 'Edit Brand Profile' : 'New Brand Profile'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-[#A5B0A8] hover:text-[#F2F3EF]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Business Name</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Industry</label>
              <input
                type="text"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Product or Service</label>
              <input
                type="text"
                required
                value={productOrService}
                onChange={(e) => setProductOrService(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Target Audience</label>
              <input
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1.5">Preferred Platforms</label>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    preferredPlatforms.includes(p)
                      ? 'bg-[#1E3027] border-[#16A34A] text-[#F2F3EF]'
                      : 'bg-[#101713] border-[#2A3F33] text-[#A5B0A8]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Monthly Budget</label>
              <input
                type="number"
                min={0}
                required
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Objective</label>
              <select
                value={campaignObjective}
                onChange={(e) => setCampaignObjective(e.target.value as CampaignObjective)}
                className="w-full px-3 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Target CPA</label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={targetCpa}
                onChange={(e) => setTargetCpa(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5B0A8] mb-1">Target ROAS (x)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                required
                value={targetRoas}
                onChange={(e) => setTargetRoas(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs border border-[#2A3F33] rounded-lg text-[#A5B0A8] hover:text-[#F2F3EF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Brand'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {brands.map((brand) => {
          const isActive = brand.id === selectedBrandId;
          return (
            <div
              key={brand.id}
              className={`bg-[#17231D] border rounded-xl p-6 space-y-4 ${
                isActive ? 'border-[#16A34A]' : 'border-[#24362C]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#D5B77A]">
                    {brand.industry} · {brand.campaignObjective}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#F2F3EF]">
                    {brand.businessName}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => setSelectedBrandId(brand.id)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#101713] border border-[#2A3F33] hover:border-[#16A34A] rounded-lg text-[#F2F3EF]"
                    >
                      Set Active
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(brand)}
                    className="p-1.5 text-[#A5B0A8] hover:text-[#F2F3EF] rounded-lg border border-[#24362C]"
                    aria-label={`Edit ${brand.businessName}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(brand.id)}
                    className="p-1.5 text-[#A5B0A8] hover:text-rose-400 rounded-lg border border-[#24362C]"
                    aria-label={`Delete ${brand.businessName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#A5B0A8] leading-relaxed">
                <strong className="text-[#F2F3EF]">Offering:</strong> {brand.productOrService}
              </p>
              <p className="text-xs text-[#A5B0A8] leading-relaxed">
                <strong className="text-[#F2F3EF]">Audience:</strong> {brand.targetAudience}
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#24362C] text-xs">
                <div>
                  <p className="text-[#A5B0A8]">Monthly Budget</p>
                  <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#F2F3EF]">
                    {formatCurrency(brand.monthlyBudget, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[#A5B0A8]">Target CPA</p>
                  <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#F2F3EF]">
                    {formatCurrency(brand.targetCpa, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[#A5B0A8]">Target ROAS</p>
                  <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#D5B77A]">
                    {brand.targetRoas.toFixed(2)}x
                  </p>
                </div>
              </div>

              <div className="text-xs text-[#A5B0A8]">
                Channels: {brand.preferredPlatforms.join(' · ')}
              </div>

              {confirmDeleteId === brand.id && (
                <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800/60 flex items-center justify-between gap-3 text-xs">
                  <span className="text-rose-200">Delete this brand profile?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1 border border-[#2A3F33] rounded text-[#F2F3EF]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeBrand(brand.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2.5 py-1 bg-rose-600 text-white rounded"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
