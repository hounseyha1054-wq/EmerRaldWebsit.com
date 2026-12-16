import { useEffect, useRef, useState } from 'react';
import { useNotificationList } from '../context/NotificationContext';

/* ── Per-type config ──────────────────────────────────────────────────── */
const TYPE_CONFIG = {
  success: {
    border: 'border-l-emerald-500',
    bar: 'bg-emerald-500',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="9" stroke="#34d399" strokeWidth="1.5" />
        <path d="M6 10l3 3 5-5" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  error: {
    border: 'border-l-red-500',
    bar: 'bg-red-500',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="9" stroke="#f87171" strokeWidth="1.5" />
        <path d="M7 7l6 6M13 7l-6 6" stroke="#f87171" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  warning: {
    border: 'border-l-amber-400',
    bar: 'bg-amber-400',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 3L18 17H2L10 3z" stroke="#fbbf24" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M10 9v4" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="10" cy="15" r="0.75" fill="#fbbf24" />
      </svg>
    ),
  },
  info: {
    border: 'border-l-blue-400',
    bar: 'bg-blue-400',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="9" stroke="#60a5fa" strokeWidth="1.5" />
        <path d="M10 9v5" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="10" cy="6.5" r="0.75" fill="#60a5fa" />
      </svg>
    ),
  },
};

/* ── Single notification card ─────────────────────────────────────────── */
const NotificationCard = ({ notification, onDismiss }) => {
  const { id, type, title, message, duration } = notification;
  const config = TYPE_CONFIG[type] ?? TYPE_CONFIG.info;

  // Entry animation: invisible on first paint, visible on next frame
  const [visible, setVisible] = useState(false);
  // Exit animation: when dismissed, fade + slide before removal
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleDismiss = () => {
    setExiting(true);
    setTimeout(() => onDismiss(id), 300);
  };

  // Also animate out when auto-dismissed (duration runs out in context)
  // We detect the notification being removed by listening to a cleanup effect
  const dismissedRef = useRef(false);
  useEffect(() => {
    return () => {
      dismissedRef.current = true;
    };
  }, []);

  const translateClass = visible && !exiting
    ? 'translate-y-0 opacity-100'
    : '-translate-y-4 opacity-0';

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`
        relative w-[min(22rem,calc(100vw-2rem))] bg-zinc-900/95 backdrop-blur border border-zinc-700/80 ${config.border}
        border-l-4 rounded-2xl shadow-2xl shadow-black/50
        overflow-hidden
        transition-all duration-300 ease-in-out
        ${translateClass}
      `}
    >
      {/* Content row */}
      <div className="flex items-start gap-3 p-4 pr-10">
        <div className="flex-shrink-0 mt-0.5">{config.icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-semibold leading-snug">{title}</p>
          {message && (
            <p className="text-zinc-400 text-xs mt-0.5 leading-relaxed">{message}</p>
          )}
        </div>
      </div>

      {/* Close button */}
      <button
        onClick={handleDismiss}
        aria-label="Dismiss notification"
        className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors text-base leading-none"
      >
        ×
      </button>

      {/* Progress bar */}
      <ProgressBar duration={duration} color={config.bar} />
    </div>
  );
};

/* ── Progress bar sub-component ──────────────────────────────────────── */
const ProgressBar = ({ duration, color }) => {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-zinc-800 overflow-hidden rounded-b-2xl">
      <div
        className={`h-full ${color} origin-left`}
        style={{
          transform: started ? 'scaleX(0)' : 'scaleX(1)',
          transformOrigin: 'left',
          transition: started ? `transform ${duration}ms linear` : 'none',
        }}
      />
    </div>
  );
};

/* ── Container ────────────────────────────────────────────────────────── */
const NotificationContainer = () => {
  const { notifications, dismiss } = useNotificationList();

  if (notifications.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[500] flex flex-col items-center gap-3 pointer-events-none"
    >
      {notifications.map((n) => (
        <div key={n.id} className="pointer-events-auto">
          <NotificationCard notification={n} onDismiss={dismiss} />
        </div>
      ))}
    </div>
  );
};

export default NotificationContainer;
