import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import logo from '../../assets/logo.png';
import { site } from '../../data/site';
import SampleBadge from '../common/SampleBadge';
import { useAuth } from '../../hooks/useAuth';
import InstagramMark from '../icons/InstagramMark';
import FacebookMark from '../icons/FacebookMark';
import WhatsAppMark from '../icons/WhatsAppMark';

const linkClass = 'text-sm text-white/80 hover:text-white hover:underline';
const socialLinks = [
  {
    name: 'Instagram',
    url: site.instagram.url,
    label: `Follow Info Shoppee on Instagram, @${site.instagram.handle} (opens in a new tab)`,
    Icon: InstagramMark,
  },
  {
    name: 'Facebook',
    url: site.facebook.url,
    label: 'Follow Info Shoppee on Facebook (opens in a new tab)',
    Icon: FacebookMark,
  },
  {
    name: 'WhatsApp',
    url: site.whatsapp.url,
    label: 'Message Info Shoppee on WhatsApp (opens in a new tab)',
    Icon: WhatsAppMark,
  },
];

export default function Footer({ categories, stores = [] }) {
  const { isAuthenticated, user } = useAuth();
  const accountPath = isAuthenticated ? (user?.role === 'admin' ? '/admin' : '/account/profile') : '/login';
  const contactPhone = site.phone || stores[0]?.phone || '';
  const contactEmail = site.email || stores[0]?.email || '';

  return (
    <footer className="on-ink bg-ink text-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.1fr]">
        <div>
          <Link to="/" className="inline-flex h-12 w-36 items-center rounded-lg bg-white p-2" aria-label="Info Shoppee home">
            <img src={logo} alt="" aria-hidden="true" width="720" height="191" className="h-auto w-full object-contain" />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/80">
            {site.tagline}. Laptops, desktops, components, monitors, printers and networking gear for
            homes, students and businesses in {site.city}.
          </p>
        </div>

        <nav aria-label="Shop">
          <h2 className="text-base font-semibold">Shop</h2>
          <ul className="mt-4 space-y-2.5">
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/products?category=${c.slug}`} className={linkClass}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Customer">
          <h2 className="text-base font-semibold">Customer</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link to="/account" className={linkClass}>My account</Link></li>
            <li><Link to="/account/profile" className={linkClass}>Profile and addresses</Link></li>
            <li><Link to="/account/orders" className={linkClass}>Track an order</Link></li>
            <li><Link to="/cart" className={linkClass}>Cart</Link></li>
            <li><Link to={accountPath} className={linkClass}>{isAuthenticated ? 'Account profile' : 'Sign in'}</Link></li>
          </ul>
        </nav>

        <nav aria-label="Company">
          <h2 className="text-base font-semibold">Company</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link to="/#contact" className={linkClass}>Contact us</Link></li>
            <li><Link to="/#stores" className={linkClass}>Find a store</Link></li>
            <li><Link to="/#offers" className={linkClass}>Offers</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="text-base font-semibold">Get in touch</h2>
          <ul className="mt-4 space-y-3">
            <li className="flex items-start gap-2.5 text-sm text-white/80">
              <MapPin size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{site.city}</span>
            </li>
            {contactPhone && (
              <li>
                <a href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`} className={`${linkClass} flex items-center gap-2.5`}>
                  <Phone size={17} aria-hidden="true" />
                  <span>{contactPhone}</span>
                </a>
              </li>
            )}
            {contactEmail && (
              <li>
                <a href={`mailto:${contactEmail}`} className={`${linkClass} flex items-start gap-2.5`}>
                  <Mail size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span className="">{contactEmail}</span>
                </a>
              </li>
            )}
            <li className="pt-1">
              <p className="mb-2 text-sm font-medium text-white/85">Follow us</p>
              <ul className="flex items-center gap-2">
                {socialLinks.map(({ name, url, label, Icon }) => (
                  <li key={name}>
                    {url
                      ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white/90 transition-colors hover:border-white/60 hover:bg-white/10 hover:text-white"
                        >
                          <Icon className="h-5 w-5" />
                        </a>
                      )
                      : (
                        <span
                          role="img"
                          aria-label={`${name} link coming soon`}
                          aria-disabled="true"
                          title={`${name} link coming soon`}
                          className="inline-flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-full border border-white/15 text-white/45"
                        >
                          <Icon className="h-5 w-5" />
                          <span className="sr-only">{name} link coming soon</span>
                        </span>
                      )}
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-3 py-5 text-sm text-white/75 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-2">
            Pay online with Razorpay or choose cash on delivery.
            <SampleBadge tone="onDark">Demo catalogue</SampleBadge>
          </p>
        </div>
      </div>
    </footer>
  );
}
