import { apiDownload, apiGet, apiRequest } from './api';
import { normalizeCategory, normalizeProduct } from './productService';

export async function listAdminProducts(params, token) {
  const { data, meta } = await apiGet('/admin/products', { params, token });
  return { items: data.map(normalizeProduct), meta };
}

export async function listAdminCategories(token) {
  const { data } = await apiGet('/admin/categories', { token });
  return data.map(normalizeCategory);
}

export async function saveProduct(product, id, token) {
  const path = id ? `/products/${encodeURIComponent(id)}` : '/products';
  return apiRequest(path, { method: id ? 'PATCH' : 'POST', body: product, token });
}

export async function archiveProduct(id, token) {
  return apiRequest(`/products/${encodeURIComponent(id)}`, { method: 'DELETE', token });
}

async function uploadImage(file, token, signaturePath) {
  const { data: signature } = await apiGet(signaturePath, { token });
  const body = new FormData();
  body.append('file', file);
  body.append('api_key', signature.apiKey);
  body.append('timestamp', String(signature.timestamp));
  body.append('folder', signature.folder);
  body.append('signature', signature.signature);

  let response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`, {
      method: 'POST',
      body,
    });
  } catch {
    throw new Error('The image upload service could not be reached. Check your connection and try again.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.secure_url) {
    throw new Error(result?.error?.message || 'The image upload failed. Try another image or check the Cloudinary configuration.');
  }
  return result.secure_url;
}

export function uploadProductImage(file, token) {
  return uploadImage(file, token, '/admin/uploads/signature');
}

export function uploadOfferSlideImage(file, token) {
  return uploadImage(file, token, '/admin/uploads/offer-signature');
}

export function uploadOfferImage(file, token) {
  return uploadOfferSlideImage(file, token);
}

export function uploadStoreImage(file, token) {
  return uploadImage(file, token, '/admin/uploads/store-signature');
}

export async function saveCategory(category, id, token) {
  const path = id ? `/categories/${encodeURIComponent(id)}` : '/categories';
  return apiRequest(path, { method: id ? 'PATCH' : 'POST', body: category, token });
}

export async function deactivateCategory(id, token) {
  return apiRequest(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE', token });
}

export async function getInventoryData(token) {
  const [inventoryResponse, movementResponse] = await Promise.all([
    apiGet('/inventory', { token }),
    apiGet('/inventory/movements', { token }),
  ]);
  return { inventory: inventoryResponse.data, movements: movementResponse.data };
}

export async function adjustInventory(productId, input, token) {
  return apiRequest(`/inventory/${encodeURIComponent(productId)}/adjust`, {
    method: 'PATCH',
    body: input,
    token,
  });
}

export async function listAdminOrders(params, token) {
  const { data } = await apiGet('/orders/admin/orders', { params, token });
  return data;
}

export async function getAdminOrder(id, token) {
  const { data } = await apiGet(`/orders/admin/orders/${encodeURIComponent(id)}`, { token });
  return data;
}

export async function updateAdminOrder(id, input, token) {
  return apiRequest(`/orders/admin/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: input,
    token,
  });
}

export async function listCustomers(search, token) {
  const { data } = await apiGet('/admin/customers', { params: { search }, token });
  return data;
}

export async function getCustomer(id, token) {
  const { data } = await apiGet(`/admin/customers/${encodeURIComponent(id)}`, { token });
  return data;
}

export async function setCustomerActive(id, isActive, token) {
  return apiRequest(`/admin/customers/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { isActive },
    token,
  });
}

export async function listAdminOffers(token) {
  const { data } = await apiGet('/admin/offers', { token });
  return data.map((offer) => ({ ...offer, id: String(offer._id ?? offer.id) }));
}

export async function saveOffer(offer, id, token) {
  const path = id ? `/offers/${encodeURIComponent(id)}` : '/offers';
  return apiRequest(path, { method: id ? 'PATCH' : 'POST', body: offer, token });
}

export async function deactivateOffer(id, token) {
  return apiRequest(`/offers/${encodeURIComponent(id)}`, { method: 'DELETE', token });
}

export async function listAdminOfferSlides(token) {
  const { data } = await apiGet('/admin/offer-slides', { token });
  return data.map((slide) => ({ ...slide, id: String(slide._id ?? slide.id) }));
}

export function saveOfferSlide(slide, id, token) {
  const path = id ? `/offer-slides/${encodeURIComponent(id)}` : '/offer-slides';
  return apiRequest(path, { method: id ? 'PATCH' : 'POST', body: slide, token });
}

export function deleteOfferSlide(id, token) {
  return apiRequest(`/offer-slides/${encodeURIComponent(id)}`, { method: 'DELETE', token });
}

export async function listAdminStores(token) {
  const { data } = await apiGet('/admin/stores', { token });
  return data.map((store) => ({ ...store, id: String(store._id ?? store.id) }));
}

export async function saveStore(store, id, token) {
  const path = id ? `/stores/${encodeURIComponent(id)}` : '/stores';
  return apiRequest(path, { method: id ? 'PATCH' : 'POST', body: store, token });
}

const reportPaths = {
  sales: '/admin/reports/sales',
  orders: '/admin/reports/orders',
  products: '/admin/reports/products',
  inventory: '/admin/reports/inventory',
};

export async function getReport(report, params, token) {
  const path = reportPaths[report];
  if (!path) throw new Error('Choose a supported report.');
  const { data } = await apiGet(path, { params, token });
  return data;
}

export async function downloadReport(report, params, token) {
  const path = reportPaths[report];
  if (!path) throw new Error('Choose a supported report.');
  const date = new Date().toISOString().slice(0, 10);
  return apiDownload(path, {
    params: { ...params, format: 'csv' },
    token,
    filename: `${report}-report-${date}.csv`,
  });
}
