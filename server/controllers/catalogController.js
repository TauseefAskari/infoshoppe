import { sendSuccess } from '../utils/apiResponse.js';
import * as catalogService from '../services/catalogService.js';

export async function listCategories(_req, res) {
  return sendSuccess(res, 'Categories retrieved.', await catalogService.listCategories());
}

export async function listAdminCategories(_req, res) {
  return sendSuccess(res, 'Categories retrieved.', await catalogService.listCategoriesWithCounts());
}

export async function createCategory(req, res) {
  return sendSuccess(res, 'Category created.', await catalogService.createCategory(req.validated.body), { status: 201 });
}

export async function updateCategory(req, res) {
  return sendSuccess(res, 'Category updated.', await catalogService.updateCategory(req.params.id, req.validated.body));
}

export async function deactivateCategory(req, res) {
  return sendSuccess(res, 'Category deactivated.', await catalogService.deactivateCategory(req.params.id));
}

export async function listProducts(req, res) {
  const result = await catalogService.listProducts(req.query);
  return sendSuccess(res, 'Products retrieved.', result.items, { meta: result.meta });
}

export async function listAdminProducts(req, res) {
  const result = await catalogService.listProducts(req.query, { includeInactive: true });
  return sendSuccess(res, 'Products retrieved.', result.items, { meta: result.meta });
}

export async function getProduct(req, res) {
  return sendSuccess(res, 'Product retrieved.', await catalogService.getProduct(req.params.slug));
}

export async function createProduct(req, res) {
  return sendSuccess(res, 'Product created.', await catalogService.createProduct(req.validated.body), { status: 201 });
}

export async function updateProduct(req, res) {
  return sendSuccess(res, 'Product updated.', await catalogService.updateProduct(req.params.id, req.validated.body));
}

export async function archiveProduct(req, res) {
  return sendSuccess(res, 'Product archived.', await catalogService.archiveProduct(req.params.id));
}
