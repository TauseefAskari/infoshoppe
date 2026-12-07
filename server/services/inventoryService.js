import Inventory from '../models/Inventory.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { HttpError } from '../utils/HttpError.js';
import { withTransaction } from '../utils/withTransaction.js';

export async function listInventory() {
  return Inventory.find().populate('product', 'name slug SKU isActive');
}

export async function listMovements() {
  return InventoryMovement.find()
    .populate('product', 'name slug SKU')
    .populate('admin', 'name email')
    .sort({ createdAt: -1 })
    .limit(200);
}

export async function getInventory(productId) {
  const inventory = await Inventory.findOne({ product: productId }).populate('product', 'name slug SKU');
  if (!inventory) throw new HttpError(404, 'Inventory record not found.');
  return inventory;
}

export async function adjustInventory(productId, { change, reason, lowStockThreshold }, adminId) {
  if (change === 0) throw new HttpError(400, 'Stock change cannot be zero.');
  return withTransaction(async (session) => {
    const update = { $inc: { totalStock: change } };
    if (lowStockThreshold !== undefined) update.$set = { lowStockThreshold };

    const inventory = await Inventory.findOneAndUpdate(
      {
        product: productId,
        $expr: { $gte: [{ $add: ['$totalStock', change] }, '$reservedStock'] },
      },
      update,
      { returnDocument: 'after', runValidators: true, session },
    );
    if (!inventory) {
      const exists = await Inventory.exists({ product: productId }).session(session);
      if (!exists) throw new HttpError(404, 'Inventory record not found.');
      throw new HttpError(400, 'Stock cannot be lower than reserved stock.');
    }

    const newQuantity = inventory.totalStock;
    const movement = new InventoryMovement({
      product: productId,
      previousQuantity: newQuantity - change,
      changedQuantity: change,
      newQuantity,
      reason,
      type: 'adjustment',
      admin: adminId,
    });
    await movement.save({ session });
    return inventory;
  });
}
