import { describe, expect, it } from 'vitest';
import { categories } from '../../data/categories';
import { site } from '../../data/site';
import { chatbotQuestions, getChatbotReply } from './chatbotReplies';

describe('chatbot FAQ replies', () => {
  it('shows all requested questions in the main menu', () => {
    expect(chatbotQuestions).toEqual([
      'What products do you sell?',
      'How can I place an order?',
      'What payment methods are available?',
      'Do you provide home delivery?',
      'What is your return and refund policy?',
      'How can I contact customer support?',
      'Do you sell laptops and computers?',
      'How can I track my order?',
    ]);
  });

  it('lists the existing product categories and product route', () => {
    const reply = getChatbotReply('What products do you sell?');
    expect(reply.text).toContain(categories.map((category) => category.name).join(', '));
    expect(reply.actions).toContainEqual({ label: 'Browse all products', to: '/products' });
  });

  it('explains how to order without treating it as order tracking', () => {
    expect(getChatbotReply('How can I place an order?')).toMatchObject({
      text: expect.stringContaining('add the items you want to your cart'),
      actions: [{ to: '/products' }],
      showMainMenuButton: true,
    });
  });

  it('only describes payment methods offered at checkout', () => {
    expect(getChatbotReply('What payment methods are available?').text).toContain('cash on delivery');
    expect(getChatbotReply('What payment methods are available?').text).toContain('Razorpay');
  });

  it('does not invent delivery charges or timelines', () => {
    const reply = getChatbotReply('Do you provide home delivery?');
    expect(reply.text).toContain('confirmed for your address');
    expect(reply.text).not.toMatch(/\b\d+\s*(?:₹|rupees?|days?)\b/i);
    expect(reply.showMainMenuButton).toBe(true);
  });

  it('does not invent a return or refund policy', () => {
    expect(getChatbotReply('What is your return and refund policy?')).toMatchObject({
      text: expect.stringContaining('does not currently publish a return or refund policy'),
      actions: [{ to: '/#contact' }],
    });
  });

  it('uses the existing contact details and WhatsApp link', () => {
    const reply = getChatbotReply('How can I contact customer support?');
    expect(reply.actions).toContainEqual({
      label: `Call ${site.phone}`,
      href: `tel:${site.phone.replace(/[^\d+]/g, '')}`,
    });
    expect(reply.actions).toContainEqual({
      label: `Email ${site.email}`,
      href: `mailto:${site.email}`,
    });
    expect(reply.actions).toContainEqual({
      label: 'WhatsApp',
      href: site.whatsapp.url,
      external: true,
    });
  });

  it('links laptop and desktop questions to their real categories', () => {
    expect(getChatbotReply('Do you sell laptops and computers?').actions).toEqual([
      { label: 'Shop laptops', to: '/products?category=laptops' },
      { label: 'Shop desktops', to: '/products?category=desktops' },
    ]);
  });

  it('links tracking questions to orders without claiming live status', () => {
    expect(getChatbotReply('How can I track my order?')).toMatchObject({
      text: expect.stringContaining('can’t retrieve live order information'),
      actions: [{ label: 'Go to order tracking', to: '/account/orders' }],
    });
  });
});
