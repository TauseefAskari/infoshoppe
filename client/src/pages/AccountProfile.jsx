import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useConfirmDialog } from '../hooks/useConfirmDialog';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../services/api';

const fieldClass = 'mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15';
const emptyAddress = {
  label: '',
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

function addressId(address) {
  return String(address._id ?? address.id);
}

function getAddressForm(address) {
  return {
    label: address.label ?? '',
    name: address.name ?? '',
    phone: address.phone ?? '',
    line1: address.line1 ?? '',
    line2: address.line2 ?? '',
    city: address.city ?? '',
    state: address.state ?? '',
    postalCode: address.postalCode ?? '',
    country: address.country ?? 'India',
    isDefault: Boolean(address.isDefault),
  };
}

export default function AccountProfile() {
  const { user, token, updateUser, logout } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: user?.name ?? '', phone: user?.phone ?? '' });
  const [address, setAddress] = useState(emptyAddress);
  const [editingAddressId, setEditingAddressId] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const addresses = Array.isArray(user?.addresses) ? user.addresses : [];

  useEffect(() => {
    document.title = 'Account profile | Info Shoppee';
  }, []);

  async function saveProfile(event) {
    event.preventDefault();
    setProfileSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await apiRequest('/auth/me', {
        method: 'PATCH',
        token,
        body: { name: profile.name.trim(), phone: profile.phone.trim() },
      });
      updateUser(data);
      setProfile({ name: data.name, phone: data.phone ?? '' });
      setNotice('Your profile was updated.');
    } catch (requestError) {
      setError(requestError.message || 'Your profile could not be updated.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function saveAddress(event) {
    event.preventDefault();
    setAddressSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...address,
        label: address.label.trim(),
        name: address.name.trim(),
        phone: address.phone.trim(),
        line1: address.line1.trim(),
        line2: address.line2.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        postalCode: address.postalCode.trim(),
        country: address.country.trim(),
        isDefault: address.isDefault || addresses.length === 0,
      };
      const path = editingAddressId
        ? `/auth/me/addresses/${encodeURIComponent(editingAddressId)}`
        : '/auth/me/addresses';
      const { data } = await apiRequest(path, {
        method: editingAddressId ? 'PATCH' : 'POST',
        token,
        body: payload,
      });
      updateUser(data);
      setAddress(emptyAddress);
      setEditingAddressId('');
      setNotice(editingAddressId ? 'Address changes saved.' : 'Address added to your account.');
    } catch (requestError) {
      setError(requestError.message || 'The address could not be saved.');
    } finally {
      setAddressSaving(false);
    }
  }

  async function removeAddress(savedAddress) {
    const confirmed = await confirm({
      title: 'Remove this address?',
      description: `The saved delivery address for ${savedAddress.name} will be removed from your account.`,
      confirmLabel: 'Remove address',
      cancelLabel: 'Keep address',
    });
    if (!confirmed) return;
    setError('');
    setNotice('');
    try {
      const { data } = await apiRequest(`/auth/me/addresses/${encodeURIComponent(addressId(savedAddress))}`, {
        method: 'DELETE',
        token,
      });
      updateUser(data);
      if (editingAddressId === addressId(savedAddress)) {
        setAddress(emptyAddress);
        setEditingAddressId('');
      }
      setNotice('Address removed.');
    } catch (requestError) {
      setError(requestError.message || 'The address could not be removed.');
    }
  }

  function editAddress(savedAddress) {
    setEditingAddressId(addressId(savedAddress));
    setAddress(getAddressForm(savedAddress));
    setError('');
    setNotice('');
  }

  function resetAddress() {
    setAddress(emptyAddress);
    setEditingAddressId('');
    setError('');
  }

  async function signOut() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Account profile</h1>
          <p className="mt-2 text-sm text-ink/65">Manage your contact information and delivery addresses.</p>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/account/orders" className="text-sm font-semibold text-brand hover:underline">View my orders</Link>
          <button type="button" onClick={signOut} className="text-sm font-semibold text-ink/65 underline underline-offset-4 hover:text-brand">Sign out</button>
        </div>
      </header>

      {notice && <p role="status" className="mb-5 rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {error && <p role="alert" className="mb-5 rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm text-brand-deep">{error}</p>}

      <section aria-labelledby="profile-heading" className="mb-8 rounded-xl border border-ink/10 bg-white p-5 sm:p-6">
        <h2 id="profile-heading" className="text-lg font-semibold text-ink">Personal information</h2>
        <form onSubmit={saveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink">Full name<input className={fieldClass} required minLength="2" maxLength="100" autoComplete="name" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink">Phone number<input className={fieldClass} type="tel" maxLength="30" autoComplete="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label>
          <label className="text-sm font-medium text-ink sm:col-span-2">Email address<input className={`${fieldClass} bg-surface`} type="email" value={user?.email ?? ''} readOnly aria-describedby="email-note" /></label>
          <p id="email-note" className="-mt-2 text-xs text-ink/55 sm:col-span-2">Email address is used to sign in and cannot be changed here.</p>
          <div className="sm:col-span-2"><button type="submit" disabled={profileSaving} className="min-h-10 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep disabled:cursor-wait disabled:opacity-55">{profileSaving ? 'Saving…' : 'Save profile'}</button></div>
        </form>
      </section>

      <section aria-labelledby="addresses-heading" className="space-y-5">
        <div>
          <h2 id="addresses-heading" className="text-xl font-semibold text-ink">Delivery addresses</h2>
          <p className="mt-1 text-sm text-ink/65">Choose a saved address at checkout or add another.</p>
        </div>
        {addresses.length > 0 && (
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {addresses.map((savedAddress) => (
              <li key={addressId(savedAddress)} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="text-sm leading-6">
                  <p className="font-semibold text-ink">{savedAddress.label || savedAddress.name}{savedAddress.isDefault ? ' · Default' : ''}</p>
                  <p className="text-ink/70">{savedAddress.name} · {savedAddress.phone}</p>
                  <p className="text-ink/70">{savedAddress.line1}{savedAddress.line2 ? `, ${savedAddress.line2}` : ''}</p>
                  <p className="text-ink/70">{[savedAddress.city, savedAddress.state, savedAddress.postalCode].filter(Boolean).join(', ')}, {savedAddress.country}</p>
                </div>
                <div className="flex shrink-0 gap-4 text-sm">
                  <button type="button" onClick={() => editAddress(savedAddress)} className="font-semibold text-brand hover:underline">Edit</button>
                  <button type="button" onClick={() => removeAddress(savedAddress)} className="font-semibold text-ink/60 hover:text-brand">Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="rounded-xl border border-ink/10 bg-surface p-4 sm:p-5">
          <h3 className="font-semibold text-ink">{editingAddressId ? 'Edit address' : 'Add address'}</h3>
          <form onSubmit={saveAddress} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-ink">Address label <span className="font-normal text-ink/55">Optional</span><input className={fieldClass} maxLength="40" value={address.label} onChange={(event) => setAddress({ ...address, label: event.target.value })} placeholder="Home, office…" /></label>
            <label className="text-sm font-medium text-ink">Full name<input className={fieldClass} required minLength="2" maxLength="100" value={address.name} onChange={(event) => setAddress({ ...address, name: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink">Phone number<input className={fieldClass} type="tel" required minLength="10" maxLength="30" value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink sm:col-span-2">Address line 1<input className={fieldClass} required minLength="3" maxLength="200" value={address.line1} onChange={(event) => setAddress({ ...address, line1: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink sm:col-span-2">Address line 2 <span className="font-normal text-ink/55">Optional</span><input className={fieldClass} maxLength="200" value={address.line2} onChange={(event) => setAddress({ ...address, line2: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink">City<input className={fieldClass} required minLength="2" maxLength="100" value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink">State<input className={fieldClass} required minLength="2" maxLength="100" value={address.state} onChange={(event) => setAddress({ ...address, state: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink">PIN code<input className={fieldClass} required minLength="5" maxLength="20" value={address.postalCode} onChange={(event) => setAddress({ ...address, postalCode: event.target.value })} /></label>
            <label className="text-sm font-medium text-ink">Country<input className={fieldClass} required minLength="2" maxLength="100" value={address.country} onChange={(event) => setAddress({ ...address, country: event.target.value })} /></label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={address.isDefault} onChange={(event) => setAddress({ ...address, isDefault: event.target.checked })} /> Make this my default address</label>
            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={addressSaving} className="min-h-10 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-deep disabled:cursor-wait disabled:opacity-55">{addressSaving ? 'Saving…' : editingAddressId ? 'Save address' : 'Add address'}</button>
              {editingAddressId && <button type="button" onClick={resetAddress} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-white">Cancel edit</button>}
            </div>
          </form>
        </div>
      </section>
      {confirmationDialog}
    </div>
  );
}
