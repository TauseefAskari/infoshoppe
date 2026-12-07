import * as adminService from '../services/adminService.js';
import {
  createOfferImageUploadSignature,
  createProductImageUploadSignature,
  createStoreImageUploadSignature,
} from '../services/uploadService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { sendCsv } from '../utils/csv.js';

export async function dashboard(_req, res) {
  return sendSuccess(res, 'Dashboard metrics retrieved.', await adminService.getDashboard());
}

export async function customers(req, res) {
  return sendSuccess(res, 'Customers retrieved.', await adminService.listCustomers(req.query.search));
}

export async function customerDetails(req, res) {
  return sendSuccess(res, 'Customer details retrieved.', await adminService.getCustomerDetails(req.params.id));
}

export async function setCustomerStatus(req, res) {
  return sendSuccess(res, 'Customer status updated.', await adminService.setCustomerStatus(req.params.id, req.validated.body.isActive));
}

export async function salesReport(req, res) {
  const data = await adminService.getSalesReport(req.query);
  if (req.query.format === 'csv') {
    return sendCsv(res, 'sales-report.csv', [
      { label: 'Date', value: (row) => row._id },
      { label: 'Revenue (paise)', value: (row) => row.revenuePaise },
      { label: 'Paid orders', value: (row) => row.orders },
    ], data);
  }
  return sendSuccess(res, 'Sales report retrieved.', data);
}

export async function ordersReport(req, res) {
  const data = await adminService.getOrdersReport(req.query);
  if (req.query.format === 'csv') {
    return sendCsv(res, 'orders-report.csv', [
      { label: 'Fulfilment status', value: (row) => row._id.fulfilmentStatus },
      { label: 'Payment method', value: (row) => row._id.paymentMethod },
      { label: 'Payment status', value: (row) => row._id.paymentStatus },
      { label: 'Orders', value: (row) => row.count },
      { label: 'Total (paise)', value: (row) => row.totalPaise },
    ], data);
  }
  return sendSuccess(res, 'Orders report retrieved.', data);
}

export async function productsReport(req, res) {
  const data = await adminService.getProductsReport(req.query);
  if (req.query.format === 'csv') {
    return sendCsv(res, 'products-report.csv', [
      { label: 'Product ID', value: (row) => row._id },
      { label: 'Name', value: (row) => row.name },
      { label: 'SKU', value: (row) => row.SKU },
      { label: 'Units sold', value: (row) => row.unitsSold },
      { label: 'Revenue (paise)', value: (row) => row.revenuePaise },
    ], data);
  }
  return sendSuccess(res, 'Products report retrieved.', data);
}

export async function inventoryReport(req, res) {
  const data = await adminService.getInventoryReport();
  if (req.query.format === 'csv') {
    return sendCsv(res, 'inventory-report.csv', [
      { label: 'Product ID', value: (row) => row.product?._id },
      { label: 'Product name', value: (row) => row.product?.name },
      { label: 'SKU', value: (row) => row.product?.SKU },
      { label: 'Total stock', value: (row) => row.totalStock },
      { label: 'Reserved stock', value: (row) => row.reservedStock },
      { label: 'Available stock', value: (row) => row.totalStock - row.reservedStock },
      { label: 'Low stock threshold', value: (row) => row.lowStockThreshold },
    ], data);
  }
  return sendSuccess(res, 'Inventory report retrieved.', data);
}

export function uploadSignature(_req, res) {
  return sendSuccess(res, 'Cloudinary upload signature created.', createProductImageUploadSignature());
}

export function storeUploadSignature(_req, res) {
  return sendSuccess(res, 'Store image upload signature created.', createStoreImageUploadSignature());
}

export function offerUploadSignature(_req, res) {
  return sendSuccess(res, 'Cloudinary upload signature created.', createOfferImageUploadSignature());
}
