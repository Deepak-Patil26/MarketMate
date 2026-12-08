import { useCallback, useEffect, useState } from 'react';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  Upload,
  X,
  LayoutGrid,
  List,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../api/client.ts';
import { EASE_OUT_EXPO } from '../components/MotionPrimitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';

function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith('/uploads/') || /^https?:\/\//i.test(trimmed);
}

interface ProductItem {
  _id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  imageUrl?: string;
  targetCustomer: string;
  features: string[];
  availability: 'in_stock' | 'limited' | 'out_of_stock' | 'service_available';
  profitMargin?: number | null;
}

const productFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name is required'),
    description: z.string().trim().min(5, 'Description is required'),
    category: z.string().trim().min(2, 'Category is required'),
    price: z.coerce.number().positive('Price must be greater than 0'),
    originalPrice: z.string().optional(),
    imageUrl: z.string().optional(),
    targetCustomer: z.string().trim().optional().default(''),
    featuresText: z.string().optional().default(''),
    availability: z.enum(['in_stock', 'limited', 'out_of_stock', 'service_available']),
    profitMargin: z.string().optional(),
  })
  .refine(
    (d) => {
      if (!d.originalPrice) return true;
      const orig = Number(d.originalPrice);
      return !Number.isNaN(orig) && orig >= d.price;
    },
    { message: 'Original price must be >= selling price', path: ['originalPrice'] }
  );

type ProductForm = z.infer<typeof productFormSchema>;

export default function ProductsPage() {
  const { business } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'gallery'>('table');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductItem | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductForm>({
    resolver: zodResolver(productFormSchema) as any,
    defaultValues: { availability: 'in_stock' },
  });

  const currentImageUrl = watch('imageUrl');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/products', {
        params: { search: debouncedSearch, category: categoryFilter },
      });
      setItems(res.data.data.items || []);
      setCategories(res.data.data.categories || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, showToast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const openCreate = () => {
    setEditing(null);
    reset({
      name: '',
      description: '',
      category: '',
      price: 0,
      originalPrice: '',
      imageUrl: '',
      targetCustomer: '',
      featuresText: '',
      availability: 'in_stock',
      profitMargin: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProductItem) => {
    setEditing(p);
    reset({
      name: p.name,
      description: p.description,
      category: p.category,
      price: p.price,
      originalPrice: p.originalPrice != null ? String(p.originalPrice) : '',
      imageUrl: p.imageUrl || '',
      targetCustomer: p.targetCustomer || '',
      featuresText: (p.features || []).join(', '),
      availability: p.availability,
      profitMargin: p.profitMargin != null ? String(p.profitMargin) : '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiClient.post('/products/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setValue('imageUrl', res.data.data.imageUrl);
      showToast('Product image uploaded.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const onSubmit = async (values: ProductForm) => {
    const payload = {
      name: values.name,
      description: values.description,
      category: values.category,
      price: values.price,
      originalPrice: values.originalPrice ? Number(values.originalPrice) : null,
      imageUrl: values.imageUrl || '',
      targetCustomer: values.targetCustomer || '',
      features: values.featuresText
        ? values.featuresText.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      availability: values.availability,
      profitMargin: values.profitMargin ? Number(values.profitMargin) : null,
    };

    try {
      if (editing) {
        await apiClient.put(`/products/${editing._id}`, payload);
        showToast('Product updated.', 'success');
      } else {
        await apiClient.post('/products', payload);
        showToast('Product added to catalog.', 'success');
      }
      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.delete(`/products/${deleteTarget._id}`);
      showToast('Product deleted.', 'success');
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E4DFD6] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#171717]">
            Products & Services
          </h1>
          <p className="text-sm text-[#52504C] mt-1">
            Catalog pricing and private unit margins referenced by offers, copy drafts, and campaigns.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Product / Service</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#76726A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name, category, or description..."
            className="mm-input pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="mm-input sm:w-48"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1 border border-[#E4DFD6] bg-white p-1 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'table'
                ? 'bg-[#ECE8DF] text-[#171717]'
                : 'text-[#76726A] hover:text-[#171717]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('gallery')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'gallery'
                ? 'bg-[#ECE8DF] text-[#171717]'
                : 'text-[#76726A] hover:text-[#171717]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Gallery</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-56 bg-white border border-[#E4DFD6] rounded-xl animate-pulse" />
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl p-12 text-center space-y-3">
          <Package className="w-7 h-7 text-[#76726A] mx-auto" />
          <h2 className="font-display text-base font-bold text-[#171717]">
            No products or services yet
          </h2>
          <p className="text-sm text-[#52504C] max-w-md mx-auto">
            Add your first offering so Content Studio, Campaign Planner, and Offers can tailor messaging to real items.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2 bg-[#315BDB] hover:bg-[#2649B8] text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Add First Product
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#E4DFD6] bg-[#F5F2EB] text-[11px] font-medium uppercase tracking-wider text-[#76726A]">
                  <th className="py-2.5 px-4">Item</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Availability</th>
                  <th className="py-2.5 px-4 text-right">Price</th>
                  <th className="py-2.5 px-4 text-right">Private Margin</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD6] text-sm">
                {items.map((p) => (
                  <tr key={p._id} className="hover:bg-[#F5F2EB]/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#ECE8DF] border border-[#E4DFD6] flex items-center justify-center overflow-hidden shrink-0">
                          {isSafeImageUrl(p.imageUrl) ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-[#76726A]" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-xs">
                          <p className="font-medium text-[#171717] truncate">{p.name}</p>
                          <p className="text-xs text-[#76726A] truncate">{p.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#52504C]">{p.category}</td>
                    <td className="py-3 px-4 text-xs capitalize">
                      <span
                        className={
                          p.availability === 'out_of_stock'
                            ? 'text-rose-700 font-medium'
                            : p.availability === 'limited'
                              ? 'text-[#E78B58] font-medium'
                              : 'text-[#315BDB] font-medium'
                        }
                      >
                        {p.availability.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      <span className="font-semibold text-[#171717]">
                        {business?.currency} {p.price.toFixed(2)}
                      </span>
                      {p.originalPrice != null && p.originalPrice > p.price && (
                        <span className="block text-[11px] text-[#76726A] line-through">
                          {business?.currency} {p.originalPrice.toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#52504C] tabular-nums">
                      {p.profitMargin != null ? `${p.profitMargin}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 text-[#76726A] hover:text-[#315BDB]"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 text-[#76726A] hover:text-rose-700"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((p, idx) => (
            <motion.div
              key={p._id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx, 8) * 0.04, ease: EASE_OUT_EXPO }}
              whileHover={{ y: -3 }}
              className="bg-white border border-[#E4DFD6] rounded-xl overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-[0_12px_28px_rgba(23,23,23,0.06)]"
            >
              <div>
                <div className="aspect-[16/9] bg-[#ECE8DF] border-b border-[#E4DFD6] flex items-center justify-center overflow-hidden">
                  {isSafeImageUrl(p.imageUrl) ? (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Package className="w-7 h-7 text-[#76726A]" />
                  )}
                </div>
                <div className="p-5 space-y-1.5">
                  <p className="text-xs text-[#76726A]">
                    {p.category} ·{' '}
                    <span className="capitalize">{p.availability.replace(/_/g, ' ')}</span>
                  </p>
                  <h3 className="font-display text-base font-bold text-[#171717]">{p.name}</h3>
                  <p className="text-sm text-[#52504C] line-clamp-2">{p.description}</p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#E4DFD6] flex items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-mono font-semibold text-[#171717] tabular-nums">
                    {business?.currency} {p.price.toFixed(2)}
                  </span>
                  {p.originalPrice != null && p.originalPrice > p.price && (
                    <span className="ml-2 text-xs font-mono text-[#76726A] line-through tabular-nums">
                      {business?.currency} {p.originalPrice.toFixed(2)}
                    </span>
                  )}
                  {p.profitMargin != null && (
                    <p className="text-[11px] font-mono text-[#76726A] tabular-nums">
                      Private margin: {p.profitMargin}%
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-1.5 text-[#76726A] hover:text-[#315BDB]"
                    aria-label={`Edit ${p.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="p-1.5 text-[#76726A] hover:text-rose-700"
                    aria-label={`Delete ${p.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {modalOpen && (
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
              aria-labelledby="product-modal-title"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="bg-white border border-[#E4DFD6] rounded-xl max-w-xl w-full p-6 space-y-4 my-8 shadow-xl"
            >
            <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD6]">
              <h2 id="product-modal-title" className="font-display text-lg font-bold text-[#171717]">
                {editing ? 'Edit Product / Service' : 'Add Product / Service'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#76726A] hover:text-[#171717]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Name</label>
                  <input {...register('name')} className="mm-input" />
                  {errors.name && <p className="text-xs text-rose-700">{errors.name.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Category</label>
                  <input
                    {...register('category')}
                    placeholder="e.g. Specialty Coffee"
                    className="mm-input"
                  />
                  {errors.category && (
                    <p className="text-xs text-rose-700">{errors.category.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#171717]">Description</label>
                <textarea rows={2} {...register('description')} className="mm-input resize-none" />
                {errors.description && (
                  <p className="text-xs text-rose-700">{errors.description.message}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Price ({business?.currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    {...register('price')}
                    className="mm-input tabular-nums"
                  />
                  {errors.price && <p className="text-xs text-rose-700">{errors.price.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Original Price (opt)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('originalPrice')}
                    className="mm-input tabular-nums"
                  />
                  {errors.originalPrice && (
                    <p className="text-xs text-rose-700">{errors.originalPrice.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Margin % (private)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    {...register('profitMargin')}
                    className="mm-input tabular-nums"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">Availability</label>
                  <select {...register('availability')} className="mm-input">
                    <option value="in_stock">In Stock</option>
                    <option value="limited">Limited Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="service_available">Service Available</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#171717]">
                    Target Customer
                  </label>
                  <input
                    {...register('targetCustomer')}
                    placeholder="e.g. Morning commuters"
                    className="mm-input"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#171717]">
                  Key Features (comma separated)
                </label>
                <input
                  {...register('featuresText')}
                  placeholder="Single origin, Fair trade, Freshly roasted"
                  className="mm-input"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#171717] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#52504C]" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Product Image'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                  />
                </label>
                {currentImageUrl && (
                  <span className="text-xs font-medium text-[#315BDB] truncate max-w-[200px]">
                    Image attached
                  </span>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E4DFD6]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#52504C] border border-[#D6D0C4] rounded-lg hover:bg-[#ECE8DF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#315BDB] hover:bg-[#2649B8] rounded-lg transition-colors"
                >
                  {isSubmitting ? 'Saving...' : editing ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from your catalog?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
