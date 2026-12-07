import { Router } from 'express';
import { z } from 'zod';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

const router = Router();
const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(30),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(5).max(20),
  country: z.string().trim().min(2).max(100).default('India'),
  isDefault: z.boolean().default(false),
});

router.post('/register',
  validateRequest({ body: registerSchema }),
  authController.register,
);
router.post('/login',
  validateRequest({ body: loginSchema }),
  authController.login,
);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);
router.patch('/me',
  authenticate,
  validateRequest({ body: z.object({ name: z.string().trim().min(2).max(100).optional(), phone: z.string().trim().max(30).optional() }).strict() }),
  authController.updateMe,
);
router.post('/me/addresses', authenticate, validateRequest({ body: addressSchema }), authController.addAddress);
router.patch('/me/addresses/:addressId',
  authenticate,
  validateRequest({ body: addressSchema.partial() }),
  authController.updateAddress,
);
router.delete('/me/addresses/:addressId', authenticate, authController.removeAddress);

export default router;
