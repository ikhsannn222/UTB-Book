# UTB-Book — Sistem Informasi Perpustakaan Digital Universitas Teknologi Bandung

**UTB-Book** adalah sistem informasi perpustakaan digital modern untuk **Universitas Teknologi Bandung (UTB)** yang dibangun dengan arsitektur terpisah antara **Backend + Admin Dashboard (Next.js, Prisma ORM, MySQL)** dan **Frontend Portal Mahasiswa (React.js, Vite, Tailwind CSS, Framer Motion)**.

---

## Fitur Utama

- **Integrasi Google Books API v1:** Pencarian metadata buku global berdasarkan Judul, Penulis, atau ISBN dengan pagination, penanganan timeout/rate-limit, pencegahan duplikasi ISBN, serta fallback **Input Manual** dan **Upload Foto Cover**.
- **Pelacakan Eksemplar Fisik & QR Code:** Setiap eksemplar fisik memiliki kode inventaris unik (misal `UTB-BK01-001`) dan hash QR unik, dilengkapi halaman **Cetak Stiker Label QR** (Logo UTB-Book + QR + kode teks, tombol Pilih Semua / Batalkan Semua, Modal Input QR Manual, Preview Cetak).
- **Meja Sirkulasi QR (Non-Mirrored Scanner):** Peminjaman 2-langkah (Scan QR Anggota -> Scan QR Eksemplar) mendukung jalur Booking Online maupun datang langsung, serta Pengembalian 1x scan dengan pilihan kondisi fisik (`Bagus`, `Rusak Ringan`, `Rusak Berat`, `Hilang`) dan fallback ketik manual.
- **Aturan Bisnis Tervalidasi Backend & Concurrency Control:**
  - Kuota maksimal **2 buku aktif** (gabungan booking aktif + peminjaman aktif).
  - Booking online mengunci stok **24 jam** dengan batas batal/hangus harian maksimal **3x/hari** dan MySQL row locking (`FOR UPDATE`).
  - Masa pinjam standar **7 hari**, perpanjangan maksimal **1x (+7 hari)** jika belum terlambat dan tidak ada antrean di **Waiting List**.
  - Denda keterlambatan otomatis **Rp1.000/hari/buku** serta pembekuan akun (`is_blocked = true`) untuk denda aktif maupun buku rusak berat/hilang hingga pelunasan/penggantian diverifikasi petugas.
- **Ulasan & Moderasi Blacklist Otomatis:** Hanya mahasiswa yang telah menyelesaikan peminjaman & bebas denda yang dapat mengulas (maks 1 ulasan/judul, dapat diedit). Komentar disaring otomatis secara *case-insensitive* terhadap daftar kata kasar, SARA, judi online/pinjol, dan tautan eksternal, plus moderasi sembunyikan/tampilkan oleh petugas.
- **Dashboard Administrasi (17 Menu + RBAC):** Statistik real-time MySQL, grafik peminjaman bulanan (Recharts), laporan & ekspor CSV, serta pemisahan hak akses ketat antara **Admin**, **Petugas**, dan **Mahasiswa**.
- **Portal Mahasiswa Simple Luxury:** Desain *editorial minimalism* (`#F7F5F0`, `#14534B`, `#1F2937`, `#F59E0B`, `#D94E28`), tipografi Playfair Display + Plus Jakarta Sans, animasi Book Spines interaktif (Framer Motion), QR Anggota digital otomatis dari NIM, live countdown tiket booking, dan lonceng notifikasi.

---

## Struktur Project

```text
UTB-book/
├── backend/                     # Next.js 15 (REST API + Admin Dashboard) — Port 3000
│   ├── app/
│   │   ├── api/                 # Route Handlers REST API
│   │   ├── admin/               # 17 halaman Dashboard Admin & Petugas
│   │   └── login/               # Halaman Login Staff
│   ├── components/              # Komponen UI Dashboard, QrScannerBox (non-mirrored), Modal, SwalHelper
│   ├── lib/                     # prisma.js, auth.js (JWT httpOnly), apiResponse.js, blacklist.js, upload.js, qr.js
│   ├── modules/                 # Zod validators
│   ├── services/                # Business logic layer (booking, loan, return, fine, review, googleBooks, scheduler)
│   ├── prisma/                  # schema.prisma, migrations/, seed.js
│   ├── scripts/                 # scheduler.js & e2e-test.js
│   ├── public/uploads/          # Direktori upload foto cover buku
│   ├── .env.example
│   └── package.json
│
├── frontend/                    # React.js + Vite (Portal Mahasiswa) — Port 5173
│   ├── src/
│   │   ├── components/          # AnimatedBookSpines, BookCard, StatusPill
│   │   ├── layouts/             # StudentLayout (Slim Sidebar + Bottom Nav)
│   │   ├── pages/               # Landing, Login, Register, Catalog, BookDetail, Bookings, Loans, History, WaitingList, Requests, Profile
│   │   ├── routes/              # ProtectedRoute
│   │   ├── services/            # Axios client (withCredentials: true)
│   │   ├── stores/              # Zustand auth & notification store
│   │   └── utils/               # SweetAlert2 wrapper & formatters
│   ├── .env.example
│   └── package.json
│
└── README.md
```

---

## Persyaratan Instalasi

- **Node.js** v20+ (teruji di Node.js v24.11.1)
- **npm** v10+
- **Laragon** (dengan **MySQL 8.0+**)
- Browser modern (Chrome / Edge / Firefox) dengan izin kamera jika ingin menguji pemindai QR webcam.

---

## Panduan Instalasi & Menjalankan Project (Laragon / Windows)

### 1. Menjalankan MySQL di Laragon & Membuat Database

1. Buka aplikasi **Laragon** dan klik **Start All** (pastikan layanan **MySQL** menyala pada port `3306`).
2. Buat database `utb_book` melalui Terminal Laragon / PowerShell:

```powershell
mysql -u root -e "CREATE DATABASE IF NOT EXISTS utb_book CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 2. Konfigurasi `.env` Backend & Frontend

Salin file `.env.example` menjadi `.env` pada masing-masing folder (jangan pernah meng-commit file `.env` berisi secret asli ke GitHub):

**Backend (`backend/.env`):**
```env
DATABASE_URL="mysql://root:@127.0.0.1:3306/utb_book"
JWT_SECRET="ganti-dengan-secret-key-minimal-32-karakter-yang-aman"
JWT_EXPIRES_IN="7d"
FRONTEND_URL="http://localhost:5173"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
GOOGLE_BOOKS_API_KEY=""
CRON_SECRET="utb-book-cron-secret-2026"
```

**Frontend (`frontend/.env`):**
```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_BACKEND_ORIGIN=http://localhost:3000
VITE_APP_NAME=UTB-Book
```

### 3. Instalasi Backend, Migrasi Prisma & Seeding

```powershell
cd c:\laragon\www\UTB-book\backend
npm install
npx prisma migrate dev --name init
npm run prisma:seed
```

Untuk melihat dan mengelola isi database secara visual dengan Prisma Studio:
```powershell
npm run prisma:studio
```

### 4. Instalasi Frontend

```powershell
cd c:\laragon\www\UTB-book\frontend
npm install
```

### 5. Menjalankan Backend dan Frontend

Buka **2 terminal terpisah**:

**Terminal 1 — Backend & Admin Dashboard (`http://localhost:3000`):**
```powershell
cd c:\laragon\www\UTB-book\backend
npm run dev
```
*(Sudah menggunakan **Next.js Turbopack** agar ringan saat development. Untuk performa paling kencang/zero-lag saat demo, gunakan `npm run build` lalu `npm run start`.)*

**Terminal 2 — Frontend Portal Mahasiswa (`http://localhost:5173`):**
```powershell
cd c:\laragon\www\UTB-book\frontend
npm run dev
```

Akses aplikasi:
- **Portal Mahasiswa:** `http://localhost:5173`
- **Dashboard Admin & Petugas:** `http://localhost:3000/login` -> `http://localhost:3000/admin`
- **Health Check REST API:** `http://localhost:3000/api/health`

---

## Cara Mengaktifkan Google Books API v1

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan buat / pilih project.
2. Buka menu **APIs & Services -> Library**, cari **Books API**, lalu klik **Enable**.
3. Buka **APIs & Services -> Credentials -> Create Credentials -> API Key**.
4. Salin API key ke `backend/.env` pada variabel `GOOGLE_BOOKS_API_KEY="AIza..."` lalu restart server backend.
5. Jika API key belum diisi atau terkena rate limit (`HTTP 429`), sistem secara otomatis menampilkan pesan informatif dan tombol **Input Manual** agar petugas tetap dapat menambahkan buku tanpa hambatan.

---

## Menjalankan Automated Background Scheduler (Windows / Laragon)

Scheduler menangani pemeriksaan booking kedaluwarsa 24 jam, pengingat jatuh tempo H-2 & H-1, serta kalkulasi denda harian Rp1.000/buku pada pukul 00:01 WIB.

**Opsi A — Jalankan daemon Node.js cron (disarankan saat development):**
```powershell
cd c:\laragon\www\UTB-book\backend
npm run scheduler
```

**Opsi B — Eksekusi satu kali (cocok untuk Windows Task Scheduler):**
```powershell
cd c:\laragon\www\UTB-book\backend
npm run scheduler:once
```
Untuk otomatisasi di Windows, buka **Task Scheduler -> Create Basic Task**, jadwalkan setiap 15 menit atau setiap hari pukul `00:01`, lalu arahkan Action ke:
- Program/script: `node`
- Arguments: `scripts/scheduler.js --once`
- Start in: `C:\laragon\www\UTB-book\backend`

**Opsi C — Pemicu Manual dari Dashboard Admin:**
Admin/Petugas juga dapat menekan tombol **"Cek Expiry & Denda"** di halaman Dashboard atau **"Jalankan Sekarang"** di menu **Pengaturan**.

---

## Akun Demo Pengujian (Hasil Seeder)

| Role | Nama | NIM / ID | Email | Password | Kondisi Awal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Admin** | Dr. Hendra Wijaya, M.T. | `ADM-001` | `admin@utb.ac.id` | `admin123` | Akses penuh 17 menu |
| **Petugas** | Azizah Rahmi, S.S.I | `PTG-001` | `azizah.perpus@utb.ac.id` | `admin123` | Sirkulasi QR, denda, moderasi |
| **Mahasiswa** | Azahra Aida Putri RD | `25552011153` | `25552011153@utb.ac.id` | `mhs123` | Aktif, 1 booking aktif, punya riwayat & ulasan |
| **Mahasiswa** | Devina Kirania | `25552011149` | `25552011149@utb.ac.id` | `mhs123` | **Terblokir**, telat 3 hari (`UTB-BK01-002`, denda Rp3.000) |
| **Mahasiswa** | Intan Nurjamilah | `25552011140` | `25552011140@utb.ac.id` | `mhs123` | Aktif, **kuota penuh 2/2 buku** (`UTB-BK04-002` & `UTB-BK09-001`) |

---

## Menjalankan Automated E2E Test

Pastikan backend aktif di `http://localhost:3000`, lalu jalankan:
```powershell
cd c:\laragon\www\UTB-book\backend
npm run test:e2e
```

---

## Mengatasi Error Umum (Troubleshooting)

1. **`Can't reach database server at 127.0.0.1:3306`**
   - Pastikan MySQL di Laragon sudah dijalankan (*Start All*). Periksa `DATABASE_URL` di `backend/.env` jika MySQL Anda memakai password root.
2. **Sesi Login tidak tersimpan saat mengakses dari Frontend (`5173`) ke Backend (`3000`)**
   - Pastikan keduanya dibuka menggunakan `localhost` yang konsisten (`http://localhost:5173` dan `http://localhost:3000`), bukan mencampur `127.0.0.1` dan `localhost`.
3. **Kamera QR Scanner tidak muncul**
   - Izinkan akses kamera pada browser untuk `http://localhost:3000`. Jika laptop tidak memiliki kamera atau ruangan gelap, gunakan kolom **Input Manual** tepat di bawah kotak pemindai — alur validasinya identik.
4. **Google Books API mengembalikan status 429 (Too Many Requests)**
   - Isi `GOOGLE_BOOKS_API_KEY` di `backend/.env` menggunakan API Key Google Cloud Anda, atau gunakan tab **Form Data Koleksi UTB / Manual**.
