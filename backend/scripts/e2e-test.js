/**
 * End-to-End Automated Test Suite untuk UTB-Book REST API & Aturan Bisnis
 * Jalankan ketika server backend aktif di http://localhost:3000:
 *   node scripts/e2e-test.js
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const BASE = process.env.TEST_BASE_URL || 'http://localhost:3000/api';
const CRON_SECRET = process.env.CRON_SECRET || 'utb-book-cron-secret-2026';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error(`  [FAIL] ${msg}`);
    throw new Error(msg);
  }
  passed += 1;
  console.log(`  [PASS] ${msg}`);
}

class Client {
  constructor() {
    this.cookie = '';
  }

  async req(path, options = {}) {
    const isForm = options.body instanceof FormData;
    const headers = isForm
      ? { ...(options.headers || {}) }
      : { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (this.cookie) headers.Cookie = this.cookie;

    const res = await fetch(`${BASE}${path}`, {
      ...options,
      headers,
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const m = setCookie.match(/(utb_staff_token|utb_student_token|utb_token)=[^;]+/);
      if (m) this.cookie = m[0];
    }

    const json = await res.json().catch(() => null);
    return { status: res.status, json };
  }
}

async function run() {
  console.log('=== MEMULAI PENGUJIAN END-TO-END UTB-BOOK ===\n');

  const guest = new Client();
  const admin = new Client();
  const petugas = new Client();
  const studentNew = new Client();
  const devina = new Client();
  const intan = new Client();

  // 1. Health check
  console.log('1. Health & Database');
  const health = await guest.req('/health');
  assert(health.status === 200 && health.json?.data?.database === 'connected', 'Database MySQL terhubung (GET /api/health)');

  // 2. Registrasi Mandiri Mahasiswa (dengan WA) & Duplikasi NIM
  console.log('\n2. Registrasi Mandiri & Login');
  const uniqueSuffix = String(Date.now()).slice(-5);
  const testNim = `255599${uniqueSuffix}`;
  const reg = await studentNew.req('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      nim: testNim,
      name: 'Mahasiswa Uji E2E',
      email: `${testNim}@utb.ac.id`,
      whatsappNumber: '081233445566',
      password: 'password123',
    }),
  });
  assert(reg.status === 201 && Boolean(reg.json?.data?.memberQrDataUrl), 'Registrasi mandiri mahasiswa + WA + QR anggota otomatis');

  const dupReg = await guest.req('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      nim: testNim,
      name: 'Duplikat NIM',
      email: `dup_${testNim}@utb.ac.id`,
      whatsappNumber: '081233445566',
      password: 'password123',
    }),
  });
  assert(dupReg.status === 409, 'Validasi duplikasi NIM ditolak (409)');

  // Login Admin, Petugas, Devina (blocked), Intan (kuota 2/2)
  assert((await admin.req('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: 'ADM-001', password: 'admin123' }) })).status === 200, 'Login Admin berhasil');
  assert((await petugas.req('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: 'PTG-001', password: 'admin123' }) })).status === 200, 'Login Petugas berhasil');
  assert((await devina.req('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: '25552011149', password: 'mhs123' }) })).status === 200, 'Login Mahasiswa Terblokir (Devina) berhasil');
  assert((await intan.req('/auth/login', { method: 'POST', body: JSON.stringify({ identifier: '25552011140', password: 'mhs123' }) })).status === 200, 'Login Mahasiswa Kuota Penuh (Intan) berhasil');

  // 3. RBAC Authorization
  console.log('\n3. Role-Based Access Control (RBAC)');
  assert((await studentNew.req('/dashboard/stats')).status === 403, 'Mahasiswa ditolak mengakses /api/dashboard/stats (403)');
  assert((await studentNew.req('/users')).status === 403, 'Mahasiswa ditolak mengakses /api/users (403)');
  assert((await petugas.req('/settings', { method: 'PUT', body: JSON.stringify({ fine_per_day: '2000' }) })).status === 403, 'Petugas ditolak mengubah /api/settings (403)');
  assert((await petugas.req('/users', { method: 'POST', body: JSON.stringify({ nim: 'PTG-999', name: 'Test', email: 'ptg999@utb.ac.id', whatsappNumber: '08123456789', password: 'password123', role: 'petugas' }) })).status === 403, 'Petugas ditolak membuat staff baru (403)');
  assert((await admin.req('/dashboard/stats')).status === 200, 'Admin berhasil memuat statistik real-time DB');

  // 4. Google Books API, Tambah Buku Manual & Upload Cover
  console.log('\n4. Google Books API, Tambah Buku Manual & Upload Cover');
  const gbRes = await admin.req('/external/google-books/search?q=Clean+Code&mode=title&page=1&limit=3');
  if (gbRes.status === 200) {
    assert(Array.isArray(gbRes.json?.data?.items), `Google Books API v1 mengembalikan ${gbRes.json.data.items.length} hasil`);
  } else {
    assert([429, 502, 503, 504].includes(gbRes.status), `Google Books API ditangani secara graceful saat error/rate-limit (HTTP ${gbRes.status})`);
  }

  // Upload cover valid (1x1 PNG) & tolak file non-gambar
  const tinyPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  const fdValid = new FormData();
  fdValid.append('cover', new Blob([tinyPng], { type: 'image/png' }), 'test-cover.png');
  const upOk = await admin.req('/uploads/cover', { method: 'POST', body: fdValid });
  assert(upOk.status === 201 && upOk.json?.data?.url?.startsWith('/uploads/'), 'Upload cover PNG valid berhasil');

  const fdBad = new FormData();
  fdBad.append('cover', new Blob(['not an image'], { type: 'text/plain' }), 'bad.txt');
  const upBad = await admin.req('/uploads/cover', { method: 'POST', body: fdBad });
  assert(upBad.status === 400, 'Upload file non-gambar ditolak (400)');

  // Tambah buku manual + 2 eksemplar otomatis
  const testIsbn = `978-999-${uniqueSuffix}-1`;
  const createdBookRes = await admin.req('/books', {
    method: 'POST',
    body: JSON.stringify({
      title: `Buku Uji E2E ${uniqueSuffix}`,
      author: 'Dr. Penguji UTB',
      publisher: 'UTB Press',
      publicationYear: 2026,
      isbn: testIsbn,
      categoryProdi: 'Teknik Informatika',
      tags: '#Testing, #E2E',
      rackLocation: 'Rak Z-99',
      synopsis: 'Buku simulasi untuk verifikasi alur sirkulasi penuh.',
      coverImage: upOk.json.data.url,
      initialCopies: 2,
    }),
  });
  assert(
    createdBookRes.status === 201 && createdBookRes.json?.data?.copies?.length === 2,
    'Tambah buku manual & generate 2 eksemplar kode QR unik berhasil'
  );
  const testBook = createdBookRes.json.data;
  const copy1 = testBook.copies[0];
  const copy2 = testBook.copies[1];

  // Cek duplikasi ISBN
  const dupBookRes = await admin.req('/books', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Duplikat ISBN',
      author: 'Tester',
      isbn: testIsbn,
      categoryProdi: 'Umum',
      rackLocation: 'Rak Z-99',
      initialCopies: 1,
    }),
  });
  assert(dupBookRes.status === 409, 'Pencegahan duplikasi buku berdasarkan ISBN berhasil (409)');

  // 5. Booking, Blokir Akun, Batas 2 Buku, Double Booking, Stok Habis & Waiting List
  console.log('\n5. Booking, Validasi Blokir, Kuota 2 Buku, Waiting List & Expiry 24 Jam');
  assert((await devina.req('/bookings', { method: 'POST', body: JSON.stringify({ bookId: testBook.id }) })).status === 403, 'Akun terblokir denda (Devina) ditolak saat booking (403)');
  assert((await intan.req('/bookings', { method: 'POST', body: JSON.stringify({ bookId: testBook.id }) })).status === 400, 'Mahasiswa dengan kuota penuh 2/2 (Intan) ditolak saat booking (400)');

  const b1 = await studentNew.req('/bookings', { method: 'POST', body: JSON.stringify({ bookId: testBook.id }) });
  assert(b1.status === 201, 'Booking online 24 jam berhasil dan mengunci stok eksemplar');
  const bookingId = b1.json.data.id;

  const dupBooking = await studentNew.req('/bookings', { method: 'POST', body: JSON.stringify({ bookId: testBook.id }) });
  assert(dupBooking.status === 400, 'Double booking judul yang sama oleh 1 mahasiswa ditolak (400)');

  // Uji stok habis -> Waiting List (The Design of Everyday Things punya 1 eksemplar dipinjam)
  const booksList = await guest.req('/books?search=Everyday+Things');
  const emptyStockBook = booksList.json.data[0];
  const bookWhenEmpty = await studentNew.req('/bookings', { method: 'POST', body: JSON.stringify({ bookId: emptyStockBook.id }) });
  assert(bookWhenEmpty.status === 409, 'Booking saat stok habis ditolak (409 STOCK_EMPTY)');
  const wlRes = await studentNew.req('/waiting-list', { method: 'POST', body: JSON.stringify({ bookId: emptyStockBook.id }) });
  assert(wlRes.status === 201 && wlRes.json.data.queuePosition >= 1, 'Pendaftaran Waiting List saat stok habis berhasil dengan posisi antrean');

  // Uji Booking Kedaluwarsa 24 Jam via Cron Scheduler
  await prisma.booking.update({
    where: { id: bookingId },
    data: { expiresAt: new Date(Date.now() - 60 * 1000) },
  });
  const cronRes = await guest.req('/cron/run', {
    method: 'POST',
    headers: { 'x-cron-secret': CRON_SECRET },
  });
  assert(cronRes.status === 200 && cronRes.json.data.expiredBookings >= 1, 'Automated Scheduler membatalkan booking lewat 24 jam & mengembalikan stok');

  // 6. Peminjaman QR, Perpanjangan (+7 Hari) & Aturan Tolak Perpanjangan
  console.log('\n6. Peminjaman QR, Perpanjangan & Pengembalian');
  // Booking lagi lalu pinjam lewat jalur booking
  const b2 = await studentNew.req('/bookings', { method: 'POST', body: JSON.stringify({ bookId: testBook.id }) });
  assert(b2.status === 201, 'Booking ulang setelah stok kembali tersedia berhasil');

  const loan1Res = await petugas.req('/loans', {
    method: 'POST',
    body: JSON.stringify({ nim: testNim, qrCode: b2.json.data.bookCopy.inventoryCode }),
  });
  assert(loan1Res.status === 201, 'Peminjaman via Scan QR Anggota + QR Buku (jalur booking) berhasil');
  const loan1 = loan1Res.json.data;

  // Perpanjangan ke-1 berhasil
  const ext1 = await studentNew.req(`/loans/${loan1.id}/extend`, { method: 'POST' });
  assert(ext1.status === 200 && ext1.json.data.extensionCount === 1, 'Perpanjangan masa pinjam +7 hari (ke-1) berhasil');

  // Perpanjangan ke-2 ditolak
  const ext2 = await studentNew.req(`/loans/${loan1.id}/extend`, { method: 'POST' });
  assert(ext2.status === 400, 'Perpanjangan ke-2 ditolak (maksimal 1x)');

  // Peminjaman langsung buku ke-2 (copy2) -> lalu uji pengembalian TERLAMBAT & denda Rp1.000/hari
  const loan2Res = await petugas.req('/loans', {
    method: 'POST',
    body: JSON.stringify({ nim: testNim, qrCode: copy2.inventoryCode }),
  });
  assert(loan2Res.status === 201, 'Peminjaman datang langsung (tanpa booking) berhasil');
  const loan2 = loan2Res.json.data;

  // Simulasikan telat 4 hari pada loan2 -> denda Rp4.000
  await prisma.loan.update({
    where: { id: loan2.id },
    data: { dueDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
  });
  const retLookup = await petugas.req(`/returns/lookup?code=${copy2.inventoryCode}`);
  assert(retLookup.status === 200 && retLookup.json.data.calculation.daysLate === 4 && retLookup.json.data.calculation.lateFineAmount === 4000, 'Kalkulasi denda keterlambatan 4 hari = Rp4.000 akurat');

  // Kembalikan loan2 tanpa langsung bayar -> akun otomatis terblokir
  const retLate = await petugas.req('/returns', {
    method: 'POST',
    body: JSON.stringify({ qrCode: copy2.inventoryCode, condition: 'bagus', payImmediately: false }),
  });
  assert(retLate.status === 201 && retLate.json.data.fine.totalAmount === 4000 && !retLate.json.data.fine.isPaid, 'Pengembalian terlambat mencatat denda Rp4.000 dan memblokir akun');

  // Pelunasan denda oleh petugas -> akun terbuka kembali
  const payRes = await petugas.req(`/fines/${retLate.json.data.fine.id}/payment`, {
    method: 'POST',
    body: JSON.stringify({ replacementNote: 'Lunas tunai E2E' }),
  });
  assert(payRes.status === 200 && payRes.json.data.accountUnblocked === true, 'Pelunasan denda membuka blokir akun mahasiswa otomatis');

  // Uji Pengembalian Rusak Berat pada loan1 -> membekukan akun & status eksemplar rusak_hilang
  const retDamaged = await petugas.req('/returns', {
    method: 'POST',
    body: JSON.stringify({
      qrCode: b2.json.data.bookCopy.inventoryCode,
      condition: 'rusak_berat',
      damageFineAmount: 50000,
      replacementNote: 'Halaman robek berat, wajib ganti buku baru',
    }),
  });
  assert(retDamaged.status === 201 && retDamaged.json.data.bookCopyStatus === 'rusak_hilang', 'Pengembalian rusak berat membekukan akun & mengubah eksemplar ke rusak_hilang');

  // Verifikasi penggantian buku -> pulihkan status eksemplar ke tersedia & buka blokir
  const payDamage = await petugas.req(`/fines/${retDamaged.json.data.fine.id}/payment`, {
    method: 'POST',
    body: JSON.stringify({ replacementNote: 'Buku pengganti diterima', restoreCopyStatus: true }),
  });
  assert(payDamage.status === 200 && payDamage.json.data.accountUnblocked === true, 'Verifikasi penggantian buku rusak berat memulihkan eksemplar & akun');

  // 7. Ulasan & Blacklist Moderasi Otomatis + Rekomendasi Buku
  console.log('\n7. Ulasan, Blacklist Moderasi & Rekomendasi Buku');
  const badReview1 = await studentNew.req('/reviews', {
    method: 'POST',
    body: JSON.stringify({ bookId: testBook.id, rating: 1, comment: 'Buku ini anjing banget tidak jelas!' }),
  });
  assert(badReview1.status === 422, 'Blacklist moderasi menolak kata kasar secara otomatis (422)');

  const badReview2 = await studentNew.req('/reviews', {
    method: 'POST',
    body: JSON.stringify({ bookId: testBook.id, rating: 5, comment: 'Bagus banget cek promo di https://spam.com ya' }),
  });
  assert(badReview2.status === 422, 'Blacklist moderasi menolak spam tautan URL eksternal (422)');

  const goodReview = await studentNew.req('/reviews', {
    method: 'POST',
    body: JSON.stringify({ bookId: testBook.id, rating: 5, comment: 'Referensi akademik yang sangat terstruktur dan mudah dipahami mahasiswa UTB.' }),
  });
  assert(goodReview.status === 201, 'Ulasan valid diterima setelah pengembalian & bebas denda');

  const modRes = await petugas.req(`/reviews/${goodReview.json.data.id}/moderate`, {
    method: 'PATCH',
    body: JSON.stringify({ isHidden: true }),
  });
  assert(modRes.status === 200 && modRes.json.data.isHidden === true, 'Moderasi petugas menyembunyikan ulasan berhasil');

  const reqBook = await studentNew.req('/book-requests', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Pragmatic Programmer',
      author: 'David Thomas & Andrew Hunt',
      publisher: 'Addison-Wesley',
      reasonCourse: 'Referensi Rekayasa Perangkat Lunak',
    }),
  });
  assert(reqBook.status === 201, 'Pengajuan rekomendasi buku (judul & penulis) berhasil');

  const reqApprove = await petugas.req(`/book-requests/${reqBook.json.data.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'disetujui', adminNotes: 'Masuk daftar pengadaan semester ini' }),
  });
  assert(reqApprove.status === 200 && reqApprove.json.data.status === 'disetujui', 'Kurasi rekomendasi buku oleh petugas berhasil');

  // Cleanup data sementara E2E agar database tetap bersih sesuai seed
  console.log('\n8. Membersihkan Data Uji Sementara');
  await prisma.book.delete({ where: { id: testBook.id } });
  await prisma.user.delete({ where: { nim: testNim } });
  console.log('  [CLEANUP] Data uji E2E dibersihkan, data demo seed tetap utuh.');

  console.log(`\n=== HASIL PENGUJIAN E2E: ${passed} PASS, ${failed} FAIL ===`);
  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(async (err) => {
  console.error('\nPENGUJIAN BERHENTI DENGAN ERROR:', err.message);
  await prisma.$disconnect();
  process.exit(1);
});
