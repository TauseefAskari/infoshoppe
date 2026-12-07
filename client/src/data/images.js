// Stock photography (Pexels licence: free for commercial use, no attribution required).
// Every image on the homepage is addressed by Pexels photo id here, so swapping the
// stock set for Cloudinary product images later only means changing this file / the API.
const PEXELS_CDN = 'https://images.pexels.com/photos';

export function pexelsUrl(id, width = 800) {
  return `${PEXELS_CDN}/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}

export const stockImages = {
  hero: { id: 1263558, alt: 'Laptop on a wooden desk' },
  store: { id: 36285541, alt: 'Interior of a modern technology store' },

  // Category tiles
  laptops: { id: 574073, alt: 'Open laptop with its screen on' },
  desktops: { id: 13620267, alt: 'Desktop monitor and keyboard on a desk' },
  components: { id: 16647936, alt: 'Close-up of a computer motherboard' },
  monitors: { id: 18304033, alt: 'Two monitors on a desk' },
  printers: { id: 3201783, alt: 'Person using a printer' },
  networking: { id: 2881224, alt: 'Ethernet cables plugged into a network switch' },
  accessories: { id: 3945667, alt: 'Black wireless headphones' },

  // Products
  laptop: { id: 18096280, alt: 'Laptop on a desk' },
  desktop: { id: 15372903, alt: 'Computer setup with a large monitor' },
  gpu: { id: 8622911, alt: 'Close-up of a graphics card' },
  monitor: { id: 1714208, alt: 'Flat screen computer monitor' },
  keyboardMouse: { id: 19304049, alt: 'Wireless mouse and mechanical keyboard on a desk' },
  router: { id: 4218546, alt: 'Wi-Fi router' },
  printer: { id: 17536002, alt: 'Photo printer' },
  ssd: { id: 13595075, alt: 'Portable external SSD' },
};

/** Build the image object shape used by the Product schema: { url, alt } */
export function stockImage(key, width = 800) {
  const { id, alt } = stockImages[key];
  return { url: pexelsUrl(id, width), alt };
}

export const heroSlides = ['hero', 'laptops', 'desktops', 'components', 'monitors'].map((key) =>
  stockImage(key, 1200),
);
