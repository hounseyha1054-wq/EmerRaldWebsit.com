import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { FiCheck, FiCopy, FiDownload, FiX } from 'react-icons/fi';
import { Url_backend } from '../App';
import abaQrImage from '../assets/assets/aba-qr.png';
import { formatPrice } from '../lib/format';

/**
 * PaymentQRModal — pay an order with the restaurant's ABA KHQR code.
 *
 * Opens straight on the QR code. On a computer the customer scans it with
 * their phone; on a phone they save the image and open it from the ABA app
 * (Scan → choose from gallery).
 *
 * The order is saved as soon as the QR code is shown, so the restaurant is
 * alerted even if the customer pays and closes the page without pressing
 * "I've paid". Pressing it sends a second alert.
 *
 * Props:
 *   open       {boolean}   Whether the modal is visible
 *   onClose    {function}  Called when the user dismisses the modal
 *   items      {array}     Cart items [{ product, qty }]
 *   total      {number}    Order total in USD
 *   customer   {object}    { id, name, email }
 *   onSuccess  {function}  Called after the customer confirms they have paid
 */
const QR_FILE_NAME = 'emerald-bistro-aba-khqr.png';

const AbaLogo = () => (
  <svg width="40" height="40" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#005d7e" />
    <text x="16" y="21" textAnchor="middle" fill="white" fontSize="11" fontWeight="bold" fontFamily="Arial">ABA</text>
    <rect x="23.5" y="8" width="3" height="4" fill="#e21a1a" />
  </svg>
);

const Spinner = () => (
  <svg className="animate-spin h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);

const STEPS = [
  'Save the QR code, or scan it with another phone.',
  'Open ABA Mobile or any KHQR banking app and tap Scan.',
  'Enter the exact amount shown above and confirm.',
];

const PaymentQRModal = ({ open, onClose, items, total, customer, onSuccess }) => {
  const [screen, setScreen] = useState('qr'); // 'qr' | 'confirmed'
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const dialogRef = useRef(null);

  // The order saved for the cart on screen: { key, request }, where `request`
  // resolves to its transaction id (or null if saving failed). Kept in a ref
  // so reopening the popup with the same cart does not save it twice.
  const startedRef = useRef(null);

  // Stable refs so effect closures never go stale
  const onSuccessRef = useRef(onSuccess);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onSuccessRef.current = onSuccess; }, [onSuccess]);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  // ── Start fresh every time the modal opens ───────────────────────────────

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setScreen('qr');
      setLoading(false);
      setSaved(false);
      setCopied(false);
    }
  }

  // ── Auto-close after the confirmed screen ────────────────────────────────

  useEffect(() => {
    if (!open || screen !== 'confirmed') return undefined;
    const timer = window.setTimeout(() => {
      onSuccessRef.current?.();
      onCloseRef.current?.();
    }, 2200);
    return () => clearTimeout(timer);
  }, [open, screen]);

  // ── Escape key + focus trap ──────────────────────────────────────────────

  useEffect(() => {
    if (!open) return undefined;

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

  // ── Save the QR image to the device ──────────────────────────────────────

  const saveQr = useCallback(async () => {
    setSaving(true);
    try {
      const blob = await (await fetch(abaQrImage)).blob();
      const file = new File([blob], QR_FILE_NAME, { type: blob.type || 'image/png' });

      // On phones the share sheet offers "Save Image", which puts the QR in
      // the photo gallery where banking apps can pick it up.
      const onTouchDevice = window.matchMedia?.('(pointer: coarse)').matches;
      if (onTouchDevice && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Emerald Bistro — ABA KHQR' });
          setSaved(true);
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return; // customer closed the share sheet
          // otherwise fall through to a normal download
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = QR_FILE_NAME;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSaved(true);
    } catch {
      // Last resort: open the image so it can be saved with a long press
      window.open(abaQrImage, '_blank', 'noopener');
    } finally {
      setSaving(false);
    }
  }, []);

  const amountNumber = typeof total === 'number' ? total : Number(total) || 0;

  const copyAmount = async () => {
    try {
      await navigator.clipboard.writeText(amountNumber.toFixed(2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable — the amount is still shown on screen
    }
  };

  // ── Save the order when the QR code is shown ─────────────────────────────

  const startOrder = useCallback((retryFailed = false) => {
    const payload = {
      items: items.map(({ product, qty }) => ({ productId: product._id, quantity: qty })),
      customer,
    };
    const key = JSON.stringify(payload.items);
    const started = startedRef.current;
    // Reuse the saved order for this cart. A failed save is only retried on
    // request, so a server that is down is not called again on every render.
    if (started?.key === key && !(started.failed && retryFailed)) return started.request;

    const request = axios
      .post(`${Url_backend}/api/payment/qr-order/start`, payload)
      .then((res) => res.data?.transactionId || null)
      .catch((error) => {
        console.error('Order save failed:', error?.message);
        if (startedRef.current?.request === request) startedRef.current.failed = true;
        return null;
      });
    startedRef.current = { key, request };
    return request;
  }, [items, customer]);

  useEffect(() => {
    if (open && items.length > 0) startOrder();
  }, [open, items.length, startOrder]);

  // ── "I've paid": tell the restaurant ─────────────────────────────────────

  const handleAlreadyPaid = async () => {
    setLoading(true);
    try {
      const transactionId = await startOrder(true);
      if (transactionId) {
        await axios.post(`${Url_backend}/api/payment/qr-order/confirm`, { transactionId });
      } else {
        // The order could not be saved when the QR opened (for example the
        // server is still on an older version): record it the previous way.
        await axios.post(`${Url_backend}/api/payment/create-qr`, {
          items: items.map(({ product, qty }) => ({ productId: product._id, quantity: qty })),
          customer,
        });
      }
    } catch (error) {
      console.error('Order confirm failed:', error?.message);
      // We don't block the customer after they have paid — fall through
    } finally {
      setLoading(false);
    }
    startedRef.current = null; // this order is finished
    setScreen('confirmed');
  };

  if (!open) return null;

  /* Shown above the QR on phones and beside it on wider screens */
  const header = (
    <div className="flex items-center gap-3 mb-6 pr-10">
      <AbaLogo />
      <div>
        <p className="text-[11px] font-semibold tracking-[0.3em] text-gold-300 uppercase">ABA PayWay · KHQR</p>
        <h2 className="font-serif text-2xl text-white leading-tight">Scan to pay</h2>
      </div>
    </div>
  );

  const amount = (
    <div className="rounded-2xl border border-emerald-700/50 bg-emerald-950/40 px-5 py-4 flex items-center justify-between gap-3 mb-6">
      <div>
        <p className="text-emerald-200/70 text-[11px] tracking-[0.2em] font-semibold uppercase">Amount to pay</p>
        <p className="text-white font-serif text-3xl tabular-nums mt-0.5">{formatPrice(amountNumber)}</p>
      </div>
      <button
        onClick={copyAmount}
        aria-label="Copy amount"
        className="shrink-0 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
      >
        {copied ? <FiCheck /> : <FiCopy />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-sm animate-fade-in" aria-hidden="true" />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Pay with ABA PayWay"
        tabIndex={-1}
        className="fixed inset-0 z-[210] flex items-end sm:items-center justify-center sm:px-4 outline-none"
      >
        <div className="relative w-full sm:max-w-3xl max-h-[94svh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-900 shadow-2xl shadow-black/70 animate-pop-in">
          <div className="h-1 bg-gradient-to-r from-emerald-600 via-gold-300 to-emerald-600" />

          <button
            onClick={onClose}
            aria-label="Close payment"
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all flex items-center justify-center"
          >
            <FiX />
          </button>

          {screen === 'qr' && (
            <div className="grid grid-cols-1 sm:grid-cols-2">
              <div className="sm:hidden px-6 pt-6">
                {header}
                {amount}
              </div>

              {/* QR side */}
              <div className="sm:bg-zinc-950/60 px-6 pb-2 sm:p-8 flex flex-col items-center justify-center sm:border-r border-zinc-800">
                <div className="rounded-2xl overflow-hidden bg-white shadow-xl shadow-black/50 w-full max-w-[17rem]">
                  <img
                    src={abaQrImage}
                    alt="ABA KHQR code for Emerald Bistro — scan with ABA Mobile or any KHQR banking app"
                    className="block w-full h-auto"
                  />
                </div>

                <button
                  onClick={saveQr}
                  disabled={saving}
                  className="mt-5 w-full max-w-[17rem] py-3.5 rounded-xl border border-gold-400/50 hover:border-gold-300 bg-gold-400/10 hover:bg-gold-400/15 text-gold-200 text-xs font-bold tracking-[0.18em] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
                >
                  {saving ? <Spinner /> : saved ? <FiCheck className="text-base" /> : <FiDownload className="text-base" />}
                  {saved ? 'QR SAVED — SAVE AGAIN' : 'SAVE QR TO PHONE'}
                </button>
                <p className="mt-2.5 text-zinc-500 text-[11px] text-center max-w-[17rem] leading-relaxed">
                  Paying on this phone? Save the QR, then in your bank app tap Scan and choose it from your photos.
                </p>
              </div>

              {/* Details side */}
              <div className="p-6 sm:p-8 flex flex-col">
                <div className="hidden sm:block">
                  {header}
                  {amount}
                </div>

                {/* Steps */}
                <ol className="space-y-3.5 mb-7">
                  {STEPS.map((step, i) => (
                    <li key={step} className="flex gap-3 text-sm text-zinc-300 leading-relaxed">
                      <span className="shrink-0 w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 text-gold-200 text-xs font-bold flex items-center justify-center mt-0.5">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>

                <div className="mt-auto">
                  <button
                    onClick={handleAlreadyPaid}
                    disabled={loading}
                    aria-busy={loading}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 disabled:cursor-not-allowed text-white text-xs font-bold tracking-[0.2em] rounded-xl transition-all duration-300 flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-950/60"
                  >
                    {loading ? (
                      <><Spinner /> SAVING ORDER…</>
                    ) : (
                      <><FiCheck className="text-base" /> I'VE PAID</>
                    )}
                  </button>
                  <p className="text-zinc-500 text-[11px] text-center mt-3">
                    Tap this only after your bank app shows the payment as successful.
                  </p>
                </div>
              </div>
            </div>
          )}

          {screen === 'confirmed' && (
            <div className="flex flex-col items-center gap-4 px-8 py-16 text-center" aria-live="polite">
              <div className="w-20 h-20 rounded-full bg-emerald-500/15 border border-emerald-500/50 flex items-center justify-center text-4xl text-emerald-400 animate-pop-in" aria-hidden="true">
                <FiCheck />
              </div>
              <h2 className="text-white font-serif text-3xl">Thank you!</h2>
              <p className="text-zinc-400 text-sm max-w-xs">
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
