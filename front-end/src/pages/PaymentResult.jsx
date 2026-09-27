import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Url_backend } from '../App';
import { useCart } from '../context/CartContext';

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
    paid: ['Payment successful', `Thank you — your order for $${payment?.amount?.toFixed(2)} has been received.`],
    pending: ['Payment still pending', 'ABA PayWay has not confirmed this payment yet. Please check again in a moment.'],
    failed: ['Payment was not completed', 'No payment was confirmed for this order. You can return to the menu and try again.'],
    cancelled: ['Payment cancelled', 'You cancelled the ABA PayWay checkout. Your cart is still available.'],
    error: ['Unable to confirm payment', 'We could not find or verify that payment. Please contact the restaurant if money was deducted.'],
  };
  const [title, message] = copy[state] || copy.error;
  const tone = state === 'paid' ? 'text-emerald-400 border-emerald-700/50 bg-emerald-950/30' : 'text-zinc-300 border-zinc-700 bg-zinc-900';

  return (
    <main className="min-h-[70vh] bg-zinc-950 px-4 py-28 flex items-center justify-center">
      <section className={`w-full max-w-lg rounded-3xl border p-8 sm:p-12 text-center shadow-2xl ${tone}`}>
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-3xl">{state === 'paid' ? '✓' : state === 'checking' ? '…' : '!'}</div>
        <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">ABA PAYWAY</p>
        <h1 className="mt-3 font-serif text-3xl text-white">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-zinc-400">{message}</p>
        {transactionId && <p className="mt-5 text-xs text-zinc-600">Transaction: {transactionId}</p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {state === 'pending' && <button onClick={checkPayment} className="rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold tracking-widest text-white hover:bg-emerald-500">CHECK AGAIN</button>}
          <Link to="/" className="rounded-xl border border-zinc-700 px-5 py-3 text-xs font-bold tracking-widest text-zinc-300 hover:border-zinc-500 hover:text-white">RETURN TO MENU</Link>
        </div>
      </section>
    </main>
  );
};

export default PaymentResult;
