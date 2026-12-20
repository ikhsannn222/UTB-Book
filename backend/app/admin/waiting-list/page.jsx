'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

export default function AdminWaitingListPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const res = await apiFetch(`/api/waiting-list${qs}`);
      setItems(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Waiting List', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleCancel = async (item) => {
    const yes = await confirmAction({
      title: 'Batalkan Antrean?',
      text: `Keluarkan ${item.user.name} dari waiting list buku "${item.book.title}"?`,
      confirmText: 'Ya, Keluarkan',
      danger: true,
    });
    if (!yes) return;
    try {
      await apiFetch(`/api/waiting-list/${item.id}`, { method: 'DELETE' });
      await showSuccess('Berhasil', 'Antrean telah dibatalkan.');
      load();
    } catch (err) {
      showError('Gagal', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5">
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">Daftar Tunggu (Waiting List)</h2>
          <p className="text-xs text-stone-500">
            Buku yang memiliki antrean aktif otomatis memblokir perpanjangan masa pinjam peminjam saat ini.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2 text-sm"
        >
          <option value="">Semua Status</option>
          <option value="waiting">Menunggu</option>
          <option value="notified">Sudah Diberitahu</option>
          <option value="fulfilled">Terpenuhi</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Antrean</th>
                <th className="px-4 py-3.5">Mahasiswa</th>
                <th className="px-4 py-3.5">Judul Buku</th>
                <th className="px-4 py-3.5">Tgl Daftar</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-400">
                    Memuat waiting list...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-500">
                    Belum ada antrean waiting list.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#14534B]">
                      {item.queuePosition ? `#${item.queuePosition}` : '-'}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#1F2937]">{item.user.name}</p>
                      <p className="text-xs text-stone-400">
                        {item.user.nim} • WA: {item.user.whatsappNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{item.book.title}</p>
                      <p className="text-xs text-stone-500">
                        Stok tersedia saat ini: {item.bookAvailableCount}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">
                      {new Date(item.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {item.status === 'waiting' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Batalkan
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
