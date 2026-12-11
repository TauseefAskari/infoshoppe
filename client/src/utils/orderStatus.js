const LABELS = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  ready: 'Ready',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const PICKUP_LABELS = {
  ready: 'Ready for pickup',
  delivered: 'Collected',
};

export const FULFILMENT_STATUSES = Object.keys(LABELS);

/** Human label for a fulfilment status. Pickup orders are collected, not shipped. */
export function fulfilmentLabel(status, deliveryMethod) {
  if (deliveryMethod === 'pickup' && PICKUP_LABELS[status]) return PICKUP_LABELS[status];
  return LABELS[status] ?? String(status ?? 'Unknown');
}

/** Statuses an admin can choose for an order. Pickup orders skip "shipped". */
export function selectableStatuses(deliveryMethod) {
  return deliveryMethod === 'pickup'
    ? FULFILMENT_STATUSES.filter((status) => status !== 'shipped')
    : FULFILMENT_STATUSES;
}

/** The single most likely next action for an order, for one-click progress. */
export function nextFulfilmentStep(order) {
  const isPickup = order?.deliveryMethod === 'pickup';
  switch (order?.fulfilmentStatus) {
    case 'placed': return { status: 'confirmed', label: 'Confirm order' };
    case 'confirmed': return { status: 'processing', label: 'Start processing' };
    case 'processing': return { status: 'ready', label: isPickup ? 'Mark ready for pickup' : 'Mark ready' };
    case 'ready': return isPickup
      ? { status: 'delivered', label: 'Mark collected' }
      : { status: 'shipped', label: 'Mark shipped' };
    case 'shipped': return { status: 'delivered', label: 'Mark delivered' };
    default: return null;
  }
}
