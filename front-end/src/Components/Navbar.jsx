import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiShoppingBag, FiChevronDown, FiLogOut, FiCalendar, FiMenu, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCookies } from '../context/CookieContext';
import { useNotification } from '../context/NotificationContext';
import CartDrawer from './CartDrawer';
import Logo from './Logo';

const NAV_LINKS = [
  { label: 'Home', id: 'home' },
  { label: 'About', id: 'about' },
  { label: 'Menu', id: 'menu' },
  { label: 'Reservations', id: 'reservations' },
  { label: 'Contact', id: 'contact' },
];

const Navbar = ({ onAuthOpen }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [cartOpen, setCartOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const { isLoggedIn, user, logout } = useAuth();
  const { count } = useCart();
  const { accepted, reset } = useCookies();
  const notify = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const onHome = location.pathname === '/';

  /* Solid bar after scrolling, and highlight the section in view */
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
      // Top offset measured from the page, so nested sections work too
      const top = (el) => el.getBoundingClientRect().top + window.scrollY;
      const current = [...NAV_LINKS].reverse().find(({ id }) => {
        const el = document.getElementById(id);
        return el && window.scrollY >= top(el) - 140;
      });
      if (current) setActiveSection(current.id);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  /* Close the profile menu on outside click or Escape */
  useEffect(() => {
    if (!profileOpen) return undefined;
    const onPointer = (e) => {
      if (!profileRef.current?.contains(e.target)) setProfileOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setProfileOpen(false);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileOpen]);

  const scrollTo = (id) => {
    setIsOpen(false);
    setProfileOpen(false);
    if (!onHome) {
      // From another page: go home first, then scroll once it has rendered
      navigate('/');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAuthClick = () => {
    setIsOpen(false);
    if (!accepted) {
      // Sign-in needs cookies: bring the banner back so they can be accepted
      reset();
      notify.info('Please accept cookies first — sign-in needs them to remember you.');
      return;
    }
    onAuthOpen();
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const solid = scrolled || isOpen || !onHome;

  const cartButton = (
    <button
      onClick={() => setCartOpen(true)}
      className={`relative w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-zinc-200 hover:text-white transition-all`}
      aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}
    >
      <FiShoppingBag className="text-base" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-zinc-950">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          solid
            ? 'bg-zinc-950/90 backdrop-blur-md shadow-lg shadow-black/40 border-b border-white/5'
            : 'bg-gradient-to-b from-black/60 to-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-[4.5rem] flex items-center justify-between">
          <button onClick={() => scrollTo('home')} aria-label="Emerald Bistro — home">
            <Logo />
          </button>

          {/* Desktop links */}
          <div className="hidden lg:flex items-center gap-9 text-[11px] font-semibold tracking-[0.22em] uppercase">
            {NAV_LINKS.map(({ label, id }) => {
              const active = onHome && activeSection === id;
              return (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  aria-current={active ? 'true' : undefined}
                  className={`relative py-2 uppercase transition-colors duration-300 group ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                  <span
                    className={`absolute bottom-0 left-0 h-px bg-gold-400 transition-all duration-300 ${
                      active ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Desktop actions */}
          <div className="hidden lg:flex items-center gap-3">
            {isLoggedIn && cartButton}

            {isLoggedIn ? (
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
                >
                  <span className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">
                    {initials}
                  </span>
                  <span className="text-white text-xs font-semibold max-w-[110px] truncate">{user?.name}</span>
                  <FiChevronDown className={`text-zinc-400 text-sm transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 mt-3 w-60 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden py-1 animate-pop-in origin-top-right"
                  >
                    <div className="px-4 py-3 border-b border-zinc-800">
                      <p className="text-white text-sm font-semibold truncate">{user?.name}</p>
                      <p className="text-zinc-500 text-xs truncate">{user?.email}</p>
                    </div>
                    <button
                      role="menuitem"
                      onClick={() => scrollTo('reservations')}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-zinc-300 hover:text-white hover:bg-zinc-800 text-sm transition-colors"
                    >
                      <FiCalendar className="text-zinc-500" /> Book a table
                    </button>
                    <button
                      role="menuitem"
                      onClick={() => { setCartOpen(true); setProfileOpen(false); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-zinc-300 hover:text-white hover:bg-zinc-800 text-sm transition-colors"
                    >
                      <FiShoppingBag className="text-zinc-500" /> My cart
                      {count > 0 && <span className="ml-auto text-emerald-400 text-xs font-bold">{count}</span>}
                    </button>
                    <div className="border-t border-zinc-800 mt-1">
                      <button
                        role="menuitem"
                        onClick={() => { logout(); setProfileOpen(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-red-400 hover:text-red-300 hover:bg-zinc-800 text-sm transition-colors"
                      >
                        <FiLogOut /> Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={handleAuthClick}
                className="px-5 py-2.5 text-white text-[11px] font-bold tracking-[0.2em] rounded-full border border-white/20 hover:border-white/50 hover:bg-white/5 transition-all duration-300"
              >
                SIGN IN
              </button>
            )}

            <button
              onClick={() => scrollTo('reservations')}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold tracking-[0.2em] rounded-full transition-all duration-300 shadow-lg shadow-emerald-950/60"
            >
              BOOK A TABLE
            </button>
          </div>

          {/* Mobile actions */}
          <div className="lg:hidden flex items-center gap-2">
            {isLoggedIn && cartButton}
            <button
              onClick={() => setIsOpen((v) => !v)}
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white text-lg"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpen}
            >
              {isOpen ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          className={`lg:hidden grid transition-all duration-500 ${
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-white/5 px-6 pt-4 pb-8">
              {NAV_LINKS.map(({ label, id }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  tabIndex={isOpen ? 0 : -1}
                  className={`block w-full text-left py-3.5 font-serif text-2xl border-b border-white/5 transition-colors ${
                    onHome && activeSection === id ? 'text-gold-300' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}

              <div className="pt-6 space-y-3">
                {isLoggedIn ? (
                  <>
                    <div className="flex items-center gap-3 pb-2">
                      <span className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">{initials}</span>
                      <span className="min-w-0">
                        <span className="block text-white text-sm font-semibold truncate">{user?.name}</span>
                        <span className="block text-zinc-500 text-xs truncate">{user?.email}</span>
                      </span>
                    </div>
                    <button
                      onClick={() => scrollTo('reservations')}
                      tabIndex={isOpen ? 0 : -1}
                      className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all"
                    >
                      BOOK A TABLE
                    </button>
                    <button
                      onClick={() => { logout(); setIsOpen(false); }}
                      tabIndex={isOpen ? 0 : -1}
                      className="w-full py-3.5 bg-white/5 border border-white/10 text-red-400 text-xs font-bold tracking-[0.2em] rounded-xl transition-all flex items-center justify-center gap-2"
                    >
                      <FiLogOut /> SIGN OUT
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => scrollTo('reservations')}
                      tabIndex={isOpen ? 0 : -1}
                      className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all"
                    >
                      BOOK A TABLE
                    </button>
                    <button
                      onClick={handleAuthClick}
                      tabIndex={isOpen ? 0 : -1}
                      className="w-full py-3.5 border border-white/20 text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all"
                    >
                      SIGN IN
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
};

export default Navbar;
