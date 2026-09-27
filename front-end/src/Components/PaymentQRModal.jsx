import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Url_backend } from '../App';
import abaQrImage from '../assets/assets/aba-qr.png';

/**
 * PaymentQRModal
 *
 * Props:
 *   open       {boolean}   Whether the modal is visible
 *   onClose    {function}  Called when the user dismisses the modal
 *   items      {array}     Cart items [{ product, qty }]
 *   total      {number}    Order total in USD
 *   customer   {object}    { id, name, email }
 *   onSuccess  {function}  Called after payment is confirmed
 */
const AbaLogo = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="32" height="32" rx="8" fill="#C8102E" />
    <text x="16" y="22" textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" fontFamily="Arial">ABA</text>
  </svg>
);

const Spinner = () => (
  <svg
    className="animate-spin h-4 w-4 text-white flex-shrink-0"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);

const PaymentQRModal = ({ open, onClose, items, total, customer, onSuccess }) => {
  const [screen, setScreen] = useState('method');          // 'method' | 'qr' | 'confirmed'
  const [selectedMethod, setSelectedMethod] = useState(null); // null | 'aba'
  const [loading, setLoading] = useState(false);

  const successTimerRef = useRef(null);
  const dialogRef = useRef(null);

  // Stable refs so effect closures never go stale
  const onSuccessRef = useRef(onSuccess);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onSuccessRef.current = onSuccess; }, [onSuccess]);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  // ── Reset state when modal closes ────────────────────────────────────────

  const resetState = useCallback(() => {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    setScreen('method');
    setSelectedMethod(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!open) resetState();
  }, [open, resetState]);

  // ── Auto-close after confirmed screen ────────────────────────────────────

  useEffect(() => {
    if (screen !== 'confirmed') return;

    successTimerRef.current = window.setTimeout(() => {
      onSuccessRef.current?.();
      onCloseRef.current?.();
    }, 2000);

    return () => {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
    };
  }, [screen]);

  // ── ESC key + focus trap ─────────────────────────────────────────────────

  useEffect(() => {
    if (!open) return;

    const prevFocus = document.activeElement;
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 0);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => !el.disabled);

      if (focusable.length === 0) { e.preventDefault(); return; }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      prevFocus?.focus?.();
    };
  }, [open]);

  // ── Screen 1 → Screen 2 (no API call yet) ────────────────────────────────

  const handleConfirm = () => {
    if (selectedMethod !== 'aba') return;
    setScreen('qr');
  };

  // ── Screen 2 → "I've Already Paid" ───────────────────────────────────────

  const handleAlreadyPaid = async () => {
    setLoading(true);
    try {
      await axios.post(`${Url_backend}/api/payment/create-qr`, {
        items: items.map(({ product, qty }) => ({
          productId: product._id,
          quantity: qty,
        })),
        customer,
      });
    } catch (error) {
      console.error('Order save failed:', error);
      // We don't block the user — fall through to confirmed
    } finally {
      setLoading(false);
    }
    setScreen('confirmed');
  };

  if (!open) return null;

  const amountDisplay =
    typeof total === 'number' ? total.toFixed(2) : total ?? '0.00';

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm"
        aria-hidden="true"
        onClick={screen === 'method' ? onClose : undefined}
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Payment"
        tabIndex={-1}
        className="fixed inset-0 z-[210] flex items-center justify-center px-4 outline-none"
      >
        <div
          className="relative w-full max-w-sm rounded-3xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl text-center max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >

          {/* ── Back arrow (Screen 2 only) ────────────────────────────────── */}
          {screen === 'qr' && (
            <button
              onClick={() => setScreen('method')}
              aria-label="Back to payment method"
              className="absolute top-4 left-4 w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all flex items-center justify-center text-sm"
            >
              ←
            </button>
          )}

          {/* ── Close button (always visible) ────────────────────────────── */}
          <button
            onClick={onClose}
            aria-label="Close payment dialog"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all flex items-center justify-center text-sm"
          >
            ×
          </button>

          {/* ══════════════════════════════════════════════════════════════
              SCREEN 1 — Choose Payment Method
          ══════════════════════════════════════════════════════════════ */}
          {screen === 'method' && (
            <>
              <p className="text-xs font-bold tracking-[0.25em] text-emerald-400 mb-1">CHECKOUT</p>
              <h2 className="font-serif text-xl text-white mb-1">Choose Payment Method</h2>
              <p className="text-zinc-400 text-sm mb-6">
                Order total:{' '}
                <span className="text-emerald-400 font-bold text-lg">${amountDisplay}</span>
              </p>

              {/* ABA PayWay card */}
              <button
                onClick={() => setSelectedMethod('aba')}
                className={`w-full flex items-center gap-4 border-2 rounded-2xl p-4 cursor-pointer transition-all text-left mb-4
                  ${selectedMethod === 'aba'
                    ? 'border-emerald-500 bg-emerald-950/30'
                    : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-500'
                  }`}
                aria-pressed={selectedMethod === 'aba'}
              >
                <AbaLogo />
                <div>
                  <p className="text-white font-semibold text-sm leading-tight">ABA PayWay</p>
                  <p className="text-zinc-500 text-xs mt-0.5">KHQR · Cards</p>
                </div>
                {/* Selection indicator */}
                <div
                  className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all
                    ${selectedMethod === 'aba'
                      ? 'border-emerald-500 bg-emerald-500'
                      : 'border-zinc-600'
                    }`}
                  aria-hidden="true"
                >
                  {selectedMethod === 'aba' && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </button>

              {/* Confirm button */}
              <button
                onClick={handleConfirm}
                disabled={!selectedMethod}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-700 disabled:cursor-not-allowed text-white text-xs font-bold tracking-widest rounded-xl transition-all duration-300 shadow-lg shadow-emerald-950/50"
              >
                CONFIRM PAYMENT
              </button>
            </>
          )}

          {/* ══════════════════════════════════════════════════════════════
              SCREEN 2 — Scan & Pay
          ══════════════════════════════════════════════════════════════ */}
          {screen === 'qr' && (
            <>
              <p className="text-xs font-bold tracking-[0.25em] text-emerald-400 mb-1">ABA PAYWAY · KHQR</p>
              <h2 className="font-serif text-lg text-white mb-3">Scan to Pay</h2>

              {/* Amount — compact pill */}
              <div className="inline-flex items-center gap-2 bg-emerald-950/50 border border-emerald-800/60 rounded-full px-4 py-1.5 mb-4">
                <span className="text-zinc-400 text-xs">Total</span>
                <span className="text-emerald-400 font-bold text-base">${amountDisplay}</span>
              </div>

              {/* QR image — smaller, clean border, no white bg wrapper */}
              <div className="flex justify-center mb-4">
                <img
                  src={abaQrImage}
                  alt="ABA KHQR — scan with ABA Mobile to pay"
                  className="w-56 h-auto rounded-2xl border border-zinc-700"
                />
              </div>

              {/* Single instruction line */}
              <p className="text-zinc-500 text-xs mb-5">Open ABA Mobile → Scan → Pay</p>

              {/* I've Already Paid button */}
              <button
                onClick={handleAlreadyPaid}
                disabled={loading}
                aria-busy={loading}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 disabled:cursor-not-allowed text-white text-xs font-bold tracking-widest rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Spinner />
                    SAVING ORDER…
                  </>
                ) : (
                  "✓  I've Already Paid"
                )}
              </button>
            </>
          )}

          {/* ══════════════════════════════════════════════════════════════
              SCREEN 3 — Payment Confirmed
          ══════════════════════════════════════════════════════════════ */}
          {screen === 'confirmed' && (
            <div className="flex flex-col items-center gap-4 py-6" aria-live="polite">
              <div
                className="w-16 h-16 rounded-full bg-emerald-950 border-2 border-emerald-500 flex items-center justify-center text-3xl text-emerald-400"
                aria-hidden="true"
              >
                ✓
              </div>
              <h2 className="text-white font-serif text-2xl">Thank you!</h2>
              <p className="text-zinc-400 text-sm">
                Your order has been placed. We'll prepare it shortly.
              </p>
            </div>
          )}

        </div>
      </div>
    </>
  );
};

export default PaymentQRModal;
