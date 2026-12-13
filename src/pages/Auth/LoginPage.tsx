import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { formatAuthError, loginWithEmail, loginWithGoogle } from '../../firebase/auth';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { enterDemoMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      navigate('/dashboard');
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
      await loginWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#101713] text-[#F2F3EF] flex flex-col justify-center px-6 py-12">
      <div className="max-w-md w-full mx-auto">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#F2F3EF]">
          ADSMART AI
        </Link>

        <div className="mt-6 bg-[#17231D] border border-[#24362C] rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Sign in to workspace</h1>
          <p className="mt-1.5 text-sm text-[#A5B0A8]">
            Access your brand analytics, campaign uploads, and forecasts.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200 leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-xs font-medium text-[#A5B0A8]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-[#D5B77A] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5B0A8] hover:text-[#F2F3EF]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white rounded-lg transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#24362C]" />
            <span className="text-xs text-[#A5B0A8]">or</span>
            <div className="h-px flex-1 bg-[#24362C]" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 text-sm font-medium bg-[#101713] hover:bg-[#1E3027] border border-[#2A3F33] text-[#F2F3EF] rounded-lg transition-colors"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={handleDemo}
              className="w-full py-2.5 px-4 text-sm font-medium border border-[#D5B77A]/40 hover:bg-[#1E3027] text-[#D5B77A] rounded-lg transition-colors inline-flex items-center justify-center gap-2"
            >
              Explore Demo Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-[#A5B0A8]">
            New to ADSMART AI?{' '}
            <Link to="/register" className="text-[#F2F3EF] font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
