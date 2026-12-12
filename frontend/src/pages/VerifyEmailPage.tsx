import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, MailCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { Button } from '../components/ui/Button';
import { VybeLogo } from '../components/ui/VybeLogo';
import { useAuth } from '../context/AuthContext';

type VerifyStatus =
  | 'verifying'
  | 'success'
  | 'already_verified'
  | 'expired'
  | 'invalid'
  | 'error';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const { isAuthenticated, refreshProfile } = useAuth();

  const [status, setStatus] = useState<VerifyStatus>(token ? 'verifying' : 'invalid');
  const [message, setMessage] = useState<string>('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);

  const runVerification = async () => {
    if (!token) {
      setStatus('invalid');
      setMessage('Missing verification token in URL.');
      return;
    }

    setStatus('verifying');
    try {
      const result = await authApi.verifyEmail(token);
      if (isAuthenticated) {
        await refreshProfile();
      }
      if (result.alreadyVerified) {
        setStatus('already_verified');
        setMessage('Your email address was already verified.');
      } else {
        setStatus('success');
        setMessage('Your email address has been verified and ticket booking is now unlocked.');
      }
    } catch (error) {
      const errMsg = getApiErrorMessage(error, 'Verification failed');
      setMessage(errMsg);
      const lower = errMsg.toLowerCase();
      if (lower.includes('expired')) {
        setStatus('expired');
      } else if (lower.includes('invalid') || lower.includes('used')) {
        setStatus('invalid');
      } else {
        setStatus('error');
      }
    }
  };

  useEffect(() => {
    runVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    try {
      const res = await authApi.resendVerification(resendEmail.trim());
      toast.success(res.message);
      if (res.previewUrl) {
        toast.info('Development preview link generated (check console or email notice).');
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to resend verification email'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-lg items-center px-4 py-12">
      <div className="w-full rounded-3xl bg-[#181A20] vybe-border p-8 sm:p-10 shadow-elevated text-center space-y-6">
        <div className="flex justify-center">
          <VybeLogo compact />
        </div>

        {status === 'verifying' && (
          <div className="space-y-4 py-4">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#D6FF62]" />
            <h1 className="font-display text-2xl font-extrabold text-[#F5F5F2]">
              Verifying your email...
            </h1>
            <p className="text-sm text-[#A4A6AE]">
              Confirming your verification link with VYBE.
            </p>
          </div>
        )}

        {(status === 'success' || status === 'already_verified') && (
          <div className="space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D6FF62]/15 text-[#D6FF62]">
              {status === 'already_verified' ? (
                <MailCheck className="h-7 w-7" />
              ) : (
                <CheckCircle2 className="h-7 w-7" />
              )}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#F5F5F2]">
              {status === 'already_verified'
                ? 'Email already verified'
                : 'Email verified successfully'}
            </h1>
            <p className="text-sm leading-relaxed text-[#A4A6AE]">{message}</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link to="/events">
                  <Button variant="primary" size="lg">
                    Explore Events
                  </Button>
                </Link>
              ) : (
                <Link to="/login">
                  <Button variant="primary" size="lg">
                    Sign in to VYBE
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {(status === 'expired' || status === 'invalid') && (
          <div className="space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-300">
              {status === 'expired' ? (
                <Clock className="h-7 w-7" />
              ) : (
                <AlertCircle className="h-7 w-7" />
              )}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#F5F5F2]">
              {status === 'expired' ? 'Verification link expired' : 'Invalid verification link'}
            </h1>
            <p className="text-sm text-[#A4A6AE]">{message}</p>

            <form
              onSubmit={handleResend}
              className="mt-4 space-y-3 rounded-2xl bg-[#101114] vybe-border p-4 text-left"
            >
              <label
                htmlFor="resend-verify-email"
                className="block text-xs font-medium text-[#A4A6AE]"
              >
                Request a fresh verification link
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="resend-verify-email"
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-10 flex-1 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
                />
                <Button type="submit" variant="primary" size="sm" loading={resending}>
                  Resend Link
                </Button>
              </div>
            </form>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-300">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#F5F5F2]">
              Verification error
            </h1>
            <p className="text-sm text-[#A4A6AE]">{message}</p>
            <Button variant="secondary" onClick={runVerification}>
              Retry Verification
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
