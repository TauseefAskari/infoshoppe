import { apiGet, apiRequest } from './api';

function normalizeOrder(order) {
  return { ...order, id: String(order._id ?? order.id) };
}

function getProductId(line) {
  const product = line.product;
  const id = typeof product === 'string' ? product : product?._id ?? product?.id;
  return id ? String(id) : null;
}

export async function getMyOrders(token) {
  const { data } = await apiGet('/orders/my', { token });
  return data.map(normalizeOrder);
}

export async function getMyOrder(id, token) {
  const { data } = await apiGet(`/orders/${encodeURIComponent(id)}`, { token });
  return normalizeOrder(data);
}

export async function getRazorpayPayment(orderId, token) {
  const { data } = await apiGet(`/payments/razorpay/orders/${encodeURIComponent(orderId)}`, { token });
  return data;
}

export async function cancelMyOrder(id, token) {
  const { data } = await apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    token,
  });
  return normalizeOrder(data);
}

export async function placeOrder(input, token) {
  const { data } = await apiRequest('/orders', { method: 'POST', body: input, token });
  return {
    ...data,
    order: normalizeOrder(data.order),
  };
}

export async function verifyRazorpayPayment(paymentResponse, token) {
  return apiRequest('/payments/razorpay/verify', {
    method: 'POST',
    token,
    body: {
      razorpay_order_id: paymentResponse.razorpay_order_id,
      razorpay_payment_id: paymentResponse.razorpay_payment_id,
      razorpay_signature: paymentResponse.razorpay_signature,
    },
  });
}

/** Reconciles the visible browser cart with the authenticated cart before order creation. */
export async function syncServerCart(items, token) {
  const { data } = await apiGet('/cart', { token });
  const serverItems = Array.isArray(data) ? data : [];
  const existingById = new Map();

  for (const line of serverItems) {
    const productId = getProductId(line);
    if (!productId) {
      throw new Error('A saved cart item could not be identified. Refresh your cart and try again.');
    }
    existingById.set(productId, line);
  }

  const desiredById = new Map(items.map((item) => [item.id, item]));
  for (const productId of existingById.keys()) {
    if (!desiredById.has(productId)) {
      await apiRequest(`/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE', token });
    }
  }

  for (const [productId, item] of desiredById) {
    const existing = existingById.get(productId);
    if (existing?.quantity === item.quantity) continue;

    if (existing) {
      await apiRequest(`/cart/items/${encodeURIComponent(productId)}`, {
        method: 'PATCH',
        token,
        body: { quantity: item.quantity },
      });
    } else {
      await apiRequest('/cart/items', {
        method: 'POST',
        token,
        body: { productId, quantity: item.quantity },
      });
    }
  }
}
