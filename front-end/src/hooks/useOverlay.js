import { useEffect, useRef } from 'react';

/* Number of overlays currently open, so the page only scrolls again once the
   last one has closed (for example the payment dialog on top of the cart). */
let openOverlays = 0;

/**
 * Shared behaviour for modals and drawers: while `open` is true the page
 * behind stops scrolling and the Escape key calls `onClose`. Pass
 * `{ escape: false }` while another dialog is stacked on top and should be
 * the one that Escape closes.
 */
const useOverlay = (open, onClose, { escape = true } = {}) => {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    openOverlays += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      openOverlays -= 1;
      if (openOverlays === 0) document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open || !escape) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, escape]);
};

export default useOverlay;
