import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { motion } from 'motion/react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useToast } from '../context/ToastContext.tsx';
import { BrandMark } from '../components/BrandMark.tsx';

const schema = z.object({
  token: z.string().min(16, 'Enter a valid reset token'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [errorMessage, setErrorMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ token: string; newPassword: string }>({
    resolver: zodResolver(schema),
    defaultValues: { token: params.get('token') || '', newPassword: '' },
  });

  const onSubmit = async (values: { token: string; newPassword: string }) => {
    setErrorMessage('');
    try {
      await apiClient.post('/auth/reset-password', values);
      showToast('Password updated. Please sign in.', 'success');
      navigate('/login');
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
            Reset your password
          </h1>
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

          <div className="space-y-1.5">
            <label htmlFor="token" className="block text-xs font-medium text-[#52504C]">
              Reset token
            </label>
            <input id="token" type="text" {...register('token')} className="mm-input font-mono" />
            {errors.token && <p className="text-xs text-[#B91C1C]">{errors.token.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="newPassword" className="block text-xs font-medium text-[#52504C]">
              New password
            </label>
            <input
              id="newPassword"
              type="password"
              {...register('newPassword')}
              className="mm-input"
            />
            {errors.newPassword && (
              <p className="text-xs text-[#B91C1C]">{errors.newPassword.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>

        <p className="text-xs text-[#52504C]">
          <Link to="/login" className="hover:text-[#171717]">
            Back to Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
