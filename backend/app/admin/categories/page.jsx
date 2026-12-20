'use client';

import { useEffect, useState } from 'react';
import { Plus, PenSquare, Trash2, Tags } from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import Modal from '@/components/Modal';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

const PRESET_COLORS = ['#14534B', '#1D4ED8', '#F59E0B', '#D94E28', '#9D4EDD', '#0F766E'];

export default function AdminCategoriesPage() {
  const { user } = useAdmin();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', colorAccent: '#14534B' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/categories');
      setCategories(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Kategori', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = (cat = null) => {
    setEditing(cat);
    setForm(
      cat
        ? { name: cat.name, description: cat.description || '', colorAccent: cat.colorAccent || '#14534B' }
        : { name: '', description: '', colorAccent: '#14534B' }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/categories/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        await showSuccess('Kategori Diperbarui', 'Perubahan kategori berhasil disimpan.');
      } else {
        await apiFetch('/api/categories', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        await showSuccess('Kategori Ditambahkan', 'Kategori buku baru berhasil dibuat.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showError('Gagal Menyimpan', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    const yes = await confirmAction({
      title: `Hapus Kategori "${cat.name}"?`,
      text: 'Buku dalam kategori ini tidak terhapus, tetapi tautan kategori akan dilepas.',
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!yes) return;
    try {
      await apiFetch(`/api/categories/${cat.id}`, { method: 'DELETE' });
      await showSuccess('Terhapus', 'Kategori berhasil dihapus.');
      load();
    } catch (err) {
      showError('Gagal Menghapus', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-5">
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">Kategori & Bidang Prodi UTB</h2>
          <p className="text-xs text-stone-500">Kelola klasifikasi buku dan warna aksen pada katalog mahasiswa.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39]"
        >
          <Plus className="h-4 w-4" /> Tambah Kategori
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-sm text-stone-400">Memuat kategori...</p>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: cat.colorAccent }}
                  >
                    <Tags className="h-3.5 w-3.5" /> {cat.name}
                  </span>
                  <span className="text-xs font-semibold text-stone-500">
                    {cat._count?.books ?? 0} judul
                  </span>
                </div>
                <p className="mt-3 text-sm text-stone-600">{cat.description || 'Tidak ada deskripsi.'}</p>
              </div>
              <div className="mt-4 flex justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => openModal(cat)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#14534B]"
                >
                  <PenSquare className="h-3.5 w-3.5" /> Edit
                </button>
                {user?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Hapus
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori' : 'Tambah Kategori Baru'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Nama Kategori / Prodi *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Teknik Informatika"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Deskripsi</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-600">Warna Aksen Badge</label>
            <div className="flex items-center gap-2">
              {PRESET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setForm({ ...form, colorAccent: hex })}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    form.colorAccent === hex ? 'border-stone-900 scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                value={form.colorAccent}
                onChange={(e) => setForm({ ...form, colorAccent: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border border-stone-200"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F3F39]"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
