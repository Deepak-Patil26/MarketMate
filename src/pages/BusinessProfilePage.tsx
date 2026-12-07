import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, Building2 } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';

function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith('/uploads/') || /^https?:\/\//i.test(trimmed);
}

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

const profileSchema = z.object({
  name: z.string().trim().min(2),
  category: z.enum(CATEGORIES),
  description: z.string().trim().min(10),
  location: z.string().trim().min(2),
  contactNumber: z.string().trim().min(5),
  email: z.string().trim().email(),
  website: z.string().trim().optional().default(''),
  socialLinks: z.object({
    instagram: z.string().trim().optional().default(''),
    facebook: z.string().trim().optional().default(''),
    whatsapp: z.string().trim().optional().default(''),
    linkedin: z.string().trim().optional().default(''),
    x: z.string().trim().optional().default(''),
    googleBusiness: z.string().trim().optional().default(''),
  }),
  targetAudience: z.string().trim().min(3),
  businessSize: z.enum(SIZES),
  monthlyBudget: z.coerce.number().min(0),
  preferredLanguage: z.string().trim().min(2),
  currency: z.string().trim().min(3).max(5),
  operatingHours: z.string().trim().min(2),
  maxDiscountPercent: z.coerce.number().min(1).max(90),
});

type ProfileForm = z.infer<typeof profileSchema>;

export default function BusinessProfilePage() {
  const { business, refreshBusiness } = useAuth();
  const { showToast } = useToast();
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema) as any,
  });

  useEffect(() => {
    if (business) {
      reset({
        name: business.name,
        category: business.category as (typeof CATEGORIES)[number],
        description: business.description,
        location: business.location,
        contactNumber: business.contactNumber,
        email: business.email,
        website: business.website || '',
        socialLinks: {
          instagram: business.socialLinks?.instagram || '',
          facebook: business.socialLinks?.facebook || '',
          whatsapp: business.socialLinks?.whatsapp || '',
          linkedin: business.socialLinks?.linkedin || '',
          x: business.socialLinks?.x || '',
          googleBusiness: business.socialLinks?.googleBusiness || '',
        },
        targetAudience: business.targetAudience,
        businessSize: (business.businessSize as (typeof SIZES)[number]) || 'Solo',
        monthlyBudget: business.monthlyBudget,
        preferredLanguage: business.preferredLanguage,
        currency: business.currency,
        operatingHours: business.operatingHours,
        maxDiscountPercent: business.maxDiscountPercent || 40,
      });
    }
  }, [business, reset]);

  const onSubmit = async (values: ProfileForm) => {
    try {
      await apiClient.put('/businesses/me', values);
      await refreshBusiness();
      showToast('Business profile saved.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      await apiClient.post('/businesses/me/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshBusiness();
      showToast('Business logo updated.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-5 border-b border-[#E4DFD6]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">
          Business Profile
        </h1>
        <p className="text-sm text-[#52504C] mt-1">
          Keep your brand identity, operating hours, and target audience current so AI drafts match your real storefront.
        </p>
      </div>

      <div className="bg-white border border-[#E4DFD6] rounded-xl divide-y divide-[#E4DFD6]">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl border border-[#E4DFD6] bg-[#F5F2EB] flex items-center justify-center overflow-hidden shrink-0">
              {isSafeImageUrl(business?.logoUrl) ? (
                <img
                  src={business?.logoUrl}
                  alt={business?.name || 'Business logo'}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Building2 className="w-6 h-6 text-[#76726A]" />
              )}
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717]">Brand Logo</h2>
              <p className="text-xs text-[#76726A] mt-0.5">PNG, JPG, or WebP up to 5 MB.</p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#171717] bg-white border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] cursor-pointer whitespace-nowrap self-start sm:self-auto">
            <Upload className="w-3.5 h-3.5 text-[#52504C]" />
            <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleLogoUpload}
              disabled={uploadingLogo}
            />
          </label>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="divide-y divide-[#E4DFD6]">
          <div className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717]">Storefront Overview</h2>
              <p className="text-xs text-[#76726A]">Core details shown in generated campaign briefs</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Business Name</label>
                <input {...register('name')} className="mm-input" />
                {errors.name && <p className="text-xs text-rose-700">{errors.name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Category</label>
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
              <label className="block text-xs font-medium text-[#171717]">Description</label>
              <textarea rows={3} {...register('description')} className="mm-input resize-none" />
              {errors.description && (
                <p className="text-xs text-rose-700">{errors.description.message}</p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Location</label>
                <input {...register('location')} className="mm-input" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Contact Number</label>
                <input {...register('contactNumber')} className="mm-input" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Business Email</label>
                <input type="email" {...register('email')} className="mm-input" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Website</label>
                <input {...register('website')} className="mm-input" placeholder="https://..." />
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717]">
                Audience & Guardrails
              </h2>
              <p className="text-xs text-[#76726A]">
                Controls default campaign budgets, preferred language, and offer discount ceilings
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#171717]">Target Audience</label>
              <textarea rows={2} {...register('targetAudience')} className="mm-input resize-none" />
            </div>

            <div className="grid sm:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Business Size</label>
                <select {...register('businessSize')} className="mm-input">
                  {SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Monthly Budget</label>
                <input
                  type="number"
                  min={0}
                  {...register('monthlyBudget')}
                  className="mm-input tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Language</label>
                <input {...register('preferredLanguage')} className="mm-input" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Currency</label>
                <input {...register('currency')} className="mm-input uppercase" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">Operating Hours</label>
                <input {...register('operatingHours')} className="mm-input" />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#171717]">
                  Max Discount Guardrail (%)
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
          </div>

          <div className="p-6 space-y-4">
            <div>
              <h2 className="font-display text-sm font-bold text-[#171717]">Social Channels</h2>
              <p className="text-xs text-[#76726A]">Optional storefront handles and links</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-3.5">
              <input
                {...register('socialLinks.instagram')}
                placeholder="Instagram handle or URL"
                className="mm-input"
              />
              <input
                {...register('socialLinks.facebook')}
                placeholder="Facebook page URL"
                className="mm-input"
              />
              <input
                {...register('socialLinks.whatsapp')}
                placeholder="WhatsApp Business number"
                className="mm-input"
              />
              <input
                {...register('socialLinks.linkedin')}
                placeholder="LinkedIn page URL"
                className="mm-input"
              />
              <input {...register('socialLinks.x')} placeholder="X handle" className="mm-input" />
              <input
                {...register('socialLinks.googleBusiness')}
                placeholder="Google Business Profile URL"
                className="mm-input"
              />
            </div>
          </div>

          <div className="px-6 py-4 bg-[#F5F2EB] flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-[#315BDB] hover:bg-[#2649B8] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              {isSubmitting ? 'Saving...' : 'Save Business Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
