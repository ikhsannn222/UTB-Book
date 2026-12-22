import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Star,
  BookmarkCheck,
  BellRing,
  BookOpen,
  MapPin,
  MessageSquare,
  Send,
  CheckCircle2,
} from 'lucide-react';
import api, { resolveCoverUrl } from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import { parseTags, formatDateId } from '../utils/formatters';
import { swalConfirm, swalError, swalSuccess } from '../utils/swal';
import StatusPill from '../components/StatusPill';

/**
 * Halaman Detail Buku — Split Hero & Content Sheet 2 Kolom (PDF hal. 29 & 31)
 * REVISI WAJIB #1: Jumlah ulasan bisa diklik -> otomatis scroll ke bagian ulasan + fitur Lihat Semua
 * REVISI WAJIB #5: Tombol Kembali
 */
export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, summary, fetchMe } = useAuthStore();
  const reviewsRef = useRef(null);

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Reviews UI state (Revisi #1: Lihat Semua)
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBook = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/books/${id}`);
      const data = res.data;
      setBook(data);
      if (data?.userContext?.myReview) {
        setRating(data.userContext.myReview.rating);
        setComment(data.userContext.myReview.comment);
      }
    } catch (err) {
      swalError('Buku Tidak Ditemukan', err.message);
      navigate('/catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBook();
  }, [id]);

  const scrollToReviews = () => {
    reviewsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBooking = async () => {
    if (!user) {
      return navigate('/login');
    }
    const yes = await swalConfirm({
      title: `Booking "${book.title}"?`,
      text: 'Eksemplar akan dikunci untuk Anda selama 24 jam. Tunjukkan QR Anggota ke petugas meja sirkulasi sebelum batas waktu berakhir.',
      confirmText: 'Ya, Booking 24 Jam',
    });
    if (!yes) return;

    setActionLoading(true);
    try {
      const res = await api.post('/bookings', { bookId: book.id });
      await swalSuccess('Tiket Booking Terbit!', res.message);
      await fetchMe();
      loadBook();
    } catch (err) {
      swalError('Booking Tidak Dapat Diproses', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinWaitingList = async () => {
    if (!user) return navigate('/login');
    setActionLoading(true);
    try {
      const res = await api.post('/waiting-list', { bookId: book.id });
      await swalSuccess('Masuk Daftar Tunggu!', res.message);
      loadBook();
    } catch (err) {
      swalError('Gagal Masuk Waiting List', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      return swalError('Ulasan Kosong', 'Tuliskan komentar ulasan Anda terlebih dahulu.');
    }
    setSubmittingReview(true);
    try {
      const res = await api.post('/reviews', {
        bookId: book.id,
        rating,
        comment: comment.trim(),
      });
      await swalSuccess('Ulasan Tersimpan', res.message);
      loadBook();
    } catch (err) {
      swalError('Ulasan Ditolak', err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading || !book) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-32 animate-pulse rounded-full bg-stone-200" />
        <div className="h-80 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  const cover = resolveCoverUrl(book.coverImage);
  const available = book.stock?.available ?? 0;
  const total = book.stock?.total ?? 0;
  const tags = parseTags(book.tags);
  const visibleReviews = (book.reviews || []).filter((r) => !r.isHidden);
  const displayedReviews = showAllReviews ? visibleReviews : visibleReviews.slice(0, 3);
  const ctx = book.userContext;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* REVISI WAJIB #5: Tombol Kembali */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:border-[#14534B] hover:text-[#14534B] transition shadow-xs"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali
      </button>

      {/* Split Hero Section (PDF hal. 29 & 31) */}
      <div className="relative">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center px-2 sm:px-6 pt-2 pb-6">
          {/* Book Cover with Soft Drop Shadow */}
          <div className="md:col-span-4 lg:col-span-3 flex justify-center">
            <div className="aspect-[3/4] w-56 sm:w-64 overflow-hidden rounded-2xl bg-[#14534B] shadow-book border border-white/60 transition-transform duration-200 hover:-translate-y-1">
              {cover ? (
                <img src={cover} alt={book.title} decoding="async" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
                  <BookOpen className="h-10 w-10 text-amber-300 mb-3" />
                  <p className="font-serif text-lg font-bold">{book.title}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Title & Primary Pill Actions */}
          <div className="md:col-span-8 lg:col-span-9 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#E7F2F0] px-3 py-1 text-xs font-bold text-[#14534B]">
                {book.categoryProdi}
              </span>
              {book.isNewCollection && (
                <span className="rounded-full bg-[#F59E0B] px-3 py-1 text-xs font-bold text-white">
                  Koleksi Baru
                </span>
              )}
              <StatusPill status={available > 0 ? 'tersedia' : 'habis'} />
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight text-[#1F2937]">
              {book.title}
            </h1>
            <p className="text-base font-medium text-stone-600">{book.author}</p>

            {/* Rating + REVISI WAJIB #1: Jumlah Ulasan Bisa Diklik -> Smooth Scroll ke Bagian Ulasan */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="inline-flex items-center gap-1.5 font-bold text-[#1F2937]">
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                <span>{book.averageRating > 0 ? book.averageRating : 'Belum ada rating'}</span>
              </div>
              <button
                type="button"
                onClick={scrollToReviews}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-200 px-3.5 py-1 text-xs font-bold text-[#14534B] hover:bg-[#E7F2F0] hover:border-[#14534B] transition cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {book.reviewCount || 0} Ulasan (Lihat)
              </button>
              <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                <MapPin className="h-3.5 w-3.5 text-[#14534B]" /> {book.rackLocation}
              </span>
            </div>

            {/* Action Pill Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {ctx?.activeBooking ? (
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F59E0B] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-amber-600 transition"
                >
                  <CheckCircle2 className="h-4 w-4" /> Lihat Tiket Booking Aktif Anda
                </Link>
              ) : ctx?.activeLoan ? (
                <Link
                  to="/loans"
                  className="inline-flex items-center gap-2 rounded-full bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-blue-800 transition"
                >
                  <BookOpen className="h-4 w-4" /> Sedang Anda Pinjam (Lihat Detail)
                </Link>
              ) : available > 0 ? (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleBooking}
                  className="inline-flex items-center gap-2 rounded-full bg-[#1F2937] px-7 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#14534B] disabled:opacity-50 transition"
                >
                  <BookmarkCheck className="h-4 w-4" />
                  {actionLoading ? 'Mengunci Stok...' : 'Booking Buku (Tahan 24 Jam)'}
                </button>
              ) : ctx?.inWaitingList ? (
                <Link
                  to="/waiting-list"
                  className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-6 py-3 text-sm font-bold text-amber-800"
                >
                  <BellRing className="h-4 w-4" /> Anda di Antrean Ke-{ctx.waitingListPosition} (Waiting List)
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleJoinWaitingList}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D94E28] px-7 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-orange-700 disabled:opacity-50 transition"
                >
                  <BellRing className="h-4 w-4" />
                  {actionLoading ? 'Mendaftar...' : 'Ingatkan Saya (Masuk Waiting List)'}
                </button>
              )}

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-stone-600">
                  Stok tersedia: <strong className="text-[#14534B]">{available}</strong> dari{' '}
                  <strong>{total}</strong> eksemplar
                </span>

                {/* POIN 2: Tampilkan Kuota Pinjaman Mahasiswa secara jelas di halaman Detail Buku */}
                {user && user.role === 'mahasiswa' && (() => {
                  const used = ctx?.quotaUsed ?? summary?.quotaUsed ?? 0;
                  const max = ctx?.quotaMax ?? summary?.quotaMax ?? 2;
                  const remaining = Math.max(max - used, 0);
                  const isFull = remaining === 0;
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-bold ${
                        ctx?.isBlocked || user.isBlocked
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : isFull
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-[#14534B]/25 bg-[#E7F2F0] text-[#14534B]'
                      }`}
                    >
                      Kuota Pinjam Anda: {used} / {max} buku
                      <span className="font-medium opacity-80">
                        {ctx?.isBlocked || user.isBlocked
                          ? '(Akun Terblokir)'
                          : isFull
                          ? '(Penuh)'
                          : `(Sisa ${remaining} slot)`}
                      </span>
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* White Content Sheet — 2 Columns (PDF hal. 29) */}
        <div className="rounded-3xl border border-stone-200/80 bg-white p-6 sm:p-10 shadow-soft grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Wider Column: Synopsis & Reviews */}
          <div className="lg:col-span-8 space-y-10">
            <section>
              <h2 className="font-serif text-xl font-bold text-[#1F2937] mb-3">Sinopsis Buku</h2>
              <p className="editorial-prose text-sm text-stone-600 whitespace-pre-line">
                {book.synopsis || 'Belum ada sinopsis yang tercatat untuk buku ini.'}
              </p>

              {tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <Link
                      key={t}
                      to={`/catalog?tag=${encodeURIComponent(t)}`}
                      className="rounded-full bg-[#F7F5F0] px-3 py-1 text-xs font-semibold text-[#14534B] hover:bg-[#E7F2F0] transition"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Reviews Section (Target Scroll dari Revisi #1) */}
            <section ref={reviewsRef} id="reviews-section" className="border-t border-stone-100 pt-8 space-y-6 scroll-mt-24">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#1F2937]">
                    Ulasan Pembaca ({visibleReviews.length})
                  </h2>
                  <p className="text-xs text-stone-500">
                    Ulasan terverifikasi dari mahasiswa yang telah menyelesaikan peminjaman.
                  </p>
                </div>

                {/* REVISI WAJIB #1: Fitur Lihat Semua Ulasan */}
                {visibleReviews.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReviews((prev) => !prev)}
                    className="rounded-full border border-[#14534B]/30 px-4 py-1.5 text-xs font-bold text-[#14534B] hover:bg-[#E7F2F0] transition"
                  >
                    {showAllReviews ? 'Tampilkan Lebih Sedikit' : `Lihat Semua (${visibleReviews.length})`}
                  </button>
                )}
              </div>

              {/* Form Ulasan Mahasiswa */}
              {user && user.role === 'mahasiswa' && (
                <div className="rounded-2xl border border-stone-200 bg-[#FBF9F5] p-5">
                  {ctx?.canReview ? (
                    <form onSubmit={handleSubmitReview} className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#14534B]">
                          {ctx.myReview ? 'Edit Ulasan Anda' : 'Tulis Ulasan & Rating Anda'}
                        </p>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              className="p-0.5 transition hover:scale-110"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  star <= rating
                                    ? 'fill-[#F59E0B] text-[#F59E0B]'
                                    : 'text-stone-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        rows={3}
                        required
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Bagikan kesan, manfaat akademik, atau catatan penting dari buku ini..."
                        className="w-full rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm focus:border-[#14534B] focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-stone-400">
                          Moderasi otomatis aktif: dilarang kata kasar, SARA, atau tautan luar.
                        </p>
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#14534B] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {submittingReview
                            ? 'Mengirim...'
                            : ctx.myReview
                            ? 'Perbarui Ulasan'
                            : 'Kirim Ulasan'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-xs text-stone-500">
                      {ctx?.reviewBlockReason ||
                        'Selesaikan peminjaman buku ini terlebih dahulu untuk menulis ulasan.'}
                    </p>
                  )}
                </div>
              )}

              {/* Daftar Ulasan */}
              {displayedReviews.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-stone-200 py-8 text-center text-xs text-stone-400">
                  Belum ada ulasan untuk buku ini. Jadilah yang pertama mengulas setelah meminjam!
                </p>
              ) : (
                <div className="space-y-4">
                  {displayedReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-2xl border border-stone-100 bg-[#FBF9F5]/80 p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14534B] text-xs font-bold text-white">
                            {rev.user.name?.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#1F2937]">{rev.user.name}</p>
                            <p className="text-[11px] text-stone-400">{formatDateId(rev.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`h-3.5 w-3.5 ${
                                n <= rev.rating
                                  ? 'fill-[#F59E0B] text-[#F59E0B]'
                                  : 'text-stone-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-stone-600 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Narrow Column: Metadata Buku */}
          <aside className="lg:col-span-4 space-y-6 lg:border-l lg:border-stone-100 lg:pl-8">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-3">
                Metadata Buku
              </h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3 border-b border-stone-100 pb-2.5">
                  <dt className="text-stone-500">Penerbit</dt>
                  <dd className="font-semibold text-right text-[#1F2937]">{book.publisher || '-'}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-100 pb-2.5">
                  <dt className="text-stone-500">Tahun Terbit</dt>
                  <dd className="font-semibold text-right text-[#1F2937]">
                    {book.publicationYear || book.publishedDate || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-100 pb-2.5">
                  <dt className="text-stone-500">ISBN</dt>
                  <dd className="font-mono text-xs font-semibold text-right text-[#1F2937]">
                    {book.isbn || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-100 pb-2.5">
                  <dt className="text-stone-500">Bahasa</dt>
                  <dd className="font-semibold uppercase text-right text-[#1F2937]">
                    {book.language || 'ID'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-100 pb-2.5">
                  <dt className="text-stone-500">Jumlah Halaman</dt>
                  <dd className="font-semibold text-right text-[#1F2937]">
                    {book.pageCount ? `${book.pageCount} hlm` : '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-stone-100 pb-2.5">
                  <dt className="text-stone-500">Lokasi Rak</dt>
                  <dd className="font-bold text-right text-[#14534B]">{book.rackLocation}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Antrean Waiting List</dt>
                  <dd className="font-semibold text-right text-[#1F2937]">
                    {book.waitlistCount || 0} mahasiswa
                  </dd>
                </div>
              </dl>
            </div>

            {/* Daftar Eksemplar Fisik */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-3">
                Status Eksemplar Fisik ({total})
              </h3>
              <div className="space-y-2">
                {(book.copies || []).map((cp) => (
                  <div
                    key={cp.id}
                    className="flex items-center justify-between rounded-xl border border-stone-100 bg-[#FBF9F5] px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-bold text-[#14534B]">{cp.inventoryCode}</span>
                    <StatusPill
                      status={cp.status === 'tersedia' ? 'tersedia' : cp.status === 'dibooking' ? 'aktif' : cp.status}
                      customLabel={
                        cp.status === 'tersedia'
                          ? 'Tersedia'
                          : cp.status === 'dibooking'
                          ? 'Dibooking'
                          : cp.status === 'dipinjam'
                          ? 'Dipinjam'
                          : 'Rusak/Hilang'
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </motion.div>
  );
}
