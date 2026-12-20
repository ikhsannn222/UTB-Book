'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import Modal from '@/components/Modal';
import { showError, showSuccess } from '@/components/SwalHelper';

export default function AdminFinesPage() {
  const [fines, setFines] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [payingFine, setPayingFine] = useState(null);
  const [note, setNote] = useState('');
  const [restoreCopy, setRestoreCopy] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiFetch(`/api/fines?${qs.toString()}`);
      setFines(res.data || []);
      setSummary(res.meta?.summary || null);
    } catch (err) {
      showError('Gagal Memuat Data Denda', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!payingFine) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/fines/${payingFine.id}/payment`, {
        method: 'POST',
        body: JSON.stringify({
          replacementNote: note.trim() || null,
          restoreCopyStatus: restoreCopy,
        }),
      });
      await showSuccess('Pelunasan Dikonfirmasi!', res.message);
      setPayingFine(null);
      load();
    } catch (err) {
      showError('Gagal Memproses Pelunasan', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5">
            <p className="text-xs font-bold uppercase text-red-700">Denda Belum Lunas</p>
            <p className="mt-1 text-2xl font-extrabold text-red-800">
              Rp{summary.totalUnpaidAmount.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-red-600 mt-0.5">{summary.unpaidCount} transaksi aktif</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <p className="text-xs font-bold uppercase text-emerald-700">Total Denda Lunas</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-800">
              Rp{summary.totalPaidAmount.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-emerald-600 mt-0.5">{summary.paidCount} transaksi selesai</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-xs font-bold uppercase text-stone-500">Tarif Keterlambatan</p>
            <p className="mt-1 text-2xl font-extrabold text-[#14534B]">Rp1.000 / hari</p>
            <p className="text-xs text-stone-500 mt-0.5">Otomatis memblokir akun hingga lunas</p>
          </div>
        </div>
      )}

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
              placeholder="Cari NIM, mahasiswa, atau buku..."
              className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-2.5 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm"
          >
            <option value="">Semua Status</option>
            <option value="unpaid">Belum Lunas</option>
            <option value="paid">Sudah Lunas</option>
          </select>
          <button type="submit" className="rounded-xl bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-white">
            Cari
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Mahasiswa</th>
                <th className="px-4 py-3.5">Buku</th>
                <th className="px-4 py-3.5">Jenis & Detail</th>
                <th className="px-4 py-3.5">Total Denda</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-400">
                    Memuat data denda...
                  </td>
                </tr>
              ) : fines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-500">
                    Tidak ada catatan denda.
                  </td>
                </tr>
              ) : (
                fines.map((fine) => (
                  <tr key={fine.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1F2937]">{fine.loan.user.name}</p>
                      <p className="font-mono text-xs text-stone-400">{fine.loan.user.nim}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold">{fine.loan.bookCopy.book.title}</p>
                      <p className="font-mono text-xs text-[#14534B]">
                        {fine.loan.bookCopy.inventoryCode}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-semibold capitalize">{fine.fineType.replace('_', ' ')}</span>
                      {fine.daysLate > 0 && (
                        <p className="text-red-600">Terlambat {fine.daysLate} hari</p>
                      )}
                      {fine.replacementNote && (
                        <p className="text-stone-500 mt-0.5">{fine.replacementNote}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-[#1F2937]">
                      Rp{fine.totalAmount.toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={fine.isPaid ? 'lunas' : 'belum_lunas'} />
                      {fine.paidAt && (
                        <p className="mt-0.5 text-[11px] text-stone-400">
                          {new Date(fine.paidAt).toLocaleDateString('id-ID')}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {!fine.isPaid && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingFine(fine);
                            setNote(fine.replacementNote || '');
                            setRestoreCopy(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0F3F39]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Konfirmasi Lunas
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

      <Modal
        open={Boolean(payingFine)}
        onClose={() => setPayingFine(null)}
        title="Konfirmasi Pelunasan & Pembukaan Blokir"
        maxWidth="max-w-md"
      >
        {payingFine && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="rounded-xl bg-[#FBF9F5] border border-stone-200 p-4 text-xs space-y-1">
              <p className="font-bold text-sm text-[#1F2937]">{payingFine.loan.user.name}</p>
              <p className="text-stone-500">
                Buku: {payingFine.loan.bookCopy.book.title} ({payingFine.loan.bookCopy.inventoryCode})
              </p>
              <p className="pt-1 text-base font-extrabold text-[#14534B]">
                Total Tagihan: Rp{payingFine.totalAmount.toLocaleString('id-ID')}
              </p>
            </div>

            {(payingFine.fineType === 'rusak_berat' || payingFine.fineType === 'hilang') && (
              <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={restoreCopy}
                  onChange={(e) => setRestoreCopy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#14534B]"
                />
                <span>
                  Mahasiswa telah menyerahkan buku pengganti fisik — pulihkan status eksemplar ke{' '}
                  <strong>Tersedia</strong> dan beri tahu Waiting List.
                </span>
              </label>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Catatan Verifikasi Petugas
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Lunas tunai di meja sirkulasi"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingFine(null)}
                className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-bold text-white hover:bg-[#0F3F39]"
              >
                {submitting ? 'Memproses...' : 'Konfirmasi Lunas & Buka Blokir'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
