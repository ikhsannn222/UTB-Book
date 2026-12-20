'use client';

import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import { showError } from '@/components/SwalHelper';

export default function AdminReportsPage() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const res = await apiFetch(`/api/reports?${qs.toString()}`);
      setReport(res.data);
    } catch (err) {
      showError('Gagal Memuat Laporan', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    if (!report?.loans?.length) return;
    const headers = ['NIM', 'Mahasiswa', 'Buku', 'Kode Eksemplar', 'Tgl Pinjam', 'Jatuh Tempo', 'Status', 'Kondisi', 'Denda'];
    const rows = report.loans.map((l) => [
      l.user.nim,
      `"${l.user.name}"`,
      `"${l.bookCopy.book.title}"`,
      l.bookCopy.inventoryCode,
      new Date(l.loanDate).toISOString().slice(0, 10),
      new Date(l.dueDate).toISOString().slice(0, 10),
      l.status,
      l.returnCondition || '-',
      l.fine?.totalAmount || 0,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-utb-book-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">Dari Tanggal</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-xl border border-stone-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-500">Sampai Tanggal</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-xl border border-stone-200 px-3 py-2 text-sm" />
          </div>
          <button type="button" onClick={load} className="rounded-xl bg-[#1F2937] px-4 py-2 text-sm font-semibold text-white">
            Terapkan Filter
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-bold text-[#14534B] hover:bg-[#E6F2F0]"
          >
            <Download className="h-4 w-4" /> Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2 text-xs font-bold text-white"
          >
            <Printer className="h-4 w-4" /> Cetak Laporan
          </button>
        </div>
      </div>

      {loading || !report ? (
        <p className="text-sm text-stone-400">Menyusun laporan perpustakaan...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold text-stone-500">Total Peminjaman</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1F2937]">{report.summary.totalLoans}</p>
              <p className="text-xs text-stone-400">{report.summary.returnedLoans} sudah kembali</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold text-stone-500">Total Booking</p>
              <p className="mt-1 text-2xl font-extrabold text-[#14534B]">{report.summary.totalBookings}</p>
              <p className="text-xs text-stone-400">
                {report.summary.bookingSummary.selesai} selesai • {report.summary.bookingSummary.hangus} hangus
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold text-stone-500">Denda Lunas</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                Rp{report.summary.totalFinesPaid.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <p className="text-xs font-semibold text-stone-500">Denda Tertunggak</p>
              <p className="mt-1 text-2xl font-extrabold text-red-700">
                Rp{report.summary.totalFinesUnpaid.toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
            <div className="border-b border-stone-100 px-5 py-4">
              <h3 className="text-sm font-bold text-[#1F2937]">Rincian Transaksi Sirkulasi</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#FBF9F5] font-bold uppercase text-stone-500">
                    <th className="px-5 py-3">Mahasiswa</th>
                    <th className="px-4 py-3">Buku & Eksemplar</th>
                    <th className="px-4 py-3">Pinjam / Tempo</th>
                    <th className="px-4 py-3">Status & Kondisi</th>
                    <th className="px-5 py-3 text-right">Denda</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {report.loans.map((l) => (
                    <tr key={l.id}>
                      <td className="px-5 py-3">
                        <p className="font-bold text-[#1F2937]">{l.user.name}</p>
                        <p className="font-mono text-stone-400">{l.user.nim}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{l.bookCopy.book.title}</p>
                        <p className="font-mono text-[#14534B]">{l.bookCopy.inventoryCode}</p>
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {new Date(l.loanDate).toLocaleDateString('id-ID')} →{' '}
                        {new Date(l.dueDate).toLocaleDateString('id-ID')}
                      </td>
                      <td className="px-4 py-3 space-x-1">
                        <StatusBadge status={l.status} />
                        {l.returnCondition && <StatusBadge status={l.returnCondition} />}
                      </td>
                      <td className="px-5 py-3 text-right font-bold">
                        Rp{(l.fine?.totalAmount || 0).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
