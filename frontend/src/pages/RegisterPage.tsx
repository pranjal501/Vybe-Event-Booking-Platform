import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { getApiErrorMessage } from '../api/client';
import { Button } from '../components/ui/Button';
import { VybeLogo } from '../components/ui/VybeLogo';
import { useAuth } from '../context/AuthContext';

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
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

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
      const user = await registerUser(values.name, values.email, values.password);
      toast.success(`Welcome to VYBE, ${user.name}!`);
      navigate('/events', { replace: true });
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Registration failed');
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
