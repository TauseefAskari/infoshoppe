// SAMPLE DATA following the Offer schema. The server is the source of truth for the
// discount actually applied at checkout; the homepage only advertises active offers.
import { stockImage } from './images';

export const offers = [
  {
    id: 'off-001',
    title: 'Monitor upgrade offer',
    description: 'Save on 24 to 32 inch monitors for work, study and gaming.',
    discountType: 'percentage',
    discountValue: 15,
    categorySlug: 'monitors',
    imageUrl: stockImage('monitor', 1200).url,
    imageAlt: 'Featured monitor offer',
    isActive: true,
  },
  {
    id: 'off-002',
    title: 'Home office networking',
    description: 'Wi-Fi 6 routers, switches and cables to keep every room connected.',
    discountType: 'percentage',
    discountValue: 20,
    categorySlug: 'networking',
    imageUrl: stockImage('router', 1200).url,
    imageAlt: 'Featured networking offer',
    isActive: true,
  },
  {
    id: 'off-003',
    title: 'Desk setup accessories',
    description: 'Keyboards, mice and headphones for a better workday.',
    discountType: 'fixed',
    discountValue: 50000, // paise: ₹500
    categorySlug: 'accessories',
    imageUrl: stockImage('keyboardMouse', 1200).url,
    imageAlt: 'Featured accessories offer',
    isActive: true,
  },
];
