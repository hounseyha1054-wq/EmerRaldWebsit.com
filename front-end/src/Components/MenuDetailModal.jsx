import { useState } from 'react';
import { FiLock, FiMinus, FiPlus, FiShoppingBag, FiX } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import useAddToCart from '../hooks/useAddToCart';
import useOverlay from '../hooks/useOverlay';
import { optimizeImage } from '../lib/image';
import { formatPrice } from '../lib/format';

const MenuDetailModal = ({ product, onClose, onAuthRequired }) => {
  const { items } = useCart();
  const { add, blocked } = useAddToCart(onAuthRequired);
  const [qty, setQty] = useState(1);

  useOverlay(Boolean(product), onClose);

  if (!product) return null;

  const cartItem = items.find((i) => i.product._id === product._id);

  const handleAddToCart = () => {
    if (add(product, qty)) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:px-4 bg-black/75 backdrop-blur-sm animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative w-full sm:max-w-3xl max-h-[92svh] overflow-y-auto bg-zinc-900 rounded-t-3xl sm:rounded-3xl border border-zinc-800 shadow-2xl shadow-black/60 animate-pop-in"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-zinc-950/70 backdrop-blur-sm hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all flex items-center justify-center"
          aria-label="Close"
        >
          <FiX />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Image */}
          <div className="relative h-64 md:h-auto md:min-h-[26rem] overflow-hidden bg-zinc-800">
            <img
              src={optimizeImage(product.image, 900)}
              alt={product.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/60 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-zinc-900/40" />
          </div>

          {/* Details */}
          <div className="p-7 sm:p-9 flex flex-col">
            <span className="self-start text-[10px] font-bold tracking-[0.18em] text-gold-200 uppercase bg-gold-400/10 border border-gold-400/30 px-3 py-1 rounded-full mb-4">
              {product.category}
            </span>

            <h2 className="text-3xl font-serif text-white leading-tight mb-3 capitalize">{product.name}</h2>

            <p className="text-emerald-400 text-2xl font-semibold tabular-nums mb-5">{formatPrice(product.price)}</p>

            <p className="text-zinc-400 text-sm leading-relaxed mb-8">
              {product.description ||
                'A carefully crafted dish made with the finest seasonal ingredients.'}
            </p>

            <div className="mt-auto">
              <div className="flex items-center justify-between mb-5">
                <span className="text-xs font-bold tracking-[0.18em] text-zinc-400 uppercase">Quantity</span>
                <div className="flex items-center gap-1 bg-zinc-800 rounded-full p-1 border border-zinc-700">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty === 1}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-700 disabled:opacity-40 disabled:hover:bg-transparent transition-colors flex items-center justify-center"
                  >
                    <FiMinus />
                  </button>
                  <span className="text-white font-bold w-8 text-center tabular-nums" aria-live="polite">{qty}</span>
                  <button
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-9 h-9 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-700 transition-colors flex items-center justify-center"
                  >
                    <FiPlus />
                  </button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all duration-300 flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-950/60"
              >
                {blocked === 'cookies' ? (
                  'ACCEPT COOKIES TO ORDER'
                ) : blocked === 'signin' ? (
                  <><FiLock /> SIGN IN TO ORDER</>
                ) : (
                  <><FiShoppingBag /> ADD TO CART · {formatPrice(product.price * qty)}</>
                )}
              </button>

              {cartItem && (
                <p className="text-center text-zinc-500 text-xs mt-3">
                  {cartItem.qty} already in your cart
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuDetailModal;
