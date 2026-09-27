import { createContext, useCallback, useContext, useRef, useState } from 'react';

/**
 * NotificationContext
 *
 * Each notification: { id, type, title, message, duration }
 * type: 'success' | 'error' | 'warning' | 'info'
 */

const NotificationContext = createContext(null);

export const useNotification = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotification must be used inside <NotificationProvider>');
  return ctx.notify;
};

export const useNotificationList = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotificationList must be used inside <NotificationProvider>');
  return { notifications: ctx.notifications, dismiss: ctx.dismiss };
};

const DEFAULT_TITLES = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Info',
};

const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  // Map of id → setTimeout handle so we can cancel on manual dismiss
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    if (timers.current[id]) {
      clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const addNotification = useCallback(
    ({ type = 'info', title, message, duration = 4000 }) => {
      const id = Date.now() + Math.random();
      const resolvedTitle = title ?? DEFAULT_TITLES[type] ?? 'Info';

      setNotifications((prev) => [{ id, type, title: resolvedTitle, message, duration }, ...prev]);

      timers.current[id] = setTimeout(() => {
        delete timers.current[id];
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }, duration);
    },
    [],
  );

  // Build the notify function with shorthand methods attached
  const notify = useCallback(
    (opts) => addNotification(typeof opts === 'string' ? { message: opts } : opts),
    [addNotification],
  );

  notify.success = useCallback(
    (message, opts) => addNotification({ type: 'success', message, ...opts }),
    [addNotification],
  );
  notify.error = useCallback(
    (message, opts) => addNotification({ type: 'error', message, ...opts }),
    [addNotification],
  );
  notify.warning = useCallback(
    (message, opts) => addNotification({ type: 'warning', message, ...opts }),
    [addNotification],
  );
  notify.info = useCallback(
    (message, opts) => addNotification({ type: 'info', message, ...opts }),
    [addNotification],
  );

  return (
    <NotificationContext.Provider value={{ notifications, notify, dismiss }}>
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationProvider;
