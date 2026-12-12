import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail, MailCheck, RefreshCw, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { authApi } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { Button } from '../components/ui/Button';
import { VybeLogo } from '../components/ui/VybeLogo';
import { useAuth } from '../context/AuthContext';
import { EmailVerificationDelivery } from '../types';

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name is too long'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser, logout } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [deliveryInfo, setDeliveryInfo] = useState<EmailVerificationDelivery | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const result = await registerUser(values.name, values.email, values.password);
      setRegisteredEmail(result.user.email);
      setDeliveryInfo(result.emailVerification ?? null);
      setCooldown(60);
      toast.success('Account created! Please verify your email address.');
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Registration failed');
      setServerError(msg);
      toast.error(msg);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail || cooldown > 0) return;
    setResending(true);
    try {
      const res = await authApi.resendVerification(registeredEmail);
      setDeliveryInfo({
        required: true,
        emailDelivered: res.emailDelivered,
        provider: res.provider as EmailVerificationDelivery['provider'],
        previewUrl: res.previewUrl,
        error: res.error,
      });
      setCooldown(60);
      toast.success(res.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not resend verification email'));
    } finally {
      setResending(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-lg items-center px-4 py-12">
        <div className="w-full rounded-3xl bg-[#181A20] vybe-border p-7 sm:p-9 shadow-elevated space-y-6">
          <VybeLogo compact />

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D6FF62]/15 text-[#D6FF62]">
            <MailCheck className="h-6 w-6" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold text-[#F5F5F2]">
              You&apos;re almost there. Verify your email to unlock your VYBE account.
            </h1>
            <p className="text-sm leading-relaxed text-[#A4A6AE]">
              We registered <span className="font-semibold text-[#F5F5F2]">{registeredEmail}</span>.
              Check your inbox for a verification link before booking tickets.
            </p>
          </div>

          {deliveryInfo && !deliveryInfo.emailDelivered && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-xs leading-relaxed text-amber-200">
              <strong className="block text-amber-100">SMTP Delivery Status</strong>
              {deliveryInfo.error ||
                'Email delivery is not configured in this local environment.'}
            </div>
          )}

          {deliveryInfo?.previewUrl && (
            <div className="rounded-2xl bg-[#B9A5FF]/10 border border-[#B9A5FF]/30 p-4 text-xs space-y-1.5">
              <p className="font-semibold text-[#B9A5FF]">Development Mail Preview Available</p>
              <a
                href={deliveryInfo.previewUrl}
                target="_blank"
                rel="noreferrer"
                className="underline text-[#F5F5F2] break-all"
              >
                {deliveryInfo.previewUrl}
              </a>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              loading={resending}
              disabled={cooldown > 0}
              onClick={handleResend}
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification'}
            </Button>
            <Link to="/events" className="flex-1">
              <Button variant="secondary" className="w-full">
                Browse Events
              </Button>
            </Link>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs text-[#A4A6AE]">
            <button
              type="button"
              onClick={() => {
                logout();
                setRegisteredEmail(null);
              }}
              className="hover:text-[#F5F5F2] underline"
            >
              Use a different email
            </button>
            <Link to="/login" className="text-[#D6FF62] font-medium hover:underline">
              Proceed to Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl bg-[#181A20] vybe-border p-7 sm:p-9 shadow-elevated">
        <div className="mb-7 space-y-2">
          <VybeLogo compact />
          <h1 className="pt-3 font-display text-2xl font-extrabold text-[#F5F5F2]">
            Create your VYBE account
          </h1>
          <p className="text-sm text-[#A4A6AE]">
            Discover curated events and lock in verified seats in seconds.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#A4A6AE] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Mehta"
                {...register('name')}
                className="h-11 w-full rounded-xl bg-[#101114] vybe-border pl-10 pr-3.5 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/50 focus:border-[#D6FF62] focus:outline-none"
              />
            </div>
            {errors.name && <p className="mt-1.5 text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#A4A6AE] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
                className="h-11 w-full rounded-xl bg-[#101114] vybe-border pl-10 pr-3.5 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/50 focus:border-[#D6FF62] focus:outline-none"
              />
            </div>
            {errors.email && <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>}
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-medium text-[#A4A6AE] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min 8 chars, upper, lower & number"
                {...register('password')}
                className="h-11 w-full rounded-xl bg-[#101114] vybe-border pl-10 pr-11 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/50 focus:border-[#D6FF62] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A4A6AE] hover:text-[#F5F5F2]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-xs text-red-400">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-confirm-password"
              className="block text-xs font-medium text-[#A4A6AE] mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                id="reg-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat your password"
                {...register('confirmPassword')}
                className="h-11 w-full rounded-xl bg-[#101114] vybe-border pl-10 pr-11 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/50 focus:border-[#D6FF62] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A4A6AE] hover:text-[#F5F5F2]"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs text-red-400">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full mt-2">
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#A4A6AE]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#D6FF62] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
