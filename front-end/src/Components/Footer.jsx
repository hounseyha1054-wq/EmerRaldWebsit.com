import { FiArrowRight, FiClock, FiMail, FiMapPin, FiPhone } from 'react-icons/fi';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCookies } from '../context/CookieContext';
import { SITE } from '../lib/site';
import Logo from './Logo';

const LINKS = [
  { label: 'Home', id: 'home' },
  { label: 'About', id: 'about' },
  { label: 'Menu', id: 'menu' },
  { label: 'Reservations', id: 'reservations' },
  { label: 'Contact', id: 'contact' },
];

const Footer = () => {
  const { reset } = useCookies();
  const location = useLocation();
  const navigate = useNavigate();

  const scrollTo = (id) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const headingClass = 'text-white font-semibold text-[11px] tracking-[0.25em] uppercase mb-6';

  return (
    <footer className="bg-zinc-950 border-t border-white/5">
      {/* Call to action */}
      <div className="px-5 sm:px-6 pt-20">
        <div className="relative max-w-7xl mx-auto overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-emerald-950 border border-emerald-600/30 px-8 py-12 sm:px-14 sm:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />
          <div className="relative">
            <p className="text-gold-200 text-xs tracking-[0.4em] font-semibold mb-3 uppercase">Join us tonight</p>
            <h3 className="text-3xl sm:text-4xl font-serif text-white leading-tight">Your table is waiting</h3>
            <p className="text-emerald-100/70 text-sm mt-3 max-w-md">
              Reserve online in under a minute, or call us and we will take care of the rest.
            </p>
          </div>
          <div className="relative flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => scrollTo('reservations')}
              className="group px-8 py-4 bg-white hover:bg-gold-200 text-emerald-950 text-xs font-bold tracking-[0.2em] rounded-full transition-all duration-300 flex items-center justify-center gap-3"
            >
              BOOK A TABLE
              <FiArrowRight className="text-base group-hover:translate-x-1 transition-transform" />
            </button>
            <a
              href={SITE.phoneHref}
              className="px-8 py-4 border border-white/30 hover:border-white/70 text-white text-xs font-bold tracking-[0.2em] rounded-full transition-all duration-300 flex items-center justify-center gap-3"
            >
              <FiPhone className="text-base" /> CALL US
            </a>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-5 sm:px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12">
          <div className="space-y-6">
            <Logo size="lg" />
            <p className="text-zinc-500 text-sm leading-relaxed max-w-xs">
              Dining in the heart of Phnom Penh since 2024. A celebration of flavour, craftsmanship, and culture.
            </p>
            {SITE.socials.length > 0 && (
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {SITE.socials.map(({ label, url }) => (
                  <li key={label}>
                    <a href={url} target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-gold-200 transition-colors">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Footer">
            <h4 className={headingClass}>Explore</h4>
            <ul className="space-y-3">
              {LINKS.map(({ label, id }) => (
                <li key={id}>
                  <button onClick={() => scrollTo(id)} className="text-zinc-400 hover:text-gold-200 transition-colors text-sm">
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h4 className={headingClass}>Opening hours</h4>
            <ul className="space-y-3 text-sm">
              {SITE.hoursText.map(({ days, time }) => (
                <li key={days} className="flex items-start gap-3 text-zinc-400">
                  <FiClock className="text-emerald-500 mt-0.5 shrink-0" />
                  <span>
                    <span className="block text-zinc-200">{days}</span>
                    {time}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className={headingClass}>Contact</h4>
            <ul className="space-y-4 text-sm text-zinc-400">
              <li className="flex items-start gap-3">
                <FiMapPin className="text-emerald-500 mt-0.5 shrink-0" />
                <span>{SITE.address}</span>
              </li>
              <li>
                <a href={SITE.phoneHref} className="flex items-center gap-3 hover:text-gold-200 transition-colors">
                  <FiPhone className="text-emerald-500 shrink-0" />
                  {SITE.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`} className="flex items-center gap-3 hover:text-gold-200 transition-colors break-all">
                  <FiMail className="text-emerald-500 shrink-0" />
                  {SITE.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 mt-14 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-600 text-xs">
          <p>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          <button onClick={reset} className="hover:text-zinc-300 transition-colors underline underline-offset-4 decoration-zinc-700">
            Cookie preferences
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
