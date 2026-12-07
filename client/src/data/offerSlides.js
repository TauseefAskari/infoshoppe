import { products } from './products';
import { stockImage } from './images';

export const offerSlides = [
  {
    id: 'slide-001',
    imageUrl: stockImage('laptop', 1600).url,
    imageAlt: 'Laptop offer',
    product: { slug: products[0].slug, name: products[0].name },
    sortOrder: 0,
    isActive: true,
  },
  {
    id: 'slide-002',
    imageUrl: stockImage('desktop', 1600).url,
    imageAlt: 'Desktop offer',
    product: { slug: products[1].slug, name: products[1].name },
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'slide-003',
    imageUrl: stockImage('monitor', 1600).url,
    imageAlt: 'Monitor offer',
    product: { slug: products[3].slug, name: products[3].name },
    sortOrder: 2,
    isActive: true,
  },
];
