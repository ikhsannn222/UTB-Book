import { Clock, MapPin, CalendarDays } from 'lucide-react';

export const LIBRARY_SCHEDULE = [
  { days: 'Senin – Kamis', hours: '08.00 – 16.30 WIB', note: 'Layanan Sirkulasi & Ruang Baca' },
  { days: 'Jumat', hours: '08.00 – 16.30 WIB', note: 'Istirahat 11.30 – 13.00 WIB' },
  { days: 'Sabtu', hours: '08.00 – 13.00 WIB', note: 'Layanan Sirkulasi Terbatas' },
  { days: 'Minggu & Libur Nasional', hours: 'Tutup', note: 'Booking online tetap aktif 24 jam' },
];

export function getLibraryOpenStatus() {
  // Hitung waktu lokal WIB (UTC+7)
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const wib = new Date(utcMs + 7 * 3600000);
  const day = wib.getDay(); // 0=Minggu, 1-5=Senin-Jumat, 6=Sabtu
  const minutes = wib.getHours() * 60 + wib.getMinutes();

  if (day === 0) {
    return { isOpen: false, label: 'Tutup (Minggu)', nextInfo: 'Buka kembali Senin pukul 08.00 WIB' };
  }
  if (day === 6) {
    const open = minutes >= 8 * 60 && minutes < 13 * 60;
    return open
      ? { isOpen: true, label: 'Sedang Buka', nextInfo: 'Tutup hari ini pukul 13.00 WIB' }
      : { isOpen: false, label: 'Sedang Tutup', nextInfo: 'Jam operasional Sabtu: 08.00 – 13.00 WIB' };
  }
  if (day === 5 && minutes >= 11 * 60 + 30 && minutes < 13 * 60) {
    return { isOpen: false, label: 'Istirahat Jumat', nextInfo: 'Buka kembali pukul 13.00 – 16.30 WIB' };
  }
  const open = minutes >= 8 * 60 && minutes < 16 * 60 + 30;
  return open
    ? { isOpen: true, label: 'Sedang Buka', nextInfo: 'Tutup hari ini pukul 16.30 WIB' }
    : { isOpen: false, label: 'Sedang Tutup', nextInfo: 'Buka Senin–Jumat pukul 08.00 – 16.30 WIB' };
}

export function LibraryScheduleStrip() {
  const status = getLibraryOpenStatus();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#14534B]/15 bg-white px-4 py-3 text-xs shadow-xs">
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold ${
            status.isOpen
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              status.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
          Perpustakaan {status.label}
        </span>
        <span className="text-stone-600 font-medium inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-[#14534B]" />
          Senin–Jumat <strong>08.00–16.30 WIB</strong> • Sabtu <strong>08.00–13.00 WIB</strong>
        </span>
      </div>
      <span className="text-[11px] text-stone-400">{status.nextInfo}</span>
    </div>
  );
}

export default function LibraryScheduleSection() {
  const status = getLibraryOpenStatus();

  return (
    <section id="jadwal" className="mx-auto max-w-7xl px-5 sm:px-8 py-14">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-10 shadow-soft">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-stone-100">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#14534B] inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" /> Jadwal Operasional Perpustakaan UTB
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
              Jam Buka Meja Sirkulasi &amp; Ruang Baca
            </h2>
          </div>

          <div className="flex flex-col items-start md:items-end gap-1">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold border ${
                status.isOpen
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  status.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              {status.label}
            </span>
            <p className="text-xs text-stone-500">{status.nextInfo}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LIBRARY_SCHEDULE.map((row) => {
            const isClosed = row.hours === 'Tutup';
            return (
              <div
                key={row.days}
                className={`rounded-2xl border p-4 ${
                  isClosed
                    ? 'border-stone-200 bg-stone-50'
                    : 'border-[#14534B]/15 bg-[#FBF9F5]'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wide text-[#14534B]">
                  {row.days}
                </p>
                <p
                  className={`mt-1.5 text-lg font-extrabold ${
                    isClosed ? 'text-stone-400' : 'text-[#1F2937]'
                  }`}
                >
                  {row.hours}
                </p>
                <p className="mt-1 text-xs text-stone-500">{row.note}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-stone-100 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#14534B]" />
            Gedung Perpustakaan Universitas Teknologi Bandung, Jl. Soekarno Hatta No. 378, Bandung
          </span>
          <span className="font-semibold text-[#14534B]">
            Booking Online &amp; Katalog Digital Aktif 24 Jam
          </span>
        </div>
      </div>
    </section>
  );
}
