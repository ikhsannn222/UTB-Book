import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { BookmarkCheck, Clock, XCircle, MapPin, BookOpen, Download } from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import StatusPill from '../components/StatusPill';
import { LibraryScheduleStrip } from '../components/LibrarySchedule';
import { formatDateTimeId, getCountdownText } from '../utils/formatters';
import { swalConfirm, swalError, swalSuccess } from '../utils/swal';

function BookingCountdown({ expiresAt }) {
  const [text, setText] = useState(() => getCountdownText(expiresAt));

  useEffect(() => {
    const timer = setInterval(() => {
      setText(getCountdownText(expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <div className="inline-flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs font-bold text-amber-800">
      <Clock className="h-4 w-4 text-amber-600" />
      Sisa waktu: <span className="font-mono">{text}</span>
    </div>
  );
}

export default function BookingsPage() {
  const { user, fetchMe } = useAuthStore();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings');
      setBookings(res.data || []);
    } catch (err) {
      swalError('Gagal Memuat Booking', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (b) => {
    const yes = await swalConfirm({
      title: `Batalkan Booking "${b.bookCopy.book.title}"?`,
      text: 'Pembatalan akan menambah hitungan batal harian Anda (+1 dari maksimal 3x/hari) dan mengembalikan stok ke rak.',
      confirmText: 'Ya, Batalkan Booking',
      danger: true,
    });
    if (!yes) return;

    try {
      const res = await api.post(`/bookings/${b.id}/cancel`);
      await swalSuccess('Booking Dibatalkan', res.message);
      await fetchMe();
      load();
    } catch (err) {
      swalError('Gagal Membatalkan', err.message);
    }
  };

  const handleDownloadTicketQr = (booking) => {
    const svgEl = document.getElementById(`booking-qr-${booking.id}`);
    if (!svgEl) return;

    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 860;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#14534B';
      ctx.fillRect(0, 0, canvas.width, 136);

      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TIKET BOOKING 24 JAM • UTB-BOOK', canvas.width / 2, 48);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText(booking.bookCopy.book.title.slice(0, 34), canvas.width / 2, 92);

      ctx.fillStyle = '#CCFBF1';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(booking.bookCopy.inventoryCode, canvas.width / 2, 120);

      ctx.drawImage(img, 140, 175, 360, 360);

      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(user?.name || '', canvas.width / 2, 590);

      ctx.fillStyle = '#14534B';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`NIM: ${user?.nim} • ${booking.bookCopy.inventoryCode}`, canvas.width / 2, 632);

      ctx.fillStyle = '#6B7280';
      ctx.font = '16px sans-serif';
      ctx.fillText(`Kode Tiket: ${booking.bookingCode}`, canvas.width / 2, 678);
      ctx.fillText(`Rak: ${booking.bookCopy.rackLocation || booking.bookCopy.book.rackLocation}`, canvas.width / 2, 710);
      ctx.fillText('Scan QR ini di Meja Sirkulasi Perpustakaan UTB', canvas.width / 2, 770);

      ctx.strokeStyle = '#14534B';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `Tiket-${booking.bookCopy.inventoryCode}-${user?.nim}.png`;
      link.click();
      URL.revokeObjectURL(svgUrl);
    };
    img.src = svgUrl;
  };

  const activeBookings = bookings.filter((b) => b.status === 'aktif');
  const pastBookings = bookings.filter((b) => b.status !== 'aktif');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
            Reservasi Online 24 Jam
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#1F2937]">Tiket Booking Buku</h1>
          <p className="mt-1 text-sm text-stone-500">
            Tunjukkan QR Anggota pada tiket di bawah ini kepada petugas di meja sirkulasi dalam 24 jam.
          </p>
        </div>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#14534B] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0F3F39]"
        >
          <BookOpen className="h-4 w-4" /> Cari Buku Lagi
        </Link>
      </div>

      {/* Info Jadwal Pengambilan di Perpustakaan */}
      <LibraryScheduleStrip />

      {/* Tiket Booking Aktif */}
      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">
          Tiket Aktif ({activeBookings.length})
        </h2>

        {loading ? (
          <div className="h-44 animate-pulse rounded-3xl bg-white" />
        ) : activeBookings.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-soft">
            <BookmarkCheck className="mx-auto h-10 w-10 text-stone-300 mb-3" />
            <p className="font-serif text-lg font-bold text-[#1F2937]">Belum Ada Booking Aktif</p>
            <p className="mt-1 text-xs text-stone-500">
              Anda dapat membooking hingga 2 buku aktif sekaligus (gabungan booking & pinjaman).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {activeBookings.map((b) => (
              <div
                key={b.id}
                className="rounded-3xl border-2 border-[#14534B]/25 bg-white p-6 shadow-editorial flex flex-col sm:flex-row gap-5 justify-between"
              >
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#14534B] bg-[#E7F2F0] px-2.5 py-0.5 rounded-full">
                      {b.bookingCode}
                    </span>
                    <StatusPill status={b.status} />
                  </div>

                  <div>
                    <Link
                      to={`/books/${b.bookCopy.book.id}`}
                      className="font-serif text-xl font-bold text-[#1F2937] hover:text-[#14534B]"
                    >
                      {b.bookCopy.book.title}
                    </Link>
                    <p className="text-xs text-stone-500 mt-0.5">{b.bookCopy.book.author}</p>
                  </div>

                  <div className="space-y-1 text-xs text-stone-600">
                    <p>
                      Kode Eksemplar:{' '}
                      <strong className="font-mono text-[#14534B]">{b.bookCopy.inventoryCode}</strong>
                    </p>
                    <p className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#14534B]" />
                      {b.bookCopy.rackLocation || b.bookCopy.book.rackLocation}
                    </p>
                  </div>

                  {/* Isolated Live Countdown (tanpa re-render QR Code) */}
                  <BookingCountdown expiresAt={b.expiresAt} />

                  <div>
                    <button
                      type="button"
                      onClick={() => handleCancel(b)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-1.5 text-xs font-bold text-[#D94E28] hover:bg-red-50 transition"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Batalkan Booking
                    </button>
                  </div>
                </div>

                {/* POIN 4: QR Tiket Booking memuat identitas mahasiswa (NIM) + identitas buku (Kode Eksemplar & Kode Booking) */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#14534B]/30 bg-[#FBF9F5] p-4 shrink-0 min-w-[180px]">
                  <QRCodeSVG
                    id={`booking-qr-${b.id}`}
                    value={`UTB|${user?.nim || ''}|${b.bookCopy.inventoryCode}|${b.bookingCode}`}
                    size={124}
                    fgColor="#14534B"
                    bgColor="#FFFFFF"
                    className="rounded-lg bg-white p-1.5 shadow-xs"
                  />
                  <p className="mt-2 font-mono text-[11px] font-bold text-[#14534B]">
                    NIM: {user?.nim}
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-[#1F2937] text-center max-w-[160px] line-clamp-1">
                    {b.bookCopy.book.title}
                  </p>
                  <p className="font-mono text-[10px] font-semibold text-amber-700">
                    {b.bookCopy.inventoryCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleDownloadTicketQr(b)}
                    className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#14534B]/25 bg-white px-3 py-1 text-[10px] font-bold text-[#14534B] hover:bg-[#E7F2F0] transition"
                  >
                    <Download className="h-3 w-3" /> Unduh QR
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Riwayat Booking */}
      {pastBookings.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-500">
            Riwayat Booking Sebelumnya
          </h2>
          <div className="rounded-3xl border border-stone-200 bg-white overflow-hidden shadow-soft">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                    <th className="px-5 py-3.5">Kode</th>
                    <th className="px-4 py-3.5">Buku</th>
                    <th className="px-4 py-3.5">Waktu Booking</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {pastBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-5 py-3 font-mono text-xs text-stone-600">{b.bookingCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1F2937]">{b.bookCopy.book.title}</p>
                        <p className="font-mono text-xs text-stone-400">{b.bookCopy.inventoryCode}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-500">
                        {formatDateTimeId(b.bookedAt)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </motion.div>
  );
}
