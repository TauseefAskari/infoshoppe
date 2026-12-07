import { categories } from '../data/categories';
import { products } from '../data/products';
import { apiGet } from './api';
import { USE_MOCK, mockResponse } from './config';

export function normalizeCategory(category) {
  const id = String(category?.id ?? category?._id ?? '');
  return {
    ...category,
    id,
    image: typeof category?.image === 'string'
      ? (category.image ? { url: category.image, alt: category.name ?? '' } : null)
      : category?.image ?? null,
  };
}

export function normalizeProduct(product) {
  const categoryDetails = product.category && typeof product.category === 'object'
    ? normalizeCategory(product.category)
    : null;

  return {
    ...product,
    id: String(product.id ?? product._id ?? ''),
    category: categoryDetails?.slug ?? product.category,
    categoryDetails,
  };
}

/** GET /categories: public, active categories ordered by sortOrder. */
export async function getCategories() {
  if (USE_MOCK) {
    return mockResponse(categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder));
  }
  const { data } = await apiGet('/categories');
  return data.map(normalizeCategory);
}

/** GET /products?featured=true: public, active featured products. */
export async function getFeaturedProducts({ limit = 8 } = {}) {
  if (USE_MOCK) {
    return mockResponse(products.filter((p) => p.isActive && p.isFeatured).slice(0, limit).map(normalizeProduct));
  }
  const { data } = await apiGet('/products', { params: { featured: true, limit } });
  return data.map(normalizeProduct);
}

export async function getProducts({ search = '', category = '', page = 1, limit = 12 } = {}) {
  if (USE_MOCK) {
    const searchTerm = search.trim().toLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory = !category || product.category === category;
      const matchesSearch = !searchTerm
        || `${product.name} ${product.brand} ${product.sku}`.toLowerCase().includes(searchTerm);
      return product.isActive && matchesCategory && matchesSearch;
    });
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit).map(normalizeProduct);
    return mockResponse({
      items,
      meta: { page, limit, total: filtered.length, totalPages: Math.ceil(filtered.length / limit) },
    });
  }

  const { data, meta } = await apiGet('/products', {
    params: { search, category, page, limit },
  });
  return { items: data.map(normalizeProduct), meta };
}

export async function getProductBySlug(slug) {
  if (USE_MOCK) {
    const product = products.find((entry) => entry.slug === slug && entry.isActive);
    if (!product) throw new Error('Product not found.');
    return mockResponse(normalizeProduct(product));
  }

  const { data } = await apiGet(`/products/${encodeURIComponent(slug)}`);
  return normalizeProduct(data);
}
