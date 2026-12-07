import { stockImage } from './images';

// Mirrors the Category schema: name, slug, image, sortOrder, isActive.
export const categories = [
  { id: 'cat-laptops', name: 'Laptops', slug: 'laptops', sortOrder: 1, isActive: true, image: stockImage('laptops', 600) },
  { id: 'cat-desktops', name: 'Desktops', slug: 'desktops', sortOrder: 2, isActive: true, image: stockImage('desktops', 600) },
  { id: 'cat-components', name: 'Components', slug: 'components', sortOrder: 3, isActive: true, image: stockImage('components', 600) },
  { id: 'cat-monitors', name: 'Monitors', slug: 'monitors', sortOrder: 4, isActive: true, image: stockImage('monitors', 600) },
  { id: 'cat-printers', name: 'Printers', slug: 'printers', sortOrder: 5, isActive: true, image: stockImage('printers', 600) },
  { id: 'cat-networking', name: 'Networking', slug: 'networking', sortOrder: 6, isActive: true, image: stockImage('networking', 600) },
  { id: 'cat-accessories', name: 'Accessories', slug: 'accessories', sortOrder: 7, isActive: true, image: stockImage('accessories', 600) },
];
