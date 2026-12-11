import { Clock, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { site } from '../../data/site';

export default function TopBar() {
  return (
    <div className="on-ink hidden bg-ink text-xs text-white/85 sm:block">
      <div className="container-page flex items-center justify-between py-1.5">
        <p className="flex items-center gap-4">
          {site.hours && (
            <span className="flex items-center gap-1.5">
              <Clock size={13} aria-hidden="true" /> {site.hours}
            </span>
          )}
          {site.phone && (
            <a href={`tel:${site.phone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 hover:text-white hover:underline">
              <Phone size={13} aria-hidden="true" /> {site.phone}
            </a>
          )}
        </p>
        <nav aria-label="Secondary" className="flex items-center gap-5">
          <Link to="/#offers" className="hover:text-white hover:underline">Offers</Link>
          <Link to="/#stores" className="hover:text-white hover:underline">Find a store</Link>
          <Link to="/account/orders" className="hover:text-white hover:underline">Track order</Link>
        </nav>
      </div>
    </div>
  );
}
