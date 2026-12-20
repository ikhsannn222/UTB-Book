'use client';

import { useEffect, useState } from 'react';
import { Save, RefreshCw, ShieldAlert, Globe } from 'lucide-react';
import { apiFetch, useAdmin } from '@/components/AdminContext';
import { showError, showSuccess } from '@/components/SwalHelper';

export default function AdminSettingsPage() {
  const { user } = useAdmin();
  const [form, setForm] = useState({
    fine_per_day: '1000',
    max_active_books: '2',
    loan_duration_days: '7',
    extension_duration_days: '7',
    max_extensions: '1',
    booking_expiry_hours: '24',
    max_daily_cancellations: '3',
    library_name: 'Perpustakaan Universitas Teknologi Bandung',
    library_hours: 'Senin - Jumat, 08:00 - 16:30 WIB',
    extra_blacklist_words: '',
  });
  const [gbConfigured, setGbConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningCron, setRunningCron] = useState(false);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiFetch('/api/settings');
        const map = { ...form };
        for (const item of res.data?.settings || []) {
          map[item.key] = item.value;
        }
        setForm(map);
        setGbConfigured(Boolean(res.data?.googleBooksApiKeyConfigured));
      } catch (err) {
        showError('Gagal Memuat Pengaturan', err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (user?.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        <ShieldAlert className="mx-auto h-10 w-10 mb-2" />
        <p className="font-bold">Halaman Khusus Administrator</p>
        <p className="text-xs mt-1">Hanya Admin yang dapat mengubah konfigurasi sistem perpustakaan.</p>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings: form }),
      });
      await showSuccess('Pengaturan Disimpan', 'Konfigurasi aturan perpustakaan berhasil diperbarui.');
    } catch (err) {
      showError('Gagal Menyimpan', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRunCron = async () => {
    setRunningCron(true);
    try {
      const res = await apiFetch('/api/cron/run', { method: 'POST' });
      await showSuccess('Background Scheduler Selesai', res.message);
    } catch (err) {
      showError('Gagal', err.message);
    } finally {
      setRunningCron(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Status Integrasi & Scheduler */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2F0] text-[#14534B]">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#1F2937]">Google Books API v1</p>
            <p className="text-xs text-stone-500 mt-0.5">
              Status API Key:{' '}
              <strong className={gbConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                {gbConfigured ? 'Terpasang di .env' : 'Belum diisi (mode publik / fallback manual)'}
              </strong>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#1F2937]">Automated Background Jobs</p>
            <p className="text-xs text-stone-500 mt-0.5">Cek booking 24 jam, H-2/H-1 & denda harian</p>
          </div>
          <button
            type="button"
            disabled={runningCron}
            onClick={handleRunCron}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${runningCron ? 'animate-spin' : ''}`} /> Jalankan Sekarang
          </button>
        </div>
      </div>

      {/* Form Aturan Bisnis */}
      <form onSubmit={handleSave} className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5 shadow-xs">
        <h3 className="text-base font-bold text-[#1F2937] border-b border-stone-100 pb-3">
          Parameter Kebijakan Perpustakaan UTB
        </h3>

        {loading ? (
          <p className="text-sm text-stone-400">Memuat pengaturan...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Nama Perpustakaan</label>
              <input value={form.library_name} onChange={(e) => setForm({ ...form, library_name: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Jam Operasional Sirkulasi</label>
              <input value={form.library_hours} onChange={(e) => setForm({ ...form, library_hours: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Denda Keterlambatan (Rp / Hari)</label>
              <input type="number" value={form.fine_per_day} onChange={(e) => setForm({ ...form, fine_per_day: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Maksimal Buku Aktif (Booking + Pinjam)</label>
              <input type="number" value={form.max_active_books} onChange={(e) => setForm({ ...form, max_active_books: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Durasi Pinjam Standar (Hari)</label>
              <input type="number" value={form.loan_duration_days} onChange={(e) => setForm({ ...form, loan_duration_days: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Durasi Perpanjangan (Hari)</label>
              <input type="number" value={form.extension_duration_days} onChange={(e) => setForm({ ...form, extension_duration_days: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Batas Waktu Booking Online (Jam)</label>
              <input type="number" value={form.booking_expiry_hours} onChange={(e) => setForm({ ...form, booking_expiry_hours: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">Batas Batal/Hangus Booking Harian</label>
              <input type="number" value={form.max_daily_cancellations} onChange={(e) => setForm({ ...form, max_daily_cancellations: e.target.value })} className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Kata Terlarang Tambahan untuk Moderasi Ulasan (pisahkan dengan koma)
              </label>
              <textarea
                rows={2}
                value={form.extra_blacklist_words}
                onChange={(e) => setForm({ ...form, extra_blacklist_words: e.target.value })}
                placeholder="Tambahkan kata di luar daftar blacklist bawaan sistem..."
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-stone-100">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#14534B] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0F3F39] disabled:opacity-50"
          >
            <Save className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>
    </div>
  );
}
