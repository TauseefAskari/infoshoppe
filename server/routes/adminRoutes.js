import { Router } from 'express';
import { z } from 'zod';
import * as adminController from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validateRequest.js';
import * as catalogController from '../controllers/catalogController.js';
import * as managementController from '../controllers/managementController.js';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get('/dashboard', adminController.dashboard);
router.post('/uploads/signature', adminController.uploadSignature);
router.get('/uploads/store-signature', adminController.storeUploadSignature);
router.get('/products', catalogController.listAdminProducts);
router.get('/categories', catalogController.listAdminCategories);
router.get('/offers', managementController.allOffers);
router.get('/offer-slides', managementController.allOfferSlides);
router.post('/uploads/offer-signature', adminController.offerUploadSignature);
router.get('/stores', managementController.allStores);
router.get('/customers', adminController.customers);
router.get('/customers/:id', adminController.customerDetails);
router.patch(
  '/customers/:id/status',
  validateRequest({ body: z.object({ isActive: z.boolean() }) }),
  adminController.setCustomerStatus,
);
router.get('/reports/sales', adminController.salesReport);
router.get('/reports/orders', adminController.ordersReport);
router.get('/reports/products', adminController.productsReport);
router.get('/reports/inventory', adminController.inventoryReport);

export default router;
