import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { sendEmailVerification } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { formatAuthError, requestPasswordReset } from '../../firebase/auth';
import { getExternalServiceStatus } from '../../services/analyticsService';
import type { CurrencyCode, ThemePreference } from '../../types';

export default function SettingsPage() {
  const { user, userProfile, isDemoMode, signOutAll } = useAuth();
  const { currency, themePreference, updatePreferences, notify } = useWorkspace();

  const [displayName, setDisplayName] = useState(
    userProfile?.displayName ?? user?.displayName ?? 'Demo Explorer',
  );
  const [companyName, setCompanyName] = useState(userProfile?.companyName ?? '');
  const [roleTitle, setRoleTitle] = useState(userProfile?.roleTitle ?? '');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(currency);
  const [selectedTheme, setSelectedTheme] = useState<ThemePreference>(themePreference);
  const [emailAlerts, setEmailAlerts] = useState(userProfile?.emailAlertsEnabled ?? true);
  const [weeklyDigest, setWeeklyDigest] = useState(userProfile?.weeklyDigestEnabled ?? true);
  const [saving, setSaving] = useState(false);

  const serviceStatus = getExternalServiceStatus();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updatePreferences({
        displayName,
        companyName,
        roleTitle,
        currency: selectedCurrency,
        themePreference: selectedTheme,
        emailAlertsEnabled: emailAlerts,
        weeklyDigestEnabled: weeklyDigest,
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    try {
      await requestPasswordReset(user.email);
      notify('success', `Password reset email sent to ${user.email}.`);
    } catch (err) {
      notify('error', formatAuthError(err));
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      notify('success', `Verification email dispatched to ${user.email}.`);
    } catch (err) {
      notify('error', formatAuthError(err));
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Workspace Settings</h1>
        <p className="text-sm text-[#A5B0A8] mt-1">
          Manage personal profile, currency, notification rules, theme, and security.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-6"
      >
        <h2 className="text-sm font-semibold text-[#F2F3EF] border-b border-[#24362C] pb-3">
          Personal & Business Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Email Address</label>
            <input
              type="email"
              disabled
              value={isDemoMode ? 'demo@adsmart.local' : user?.email ?? ''}
              className="w-full px-3.5 py-2 text-sm bg-[#101713]/60 border border-[#24362C] rounded-lg text-[#A5B0A8]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Organization</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Your company name"
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Role</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Growth Lead, Founder"
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Reporting Currency</label>
            <select
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A5B0A8] mb-1">Surface Theme</label>
            <select
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value as ThemePreference)}
              className="w-full px-3.5 py-2 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF]"
            >
              <option value="obsidian">Obsidian Emerald (#101713)</option>
              <option value="slate">Executive Dark Slate (#12191E)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#24362C] text-xs">
          <p className="font-semibold text-[#F2F3EF]">Notification Preferences</p>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="accent-[#16A34A]"
            />
            <span className="text-[#A5B0A8]">
              Notify me when campaign spend exceeds threshold with zero conversions
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={weeklyDigest}
              onChange={(e) => setWeeklyDigest(e.target.checked)}
              className="accent-[#16A34A]"
            />
            <span className="text-[#A5B0A8]">
              Include weekly brand ROAS & budget utilisation digest
            </span>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Brand Management & Security */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F2F3EF]">Security & Account</h2>
          {isDemoMode ? (
            <p className="text-xs text-[#A5B0A8] leading-relaxed">
              You are browsing in Demo Mode. Sign in with Firebase Authentication to manage
              account credentials and cloud persistence.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#A5B0A8]">Email Verification</span>
                <span className={user?.emailVerified ? 'text-[#10B981]' : 'text-amber-400'}>
                  {user?.emailVerified ? 'Verified' : 'Pending Verification'}
                </span>
              </div>
              {!user?.emailVerified && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="px-3 py-1.5 border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#D5B77A]"
                >
                  Resend Verification Email
                </button>
              )}
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="px-3.5 py-2 border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#F2F3EF]"
                >
                  Send Password Reset Email
                </button>
                <button
                  type="button"
                  onClick={signOutAll}
                  className="px-3.5 py-2 border border-rose-800/70 hover:bg-rose-950/40 rounded-lg text-rose-300"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#F2F3EF]">
            Modular Backend & Brand Links
          </h2>
          <div className="space-y-2 text-xs text-[#A5B0A8]">
            <div className="flex justify-between">
              <span>Java Spring Boot REST API</span>
              <span className="font-mono text-[#D5B77A]">
                {serviceStatus.springBootConnected ? 'Connected' : 'Standby'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Python FastAPI ML Service</span>
              <span className="font-mono text-[#D5B77A]">
                {serviceStatus.fastApiConnected ? 'Connected' : 'Standby'}
              </span>
            </div>
          </div>
          <div className="pt-2">
            <Link
              to="/dashboard/brands"
              className="inline-block px-3.5 py-2 text-xs font-medium border border-[#2A3F33] hover:bg-[#1E3027] rounded-lg text-[#F2F3EF]"
            >
              Manage Brand Profiles
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
