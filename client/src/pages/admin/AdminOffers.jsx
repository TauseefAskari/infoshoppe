import { useCallback, useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { deactivateOffer, listAdminCategories, listAdminOffers, saveOffer, uploadOfferImage } from '../../services/adminService';
import { formatINR } from '../../utils/money';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';
import AdminOfferSlides from './AdminOfferSlides';

function localDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function freshOffer() {
  const now = new Date();
  const expiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    name: '',
    type: 'percentage',
    value: '',
    startAt: localDateTime(now),
    expiresAt: localDateTime(expiry),
    imageUrl: '',
    imageAlt: '',
    displayCategory: '',
    categories: [],
    minimumPurchase: '0',
    isActive: true,
  };
}

function toOfferForm(offer) {
  const displayCategory = offer.displayCategory ?? offer.categories?.[0];
  return {
    name: offer.name ?? '',
    type: offer.type ?? 'percentage',
    value: String(offer.type === 'fixed' ? (offer.valuePaiseOrPercent ?? 0) / 100 : offer.valuePaiseOrPercent ?? ''),
    startAt: localDateTime(offer.startAt),
    expiresAt: localDateTime(offer.expiresAt),
    imageUrl: offer.imageUrl ?? '',
    imageAlt: offer.imageAlt ?? '',
    displayCategory: String(displayCategory?._id ?? displayCategory ?? ''),
    categories: (offer.categories ?? []).map((category) => String(category?._id ?? category)),
    minimumPurchase: String((offer.minimumPurchasePaise ?? 0) / 100),
    isActive: Boolean(offer.isActive),
  };
}

export default function AdminOffers() {
  const { token } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const imageInputRef = useRef(null);
  const [editing, setEditing] = useState('');
  const [form, setForm] = useState(freshOffer);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const loadOffers = useCallback(() => listAdminOffers(token), [token]);
  const loadCategories = useCallback(() => listAdminCategories(token), [token]);
  const offersState = useAsync(loadOffers);
  const categoriesState = useAsync(loadCategories);
  const activeCategories = categoriesState.status === 'success'
    ? categoriesState.data.filter((category) => category.isActive)
    : [];

  function resetForm() {
    setEditing('');
    setForm(freshOffer());
    if (imageInputRef.current) imageInputRef.current.value = '';
    setError('');
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file to upload.');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('The offer image must be smaller than 10 MB.');
      event.target.value = '';
      return;
    }

    setUploadingImage(true);
    try {
      const imageUrl = await uploadOfferImage(file, token);
      setForm((current) => ({
        ...current,
        imageUrl,
        imageAlt: current.imageAlt || current.name || file.name.replace(/\.[^.]+$/, ''),
      }));
      setNotice('Offer image uploaded. Save the offer to publish the change.');
    } catch (requestError) {
      setError(requestError.message || 'The offer image could not be uploaded.');
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const startAt = new Date(form.startAt);
      const expiresAt = new Date(form.expiresAt);
      if (Number.isNaN(startAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startAt) {
        throw new Error('Choose a valid expiry time after the offer start.');
      }
      const numericValue = Number(form.value);
      const minimumPurchasePaise = Math.round(Number(form.minimumPurchase) * 100);
      if (!Number.isFinite(numericValue) || numericValue <= 0 || !Number.isFinite(minimumPurchasePaise) || minimumPurchasePaise < 0) {
        throw new Error('Enter a valid discount and minimum purchase amount.');
      }
      if (!form.displayCategory) throw new Error('Choose the category page this offer should open.');
      if (!form.imageUrl || !form.imageAlt.trim()) throw new Error('Add an offer image and descriptive alt text.');
      const payload = {
        name: form.name,
        type: form.type,
        valuePaiseOrPercent: form.type === 'fixed' ? Math.round(numericValue * 100) : numericValue,
        startAt: startAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        imageUrl: form.imageUrl,
        imageAlt: form.imageAlt.trim(),
        displayCategory: form.displayCategory,
        products: [],
        categories: form.categories,
        minimumPurchasePaise,
        isActive: form.isActive,
      };
      await saveOffer(payload, editing || null, token);
      setNotice(editing ? 'Offer changes saved.' : 'Offer created.');
      resetForm();
      offersState.reload();
    } catch (requestError) {
      setError(requestError.message || 'The offer could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleOffer(offer) {
    if (offer.isActive) {
      const confirmed = await confirm({
        title: 'Deactivate this offer?',
        description: `${offer.name} will no longer be available to shoppers.`,
        confirmLabel: 'Deactivate offer',
        cancelLabel: 'Keep active',
      });
      if (!confirmed) return;
    }
    setError('');
    setNotice('');
    try {
      if (offer.isActive) await deactivateOffer(offer.id, token);
      else await saveOffer({ isActive: true }, offer.id, token);
      setNotice(`${offer.name} ${offer.isActive ? 'deactivated' : 'activated'}.`);
      offersState.reload();
    } catch (requestError) {
      setError(requestError.message || 'The offer status could not be changed.');
    }
  }

  function toggleCategory(id) {
    setForm((current) => ({
      ...current,
      categories: current.categories.includes(id)
        ? current.categories.filter((categoryId) => categoryId !== id)
        : [...current.categories, id],
    }));
  }

  return (
    <AdminPage title="Offers" description="Create scheduled discounts and manage the image cards that link shoppers to product categories.">
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {error && <AdminError error={error} />}
      <AdminPanel title={editing ? 'Edit offer' : 'Create offer'}>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink sm:col-span-2">Offer name<input className={adminFieldClass} required minLength="2" maxLength="100" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink sm:col-span-2">Offer image URL<input className={adminFieldClass} type="url" required maxLength="2048" placeholder="https://…" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Upload image<input ref={imageInputRef} className={`${adminFieldClass} file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold`} type="file" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} /><span className="mt-1 block text-xs font-normal text-ink/60">{uploadingImage ? 'Uploading image…' : 'Image file up to 10 MB'}</span></label>
          <label className="text-sm font-medium text-ink">Image alt text<input className={adminFieldClass} required maxLength="200" value={form.imageAlt} onChange={(event) => setForm({ ...form, imageAlt: event.target.value })} /></label>
          <div className="sm:col-span-2">
            {form.imageUrl
              ? <img src={form.imageUrl} alt={form.imageAlt} className="aspect-[4/5] w-40 rounded-lg border border-ink/10 object-cover" />
              : <p className="text-sm text-ink/60">Add an image URL or upload artwork to preview the offer card.</p>}
          </div>
          <label className="text-sm font-medium text-ink sm:col-span-2">Offer card category page<select className={adminFieldClass} required value={form.displayCategory} onChange={(event) => setForm({ ...form, displayCategory: event.target.value })} disabled={categoriesState.status !== 'success'}><option value="">Choose a category</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><span className="mt-1 block text-xs font-normal text-ink/60">Shoppers who click the image will see products in this category.</span></label>
          <label className="text-sm font-medium text-ink">Discount type<select className={adminFieldClass} value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></label>
          <label className="text-sm font-medium text-ink">{form.type === 'fixed' ? 'Discount (₹)' : 'Discount (%)'}<input className={adminFieldClass} type="number" min="0.01" max={form.type === 'percentage' ? '100' : undefined} step={form.type === 'percentage' ? '0.01' : '0.01'} required value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Starts<input className={adminFieldClass} type="datetime-local" required value={form.startAt} onChange={(event) => setForm({ ...form, startAt: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Expires<input className={adminFieldClass} type="datetime-local" required value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Minimum purchase (₹)<input className={adminFieldClass} type="number" min="0" step="0.01" value={form.minimumPurchase} onChange={(event) => setForm({ ...form, minimumPurchase: event.target.value })} /></label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active during schedule</label>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Eligible categories <span className="font-normal text-ink/55">(leave empty for all products)</span></legend>
            {categoriesState.status === 'loading' && <AdminLoading>Loading categories…</AdminLoading>}
            {categoriesState.status === 'error' && <AdminError error={categoriesState.error} onRetry={categoriesState.reload} />}
            {categoriesState.status === 'success' && (
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                {categoriesState.data.map((category) => <label key={category.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.categories.includes(category.id)} onChange={() => toggleCategory(category.id)} />{category.name}</label>)}
              </div>
            )}
          </fieldset>
          <div className="flex gap-3 sm:col-span-2">
            <AdminButton type="submit" disabled={saving || uploadingImage || categoriesState.status !== 'success'}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create offer'}</AdminButton>
            {editing && <button type="button" onClick={resetForm} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface">Cancel edit</button>}
          </div>
        </form>
      </AdminPanel>
      <AdminPanel title="All offers">
        {offersState.status === 'loading' && <AdminLoading />}
        {offersState.status === 'error' && <AdminError error={offersState.error} onRetry={offersState.reload} />}
        {offersState.status === 'success' && offersState.data.length === 0 && <p className="text-sm text-ink/60">No offers have been created.</p>}
        {offersState.status === 'success' && offersState.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Offer</th><th className="pr-4">Card image / destination</th><th className="pr-4">Discount</th><th className="pr-4">Schedule</th><th className="pr-4">Status</th><th className="py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {offersState.data.map((offer) => (
                  <tr key={offer.id}>
                    <td className="py-3 pr-4"><span className="block font-medium">{offer.name}</span><span className="text-xs text-ink/55">{offer.categories?.length ? 'Category restricted' : 'All products'}</span></td>
                    <td className="pr-4">
                      <div className="flex items-center gap-3">
                        {offer.imageUrl && <img src={offer.imageUrl} alt="" className="h-14 w-11 rounded object-cover" />}
                        <span className="text-xs">{offer.displayCategory?.name ?? offer.categories?.[0]?.name ?? 'Category not set'}</span>
                      </div>
                    </td>
                    <td className="pr-4">{offer.type === 'fixed' ? formatINR(offer.valuePaiseOrPercent) : `${offer.valuePaiseOrPercent}%`}</td>
                    <td className="pr-4 text-xs">{localDateTime(offer.startAt).replace('T', ' ')} – {localDateTime(offer.expiresAt).replace('T', ' ')}</td>
                    <td className="pr-4">{offer.isActive ? 'Active' : 'Inactive'}</td>
                    <td className="py-3"><div className="flex gap-3">
                      <button type="button" onClick={() => { setEditing(offer.id); setForm(toOfferForm(offer)); if (imageInputRef.current) imageInputRef.current.value = ''; setError(''); setNotice(''); }} className="font-semibold text-brand hover:underline">Edit</button>
                      <button type="button" onClick={() => toggleOffer(offer)} className="font-semibold text-ink/60 hover:text-brand">{offer.isActive ? 'Deactivate' : 'Activate'}</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
      <AdminOfferSlides />
      {confirmationDialog}
    </AdminPage>
  );
}
