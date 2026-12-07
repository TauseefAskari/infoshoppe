import { Router } from 'express';
import { z } from 'zod';
import * as orderController from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const addressSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().min(10),
  line1: z.string().trim().min(3),
  line2: z.string().trim().optional().default(''),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  postalCode: z.string().trim().min(5),
  country: z.string().trim().default('India'),
});
const admin = [authenticate, authorize('admin')];

router.post('/',
  authenticate,
  validateRequest({
    body: z.object({
      address: addressSchema,
      deliveryMethod: z.enum(['delivery', 'pickup']).default('delivery'),
      paymentMethod: z.enum(['COD', 'RAZORPAY']),
      offerId: z.string().min(1).optional(),
    }),
  }),
  orderController.create,
);
router.get('/my', authenticate, orderController.listMine);
router.post('/:id/cancel', authenticate, orderController.cancelMine);
router.get('/admin/orders', ...admin, orderController.listAdmin);
router.get('/admin/orders/:id', ...admin, orderController.getAdmin);
router.patch('/admin/orders/:id/status',
  ...admin,
  validateRequest({
    body: z.object({
      fulfilmentStatus: z.enum(['placed', 'confirmed', 'processing', 'ready', 'shipped', 'delivered', 'cancelled']),
      paymentStatus: z.literal('paid').optional(),
      note: z.string().trim().max(500).optional(),
    }),
  }),
  orderController.updateStatus,
);
router.get('/:id', authenticate, orderController.getMine);

export default router;
