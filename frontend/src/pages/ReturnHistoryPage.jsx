import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { History, Star, MessageSquarePlus, X } from 'lucide-react';
import api from '../services/api';
import StatusPill from '../components/StatusPill';
import { formatDateId, formatRupiah } from '../utils/formatters';
import { swalError, swalSuccess } from '../utils/swal';

/**
 * Halaman Riwayat Pengembalian & Pemberian Ulasan
 * REVISI WAJIB #8: Menampilkan riwayat pengembalian, kondisi buku, denda, status pelunasan,
 * serta tombol langsung memberikan/mengedit ulasan buku.
 */
export default function ReturnHistoryPage() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Ulasan
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/returns');
      setReturns(res.data || []);
    } catch (err) {
      swalError('Gagal Memuat Riwayat', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openReviewModal = (item) => {
    setReviewTarget(item);
    setRating(item.myReview?.rating || 5);
    setComment(item.myReview?.comment || '');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      const res = await api.post('/reviews', {
        bookId: reviewTarget.bookCopy.book.id,
        rating,
        comment: comment.trim(),
      });
      await swalSuccess('Ulasan Berhasil Disimpan!', res.message);
      setReviewTarget(null);
      load();
    } catch (err) {
      swalError('Ulasan Ditolak', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-7">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
          Arsip Bacaan & Ulasan
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#1F2937]">Riwayat Pengembalian</h1>
        <p className="mt-1 text-sm text-stone-500">
          Lihat seluruh buku yang telah Anda kembalikan, status denda, dan bagikan ulasan untuk membantu mahasiswa lain.
        </p>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-white" />
      ) : returns.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-12 text-center shadow-soft">
          <History className="mx-auto h-11 w-11 text-stone-300 mb-3" />
          <h3 className="font-serif text-xl font-bold text-[#1F2937]">Belum Ada Riwayat Pengembalian</h3>
          <p className="mt-1 text-sm text-stone-500">
            Setelah Anda mengembalikan buku di meja sirkulasi, riwayat dan tombol ulasan akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {returns.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#14534B] bg-[#E7F2F0] px-2.5 py-0.5 rounded-full">
                    {item.bookCopy.inventoryCode}
                  </span>
                  <StatusPill status={item.returnCondition || 'bagus'} />
                  {item.fine ? (
                    <StatusPill
                      status={item.fine.isPaid ? 'lunas' : 'belum_lunas'}
                      customLabel={`Denda ${formatRupiah(item.fine.totalAmount)} (${
                        item.fine.isPaid ? 'Lunas' : 'Belum Lunas'
                      })`}
                    />
                  ) : (
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Bebas Denda
                    </span>
                  )}
                </div>

                <Link
                  to={`/books/${item.bookCopy.book.id}`}
                  className="block font-serif text-xl font-bold text-[#1F2937] hover:text-[#14534B]"
                >
                  {item.bookCopy.book.title}
                </Link>
                <p className="text-xs text-stone-500">
                  Dikembalikan pada <strong>{formatDateId(item.returnedAt)}</strong> • Penulis:{' '}
                  {item.bookCopy.book.author}
                </p>

                {item.myReview && (
                  <div className="mt-2 rounded-2xl bg-[#FBF9F5] border border-stone-100 px-3.5 py-2.5 text-xs text-stone-600">
                    <div className="flex items-center gap-1 mb-1">
                      <span className="font-bold text-[#14534B]">Ulasan Anda:</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3 w-3 ${
                            n <= item.myReview.rating
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-stone-300'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="line-clamp-2">{item.myReview.comment}</p>
                  </div>
                )}
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  disabled={!item.canReviewNow}
                  onClick={() => openReviewModal(item)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#14534B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:bg-stone-200 disabled:text-stone-500 transition"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  {item.myReview ? 'Edit Ulasan' : 'Beri Ulasan'}
                </button>
                {!item.canReviewNow && (
                  <p className="mt-1 text-[11px] text-red-600">
                    Lunasi denda aktif terlebih dahulu
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tulis/Edit Ulasan (via Portal agar menutup 100% viewport tanpa celah) */}
      {reviewTarget &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setReviewTarget(null);
            }}
            className="fixed inset-0 z-[100] m-0 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase text-[#14534B]">
                    {reviewTarget.myReview ? 'Perbarui Ulasan Buku' : 'Tulis Ulasan Buku'}
                  </p>
                  <h3 className="font-serif text-xl font-bold text-[#1F2937]">
                    {reviewTarget.bookCopy.book.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold text-stone-600">Rating Bintang *</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="p-1 transition hover:scale-110"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            n <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-stone-200'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-bold text-[#1F2937]">{rating} / 5</span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-stone-600">
                    Komentar Ulasan *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tulis pendapat Anda secara sopan dan bermanfaat..."
                    className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] p-3.5 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-stone-400">
                    Sistem moderasi otomatis menolak kata kasar, SARA, promosi ilegal, dan tautan luar.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReviewTarget(null)}
                    className="rounded-full border border-stone-200 px-5 py-2 text-xs font-bold text-stone-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-full bg-[#14534B] px-6 py-2 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:opacity-50"
                  >
                    {submitting ? 'Menyimpan...' : 'Publikasikan Ulasan'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </motion.div>
  );
}
