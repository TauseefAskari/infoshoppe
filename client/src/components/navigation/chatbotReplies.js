import { categories as fallbackCategories } from '../../data/categories';
import { site } from '../../data/site';

export const chatbotQuestions = [
  'What products do you sell?',
  'How can I place an order?',
  'What payment methods are available?',
  'Do you provide home delivery?',
  'What is your return and refund policy?',
  'How can I contact customer support?',
  'Do you sell laptops and computers?',
  'How can I track my order?',
];

const replyWithMenu = (reply) => ({ ...reply, showMainMenuButton: true });

export function getChatbotReply(message, availableCategories = fallbackCategories) {
  const text = message.trim().toLowerCase();
  const activeCategories = availableCategories.length
    ? availableCategories
    : fallbackCategories;
  const categoryNames = activeCategories.map((category) => category.name);
  const categorySlugs = new Map(
    activeCategories.map((category) => [category.name.toLowerCase(), category.slug]),
  );

  if (/\b(return|refund|exchange)\b/.test(text)) {
    return replyWithMenu({
      text: 'The website does not currently publish a return or refund policy. Please contact our team to confirm the policy for your purchase.',
      actions: [{ label: 'Contact customer support', to: '/#contact' }],
    });
  }

  if (/\b(track|tracking|order status|where is my order)\b/.test(text)) {
    return replyWithMenu({
      text: 'You can view your orders after signing in. I can’t retrieve live order information here.',
      actions: [{ label: 'Go to order tracking', to: '/account/orders' }],
    });
  }

  if (/\b(place an order|how to order|placing an order|buy|purchase|checkout)\b/.test(text)) {
    return replyWithMenu({
      text: 'Browse products, add the items you want to your cart, then continue to checkout. Sign in is required to complete checkout.',
      actions: [{ label: 'Browse products', to: '/products' }],
    });
  }

  if (/\b(payment|pay|razorpay|cash on delivery|cod)\b/.test(text)) {
    return replyWithMenu({
      text: 'The available options are cash on delivery and online payment through Razorpay. Razorpay is available when enabled at checkout and supports cards, UPI and other supported methods.',
      actions: [{ label: 'Go to checkout', to: '/cart' }],
    });
  }

  if (/\b(home delivery|delivery|deliver|shipping|ship)\b/.test(text)) {
    return replyWithMenu({
      text: 'You can enter a delivery address at checkout. Delivery availability and any charge are confirmed for your address there; the website does not list delivery areas or timelines.',
      actions: [{ label: 'Browse products', to: '/products' }],
    });
  }

  if (/\b(contact|support|person|human|help)\b/.test(text)) {
    const actions = [
      { label: `Call ${site.phone}`, href: `tel:${site.phone.replace(/[^\d+]/g, '')}` },
      { label: `Email ${site.email}`, href: `mailto:${site.email}` },
      { label: 'WhatsApp', href: site.whatsapp.url, external: true },
      { label: 'Contact form', to: '/#contact' },
    ];
    return replyWithMenu({
      text: 'You can reach customer support using any of these options:',
      actions,
    });
  }

  if (/\b(laptop|laptops|computer|computers|desktop|desktops)\b/.test(text)) {
    const actions = ['laptops', 'desktops']
      .filter((name) => categorySlugs.has(name))
      .map((name) => ({
        label: `Shop ${name}`,
        to: `/products?category=${categorySlugs.get(name)}`,
      }));
    return replyWithMenu({
      text: 'Yes. Laptops and desktops are available in the store catalogue.',
      actions,
    });
  }

  if (/\b(product|products|sell|catalogue|catalog|categories)\b/.test(text)) {
    return replyWithMenu({
      text: `We sell products in these categories: ${categoryNames.join(', ')}.`,
      actions: [{ label: 'Browse all products', to: '/products' }],
    });
  }

  return replyWithMenu({
    text: 'I can help with products, placing an order, payment, delivery, returns, customer support, or order tracking. Choose a question below or contact our support team.',
    actions: [{ label: 'Contact customer support', to: '/#contact' }],
  });
}
