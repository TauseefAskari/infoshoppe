import { Link } from 'react-router-dom';

export default function CategoryNav({ categories, isMobileOpen, onMobileNavigate }) {
  const linkClass =
    'flex min-h-[44px] items-center whitespace-nowrap px-3 text-sm font-medium text-ink transition-colors hover:text-brand';
  const desktopClass =
    'flex min-h-[44px] items-center whitespace-nowrap px-3 text-sm font-medium text-white transition-colors';
  const links = [
    { id: 'home', label: 'Home', to: '/#home' },
    { id: 'all-products', label: 'All products', to: '/products' },
    ...categories.map((category) => ({
      label: category.name,
      to: `/products?category=${category.slug}`,
      id: `category-${category.id ?? category.slug}`,
    })),
    { id: 'offers', label: 'Offers', to: '/#offers', featured: true },
  ];

  return (
    <>
      <nav aria-label="Product categories" className="on-ink hidden bg-ink lg:block">
        <ul className="container-page no-scrollbar flex items-center overflow-x-auto py-0.5 sm:gap-1">
          {links.map((link) => (
            <li key={link.id} className={link.featured ? 'ml-auto pl-2' : undefined}>
              <Link
                to={link.to}
                className={`${desktopClass}${link.featured ? ' bg-brand font-semibold hover:bg-brand-deep' : ' hover:bg-white/10'}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav
        id="mobile-category-nav"
        aria-label="Product categories"
        className={`${isMobileOpen ? 'block' : 'hidden'} max-h-[70vh] overflow-y-auto border-t border-ink/10 bg-white lg:hidden`}
      >
        <ul className="container-page grid grid-cols-2 gap-1 py-3 sm:grid-cols-3">
          {links.map((link) => (
            <li key={link.id}>
              <Link
                to={link.to}
                onClick={onMobileNavigate}
                className={`${linkClass} rounded-md px-3 hover:bg-surface${link.featured ? ' font-semibold text-brand hover:text-brand-deep' : ''}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
