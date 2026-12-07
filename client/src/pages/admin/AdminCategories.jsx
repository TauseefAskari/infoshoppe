import { useCallback, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { deactivateCategory, listAdminCategories, saveCategory } from '../../services/adminService';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';

const emptyCategory = { name: '', slug: '', description: '', image: '', sortOrder: 0, isActive: true };

export default function AdminCategories() {
  const { token } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCategory);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const loadCategories = useCallback(() => listAdminCategories(token), [token]);
  const categoriesState = useAsync(loadCategories);

  function resetForm() {
    setEditing(null);
    setForm(emptyCategory);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await saveCategory({ ...form, sortOrder: Number(form.sortOrder) }, editing, token);
      setNotice(editing ? 'Category changes saved.' : 'Category created.');
      resetForm();
      categoriesState.reload();
    } catch (requestError) {
      setError(requestError.message || 'The category could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(category) {
    const confirmed = await confirm({
      title: 'Deactivate this category?',
      description: `${category.name} will be hidden from shoppers. Products in this category will remain in the catalogue.`,
      confirmLabel: 'Deactivate category',
      cancelLabel: 'Keep active',
    });
    if (!confirmed) return;
    setError('');
    try {
      await deactivateCategory(category.id, token);
      setNotice(`${category.name} was deactivated.`);
      categoriesState.reload();
    } catch (requestError) {
      setError(requestError.message || 'The category could not be deactivated.');
    }
  }

  return (
    <AdminPage title="Categories" description="Organize products into customer-facing catalogue categories.">
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {error && <AdminError error={error} />}
      <AdminPanel title={editing ? 'Edit category' : 'Add category'}>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">Name<input className={adminFieldClass} required minLength="2" maxLength="100" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Slug<input className={adminFieldClass} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Image URL<input className={adminFieldClass} type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Sort order<input className={adminFieldClass} type="number" min="0" step="1" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink sm:col-span-2">Description<textarea className={adminFieldClass} rows="2" maxLength="1000" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active</label>
          <div className="flex gap-3 sm:col-span-2">
            <AdminButton type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}</AdminButton>
            {editing && <button type="button" onClick={resetForm} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface">Cancel edit</button>}
          </div>
        </form>
      </AdminPanel>
      <AdminPanel title="All categories">
        {categoriesState.status === 'loading' && <AdminLoading />}
        {categoriesState.status === 'error' && <AdminError error={categoriesState.error} onRetry={categoriesState.reload} />}
        {categoriesState.status === 'success' && categoriesState.data.length === 0 && <p className="text-sm text-ink/60">No categories have been created.</p>}
        {categoriesState.status === 'success' && categoriesState.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Category</th><th className="pr-4">Products</th><th className="pr-4">Sort order</th><th className="pr-4">Status</th><th className="py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {categoriesState.data.map((category) => (
                  <tr key={category.id}>
                    <td className="py-3 pr-4"><span className="block font-medium">{category.name}</span><span className="text-xs text-ink/55">{category.slug}</span></td>
                    <td className="pr-4 tabular-nums">{category.productCount ?? 0}</td>
                    <td className="pr-4 tabular-nums">{category.sortOrder}</td>
                    <td className="pr-4">{category.isActive ? 'Active' : 'Inactive'}</td>
                    <td className="py-3"><div className="flex gap-3">
                      <button type="button" onClick={() => { setEditing(category.id); setForm({ name: category.name, slug: category.slug, description: category.description ?? '', image: typeof category.image === 'string' ? category.image : category.image?.url ?? '', sortOrder: category.sortOrder ?? 0, isActive: category.isActive }); setError(''); }} className="font-semibold text-brand hover:underline">Edit</button>
                      {category.isActive && <button type="button" onClick={() => handleDeactivate(category)} className="font-semibold text-ink/60 hover:text-brand">Deactivate</button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
      {confirmationDialog}
    </AdminPage>
  );
}
