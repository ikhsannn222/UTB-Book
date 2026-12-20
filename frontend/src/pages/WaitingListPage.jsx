import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Trash2, BookmarkCheck } from 'lucide-react';
import api from '../services/api';
import StatusPill from '../components/StatusPill';
import { formatDateTimeId } from '../utils/formatters';
import { swalConfirm, swalError, swalSuccess } from '../utils/swal';

export default function WaitingListPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/waiting-list');
      setItems(res.data || []);
    } catch (err) {
      swalError('Gagal Memuat Waiting List', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleLeave = async (item) => {
    const yes = await swalConfirm({
      title: 'Keluar dari Antrean?',
      text: `Hapus "${item.book.title}" dari daftar tunggu Anda?`,
      confirmText: 'Ya, Keluar',
      danger: true,
    });
    if (!yes) return;
    try {
      await api.delete(`/waiting-list/${item.id}`);
      await swalSuccess('Berhasil', 'Anda telah keluar dari daftar tunggu.');
      load();
    } catch (err) {
      swalError('Gagal', err.message);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-7">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
          Daftar Tunggu Koleksi
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#1F2937]">Waiting List Saya</h1>
        <p className="mt-1 text-sm text-stone-500">
          Ketika buku yang Anda tunggu kembali tersedia di rak, sistem akan segera mengirimkan notifikasi.
        </p>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-3xl bg-white" />
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center shadow-soft">
          <Clock className="mx-auto h-11 w-11 text-stone-300 mb-3" />
          <h3 className="font-serif text-xl font-bold text-[#1F2937]">Belum Ada Waiting List</h3>
          <p className="mt-1 text-sm text-stone-500">
            Jika menemukan buku di katalog dengan stok habis, tekan tombol "Ingatkan Saya".
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {item.queuePosition && (
                    <span className="rounded-full bg-[#14534B] px-3 py-0.5 font-mono text-xs font-bold text-white">
                      Urutan Antrean #{item.queuePosition}
                    </span>
                  )}
                  <StatusPill status={item.status} />
                </div>
                <Link
                  to={`/books/${item.book.id}`}
                  className="block font-serif text-xl font-bold text-[#1F2937] hover:text-[#14534B]"
                >
                  {item.book.title}
                </Link>
                <p className="text-xs text-stone-500">
                  Terdaftar: {formatDateTimeId(item.createdAt)} • Stok tersedia saat ini:{' '}
                  <strong className="text-[#14534B]">{item.bookAvailableCount}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.bookAvailableCount > 0 && ['waiting', 'notified'].includes(item.status) && (
                  <Link
                    to={`/books/${item.book.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#14534B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3F39]"
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" /> Booking Sekarang
                  </Link>
                )}
                {item.status === 'waiting' && (
                  <button
                    type="button"
                    onClick={() => handleLeave(item)}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3.5 py-2 text-xs font-bold text-[#D94E28] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Batalkan
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
