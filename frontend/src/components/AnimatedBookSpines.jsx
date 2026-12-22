import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

// Palet warna editorial baru yang lebih mewah, hangat & harmonis
const EDITORIAL_SPINES = [
  {
    id: 1,
    title: 'Clean Code',
    author: 'Robert C. Martin',
    subtitle: 'INFORMATIKA',
    bg: '#14534B',
    accent: '#E8C47C',
    textColor: '#F7F3EA',
    height: 286,
    width: 64,
    rotate: -3,
  },
  {
    id: 2,
    title: 'Filosofi Teras',
    author: 'Henry Manampiring',
    subtitle: 'FILSAFAT',
    bg: '#D4A359',
    accent: '#1F2937',
    textColor: '#1F2937',
    height: 256,
    width: 50,
    rotate: 0,
  },
  {
    id: 3,
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    subtitle: 'DESAIN',
    bg: '#B94A2A',
    accent: '#FDE6C4',
    textColor: '#FAF6F0',
    height: 236,
    width: 74,
    rotate: -4,
  },
  {
    id: 4,
    title: 'Atomic Habits',
    author: 'James Clear',
    subtitle: 'INDUSTRI',
    bg: '#1F364D',
    accent: '#E8C47C',
    textColor: '#F8FAFC',
    height: 222,
    width: 58,
    rotate: 1,
  },
  {
    id: 5,
    title: 'Laut Bercerita',
    author: 'Leila S. Chudori',
    subtitle: 'SASTRA',
    bg: '#6E2C3E',
    accent: '#F3D59B',
    textColor: '#FDF8F4',
    height: 274,
    width: 60,
    rotate: 4,
  },
  {
    id: 6,
    title: 'The Art of Stoicism',
    author: 'Adora Winquist',
    subtitle: 'UMUM',
    bg: '#4E6E5D',
    accent: '#F5E6C8',
    textColor: '#FAF7F2',
    height: 248,
    width: 56,
    rotate: -1,
  },
];

/**
 * Ilustrasi Editorial Book-Spines Interaktif (Redesigned: palet warna baru, detail hardcover, tanpa scrollbar)
 */
export default function AnimatedBookSpines({ books = [] }) {
  const navigate = useNavigate();
  const [hoveredBook, setHoveredBook] = useState(null);

  const spines = EDITORIAL_SPINES.map((preset, idx) => {
    const realBook = books[idx];
    return {
      ...preset,
      bookId: realBook?.id || null,
      title: realBook?.title || preset.title,
      author: realBook?.author || preset.author,
      subtitle: (realBook?.categoryProdi || preset.subtitle).toUpperCase(),
      year: realBook?.publicationYear || 'UTB',
    };
  });

  return (
    <div className="relative pt-10 pb-2">
      {/* Container tanpa scrollbar vertikal */}
      <div className="flex flex-wrap sm:flex-nowrap items-end justify-center gap-3 sm:gap-4 md:gap-5 px-2 pt-6 pb-1">
        {spines.map((spine, idx) => (
          <motion.button
            key={spine.id}
            type="button"
            onClick={() => navigate(spine.bookId ? `/books/${spine.bookId}` : '/catalog')}
            onMouseEnter={() => setHoveredBook(spine)}
            onMouseLeave={() => setHoveredBook(null)}
            onFocus={() => setHoveredBook(spine)}
            onBlur={() => setHoveredBook(null)}
            initial={{ opacity: 0, y: 28, rotate: spine.rotate }}
            animate={{ opacity: 1, y: 0, rotate: spine.rotate }}
            transition={{
              type: 'spring',
              stiffness: 180,
              damping: 20,
              delay: idx * 0.05,
            }}
            whileHover={{
              y: -20,
              rotate: 0,
              scale: 1.04,
              transition: { type: 'spring', stiffness: 280, damping: 18 },
            }}
            whileTap={{ scale: 0.98 }}
            style={{
              backgroundColor: spine.bg,
              color: spine.textColor,
              height: `${spine.height}px`,
              width: `${spine.width}px`,
            }}
            className="group relative shrink-0 rounded-md shadow-book flex flex-col items-center justify-between py-3.5 px-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#14534B] focus:ring-offset-4 overflow-hidden"
            title={`Buka detail: ${spine.title}`}
          >
            {/* Hardcover spine lighting & crease detail */}
            <span className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-white/15" />
            <span className="pointer-events-none absolute inset-y-0 left-2 w-[1px] bg-black/15" />
            <span className="pointer-events-none absolute inset-y-0 right-0 w-1 bg-black/15" />

            {/* Decorative double gold/cream top bands */}
            <div className="w-full px-1 space-y-1">
              <div className="h-[1.5px] w-full opacity-55" style={{ backgroundColor: spine.accent }} />
              <div className="h-[1px] w-2/3 mx-auto opacity-35" style={{ backgroundColor: spine.accent }} />
            </div>

            {/* Vertical Book Spine Title */}
            <div className="flex flex-1 items-center justify-center overflow-hidden py-2">
              <span
                style={{ writingMode: 'vertical-rl' }}
                className="font-serif text-[13px] sm:text-sm font-bold tracking-wide line-clamp-1 max-h-[175px]"
              >
                {spine.title}
              </span>
            </div>

            {/* Bottom foil band + year/edition */}
            <div className="w-full px-1 space-y-1.5 text-center">
              <div className="h-[1.5px] w-full opacity-50" style={{ backgroundColor: spine.accent }} />
              <span
                className="block text-[9px] font-bold tracking-widest opacity-80"
                style={{ color: spine.accent }}
              >
                {spine.year}
              </span>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Editorial Wooden/Stone Shelf Baseline */}
      <div className="mx-auto mt-1 max-w-2xl">
        <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-[#D9D2C5] via-[#C6BDAE] to-[#D9D2C5] shadow-sm" />
        <div className="mx-8 h-1 rounded-b-full bg-stone-300/60" />
      </div>

      {/* Live Preview Caption */}
      <div className="mt-4 min-h-[24px] text-center">
        {hoveredBook ? (
          <p className="text-xs font-semibold text-[#14534B]">
            <span className="font-serif font-bold text-sm text-[#1F2937]">{hoveredBook.title}</span>
            <span className="mx-2 text-stone-300">•</span>
            <span>{hoveredBook.author}</span>
            <span className="ml-2 rounded-full bg-[#E7F2F0] px-2 py-0.5 text-[10px] font-bold">
              Klik untuk detail
            </span>
          </p>
        ) : (
          <p className="text-xs font-medium text-stone-500">
            Arahkan kursor atau klik punggung buku di atas untuk membuka cuplikan koleksi UTB-Book
          </p>
        )}
      </div>
    </div>
  );
}
