import { useEffect, useState } from 'react';
import { FiArrowUp } from 'react-icons/fi';

/** Floating button that appears after scrolling down and returns to the top. */
const BackToTop = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-6 right-5 z-40 w-11 h-11 rounded-full bg-zinc-900/90 backdrop-blur border border-white/10 hover:border-gold-300/60 text-zinc-300 hover:text-gold-200 shadow-xl shadow-black/50 flex items-center justify-center transition-all duration-300 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      <FiArrowUp />
    </button>
  );
};

export default BackToTop;
