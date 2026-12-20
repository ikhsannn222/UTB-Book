const MAP = {
  tersedia: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Tersedia di Rak' },
  habis: { cls: 'bg-orange-50 text-[#D94E28] border-orange-200', label: 'Stok Habis' },
  aktif: { cls: 'bg-[#E7F2F0] text-[#14534B] border-[#14534B]/20', label: 'Aktif' },
  selesai: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Selesai' },
  batal: { cls: 'bg-stone-100 text-stone-600 border-stone-200', label: 'Dibatalkan' },
  hangus: { cls: 'bg-red-50 text-red-700 border-red-200', label: 'Hangus (24 Jam)' },
  terlambat: { cls: 'bg-red-50 text-red-700 border-red-200', label: 'Terlambat' },
  kembali: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Dikembalikan' },
  bagus: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Bagus' },
  rusak_ringan: { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Rusak Ringan' },
  rusak_berat: { cls: 'bg-orange-50 text-orange-800 border-orange-200', label: 'Rusak Berat' },
  hilang: { cls: 'bg-red-50 text-red-700 border-red-200', label: 'Hilang' },
  waiting: { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Menunggu Antrean' },
  notified: { cls: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Buku Tersedia!' },
  fulfilled: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Terpenuhi' },
  cancelled: { cls: 'bg-stone-100 text-stone-500 border-stone-200', label: 'Dibatalkan' },
  diajukan: { cls: 'bg-stone-100 text-stone-700 border-stone-200', label: 'Diajukan' },
  ditinjau: { cls: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Ditinjau' },
  disetujui: { cls: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Disetujui' },
  ditolak: { cls: 'bg-red-50 text-red-700 border-red-200', label: 'Ditolak' },
  lunas: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Lunas' },
  belum_lunas: { cls: 'bg-red-50 text-red-700 border-red-200', label: 'Belum Lunas' },
};

export default function StatusPill({ status, customLabel }) {
  const item = MAP[status] || { cls: 'bg-stone-100 text-stone-700 border-stone-200', label: status };
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${item.cls}`}>
      {customLabel || item.label}
    </span>
  );
}
