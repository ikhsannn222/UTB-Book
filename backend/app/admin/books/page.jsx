'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Globe,
  PenSquare,
  Trash2,
  Upload,
  BookOpen,
  QrCode,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import Modal from '@/components/Modal';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

const EMPTY_FORM = {
  title: '',
  author: '',
  publisher: '',
  publicationYear: '',
  publishedDate: '',
  isbn: '',
  googleBooksId: '',
  language: 'id',
  pageCount: '',
  categoryProdi: 'Umum',
  tags: '',
  rackLocation: 'Rak A-01',
  synopsis: '',
  coverImage: '',
  initialCopies: 2,
};

export default function AdminBooksPage() {
  const { user } = useAdmin();
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Modal Tambah/Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [modalTab, setModalTab] = useState('google'); // google | manual
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Google Books API State
  const [gbQuery, setGbQuery] = useState('');
  const [gbMode, setGbMode] = useState('general'); // general | isbn | title | author
  const [gbPage, setGbPage] = useState(1);
  const [gbLoading, setGbLoading] = useState(false);
  const [gbResults, setGbResults] = useState([]);
  const [gbHasMore, setGbHasMore] = useState(false);
  const [gbError, setGbError] = useState('');
  const [gbInfo, setGbInfo] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (search.trim()) qs.set('search', search.trim());
      if (categoryFilter) qs.set('category', categoryFilter);

      const [booksRes, catRes] = await Promise.all([
        apiFetch(`/api/books?${qs.toString()}`),
        apiFetch('/api/categories'),
      ]);
      setBooks(booksRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      showError('Gagal Memuat Katalog', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [categoryFilter]);

  const openAddModal = () => {
    setEditingBook(null);
    setForm(EMPTY_FORM);
    setModalTab('google');
    setGbResults([]);
    setGbError('');
    setGbInfo('');
    setGbQuery('');
    setGbPage(1);
    setModalOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setForm({
      title: book.title || '',
      author: book.author || '',
      publisher: book.publisher || '',
      publicationYear: book.publicationYear || '',
      publishedDate: book.publishedDate || '',
      isbn: book.isbn || '',
      googleBooksId: book.googleBooksId || '',
      language: book.language || 'id',
      pageCount: book.pageCount || '',
      categoryProdi: book.categoryProdi || 'Umum',
      tags: book.tags || '',
      rackLocation: book.rackLocation || '',
      synopsis: book.synopsis || '',
      coverImage: book.coverImage || '',
      initialCopies: 0,
    });
    setModalTab('manual');
    setModalOpen(true);
  };

  const handleSearchGoogleBooks = async (e, targetPage = 1) => {
    e?.preventDefault();
    if (!gbQuery.trim()) {
      return showError('Kata Kunci Kosong', 'Masukkan judul, penulis, atau nomor ISBN.');
    }
    setGbLoading(true);
    setGbError('');
    setGbInfo('');
    try {
      const qs = new URLSearchParams({
        q: gbQuery.trim(),
        mode: gbMode,
        page: String(targetPage),
        limit: '8',
      });
      const res = await apiFetch(`/api/external/google-books/search?${qs.toString()}`);
      const items = res.data?.items || [];
      setGbResults(items);
      setGbHasMore(Boolean(res.data?.pagination?.hasMore));
      setGbPage(targetPage);
      if (items.length === 0) {
        const keyHint = !res.data?.apiKeyConfigured
          ? ' Google Books API memerlukan GOOGLE_BOOKS_API_KEY di backend/.env untuk buku lokal terbaru.'
          : '';
        setGbError(
          `Buku "${gbQuery.trim()}" tidak ditemukan di katalog eksternal.${keyHint} Klik Input Manual untuk langsung mengisi data buku ini.`
        );
      } else if (res.data?.fallbackReason) {
        setGbInfo(res.data.fallbackReason);
      }
    } catch (err) {
      setGbError(err.message);
      setGbResults([]);
    } finally {
      setGbLoading(false);
    }
  };

  const selectGoogleBook = (item) => {
    setForm((prev) => ({
      ...prev,
      title: item.title || '',
      author: item.author || '',
      publisher: item.publisher || '',
      publicationYear: item.publicationYear || '',
      publishedDate: item.publishedDate || '',
      isbn: item.isbn || '',
      googleBooksId: item.googleBooksId || '',
      language: item.language || 'id',
      pageCount: item.pageCount || '',
      synopsis: item.synopsis || '',
      coverImage: item.coverImage || '',
      tags: item.categories?.length
        ? item.categories.map((c) => `#${c.replace(/[^A-Za-z0-9]/g, '')}`).join(', ')
        : prev.tags,
    }));
    setModalTab('manual');
    showSuccess(
      'Metadata Terisi Otomatis',
      'Lengkapi kategori UTB, lokasi rak, dan jumlah eksemplar fisik lalu klik Simpan.'
    );
  };

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append('cover', file);
      const res = await apiFetch('/api/uploads/cover', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, coverImage: res.data.url }));
      showSuccess('Cover Diunggah', 'Foto cover buku berhasil diunggah dan siap disimpan.');
    } catch (err) {
      showError('Upload Gagal', err.message);
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingBook) {
        const res = await apiFetch(`/api/books/${editingBook.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        await showSuccess('Berhasil Diubah', res.message);
      } else {
        const res = await apiFetch('/api/books', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        await showSuccess('Buku Ditambahkan', res.message);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showError('Gagal Menyimpan Buku', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBook = async (book) => {
    const confirmed = await confirmAction({
      title: `Hapus "${book.title}"?`,
      text: 'Seluruh eksemplar yang tidak sedang dipinjam akan ikut terhapus permanen.',
      confirmText: 'Ya, Hapus Buku',
      danger: true,
    });
    if (!confirmed) return;

    try {
      const res = await apiFetch(`/api/books/${book.id}`, { method: 'DELETE' });
      await showSuccess('Berhasil Dihapus', res.message);
      loadData();
    } catch (err) {
      showError('Gagal Menghapus', err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="flex flex-1 flex-wrap items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, penulis, ISBN, atau #tagar..."
              className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-2.5 pl-9 pr-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm focus:border-[#14534B] focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 transition"
          >
            Cari
          </button>
        </form>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/qr-print"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 transition"
          >
            <QrCode className="h-4 w-4 text-[#14534B]" /> Cetak QR
          </Link>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39] shadow-sm transition"
          >
            <Plus className="h-4 w-4" /> Tambah Buku
          </button>
        </div>
      </div>

      {/* Books Table */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase tracking-wide text-stone-500">
                <th className="px-5 py-3.5">Buku</th>
                <th className="px-4 py-3.5">ISBN & Penerbit</th>
                <th className="px-4 py-3.5">Kategori & Rak</th>
                <th className="px-4 py-3.5">Eksemplar</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-stone-400">
                    Memuat katalog buku...
                  </td>
                </tr>
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-stone-500">
                    Belum ada buku yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                books.map((book) => (
                  <tr key={book.id} className="hover:bg-[#FBF9F5]/70 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
                          {book.coverImage ? (
                            <img
                              src={book.coverImage}
                              alt={book.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-stone-400">
                              <BookOpen className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-[#1F2937] line-clamp-1">{book.title}</p>
                            {book.isNewCollection && (
                              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500">{book.author}</p>
                          {book.tags && (
                            <p className="mt-0.5 text-[11px] text-[#14534B] font-medium">{book.tags}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">
                      <p className="font-mono font-semibold text-stone-700">{book.isbn || '-'}</p>
                      <p className="text-stone-500">
                        {book.publisher || '-'} {book.publicationYear ? `(${book.publicationYear})` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="inline-block rounded-full bg-[#E6F2F0] px-2.5 py-0.5 font-semibold text-[#14534B]">
                        {book.categoryProdi}
                      </span>
                      <p className="mt-1 text-stone-500">{book.rackLocation}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-bold text-[#1F2937]">
                        {book.stock?.available ?? 0} / {book.stock?.total ?? 0} tersedia
                      </p>
                      <p className="text-stone-400">
                        {book.stock?.loaned ?? 0} dipinjam • {book.stock?.booked ?? 0} dibooking
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/copies?bookId=${book.id}`}
                          className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                        >
                          Eksemplar
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(book)}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#14534B] hover:text-[#14534B]"
                          title="Edit Buku"
                        >
                          <PenSquare className="h-4 w-4" />
                        </button>
                        {user?.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBook(book)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Hapus Buku"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Buku */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBook ? `Edit Buku: ${editingBook.title}` : 'Tambah Koleksi Buku UTB'}
        subtitle={
          editingBook
            ? 'Perbarui metadata atau unggah foto cover buku.'
            : 'Cari metadata dari Google Books API v1 atau masukkan data buku secara manual.'
        }
        maxWidth="max-w-3xl"
      >
        {!editingBook && (
          <div className="mb-5 flex gap-2 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setModalTab('google')}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                modalTab === 'google'
                  ? 'bg-white text-[#14534B] shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Globe className="h-4 w-4" /> Cari Google Books API
            </button>
            <button
              type="button"
              onClick={() => setModalTab('manual')}
              className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                modalTab === 'manual'
                  ? 'bg-white text-[#14534B] shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="h-4 w-4" /> Form Data Koleksi UTB / Manual
            </button>
          </div>
        )}

        {/* TAB 1: GOOGLE BOOKS SEARCH */}
        {modalTab === 'google' && !editingBook && (
          <div className="space-y-4">
            <form onSubmit={(e) => handleSearchGoogleBooks(e, 1)} className="flex flex-wrap gap-2">
              <select
                value={gbMode}
                onChange={(e) => setGbMode(e.target.value)}
                className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm"
              >
                <option value="general">Semua / Auto ISBN</option>
                <option value="isbn">ISBN</option>
                <option value="title">Judul</option>
                <option value="author">Penulis</option>
              </select>
              <input
                type="text"
                value={gbQuery}
                onChange={(e) => setGbQuery(e.target.value)}
                placeholder="Cari misal: Clean Code, Atomic Habits, atau 9780132350884..."
                className="flex-1 min-w-[200px] rounded-xl border border-stone-200 bg-[#FBF9F5] px-3.5 py-2.5 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={gbLoading}
                className="rounded-xl bg-[#14534B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39] disabled:opacity-50"
              >
                {gbLoading ? 'Mencari...' : 'Cari di Google Books'}
              </button>
            </form>

            {gbInfo && (
              <div className="rounded-xl border border-teal-200 bg-[#E6F2F0] px-3.5 py-2 text-xs text-[#14534B]">
                {gbInfo}
              </div>
            )}

            {gbError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 flex items-center justify-between gap-3">
                <span>{gbError}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (gbQuery.trim() && !form.title) {
                      setForm((prev) => ({ ...prev, title: gbQuery.trim() }));
                    }
                    setModalTab('manual');
                  }}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
                >
                  Input Manual
                </button>
              </div>
            )}

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {gbResults.map((item, idx) => (
                <div
                  key={item.googleBooksId || item.externalId || `${item.title}-${idx}`}
                  className="flex items-start gap-3.5 rounded-xl border border-stone-200 p-3 hover:border-[#14534B] transition bg-[#FBF9F5]/60"
                >
                  <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-white">
                    {item.coverImage ? (
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-stone-300">
                        <BookOpen className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-[#1F2937] line-clamp-1">{item.title}</p>
                      <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                        {item.externalSource === 'open_library' ? 'Open Library' : 'Google Books'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">{item.author}</p>
                    <p className="mt-1 text-[11px] text-stone-500">
                      {item.publisher || 'Penerbit -'} • {item.publishedDate || '-'} • ISBN:{' '}
                      <span className="font-mono">{item.isbn || '-'}</span>
                    </p>
                    {item.synopsis && (
                      <p className="mt-1 line-clamp-2 text-xs text-stone-500">{item.synopsis}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => selectGoogleBook(item)}
                    className="shrink-0 rounded-xl bg-[#14534B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F3F39]"
                  >
                    Pilih Buku
                  </button>
                </div>
              ))}
            </div>

            {gbResults.length > 0 && (
              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <span className="text-xs text-stone-500">Halaman {gbPage}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={gbPage <= 1 || gbLoading}
                    onClick={(e) => handleSearchGoogleBooks(e, gbPage - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={!gbHasMore || gbLoading}
                    onClick={(e) => handleSearchGoogleBooks(e, gbPage + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Berikutnya <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FORM LENGKAP KOLEKSI UTB + UPLOAD COVER */}
        {(modalTab === 'manual' || editingBook) && (
          <form onSubmit={handleSaveBook} className="space-y-4">
            {/* Cover Preview + Upload (Revisi Wajib #7) */}
            <div className="flex flex-col sm:flex-row items-start gap-4 rounded-2xl border border-stone-200 bg-[#FBF9F5] p-4">
              <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
                {form.coverImage ? (
                  <img src={form.coverImage} alt="Preview cover" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-stone-300">
                    <BookOpen className="h-6 w-6" />
                    <span className="text-[10px] mt-1">Cover</span>
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2 w-full">
                <label className="block text-xs font-bold text-stone-700">
                  Foto Cover Buku (Upload JPG/PNG/WEBP maks 2 MB atau URL)
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#14534B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F3F39]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingCover ? 'Mengunggah...' : 'Upload Foto Cover'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadCover}
                      disabled={uploadingCover}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.coverImage}
                    onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                    placeholder="Atau tempel URL cover (https://...)"
                    className="flex-1 min-w-[180px] rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-stone-600">Judul Buku *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#14534B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Penulis *</label>
                <input
                  required
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#14534B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">ISBN</label>
                <input
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                  placeholder="978-xxx-xxx-xxx-x"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-mono focus:border-[#14534B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Penerbit</label>
                <input
                  value={form.publisher}
                  onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#14534B] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Tahun Terbit</label>
                  <input
                    type="number"
                    value={form.publicationYear}
                    onChange={(e) => setForm({ ...form, publicationYear: e.target.value })}
                    placeholder="2024"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">Halaman</label>
                  <input
                    type="number"
                    value={form.pageCount}
                    onChange={(e) => setForm({ ...form, pageCount: e.target.value })}
                    placeholder="320"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Kategori / Prodi *</label>
                <select
                  required
                  value={form.categoryProdi}
                  onChange={(e) => setForm({ ...form, categoryProdi: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  {!categories.some((c) => c.name === form.categoryProdi) && (
                    <option value={form.categoryProdi}>{form.categoryProdi}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Lokasi Rak *</label>
                <input
                  required
                  value={form.rackLocation}
                  onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                  placeholder="Rak C-01"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">Tagar / Hashtag</label>
                <input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="#Pemrograman, #AI, #RPL"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              {!editingBook && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-stone-600">
                    Jumlah Eksemplar Fisik Awal *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={form.initialCopies}
                    onChange={(e) => setForm({ ...form, initialCopies: Number(e.target.value) })}
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
                  />
                  <p className="mt-1 text-[11px] text-stone-400">
                    Kode inventaris & QR unik dibuat otomatis per eksemplar.
                  </p>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-stone-600">Sinopsis / Deskripsi</label>
                <textarea
                  rows={3}
                  value={form.synopsis}
                  onChange={(e) => setForm({ ...form, synopsis: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-[#14534B] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#14534B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39] disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : editingBook ? 'Simpan Perubahan' : 'Simpan ke Katalog UTB'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
