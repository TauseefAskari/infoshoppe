import Inventory from '../models/Inventory.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { HttpError } from '../utils/HttpError.js';
import { withTransaction } from '../utils/withTransaction.js';

export async function reserveStock(productId, quantity, orderNumber, session) {
  const reserve = async (activeSession) => {
    const inventory = await Inventory.findOneAndUpdate(
      {
        product: productId,
        $expr: { $gte: [{ $subtract: ['$totalStock', '$reservedStock'] }, quantity] },
      },
      { $inc: { reservedStock: quantity } },
      { returnDocument: 'after', session: activeSession },
    );
    if (!inventory) return null;
    const movement = new InventoryMovement({
      product: productId,
      previousQuantity: inventory.totalStock - inventory.reservedStock + quantity,
      changedQuantity: -quantity,
      newQuantity: inventory.totalStock - inventory.reservedStock,
      reason: `Reserved for order ${orderNumber}`,
      type: 'reservation',
    });
    await movement.save({ session: activeSession });
    return inventory;
  };

  return session ? reserve(session) : withTransaction(reserve);
}

export async function releaseStock(productId, quantity, reason, adminId, session) {
  const release = async (activeSession) => {
    const inventory = await Inventory.findOneAndUpdate(
      { product: productId, reservedStock: { $gte: quantity } },
      { $inc: { reservedStock: -quantity } },
      { returnDocument: 'after', session: activeSession },
    );
    if (!inventory) throw new HttpError(409, 'Could not release order stock reservation.');
    const movement = new InventoryMovement({
      product: productId,
      previousQuantity: inventory.totalStock - inventory.reservedStock - quantity,
      changedQuantity: quantity,
      newQuantity: inventory.totalStock - inventory.reservedStock,
      reason,
      type: 'release',
      ...(adminId ? { admin: adminId } : {}),
    });
    await movement.save({ session: activeSession });
    return inventory;
  };

  return session ? release(session) : withTransaction(release);
}

export async function finalizeStockSale(productId, quantity, reason, adminId, session) {
  const inventory = await Inventory.findOneAndUpdate(
    {
      product: productId,
      reservedStock: { $gte: quantity },
      totalStock: { $gte: quantity },
    },
    { $inc: { reservedStock: -quantity, totalStock: -quantity } },
    { returnDocument: 'after', ...(session ? { session } : {}) },
  );
  if (!inventory) throw new HttpError(409, 'Could not finalize order inventory.');
  const movement = new InventoryMovement({
    product: productId,
    previousQuantity: inventory.totalStock + quantity,
    changedQuantity: -quantity,
    newQuantity: inventory.totalStock,
    reason,
    type: 'sale',
    admin: adminId,
  });
  await movement.save(session ? { session } : undefined);
  return inventory;
}

export async function releaseOrderReservations(order, reason, adminId, session) {
  for (const item of order.items) {
    await releaseStock(item.product, item.quantity, reason, adminId, session);
  }
}

export async function finalizeOrderInventory(order, adminId, session) {
  for (const item of order.items) {
    await finalizeStockSale(
      item.product,
      item.quantity,
      `Finalized sale for order ${order.orderNumber}`,
      adminId,
      session,
    );
  }
}
