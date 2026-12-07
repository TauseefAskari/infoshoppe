import { useCallback, useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { archiveProduct, listAdminCategories, listAdminProducts, saveProduct, uploadProductImage } from '../../services/adminService';
import { formatINR } from '../../utils/money';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';

const emptyProduct = {
  name: '', slug: '', SKU: '', brand: '', category: '', description: '', specifications: '{}',
  imageUrl: '', imageAlt: '', price: '', salePrice: '', isFeatured: false, isActive: true,
};

function productToForm(product) {
  return {
    name: product.name ?? '',
    slug: product.slug ?? '',
    SKU: product.SKU ?? '',
    brand: product.brand ?? '',
    category: product.categoryDetails?.id ?? '',
    description: product.description ?? '',
    specifications: JSON.stringify(product.specifications ?? {}, null, 2),
    imageUrl: product.images?.[0]?.url ?? '',
    imageAlt: product.images?.[0]?.alt ?? '',
    price: ((product.pricePaise ?? 0) / 100).toFixed(2),
    salePrice: product.salePricePaise === undefined ? '' : (product.salePricePaise / 100).toFixed(2),
    isFeatured: Boolean(product.isFeatured),
    isActive: Boolean(product.isActive),
  };
}

export default function AdminProducts() {
  const { token } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInput = useRef(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const loadProducts = useCallback(() => listAdminProducts({ search, page, limit: 50 }, token), [search, page, token]);
  const loadCategories = useCallback(() => listAdminCategories(token), [token]);
  const productsState = useAsync(loadProducts);
  const categoriesState = useAsync(loadCategories);

  function editProduct(product) {
    setEditing(product.id);
    setForm(productToForm(product));
    setActionError('');
    setNotice('');
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyProduct);
    setImageFile(null);
    if (imageInput.current) imageInput.current.value = '';
    setActionError('');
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
      const imageUrl = await uploadProductImage(imageFile, token);
      setForm((current) => ({ ...current, imageUrl, imageAlt: current.imageAlt || current.name }));
      setImageFile(null);
      if (imageInput.current) imageInput.current.value = '';
      setNotice('Image uploaded. Save the product to attach it to the catalogue.');
    } catch (error) {
      setActionError(error.message || 'The image could not be uploaded.');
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
      const specifications = JSON.parse(form.specifications || '{}');
      if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) {
        throw new Error('Specifications must be a JSON object.');
      }
      const pricePaise = Math.round(Number(form.price) * 100);
      const salePricePaise = form.salePrice === '' ? undefined : Math.round(Number(form.salePrice) * 100);
      if (!Number.isFinite(pricePaise) || pricePaise < 0) throw new Error('Enter a valid product price.');
      if (salePricePaise !== undefined && (!Number.isFinite(salePricePaise) || salePricePaise < 0 || salePricePaise > pricePaise)) {
        throw new Error('Sale price must be between zero and the regular price.');
      }
      const payload = {
        name: form.name,
        slug: form.slug,
        SKU: form.SKU,
        brand: form.brand,
        category: form.category,
        description: form.description,
        specifications,
        images: form.imageUrl ? [{ url: form.imageUrl, alt: form.imageAlt }] : [],
        pricePaise,
        ...(salePricePaise === undefined ? {} : { salePricePaise }),
        isFeatured: form.isFeatured,
        isActive: form.isActive,
      };
      await saveProduct(payload, editing, token);
      setNotice(editing ? 'Product changes saved.' : 'Product created. Add its stock from Inventory.');
      resetForm();
      productsState.reload();
    } catch (error) {
      setActionError(error.message || 'The product could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(product) {
    const confirmed = await confirm({
      title: 'Archive this product?',
      description: `${product.name} will no longer appear in the storefront.`,
      confirmLabel: 'Archive product',
      cancelLabel: 'Keep product',
    });
    if (!confirmed) return;
    setActionError('');
    setNotice('');
    try {
      await archiveProduct(product.id, token);
      setNotice(`${product.name} was archived.`);
      productsState.reload();
    } catch (error) {
      setActionError(error.message || 'The product could not be archived.');
    }
  }

  return (
    <AdminPage title="Products" description="Create and maintain the product catalogue. Stock quantities are managed separately in Inventory.">
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {actionError && <AdminError error={actionError} />}
      <AdminPanel title={editing ? 'Edit product' : 'Add product'}>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">Product name<input className={adminFieldClass} required minLength="2" maxLength="200" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">URL slug<input className={adminFieldClass} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">SKU<input className={adminFieldClass} required maxLength="100" value={form.SKU} onChange={(event) => setForm({ ...form, SKU: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Brand<input className={adminFieldClass} required maxLength="100" value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Category
            <select className={adminFieldClass} required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
              <option value="">Select category</option>
              {(categoriesState.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-ink">Price (₹)<input className={adminFieldClass} type="number" min="0" step="0.01" required value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Sale price (₹), optional<input className={adminFieldClass} type="number" min="0" step="0.01" value={form.salePrice} onChange={(event) => setForm({ ...form, salePrice: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Image URL, optional<input className={adminFieldClass} type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
          <div>
            <label className="text-sm font-medium text-ink" htmlFor="product-image-upload">Upload product image (max 10 MB)</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <input ref={imageInput} id="product-image-upload" className="min-w-0 flex-1 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold" type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] ?? null)} />
              <button type="button" disabled={!imageFile || uploadingImage} onClick={handleImageUpload} className="min-h-10 rounded-lg border border-ink/15 px-3 text-sm font-semibold text-ink hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50">{uploadingImage ? 'Uploading…' : 'Upload'}</button>
            </div>
          </div>
          <label className="text-sm font-medium text-ink">Image description<input className={adminFieldClass} maxLength="200" value={form.imageAlt} onChange={(event) => setForm({ ...form, imageAlt: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink sm:col-span-2">Description<textarea className={adminFieldClass} required minLength="1" maxLength="5000" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink sm:col-span-2">Specifications (JSON object)<textarea className={`${adminFieldClass} font-mono`} rows="4" value={form.specifications} onChange={(event) => setForm({ ...form, specifications: event.target.value })} /></label>
          <div className="flex flex-wrap gap-5 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} /> Featured</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active</label>
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <AdminButton type="submit" disabled={saving || categoriesState.status !== 'success'}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</AdminButton>
            {editing && <button type="button" onClick={resetForm} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface">Cancel edit</button>}
          </div>
        </form>
        {categoriesState.status === 'error' && <AdminError error={categoriesState.error} onRetry={categoriesState.reload} />}
      </AdminPanel>

      <AdminPanel title="Catalogue">
        <form onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()); setPage(1); }} className="mb-4 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="admin-product-search">Search products</label>
          <input id="admin-product-search" className={`${adminFieldClass} mt-0 min-w-[220px] max-w-md flex-1`} placeholder="Search name, brand or SKU" value={query} onChange={(event) => setQuery(event.target.value)} />
          <AdminButton type="submit">Search</AdminButton>
        </form>
        {productsState.status === 'loading' && <AdminLoading />}
        {productsState.status === 'error' && <AdminError error={productsState.error} onRetry={productsState.reload} />}
        {productsState.status === 'success' && productsState.data.items.length === 0 && <p className="py-6 text-sm text-ink/60">No products match this search.</p>}
        {productsState.status === 'success' && productsState.data.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Product</th><th className="pr-4">SKU</th><th className="pr-4">Price</th><th className="pr-4">Available</th><th className="pr-4">Status</th><th className="py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {productsState.data.items.map((product) => (
                  <tr key={product.id}>
                    <td className="py-3 pr-4"><span className="block font-medium text-ink">{product.name}</span><span className="text-xs text-ink/55">{product.brand}</span></td>
                    <td className="pr-4">{product.SKU}</td>
                    <td className="price pr-4 tabular-nums">{formatINR(product.salePricePaise ?? product.pricePaise)}</td>
                    <td className="pr-4 tabular-nums">{product.availableStock ?? 0}</td>
                    <td className="pr-4 capitalize">{product.isActive ? 'Active' : 'Archived'}</td>
                    <td className="py-3">
                      <div className="flex gap-3">
                        <button type="button" onClick={() => editProduct(product)} className="font-semibold text-brand hover:underline">Edit</button>
                        {product.isActive && <button type="button" onClick={() => handleArchive(product)} className="font-semibold text-ink/60 hover:text-brand">Archive</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-ink/55">Showing {productsState.data.items.length} of {productsState.data.meta?.total ?? productsState.data.items.length} products.</p>
            {(productsState.data.meta?.totalPages ?? 1) > 1 && (
              <div className="mt-4 flex items-center justify-between gap-4">
                <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="min-h-10 rounded-lg border border-ink/15 px-3 text-sm font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45">Previous</button>
                <p className="text-sm tabular-nums text-ink/65">Page {page} of {productsState.data.meta.totalPages}</p>
                <button type="button" disabled={page >= productsState.data.meta.totalPages} onClick={() => setPage((current) => current + 1)} className="min-h-10 rounded-lg border border-ink/15 px-3 text-sm font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45">Next</button>
              </div>
            )}
          </div>
        )}
      </AdminPanel>
      {confirmationDialog}
    </AdminPage>
  );
}
