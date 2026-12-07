import * as managementService from '../services/managementService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function offers(_req, res) {
  return sendSuccess(res, 'Active offers retrieved.', await managementService.listActiveOffers());
}

export async function stores(_req, res) {
  return sendSuccess(res, 'Active stores retrieved.', await managementService.listActiveStores());
}

export async function allOffers(_req, res) {
  return sendSuccess(res, 'Offers retrieved.', await managementService.listAllOffers());
}

export async function offerSlides(_req, res) {
  return sendSuccess(res, 'Active offer slides retrieved.', await managementService.listActiveOfferSlides());
}

export async function allOfferSlides(_req, res) {
  return sendSuccess(res, 'Offer slides retrieved.', await managementService.listAllOfferSlides());
}

export async function allStores(_req, res) {
  return sendSuccess(res, 'Stores retrieved.', await managementService.listAllStores());
}

export async function createOffer(req, res) {
  return sendSuccess(res, 'Offer created.', await managementService.createOffer(req.validated.body), { status: 201 });
}

export async function updateOffer(req, res) {
  return sendSuccess(res, 'Offer updated.', await managementService.updateOffer(req.params.id, req.validated.body));
}

export async function deactivateOffer(req, res) {
  return sendSuccess(res, 'Offer deactivated.', await managementService.deactivateOffer(req.params.id));
}

export async function createOfferSlide(req, res) {
  return sendSuccess(res, 'Offer slide created.', await managementService.createOfferSlide(req.validated.body), { status: 201 });
}

export async function updateOfferSlide(req, res) {
  return sendSuccess(res, 'Offer slide updated.', await managementService.updateOfferSlide(req.params.id, req.validated.body));
}

export async function deleteOfferSlide(req, res) {
  return sendSuccess(res, 'Offer slide deleted.', await managementService.deleteOfferSlide(req.params.id));
}

export async function createStore(req, res) {
  return sendSuccess(res, 'Store created.', await managementService.createStore(req.validated.body), { status: 201 });
}

export async function updateStore(req, res) {
  return sendSuccess(res, 'Store updated.', await managementService.updateStore(req.params.id, req.validated.body));
}
