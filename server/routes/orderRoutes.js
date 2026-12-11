import { Router } from 'express';
import { z } from 'zod';
import * as orderController from '../controllers/orderController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
// Contact name and phone are always required. The postal address is only required for
// home delivery (checked in the body refinement below); store pickup needs a pickup store instead.
const addressSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().min(10),
  line1: z.string().trim().default(''),
  line2: z.string().trim().optional().default(''),
  city: z.string().trim().default(''),
  state: z.string().trim().default(''),
  postalCode: z.string().trim().default(''),
  country: z.string().trim().default('India'),
});
const MIN_DELIVERY_FIELD_LENGTH = { line1: 3, city: 2, state: 2, postalCode: 5 };
const createOrderBodySchema = z.object({
  address: addressSchema,
  deliveryMethod: z.enum(['delivery', 'pickup']).default('delivery'),
  pickupStoreId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid pickup store.').optional(),
  paymentMethod: z.enum(['COD', 'RAZORPAY']),
  offerId: z.string().min(1).optional(),
}).superRefine((body, ctx) => {
  if (body.deliveryMethod === 'pickup') {
    if (!body.pickupStoreId) {
      ctx.addIssue({ code: 'custom', path: ['pickupStoreId'], message: 'Choose a pickup store.' });
    }
    return;
  }
  for (const [field, min] of Object.entries(MIN_DELIVERY_FIELD_LENGTH)) {
    if (body.address[field].length < min) {
      ctx.addIssue({ code: 'custom', path: ['address', field], message: `Enter a valid ${field}.` });
    }
  }
});
const admin = [authenticate, authorize('admin')];

router.post('/',
  authenticate,
  validateRequest({ body: createOrderBodySchema }),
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
