import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lightbulb, Send } from 'lucide-react';
import api from '../services/api';
import StatusPill from '../components/StatusPill';
import { formatDateId } from '../utils/formatters';
import { swalError, swalSuccess } from '../utils/swal';

/**
 * Halaman Rekomendasi / Usulan Buku Baru
 * REVISI WAJIB #10: Form wajib memiliki Judul Buku dan Nama Penulis
 */
export default function BookRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    author: '',
    publisher: '',
    reasonCourse: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/book-requests');
      setRequests(res.data || []);
    } catch (err) {
      swalError('Gagal Memuat Usulan', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.author.trim()) {
      return swalError('Form Wajib Diisi', 'Judul buku dan nama penulis wajib diisi.');
    }

    setSubmitting(true);
    try {
      const res = await api.post('/book-requests', form);
      await swalSuccess('Usulan Terkirim!', res.message);
      setForm({ title: '', author: '', publisher: '', reasonCourse: '' });
      load();
    } catch (err) {
      swalError('Gagal Mengirim Usulan', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
          Partisipasi Pengadaan Koleksi
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#1F2937]">Rekomendasi Buku Baru</h1>
        <p className="mt-1 text-sm text-stone-500">
          Usulkan buku referensi mata kuliah atau bacaan berkualitas yang belum tersedia di Perpustakaan UTB.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Usulan (Revisi Wajib #10: Judul & Nama Penulis wajib) */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-editorial space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-2 border-b border-stone-100">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-[#1F2937]">Formulir Usulan Buku</h2>
              <p className="text-xs text-stone-400">Petugas akan meninjau usulan Anda</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
              Judul Buku *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: System Design Interview"
              className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
              Nama Penulis *
            </label>
            <input
              required
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              placeholder="Contoh: Alex Xu"
              className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
              Penerbit (Opsional)
            </label>
            <input
              value={form.publisher}
              onChange={(e) => setForm({ ...form, publisher: e.target.value })}
              placeholder="Contoh: ByteByteGo"
              className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
              Alasan Rekomendasi / Mata Kuliah Terkait
            </label>
            <textarea
              rows={3}
              value={form.reasonCourse}
              onChange={(e) => setForm({ ...form, reasonCourse: e.target.value })}
              placeholder="Jelaskan relevansi buku untuk perkuliahan atau riset tugas akhir..."
              className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#14534B] py-3 text-sm font-bold text-white shadow-md hover:bg-[#0F3F39] disabled:opacity-50 transition"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Mengirim Usulan...' : 'Kirim Rekomendasi Buku'}
          </button>
        </form>

        {/* Daftar Status Usulan Saya */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">
            Riwayat Usulan Anda ({requests.length})
          </h2>

          {loading ? (
            <div className="h-44 animate-pulse rounded-3xl bg-white" />
          ) : requests.length === 0 ? (
            <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500 shadow-soft">
              Belum ada rekomendasi buku yang Anda ajukan.
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-3xl border border-stone-200 bg-white p-5 shadow-soft space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#1F2937]">{req.title}</h3>
                      <p className="text-xs text-stone-500">
                        {req.author} {req.publisher ? `• ${req.publisher}` : ''} •{' '}
                        {formatDateId(req.createdAt)}
                      </p>
                    </div>
                    <StatusPill status={req.status} />
                  </div>
                  {req.reasonCourse && (
                    <p className="text-xs text-stone-600 leading-relaxed">{req.reasonCourse}</p>
                  )}
                  {req.adminNotes && (
                    <div className="rounded-xl bg-[#E7F2F0] px-3 py-2 text-xs text-[#14534B]">
                      <strong>Catatan Petugas:</strong> {req.adminNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
