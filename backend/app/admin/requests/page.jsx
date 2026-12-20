'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/components/AdminContext';
import StatusBadge from '@/components/StatusBadge';
import Modal from '@/components/Modal';
import { showError, showSuccess } from '@/components/SwalHelper';

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('ditinjau');
  const [adminNotes, setAdminNotes] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const res = await apiFetch(`/api/book-requests${qs}`);
      setRequests(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Rekomendasi', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch(`/api/book-requests/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, adminNotes }),
      });
      await showSuccess('Status Diperbarui', res.message);
      setSelected(null);
      load();
    } catch (err) {
      showError('Gagal Memperbarui', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5">
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">Kurasi Usulan / Rekomendasi Buku</h2>
          <p className="text-xs text-stone-500">
            Tinjau pengajuan koleksi baru dari mahasiswa dan perbarui status pengadaan.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2 text-sm"
        >
          <option value="">Semua Status</option>
          <option value="diajukan">Diajukan</option>
          <option value="ditinjau">Ditinjau</option>
          <option value="disetujui">Disetujui</option>
          <option value="ditolak">Ditolak</option>
          <option value="tersedia">Sudah Tersedia</option>
        </select>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3.5">Usulan Buku</th>
                <th className="px-4 py-3.5">Pengusul</th>
                <th className="px-4 py-3.5">Alasan / Mata Kuliah</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-stone-400">
                    Memuat usulan buku...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-stone-500">
                    Belum ada rekomendasi buku.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1F2937]">{req.title}</p>
                      <p className="text-xs text-stone-500">
                        {req.author} {req.publisher ? `• ${req.publisher}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-[#1F2937]">{req.user.name}</p>
                      <p className="font-mono text-stone-400">{req.user.nim}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600 max-w-xs">
                      {req.reasonCourse || '-'}
                      {req.adminNotes && (
                        <p className="mt-1 text-[11px] font-semibold text-[#14534B]">
                          Catatan: {req.adminNotes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(req);
                          setNewStatus(req.status);
                          setAdminNotes(req.adminNotes || '');
                        }}
                        className="rounded-xl bg-[#14534B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3F39]"
                      >
                        Proses
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Kurasi Usulan: ${selected?.title}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">Status Usulan</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="diajukan">Diajukan</option>
              <option value="ditinjau">Sedang Ditinjau</option>
              <option value="disetujui">Disetujui Pengadaan</option>
              <option value="ditolak">Ditolak</option>
              <option value="tersedia">Sudah Tersedia di Rak</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              Catatan untuk Mahasiswa
            </label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Contoh: Disetujui untuk pengadaan semester depan / Buku sudah tersedia di Rak C-02"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold">
              Batal
            </button>
            <button type="submit" className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-semibold text-white">
              Simpan & Kirim Notifikasi
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
