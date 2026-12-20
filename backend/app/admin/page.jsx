'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Layers,
  GraduationCap,
  ArrowUpRight,
  BookmarkCheck,
  AlertTriangle,
  Banknote,
  RefreshCw,
  QrCode,
  RotateCcw,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import { showError, showSuccess } from '@/components/SwalHelper';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningCron, setRunningCron] = useState(false);

  const loadStats = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/dashboard/stats');
      setData(res.data);
    } catch (err) {
      showError('Gagal Memuat Statistik', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleRunScheduler = async () => {
    setRunningCron(true);
    try {
      const res = await apiFetch('/api/cron/run', { method: 'POST' });
      await showSuccess('Scheduler Selesai', res.message);
      loadStats();
    } catch (err) {
      showError('Gagal Menjalankan Scheduler', err.message);
    } finally {
      setRunningCron(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white border border-stone-200" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-white border border-stone-200" />
      </div>
    );
  }

  const { kpi, monthlyLoans, popularBooks, recentLoans, recentBookings, categoryDistribution } = data;

  const kpiCards = [
    {
      label: 'Total Judul Buku',
      value: kpi.totalTitles,
      sub: `${kpi.availableCopies} eksemplar tersedia`,
      icon: BookOpen,
      color: 'bg-[#E6F2F0] text-[#14534B]',
      href: '/admin/books',
    },
    {
      label: 'Total Eksemplar',
      value: kpi.totalCopies,
      sub: 'Terdaftar dengan QR unik',
      icon: Layers,
      color: 'bg-blue-50 text-blue-700',
      href: '/admin/copies',
    },
    {
      label: 'Mahasiswa Terdaftar',
      value: kpi.totalStudents,
      sub: `${kpi.blockedStudents} akun terblokir`,
      icon: GraduationCap,
      color: 'bg-purple-50 text-purple-700',
      href: '/admin/students',
    },
    {
      label: 'Sedang Dipinjam',
      value: kpi.activeLoans,
      sub: `${kpi.overdueLoans} melewati jatuh tempo`,
      icon: ArrowUpRight,
      color: 'bg-teal-50 text-teal-800',
      href: '/admin/loans',
    },
    {
      label: 'Booking Aktif (24 Jam)',
      value: kpi.activeBookings,
      sub: `${kpi.waitingListActive} antrean waiting list`,
      icon: BookmarkCheck,
      color: 'bg-amber-50 text-amber-700',
      href: '/admin/bookings',
    },
    {
      label: 'Buku Terlambat',
      value: kpi.overdueLoans,
      sub: 'Denda Rp1.000 / hari',
      icon: AlertTriangle,
      color: 'bg-red-50 text-red-700',
      href: '/admin/fines',
    },
    {
      label: 'Denda Belum Lunas',
      value: `Rp${kpi.unpaidFinesTotal.toLocaleString('id-ID')}`,
      sub: `${kpi.unpaidFinesCount} tanggungan aktif`,
      icon: Banknote,
      color: 'bg-orange-50 text-orange-700',
      href: '/admin/fines',
    },
    {
      label: 'Total Denda Terkumpul',
      value: `Rp${kpi.paidFinesTotal.toLocaleString('id-ID')}`,
      sub: `Total akumulasi Rp${kpi.totalFinesAll.toLocaleString('id-ID')}`,
      icon: Banknote,
      color: 'bg-emerald-50 text-emerald-700',
      href: '/admin/reports',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Actions Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#14534B] p-6 text-white shadow-lg">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            Ringkasan Real-Time Perpustakaan UTB
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold">
            Operasional & Statistik Sirkulasi
          </h2>
          <p className="mt-1 text-xs text-teal-100/80">
            Seluruh angka dihitung langsung dari database MySQL UTB-Book.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/loans"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-[#0F3F39] hover:bg-amber-300 transition shadow-sm"
          >
            <QrCode className="h-4 w-4" /> Scan Peminjaman
          </Link>
          <Link
            href="/admin/returns"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25 transition"
          >
            <RotateCcw className="h-4 w-4" /> Scan Pengembalian
          </Link>
          <button
            type="button"
            onClick={handleRunScheduler}
            disabled={runningCron}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3.5 py-2.5 text-xs font-semibold text-teal-100 hover:bg-white/10 disabled:opacity-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${runningCron ? 'animate-spin' : ''}`} />
            {runningCron ? 'Menjalankan...' : 'Cek Expiry & Denda'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-2xl border border-stone-200/80 bg-white p-5 shadow-xs hover:border-[#14534B]/40 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-stone-500">{card.label}</p>
                  <p className="mt-2 text-2xl font-extrabold text-[#1F2937]">{card.value}</p>
                  <p className="mt-1 text-xs text-stone-400">{card.sub}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Charts + Popular Books */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1F2937]">Grafik Peminjaman Bulanan</h3>
              <p className="text-xs text-stone-500">Perbandingan transaksi peminjaman & pengembalian 6 bulan terakhir</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyLoans} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#57534E' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#57534E' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E7E5E4',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="peminjaman" name="Total Peminjaman" fill="#14534B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="dikembalikan" name="Sudah Dikembalikan" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Popular Books */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#1F2937]">Buku Populer</h3>
            <Link href="/admin/books" className="text-xs font-semibold text-[#14534B] hover:underline">
              Lihat Semua
            </Link>
          </div>
          <div className="space-y-3">
            {popularBooks.map((book, idx) => (
              <div
                key={book.id}
                className="flex items-center gap-3 rounded-xl border border-stone-100 bg-[#FBF9F5] p-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#14534B] text-xs font-bold text-white">
                  #{idx + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#1F2937]">{book.title}</p>
                  <p className="truncate text-xs text-stone-500">
                    {book.author} • {book.borrowCount}x dipinjam
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {book.averageRating || '-'}
                  </span>
                  <p className="text-[11px] text-stone-500">
                    {book.availableCopies}/{book.totalCopies} rak
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Distribusi Kategori */}
          <div className="mt-5 pt-4 border-t border-stone-100">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500 mb-2">
              Koleksi per Kategori Prodi
            </p>
            <div className="flex flex-wrap gap-2">
              {categoryDistribution.map((c) => (
                <span
                  key={c.name}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700"
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name} ({c.books})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#1F2937]">Aktivitas Peminjaman Terbaru</h3>
            <Link href="/admin/loans" className="text-xs font-semibold text-[#14534B] hover:underline">
              Kelola
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-100 text-xs uppercase text-stone-500">
                  <th className="py-2 pr-3">Mahasiswa</th>
                  <th className="py-2 pr-3">Buku</th>
                  <th className="py-2 pr-3">Jatuh Tempo</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recentLoans.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-[#1F2937]">{l.user.name}</p>
                      <p className="text-xs text-stone-400">{l.user.nim}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-stone-800 line-clamp-1">{l.bookCopy.book.title}</p>
                      <p className="text-xs font-mono text-stone-400">{l.bookCopy.inventoryCode}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-stone-600">
                      {new Date(l.dueDate).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#1F2937]">Booking Terbaru</h3>
            <Link href="/admin/bookings" className="text-xs font-semibold text-[#14534B] hover:underline">
              Kelola
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-100 text-xs uppercase text-stone-500">
                  <th className="py-2 pr-3">Kode & Mahasiswa</th>
                  <th className="py-2 pr-3">Buku</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-[#1F2937]">{b.user.name}</p>
                      <p className="text-xs font-mono text-stone-400">{b.bookingCode}</p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-stone-800 line-clamp-1">{b.bookCopy.book.title}</p>
                      <p className="text-xs font-mono text-stone-400">{b.bookCopy.inventoryCode}</p>
                    </td>
                    <td className="py-2.5">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
