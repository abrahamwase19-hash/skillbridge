import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { WS_BASE_URL } from '../api/client';
import { notificationsAPI } from '../api/endpoints';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const wsRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const [listRes, countRes] = await Promise.all([
        notificationsAPI.list({ limit: 50 }),
        notificationsAPI.unreadCount(),
      ]);
      setNotifications(listRes.data);
      setUnreadCount(countRes.data.unread_count);
    } catch {
      // Ignore transient load failures
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const token = localStorage.getItem('findback_access_token');
    if (!token) return undefined;

    let socket;
    let pingTimer;
    let reconnectTimer;
    let closedByCleanup = false;

    const connect = () => {
      const currentToken = localStorage.getItem('findback_access_token');
      if (!currentToken) return;
      socket = new WebSocket(`${WS_BASE_URL}/ws/notifications`);
      wsRef.current = socket;

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: 'auth', token: currentToken }));
        pingTimer = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send('ping');
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.event === 'notification' && msg.data) {
            setNotifications((prev) => [msg.data, ...prev]);
            setUnreadCount((c) => c + 1);
            setToast(msg.data);
            setTimeout(() => setToast(null), 5000);
          }
        } catch {
          // ignore malformed messages
        }
      };

      socket.onclose = () => {
        clearInterval(pingTimer);
        if (!closedByCleanup) {
          reconnectTimer = setTimeout(connect, 4000);
        }
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      clearInterval(pingTimer);
      clearTimeout(reconnectTimer);
      if (socket && socket.readyState <= WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [isAuthenticated]);

  const markRead = async (id) => {
    await notificationsAPI.markRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await notificationsAPI.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toast,
        dismissToast: () => setToast(null),
        refreshNotifications: fetchNotifications,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
}
