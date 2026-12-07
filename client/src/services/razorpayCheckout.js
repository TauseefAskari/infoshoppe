import { verifyRazorpayPayment } from './orderService';

let razorpayScriptPromise;

export function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      const loaded = Boolean(window.Razorpay);
      if (!loaded) {
        script.remove();
        razorpayScriptPromise = null;
      }
      resolve(loaded);
    };
    script.onerror = () => {
      script.remove();
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

export function openRazorpayCheckout(payment, order, user, address, token) {
  if (!window.Razorpay) return Promise.reject(new Error('Razorpay checkout could not be loaded.'));

  return new Promise((resolve) => {
    const checkout = new window.Razorpay({
      key: payment.keyId,
      amount: payment.amountPaise,
      currency: payment.currency,
      name: 'Info Shoppee',
      description: `Order ${order.orderNumber}`,
      order_id: payment.providerOrderId,
      prefill: { name: address.name, email: user.email, contact: address.phone },
      theme: { color: '#b4232f' },
      handler: async (response) => {
        try {
          const result = await verifyRazorpayPayment(response, token);
          if (result.data?.paymentStatus !== 'paid') {
            resolve('verification');
          } else {
            resolve(result.data.fulfilmentStatus === 'cancelled' ? 'review' : 'paid');
          }
        } catch {
          resolve('verification');
        }
      },
      modal: { ondismiss: () => resolve('cancelled') },
    });
    checkout.on('payment.failed', () => {
      checkout.close();
      resolve('failed');
    });
    checkout.open();
  });
}
