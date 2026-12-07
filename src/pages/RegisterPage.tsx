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

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterForm) => {
    setServerError('');
    try {
      await registerUser(values.name, values.email, values.password);
      showToast('Account created! Let us set up your business profile.', 'success');
      navigate('/onboarding');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed.'));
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
            Create your business account
          </h1>
          <p className="text-sm text-[#52504C]">
            Set up your shop profile and start planning campaigns in minutes.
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
            <label htmlFor="name" className="block text-xs font-medium text-[#52504C]">
              Your name
            </label>
            <input
              id="name"
              type="text"
              {...register('name')}
              className="mm-input"
              placeholder="Priya Sharma"
            />
            {errors.name && <p className="text-xs text-[#B91C1C]">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-xs font-medium text-[#52504C]">
              Email address
            </label>
            <input
              id="email"
              type="email"
              {...register('email')}
              className="mm-input"
              placeholder="priya@sunrisecafe.com"
            />
            {errors.email && <p className="text-xs text-[#B91C1C]">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-xs font-medium text-[#52504C]">
              Password (minimum 8 characters)
            </label>
            <input
              id="password"
              type="password"
              {...register('password')}
              className="mm-input"
            />
            {errors.password && (
              <p className="text-xs text-[#B91C1C]">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="block text-xs font-medium text-[#52504C]">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              {...register('confirmPassword')}
              className="mm-input"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-[#B91C1C]">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors shadow-[0_8px_20px_rgba(49,91,219,0.2)]"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-[#52504C]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#315BDB] hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
