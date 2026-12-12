import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { getApiErrorMessage } from '../api/client';
import { Button } from '../components/ui/Button';
import { VybeLogo } from '../components/ui/VybeLogo';
import { useAuth } from '../context/AuthContext';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from || '/events';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password);
      if (!user.emailVerified) {
        toast.info('Signed in! Please verify your email address to unlock ticket booking.');
      } else {
        toast.success(`Welcome back, ${user.name}`);
      }
      navigate(
        user.role === 'ADMIN' && from === '/events' ? '/admin/control-center' : from,
        { replace: true },
      );
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Invalid email or password');
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl bg-[#181A20] vybe-border p-7 sm:p-9 shadow-elevated">
        <div className="mb-7 space-y-2">
          <VybeLogo compact />
          <h1 className="pt-3 font-display text-2xl font-extrabold text-[#F5F5F2]">
            Sign in to VYBE
          </h1>
          <p className="text-sm text-[#A4A6AE]">
            Access your tickets, reserve seats, and manage upcoming experiences.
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
            <label htmlFor="login-email" className="block text-xs font-medium text-[#A4A6AE] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register('email')}
                className="h-11 w-full rounded-xl bg-[#101114] vybe-border pl-10 pr-3.5 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/50 focus:border-[#D6FF62] focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="mt-1.5 text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#A4A6AE] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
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

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full mt-2">
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#A4A6AE]">
          New to VYBE?{' '}
          <Link to="/register" className="font-semibold text-[#D6FF62] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
