import { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import {
  completePasswordReset,
  formatAuthError,
  verifyResetCode,
} from '../../firebase/auth';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('oobCode') || '';
  const [oobCode, setOobCode] = useState(initialCode);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialCode) return;
    verifyResetCode(initialCode)
      .then((email) => setVerifiedEmail(email))
      .catch((err) => setError(formatAuthError(err)));
  }, [initialCode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!oobCode.trim()) {
      setError('A valid password reset code from your email link is required.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await completePasswordReset(oobCode.trim(), newPassword);
      setSuccess(true);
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
          <h1 className="font-display text-2xl font-bold text-[#F2F3EF]">Set a new password</h1>
          <p className="mt-1.5 text-sm text-[#A5B0A8]">
            {verifiedEmail
              ? `Resetting password for ${verifiedEmail}`
              : 'Enter the reset code from your recovery email and choose a new password.'}
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200">
              {error}
            </div>
          )}

          {success ? (
            <div className="mt-6 p-5 rounded-lg bg-[#101713] border border-[#24362C] space-y-3">
              <div className="flex items-center gap-2 text-[#10B981] text-sm font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Password updated</span>
              </div>
              <p className="text-xs text-[#A5B0A8]">
                Your password has been updated. You can now sign in with your new credentials.
              </p>
              <Link
                to="/login"
                className="inline-block px-4 py-2 text-xs font-semibold bg-[#16A34A] text-white rounded-lg"
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!initialCode && (
                <div>
                  <label htmlFor="rp-code" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                    Reset Code (oobCode)
                  </label>
                  <input
                    id="rp-code"
                    type="text"
                    required
                    value={oobCode}
                    onChange={(e) => setOobCode(e.target.value)}
                    placeholder="Paste code from recovery URL"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="rp-new" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  New Password
                </label>
                <input
                  id="rp-new"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <div>
                <label htmlFor="rp-confirm" className="block text-xs font-medium text-[#A5B0A8] mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="rp-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#101713] border border-[#2A3F33] rounded-lg text-[#F2F3EF] focus:outline-none focus:border-[#16A34A]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white rounded-lg transition-colors"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
              <div className="pt-2 text-center">
                <Link to="/forgot-password" className="text-xs text-[#D5B77A] hover:underline">
                  Need a new reset email?
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
