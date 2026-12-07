import { Router } from 'express';
import { z } from 'zod';
import * as paymentController from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.get('/razorpay/orders/:orderId',
  authenticate,
  paymentController.getForOrder,
);
router.post('/razorpay/verify',
  authenticate,
  validateRequest({
    body: z.object({
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    }),
  }),
  paymentController.verify,
);
router.post('/razorpay/webhook', paymentController.webhook);

export default router;
