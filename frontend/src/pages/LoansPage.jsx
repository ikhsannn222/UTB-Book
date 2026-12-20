import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookMarked, CalendarPlus, AlertTriangle, Info } from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import StatusPill from '../components/StatusPill';
import { formatDateId, formatRupiah } from '../utils/formatters';
import { swalConfirm, swalError, swalSuccess } from '../utils/swal';

export default function LoansPage() {
  const { fetchMe } = useAuthStore();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extendingId, setExtendingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/loans?status=open');
      setLoans(res.data || []);
    } catch (err) {
      swalError('Gagal Memuat Peminjaman', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleExtend = async (loan) => {
    const yes = await swalConfirm({
      title: `Perpanjang "${loan.bookCopy.book.title}"?`,
      text: 'Masa pinjam akan bertambah +7 hari dari tanggal jatuh tempo saat ini. Perpanjangan hanya dapat dilakukan 1 kali.',
      confirmText: 'Ya, Perpanjang +7 Hari',
    });
    if (!yes) return;

    setExtendingId(loan.id);
    try {
      const res = await api.post(`/loans/${loan.id}/extend`);
      await swalSuccess('Perpanjangan Berhasil!', res.message);
      await fetchMe();
      load();
    } catch (err) {
      swalError('Perpanjangan Ditolak', err.message);
    } finally {
      setExtendingId(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
            Sirkulasi Aktif
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#1F2937]">Pinjaman Aktif Saya</h1>
          <p className="mt-1 text-sm text-stone-500">
            Durasi standar 7 hari. Perpanjangan +7 hari (maks 1x) dapat dilakukan sebelum jatuh tempo
            selama tidak ada peminat lain di Waiting List.
          </p>
        </div>
        <Link
          to="/history"
          className="rounded-full border border-stone-200 bg-white px-5 py-2.5 text-xs font-bold text-[#14534B] hover:border-[#14534B]"
        >
          Lihat Riwayat Pengembalian
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-3xl bg-white" />
          <div className="h-36 animate-pulse rounded-3xl bg-white" />
        </div>
      ) : loans.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center shadow-soft">
          <BookMarked className="mx-auto h-11 w-11 text-stone-300 mb-3" />
          <h3 className="font-serif text-xl font-bold text-[#1F2937]">Tidak Ada Pinjaman Aktif</h3>
          <p className="mt-1 text-sm text-stone-500">
            Jelajahi katalog UTB-Book untuk membooking dan meminjam koleksi buku kampus.
          </p>
          <Link
            to="/catalog"
            className="mt-5 inline-block rounded-full bg-[#14534B] px-6 py-2.5 text-xs font-bold text-white"
          >
            Jelajahi Katalog
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => (
            <div
              key={loan.id}
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#14534B] bg-[#E7F2F0] px-2.5 py-0.5 rounded-full">
                    {loan.bookCopy.inventoryCode}
                  </span>
                  <StatusPill status={loan.status} />
                  {loan.extensionCount > 0 && (
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                      Sudah Diperpanjang 1x
                    </span>
                  )}
                </div>

                <Link
                  to={`/books/${loan.bookCopy.book.id}`}
                  className="block font-serif text-xl font-bold text-[#1F2937] hover:text-[#14534B]"
                >
                  {loan.bookCopy.book.title}
                </Link>

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-stone-600">
                  <span>
                    Tanggal Pinjam: <strong>{formatDateId(loan.loanDate)}</strong>
                  </span>
                  <span>
                    Jatuh Tempo:{' '}
                    <strong className={loan.isPastDue ? 'text-[#D94E28]' : 'text-[#14534B]'}>
                      {formatDateId(loan.dueDate)}
                    </strong>
                  </span>
                </div>

                {loan.fine && !loan.fine.isPaid && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Denda keterlambatan berjalan: {formatRupiah(loan.fine.totalAmount)} (
                    {loan.fine.daysLate} hari)
                  </div>
                )}
              </div>

              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!loan.canExtend || extendingId === loan.id}
                  onClick={() => handleExtend(loan)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#14534B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:bg-stone-200 disabled:text-stone-500 disabled:cursor-not-allowed transition"
                >
                  <CalendarPlus className="h-4 w-4" />
                  {extendingId === loan.id ? 'Memproses...' : 'Perpanjang Pinjaman (+7 Hari)'}
                </button>
                {!loan.canExtend && loan.extendBlockReason && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    {loan.extendBlockReason}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
