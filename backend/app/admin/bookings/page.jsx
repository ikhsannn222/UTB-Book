'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, XCircle, Search } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiFetch(`/api/bookings?${qs.toString()}`);
      setBookings(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Booking', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleCancel = async (b) => {
    const yes = await confirmAction({
      title: `Batalkan Booking ${b.bookingCode}?`,
      text: `Stok eksemplar ${b.bookCopy.inventoryCode} akan dikembalikan menjadi tersedia.`,
      confirmText: 'Ya, Batalkan',
      danger: true,
    });
    if (!yes) return;
    try {
      const res = await apiFetch(`/api/bookings/${b.id}/cancel`, { method: 'POST' });
      await showSuccess('Booking Dibatalkan', res.message);
      load();
    } catch (err) {
      showError('Gagal Membatalkan', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex flex-wrap items-center gap-2.5 flex-1"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode booking, NIM, mahasiswa, judul..."
              className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-2.5 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm"
          >
            <option value="">Semua Status</option>
            <option value="aktif">Aktif (24 Jam)</option>
            <option value="selesai">Selesai (Diambil)</option>
            <option value="batal">Dibatalkan</option>
            <option value="hangus">Hangus</option>
          </select>
          <button type="submit" className="rounded-xl bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-white">
            Filter
          </button>
        </form>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-bold text-[#14534B] hover:bg-[#E6F2F0]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Sinkronkan Expiry 24 Jam
        </button>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Kode Booking</th>
                <th className="px-4 py-3.5">Mahasiswa</th>
                <th className="px-4 py-3.5">Buku & Eksemplar</th>
                <th className="px-4 py-3.5">Batas Waktu 24 Jam</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-400">
                    Memuat booking...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-500">
                    Belum ada data booking.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#14534B]">
                      {b.bookingCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#1F2937]">{b.user.name}</p>
                      <p className="font-mono text-xs text-stone-400">{b.user.nim}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{b.bookCopy.book.title}</p>
                      <p className="font-mono text-xs text-stone-500">{b.bookCopy.inventoryCode}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">
                      {new Date(b.expiresAt).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {b.status === 'aktif' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Batalkan
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
