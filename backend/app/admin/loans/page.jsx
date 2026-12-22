'use client';

import { useEffect, useState } from 'react';
import {
  UserCheck,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Search,
} from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import QrScannerBox from '@/components/QrScannerBox';
import StatusBadge from '@/components/StatusBadge';
import { showError, showSuccess, showWarning } from '@/components/SwalHelper';

export default function AdminLoansPage() {
  // State Meja Sirkulasi 2-Langkah (Flowchart 2A)
  const [activeStep, setActiveStep] = useState(1); // 1: Scan Anggota, 2: Scan Buku
  const [memberData, setMemberData] = useState(null);
  const [bookCopy, setBookCopy] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Tabel Peminjaman
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('open');
  const [search, setSearch] = useState('');

  const loadLoans = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiFetch(`/api/loans?${qs.toString()}`);
      setLoans(res.data || []);
    } catch (err) {
      showError('Gagal Memuat Peminjaman', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoans();
  }, [statusFilter]);

  const resetDesk = () => {
    setMemberData(null);
    setBookCopy(null);
    setActiveStep(1);
  };

  // Parser cerdas: mendukung QR NIM murni ("25552011153") maupun QR Tiket Booking ("UTB|NIM|KODE_EKSEMPLAR|BKG-...")
  const parseScannedValue = (raw) => {
    const cleaned = String(raw || '').trim();
    if (cleaned.startsWith('UTB|')) {
      const parts = cleaned.split('|');
      return {
        isTicket: true,
        nim: (parts[1] || '').trim(),
        inventoryCode: (parts[2] || '').trim(),
        bookingCode: (parts[3] || '').trim(),
      };
    }
    return { isTicket: false, nim: cleaned, inventoryCode: null, bookingCode: null };
  };

  // Eksekusi simpan peminjaman + SweetAlert2 detail + auto-clear tampilan meja sirkulasi
  const executeLoanTransaction = async (studentObj, copyObj) => {
    if (!studentObj?.nim || !copyObj?.inventoryCode) return;
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/loans', {
        method: 'POST',
        body: JSON.stringify({
          nim: studentObj.nim,
          qrCode: copyObj.inventoryCode,
        }),
      });
      const dueStr = res.data?.dueDate
        ? new Date(res.data.dueDate).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : '7 hari';

      await showSuccess(
        'Peminjaman Berhasil Dicatat!',
        `Buku "${copyObj.book.title}" (${copyObj.inventoryCode}) telah dipinjam oleh ${studentObj.name} (NIM: ${studentObj.nim}). Jatuh tempo: ${dueStr}.`
      );

      // Kosongkan / clear tampilan meja sirkulasi agar siap transaksi berikutnya
      resetDesk();
      loadLoans();
    } catch (err) {
      await showError('Peminjaman Ditolak', err.message);
      setBookCopy(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleScanMember = async (rawValue) => {
    const parsed = parseScannedValue(rawValue);
    try {
      const res = await apiFetch(`/api/circulation/member?nim=${encodeURIComponent(parsed.nim)}`);
      setMemberData(res.data);
      setBookCopy(null);
      setActiveStep(2);

      // Jika QR yang di-scan adalah QR Tiket Booking (memuat NIM + Kode Buku),
      // otomatis muat detail judul & kode eksemplar bukunya di Step 2 (siap dikonfirmasi atau di-scan fisik)
      if (parsed.inventoryCode) {
        const copyRes = await apiFetch(
          `/api/book-copies/lookup?code=${encodeURIComponent(parsed.inventoryCode)}`
        );
        setBookCopy(copyRes.data);
      }
    } catch (err) {
      showError('QR Anggota / Tiket Tidak Valid', err.message);
    }
  };

  // Saat Scan QR Fisik Buku di Step 2 (autoSubmit = true) atau klik Pilih dari daftar booking (autoSubmit = false)
  const handleLookupBook = async (rawValue, { autoSubmit = true } = {}) => {
    const parsed = parseScannedValue(rawValue);
    const code = parsed.inventoryCode || String(rawValue || '').trim();
    if (!code) return;

    try {
      const res = await apiFetch(`/api/book-copies/lookup?code=${encodeURIComponent(code)}`);
      const copy = res.data;
      setBookCopy(copy);

      // 1. Jika buku sudah dipinjam -> langsung SweetAlert info peminjam + sisa kode tersedia -> clear kartu buku
      if (copy.status === 'dipinjam') {
        const borrower = copy.loans?.[0]?.user;
        const availCodes = (copy.siblingCopies || [])
          .filter((s) => s.status === 'tersedia')
          .map((s) => s.inventoryCode)
          .join(', ');
        const borrowerInfo = borrower
          ? `oleh ${borrower.name} (NIM: ${borrower.nim})`
          : 'oleh mahasiswa lain';
        const availInfo = availCodes
          ? ` Eksemplar lain yang masih tersedia: ${availCodes}.`
          : '';

        await showWarning(
          'Buku Sedang Dipinjam',
          `Buku "${copy.book.title}" (${copy.inventoryCode}) sudah dipinjam ${borrowerInfo}.${availInfo}`
        );
        setBookCopy(null);
        return;
      }

      // 2. Jika buku rusak/hilang -> SweetAlert -> clear
      if (copy.status === 'rusak_hilang') {
        await showError(
          'Eksemplar Tidak Tersedia',
          `Buku "${copy.book.title}" (${copy.inventoryCode}) berstatus Rusak/Hilang dan tidak dapat dipinjam.`
        );
        setBookCopy(null);
        return;
      }

      // 3. Jika sedang dibooking oleh mahasiswa lain -> SweetAlert -> clear
      if (copy.status === 'dibooking') {
        const bookingOwner = copy.bookings?.[0]?.user;
        if (bookingOwner && memberData?.user && bookingOwner.id !== memberData.user.id) {
          await showWarning(
            'Buku Sedang Dibooking Mahasiswa Lain',
            `Buku "${copy.book.title}" (${copy.inventoryCode}) sedang dibooking oleh ${bookingOwner.name} (NIM: ${bookingOwner.nim}).`
          );
          setBookCopy(null);
          return;
        }
      }

      // 4. Jika di-scan langsung lewat kamera / input Step 2 dan siap dipinjam -> langsung catat peminjaman + SweetAlert + clear!
      if (autoSubmit && memberData?.user) {
        await executeLoanTransaction(memberData.user, copy);
      }
    } catch (err) {
      await showError('QR Buku Tidak Ditemukan', err.message);
      setBookCopy(null);
    }
  };

  const handleConfirmLoan = async () => {
    if (!memberData?.user || !bookCopy) return;
    if (bookCopy.status === 'dipinjam') {
      const borrower = bookCopy.loans?.[0]?.user;
      await showWarning(
        'Buku Sedang Dipinjam',
        `Buku "${bookCopy.book.title}" (${bookCopy.inventoryCode}) sudah dipinjam${
          borrower ? ` oleh ${borrower.name} (NIM: ${borrower.nim})` : ''
        }.`
      );
      setBookCopy(null);
      return;
    }
    await executeLoanTransaction(memberData.user, bookCopy);
  };

  return (
    <div className="space-y-6">
      {/* Meja Sirkulasi QR Scanner */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <span className="inline-block rounded-full bg-[#E6F2F0] px-2.5 py-0.5 text-[11px] font-bold text-[#14534B]">
              Meja Sirkulasi Hybrid (Booking &amp; Datang Langsung)
            </span>
            <h2 className="mt-1 text-lg font-bold text-[#1F2937]">
              Scan QR Anggota &amp; QR Eksemplar Buku
            </h2>
          </div>
          {(memberData || bookCopy) && (
            <button
              type="button"
              onClick={resetDesk}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Transaksi
            </button>
          )}
        </div>

        {/* Step Indicators */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* STEP 1: SCAN QR ANGGOTA */}
          <div
            className={`rounded-2xl border-2 p-4 transition ${
              activeStep === 1 ? 'border-[#14534B] bg-[#FBF9F5]' : 'border-stone-200 bg-white'
            }`}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14534B] text-xs font-bold text-white">
                  1
                </span>
                <span className="text-sm font-bold text-[#1F2937]">Scan QR Anggota (NIM)</span>
              </div>
              {memberData && (
                <button
                  type="button"
                  onClick={resetDesk}
                  className="text-xs font-semibold text-[#14534B] hover:underline"
                >
                  Ganti Mahasiswa
                </button>
              )}
            </div>

            {activeStep === 1 ? (
              <QrScannerBox
                label="Kamera / Input QR Anggota atau Tiket Booking"
                activeHint="Scan QR Profil (NIM) atau QR Tiket Booking (otomatis mendeteksi NIM + Judul & Kode Buku)"
                placeholder="Ketik NIM (misal: 25552011153) atau scan QR Tiket"
                onScan={handleScanMember}
              />
            ) : (
              memberData && (
                <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14534B] text-white">
                        <UserCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-bold text-[#1F2937]">{memberData.user.name}</p>
                        <p className="font-mono text-xs text-stone-500">{memberData.user.nim}</p>
                      </div>
                    </div>
                    <StatusBadge status={memberData.user.isBlocked ? 'terblokir' : 'normal'} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F7F5F0] p-3 text-center text-xs">
                    <div>
                      <p className="text-stone-500">Kuota Aktif</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#14534B]">
                        {memberData.quota.used} / {memberData.quota.max}
                      </p>
                    </div>
                    <div>
                      <p className="text-stone-500">Pinjaman</p>
                      <p className="mt-0.5 text-base font-bold text-[#1F2937]">
                        {memberData.quota.activeLoansCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-stone-500">Booking</p>
                      <p className="mt-0.5 text-base font-bold text-amber-600">
                        {memberData.quota.activeBookingsCount}
                      </p>
                    </div>
                  </div>

                  {memberData.user.isBlocked && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Akun terblokir (memiliki denda / tanggungan aktif). Selesaikan di menu Denda
                        terlebih dahulu.
                      </span>
                    </div>
                  )}

                  {memberData.activeBookings.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-stone-600 mb-1.5">
                        Buku yang Sedang Dibooking Mahasiswa (Judul &amp; Kode Eksemplar):
                      </p>
                      <div className="space-y-1.5">
                        {memberData.activeBookings.map((bk) => (
                          <button
                            key={bk.id}
                            type="button"
                            onClick={() =>
                              handleLookupBook(bk.bookCopy.inventoryCode, { autoSubmit: false })
                            }
                            className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-left text-xs hover:bg-amber-100/70 transition"
                          >
                            <div>
                              <p className="font-bold text-[#1F2937]">{bk.bookCopy.book.title}</p>
                              <p className="font-mono text-amber-800">
                                Kode: {bk.bookCopy.inventoryCode} • {bk.bookingCode}
                              </p>
                            </div>
                            <span className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-white">
                              Pilih
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {memberData.activeLoans.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-stone-600 mb-1.5">
                        Buku yang Sedang Dipinjam Saat Ini:
                      </p>
                      <div className="space-y-1">
                        {memberData.activeLoans.map((ln) => (
                          <div
                            key={ln.id}
                            className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#1F2937]">{ln.bookCopy.book.title}</p>
                              <p className="font-mono text-[11px] text-blue-700">
                                {ln.bookCopy.inventoryCode}
                              </p>
                            </div>
                            <StatusBadge status={ln.status} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </div>

          {/* STEP 2: SCAN QR EKSEMPLAR BUKU */}
          <div
            className={`rounded-2xl border-2 p-4 transition ${
              activeStep === 2 ? 'border-[#14534B] bg-[#FBF9F5]' : 'border-stone-200 bg-stone-50/60 opacity-75'
            }`}
          >
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14534B] text-xs font-bold text-white">
                2
              </span>
              <span className="text-sm font-bold text-[#1F2937]">Scan QR Unik Fisik Buku</span>
            </div>

            {activeStep === 2 ? (
              <div className="space-y-4">
                <QrScannerBox
                  label="Kamera / Input Kode Eksemplar"
                  activeHint="Scan stiker QR fisik buku — peminjaman langsung dicatat otomatis & muncul notifikasi"
                  placeholder="Ketik kode eksemplar (misal: UTB-BK13-001)"
                  disabled={submitting}
                  onScan={(code) => handleLookupBook(code, { autoSubmit: true })}
                />

                {bookCopy && (
                  <div className="rounded-xl border border-[#14534B]/30 bg-white p-4 space-y-3 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F2F0] text-[#14534B]">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-bold text-[#1F2937]">{bookCopy.book.title}</p>
                          <p className="text-xs text-stone-500">{bookCopy.book.author}</p>
                          <p className="mt-1 font-mono text-xs font-bold text-[#14534B]">
                            {bookCopy.inventoryCode} • {bookCopy.rackLocation || bookCopy.book.rackLocation}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={bookCopy.status} />
                    </div>

                    {bookCopy.status === 'dibooking' && bookCopy.bookings?.[0] && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                        Sedang dibooking oleh:{' '}
                        <strong>
                          {bookCopy.bookings[0].user.name} ({bookCopy.bookings[0].user.nim})
                        </strong>
                      </div>
                    )}

                    {/* Daftar status seluruh kode unik eksemplar untuk judul yang sama */}
                    {Array.isArray(bookCopy.siblingCopies) && bookCopy.siblingCopies.length > 1 && (
                      <div className="rounded-xl border border-stone-200 bg-[#FBF9F5] p-3 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                          Daftar Kode Eksemplar untuk Judul Ini ({bookCopy.siblingCopies.length} eksemplar):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {bookCopy.siblingCopies.map((sib) => {
                            const isCurrent = sib.inventoryCode === bookCopy.inventoryCode;
                            return (
                              <button
                                key={sib.id}
                                type="button"
                                onClick={() =>
                                  !isCurrent &&
                                  handleLookupBook(sib.inventoryCode, { autoSubmit: false })
                                }
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono font-bold transition ${
                                  isCurrent
                                    ? 'border-[#14534B] bg-[#14534B] text-white'
                                    : sib.status === 'tersedia'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400'
                                    : 'border-stone-200 bg-white text-stone-500'
                                }`}
                              >
                                <span>{sib.inventoryCode}</span>
                                <span className="font-sans text-[10px] font-semibold opacity-90">
                                  (
                                  {sib.status === 'tersedia'
                                    ? 'Tersedia'
                                    : sib.status === 'dipinjam'
                                    ? 'Dipinjam'
                                    : sib.status === 'dibooking'
                                    ? 'Dibooking'
                                    : 'Rusak'}
                                  )
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmLoan}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14534B] py-3 text-sm font-bold text-white shadow-md hover:bg-[#0F3F39] disabled:opacity-45 transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {submitting
                        ? 'Memproses...'
                        : `Konfirmasi Peminjaman (${bookCopy.inventoryCode})`}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-stone-300 text-center p-4 text-xs text-stone-400">
                Scan QR Anggota (NIM) pada Langkah 1 terlebih dahulu untuk mengaktifkan scan QR buku.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Daftar Peminjaman */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-5">
          <h3 className="text-base font-bold text-[#1F2937]">Daftar Transaksi Peminjaman</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadLoans();
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari NIM, nama, kode buku..."
                className="rounded-xl border border-stone-200 bg-[#FBF9F5] py-2 pl-8 pr-3 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-stone-200 bg-[#FBF9F5] px-3 py-2 text-xs"
            >
              <option value="open">Aktif &amp; Terlambat</option>
              <option value="aktif">Aktif Saja</option>
              <option value="terlambat">Terlambat</option>
              <option value="kembali">Sudah Kembali</option>
              <option value="">Semua Status</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-[#1F2937] px-3.5 py-2 text-xs font-semibold text-white"
            >
              Cari
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FBF9F5] text-xs font-bold uppercase text-stone-500">
                <th className="px-5 py-3">Mahasiswa</th>
                <th className="px-4 py-3">Buku &amp; Kode QR</th>
                <th className="px-4 py-3">Tgl Pinjam</th>
                <th className="px-4 py-3">Jatuh Tempo</th>
                <th className="px-4 py-3">Perpanjangan</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-400">
                    Memuat transaksi peminjaman...
                  </td>
                </tr>
              ) : loans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-stone-500">
                    Tidak ada transaksi peminjaman.
                  </td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[#FBF9F5]/60">
                    <td className="px-5 py-3">
                      <p className="font-bold text-[#1F2937]">{loan.user.name}</p>
                      <p className="font-mono text-xs text-stone-400">{loan.user.nim}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-800">{loan.bookCopy.book.title}</p>
                      <p className="font-mono text-xs text-[#14534B]">{loan.bookCopy.inventoryCode}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">
                      {new Date(loan.loanDate).toLocaleDateString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-stone-700">
                      {new Date(loan.dueDate).toLocaleDateString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{loan.extensionCount} / 1x</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={loan.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
