'use client';

import { useEffect, useState } from 'react';
import { Search, ShieldOff, ShieldCheck, RotateCcw, Plus } from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import Modal from '@/components/Modal';
import { confirmAction, showError, showSuccess } from '@/components/SwalHelper';

const EMPTY_STUDENT = {
  nim: '',
  name: '',
  email: '',
  whatsappNumber: '',
  password: '',
  role: 'mahasiswa',
};

export default function AdminStudentsPage() {
  const { user } = useAdmin();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [blockedFilter, setBlockedFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ role: 'mahasiswa' });
      if (search.trim()) qs.set('search', search.trim());
      if (blockedFilter) qs.set('blocked', blockedFilter);
      const res = await apiFetch(`/api/users?${qs.toString()}`);
      setStudents(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Mahasiswa', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [blockedFilter]);

  const handleAddStudent = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify({ ...form, role: 'mahasiswa' }),
      });
      await showSuccess('Mahasiswa Ditambahkan', 'Akun mahasiswa baru & QR Anggota siap digunakan.');
      setAddOpen(false);
      setForm(EMPTY_STUDENT);
      load();
    } catch (err) {
      showError('Gagal Menambah Mahasiswa', err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleBlock = async (s) => {
    const yes = await confirmAction({
      title: s.isBlocked ? `Aktifkan Kembali ${s.name}?` : `Blokir Akun ${s.name}?`,
      text: s.isBlocked
        ? 'Mahasiswa akan dapat melakukan booking dan peminjaman buku kembali.'
        : 'Mahasiswa tidak akan bisa membooking atau meminjam buku sampai blokir dibuka.',
      confirmText: s.isBlocked ? 'Ya, Buka Blokir' : 'Ya, Blokir Akun',
      danger: !s.isBlocked,
    });
    if (!yes) return;
    try {
      await apiFetch(`/api/users/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isBlocked: !s.isBlocked }),
      });
      await showSuccess('Status Diperbarui', `Akun ${s.name} berhasil diperbarui.`);
      load();
    } catch (err) {
      showError('Gagal', err.message);
    }
  };

  const resetCancelCount = async (s) => {
    try {
      await apiFetch(`/api/users/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({ dailyCancelCount: 0 }),
      });
      await showSuccess('Kuota Batal Direset', `Batas batal booking harian ${s.name} direset ke 0.`);
      load();
    } catch (err) {
      showError('Gagal', err.message);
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
          className="flex flex-wrap items-center gap-2.5 flex-1"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari NIM, nama, email, atau nomor WA..."
              className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-2.5 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={blockedFilter}
            onChange={(e) => setBlockedFilter(e.target.value)}
            className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2.5 text-sm"
          >
            <option value="">Semua Status Akun</option>
            <option value="false">Aktif</option>
            <option value="true">Terblokir</option>
          </select>
          <button type="submit" className="rounded-xl bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-white">
            Cari
          </button>
        </form>

        {user?.role === 'admin' && (
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_STUDENT);
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F39]"
          >
            <Plus className="h-4 w-4" /> Tambah Mahasiswa
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Mahasiswa &amp; NIM</th>
                <th className="px-4 py-3.5">Kontak</th>
                <th className="px-4 py-3.5">Kuota Aktif</th>
                <th className="px-4 py-3.5">Batal Harian</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-400">
                    Memuat data mahasiswa...
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1F2937]">{s.name}</p>
                      <p className="font-mono text-xs text-[#14534B]">{s.nim}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">
                      <p>{s.email}</p>
                      <p className="text-stone-400">WA: {s.whatsappNumber}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <strong>{(s._count?.loans || 0) + (s._count?.bookings || 0)} / 2</strong>
                      <p className="text-stone-400">
                        {s._count?.loans || 0} pinjam • {s._count?.bookings || 0} booking
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">{s.dailyCancelCount} / 3x</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.isBlocked ? 'terblokir' : 'normal'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {s.dailyCancelCount > 0 && (
                          <button
                            type="button"
                            onClick={() => resetCancelCount(s)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100"
                            title="Reset hitungan batal booking harian"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Reset Batal
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleBlock(s)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            s.isBlocked
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          }`}
                        >
                          {s.isBlocked ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" /> Buka Blokir
                            </>
                          ) : (
                            <>
                              <ShieldOff className="h-3.5 w-3.5" /> Blokir
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Mahasiswa (Admin Only) */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Akun Mahasiswa UTB"
        subtitle="Data mahasiswa baru akan otomatis memiliki QR Anggota berdasarkan NIM."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddStudent} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">NIM *</label>
              <input
                required
                value={form.nim}
                onChange={(e) => setForm({ ...form, nim: e.target.value })}
                placeholder="25552011201"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">No. WhatsApp *</label>
              <input
                required
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="081234567890"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Nama Lengkap *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Email Kampus *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="25552011201@utb.ac.id"
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Kata Sandi Awal *</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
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
              disabled={saving}
              className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F3F39]"
            >
              {saving ? 'Menyimpan...' : 'Simpan Mahasiswa'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
