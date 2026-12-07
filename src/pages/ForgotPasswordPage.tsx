import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { motion } from 'motion/react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { BrandMark } from '../components/BrandMark.tsx';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordPage() {
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: { email: string }) => {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await apiClient.post('/auth/forgot-password', values);
      setStatusMessage(res.data?.data?.message || 'Password reset request processed.');
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] flex flex-col justify-center py-12 px-4">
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
          <h1 className="text-2xl font-bold text-[#171717] tracking-tight pt-2">
            Forgot your password?
          </h1>
          <p className="text-sm text-[#52504C]">
            Enter your account email to request a password reset token.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white border border-[#E4DFD6] rounded-2xl p-6 sm:p-7 space-y-4 shadow-[0_14px_36px_rgba(23,23,23,0.05)]"
        >
          {errorMessage && (
            <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] p-3 text-sm">
              {errorMessage}
            </div>
          )}
          {statusMessage && (
            <div className="rounded-lg bg-[#DCD7F5]/45 border border-[#315BDB]/30 text-[#171717] p-3 text-sm">
              {statusMessage}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-xs font-medium text-[#52504C]">
              Account email
            </label>
            <input id="email" type="email" {...register('email')} className="mm-input" />
            {errors.email && <p className="text-xs text-[#B91C1C]">{errors.email.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {isSubmitting ? 'Submitting...' : 'Request Reset'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#52504C]">
          <Link to="/reset-password" className="text-[#315BDB] font-semibold hover:underline">
            Have a reset token?
          </Link>
          <Link to="/login" className="hover:text-[#171717]">
            Back to Sign In
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
