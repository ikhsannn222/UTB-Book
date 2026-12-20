const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

function makeQrHash(code) {
  return crypto.createHash('sha256').update(`UTB-BOOK:${code}`).digest('hex').slice(0, 24).toUpperCase();
}

async function main() {
  console.log('Memulai seeding database UTB-Book...');

  const adminPassword = await bcrypt.hash('admin123', 10);
  const studentPassword = await bcrypt.hash('mhs123', 10);

  // 1. System Settings
  const defaultSettings = [
    { key: 'fine_per_day', value: '1000', description: 'Denda keterlambatan per hari per buku (Rupiah)' },
    { key: 'max_active_books', value: '2', description: 'Batas maksimal buku aktif (booking + pinjam)' },
    { key: 'loan_duration_days', value: '7', description: 'Durasi standar peminjaman (hari)' },
    { key: 'extension_duration_days', value: '7', description: 'Durasi perpanjangan peminjaman (hari)' },
    { key: 'max_extensions', value: '1', description: 'Maksimal perpanjangan per transaksi' },
    { key: 'booking_expiry_hours', value: '24', description: 'Batas waktu tahan booking online (jam)' },
    { key: 'max_daily_cancellations', value: '3', description: 'Batas maksimal batal/hangus booking per hari' },
    { key: 'library_name', value: 'Perpustakaan Universitas Teknologi Bandung', description: 'Nama resmi perpustakaan' },
    { key: 'library_hours', value: 'Senin - Jumat, 08:00 - 16:30 WIB', description: 'Jam operasional meja sirkulasi' },
  ];

  for (const s of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { description: s.description },
      create: s,
    });
  }

  // 2. Categories
  const categoryData = [
    { name: 'Teknik Informatika', slug: 'teknik-informatika', description: 'Pemrograman, AI, Data Science, Jaringan & Keamanan Siber', colorAccent: '#1D4ED8' },
    { name: 'Teknik Industri', slug: 'teknik-industri', description: 'Supply Chain, Produktivitas, Manajemen Operasi & Logistik', colorAccent: '#F59E0B' },
    { name: 'Desain (DKV)', slug: 'desain-dkv', description: 'UI/UX, Desain Produk, Komunikasi Visual & Tipografi', colorAccent: '#9D4EDD' },
    { name: 'Sastra & Umum', slug: 'sastra-umum', description: 'Novel Sejarah, Fiksi Indonesia, dan Bacaan Populer', colorAccent: '#D94E28' },
    { name: 'Umum', slug: 'umum', description: 'Filsafat, Pengembangan Diri, dan Referensi Lintas Prodi', colorAccent: '#14534B' },
  ];

  const categoriesMap = {};
  for (const cat of categoryData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoriesMap[cat.name] = saved;
  }

  // 3. Users (sesuai PDF hal. 20 + 1 akun Admin)
  const usersData = [
    {
      nim: 'ADM-001',
      name: 'Dr. Hendra Wijaya, M.T.',
      email: 'admin@utb.ac.id',
      whatsappNumber: '081200001111',
      password: adminPassword,
      role: 'admin',
      isBlocked: false,
    },
    {
      nim: 'PTG-001',
      name: 'Azizah Rahmi, S.S.I',
      email: 'azizah.perpus@utb.ac.id',
      whatsappNumber: '081234567890',
      password: adminPassword,
      role: 'petugas',
      isBlocked: false,
    },
    {
      nim: '25552011153',
      name: 'Azahra Aida Putri RD',
      email: '25552011153@utb.ac.id',
      whatsappNumber: '081298765432',
      password: studentPassword,
      role: 'mahasiswa',
      isBlocked: false,
    },
    {
      nim: '25552011149',
      name: 'Devina Kirania',
      email: '25552011149@utb.ac.id',
      whatsappNumber: '081311223344',
      password: studentPassword,
      role: 'mahasiswa',
      isBlocked: true,
    },
    {
      nim: '25552011140',
      name: 'Intan Nurjamilah',
      email: '25552011140@utb.ac.id',
      whatsappNumber: '081355667788',
      password: studentPassword,
      role: 'mahasiswa',
      isBlocked: false,
    },
  ];

  const usersMap = {};
  for (const u of usersData) {
    const saved = await prisma.user.upsert({
      where: { nim: u.nim },
      update: {
        name: u.name,
        email: u.email,
        whatsappNumber: u.whatsappNumber,
        role: u.role,
        isBlocked: u.isBlocked,
      },
      create: u,
    });
    usersMap[u.nim] = saved;
  }

  // 4. 10 Books & 19 Book Copies (sesuai PDF hal. 18-20)
  const booksSeed = [
    {
      title: 'The Art of Stoicism',
      author: 'Adora Winquist / Henry M.',
      publisher: 'Kompas Gramedia',
      publicationYear: 2021,
      publishedDate: '2021',
      isbn: '978-602-481-632-2',
      categoryProdi: 'Umum',
      tags: '#Filsafat, #MentalHealth',
      rackLocation: 'Rak B-02',
      pageCount: 248,
      language: 'id',
      synopsis: 'Panduan praktis menerapkan filosofi Stoa untuk menjaga ketenangan pikiran dan mengendalikan emosi dalam menghadapi tekanan akademik maupun kehidupan modern.',
      coverImage: 'https://covers.openlibrary.org/b/id/11744044-L.jpg',
      copies: [
        { inventoryCode: 'UTB-BK01-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK01-002', status: 'dipinjam' },
      ],
    },
    {
      title: 'Laut Bercerita',
      author: 'Leila S. Chudori',
      publisher: 'KPG',
      publicationYear: 2017,
      publishedDate: '2017',
      isbn: '978-602-424-694-5',
      categoryProdi: 'Sastra & Umum',
      tags: '#NovelSejarah, #Fiksi',
      rackLocation: 'Rak A-04',
      pageCount: 379,
      language: 'id',
      synopsis: 'Kisah persahabatan, cinta, keluarga, dan perjuangan aktivis mahasiswa tahun 1998 yang hilang dari sudut pandang Biru Laut dan keluarganya.',
      coverImage: 'https://covers.openlibrary.org/b/id/10648285-L.jpg',
      copies: [
        { inventoryCode: 'UTB-BK02-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK02-002', status: 'dibooking' },
      ],
    },
    {
      title: 'Seporsi Mie Ayam Sebelum Mati',
      author: 'Brian Khrisna',
      publisher: 'Gradien Mediatama',
      publicationYear: 2025,
      publishedDate: '2025',
      isbn: '978-602-208-261-3',
      categoryProdi: 'Sastra & Umum',
      tags: '#Fiksi, #SliceOfLife',
      rackLocation: 'Rak A-05',
      pageCount: 216,
      language: 'id',
      synopsis: 'Perjalanan menyentuh seorang pria yang menunda akhir hidupnya demi mencicipi semangkuk mie ayam terakhir, dan justru menemukan makna baru tentang kehidupan.',
      coverImage: 'https://covers.openlibrary.org/b/id/15268683-L.jpg',
      copies: [
        { inventoryCode: 'UTB-BK03-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK03-002', status: 'tersedia' },
      ],
    },
    {
      title: 'Atomic Habits',
      author: 'James Clear',
      publisher: 'Gramedia',
      publicationYear: 2019,
      publishedDate: '2019',
      isbn: '978-602-063-317-6',
      categoryProdi: 'Teknik Industri',
      tags: '#Produktivitas, #Kebiasaan',
      rackLocation: 'Rak B-01',
      pageCount: 352,
      language: 'id',
      synopsis: 'Sistem membangun kebiasaan baik dan menghilangkan kebiasaan buruk lewat empat kaidah perubahan perilaku yang kecil namun berdampak luar biasa.',
      coverImage: 'https://covers.openlibrary.org/b/id/12539702-L.jpg',
      copies: [
        { inventoryCode: 'UTB-BK04-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK04-002', status: 'dipinjam' },
        { inventoryCode: 'UTB-BK04-003', status: 'dipinjam' },
      ],
    },
    {
      title: 'Clean Code',
      author: 'Robert C. Martin',
      publisher: 'Prentice Hall',
      publicationYear: 2008,
      publishedDate: '2008',
      isbn: '978-013-235-088-4',
      categoryProdi: 'Teknik Informatika',
      tags: '#Pemrograman, #RPL',
      rackLocation: 'Rak C-01',
      pageCount: 464,
      language: 'en',
      synopsis: 'Panduan wajib bagi programmer dan software engineer untuk menulis kode yang bersih, rapi, terstruktur, mudah diuji, dan mudah dipelihara jangka panjang.',
      coverImage: 'https://covers.openlibrary.org/b/id/8065615-L.jpg',
      copies: [
        { inventoryCode: 'UTB-BK05-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK05-002', status: 'tersedia' },
      ],
    },
    {
      title: 'Jaringan Komputer & Internet',
      author: 'Onno W. Purbo',
      publisher: 'Andi Publisher',
      publicationYear: 2020,
      publishedDate: '2020',
      isbn: '978-979-299-812-2',
      categoryProdi: 'Teknik Informatika',
      tags: '#Jaringan, #KeamananSiber',
      rackLocation: 'Rak C-03',
      pageCount: 390,
      language: 'id',
      synopsis: 'Pembahasan lengkap konsep dasar jaringan TCP/IP, routing, administrasi server, infrastruktur internet, hingga praktik keamanan jaringan komputer.',
      coverImage: '/covers/jaringan-komputer.svg',
      copies: [
        { inventoryCode: 'UTB-BK06-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK06-002', status: 'dipinjam' },
      ],
    },
    {
      title: 'Python untuk Data Science',
      author: 'Budi Raharjo',
      publisher: 'Informatika',
      publicationYear: 2023,
      publishedDate: '2023',
      isbn: '978-623-713-178-6',
      categoryProdi: 'Teknik Informatika',
      tags: '#DataScience, #AI, #Python',
      rackLocation: 'Rak C-02',
      pageCount: 412,
      language: 'id',
      synopsis: 'Pengenalan pengolahan data dengan Pandas dan NumPy, visualisasi statistik modern, serta penerapan algoritma machine learning menggunakan Python.',
      coverImage: '/covers/python-data-science.svg',
      copies: [
        { inventoryCode: 'UTB-BK07-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK07-002', status: 'tersedia' },
      ],
    },
    {
      title: 'Manajemen Rantai Pasok',
      author: 'I Nyoman Pujawan',
      publisher: 'Andi Publisher',
      publicationYear: 2017,
      publishedDate: '2017',
      isbn: '978-979-296-341-0',
      categoryProdi: 'Teknik Industri',
      tags: '#SupplyChain, #Logistik',
      rackLocation: 'Rak D-01',
      pageCount: 360,
      language: 'id',
      synopsis: 'Konsep perancangan dan pengelolaan aliran barang, informasi, dan keuangan secara terintegrasi dalam jaringan rantai pasok industri modern.',
      coverImage: '/covers/manajemen-rantai-pasok.svg',
      copies: [
        { inventoryCode: 'UTB-BK08-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK08-002', status: 'rusak_hilang' },
      ],
    },
    {
      title: 'The Design of Everyday Things',
      author: 'Don Norman',
      publisher: 'Basic Books',
      publicationYear: 2013,
      publishedDate: '2013',
      isbn: '978-046-505-065-9',
      categoryProdi: 'Desain (DKV)',
      tags: '#UIUX, #DesainProduk',
      rackLocation: 'Rak E-01',
      pageCount: 368,
      language: 'en',
      synopsis: 'Eksplorasi mendalam psikologi kognitif di balik desain produk sehari-hari dan antarmuka digital agar intuitif, human-centered, dan minim kesalahan.',
      coverImage: 'https://covers.openlibrary.org/b/id/10007224-L.jpg',
      copies: [{ inventoryCode: 'UTB-BK09-001', status: 'dipinjam' }],
    },
    {
      title: 'Filosofi Teras',
      author: 'Henry Manampiring',
      publisher: 'Kompas',
      publicationYear: 2018,
      publishedDate: '2018',
      isbn: '978-602-412-518-9',
      categoryProdi: 'Umum',
      tags: '#Filsafat, #Stoikisme',
      rackLocation: 'Rak B-02',
      pageCount: 320,
      language: 'id',
      synopsis: 'Pengantar filsafat Stoisisme dengan bahasa ringan dan relevan bagi generasi muda untuk mengatasi emosi negatif dan kekhawatiran berlebih.',
      coverImage: 'https://covers.openlibrary.org/b/id/15255806-L.jpg',
      copies: [
        { inventoryCode: 'UTB-BK10-001', status: 'tersedia' },
        { inventoryCode: 'UTB-BK10-002', status: 'tersedia' },
      ],
    },
  ];

  const booksMap = {};
  const copiesMap = {};

  for (const item of booksSeed) {
    const { copies, ...bookFields } = item;
    const category = categoriesMap[bookFields.categoryProdi] || categoriesMap['Umum'];

    const book = await prisma.book.upsert({
      where: { isbn: bookFields.isbn },
      update: {
        ...bookFields,
        categoryId: category.id,
      },
      create: {
        ...bookFields,
        categoryId: category.id,
      },
    });
    booksMap[bookFields.isbn] = book;

    for (const cp of copies) {
      const savedCopy = await prisma.bookCopy.upsert({
        where: { inventoryCode: cp.inventoryCode },
        update: {
          status: cp.status,
          rackLocation: bookFields.rackLocation,
        },
        create: {
          bookId: book.id,
          inventoryCode: cp.inventoryCode,
          qrCodeHash: makeQrHash(cp.inventoryCode),
          rackLocation: bookFields.rackLocation,
          status: cp.status,
        },
      });
      copiesMap[cp.inventoryCode] = savedCopy;
    }
  }

  // 5. Seed Transaksi Awal sesuai PDF hal. 20 (hanya jika belum ada)
  const existingLoansCount = await prisma.loan.count();
  if (existingLoansCount === 0) {
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    const daysAhead = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

    const petugas = usersMap['PTG-001'];
    const azahra = usersMap['25552011153'];
    const devina = usersMap['25552011149'];
    const intan = usersMap['25552011140'];

    // Devina Kirania: meminjam UTB-BK01-002 (telat 3 hari, denda Rp3.000, akun terblokir)
    const devinaLoan = await prisma.loan.create({
      data: {
        userId: devina.id,
        bookCopyId: copiesMap['UTB-BK01-002'].id,
        verifiedByPetugasId: petugas.id,
        loanDate: daysAgo(10),
        dueDate: daysAgo(3),
        extensionCount: 0,
        status: 'terlambat',
      },
    });

    await prisma.fine.create({
      data: {
        loanId: devinaLoan.id,
        fineType: 'keterlambatan',
        daysLate: 3,
        totalAmount: 3000,
        isPaid: false,
      },
    });

    // Intan Nurjamilah: meminjam 2 buku (UTB-BK04-002 & UTB-BK09-001) -> batas kuota penuh
    await prisma.loan.create({
      data: {
        userId: intan.id,
        bookCopyId: copiesMap['UTB-BK04-002'].id,
        verifiedByPetugasId: petugas.id,
        loanDate: daysAgo(2),
        dueDate: daysAhead(5),
        extensionCount: 0,
        status: 'aktif',
      },
    });

    await prisma.loan.create({
      data: {
        userId: intan.id,
        bookCopyId: copiesMap['UTB-BK09-001'].id,
        verifiedByPetugasId: petugas.id,
        loanDate: daysAgo(4),
        dueDate: daysAhead(3),
        extensionCount: 0,
        status: 'aktif',
      },
    });

    // Riwayat pengembalian selesai untuk Azahra agar bisa langsung menguji/melihat riwayat & ulasan
    await prisma.loan.create({
      data: {
        userId: azahra.id,
        bookCopyId: copiesMap['UTB-BK05-001'].id,
        verifiedByPetugasId: petugas.id,
        loanDate: daysAgo(18),
        dueDate: daysAgo(11),
        returnedAt: daysAgo(12),
        returnCondition: 'bagus',
        status: 'kembali',
      },
    });

    await prisma.loan.create({
      data: {
        userId: azahra.id,
        bookCopyId: copiesMap['UTB-BK10-001'].id,
        verifiedByPetugasId: petugas.id,
        loanDate: daysAgo(14),
        dueDate: daysAgo(7),
        returnedAt: daysAgo(8),
        returnCondition: 'bagus',
        status: 'kembali',
      },
    });

    // Booking aktif contoh: UTB-BK02-002 (Laut Bercerita) oleh Azahra (masih punya sisa 1 slot kuota)
    await prisma.booking.create({
      data: {
        bookingCode: 'BKG-UTB-20260001',
        userId: azahra.id,
        bookCopyId: copiesMap['UTB-BK02-002'].id,
        bookedAt: now,
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        status: 'aktif',
      },
    });

    // Waiting List: Azahra menunggu The Design of Everyday Things (stok 0 tersedia)
    await prisma.waitingList.create({
      data: {
        userId: azahra.id,
        bookId: booksMap['978-046-505-065-9'].id,
        status: 'waiting',
        isNotified: false,
      },
    });

    // Ulasan awal
    await prisma.review.create({
      data: {
        userId: azahra.id,
        bookId: booksMap['978-013-235-088-4'].id,
        rating: 5,
        comment: 'Buku wajib untuk mahasiswa Teknik Informatika UTB! Penjelasan prinsip penulisan kode bersih sangat praktis dan langsung terasa manfaatnya saat mengerjakan proyek tugas akhir.',
        isHidden: false,
      },
    });

    // Usulan buku awal
    await prisma.bookRequest.create({
      data: {
        userId: azahra.id,
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        publisher: "O'Reilly Media",
        reasonCourse: 'Referensi mata kuliah Sistem Terdistribusi & Basis Data Lanjut semester 6.',
        status: 'ditinjau',
      },
    });

    // Notifikasi awal
    await prisma.notification.createMany({
      data: [
        {
          userId: devina.id,
          type: 'overdue',
          title: 'Keterlambatan & Denda Berjalan',
          message: 'Masa peminjaman buku The Art of Stoicism (UTB-BK01-002) telah melewati jatuh tempo 3 hari. Total denda berjalan Rp3.000. Hak peminjaman ditangguhkan sementara hingga administrasi diselesaikan di meja sirkulasi.',
          channel: 'in_app',
        },
        {
          userId: azahra.id,
          type: 'booking',
          title: 'Tiket Booking Aktif (24 Jam)',
          message: 'Booking untuk buku Laut Bercerita (UTB-BK02-002) berhasil dikonfirmasi. Tunjukkan QR Anggota Anda di meja sirkulasi dalam 24 jam.',
          channel: 'in_app',
        },
        {
          userId: intan.id,
          type: 'due_h2',
          title: 'Pengingat Jatuh Tempo Peminjaman',
          message: 'Buku The Design of Everyday Things (UTB-BK09-001) akan jatuh tempo dalam 3 hari. Pastikan mengembalikan tepat waktu atau ajukan perpanjangan jika tidak ada antrean.',
          channel: 'in_app',
        },
      ],
    });
  }

  console.log('Seeding database UTB-Book selesai dengan sukses!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
