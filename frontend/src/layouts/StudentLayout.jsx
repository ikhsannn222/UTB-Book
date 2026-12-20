import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Home,
  BookmarkCheck,
  Clock,
  History,
  Lightbulb,
  Bell,
  Search,
  LogOut,
  Library,
  BookMarked,
  CheckCheck,
} from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { swalConfirm } from '../utils/swal';

/**
 * StudentLayout — Gaya Editorial Minimalis (PDF hal. 28)
 * REVISI WAJIB #2:
 * - Tukar ikon Home menjadi ikon Buku (Navigasi Katalog/Beranda menggunakan ikon BookOpen)
 * - Tukar ikon Profil menjadi ikon Home (Navigasi Profil/Dasbor menggunakan ikon Home)
 */
const NAV_ITEMS = [
  { to: '/catalog', label: 'Katalog Buku', icon: BookOpen, authOnly: false },
  { to: '/bookings', label: 'Booking 24 Jam', icon: BookmarkCheck, authOnly: true },
  { to: '/loans', label: 'Pinjaman Aktif', icon: BookMarked, authOnly: true },
  { to: '/history', label: 'Riwayat & Ulasan', icon: History, authOnly: true },
  { to: '/waiting-list', label: 'Waiting List', icon: Clock, authOnly: true },
  { to: '/requests', label: 'Rekomendasi Buku', icon: Lightbulb, authOnly: true },
  { to: '/profile', label: 'Dasbor & Profil', icon: Home, authOnly: true },
];

export default function StudentLayout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    user,
    notifications,
    unreadCount,
    fetchNotifications,
    markNotificationsRead,
    logout,
  } = useAuthStore();

  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [notifOpen, setNotifOpen] = useState(false);
  const notifContainerRef = useRef(null);

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user, fetchNotifications]);

  // Tutup modal notifikasi ketika klik di mana saja di luar popover atau tekan Escape
  useEffect(() => {
    if (!notifOpen) return;

    const handleClickOutside = (event) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [notifOpen]);

  const handleMarkAllRead = async () => {
    setNotifOpen(false);
    await markNotificationsRead();
  };

  const handleClickNotifItem = async (id) => {
    const remaining = notifications.filter((n) => n.id !== id).length;
    await markNotificationsRead(id);
    if (remaining === 0) {
      setNotifOpen(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/catalog?search=${encodeURIComponent(q)}` : '/catalog');
  };

  const handleLogout = async () => {
    const yes = await swalConfirm({
      title: 'Keluar dari UTB-Book?',
      text: 'Anda dapat masuk kembali kapan saja menggunakan NIM dan kata sandi.',
      confirmText: 'Ya, Keluar',
    });
    if (yes) {
      await logout();
      navigate('/');
    }
  };

  const visibleNav = NAV_ITEMS.filter((n) => !n.authOnly || Boolean(user));

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1F2937] flex">
      {/* Sidebar Kiri Ramping (72px Icon-Only Navigation) */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 z-30 w-[72px] flex-col items-center justify-between border-r border-stone-200/80 bg-[#FBF9F5] py-5">
        <div className="flex flex-col items-center gap-6 w-full">
          <Link
            to="/"
            title="Beranda Utama UTB-Book"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#14534B] text-amber-300 shadow-sm hover:bg-[#0F3F39] transition-colors"
          >
            <Library className="h-5 w-5" />
          </Link>

          <nav className="flex flex-col items-center gap-2 w-full px-2">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) =>
                    `group relative flex h-11 w-11 items-center justify-center rounded-2xl transition-colors ${
                      isActive
                        ? 'bg-[#14534B] text-white shadow-sm'
                        : 'text-stone-500 hover:bg-[#E7F2F0] hover:text-[#14534B]'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-lg bg-[#1F2937] px-2.5 py-1 text-xs font-semibold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {user && (
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-stone-400 hover:bg-red-50 hover:text-[#D94E28] transition-colors"
          >
            <LogOut className="h-5 w-5" />
          </button>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col md:pl-[72px] min-w-0 pb-20 md:pb-0">
        {/* Clean Solid Top Header (tanpa backdrop-blur berat untuk performa 60fps) */}
        <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-[#F7F5F0] px-4 sm:px-8 py-3.5">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <form onSubmit={handleSearch} className="relative flex-1 max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul buku, penulis, ISBN, atau #tagar..."
                className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-11 pr-4 text-sm text-[#1F2937] placeholder:text-stone-400 focus:border-[#14534B] focus:outline-none focus:ring-2 focus:ring-[#14534B]/15"
              />
            </form>

            {/* Right User & Notifications */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {user ? (
                <>
                  {/* Notification Bell & Popover */}
                  <div className="relative" ref={notifContainerRef}>
                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = !notifOpen;
                        setNotifOpen(nextOpen);
                        if (nextOpen) fetchNotifications();
                      }}
                      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 hover:border-[#14534B] hover:text-[#14534B] transition-colors"
                      aria-label="Notifikasi"
                    >
                      <Bell className="h-4 w-4" />
                      {unreadCount > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D94E28] px-1 text-[10px] font-bold text-white">
                          {unreadCount}
                        </span>
                      )}
                    </button>

                    {notifOpen && (
                      <div className="absolute right-0 mt-2 z-50 w-80 sm:w-96 rounded-2xl border border-stone-200 bg-white shadow-xl overflow-hidden">
                        <div className="flex items-center justify-between border-b border-stone-100 bg-[#FBF9F5] px-4 py-3">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#14534B]">
                            Notifikasi ({unreadCount} baru)
                          </p>
                          {notifications.length > 0 && (
                            <button
                              type="button"
                              onClick={handleMarkAllRead}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#14534B] hover:bg-[#E7F2F0] transition-colors"
                            >
                              <CheckCheck className="h-3.5 w-3.5" /> Tandai telah dibaca
                            </button>
                          )}
                        </div>
                        <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                          {notifications.length === 0 ? (
                            <p className="p-6 text-center text-xs text-stone-400">
                              Semua notifikasi sudah dibaca.
                            </p>
                          ) : (
                            notifications.map((n) => (
                              <div
                                key={n.id}
                                onClick={() => handleClickNotifItem(n.id)}
                                className="cursor-pointer p-3.5 text-xs bg-[#E7F2F0]/35 hover:bg-[#E7F2F0]/70 text-[#1F2937] transition-colors"
                              >
                                <p className="font-bold text-[#14534B]">{n.title}</p>
                                <p className="mt-1 leading-relaxed">{n.message}</p>
                                <p className="mt-1.5 text-[10px] text-stone-400">
                                  {new Date(n.createdAt).toLocaleString('id-ID')}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Profile Pill */}
                  <Link
                    to="/profile"
                    className="flex items-center gap-2.5 rounded-full border border-stone-200 bg-white py-1 pl-1.5 pr-3.5 hover:border-[#14534B] transition-colors"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14534B] text-xs font-bold text-white">
                      {user.name?.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="hidden sm:block leading-tight">
                      <p className="text-xs font-bold text-[#1F2937] max-w-[130px] truncate">
                        {user.name}
                      </p>
                      <p className="font-mono text-[10px] text-stone-400">{user.nim}</p>
                    </div>
                  </Link>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-[#1F2937] hover:border-[#14534B]"
                  >
                    Masuk
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-full bg-[#14534B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3F39]"
                  >
                    Daftar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-8 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-stone-200 bg-white px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {[
            { to: '/catalog', label: 'Katalog', icon: BookOpen },
            { to: '/bookings', label: 'Booking', icon: BookmarkCheck },
            { to: '/loans', label: 'Pinjaman', icon: BookMarked },
            { to: '/history', label: 'Riwayat', icon: History },
            { to: user ? '/profile' : '/login', label: user ? 'Profil' : 'Masuk', icon: Home },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <NavLink
                key={m.to}
                to={m.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
                    isActive ? 'text-[#14534B] bg-[#E7F2F0]' : 'text-stone-500'
                  }`
                }
              >
                <Icon className="h-4 w-4 mb-0.5" />
                {m.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
