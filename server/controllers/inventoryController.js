import * as inventoryService from '../services/inventoryService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(_req, res) {
  return sendSuccess(res, 'Inventory retrieved.', await inventoryService.listInventory());
}

export async function movements(_req, res) {
  return sendSuccess(res, 'Inventory movements retrieved.', await inventoryService.listMovements());
}

export async function get(req, res) {
  return sendSuccess(res, 'Inventory retrieved.', await inventoryService.getInventory(req.params.productId));
}

export async function adjust(req, res) {
  const data = await inventoryService.adjustInventory(req.params.productId, req.validated.body, req.user._id);
  return sendSuccess(res, 'Inventory adjusted.', data);
}
