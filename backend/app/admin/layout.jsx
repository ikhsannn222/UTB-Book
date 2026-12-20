'use client';

import { AdminProvider } from '@/components/AdminContext';
import AdminShell from '@/components/AdminShell';

export default function AdminLayout({ children }) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
