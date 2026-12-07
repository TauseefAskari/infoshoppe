import * as orderService from '../services/orderService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function create(req, res) {
  return sendSuccess(res, 'Order created.', await orderService.createOrder(req.user._id, req.validated.body), { status: 201 });
}

export async function listMine(req, res) {
  return sendSuccess(res, 'Orders retrieved.', await orderService.listCustomerOrders(req.user._id));
}

export async function getMine(req, res) {
  return sendSuccess(res, 'Order retrieved.', await orderService.getOrderForUser(req.params.id, req.user));
}

export async function cancelMine(req, res) {
  return sendSuccess(res, 'Order cancelled.', await orderService.cancelCustomerOrder(req.params.id, req.user._id));
}

export async function listAdmin(req, res) {
  return sendSuccess(res, 'Admin orders retrieved.', await orderService.listAdminOrders(req.query));
}

export async function getAdmin(req, res) {
  return sendSuccess(res, 'Admin order retrieved.', await orderService.getAdminOrder(req.params.id));
}

export async function updateStatus(req, res) {
  return sendSuccess(res, 'Order status updated.', await orderService.updateOrderStatus(req.params.id, req.validated.body, req.user._id));
}
