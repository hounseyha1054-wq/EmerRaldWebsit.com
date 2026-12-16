import { useCookies } from '../context/CookieContext';

const CookieBanner = () => {
  const { accept, decline, pending } = useCookies();

  if (!pending) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed bottom-0 left-0 right-0 z-[100] p-3 sm:p-5 pointer-events-none animate-fade-up"
    >
      <div className="pointer-events-auto max-w-3xl mx-auto bg-zinc-900/95 backdrop-blur-md border border-zinc-700/80 rounded-2xl shadow-2xl shadow-black/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm mb-1">We use cookies</p>
          <p className="text-zinc-400 text-xs leading-relaxed">
            They keep you signed in and remember your cart and preferences. Without them you can
            still browse the menu, but not order or reserve a table.
          </p>
        </div>

        <div className="flex flex-shrink-0 gap-2.5">
          <button
            onClick={decline}
            className="flex-1 sm:flex-none px-5 py-2.5 text-[11px] font-bold tracking-[0.18em] text-zinc-300 border border-zinc-700 hover:border-zinc-500 hover:text-white rounded-full transition-all duration-200"
          >
            DECLINE
          </button>
          <button
            onClick={accept}
            className="flex-1 sm:flex-none px-5 py-2.5 text-[11px] font-bold tracking-[0.18em] bg-emerald-600 hover:bg-emerald-500 text-white rounded-full transition-all duration-200 shadow-lg shadow-emerald-950/50"
          >
            ACCEPT
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
