'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import QrScannerBox from '@/components/QrScannerBox';
import StatusBadge from '@/components/StatusBadge';
import { showError, showSuccess } from '@/components/SwalHelper';

export default function AdminReturnsPage() {
  const [lookup, setLookup] = useState(null);
  const [condition, setCondition] = useState('bagus');
  const [payImmediately, setPayImmediately] = useState(true);
  const [damageFineAmount, setDamageFineAmount] = useState(0);
  const [replacementNote, setReplacementNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch(`/api/returns${qs}`);
      setHistory(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Riwayat', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleScanBook = async (code) => {
    try {
      const res = await apiFetch(`/api/returns/lookup?code=${encodeURIComponent(code)}`);
      setLookup(res.data);
      setCondition('bagus');
      setPayImmediately(true);
      setDamageFineAmount(0);
      setReplacementNote('');
    } catch (err) {
      setLookup(null);
      showError('Scan Pengembalian Gagal', err.message);
    }
  };

  const handleProcessReturn = async (e) => {
    e.preventDefault();
    if (!lookup) return;

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/returns', {
        method: 'POST',
        body: JSON.stringify({
          qrCode: lookup.copy.inventoryCode,
          condition,
          payImmediately: ['bagus', 'rusak_ringan'].includes(condition) ? payImmediately : false,
          damageFineAmount: condition === 'bagus' ? 0 : Number(damageFineAmount || 0),
          replacementNote: replacementNote.trim() || null,
        }),
      });

      const waitersInfo =
        res.data?.notifiedWaiters > 0
          ? ` ${res.data.notifiedWaiters} peminat di Waiting List telah diberitahu.`
          : '';
      await showSuccess('Pengembalian Diproses!', `${res.message}${waitersInfo}`);
      setLookup(null);
      loadHistory();
    } catch (err) {
      showError('Gagal Memproses Pengembalian', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isSevere = condition === 'rusak_berat' || condition === 'hilang';
  const totalEstimatedFine =
    (lookup?.calculation?.lateFineAmount || 0) +
    (condition !== 'bagus' ? Number(damageFineAmount || 0) : 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scanner QR Pengembalian */}
        <div className="space-y-4">
          <QrScannerBox
            label="Scan QR Buku yang Dikembalikan (1x Scan)"
            activeHint="Cukup scan stiker QR buku — sistem otomatis menemukan peminjam terakhir"
            placeholder="Ketik kode QR buku (contoh: UTB-BK01-002)"
            onScan={handleScanBook}
          />
          <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs text-stone-600 space-y-1.5">
            <p className="font-bold text-[#14534B]">Aturan Pengembalian & Denda UTB-Book:</p>
            <p>• Keterlambatan dikenakan denda otomatis <strong>Rp1.000 / hari / buku</strong>.</p>
            <p>• Kondisi <strong>Rusak Berat / Hilang</strong> otomatis membekukan akun mahasiswa sampai buku fisik diganti & diverifikasi petugas.</p>
            <p>• Jika buku kembali tersedia dan ada antrean <strong>Waiting List</strong>, sistem otomatis mengirim notifikasi ketersediaan.</p>
          </div>
        </div>

        {/* Detail & Form Kondisi Pengembalian */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          {!lookup ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-stone-400">
              <RotateCcw className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm font-semibold text-stone-600">Menunggu Scan QR Buku</p>
              <p className="mt-1 text-xs max-w-xs">
                Scan stiker QR buku atau ketik kode inventaris (misal <code className="font-mono text-[#14534B]">UTB-BK01-002</code>) untuk melihat detail peminjaman dan menghitung denda otomatis.
              </p>
            </div>
          ) : (
            <form onSubmit={handleProcessReturn} className="space-y-4">
              <div className="rounded-xl bg-[#FBF9F5] border border-stone-200 p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#14534B]">
                    {lookup.copy.inventoryCode}
                  </span>
                  <StatusBadge status={lookup.calculation.isOverdue ? 'terlambat' : 'aktif'} />
                </div>
                <p className="font-bold text-base text-[#1F2937]">{lookup.copy.book.title}</p>
                <p className="text-xs text-stone-600">
                  Peminjam: <strong>{lookup.loan.user.name}</strong> ({lookup.loan.user.nim})
                </p>
                <p className="text-xs text-stone-500">
                  Pinjam: {new Date(lookup.loan.loanDate).toLocaleDateString('id-ID')} • Jatuh Tempo:{' '}
                  <strong>{new Date(lookup.loan.dueDate).toLocaleDateString('id-ID')}</strong>
                </p>
              </div>

              {lookup.calculation.isOverdue && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Terlambat {lookup.calculation.daysLate} hari — Denda Keterlambatan: Rp
                      {lookup.calculation.lateFineAmount.toLocaleString('id-ID')}
                    </p>
                    <p className="mt-0.5 text-red-700/80">
                      Tarif Rp{lookup.calculation.finePerDay.toLocaleString('id-ID')}/hari.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-stone-700">
                  Kondisi Fisik Buku Saat Dikembalikan *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { value: 'bagus', label: 'Bagus' },
                    { value: 'rusak_ringan', label: 'Rusak Ringan' },
                    { value: 'rusak_berat', label: 'Rusak Berat' },
                    { value: 'hilang', label: 'Hilang' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCondition(opt.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        condition === opt.value
                          ? 'border-[#14534B] bg-[#14534B] text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {condition !== 'bagus' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">
                      Biaya Denda Kerusakan / Penggantian (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={damageFineAmount}
                      onChange={(e) => setDamageFineAmount(Number(e.target.value))}
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-stone-600">
                      Catatan Kondisi / Penggantian
                    </label>
                    <input
                      value={replacementNote}
                      onChange={(e) => setReplacementNote(e.target.value)}
                      placeholder="Contoh: Sampul sobek / Wajib ganti buku baru"
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {isSevere && (
                <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800">
                  <strong>Perhatian:</strong> Kondisi <strong>{condition.replace('_', ' ')}</strong> akan
                  membekukan akun mahasiswa dan mengubah status eksemplar menjadi <em>Rusak / Hilang</em>{' '}
                  hingga penggantian buku fisik diverifikasi pada menu Denda & Pelunasan.
                </div>
              )}

              {!isSevere && totalEstimatedFine > 0 && (
                <div className="rounded-xl border border-stone-200 bg-[#FBF9F5] p-3.5 space-y-2">
                  <p className="text-xs font-bold text-[#1F2937]">
                    Total Denda: Rp{totalEstimatedFine.toLocaleString('id-ID')}
                  </p>
                  <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payImmediately}
                      onChange={(e) => setPayImmediately(e.target.checked)}
                      className="h-4 w-4 accent-[#14534B]"
                    />
                    <span>
                      Mahasiswa langsung melunasi denda di meja sirkulasi (buka blokir akun otomatis)
                    </span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14534B] py-3 text-sm font-bold text-white hover:bg-[#0F3F39] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Memproses Pengembalian...' : 'Proses Pengembalian Buku'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Riwayat Pengembalian */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-5">
          <h3 className="text-base font-bold text-[#1F2937]">Riwayat Pengembalian</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadHistory();
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari mahasiswa atau buku..."
                className="rounded-xl border border-stone-200 bg-[#FBF9F5] py-2 pl-8 pr-3 text-xs"
              />
            </div>
            <button type="submit" className="rounded-xl bg-[#1F2937] px-3.5 py-2 text-xs font-semibold text-white">
              Cari
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3">Mahasiswa</th>
                <th className="px-4 py-3">Buku & Eksemplar</th>
                <th className="px-4 py-3">Tgl Kembali</th>
                <th className="px-4 py-3">Kondisi</th>
                <th className="px-5 py-3">Denda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-stone-400">
                    Memuat riwayat pengembalian...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-stone-500">
                    Belum ada riwayat pengembalian.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3">
                      <p className="font-bold text-[#1F2937]">{item.user.name}</p>
                      <p className="font-mono text-xs text-stone-400">{item.user.nim}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{item.bookCopy.book.title}</p>
                      <p className="font-mono text-xs text-[#14534B]">{item.bookCopy.inventoryCode}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">
                      {item.returnedAt ? new Date(item.returnedAt).toLocaleString('id-ID') : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.returnCondition || 'bagus'} />
                    </td>
                    <td className="px-5 py-3 text-xs">
                      {item.fine ? (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-800">
                            Rp{item.fine.totalAmount.toLocaleString('id-ID')}
                          </span>
                          <StatusBadge status={item.fine.isPaid ? 'lunas' : 'belum_lunas'} />
                        </div>
                      ) : (
                        <span className="text-emerald-700 font-semibold">Rp0 (Tepat Waktu)</span>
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
