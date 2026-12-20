'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Plus, Search, QrCode, PenSquare, Trash2, ArrowLeft } from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import Modal from '@/components/Modal';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

function CopiesContent() {
  const { user } = useAdmin();
  const searchParams = useSearchParams();
  const initialBookId = searchParams.get('bookId') || '';

  const [copies, setCopies] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [bookFilter, setBookFilter] = useState(initialBookId);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ bookId: initialBookId || '', count: 1, rackLocation: '', notes: '' });
  const [editCopy, setEditCopy] = useState(null);
  const [editForm, setEditForm] = useState({ rackLocation: '', status: 'tersedia', notes: '' });

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (bookFilter) qs.set('bookId', bookFilter);
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());

      const [copiesRes, booksRes] = await Promise.all([
        apiFetch(`/api/book-copies?${qs.toString()}`),
        apiFetch('/api/books?limit=100'),
      ]);
      setCopies(copiesRes.data || []);
      setBooks(booksRes.data || []);
    } catch (err) {
      showError('Gagal Memuat Eksemplar', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [bookFilter, statusFilter]);

  const handleAddCopies = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/book-copies', {
        method: 'POST',
        body: JSON.stringify(addForm),
      });
      await showSuccess('Eksemplar Ditambahkan', res.message);
      setAddOpen(false);
      load();
    } catch (err) {
      showError('Gagal Menambah Eksemplar', err.message);
    }
  };

  const handleUpdateCopy = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/book-copies/${editCopy.id}`, {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      await showSuccess('Eksemplar Diperbarui', 'Perubahan data eksemplar tersimpan.');
      setEditCopy(null);
      load();
    } catch (err) {
      showError('Gagal Memperbarui', err.message);
    }
  };

  const handleDelete = async (cp) => {
    const yes = await confirmAction({
      title: `Hapus Eksemplar ${cp.inventoryCode}?`,
      text: 'Eksemplar fisik akan dihapus permanen dari inventaris.',
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!yes) return;
    try {
      await apiFetch(`/api/book-copies/${cp.id}`, { method: 'DELETE' });
      await showSuccess('Terhapus', `Eksemplar ${cp.inventoryCode} berhasil dihapus.`);
      load();
    } catch (err) {
      showError('Gagal Menghapus', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex flex-wrap flex-1 items-center gap-2.5"
        >
          {initialBookId && (
            <Link
              href="/admin/books"
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali
            </Link>
          )}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode inventaris (UTB-BK01-001) atau judul..."
              className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-2.5 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm max-w-[220px]"
          >
            <option value="">Semua Judul Buku</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm"
          >
            <option value="">Semua Status</option>
            <option value="tersedia">Tersedia</option>
            <option value="dibooking">Dibooking</option>
            <option value="dipinjam">Dipinjam</option>
            <option value="rusak_hilang">Rusak / Hilang</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Filter
          </button>
        </form>

        <div className="flex gap-2">
          <Link
            href="/admin/qr-print"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            <QrCode className="h-4 w-4 text-[#14534B]" /> Cetak Label QR
          </Link>
          <button
            type="button"
            onClick={() => {
              setAddForm({ bookId: bookFilter || books[0]?.id || '', count: 1, rackLocation: '', notes: '' });
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39]"
          >
            <Plus className="h-4 w-4" /> Tambah Eksemplar
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Kode Inventaris / QR</th>
                <th className="px-4 py-3.5">Judul Buku</th>
                <th className="px-4 py-3.5">Lokasi Rak</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Transaksi Terakhir</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-stone-400">
                    Memuat data eksemplar...
                  </td>
                </tr>
              ) : copies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-stone-500">
                    Tidak ada eksemplar ditemukan.
                  </td>
                </tr>
              ) : (
                copies.map((cp) => {
                  const activeHolder = cp.bookings?.[0]?.user || cp.loans?.[0]?.user;
                  return (
                    <tr key={cp.id} className="hover:bg-[#FBF9F5]/60">
                      <td className="px-5 py-3.5">
                        <p className="font-mono font-bold text-[#14534B]">{cp.inventoryCode}</p>
                        <p className="font-mono text-[10px] text-stone-400">Hash: {cp.qrCodeHash.slice(0, 12)}...</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1F2937]">{cp.book.title}</p>
                        <p className="text-xs text-stone-500">{cp.book.author}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-stone-600">
                        {cp.rackLocation || cp.book.rackLocation}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={cp.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-stone-500">
                        {activeHolder ? `${activeHolder.name} (${activeHolder.nim})` : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditCopy(cp);
                              setEditForm({
                                rackLocation: cp.rackLocation || cp.book.rackLocation,
                                status: cp.status,
                                notes: cp.notes || '',
                              });
                            }}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#14534B]"
                          >
                            <PenSquare className="h-4 w-4" />
                          </button>
                          {user?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleDelete(cp)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Eksemplar */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Eksemplar Fisik" maxWidth="max-w-lg">
        <form onSubmit={handleAddCopies} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Pilih Buku *</label>
            <select
              required
              value={addForm.bookId}
              onChange={(e) => setAddForm({ ...addForm, bookId: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="">-- Pilih Judul Buku --</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Jumlah Tambah *</label>
              <input
                type="number"
                min={1}
                max={50}
                required
                value={addForm.count}
                onChange={(e) => setAddForm({ ...addForm, count: Number(e.target.value) })}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Lokasi Rak (Opsional)</label>
              <input
                value={addForm.rackLocation}
                onChange={(e) => setAddForm({ ...addForm, rackLocation: e.target.value })}
                placeholder="Ikuti rak buku"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Catatan Inventaris</label>
            <input
              value={addForm.notes}
              onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
              placeholder="Contoh: Pengadaan semester genap 2026"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-semibold text-white"
            >
              Generate Eksemplar & QR
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Eksemplar */}
      <Modal open={Boolean(editCopy)} onClose={() => setEditCopy(null)} title={`Edit Eksemplar ${editCopy?.inventoryCode}`} maxWidth="max-w-md">
        <form onSubmit={handleUpdateCopy} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Lokasi Rak</label>
            <input
              value={editForm.rackLocation}
              onChange={(e) => setEditForm({ ...editForm, rackLocation: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Status Eksemplar</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="tersedia">Tersedia</option>
              <option value="dibooking">Dibooking</option>
              <option value="dipinjam">Dipinjam</option>
              <option value="rusak_hilang">Rusak / Hilang</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Catatan</label>
            <textarea
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditCopy(null)} className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold">
              Batal
            </button>
            <button type="submit" className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-semibold text-white">
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminCopiesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-stone-400">Memuat eksemplar...</div>}>
      <CopiesContent />
    </Suspense>
  );
}
