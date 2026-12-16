/** The round "E" mark with the two-line wordmark. */
const Logo = ({ size = 'md' }) => {
  const big = size === 'lg';
  return (
    <span className="flex items-center gap-3">
      <span
        className={`${big ? 'w-11 h-11 text-xl' : 'w-9 h-9 text-lg'} rounded-full bg-emerald-600 ring-1 ring-gold-300/40 ring-offset-2 ring-offset-zinc-950 flex items-center justify-center text-white font-serif font-bold shadow-lg shadow-emerald-950/60`}
      >
        E
      </span>
      <span className="text-left">
        <span className={`block font-serif tracking-[0.18em] text-white leading-none ${big ? 'text-2xl' : 'text-lg'}`}>
          EMERALD
        </span>
        <span className="block text-[9px] text-gold-300 tracking-[0.5em] mt-1">BISTRO</span>
      </span>
    </span>
  );
};

export default Logo;
