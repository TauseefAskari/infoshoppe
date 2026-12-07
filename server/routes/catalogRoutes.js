import { Router } from 'express';
import { z } from 'zod';
import * as catalogController from '../controllers/catalogController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const slugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: slugSchema,
  description: z.string().trim().max(1000).default(''),
  image: z.string().trim().url().or(z.literal('')).default(''),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});
const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: slugSchema,
  SKU: z.string().trim().min(1).max(100),
  brand: z.string().trim().min(1).max(100),
  category: z.string().min(1),
  description: z.string().trim().min(1).max(5000),
  specifications: z.record(z.string(), z.unknown()).default({}),
  images: z.array(z.object({ url: z.string().url(), alt: z.string().default('') })).default([]),
  pricePaise: z.coerce.number().int().nonnegative(),
  salePricePaise: z.coerce.number().int().nonnegative().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});
const admin = [authenticate, authorize('admin')];

router.get('/categories', catalogController.listCategories);
router.post('/categories', ...admin, validateRequest({ body: categorySchema }), catalogController.createCategory);
router.patch('/categories/:id', ...admin, validateRequest({ body: categorySchema.partial() }), catalogController.updateCategory);
router.delete('/categories/:id', ...admin, catalogController.deactivateCategory);

router.get('/products', catalogController.listProducts);
router.get('/products/:slug', catalogController.getProduct);
router.post('/products', ...admin, validateRequest({ body: productSchema }), catalogController.createProduct);
router.patch('/products/:id', ...admin, validateRequest({ body: productSchema.partial() }), catalogController.updateProduct);
router.delete('/products/:id', ...admin, catalogController.archiveProduct);

export default router;
