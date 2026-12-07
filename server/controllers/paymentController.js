import * as paymentService from '../services/paymentService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getForOrder(req, res) {
  const data = await paymentService.getRazorpayPaymentForOrder(req.user._id, req.params.orderId);
  return sendSuccess(res, 'Payment details retrieved.', data);
}

export async function verify(req, res) {
  const data = await paymentService.verifyRazorpayPayment(req.user._id, req.validated.body);
  return sendSuccess(res, 'Payment verified.', data);
}

export async function webhook(req, res) {
  const result = await paymentService.processRazorpayWebhook(
    req.rawBody,
    req.headers['x-razorpay-signature'],
    req.headers['x-razorpay-event-id'],
  );
  return sendSuccess(res, result.message, null);
}
