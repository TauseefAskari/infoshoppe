import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiRequest } from './api';
import { getRazorpayPayment, syncServerCart } from './orderService';

vi.mock('./api', () => ({
  apiGet: vi.fn(),
  apiRequest: vi.fn(),
}));

describe('syncServerCart', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiRequest.mockResolvedValue({ data: [] });
  });

  it('updates, adds and removes lines so the server cart matches the visible cart', async () => {
    apiGet.mockResolvedValue({
      data: [
        { product: { _id: 'kept-id' }, quantity: 1 },
        { product: { _id: 'removed-id' }, quantity: 2 },
        { product: { _id: 'unchanged-id' }, quantity: 3 },
      ],
    });

    await syncServerCart([
      { id: 'kept-id', quantity: 2 },
      { id: 'new-id', quantity: 1 },
      { id: 'unchanged-id', quantity: 3 },
    ], 'customer-token');

    expect(apiRequest).toHaveBeenCalledTimes(3);
    expect(apiRequest).toHaveBeenNthCalledWith(1, '/cart/items/removed-id', {
      method: 'DELETE',
      token: 'customer-token',
    });
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/cart/items/kept-id', {
      method: 'PATCH',
      token: 'customer-token',
      body: { quantity: 2 },
    });
    expect(apiRequest).toHaveBeenNthCalledWith(3, '/cart/items', {
      method: 'POST',
      token: 'customer-token',
      body: { productId: 'new-id', quantity: 1 },
    });
  });

  describe('getRazorpayPayment', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('loads the authorized payment details for an existing order', async () => {
      const payment = {
        provider: 'razorpay',
        providerOrderId: 'provider-order-id',
        amountPaise: 12500,
        currency: 'INR',
        keyId: 'razorpay-public-key',
      };
      apiGet.mockResolvedValue({ data: payment });

      await expect(getRazorpayPayment('order id/1', 'customer-token')).resolves.toEqual(payment);
      expect(apiGet).toHaveBeenCalledWith('/payments/razorpay/orders/order%20id%2F1', {
        token: 'customer-token',
      });
    });
  });

  it('stops checkout when a server cart line cannot be identified', async () => {
    apiGet.mockResolvedValue({ data: [{ product: null, quantity: 1 }] });

    await expect(syncServerCart([], 'customer-token'))
      .rejects.toThrow('A saved cart item could not be identified.');
    expect(apiRequest).not.toHaveBeenCalled();
  });
});
