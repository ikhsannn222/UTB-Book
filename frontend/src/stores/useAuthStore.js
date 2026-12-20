import { create } from 'zustand';
import api from '../services/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  summary: null,
  memberQrDataUrl: null,
  notifications: [],
  unreadCount: 0,
  initialized: false,
  loading: false,

  fetchMe: async () => {
    set({ loading: true });
    try {
      const res = await api.get('/auth/me');
      set({
        user: res.data?.user || null,
        summary: res.data?.summary || null,
        memberQrDataUrl: res.data?.memberQrDataUrl || null,
        unreadCount: res.data?.summary?.unreadNotifications || 0,
        initialized: true,
        loading: false,
      });
      return res.data?.user || null;
    } catch {
      set({
        user: null,
        summary: null,
        memberQrDataUrl: null,
        notifications: [],
        unreadCount: 0,
        initialized: true,
        loading: false,
      });
      return null;
    }
  },

  fetchNotifications: async () => {
    if (!get().user) return;
    try {
      const res = await api.get('/notifications');
      set({
        notifications: res.data?.notifications || [],
        unreadCount: res.data?.unreadCount || 0,
      });
    } catch {
      // ignore
    }
  },

  markNotificationsRead: async (id = null) => {
    // Optimistic update: langsung hilangkan dari daftar agar terasa instan
    if (id) {
      set((state) => {
        const next = state.notifications.filter((n) => n.id !== id);
        return { notifications: next, unreadCount: next.length };
      });
    } else {
      set({ notifications: [], unreadCount: 0 });
    }

    try {
      await api.patch('/notifications/read', id ? { id } : {});
    } catch {
      await get().fetchNotifications();
    }
  },

  login: async ({ identifier, password }) => {
    const res = await api.post('/auth/login', { identifier, password });
    await get().fetchMe();
    await get().fetchNotifications();
    return res;
  },

  register: async (payload) => {
    const res = await api.post('/auth/register', payload);
    await get().fetchMe();
    await get().fetchNotifications();
    return res;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    set({
      user: null,
      summary: null,
      memberQrDataUrl: null,
      notifications: [],
      unreadCount: 0,
    });
  },
}));
