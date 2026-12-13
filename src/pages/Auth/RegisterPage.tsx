import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { formatAuthError, loginWithGoogle, registerWithEmail } from '../../firebase/auth';
import { createOrUpdateUserProfile } from '../../firebase/firestore';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const user = await registerWithEmail(email, password, displayName);
      await createOrUpdateUserProfile(user.uid, {
        displayName: displayName.trim(),
        email: user.email ?? email.trim(),
        currency: 'INR',
        themePreference: 'obsidian',
        emailAlertsEnabled: true,
        weeklyDigestEnabled: true,
        onboardingCompleted: false,
      });
      navigate('/onboarding');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const user = await loginWithGoogle();
      await createOrUpdateUserProfile(user.uid, {
        displayName: user.displayName || user.email?.split('@')[0] || 'ADSMART Member',
        email: user.email || 'member@adsmart.local',
        currency: 'INR',
        themePreference: 'obsidian',
        emailAlertsEnabled: true,
        weeklyDigestEnabled: true,
        onboardingCompleted: false,
      });
      navigate('/onboarding');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101713] text-[#F2F3EF] flex flex-col justify-center px-6 py-12">
      <div className="max-w-md w-full mx-auto">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#F2F3EF]">
          ADSMART AI
        </Link>

        <div className="mt-6 bg-[#17231D] border border-[#24362C] rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Create your account</h1>
          <p className="mt-1.5 text-sm text-[#A5B0A8]">
            Set up your marketing intelligence workspace in under two minutes.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200 leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Aarav Mehta"
                className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Work Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@brand.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <div>
              <label htmlFor="reg-pass" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5B0A8] hover:text-[#F2F3EF]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#24362C]" />
            <span className="text-xs text-[#A5B0A8]">or</span>
            <div className="h-px flex-1 bg-[#24362C]" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 text-sm font-medium bg-[#101713] hover:bg-[#1E3027] border border-[#2A3F33] text-[#F2F3EF] rounded-lg transition-colors"
          >
            Sign up with Google
          </button>

          <p className="mt-6 text-center text-xs text-[#A5B0A8]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#F2F3EF] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
