import { create } from 'zustand';
import { notificationsApi, Notification } from '../services/api';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  load: () => Promise<void>;
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,

  load: async () => {
    try {
      const { data } = await notificationsApi.list();
      set({ notifications: data, unreadCount: data.filter(n => !n.isRead).length });
    } catch {}
  },

  markRead: async (id) => {
    await notificationsApi.markRead(id);
    set(state => ({
      notifications: state.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
  },

  markAllRead: async () => {
    await notificationsApi.markAllRead();
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  },
}));
