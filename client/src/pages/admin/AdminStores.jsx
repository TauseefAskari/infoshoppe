import { useCallback, useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { listAdminStores, saveStore, uploadStoreImage } from '../../services/adminService';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';

const emptyStore = {
  name: '', code: '', line1: '', city: '', state: '', postalCode: '', country: 'India',
  imageUrl: '', imageAlt: '', contactNumber: '', email: '', managerName: '', isActive: true,
};

function storeToForm(store) {
  return {
    name: store.name ?? '',
    code: store.code ?? '',
    line1: store.address?.line1 ?? '',
    city: store.address?.city ?? '',
    state: store.address?.state ?? '',
    postalCode: store.address?.postalCode ?? '',
    country: store.address?.country ?? 'India',
    imageUrl: store.imageUrl ?? '',
    imageAlt: store.imageAlt ?? '',
    contactNumber: store.contactNumber ?? '',
    email: store.email ?? '',
    managerName: store.managerName ?? '',
    isActive: Boolean(store.isActive),
  };
}

export default function AdminStores() {
  const { token } = useAuth();
  const imageInputRef = useRef(null);
  const [editing, setEditing] = useState('');
  const [form, setForm] = useState(emptyStore);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const loadStores = useCallback(() => listAdminStores(token), [token]);
  const storesState = useAsync(loadStores);

  function resetForm() {
    setEditing('');
    setForm(emptyStore);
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
      setError('The store image must be smaller than 10 MB.');
      event.target.value = '';
      return;
    }

    setUploadingImage(true);
    try {
      const imageUrl = await uploadStoreImage(file, token);
      setForm((current) => ({
        ...current,
        imageUrl,
        imageAlt: current.imageAlt || `${current.name || 'Store'} exterior`,
      }));
      setNotice('Store image uploaded. Save the store to publish the change.');
    } catch (requestError) {
      setError(requestError.message || 'The store image could not be uploaded.');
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
      const payload = {
        name: form.name,
        code: form.code,
        address: {
          line1: form.line1,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
          country: form.country || 'India',
        },
        imageUrl: form.imageUrl.trim(),
        imageAlt: form.imageAlt.trim(),
        ...(form.contactNumber ? { contactNumber: form.contactNumber } : {}),
        ...(form.email ? { email: form.email } : {}),
        ...(form.managerName ? { managerName: form.managerName } : {}),
        isActive: form.isActive,
      };
      await saveStore(payload, editing || null, token);
      setNotice(editing ? 'Store changes saved.' : 'Store created.');
      resetForm();
      storesState.reload();
    } catch (requestError) {
      setError(requestError.message || 'The store could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminPage title="Stores" description="Maintain public store locations and contact information.">
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {error && <AdminError error={error} />}
      <AdminPanel title={editing ? 'Edit store' : 'Add store'}>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">Store name<input className={adminFieldClass} required minLength="2" maxLength="150" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Store code<input className={adminFieldClass} required minLength="2" maxLength="20" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} /></label>
          <label className="text-sm font-medium text-ink sm:col-span-2">Store image URL<input className={adminFieldClass} type="url" maxLength="2048" placeholder="https://…" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /><span className="mt-1 block text-xs font-normal text-ink/60">Optional. Upload a clear photo of this location or paste an image URL.</span></label>
          <label className="text-sm font-medium text-ink">Upload store image<input ref={imageInputRef} className={`${adminFieldClass} file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-2 file:text-sm file:font-semibold`} type="file" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} /><span className="mt-1 block text-xs font-normal text-ink/60">{uploadingImage ? 'Uploading image…' : 'Image file up to 10 MB'}</span></label>
          <label className="text-sm font-medium text-ink">Image alt text<input className={adminFieldClass} maxLength="200" value={form.imageAlt} onChange={(event) => setForm({ ...form, imageAlt: event.target.value })} /></label>
          {form.imageUrl && <div className="sm:col-span-2"><img src={form.imageUrl} alt={form.imageAlt || `${form.name || 'Store'} exterior`} className="aspect-[16/9] w-full max-w-md rounded-xl border border-ink/10 object-cover" /></div>}
          <label className="text-sm font-medium text-ink sm:col-span-2">Street address<input className={adminFieldClass} required minLength="3" value={form.line1} onChange={(event) => setForm({ ...form, line1: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">City<input className={adminFieldClass} required minLength="2" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">State<input className={adminFieldClass} required minLength="2" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">PIN code<input className={adminFieldClass} required minLength="5" value={form.postalCode} onChange={(event) => setForm({ ...form, postalCode: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Country<input className={adminFieldClass} required value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Contact number, optional<input className={adminFieldClass} type="tel" value={form.contactNumber} onChange={(event) => setForm({ ...form, contactNumber: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Email, optional<input className={adminFieldClass} type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Manager name, optional<input className={adminFieldClass} value={form.managerName} onChange={(event) => setForm({ ...form, managerName: event.target.value })} /></label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active</label>
          <div className="flex gap-3 sm:col-span-2">
            <AdminButton type="submit" disabled={saving || uploadingImage}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create store'}</AdminButton>
            {editing && <button type="button" onClick={resetForm} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface">Cancel edit</button>}
          </div>
        </form>
      </AdminPanel>
      <AdminPanel title="Store locations">
        {storesState.status === 'loading' && <AdminLoading />}
        {storesState.status === 'error' && <AdminError error={storesState.error} onRetry={storesState.reload} />}
        {storesState.status === 'success' && storesState.data.length === 0 && <p className="text-sm text-ink/60">No store locations have been created.</p>}
        {storesState.status === 'success' && storesState.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Store</th><th className="pr-4">Location</th><th className="pr-4">Contact</th><th className="pr-4">Status</th><th className="py-3">Action</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {storesState.data.map((store) => (
                  <tr key={store.id}>
                    <td className="py-3 pr-4"><span className="block font-medium">{store.name}</span><span className="text-xs text-ink/55">{store.code}</span></td>
                    <td className="pr-4">{[store.address?.city, store.address?.state].filter(Boolean).join(', ')}</td>
                    <td className="pr-4">{store.contactNumber || store.email || '—'}</td>
                    <td className="pr-4">{store.isActive ? 'Active' : 'Inactive'}</td>
                    <td className="py-3"><button type="button" onClick={() => { setEditing(store.id); setForm(storeToForm(store)); if (imageInputRef.current) imageInputRef.current.value = ''; setError(''); setNotice(''); }} className="font-semibold text-brand hover:underline">Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
    </AdminPage>
  );
}
