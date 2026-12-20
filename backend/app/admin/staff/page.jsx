'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, PenSquare, ShieldAlert } from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import Modal from '@/components/Modal';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

const EMPTY = { nim: '', name: '', email: '', whatsappNumber: '', password: '', role: 'petugas' };

export default function AdminStaffPage() {
  const { user } = useAdmin();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/users?role=staff');
      setStaff(res.data || []);
    } catch (err) {
      showError('Akses Ditolak / Gagal', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user]);

  if (user?.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        <ShieldAlert className="mx-auto h-10 w-10 mb-2" />
        <p className="font-bold">Halaman Khusus Administrator</p>
        <p className="text-xs mt-1">Role Petugas tidak memiliki izin untuk mengelola akun petugas.</p>
      </div>
    );
  }

  const openModal = (s = null) => {
    setEditing(s);
    setForm(
      s
        ? { nim: s.nim, name: s.name, email: s.email, whatsappNumber: s.whatsappNumber, password: '', role: s.role }
        : EMPTY
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiFetch(`/api/users/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        await showSuccess('Berhasil', 'Data petugas berhasil diperbarui.');
      } else {
        await apiFetch('/api/users', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        await showSuccess('Berhasil', 'Akun petugas baru berhasil dibuat.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showError('Gagal Menyimpan', err.message);
    }
  };

  const handleDelete = async (s) => {
    const yes = await confirmAction({
      title: `Hapus Akun ${s.name}?`,
      text: 'Akun staff akan dihapus permanen.',
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!yes) return;
    try {
      await apiFetch(`/api/users/${s.id}`, { method: 'DELETE' });
      await showSuccess('Terhapus', 'Akun petugas berhasil dihapus.');
      load();
    } catch (err) {
      showError('Gagal Menghapus', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-5">
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">Manajemen Petugas & Admin Perpustakaan</h2>
          <p className="text-xs text-stone-500">Hanya dapat diakses oleh role Administrator.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39]"
        >
          <Plus className="h-4 w-4" /> Tambah Petugas
        </button>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Nama & ID</th>
                <th className="px-4 py-3.5">Email & WA</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-stone-400">
                    Memuat data petugas...
                  </td>
                </tr>
              ) : (
                staff.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1F2937]">{s.name}</p>
                      <p className="font-mono text-xs text-[#14534B]">{s.nim}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">
                      <p>{s.email}</p>
                      <p className="text-stone-400">WA: {s.whatsappNumber}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.role} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModal(s)}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#14534B]"
                        >
                          <PenSquare className="h-4 w-4" />
                        </button>
                        {s.id !== user.id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(s)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Akun Staff' : 'Tambah Petugas Baru'} maxWidth="max-w-lg">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">ID Staff *</label>
              <input
                required
                disabled={Boolean(editing)}
                value={form.nim}
                onChange={(e) => setForm({ ...form, nim: e.target.value })}
                placeholder="PTG-002"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm disabled:bg-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Role *</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm bg-white"
              >
                <option value="petugas">Petugas</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Nama Lengkap *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Email *</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">No. WhatsApp *</label>
              <input required value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              Kata Sandi {editing ? '(kosongkan jika tidak diubah)' : '*'}
            </label>
            <input
              type="password"
              required={!editing}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold">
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
