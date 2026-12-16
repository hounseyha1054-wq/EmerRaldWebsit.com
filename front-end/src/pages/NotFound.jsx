import { Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

const NotFound = () => (
  <main className="min-h-[80svh] bg-zinc-950 px-5 pt-36 pb-24 flex items-center justify-center text-center">
    <div className="max-w-md animate-fade-up">
      <p className="font-serif italic text-8xl text-emerald-500/80 leading-none">404</p>
      <p className="text-gold-300 text-xs tracking-[0.4em] font-semibold uppercase mt-6">Page not found</p>
      <h1 className="font-serif text-3xl sm:text-4xl text-white mt-4">This table doesn’t exist</h1>
      <p className="text-zinc-400 text-sm leading-relaxed mt-4">
        The page you are looking for has moved or never existed. Head back and we will find you a seat.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-3 mt-9 px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-full transition-all"
      >
        <FiArrowLeft className="text-base" /> BACK TO HOME
      </Link>
    </div>
  </main>
);

export default NotFound;
