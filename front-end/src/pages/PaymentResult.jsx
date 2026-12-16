import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Url_backend } from '../App';
import { useCart } from '../context/CartContext';
import { FiAlertCircle, FiCheck, FiClock, FiX } from 'react-icons/fi';
import { formatPrice } from '../lib/format';

const PaymentResult = ({ cancelled = false }) => {
  const [searchParams] = useSearchParams();
  const transactionId = searchParams.get('tran_id');
  const { clearCart } = useCart();
  const clearCartRef = useRef(clearCart);
  const [state, setState] = useState(cancelled ? 'cancelled' : 'checking');
  const [payment, setPayment] = useState(null);

  useEffect(() => {
    clearCartRef.current = clearCart;
  }, [clearCart]);

  const checkPayment = useCallback(async () => {
    if (!transactionId) {
      setState('error');
      return;
    }
    setState('checking');
    try {
      const response = await axios.get(`${Url_backend}/api/payment/status/${encodeURIComponent(transactionId)}`);
      const result = response.data.payment;
      setPayment(result);
      setState(result.status);
      if (result.status === 'paid') clearCartRef.current();
    } catch {
      setState('error');
    }
  }, [transactionId]);

  useEffect(() => {
    if (cancelled) return undefined;
    // Defer the initial request so React can paint the loading state first.
    const timer = window.setTimeout(() => { checkPayment(); }, 0);
    return () => window.clearTimeout(timer);
  }, [cancelled, checkPayment]);

  const copy = {
    checking: ['Checking your payment', 'We are confirming the transaction securely with ABA PayWay.'],
    paid: ['Payment successful', `Thank you — your order for ${formatPrice(payment?.amount)} has been received.`],
    pending: ['Payment still pending', 'ABA PayWay has not confirmed this payment yet. Please check again in a moment.'],
    failed: ['Payment was not completed', 'No payment was confirmed for this order. You can return to the menu and try again.'],
    cancelled: ['Payment cancelled', 'You cancelled the ABA PayWay checkout. Your cart is still available.'],
    error: ['Unable to confirm payment', 'We could not find or verify that payment. Please contact the restaurant if money was deducted.'],
  };
  const [title, message] = copy[state] || copy.error;
  const tone = state === 'paid' ? 'border-emerald-700/50 bg-emerald-950/30' : 'border-zinc-800 bg-zinc-900';
  const badge = {
    paid: ['bg-emerald-500/15 border-emerald-500/40 text-emerald-400', <FiCheck key="i" />],
    checking: ['bg-white/5 border-white/10 text-zinc-300', <span key="i" className="block w-6 h-6 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />],
    pending: ['bg-gold-400/10 border-gold-400/40 text-gold-300', <FiClock key="i" />],
    cancelled: ['bg-white/5 border-white/10 text-zinc-300', <FiX key="i" />],
  }[state] || ['bg-red-500/10 border-red-500/40 text-red-400', <FiAlertCircle key="i" />];

  return (
    <main className="min-h-[80svh] bg-zinc-950 px-5 pt-36 pb-24 flex items-center justify-center">
      <section className={`w-full max-w-lg rounded-3xl border p-8 sm:p-12 text-center shadow-2xl shadow-black/50 animate-fade-up ${tone}`} aria-live="polite">
        <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border text-3xl ${badge[0]}`}>{badge[1]}</div>
        <p className="text-xs font-semibold tracking-[0.4em] text-gold-300">ABA PAYWAY</p>
        <h1 className="mt-3 font-serif text-3xl text-white">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-zinc-400">{message}</p>
        {transactionId && <p className="mt-5 text-xs text-zinc-600">Transaction: {transactionId}</p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {state === 'pending' && <button onClick={checkPayment} className="rounded-full bg-emerald-600 px-7 py-3.5 text-xs font-bold tracking-[0.2em] text-white hover:bg-emerald-500 transition-colors">CHECK AGAIN</button>}
          <Link to="/" className="rounded-full border border-zinc-700 px-7 py-3.5 text-xs font-bold tracking-[0.2em] text-zinc-300 hover:border-zinc-500 hover:text-white transition-colors">RETURN TO MENU</Link>
        </div>
      </section>
    </main>
  );
};

export default PaymentResult;
