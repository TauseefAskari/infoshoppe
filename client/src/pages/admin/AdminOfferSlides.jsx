import { useCallback, useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import {
  deleteOfferSlide,
  listAdminOfferSlides,
  listAdminProducts,
  saveOfferSlide,
  uploadOfferSlideImage,
} from '../../services/adminService';
import {
  AdminButton,
  AdminError,
  AdminLoading,
  AdminPanel,
  adminFieldClass,
} from '../../components/admin/AdminUI';

const emptySlide = {
  imageUrl: '',
  imageAlt: '',
  product: '',
  sortOrder: '0',
  isActive: true,
};

function productId(product) {
  return String(product?._id ?? product?.id ?? '');
}

export default function AdminOfferSlides() {
  const { token } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const [editing, setEditing] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptySlide);
  const [productSearch, setProductSearch] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const imageInput = useRef(null);
  const loadSlides = useCallback(() => listAdminOfferSlides(token), [token]);
  const loadProducts = useCallback(
    () => listAdminProducts({ search: productSearch, page: 1, limit: 50, isActive: true }, token),
    [productSearch, token],
  );
  const slidesState = useAsync(loadSlides);
  const productsState = useAsync(loadProducts);
  const products = productsState.data?.items ?? [];
  const productOptions = editingProduct && !products.some((product) => productId(product) === productId(editingProduct))
    ? [...products, editingProduct]
    : products;

  function resetForm() {
    setEditing('');
    setEditingProduct(null);
    setForm(emptySlide);
    setImageFile(null);
    setActionError('');
    if (imageInput.current) imageInput.current.value = '';
  }

  function editSlide(slide) {
    setEditing(slide.id);
    setEditingProduct(slide.product ?? null);
    setForm({
      imageUrl: slide.imageUrl ?? '',
      imageAlt: slide.imageAlt ?? '',
      product: productId(slide.product),
      sortOrder: String(slide.sortOrder ?? 0),
      isActive: Boolean(slide.isActive),
    });
    setActionError('');
    setNotice('');
  }

  async function handleImageUpload() {
    if (!imageFile) {
      setActionError('Choose an image file before uploading.');
      return;
    }
    if (!imageFile.type.startsWith('image/') || imageFile.size > 10 * 1024 * 1024) {
      setActionError('Choose an image smaller than 10 MB.');
      return;
    }

    setUploadingImage(true);
    setActionError('');
    try {
      const imageUrl = await uploadOfferSlideImage(imageFile, token);
      setForm((current) => ({ ...current, imageUrl }));
      setImageFile(null);
      if (imageInput.current) imageInput.current.value = '';
      setNotice('Banner image uploaded. Save the slide to publish the change.');
    } catch (error) {
      setActionError(error.message || 'The banner image could not be uploaded.');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setActionError('');
    setNotice('');
    try {
      const sortOrder = Number(form.sortOrder);
      if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 10000) {
        throw new Error('Enter a whole-number display order between 0 and 10,000.');
      }
      await saveOfferSlide({
        imageUrl: form.imageUrl,
        imageAlt: form.imageAlt,
        product: form.product,
        sortOrder,
        isActive: form.isActive,
      }, editing || null, token);
      setNotice(editing ? 'Offer slide changes saved.' : 'Offer slide created.');
      resetForm();
      slidesState.reload();
    } catch (error) {
      setActionError(error.message || 'The offer slide could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleSlide(slide) {
    setActionError('');
    setNotice('');
    try {
      await saveOfferSlide({ isActive: !slide.isActive }, slide.id, token);
      setNotice(`${slide.imageAlt} ${slide.isActive ? 'hidden' : 'shown'} on the storefront.`);
      slidesState.reload();
    } catch (error) {
      setActionError(error.message || 'The offer slide status could not be changed.');
    }
  }

  async function removeSlide(slide) {
    const confirmed = await confirm({
      title: 'Remove this offer slide?',
      description: `"${slide.imageAlt}" will be permanently removed from the offer carousel.`,
      confirmLabel: 'Remove slide',
      cancelLabel: 'Keep slide',
    });
    if (!confirmed) return;
    setActionError('');
    setNotice('');
    try {
      await deleteOfferSlide(slide.id, token);
      setNotice('Offer slide deleted.');
      if (editing === slide.id) resetForm();
      slidesState.reload();
    } catch (error) {
      setActionError(error.message || 'The offer slide could not be deleted.');
    }
  }

  return (
    <AdminPanel title="Homepage offer carousel">
      <p className="mb-5 max-w-3xl text-sm leading-6 text-ink/65">
        Upload banner images, choose the product each banner opens, and control the order and visibility.
      </p>
      {notice && <p role="status" className="mb-4 rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {actionError && <div className="mb-4"><AdminError error={actionError} /></div>}

      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink sm:col-span-2">
          Banner image URL
          <input className={adminFieldClass} type="url" required maxLength="2048" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} />
        </label>
        <div className="sm:col-span-2">
          <label className="text-sm font-medium text-ink" htmlFor="offer-slide-image-upload">Upload banner image (max 10 MB)</label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input
              ref={imageInput}
              id="offer-slide-image-upload"
              className="min-w-0 flex-1 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold"
              type="file"
              accept="image/*"
              onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
            />
            <button type="button" disabled={!imageFile || uploadingImage} onClick={handleImageUpload} className="min-h-10 rounded-lg border border-ink/15 px-3 text-sm font-semibold text-ink hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50">
              {uploadingImage ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        </div>
        {form.imageUrl && (
          <div className="overflow-hidden rounded-lg bg-surface sm:col-span-2">
            <img src={form.imageUrl} alt="" className="aspect-[2/1] w-full object-cover md:aspect-[16/5]" />
          </div>
        )}
        <label className="text-sm font-medium text-ink sm:col-span-2">
          Image description
          <input className={adminFieldClass} required minLength="1" maxLength="200" value={form.imageAlt} onChange={(event) => setForm({ ...form, imageAlt: event.target.value })} />
        </label>
        <div className="sm:col-span-2">
          <label className="text-sm font-medium text-ink" htmlFor="offer-slide-product-search">Find a product</label>
          <input
            id="offer-slide-product-search"
            className={adminFieldClass}
            type="search"
            placeholder="Search active products by name, brand or SKU"
            value={productSearch}
            onChange={(event) => setProductSearch(event.target.value)}
          />
          <label className="mt-3 block text-sm font-medium text-ink">
            Product destination
            <select className={adminFieldClass} required value={form.product} onChange={(event) => setForm({ ...form, product: event.target.value })}>
              <option value="">Select a product</option>
              {productOptions.map((product) => (
                <option key={productId(product)} value={productId(product)}>
                  {product.name}{product.isActive === false ? ' (Archived)' : ''}
                </option>
              ))}
            </select>
          </label>
          {productsState.status === 'loading' && <p role="status" className="mt-2 text-xs text-ink/60">Searching products…</p>}
          {productsState.status === 'error' && <AdminError error={productsState.error} onRetry={productsState.reload} />}
          {productsState.status === 'success' && products.length === 0 && <p className="mt-2 text-xs text-ink/60">No active products match this search.</p>}
        </div>
        <label className="text-sm font-medium text-ink">
          Display order
          <input className={adminFieldClass} type="number" min="0" max="10000" step="1" required value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} />
        </label>
        <label className="flex items-center gap-2 self-end pb-3 text-sm text-ink">
          <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
          Visible on storefront
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <AdminButton type="submit" disabled={saving || uploadingImage || productsState.status !== 'success'}>
            {saving ? 'Saving…' : editing ? 'Save slide' : 'Add slide'}
          </AdminButton>
          {editing && <button type="button" onClick={resetForm} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface">Cancel edit</button>}
        </div>
      </form>

      <div className="mt-8 border-t border-ink/10 pt-5">
        <h3 className="mb-3 text-sm font-semibold text-ink">Current slides</h3>
        {slidesState.status === 'loading' && <AdminLoading />}
        {slidesState.status === 'error' && <AdminError error={slidesState.error} onRetry={slidesState.reload} />}
        {slidesState.status === 'success' && slidesState.data.length === 0 && <p className="py-4 text-sm text-ink/60">No offer slides have been created.</p>}
        {slidesState.status === 'success' && slidesState.data.length > 0 && (
          <ul className="divide-y divide-ink/10">
            {slidesState.data.map((slide) => (
              <li key={slide.id} className="grid gap-3 py-4 sm:grid-cols-[180px_1fr_auto] sm:items-center">
                <img src={slide.imageUrl} alt="" className="aspect-[16/5] w-full rounded-md bg-surface object-cover sm:aspect-[16/7]" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{slide.imageAlt}</p>
                  <p className="mt-1 text-sm text-ink/65">{slide.product?.name || 'Product unavailable'} · Order {slide.sortOrder}</p>
                  <p className="mt-1 text-xs font-medium text-ink/60">{slide.isActive ? 'Visible' : 'Hidden'}</p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  <button type="button" onClick={() => editSlide(slide)} className="font-semibold text-brand hover:underline">Edit</button>
                  <button type="button" onClick={() => toggleSlide(slide)} className="font-semibold text-ink/70 hover:text-brand">{slide.isActive ? 'Hide' : 'Show'}</button>
                  <button type="button" onClick={() => removeSlide(slide)} className="font-semibold text-red-700 hover:underline">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {confirmationDialog}
    </AdminPanel>
  );
}
