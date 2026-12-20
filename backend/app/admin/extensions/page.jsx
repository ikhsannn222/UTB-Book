'use client';

import { useEffect, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

export default function AdminExtensionsPage() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/loans?status=open');
      setLoans(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Data', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleExtend = async (loan) => {
    const yes = await confirmAction({
      title: 'Perpanjang Masa Pinjam +7 Hari?',
      text: `Perpanjang peminjaman "${loan.bookCopy.book.title}" untuk ${loan.user.name}?`,
      confirmText: 'Ya, Perpanjang +7 Hari',
    });
    if (!yes) return;
    try {
      const res = await apiFetch(`/api/loans/${loan.id}/extend`, { method: 'POST' });
      await showSuccess('Berhasil Diperpanjang', res.message);
      load();
    } catch (err) {
      showError('Perpanjangan Ditolak', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-base font-bold text-[#1F2937]">Kelola Perpanjangan Masa Pinjam</h2>
        <p className="text-xs text-stone-500 mt-1">
          Aturan sistem: Maksimal 1x perpanjangan (+7 hari), belum melewati jatuh tempo, dan tidak ada
          peminat lain di daftar Waiting List.
        </p>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Mahasiswa</th>
                <th className="px-4 py-3.5">Buku</th>
                <th className="px-4 py-3.5">Jatuh Tempo</th>
                <th className="px-4 py-3.5">Status Perpanjangan</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-stone-400">
                    Memuat peminjaman aktif...
                  </td>
                </tr>
              ) : loans.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-stone-500">
                    Tidak ada peminjaman aktif saat ini.
                  </td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1F2937]">{loan.user.name}</p>
                      <p className="font-mono text-xs text-stone-400">{loan.user.nim}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{loan.bookCopy.book.title}</p>
                      <p className="font-mono text-xs text-[#14534B]">{loan.bookCopy.inventoryCode}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold">{new Date(loan.dueDate).toLocaleDateString('id-ID')}</p>
                      <StatusBadge status={loan.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold">Diperpanjang: {loan.extensionCount} / 1x</p>
                      {loan.extendBlockReason && (
                        <p className="text-amber-700 mt-0.5">{loan.extendBlockReason}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={!loan.canExtend}
                        onClick={() => handleExtend(loan)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed transition"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" /> Perpanjang +7 Hari
                      </button>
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
