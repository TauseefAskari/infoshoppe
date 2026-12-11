import { useEffect, useState } from 'react';
import { ArrowLeft, LockKeyhole, MapPin, Store, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { usePickupStore } from '../hooks/usePickupStore';
import { apiRequest } from '../services/api';
import { USE_MOCK } from '../services/config';
import { getActiveOffers } from '../services/offerService';
import { placeOrder, syncServerCart } from '../services/orderService';
import { loadRazorpayScript, openRazorpayCheckout } from '../services/razorpayCheckout';
import { formatINR } from '../utils/money';

const RAZORPAY_KEY_CONFIGURED = Boolean(import.meta.env.VITE_RAZORPAY_KEY_ID);
const fieldClassName = 'mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15';

function getAddressId(address) {
  return String(address._id ?? address.id);
}

function addressLabel(address) {
  return [address.line1, address.city, address.postalCode].filter(Boolean).join(', ');
}

export default function Checkout() {
  const navigate = useNavigate();
  const { token, user, updateUser } = useAuth();
  const { items, itemCount, subtotalPaise, clearCart } = useCart();
  const offersState = useAsync(getActiveOffers);
  const { stores: pickupStores, selectedStore, openPicker } = usePickupStore();
  const addresses = Array.isArray(user?.addresses) ? user.addresses : [];
  const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const activeAddressId = selectedAddressId ?? (defaultAddress ? getAddressId(defaultAddress) : 'new');
  const selectedAddress = addresses.find((address) => getAddressId(address) === activeAddressId);
  const [newAddress, setNewAddress] = useState(() => ({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  }));
  const [saveAddress, setSaveAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [offerId, setOfferId] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('delivery');
  const [pickupChoice, setPickupChoice] = useState(null);
  const [pickupContact, setPickupContact] = useState(() => ({ name: user?.name ?? '', phone: user?.phone ?? '' }));
  const isPickup = deliveryMethod === 'pickup';
  const pickupStoreId = pickupChoice ?? selectedStore?.id ?? (pickupStores.length === 1 ? pickupStores[0].id : '');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pickupAddress = {
    name: pickupContact.name,
    phone: pickupContact.phone,
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  };
  const orderAddress = isPickup ? pickupAddress : (selectedAddress ?? newAddress);

  useEffect(() => {
    document.title = 'Checkout | Info Shoppee';
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (items.length === 0) {
      setError('Your cart is empty. Add a product before checking out.');
      return;
    }
    if (USE_MOCK) {
      setError('Checkout is unavailable while the sample catalogue is active. Set VITE_USE_MOCK=false to connect the store API.');
      return;
    }

    if (isPickup && !pickupStoreId) {
      setError('Choose the store where you will collect your order.');
      return;
    }

    setIsSubmitting(true);
    let createdOrder = null;
    try {
      if (!isPickup && !selectedAddress && saveAddress) {
        const { data } = await apiRequest('/auth/me/addresses', {
          method: 'POST',
          token,
          body: { ...newAddress, isDefault: addresses.length === 0 },
        });
        updateUser(data);
      }

      await syncServerCart(items, token);
      const result = await placeOrder({
        address: {
          name: orderAddress.name.trim(),
          phone: orderAddress.phone.trim(),
          line1: orderAddress.line1.trim(),
          line2: orderAddress.line2.trim(),
          city: orderAddress.city.trim(),
          state: orderAddress.state.trim(),
          postalCode: orderAddress.postalCode.trim(),
          country: orderAddress.country || 'India',
        },
        deliveryMethod,
        ...(isPickup ? { pickupStoreId } : {}),
        paymentMethod,
        ...(offerId ? { offerId } : {}),
      }, token);
      createdOrder = result.order;
      clearCart();
      const orderPath = `/account/orders/${encodeURIComponent(createdOrder.id)}`;

      if (paymentMethod === 'COD') {
        navigate(`${orderPath}?placed=true`);
        return;
      }

      const payment = result.payment;
      if (payment?.provider !== 'razorpay' || !payment.keyId || !payment.providerOrderId) {
        navigate(`${orderPath}?payment=pending`);
        return;
      }
      if (!(await loadRazorpayScript())) {
        navigate(`${orderPath}?payment=pending`);
        return;
      }

      const paymentStatus = await openRazorpayCheckout(payment, createdOrder, user, orderAddress, token);
      navigate(paymentStatus === 'paid'
        ? `${orderPath}?placed=true`
        : `${orderPath}?payment=${paymentStatus}`);
    } catch (requestError) {
      if (createdOrder) {
        navigate(`/account/orders/${encodeURIComponent(createdOrder.id)}?payment=pending`);
      } else {
        setError(requestError.message || 'We could not place your order. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link to="/cart" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-brand">
        <ArrowLeft size={16} aria-hidden="true" /> Back to cart
      </Link>
      <div className="mb-8 mt-5">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Checkout</h1>
        <p className="mt-2 text-sm text-ink/65">{isPickup ? 'Pickup details' : 'Delivery details'} and payment for {itemCount} {itemCount === 1 ? 'item' : 'items'}.</p>
      </div>

      {USE_MOCK && (
        <p role="status" className="mb-6 rounded-xl border border-amber-700/20 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          The sample catalogue is for browsing only. To place orders, set <code>VITE_USE_MOCK=false</code> and run the API server.
        </p>
      )}
      {items.length === 0 ? (
        <section className="rounded-2xl border border-ink/10 bg-surface p-8 text-center">
          <h2 className="text-xl font-semibold text-ink">Your cart is empty</h2>
          <Link to="/products" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-deep">Find a product</Link>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <section aria-labelledby="fulfilment-heading">
              <h2 id="fulfilment-heading" className="text-xl font-semibold text-ink">How would you like to get your order?</h2>
              <fieldset className="mt-4 grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Choose delivery or store pickup</legend>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${!isPickup ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white hover:border-ink/30'}`}>
                  <input type="radio" name="deliveryMethod" value="delivery" checked={!isPickup} onChange={() => setDeliveryMethod('delivery')} className="mt-1 accent-brand" />
                  <span>
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Truck size={16} aria-hidden="true" /> Home delivery</span>
                    <span className="mt-1 block text-sm text-ink/65">Delivered to your address.</span>
                  </span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${isPickup ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white hover:border-ink/30'}`}>
                  <input type="radio" name="deliveryMethod" value="pickup" checked={isPickup} onChange={() => setDeliveryMethod('pickup')} className="mt-1 accent-brand" />
                  <span>
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Store size={16} aria-hidden="true" /> Store pickup</span>
                    <span className="mt-1 block text-sm text-ink/65">Free. Collect from a store near you.</span>
                  </span>
                </label>
              </fieldset>
            </section>

            {!isPickup && (
            <section aria-labelledby="delivery-heading">
              <h2 id="delivery-heading" className="text-xl font-semibold text-ink">Delivery address</h2>
              <p className="mt-1 text-sm text-ink/65">Enter where you would like your order delivered.</p>
              <fieldset className="mt-4 space-y-3">
                <legend className="sr-only">Choose a delivery address</legend>
                {addresses.map((address) => {
                  const id = getAddressId(address);
                  return (
                    <label key={id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${activeAddressId === id ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white hover:border-ink/30'}`}>
                      <input type="radio" name="savedAddress" value={id} checked={activeAddressId === id} onChange={() => setSelectedAddressId(id)} className="mt-1 accent-brand" />
                      <span className="min-w-0 text-sm">
                        <span className="block font-semibold text-ink">{address.name}{address.isDefault ? ' · Default' : ''}</span>
                        <span className="mt-1 block leading-5 text-ink/65">{addressLabel(address)}</span>
                        <span className="mt-1 block text-ink/65">{address.phone}</span>
                      </span>
                    </label>
                  );
                })}
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-medium transition ${activeAddressId === 'new' ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white hover:border-ink/30'}`}>
                  <input type="radio" name="savedAddress" value="new" checked={activeAddressId === 'new'} onChange={() => setSelectedAddressId('new')} className="accent-brand" />
                  Use a new address
                </label>
              </fieldset>

              {activeAddressId === 'new' && (
                <div className="mt-5 grid gap-4 rounded-xl border border-ink/10 bg-surface p-4 sm:grid-cols-2 sm:p-5">
                  <label className="text-sm font-medium text-ink">
                    Full name
                    <input className={fieldClassName} name="name" autoComplete="name" minLength="2" maxLength="100" required value={newAddress.name} onChange={(event) => setNewAddress({ ...newAddress, name: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink">
                    Phone number
                    <input className={fieldClassName} name="phone" type="tel" inputMode="tel" autoComplete="tel" minLength="10" maxLength="30" required value={newAddress.phone} onChange={(event) => setNewAddress({ ...newAddress, phone: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink sm:col-span-2">
                    Address line 1
                    <input className={fieldClassName} name="line1" autoComplete="address-line1" minLength="3" maxLength="200" required value={newAddress.line1} onChange={(event) => setNewAddress({ ...newAddress, line1: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink sm:col-span-2">
                    Address line 2 <span className="font-normal text-ink/55">Optional</span>
                    <input className={fieldClassName} name="line2" autoComplete="address-line2" maxLength="200" value={newAddress.line2} onChange={(event) => setNewAddress({ ...newAddress, line2: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink">
                    City
                    <input className={fieldClassName} name="city" autoComplete="address-level2" minLength="2" maxLength="100" required value={newAddress.city} onChange={(event) => setNewAddress({ ...newAddress, city: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink">
                    State
                    <input className={fieldClassName} name="state" autoComplete="address-level1" minLength="2" maxLength="100" required value={newAddress.state} onChange={(event) => setNewAddress({ ...newAddress, state: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink">
                    PIN code
                    <input className={fieldClassName} name="postalCode" autoComplete="postal-code" inputMode="numeric" minLength="5" maxLength="20" required value={newAddress.postalCode} onChange={(event) => setNewAddress({ ...newAddress, postalCode: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink">
                    Country
                    <input className={fieldClassName} name="country" autoComplete="country-name" required value={newAddress.country} onChange={(event) => setNewAddress({ ...newAddress, country: event.target.value })} />
                  </label>
                  <label className="flex items-start gap-2 text-sm text-ink/75 sm:col-span-2">
                    <input type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)} className="mt-1 accent-brand" />
                    Save this address to my account for next time
                  </label>
                </div>
              )}
            </section>
            )}

            {isPickup && (
              <section aria-labelledby="pickup-heading">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="pickup-heading" className="text-xl font-semibold text-ink">Pickup store</h2>
                  <button type="button" onClick={openPicker} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                    <MapPin size={15} aria-hidden="true" /> Browse stores
                  </button>
                </div>
                <p className="mt-1 text-sm text-ink/65">We will prepare your order and let you know when it is ready to collect.</p>
                <fieldset className="mt-4 space-y-3">
                  <legend className="sr-only">Choose a pickup store</legend>
                  {pickupStores.length === 0 && (
                    <p className="rounded-xl border border-ink/10 bg-surface p-4 text-sm text-ink/70">No pickup stores are available right now. Choose home delivery or try again shortly.</p>
                  )}
                  {pickupStores.map((store) => (
                    <label key={store.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${pickupStoreId === store.id ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white hover:border-ink/30'}`}>
                      <input type="radio" name="pickupStore" value={store.id} checked={pickupStoreId === store.id} onChange={() => setPickupChoice(store.id)} className="mt-1 accent-brand" />
                      <span className="min-w-0 text-sm">
                        <span className="block font-semibold text-ink">{store.name}</span>
                        {store.address && <span className="mt-1 block leading-5 text-ink/65">{store.address}</span>}
                        {store.phone && <span className="mt-1 block text-ink/65">{store.phone}</span>}
                      </span>
                    </label>
                  ))}
                </fieldset>
                <div className="mt-5 grid gap-4 rounded-xl border border-ink/10 bg-surface p-4 sm:grid-cols-2 sm:p-5">
                  <label className="text-sm font-medium text-ink">
                    Collector&apos;s name
                    <input className={fieldClassName} name="pickupName" autoComplete="name" minLength="2" maxLength="100" required value={pickupContact.name} onChange={(event) => setPickupContact({ ...pickupContact, name: event.target.value })} />
                  </label>
                  <label className="text-sm font-medium text-ink">
                    Phone number
                    <input className={fieldClassName} name="pickupPhone" type="tel" inputMode="tel" autoComplete="tel" minLength="10" maxLength="30" required value={pickupContact.phone} onChange={(event) => setPickupContact({ ...pickupContact, phone: event.target.value })} />
                  </label>
                </div>
              </section>
            )}

            <section aria-labelledby="payment-heading">
              <h2 id="payment-heading" className="text-xl font-semibold text-ink">Payment method</h2>
              <fieldset className="mt-4 space-y-3">
                <legend className="sr-only">Choose a payment method</legend>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${paymentMethod === 'COD' ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white'}`}>
                  <input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="mt-1 accent-brand" />
                  <span><span className="block text-sm font-semibold text-ink">{isPickup ? 'Pay at the store' : 'Cash on delivery'}</span><span className="mt-1 block text-sm text-ink/65">{isPickup ? 'Pay when you collect your order.' : 'Pay when your order arrives.'}</span></span>
                </label>
                <label className={`flex gap-3 rounded-xl border p-4 ${RAZORPAY_KEY_CONFIGURED ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'} ${paymentMethod === 'RAZORPAY' ? 'border-brand bg-brand/5' : 'border-ink/15 bg-white'}`}>
                  <input type="radio" name="paymentMethod" value="RAZORPAY" disabled={!RAZORPAY_KEY_CONFIGURED} checked={paymentMethod === 'RAZORPAY'} onChange={() => setPaymentMethod('RAZORPAY')} className="mt-1 accent-brand" />
                  <span><span className="block text-sm font-semibold text-ink">Pay online with Razorpay</span><span className="mt-1 block text-sm text-ink/65">{RAZORPAY_KEY_CONFIGURED ? 'Cards, UPI and supported payment methods.' : 'Online payment is unavailable until VITE_RAZORPAY_KEY_ID is configured.'}</span></span>
                </label>
              </fieldset>
            </section>
          </div>

          <aside className="rounded-2xl border border-ink/10 bg-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-ink">Order summary</h2>
            <ul className="mt-4 divide-y divide-ink/10">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span className="min-w-0 text-ink/75">{item.name} <span className="text-ink/55">× {item.quantity}</span></span>
                  <span className="price shrink-0 font-medium tabular-nums">{formatINR(item.quantity * item.unitPricePaise)}</span>
                </li>
              ))}
            </ul>
            <label className="mt-4 block text-sm font-medium text-ink">
              Offer
              <select value={offerId} onChange={(event) => setOfferId(event.target.value)} className={fieldClassName}>
                <option value="">No offer</option>
                {(offersState.data ?? []).map((offer) => (
                  <option key={offer.id ?? offer._id} value={offer.id ?? offer._id}>{offer.name}</option>
                ))}
              </select>
            </label>
            {offersState.status === 'error' && <p className="mt-2 text-xs leading-5 text-ink/60">Offers could not be loaded. You can still place your order without one.</p>}
            <div className="mt-5 flex items-center justify-between gap-4 border-t border-ink/10 pt-4 text-sm">
              <span className="text-ink/70">Estimated subtotal</span>
              <span className="price font-semibold tabular-nums">{formatINR(subtotalPaise)}</span>
            </div>
            {isPickup && <p className="mt-2 text-xs font-medium text-success">Store pickup: no delivery charge.</p>}
            <p className="mt-2 text-xs leading-5 text-ink/60">Final total and stock are validated by the server when your order is placed.</p>
            {error && <p role="alert" className="mt-4 rounded-lg border border-brand/20 bg-brand/5 px-3 py-2.5 text-sm leading-5 text-brand-deep">{error}</p>}
            <button type="submit" disabled={isSubmitting || USE_MOCK} className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-55">
              {isSubmitting ? 'Placing order…' : <><LockKeyhole size={16} aria-hidden="true" /> Place order</>}
            </button>
            <p className="mt-3 text-center text-xs leading-5 text-ink/55">Your payment details are handled by the selected payment provider.</p>
          </aside>
        </form>
      )}
    </div>
  );
}
