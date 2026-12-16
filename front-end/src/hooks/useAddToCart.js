import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCookies } from '../context/CookieContext';
import { useNotification } from '../context/NotificationContext';

/**
 * Returns `add(product, qty)`, which puts a dish in the cart after checking
 * the two things ordering needs: cookies accepted and a signed-in customer.
 * Resolves to true when the dish was added.
 */
const useAddToCart = (onAuthRequired) => {
  const { isLoggedIn } = useAuth();
  const { accepted, reset } = useCookies();
  const { addItem } = useCart();
  const notify = useNotification();

  const blocked = !accepted ? 'cookies' : !isLoggedIn ? 'signin' : null;

  const add = (product, qty = 1) => {
    if (blocked === 'cookies') {
      reset(); // bring the cookie banner back so it can be accepted
      notify.info('Please accept cookies first — ordering needs them to remember your cart.');
      return false;
    }
    if (blocked === 'signin') {
      onAuthRequired?.();
      return false;
    }
    addItem(product, qty);
    notify.success(`${qty > 1 ? `${qty} × ` : ''}${product.name} added to your cart`);
    return true;
  };

  return { add, blocked };
};

export default useAddToCart;
