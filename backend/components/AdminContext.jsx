'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const AdminContext = createContext(null);

export async function apiFetch(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { 'x-utb-portal': 'staff', ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', 'x-utb-portal': 'staff', ...(options.headers || {}) };

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({
    success: false,
    message: 'Respons server tidak valid.',
  }));

  if (!res.ok || json.success === false) {
    const err = new Error(json.message || `HTTP Error ${res.status}`);
    err.status = res.status;
    err.errors = json.errors;
    throw err;
  }

  return json;
}

export function AdminProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch('/api/auth/me');
      const u = res.data?.user;
      if (!u || !['admin', 'petugas'].includes(u.role)) {
        setUser(null);
        router.replace('/login');
        return;
      }
      setUser(u);
    } catch {
      setUser(null);
      router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setUser(null);
    router.replace('/login');
  };

  return (
    <AdminContext.Provider value={{ user, loading, refreshUser, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
