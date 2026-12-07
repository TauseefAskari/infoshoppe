import { Router } from 'express';
import { z } from 'zod';
import * as cartController from '../controllers/cartController.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
router.use(authenticate);

router.get('/', cartController.get);
router.post('/items',
  validateRequest({
    body: z.object({
      productId: z.string().min(1),
      quantity: z.coerce.number().int().positive().max(100).default(1),
    }),
  }),
  cartController.add,
);
router.patch('/items/:productId',
  validateRequest({ body: z.object({ quantity: z.coerce.number().int().positive().max(100) }) }),
  cartController.update,
);
router.delete('/items/:productId', cartController.remove);

export default router;
