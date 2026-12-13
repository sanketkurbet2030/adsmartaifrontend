import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { createOrUpdateUserProfile } from '../../firebase/firestore';
import type { CampaignObjective } from '../../types';

const PLATFORM_OPTIONS = [
  'Google Ads',
  'Instagram Ads',
  'Facebook Ads',
  'LinkedIn Ads',
  'YouTube Ads',
];

const OBJECTIVES: CampaignObjective[] = [
  'Awareness',
  'Traffic',
  'Leads',
  'Conversions',
  'Retention',
];

export default function OnboardingPage() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { saveBrand, notify } = useWorkspace();
  const navigate = useNavigate();

  const [businessName, setBusinessName] = useState('');
  const [industry, setIndustry] = useState('');
  const [productOrService, setProductOrService] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>([
    'Google Ads',
    'Instagram Ads',
  ]);
  const [monthlyBudget, setMonthlyBudget] = useState('150000');
  const [campaignObjective, setCampaignObjective] =
    useState<CampaignObjective>('Conversions');
  const [targetCpa, setTargetCpa] = useState('500');
  const [targetRoas, setTargetRoas] = useState('3.2');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const togglePlatform = (platform: string) => {
    setPreferredPlatforms((prev) =>
      prev.includes(platform)
        ? prev.length > 1
          ? prev.filter((p) => p !== platform)
          : prev
        : [...prev, platform],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!businessName.trim() || !industry.trim() || !productOrService.trim() || !targetAudience.trim()) {
      setError('Please complete all business and audience fields.');
      return;
    }
    const budgetNum = Number(monthlyBudget);
    const cpaNum = Number(targetCpa);
    const roasNum = Number(targetRoas);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setError('Monthly advertising budget must be greater than 0.');
      return;
    }
    if (!Number.isFinite(cpaNum) || cpaNum < 0 || !Number.isFinite(roasNum) || roasNum < 0) {
      setError('Target CPA and Target ROAS must be non-negative numbers.');
      return;
    }

    setSubmitting(true);
    try {
      await saveBrand({
        businessName: businessName.trim(),
        industry: industry.trim(),
        productOrService: productOrService.trim(),
        targetAudience: targetAudience.trim(),
        preferredPlatforms,
        monthlyBudget: budgetNum,
        campaignObjective,
        targetCpa: cpaNum,
        targetRoas: roasNum,
        zeroConvSpendThreshold: Math.round(Math.max(2000, budgetNum * 0.03)),
        lowConvCtrThreshold: 1.0,
      });

      if (user) {
        await createOrUpdateUserProfile(user.uid, {
          displayName:
            userProfile?.displayName ||
            user.displayName ||
            user.email?.split('@')[0] ||
            'ADSMART User',
          email: user.email || userProfile?.email || 'member@adsmart.local',
          companyName: businessName.trim(),
          onboardingCompleted: true,
        });
        await refreshUserProfile();
      }
      notify('success', 'Brand profile created. Welcome to your workspace.');
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101713] text-[#F2F3EF] py-12 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight">ADSMART AI</span>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-xs text-[#A5B0A8] hover:text-[#F2F3EF]"
          >
            Skip to Dashboard
          </button>
        </div>

        <div className="mt-6 bg-[#17231D] border border-[#24362C] rounded-xl p-8">
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
            Brand Onboarding
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-[#F2F3EF]">
            Configure Your Primary Brand Profile
          </h1>
          <p className="mt-1.5 text-sm text-[#A5B0A8]">
            These targets drive issue detection thresholds, budget planning, and KPI benchmarks.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Veloce Athletics"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Industry
                </label>
                <input
                  type="text"
                  required
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. D2C Apparel, SaaS, Retail"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Product or Service
              </label>
              <input
                type="text"
                required
                value={productOrService}
                onChange={(e) => setProductOrService(e.target.value)}
                placeholder="Core product lines or service offerings"
                className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Target Audience
              </label>
              <input
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Demographics, buyer intent, and primary regions"
                className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5B0A8] mb-2">
                Preferred Advertising Platforms
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((platform) => {
                  const active = preferredPlatforms.includes(platform);
                  return (
                    <button
                      key={platform}
                      type="button"
                      onClick={() => togglePlatform(platform)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1E3027] border-[#16A34A] text-[#F2F3EF]'
                          : 'bg-[#101713] border-[#2A3F33] text-[#A5B0A8] hover:text-[#F2F3EF]'
                      }`}
                    >
                      {platform}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Monthly Advertising Budget
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Primary Campaign Objective
                </label>
                <select
                  value={campaignObjective}
                  onChange={(e) => setCampaignObjective(e.target.value as CampaignObjective)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                >
                  {OBJECTIVES.map((obj) => (
                    <option key={obj} value={obj}>
                      {obj}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Target CPA
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={targetCpa}
                  onChange={(e) => setTargetCpa(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Target ROAS (x)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  required
                  value={targetRoas}
                  onChange={(e) => setTargetRoas(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {submitting ? 'Saving Brand Profile...' : 'Complete Setup & Open Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
