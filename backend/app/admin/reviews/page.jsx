'use client';

import { useEffect, useState } from 'react';
import { Eye, EyeOff, Star, Trash2 } from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

export default function AdminReviewsPage() {
  const { user } = useAdmin();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/reviews?includeHidden=true');
      setReviews(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Ulasan', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleModerate = async (rev) => {
    try {
      const res = await apiFetch(`/api/reviews/${rev.id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ isHidden: !rev.isHidden }),
      });
      await showSuccess('Moderasi Diperbarui', res.message);
      load();
    } catch (err) {
      showError('Gagal Memoderasi', err.message);
    }
  };

  const handleDelete = async (rev) => {
    const yes = await confirmAction({
      title: 'Hapus Ulasan?',
      text: `Hapus permanen ulasan dari ${rev.user.name}?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!yes) return;
    try {
      await apiFetch(`/api/reviews/${rev.id}`, { method: 'DELETE' });
      await showSuccess('Terhapus', 'Ulasan berhasil dihapus.');
      load();
    } catch (err) {
      showError('Gagal Menghapus', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5">
        <h2 className="text-base font-bold text-[#1F2937]">Moderasi Ulasan & Rating Mahasiswa</h2>
        <p className="text-xs text-stone-500 mt-1">
          Sistem menyaring kata kasar, SARA, spam URL, dan promosi ilegal secara otomatis saat pengiriman.
          Petugas dapat menyembunyikan ulasan yang tidak relevan dari tampilan publik.
        </p>
      </div>

      <div className="space-y-3">
        {loading ? (
          <p className="text-sm text-stone-400">Memuat ulasan...</p>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
            Belum ada ulasan buku dari mahasiswa.
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className={`rounded-2xl border p-5 transition ${
                rev.isHidden
                  ? 'border-amber-200 bg-amber-50/50'
                  : 'border-stone-200 bg-white'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-[#1F2937]">{rev.user.name}</p>
                    <span className="font-mono text-xs text-stone-400">({rev.user.nim})</span>
                    <span className="text-xs text-stone-400">•</span>
                    <span className="text-xs font-semibold text-[#14534B]">{rev.book.title}</span>
                    {rev.isHidden && (
                      <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                        Disembunyikan
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-200'
                        }`}
                      />
                    ))}
                    <span className="ml-2 text-xs text-stone-400">
                      {new Date(rev.createdAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="pt-2 text-sm text-stone-700 leading-relaxed">{rev.comment}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleModerate(rev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      rev.isHidden
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    {rev.isHidden ? (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Tampilkan
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Sembunyikan
                      </>
                    )}
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(rev)}
                      className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
