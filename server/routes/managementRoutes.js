import { Router } from 'express';
import { z } from 'zod';
import * as managementController from '../controllers/managementController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const admin = [authenticate, authorize('admin')];

const offerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  type: z.enum(['percentage', 'fixed']),
  valuePaiseOrPercent: z.coerce.number().positive(),
  startAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  imageUrl: z.string().trim().url().max(2048),
  imageAlt: z.string().trim().min(1).max(200),
  displayCategory: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid offer category.'),
  products: z.array(z.string()).default([]),
  categories: z.array(z.string()).default([]),
  minimumPurchasePaise: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
}).refine((value) => value.expiresAt > value.startAt, {
  message: 'Expiry must be after start date.',
  path: ['expiresAt'],
}).refine((value) => value.type !== 'percentage' || value.valuePaiseOrPercent <= 100, {
  message: 'Percentage cannot exceed 100.',
  path: ['valuePaiseOrPercent'],
});
const offerUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  type: z.enum(['percentage', 'fixed']).optional(),
  valuePaiseOrPercent: z.coerce.number().positive().optional(),
  startAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional(),
  imageUrl: z.union([z.string().trim().url().max(2048), z.literal('')]).optional(),
  imageAlt: z.string().trim().min(1).max(200).optional(),
  displayCategory: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid offer category.').optional(),
  products: z.array(z.string()).optional(),
  categories: z.array(z.string()).optional(),
  minimumPurchasePaise: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
}).refine((value) => !value.startAt || !value.expiresAt || value.expiresAt > value.startAt, {
  message: 'Expiry must be after start date.',
  path: ['expiresAt'],
}).refine((value) => value.type !== 'percentage' || value.valuePaiseOrPercent === undefined || value.valuePaiseOrPercent <= 100, {
  message: 'Percentage cannot exceed 100.',
  path: ['valuePaiseOrPercent'],
});
const offerSlideSchema = z.object({
  imageUrl: z.string().trim().url().max(2048),
  imageAlt: z.string().trim().min(1).max(200),
  product: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid product.'),
  sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
  isActive: z.boolean().default(true),
});
const offerSlideUpdateSchema = offerSlideSchema.partial();

const storeSchema = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(2).max(20).toUpperCase(),
  address: z.object({
    line1: z.string().trim().min(3),
    city: z.string().trim().min(2),
    state: z.string().trim().min(2),
    postalCode: z.string().trim().min(5),
    country: z.string().trim().default('India'),
  }),
  imageUrl: z.string().trim().url().max(2048).optional(),
  imageAlt: z.string().trim().max(200).optional(),
  contactNumber: z.string().trim().optional(),
  email: z.string().trim().email().optional(),
  managerName: z.string().trim().optional(),
  isActive: z.boolean().default(true),
});

router.get('/offers', managementController.offers);
router.post('/offers', ...admin, validateRequest({ body: offerSchema }), managementController.createOffer);
router.patch('/offers/:id', ...admin, validateRequest({ body: offerUpdateSchema }), managementController.updateOffer);
router.delete('/offers/:id', ...admin, managementController.deactivateOffer);

router.get('/offer-slides', managementController.offerSlides);
router.post('/offer-slides', ...admin, validateRequest({ body: offerSlideSchema }), managementController.createOfferSlide);
router.patch('/offer-slides/:id', ...admin, validateRequest({ body: offerSlideUpdateSchema }), managementController.updateOfferSlide);
router.delete('/offer-slides/:id', ...admin, managementController.deleteOfferSlide);

router.get('/stores', managementController.stores);
router.post('/stores', ...admin, validateRequest({ body: storeSchema }), managementController.createStore);
router.patch('/stores/:id', ...admin, validateRequest({ body: storeSchema.partial() }), managementController.updateStore);

export default router;
