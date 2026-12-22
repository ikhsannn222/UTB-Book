import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  QrCode,
  Clock,
  Sparkles,
  Library,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import AnimatedBookSpines from '../components/AnimatedBookSpines';
import BookCard from '../components/BookCard';
import LibraryScheduleSection, { LibraryScheduleStrip } from '../components/LibrarySchedule';

export default function LandingPage() {
  const { user } = useAuthStore();
  const [popularBooks, setPopularBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [booksRes, catsRes] = await Promise.all([
          api.get('/books?sort=popular&limit=6'),
          api.get('/categories'),
        ]);
        setPopularBooks(booksRes.data || []);
        setCategories(catsRes.data || []);
      } catch {
        // graceful fallback
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1F2937]">
      {/* Minimalist Top Bar (solid untuk performa scroll halus) */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#F7F5F0]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14534B] text-amber-300 shadow-sm">
              <Library className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-xl font-bold leading-none text-[#14534B]">UTB-Book</p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-500">
                Universitas Teknologi Bandung
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
            <Link to="/catalog" className="hover:text-[#14534B] transition">
              Katalog
            </Link>
            <a href="#populer" className="hover:text-[#14534B] transition">
              Buku Populer
            </a>
            <a href="#kategori" className="hover:text-[#14534B] transition">
              Kategori Prodi
            </a>
            <a href="#jadwal" className="hover:text-[#14534B] transition">
              Jadwal Buka
            </a>
            <a href="#layanan" className="hover:text-[#14534B] transition">
              Layanan
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-full bg-[#14534B] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0F3F39] transition"
              >
                Dasbor Saya <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-full bg-[#14534B] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0F3F39] transition"
              >
                Login Mahasiswa
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero Section (mengacu referensi visual PDF hal. 30 & 32) */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8 pt-12 sm:pt-16 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14534B]/20 bg-[#E7F2F0] px-3.5 py-1 text-xs font-bold text-[#14534B]">
              <Sparkles className="h-3.5 w-3.5" /> Perpustakaan Digital Kampus UTB
            </span>
            <h1 className="mt-5 font-serif text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.06] tracking-tight text-[#14534B]">
              By The Books,
              <span className="block text-[#1F2937] italic font-medium mt-1">
                for Future Thinkers.
              </span>
            </h1>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5 space-y-6"
          >
            <p className="editorial-prose text-sm sm:text-base text-stone-600">
              UTB-Book menghadirkan pengalaman membaca dan peminjaman koleksi akademik yang tenang,
              transparan, dan terintegrasi. Temukan referensi prodi, kunci eksemplar selama 24 jam
              secara online, dan pinjam di meja sirkulasi cukup dengan satu pindaian QR Anggota.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 rounded-full bg-[#1F2937] px-6 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#14534B] transition"
              >
                <BookOpen className="h-4 w-4" /> Jelajahi Buku
              </Link>
              <Link
                to={user ? '/profile' : '/login'}
                className="inline-flex items-center gap-2 rounded-full border border-[#14534B]/30 bg-white px-6 py-3.5 text-sm font-bold text-[#14534B] hover:bg-[#E7F2F0] transition"
              >
                {user ? 'Buka QR Anggota' : 'Login Mahasiswa'} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Interactive Animated Book Spines */}
        <div className="mt-10 sm:mt-14">
          <AnimatedBookSpines books={popularBooks} />
        </div>

        {/* Status & Jadwal Singkat Perpustakaan */}
        <div className="mt-10">
          <LibraryScheduleStrip />
        </div>
      </section>

      {/* Buku Populer */}
      <section id="populer" className="bg-white py-16 sm:py-20 border-y border-stone-200/70">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
                Kurasi Mahasiswa UTB
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#1F2937]">
                Koleksi Paling Populer
              </h2>
            </div>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14534B] hover:underline"
            >
              Lihat Seluruh Katalog <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-96 animate-pulse rounded-3xl bg-[#F7F5F0]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularBooks.map((book, idx) => (
                <BookCard key={book.id} book={book} index={idx} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Kategori Prodi */}
      <section id="kategori" className="mx-auto max-w-7xl px-5 sm:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
            Jelajahi Berdasarkan Bidang
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-[#1F2937]">
            Kategori & Program Studi
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div key={cat.id} className="transition-transform duration-200 hover:-translate-y-1">
              <Link
                to={`/catalog?category=${encodeURIComponent(cat.name)}`}
                className="group flex h-full flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-sm hover:border-[#14534B]/40 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-block h-3.5 w-10 rounded-full"
                      style={{ backgroundColor: cat.colorAccent }}
                    />
                    <span className="text-xs font-bold text-stone-400">
                      {cat._count?.books ?? 0} judul
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-bold text-[#1F2937] group-hover:text-[#14534B] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-sm text-stone-500 leading-relaxed">
                    {cat.description || 'Koleksi referensi pilihan perpustakaan UTB.'}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#14534B]">
                  Telusuri Kategori <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Jadwal Operasional Perpustakaan Lengkap */}
      <LibraryScheduleSection />

      {/* Informasi Layanan Perpustakaan */}
      <section id="layanan" className="bg-[#14534B] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Alur Layanan Modern
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold">
              Dirancang untuk Kenyamanan Belajar Mahasiswa UTB
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Clock,
                title: 'Booking Online 24 Jam',
                desc: 'Kunci stok eksemplar favoritmu secara real-time selama 24 jam sebelum diambil di meja sirkulasi. Kuota hingga 2 buku aktif bersamaan.',
              },
              {
                icon: QrCode,
                title: 'Sirkulasi QR Tanpa Antre Panjang',
                desc: 'QR Anggota dibuat otomatis dari NIM. Petugas cukup memindai QR Anggota & stiker QR eksemplar untuk transaksi 7 hari (+1x perpanjangan).',
              },
              {
                icon: ShieldCheck,
                title: 'Waiting List & Ulasan Terkurasi',
                desc: 'Stok habis? Daftar Waiting List untuk notifikasi instan saat buku kembali, serta baca ulasan jujur mahasiswa yang sudah meminjam.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-white/15 bg-white/10 p-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-[#0F3F39]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-serif text-xl font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm text-teal-100/80 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer Profesional */}
      <footer className="border-t border-stone-200 bg-[#FBF9F5] py-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14534B] text-amber-300">
                <Library className="h-4 w-4" />
              </div>
              <span className="font-serif text-xl font-bold text-[#14534B]">UTB-Book</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-stone-500 max-w-xs">
              Sistem Informasi Perpustakaan Digital Universitas Teknologi Bandung. Mendukung riset,
              literasi, dan akses koleksi akademik kampus secara modern.
            </p>
          </div>
          <div className="text-xs space-y-2 text-stone-600">
            <p className="font-bold uppercase tracking-wider text-[#1F2937]">Jam Operasional</p>
            <p>Senin – Jumat: 08.00 – 16.30 WIB</p>
            <p className="inline-flex items-center gap-1.5 text-stone-500">
              <MapPin className="h-3.5 w-3.5 text-[#14534B]" /> Kampus Universitas Teknologi Bandung, Jl. Soekarno Hatta
            </p>
          </div>
          <div className="text-xs space-y-2 text-stone-600">
            <p className="font-bold uppercase tracking-wider text-[#1F2937]">Akses Cepat</p>
            <div className="flex flex-col gap-1.5">
              <Link to="/catalog" className="hover:text-[#14534B]">Katalog Koleksi Buku</Link>
              <a href="#jadwal" className="hover:text-[#14534B]">Jadwal Buka Perpustakaan</a>
              <Link to="/login" className="hover:text-[#14534B]">Login Mahasiswa</Link>
              <a href="http://localhost:3000/login" className="hover:text-[#14534B]">
                Portal Admin &amp; Petugas Perpustakaan
              </a>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-5 sm:px-8 mt-8 pt-6 border-t border-stone-200/80 text-center text-xs text-stone-400">
          © 2026 Perpustakaan Universitas Teknologi Bandung — UTB-Book Digital Library.
        </div>
      </footer>
    </div>
  );
}
