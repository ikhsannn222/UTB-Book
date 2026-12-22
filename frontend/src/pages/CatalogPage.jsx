import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Lightbulb,
} from 'lucide-react';
import api from '../services/api';
import BookCard from '../components/BookCard';
import { LibraryScheduleStrip } from '../components/LibrarySchedule';

const POPULAR_TAGS = [
  '#Pemrograman',
  '#AI',
  '#Filsafat',
  '#Fiksi',
  '#Produktivitas',
  '#UIUX',
  '#Jaringan',
  '#SupplyChain',
];

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const availability = searchParams.get('availability') || '';
  const author = searchParams.get('author') || '';
  const tag = searchParams.get('tag') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  const [authorInput, setAuthorInput] = useState(author);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setAuthorInput('');
    setSearchParams({});
  };

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          page: String(page),
          limit: '9',
          sort,
        });
        if (search) qs.set('search', search);
        if (category) qs.set('category', category);
        if (availability) qs.set('availability', availability);
        if (author) qs.set('author', author);
        if (tag) qs.set('tag', tag);

        const res = await api.get(`/books?${qs.toString()}`);
        setBooks(res.data || []);
        setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
      } catch {
        setBooks([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [search, category, availability, author, tag, sort, page]);

  const hasFilters = Boolean(search || category || availability || author || tag);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-7">
      {/* Header Editorial */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
            Koleksi Perpustakaan UTB
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#1F2937]">
            Katalog Buku Digital
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Menampilkan <strong>{meta.total}</strong> judul buku dalam inventaris perpustakaan.
          </p>
        </div>

        <Link
          to="/requests"
          className="inline-flex items-center gap-2 self-start md:self-auto rounded-full border border-[#14534B]/25 bg-white px-4 py-2.5 text-xs font-bold text-[#14534B] hover:bg-[#E7F2F0] transition"
        >
          <Lightbulb className="h-4 w-4 text-amber-500" /> Tidak menemukan bukumu? Usulkan Buku
        </Link>
      </div>

      {/* Jadwal Buka Perpustakaan */}
      <LibraryScheduleStrip />

      {/* Filter Bar */}
      <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500 mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#14534B]" /> Filter:
          </div>

          <select
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className="rounded-full border border-stone-200 bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1F2937] focus:border-[#14534B] focus:outline-none"
          >
            <option value="">Semua Kategori Prodi</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(e) => updateParam('availability', e.target.value)}
            className="rounded-full border border-stone-200 bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1F2937] focus:border-[#14534B] focus:outline-none"
          >
            <option value="">Semua Ketersediaan</option>
            <option value="available">Tersedia di Rak</option>
            <option value="unavailable">Stok Habis (Waiting List)</option>
          </select>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="rounded-full border border-stone-200 bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1F2937] focus:border-[#14534B] focus:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="popular">Paling Populer</option>
            <option value="rating">Rating Tertinggi</option>
            <option value="title">Judul A–Z</option>
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('author', authorInput.trim());
            }}
            className="flex items-center gap-1.5"
          >
            <input
              value={authorInput}
              onChange={(e) => setAuthorInput(e.target.value)}
              placeholder="Filter penulis..."
              className="w-40 rounded-full border border-stone-200 bg-[#FBF9F5] px-3.5 py-2 text-xs focus:border-[#14534B] focus:outline-none"
            />
          </form>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-2 text-xs font-bold text-[#D94E28] hover:bg-red-100 transition"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>

        {/* Hashtag Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
          <span className="text-[11px] font-semibold text-stone-400 mr-1">Tagar Populer:</span>
          {POPULAR_TAGS.map((t) => {
            const active = tag.toLowerCase() === t.toLowerCase();
            return (
              <button
                key={t}
                type="button"
                onClick={() => updateParam('tag', active ? '' : t)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#14534B] text-white'
                    : 'bg-[#F7F5F0] text-stone-600 hover:bg-[#E7F2F0] hover:text-[#14534B]'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* Book Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-[410px] animate-pulse rounded-3xl bg-white border border-stone-200" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white py-16 px-6 text-center shadow-soft">
          <BookOpen className="mx-auto h-12 w-12 text-stone-300 mb-3" />
          <h3 className="font-serif text-xl font-bold text-[#1F2937]">Buku Tidak Ditemukan</h3>
          <p className="mt-1 text-sm text-stone-500 max-w-md mx-auto">
            Coba ubah kata kunci pencarian, hapus filter, atau ajukan usulan buku baru ke petugas perpustakaan.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full border border-stone-300 px-5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
            >
              Reset Pencarian
            </button>
            <Link
              to="/requests"
              className="rounded-full bg-[#14534B] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F3F39]"
            >
              Usulkan Buku Ini
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book, idx) => (
            <BookCard key={book.id} book={book} index={idx} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateParam('page', String(page - 1))}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:border-[#14534B] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Sebelumnya
          </button>
          <span className="text-xs font-semibold text-stone-600">
            Halaman {meta.page} dari {meta.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= meta.totalPages}
            onClick={() => updateParam('page', String(page + 1))}
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:border-[#14534B] disabled:opacity-40"
          >
            Berikutnya <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </motion.div>
  );
}
