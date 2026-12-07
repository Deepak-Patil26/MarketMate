import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { getApiErrorMessage } from '../api/client.ts';
import { useToast } from '../context/ToastContext.tsx';
import { BrandMark } from '../components/BrandMark.tsx';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginForm) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password);
      showToast(`Welcome back, ${user.name}`, 'success');
      if (user.role === 'admin') {
        navigate('/admin');
      } else if (!user.businessId) {
        navigate('/onboarding');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] flex flex-col justify-center py-12 px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-md w-full mx-auto space-y-6"
      >
        <div className="space-y-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-sm font-bold text-[#171717] font-display"
          >
            <BrandMark className="w-6 h-6" />
            <span>MarketMate AI</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight pt-2">
            Sign in to your workspace
          </h1>
          <p className="text-sm text-[#52504C]">
            Manage campaigns, customer segments, and margin-safe offers.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white border border-[#E4DFD6] rounded-2xl p-6 sm:p-8 space-y-4 shadow-[0_14px_36px_rgba(23,23,23,0.05)]"
        >
          {serverError && (
            <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] px-3.5 py-2.5 text-sm">
              {serverError}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-xs font-medium text-[#52504C]">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="mm-input"
              placeholder="owner@mybakery.com"
            />
            {errors.email && <p className="text-xs text-[#B91C1C]">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-xs font-medium text-[#52504C]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-[#315BDB] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="mm-input"
            />
            {errors.password && (
              <p className="text-xs text-[#B91C1C]">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors shadow-[0_8px_20px_rgba(49,91,219,0.2)]"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#52504C] pt-1">
          <span>
            New here?{' '}
            <Link to="/register" className="font-semibold text-[#315BDB] hover:underline">
              Create owner account
            </Link>
          </span>
          <Link to="/admin/login" className="text-[#76726A] hover:text-[#171717]">
            Platform Admin
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
