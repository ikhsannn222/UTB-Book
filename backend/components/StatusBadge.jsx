'use client';

const STYLES = {
  tersedia: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  dibooking: 'bg-amber-50 text-amber-700 border-amber-200',
  dipinjam: 'bg-blue-50 text-blue-700 border-blue-200',
  rusak_hilang: 'bg-red-50 text-red-700 border-red-200',

  aktif: 'bg-teal-50 text-teal-800 border-teal-200',
  selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  batal: 'bg-stone-100 text-stone-600 border-stone-200',
  hangus: 'bg-red-50 text-red-700 border-red-200',

  terlambat: 'bg-red-50 text-red-700 border-red-200',
  kembali: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  bagus: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rusak_ringan: 'bg-amber-50 text-amber-700 border-amber-200',
  rusak_berat: 'bg-orange-50 text-orange-700 border-orange-200',
  hilang: 'bg-red-50 text-red-700 border-red-200',

  waiting: 'bg-amber-50 text-amber-700 border-amber-200',
  notified: 'bg-blue-50 text-blue-700 border-blue-200',
  fulfilled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-stone-100 text-stone-500 border-stone-200',

  diajukan: 'bg-slate-100 text-slate-700 border-slate-200',
  ditinjau: 'bg-amber-50 text-amber-700 border-amber-200',
  disetujui: 'bg-blue-50 text-blue-700 border-blue-200',
  ditolak: 'bg-red-50 text-red-700 border-red-200',

  lunas: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  belum_lunas: 'bg-red-50 text-red-700 border-red-200',
  terblokir: 'bg-red-50 text-red-700 border-red-200',
  normal: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  admin: 'bg-purple-50 text-purple-700 border-purple-200',
  petugas: 'bg-teal-50 text-teal-800 border-teal-200',
  mahasiswa: 'bg-blue-50 text-blue-700 border-blue-200',
};

const LABELS = {
  tersedia: 'Tersedia',
  dibooking: 'Dibooking',
  dipinjam: 'Dipinjam',
  rusak_hilang: 'Rusak / Hilang',
  aktif: 'Aktif',
  selesai: 'Selesai',
  batal: 'Dibatalkan',
  hangus: 'Hangus (24 Jam)',
  terlambat: 'Terlambat',
  kembali: 'Dikembalikan',
  bagus: 'Bagus',
  rusak_ringan: 'Rusak Ringan',
  rusak_berat: 'Rusak Berat',
  hilang: 'Hilang',
  waiting: 'Menunggu',
  notified: 'Sudah Diberitahu',
  fulfilled: 'Terpenuhi',
  cancelled: 'Dibatalkan',
  diajukan: 'Diajukan',
  ditinjau: 'Ditinjau',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  lunas: 'Lunas',
  belum_lunas: 'Belum Lunas',
  terblokir: 'Terblokir',
  normal: 'Aktif',
  admin: 'Admin',
  petugas: 'Petugas',
  mahasiswa: 'Mahasiswa',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const cls = STYLES[key] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {label || LABELS[key] || status}
    </span>
  );
}
