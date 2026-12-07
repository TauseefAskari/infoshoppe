import { stores } from '../data/site';
import { apiGet } from './api';
import { USE_MOCK, mockResponse } from './config';

export function normalizeStore(store) {
  const address = store.address && typeof store.address === 'object'
    ? [
      store.address.line1,
      store.address.city,
      store.address.state,
      store.address.postalCode,
      store.address.country,
    ].filter(Boolean).join(', ')
    : store.address ?? '';

  return {
    ...store,
    id: String(store.id ?? store._id ?? ''),
    address,
    phone: store.phone ?? store.contactNumber ?? '',
    imageAlt: store.imageAlt || `${store.name} store exterior`,
    isConfirmed: store.isConfirmed ?? true,
  };
}

/** GET /stores: public, active stores. */
export async function getStores() {
  if (USE_MOCK) return mockResponse(stores);
  const { data } = await apiGet('/stores');
  return data.map(normalizeStore);
}
