import { createContext, useContext, useEffect, useState } from 'react';

export const CartContext = createContext();
export const useCart = () => useContext(CartContext);

/* The cart is kept in the browser so it survives a refresh. */
const KEY = 'eb_cart';

const readCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter((i) => i?.product?._id && i.qty > 0) : [];
  } catch {
    return [];
  }
};

const CartProvider = ({ children }) => {
  const [items, setItems] = useState(readCart); // [{ product, qty }]

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // storage full or unavailable — the cart still works for this visit
    }
  }, [items]);

  const addItem = (product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product._id === product._id);
      if (existing) {
        return prev.map((i) =>
          i.product._id === product._id ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [...prev, { product, qty }];
    });
  };

  const removeItem = (id) => setItems((prev) => prev.filter((i) => i.product._id !== id));

  const updateQty = (id, qty) => {
    if (qty < 1) return removeItem(id);
    setItems((prev) => prev.map((i) => (i.product._id === id ? { ...i, qty } : i)));
  };

  const clearCart = () => setItems([]);

  const total = items.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const count = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clearCart, total, count }}>
      {children}
    </CartContext.Provider>
  );
};

export default CartProvider;
