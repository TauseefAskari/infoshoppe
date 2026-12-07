import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import OfferSlide from '../models/OfferSlide.js';

test('offer slides require a product destination and descriptive image', async () => {
  const slide = new OfferSlide({
    imageUrl: 'https://images.example.test/banner.jpg',
    imageAlt: 'Laptop banner',
    product: new mongoose.Types.ObjectId(),
  });

  await slide.validate();
  assert.equal(slide.sortOrder, 0);
  assert.equal(slide.isActive, true);

  await assert.rejects(
    new OfferSlide({ imageUrl: 'https://images.example.test/banner.jpg' }).validate(),
    { name: 'ValidationError' },
  );
});
