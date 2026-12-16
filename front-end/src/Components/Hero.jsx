import { FiArrowRight, FiClock, FiMapPin, FiPhone } from 'react-icons/fi';
import bgImage from '../assets/ui/hero-pasta.webp';
import { SITE, getOpenStatus, scrollToSection } from '../lib/site';

const Hero = () => {
  const status = getOpenStatus();

  return (
    <section id="home" className="relative min-h-svh w-full overflow-hidden flex flex-col">
      {/* Background photo */}
      <img
        src={bgImage}
        alt=""
        fetchPriority="high"
        className="absolute inset-0 w-full h-full object-cover object-[70%_center] animate-slow-zoom"
      />
      {/* Overlays keep the text readable on any screen size */}
      <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/75 to-zinc-950/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-zinc-950/60" />

      {/* Content */}
      <div className="relative z-10 flex-1 flex items-center">
        <div className="max-w-7xl mx-auto w-full px-5 sm:px-6 pt-28 pb-16">
          <div className="max-w-2xl">
            <p
              className="inline-flex items-center gap-3 text-gold-300 text-[11px] sm:text-xs tracking-[0.4em] font-semibold uppercase mb-7 animate-fade-up"
            >
              <span className="h-px w-10 bg-gold-400/70" />
              {SITE.city}
            </p>

            <h1
              className="font-serif text-white leading-[0.95] tracking-tight text-6xl sm:text-7xl lg:text-8xl animate-fade-up"
              style={{ animationDelay: '120ms' }}
            >
              Emerald
              <span className="block italic font-normal text-emerald-400">Bistro</span>
            </h1>

            <p
              className="mt-8 max-w-lg text-lg sm:text-xl text-zinc-300 font-light leading-relaxed animate-fade-up"
              style={{ animationDelay: '240ms' }}
            >
              Where timeless luxury meets{' '}
              <span className="font-serif italic text-gold-200">unforgettable dining</span>. Order your
              favourites online or reserve a table for the evening.
            </p>

            <div
              className="mt-10 flex flex-col sm:flex-row gap-4 animate-fade-up"
              style={{ animationDelay: '360ms' }}
            >
              <button
                onClick={() => scrollToSection('reservations')}
                className="group px-9 py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.22em] rounded-full transition-all duration-300 flex items-center justify-center gap-3 shadow-2xl shadow-emerald-950/70 hover:-translate-y-0.5"
              >
                BOOK A TABLE
                <FiArrowRight className="text-base group-hover:translate-x-1 transition-transform duration-300" />
              </button>
              <button
                onClick={() => scrollToSection('menu')}
                className="px-9 py-4 border border-white/30 hover:border-gold-300 text-white hover:text-gold-200 text-xs font-bold tracking-[0.22em] rounded-full transition-all duration-300 backdrop-blur-sm bg-white/5 hover:-translate-y-0.5"
              >
                VIEW MENU
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Facts strip */}
      <div className="relative z-10 border-t border-white/10 bg-zinc-950/60 backdrop-blur-md animate-fade-in" style={{ animationDelay: '600ms' }}>
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 text-sm">
          <div className="flex items-center gap-3">
            <FiClock className="text-gold-300 text-lg shrink-0" />
            <div>
              <p className="flex items-center gap-2 text-white font-medium">
                <span className={`w-2 h-2 rounded-full ${status.open ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
                {status.label}
              </p>
              <p className="text-zinc-500 text-xs mt-0.5">Phnom Penh time</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FiMapPin className="text-gold-300 text-lg shrink-0" />
            <div>
              <p className="text-white font-medium">Find us</p>
              <p className="text-zinc-500 text-xs mt-0.5">{SITE.address}</p>
            </div>
          </div>
          <a href={SITE.phoneHref} className="flex items-center gap-3 group">
            <FiPhone className="text-gold-300 text-lg shrink-0" />
            <div>
              <p className="text-white font-medium group-hover:text-gold-200 transition-colors">{SITE.phone}</p>
              <p className="text-zinc-500 text-xs mt-0.5">Call to book or order</p>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;
