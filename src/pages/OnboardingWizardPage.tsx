import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { BrandMark } from '../components/BrandMark.tsx';

const CATEGORIES = [
  'Restaurant',
  'Cafe',
  'Grocery',
  'Clothing',
  'Electronics',
  'Beauty and Salon',
  'Home-based business',
  'Retail shop',
  'Other',
] as const;

const SIZES = ['Solo', '2-10 employees', '11-50 employees', '50+ employees'] as const;

const onboardingSchema = z.object({
  name: z.string().trim().min(2, 'Business name is required'),
  category: z.enum(CATEGORIES),
  description: z.string().trim().min(10, 'Describe your business in at least 10 characters'),
  location: z.string().trim().min(2, 'Location is required'),
  contactNumber: z.string().trim().min(5, 'Contact number is required'),
  email: z.string().trim().email('Valid business email is required'),
  website: z.string().trim().optional().default(''),
  targetAudience: z.string().trim().min(3, 'Describe your target customers'),
  businessSize: z.enum(SIZES),
  monthlyBudget: z.coerce.number().min(0, 'Budget cannot be negative'),
  preferredLanguage: z.string().trim().min(2),
  currency: z.string().trim().min(3).max(5),
  operatingHours: z.string().trim().min(2),
  maxDiscountPercent: z.coerce.number().min(1).max(90),
});

type OnboardingForm = z.infer<typeof onboardingSchema>;

export default function OnboardingWizardPage() {
  const { user, refreshSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingForm>({
    resolver: zodResolver(onboardingSchema) as any,
    defaultValues: {
      name: '',
      category: 'Cafe',
      description: '',
      location: '',
      contactNumber: '',
      email: user?.email || '',
      website: '',
      targetAudience: '',
      businessSize: 'Solo',
      monthlyBudget: 250,
      preferredLanguage: 'English',
      currency: 'USD',
      operatingHours: 'Mon-Sat 9:00 AM - 7:00 PM',
      maxDiscountPercent: 35,
    },
  });

  const nextStep = async () => {
    const fieldsByStep: Record<number, Array<keyof OnboardingForm>> = {
      1: ['name', 'category', 'description', 'businessSize'],
      2: ['location', 'contactNumber', 'email', 'operatingHours'],
    };
    const valid = await trigger(fieldsByStep[step]);
    if (valid) setStep((s) => (s === 1 ? 2 : 3));
  };

  const onSubmit = async (values: OnboardingForm) => {
    setServerError('');
    try {
      await apiClient.post('/businesses', values);
      await refreshSession();
      showToast('Business workspace ready!', 'success');
      navigate('/dashboard');
    } catch (err) {
      setServerError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2.5 text-sm font-bold text-[#171717] font-display">
            <BrandMark className="w-6 h-6" />
            <span>MarketMate AI</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight pt-2">
            Set up your business profile
          </h1>
          <p className="text-sm text-[#52504C]">
            Step {step} of 3 — We use these details to tailor copy, offers, and campaign plans.
          </p>
        </div>

        {/* Hairline Step Progress */}
        <div className="grid grid-cols-3 border-b border-[#E4DFD6]">
          {[
            { num: 1, label: '01. Identity' },
            { num: 2, label: '02. Contact & Hours' },
            { num: 3, label: '03. Audience & Budget' },
          ].map((s) => (
            <div
              key={s.num}
              className={`pb-3 text-xs font-semibold border-b-2 transition-colors ${
                step === s.num
                  ? 'border-[#315BDB] text-[#171717]'
                  : step > s.num
                    ? 'border-[#315BDB]/45 text-[#315BDB]'
                    : 'border-transparent text-[#76726A]'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white border border-[#E4DFD6] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_14px_36px_rgba(23,23,23,0.05)]"
        >
          {serverError && (
            <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] p-3 text-sm">
              {serverError}
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Business Name
                    </label>
                    <input
                      {...register('name')}
                      className="mm-input"
                      placeholder="Sunrise Roasters & Bakery"
                    />
                    {errors.name && <p className="text-xs text-[#B91C1C]">{errors.name.message}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">Category</label>
                    <select {...register('category')} className="mm-input">
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52504C]">
                    Business Description
                  </label>
                  <textarea
                    rows={3}
                    {...register('description')}
                    className="mm-input"
                    placeholder="Neighborhood specialty coffee shop serving fresh sourdough pastries and single-origin espresso..."
                  />
                  {errors.description && (
                    <p className="text-xs text-[#B91C1C]">{errors.description.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52504C]">Team Size</label>
                  <select {...register('businessSize')} className="mm-input">
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      City / Neighborhood Location
                    </label>
                    <input
                      {...register('location')}
                      className="mm-input"
                      placeholder="Indiranagar, Bengaluru"
                    />
                    {errors.location && (
                      <p className="text-xs text-[#B91C1C]">{errors.location.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Contact Number
                    </label>
                    <input
                      {...register('contactNumber')}
                      className="mm-input"
                      placeholder="+1 555-234-5678"
                    />
                    {errors.contactNumber && (
                      <p className="text-xs text-[#B91C1C]">{errors.contactNumber.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Business Email
                    </label>
                    <input type="email" {...register('email')} className="mm-input" />
                    {errors.email && (
                      <p className="text-xs text-[#B91C1C]">{errors.email.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Website (optional)
                    </label>
                    <input
                      {...register('website')}
                      className="mm-input"
                      placeholder="https://sunriseroasters.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52504C]">
                    Operating Hours
                  </label>
                  <input {...register('operatingHours')} className="mm-input" />
                  {errors.operatingHours && (
                    <p className="text-xs text-[#B91C1C]">{errors.operatingHours.message}</p>
                  )}
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52504C]">
                    Target Audience
                  </label>
                  <textarea
                    rows={2}
                    {...register('targetAudience')}
                    className="mm-input"
                    placeholder="Remote professionals, local morning commuters, and weekend brunch families"
                  />
                  {errors.targetAudience && (
                    <p className="text-xs text-[#B91C1C]">{errors.targetAudience.message}</p>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Monthly Marketing Budget
                    </label>
                    <input
                      type="number"
                      min={0}
                      {...register('monthlyBudget')}
                      className="mm-input tabular-nums"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">Currency</label>
                    <select {...register('currency')} className="mm-input">
                      <option value="USD">USD ($)</option>
                      <option value="INR">INR (₹)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="CAD">CAD ($)</option>
                      <option value="AUD">AUD ($)</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Preferred Language
                    </label>
                    <select {...register('preferredLanguage')} className="mm-input">
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="Hindi">Hindi</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                      <option value="Portuguese">Portuguese</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#52504C]">
                      Max Allowed Discount (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      {...register('maxDiscountPercent')}
                      className="mm-input tabular-nums"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between pt-4 border-t border-[#E4DFD6]">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#F5F2EB] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={nextStep}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-60 rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving...' : 'Complete Setup'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
