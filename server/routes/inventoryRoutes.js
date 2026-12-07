import { Router } from 'express';
import { z } from 'zod';
import * as inventoryController from '../controllers/inventoryController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const admin = [authenticate, authorize('admin')];

router.use(...admin);
router.get('/', inventoryController.list);
router.get('/movements', inventoryController.movements);
router.get('/:productId', inventoryController.get);
router.patch('/:productId/adjust',
  validateRequest({
    body: z.object({
      change: z.coerce.number().int(),
      reason: z.string().trim().min(3).max(500),
      lowStockThreshold: z.coerce.number().int().min(0).optional(),
    }),
  }),
  inventoryController.adjust,
);

export default router;
