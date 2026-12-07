import * as cartService from '../services/cartService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function get(req, res) {
  return sendSuccess(res, 'Cart retrieved.', await cartService.getCart(req.user._id));
}

export async function add(req, res) {
  const data = await cartService.addItem(req.user._id, req.validated.body);
  return sendSuccess(res, 'Cart updated.', data, { status: 201 });
}

export async function update(req, res) {
  const data = await cartService.updateItem(req.user._id, req.params.productId, req.validated.body.quantity);
  return sendSuccess(res, 'Cart updated.', data);
}

export async function remove(req, res) {
  const data = await cartService.removeItem(req.user._id, req.params.productId);
  return sendSuccess(res, 'Cart item removed.', data);
}
