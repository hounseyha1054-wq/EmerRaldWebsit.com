import { useContext, useMemo, useState } from 'react';
import { FiPlus, FiSearch, FiX } from 'react-icons/fi';
import { categoryItem } from '../assets/assets/assets';
import { MenuContext } from '../context/Menucontext';
import MenuDetailModal from './MenuDetailModal';
import SectionHeading from './SectionHeading';
import useAddToCart from '../hooks/useAddToCart';
import { optimizeImage } from '../lib/image';
import { formatPrice } from '../lib/format';

const Menu = ({ onAuthRequired }) => {
  const { products, loading } = useContext(MenuContext);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const { add } = useAddToCart(onAuthRequired);

  // Nothing to show yet (first visit): draw placeholder cards while loading.
  const showSkeleton = loading && products.length === 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === 'All' || category === p.category) &&
        (!q || `${p.name} ${p.category} ${p.description || ''}`.toLowerCase().includes(q))
    );
  }, [products, category, query]);

  const countFor = (title) =>
    title === 'All' ? products.length : products.filter((p) => p.category === title).length;

  const resetFilters = () => {
    setCategory('All');
    setQuery('');
  };

  return (
    <>
      <section id="menu" className="relative bg-zinc-950 py-24 sm:py-28 px-5 sm:px-6">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="max-w-7xl mx-auto">
          <SectionHeading eyebrow="Culinary excellence" title="Our Menu">
            Crafted with the finest seasonal ingredients, each dish tells a story of passion and tradition.
          </SectionHeading>

          {/* Search + category filters */}
          <div className="flex flex-col items-center gap-6 mb-12">
            <label className="relative w-full max-w-md">
              <span className="sr-only">Search the menu</span>
              <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes…"
                className="w-full pl-12 pr-11 py-3.5 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 focus:border-emerald-500 text-sm text-white placeholder-zinc-500 outline-none transition-colors [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
                >
                  <FiX />
                </button>
              )}
            </label>

            <div className="flex gap-2.5 max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:justify-center sm:overflow-visible" role="tablist" aria-label="Menu categories">
              {categoryItem.map(({ category_title: title }) => {
                const active = category === title;
                return (
                  <button
                    key={title}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(title)}
                    className={`shrink-0 px-5 py-2.5 rounded-full text-[11px] font-bold tracking-[0.18em] uppercase transition-all duration-300 flex items-center gap-2 ${
                      active
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/60'
                        : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:border-emerald-600/60 hover:text-emerald-300'
                    }`}
                  >
                    {title}
                    {!showSkeleton && (
                      <span className={`text-[10px] font-semibold ${active ? 'text-emerald-100' : 'text-zinc-600'}`}>
                        {countFor(title)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product grid */}
          {showSkeleton ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" aria-busy="true" aria-label="Loading menu">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 animate-pulse">
                  <div className="aspect-[4/3] bg-zinc-800" />
                  <div className="p-5">
                    <div className="h-4 w-3/4 bg-zinc-800 rounded mb-3" />
                    <div className="h-3 w-full bg-zinc-800 rounded mb-5" />
                    <div className="h-8 w-1/3 bg-zinc-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filtered.map((product, index) => (
                <article
                  key={product._id}
                  className="group relative flex flex-col bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 hover:border-emerald-600/50 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-emerald-950/60 animate-fade-up"
                  style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-zinc-800">
                    <img
                      src={optimizeImage(product.image, 600)}
                      alt={product.name}
                      loading={index < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/10 to-transparent" />
                    <span className="absolute top-3 left-3 text-[10px] font-bold tracking-[0.18em] text-gold-200 uppercase bg-zinc-950/70 backdrop-blur-sm px-3 py-1 rounded-full border border-gold-400/30">
                      {product.category}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex flex-col flex-1 p-5">
                    <h3 className="font-serif text-xl text-white leading-snug mb-1.5 line-clamp-1 capitalize group-hover:text-emerald-300 transition-colors">
                      {/* The whole card opens the details */}
                      <button
                        type="button"
                        onClick={() => setSelected(product)}
                        className="text-left capitalize after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-emerald-400 after:rounded-3xl"
                      >
                        {product.name}
                      </button>
                    </h3>
                    <p className="text-zinc-500 text-sm leading-relaxed line-clamp-2 mb-5 min-h-[2.75rem]">
                      {product.description}
                    </p>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="text-emerald-400 text-xl font-semibold tabular-nums">{formatPrice(product.price)}</span>
                      <button
                        type="button"
                        onClick={() => add(product)}
                        aria-label={`Add ${product.name} to cart`}
                        className="relative z-10 w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center text-lg transition-all duration-300 hover:scale-110 active:scale-95 shadow-lg shadow-emerald-950/60"
                      >
                        <FiPlus />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 rounded-full border border-zinc-800 bg-zinc-900 flex items-center justify-center mb-6 text-zinc-500 text-2xl">
                <FiSearch />
              </div>
              <p className="text-white font-serif text-2xl mb-2">No dishes found</p>
              <p className="text-zinc-500 text-sm max-w-xs">
                {query
                  ? `Nothing matches “${query.trim()}”${category !== 'All' ? ` in ${category}` : ''}.`
                  : 'There is nothing in this category yet.'}
              </p>
              <button
                onClick={resetFilters}
                className="mt-6 text-gold-300 hover:text-gold-200 text-xs font-bold tracking-[0.22em] border-b border-gold-400/50 pb-1 transition-colors"
              >
                VIEW ALL DISHES
              </button>
            </div>
          )}
        </div>
      </section>

      {selected && (
        <MenuDetailModal
          product={selected}
          onClose={() => setSelected(null)}
          onAuthRequired={() => { setSelected(null); onAuthRequired(); }}
        />
      )}
    </>
  );
};

export default Menu;
