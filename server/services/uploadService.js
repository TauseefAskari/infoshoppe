import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

export function createImageUploadSignature(folder, now = Date.now()) {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new HttpError(503, 'Cloudinary is not configured.');
  }
  const timestamp = Math.floor(now / 1000);
  const parameters = { folder, timestamp };
  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    timestamp,
    folder,
    signature: signCloudinaryParameters(parameters, env.CLOUDINARY_API_SECRET),
  };
}

export function createProductImageUploadSignature(now = Date.now()) {
  return createImageUploadSignature('info-shoppee/products', now);
}

export function createOfferImageUploadSignature(now = Date.now()) {
  return createImageUploadSignature('info-shoppee/offer-banners', now);
}

export function createStoreImageUploadSignature(now = Date.now()) {
  return createImageUploadSignature('info-shoppee/store-images', now);
}

export function signCloudinaryParameters(parameters, apiSecret) {
  const toSign = Object.keys(parameters)
    .sort()
    .map((key) => `${key}=${parameters[key]}`)
    .join('&');
  return crypto.createHash('sha1')
    .update(`${toSign}${apiSecret}`)
    .digest('hex');
}
