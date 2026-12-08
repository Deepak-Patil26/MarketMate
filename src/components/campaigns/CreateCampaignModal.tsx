import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { EASE_OUT_EXPO } from '../MotionPrimitives.tsx';

const OBJECTIVES = [
  'Increase sales',
  'Increase brand awareness',
  'Generate leads',
  'Promote new products',
  'Increase customer retention',
  'Increase store visits',
] as const;

const CAMPAIGN_TYPES = [
  'Festival campaign',
  'Product launch',
  'Seasonal promotion',
  'Discount campaign',
  'Weekend promotion',
  'Customer retention campaign',
] as const;

const PLATFORM_OPTIONS = [
  'Instagram',
  'Facebook',
  'WhatsApp',
  'LinkedIn',
  'X',
  'Google Business Profile',
];

const campaignSchema = z
  .object({
    name: z.string().trim().min(2, 'Campaign name is required'),
    objective: z.enum(OBJECTIVES),
    campaignType: z.enum(CAMPAIGN_TYPES),
    productId: z.string().optional().default(''),
    targetAudience: z.string().trim().min(2, 'Target audience is required'),
    platforms: z.array(z.string()).min(1, 'Select at least one platform'),
    budget: z.coerce.number().min(0, 'Budget cannot be negative'),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    tone: z.string().default('Friendly'),
    additionalInstructions: z.string().optional().default(''),
    generateWithAi: z.boolean().default(true),
  })
  .refine((d) => new Date(d.endDate) >= new Date(d.startDate), {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export type CampaignFormValues = z.infer<typeof campaignSchema>;

interface CreateCampaignModalProps {
  open: boolean;
  onClose: () => void;
  products: Array<{ _id: string; name: string; price: number }>;
  currency?: string;
  defaultAudience?: string;
  defaultBudget?: number;
  onCreateCampaign: (values: CampaignFormValues) => Promise<boolean>;
}

export function CreateCampaignModal({
  open,
  onClose,
  products,
  currency,
  defaultAudience = '',
  defaultBudget = 150,
  onCreateCampaign,
}: CreateCampaignModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const twoWeeks = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema) as any,
    defaultValues: {
      name: '',
      objective: 'Increase sales',
      campaignType: 'Seasonal promotion',
      productId: '',
      targetAudience: defaultAudience,
      platforms: ['Instagram', 'WhatsApp'],
      budget: defaultBudget,
      startDate: today,
      endDate: twoWeeks,
      tone: 'Friendly',
      additionalInstructions: '',
      generateWithAi: true,
    },
  });

  const selectedPlatforms = watch('platforms') || [];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const togglePlatform = (platform: string) => {
    const next = selectedPlatforms.includes(platform)
      ? selectedPlatforms.filter((x) => x !== platform)
      : [...selectedPlatforms, platform];
    setValue('platforms', next, { shouldValidate: true });
  };

  const handleFormSubmit = async (values: CampaignFormValues) => {
    const ok = await onCreateCampaign(values);
    if (ok) {
      reset();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[#171717]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-modal-title"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="bg-white border border-[#E4DFD6] rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="campaign-modal-title" className="text-lg font-bold text-[#171717]">
                Plan New Marketing Campaign
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Campaign Name</label>
                  <input
                    {...register('name')}
                    placeholder="Weekend Morning Coffee Bundle"
                    className="mm-input"
                  />
                  {errors.name && <p className="text-xs text-[#B91C1C]">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">
                    Featured Product (optional)
                  </label>
                  <select {...register('productId')} className="mm-input">
                    <option value="">All Products / Brand Campaign</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Objective</label>
                  <select {...register('objective')} className="mm-input">
                    {OBJECTIVES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Campaign Type</label>
                  <select {...register('campaignType')} className="mm-input">
                    {CAMPAIGN_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Platforms</label>
                <div className="flex flex-wrap gap-2">
                  {PLATFORM_OPTIONS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        selectedPlatforms.includes(p)
                          ? 'bg-[#315BDB] text-white border-[#315BDB]'
                          : 'bg-white text-[#52504C] border-[#D6D0C4] hover:border-[#171717]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                {errors.platforms && (
                  <p className="text-xs text-[#B91C1C]">{errors.platforms.message}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">
                    Budget ({currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    {...register('budget')}
                    className="mm-input tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">Start Date</label>
                  <input type="date" {...register('startDate')} className="mm-input" />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#171717]">End Date</label>
                  <input type="date" {...register('endDate')} className="mm-input" />
                  {errors.endDate && (
                    <p className="text-xs text-[#B91C1C]">{errors.endDate.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Target Audience</label>
                <input {...register('targetAudience')} className="mm-input" />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">
                  Additional Instructions (optional)
                </label>
                <textarea
                  rows={2}
                  {...register('additionalInstructions')}
                  className="mm-input resize-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#52504C]">
                <input
                  type="checkbox"
                  {...register('generateWithAi')}
                  className="rounded border-[#D6D0C4] accent-[#315BDB]"
                />
                <span>Generate AI strategy, posting schedule, and budget plan with Gemini</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg"
                >
                  {isSubmitting ? 'Creating Plan...' : 'Create Campaign'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
