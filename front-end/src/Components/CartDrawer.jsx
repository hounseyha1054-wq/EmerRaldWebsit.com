import { useState } from 'react';
import { FiMinus, FiPlus, FiShoppingBag, FiTrash2, FiX } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import PaymentQRModal from './PaymentQRModal';
import useOverlay from '../hooks/useOverlay';
import { optimizeImage } from '../lib/image';
import { formatPrice } from '../lib/format';
import { scrollToSection } from '../lib/site';

const CartDrawer = ({ open, onClose }) => {
  const { items, removeItem, updateQty, total, count, clearCart } = useCart();
  const { isLoggedIn, user } = useAuth();
  const notify = useNotification();
  const [paymentOpen, setPaymentOpen] = useState(false);

  // While the payment dialog is on top it handles Escape itself
  useOverlay(open, onClose, { escape: !paymentOpen });

  const handlePayClick = () => {
    if (!isLoggedIn) {
      notify.error('Please sign in to place an order');
      return;
    }
    if (items.length === 0) {
      notify.warning('Your cart is empty');
      return;
    }
    setPaymentOpen(true);
  };

  const browseMenu = () => {
    onClose();
    scrollToSection('menu');
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Your order"
        inert={!open}
        className={`fixed top-0 right-0 z-[160] h-full w-full max-w-md bg-zinc-900 border-l border-zinc-800 shadow-2xl shadow-black transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-800">
          <div>
            <h2 className="text-white font-serif text-2xl">Your Order</h2>
            <p className="text-zinc-500 text-xs mt-1">
              {count} item{count !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all flex items-center justify-center"
            aria-label="Close cart"
          >
            <FiX />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-20 h-20 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-3xl text-zinc-500 mb-6">
                <FiShoppingBag />
              </div>
              <p className="text-white font-serif text-xl">Your cart is empty</p>
              <p className="text-zinc-500 text-sm mt-2 max-w-[16rem]">Add dishes from the menu and they will show up here.</p>
              <button
                onClick={browseMenu}
                className="mt-7 px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-full transition-all"
              >
                BROWSE THE MENU
              </button>
            </div>
          ) : items.map(({ product, qty }) => (
            <div key={product._id} className="flex gap-4 bg-zinc-800/50 rounded-2xl p-3 border border-zinc-700/50">
              <img src={optimizeImage(product.image, 160)} loading="lazy" alt="" className="w-[4.5rem] h-[4.5rem] rounded-xl object-cover flex-shrink-0 bg-zinc-800" />
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold leading-snug line-clamp-1 capitalize">{product.name}</p>
                <p className="text-zinc-500 text-xs mt-0.5 tabular-nums">{formatPrice(product.price)} each</p>
                <div className="inline-flex items-center gap-1 mt-2 bg-zinc-900 rounded-full p-0.5 border border-zinc-700">
                  <button onClick={() => updateQty(product._id, qty - 1)} className="w-7 h-7 rounded-full hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs flex items-center justify-center transition-colors" aria-label={`Decrease ${product.name}`}><FiMinus /></button>
                  <span className="text-white text-sm font-bold w-6 text-center tabular-nums">{qty}</span>
                  <button onClick={() => updateQty(product._id, qty + 1)} className="w-7 h-7 rounded-full hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs flex items-center justify-center transition-colors" aria-label={`Increase ${product.name}`}><FiPlus /></button>
                </div>
              </div>
              <div className="flex flex-col items-end justify-between">
                <button onClick={() => removeItem(product._id)} className="w-8 h-8 -mt-1 -mr-1 rounded-full text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors flex items-center justify-center" aria-label={`Remove ${product.name}`}><FiTrash2 className="text-sm" /></button>
                <span className="text-white text-sm font-semibold tabular-nums">{formatPrice(product.price * qty)}</span>
              </div>
            </div>
          ))}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-zinc-800 space-y-4 bg-zinc-950/40">
            <div className="flex items-end justify-between">
              <span className="text-zinc-400 text-sm">Total</span>
              <span className="text-white font-serif text-3xl tabular-nums">{formatPrice(total)}</span>
            </div>
            <button
              onClick={handlePayClick}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all duration-300 shadow-lg shadow-emerald-950/50"
            >
              PAY WITH ABA PAYWAY
            </button>
            <div className="flex items-center justify-between text-xs">
              <button onClick={browseMenu} className="text-zinc-400 hover:text-white transition-colors">Add more dishes</button>
              <button onClick={clearCart} className="text-zinc-500 hover:text-red-400 transition-colors">Clear cart</button>
            </div>
          </div>
        )}
      </aside>

      <PaymentQRModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        onSuccess={() => {
          clearCart();
          setPaymentOpen(false);
          notify.success('Payment successful! Your order is confirmed.');
        }}
        items={items}
        total={total}
        customer={{ id: user?.id, name: user?.name, email: user?.email }}
      />
    </>
  );
};

export default CartDrawer;
