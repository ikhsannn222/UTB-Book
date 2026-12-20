'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  Tags,
  Layers,
  GraduationCap,
  ShieldCheck,
  BookmarkCheck,
  Clock,
  ArrowUpRight,
  RotateCcw,
  CalendarPlus,
  Banknote,
  MessageSquareQuote,
  Lightbulb,
  QrCode,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Library,
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { confirmAction } from './SwalHelper';

const MENU_ITEMS = [
  { group: 'Utama', label: 'Dashboard', href: '/admin', icon: LayoutDashboard, roles: ['admin', 'petugas'] },
  { group: 'Koleksi & Katalog', label: 'Manajemen Buku', href: '/admin/books', icon: BookOpen, roles: ['admin', 'petugas'] },
  { group: 'Koleksi & Katalog', label: 'Kategori Buku', href: '/admin/categories', icon: Tags, roles: ['admin', 'petugas'] },
  { group: 'Koleksi & Katalog', label: 'Eksemplar Buku', href: '/admin/copies', icon: Layers, roles: ['admin', 'petugas'] },
  { group: 'Koleksi & Katalog', label: 'Cetak QR Buku', href: '/admin/qr-print', icon: QrCode, roles: ['admin', 'petugas'] },
  { group: 'Sirkulasi', label: 'Peminjaman (Scan QR)', href: '/admin/loans', icon: ArrowUpRight, roles: ['admin', 'petugas'] },
  { group: 'Sirkulasi', label: 'Pengembalian (Scan QR)', href: '/admin/returns', icon: RotateCcw, roles: ['admin', 'petugas'] },
  { group: 'Sirkulasi', label: 'Booking Buku', href: '/admin/bookings', icon: BookmarkCheck, roles: ['admin', 'petugas'] },
  { group: 'Sirkulasi', label: 'Waiting List', href: '/admin/waiting-list', icon: Clock, roles: ['admin', 'petugas'] },
  { group: 'Sirkulasi', label: 'Perpanjangan', href: '/admin/extensions', icon: CalendarPlus, roles: ['admin', 'petugas'] },
  { group: 'Sirkulasi', label: 'Denda & Pelunasan', href: '/admin/fines', icon: Banknote, roles: ['admin', 'petugas'] },
  { group: 'Komunitas', label: 'Ulasan Buku', href: '/admin/reviews', icon: MessageSquareQuote, roles: ['admin', 'petugas'] },
  { group: 'Komunitas', label: 'Rekomendasi Buku', href: '/admin/requests', icon: Lightbulb, roles: ['admin', 'petugas'] },
  { group: 'Pengguna & Sistem', label: 'Manajemen Mahasiswa', href: '/admin/students', icon: GraduationCap, roles: ['admin', 'petugas'] },
  { group: 'Pengguna & Sistem', label: 'Manajemen Petugas', href: '/admin/staff', icon: ShieldCheck, roles: ['admin'] },
  { group: 'Pengguna & Sistem', label: 'Laporan', href: '/admin/reports', icon: BarChart3, roles: ['admin', 'petugas'] },
  { group: 'Pengguna & Sistem', label: 'Pengaturan', href: '/admin/settings', icon: Settings, roles: ['admin'] },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const { user, loading, logout } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#14534B]/20 border-t-[#14534B]" />
          <p className="text-sm font-medium text-stone-600">Memuat panel UTB-Book...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const allowedMenu = MENU_ITEMS.filter((m) => m.roles.includes(user.role));
  const groups = [...new Set(allowedMenu.map((m) => m.group))];

  const currentItem =
    allowedMenu.find((m) => m.href === pathname) ||
    allowedMenu.find((m) => m.href !== '/admin' && pathname.startsWith(m.href));

  const handleLogout = async () => {
    const yes = await confirmAction({
      title: 'Keluar dari Dashboard?',
      text: 'Sesi administrasi Anda akan diakhiri.',
      confirmText: 'Ya, Logout',
    });
    if (yes) await logout();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F3F39] text-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-[#0F3F39] shadow-md">
            <Library className="h-5 w-5" />
          </div>
          <div>
            <p className="font-serif text-lg font-bold leading-none tracking-tight text-white">
              UTB-Book
            </p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-teal-200/80">
              Library Admin
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-teal-200 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((grp) => (
          <div key={grp}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-teal-200/60">
              {grp}
            </p>
            <div className="space-y-0.5">
              {allowedMenu
                .filter((m) => m.group === grp)
                .map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/admin'
                      ? pathname === '/admin'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                        active
                          ? 'bg-white text-[#14534B] shadow-sm font-semibold'
                          : 'text-teal-100/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#14534B]' : 'text-teal-300/80'}`} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer User */}
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-bold text-white">{user.name}</p>
          <p className="truncate text-[11px] text-teal-200/75">
            {user.nim} • <span className="uppercase">{user.role}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-teal-100 hover:bg-red-500/20 hover:border-red-300/40 hover:text-white transition"
        >
          <LogOut className="h-3.5 w-3.5" /> Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F5F0]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col shadow-xl">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 flex w-64 flex-col">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-stone-200 p-2 text-stone-600 hover:bg-stone-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#1F2937] leading-tight">
                {currentItem?.label || 'UTB-Book Dashboard'}
              </h1>
              <p className="hidden sm:block text-xs text-stone-500">
                Perpustakaan Digital Universitas Teknologi Bandung
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#14534B]/20 bg-[#E6F2F0] px-3 py-1.5 text-xs font-semibold text-[#14534B] hover:bg-[#14534B] hover:text-white transition"
            >
              Portal Mahasiswa <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#14534B] text-xs font-bold text-white">
                {user.name?.slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden md:block leading-tight">
                <p className="text-xs font-bold text-[#1F2937]">{user.name}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#14534B]">
                  {user.role}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
