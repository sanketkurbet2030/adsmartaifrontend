import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { formatAuthError, requestPasswordReset } from '../../firebase/auth';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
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
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Reset your password</h1>
          <p className="mt-1.5 text-sm text-[#A5B0A8]">
            Enter the email associated with your account and we will send a recovery link.
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200">
              {error}
            </div>
          )}

          {sent ? (
            <div className="mt-6 p-5 rounded-lg bg-[#101713] border border-[#24362C] space-y-3">
              <div className="flex items-center gap-2 text-[#10B981] text-sm font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Recovery email sent</span>
              </div>
              <p className="text-xs text-[#A5B0A8] leading-relaxed">
                If an account exists for <strong className="text-[#F2F3EF]">{email}</strong>, a
                password reset link has been dispatched.
              </p>
              <div className="pt-2 flex items-center gap-4 text-xs">
                <Link to="/login" className="text-[#D5B77A] hover:underline">
                  Back to Login
                </Link>
                <Link to="/reset-password" className="text-[#A5B0A8] hover:text-[#F2F3EF]">
                  Have a reset code?
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="fp-email" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Email Address
                </label>
                <input
                  id="fp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white rounded-lg transition-colors"
              >
                {loading ? 'Sending link...' : 'Send Recovery Link'}
              </button>
              <div className="pt-2 text-center">
                <Link to="/login" className="text-xs text-[#A5B0A8] hover:text-[#F2F3EF]">
                  Return to Sign In
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
