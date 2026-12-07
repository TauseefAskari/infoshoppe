// Business details shown across the storefront.
// TODO(business): confirm every value below before launch. The blueprint lists store
// names, addresses, phone numbers and opening hours as unconfirmed, so nothing is invented.
// Leave a field empty and the interface hides it.
export const site = {
  name: 'Info Shoppee',
  tagline: 'Technology for everyone',
  city: 'Lucknow, Uttar Pradesh',
  instagram: { handle: 'info_shoppe_', url: 'https://www.instagram.com/info_shoppe_/' },
  facebook: { url: 'https://www.facebook.com/infoshoppe/' },
  whatsapp: { url: 'https://wa.me/8047669069' },
  phone: '+91 8047669069',
  email: 'enterprisesinfoshoppe@gmail.com',
  hours: '11:00 AM – 8:30 PM (Open all days)',
};

// Same fields as the Store schema (name, address, phone, hours). Add confirmed branches here.
export const stores = [
  {
    id: 'store-main',
    name: 'Info Shoppee, Lucknow',
    address: '',
    area: 'Lucknow',
    phone: '+91 8047669069',
    hours: '11:00 AM – 8:30 PM ',
    isConfirmed: false,
  },
];
