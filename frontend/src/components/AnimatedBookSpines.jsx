import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const DEFAULT_SPINES = [
  { id: 1, title: 'The Art of Stoicism', subtitle: 'FILSAFAT', color: '#9D4EDD', textColor: '#FFFFFF', height: 295, width: 66, rotate: -2 },
  { id: 2, title: 'Laut Bercerita', subtitle: 'SASTRA', color: '#F59E0B', textColor: '#1F2937', height: 265, width: 46, rotate: 0 },
  { id: 3, title: 'Atomic Habits', subtitle: 'PRODUKTIVITAS', color: '#D94E28', textColor: '#FFFFFF', height: 235, width: 78, rotate: -5 },
  { id: 4, title: 'Clean Code', subtitle: 'INFORMATIKA', color: '#1D4ED8', textColor: '#FFFFFF', height: 205, width: 54, rotate: 0 },
  { id: 5, title: 'Filosofi Teras', subtitle: 'STOIKISME', color: '#14534B', textColor: '#F7F5F0', height: 278, width: 60, rotate: 6 },
  { id: 6, title: 'Python Data Science', subtitle: 'AI & DATA', color: '#1F2937', textColor: '#F59E0B', height: 250, width: 52, rotate: -1 },
];

/**
 * Ilustrasi Editorial Book-Spines Interaktif (mengacu referensi visual PDF hal. 30 & 32)
 */
export default function AnimatedBookSpines({ books = [] }) {
  const navigate = useNavigate();

  const spines = DEFAULT_SPINES.map((preset, idx) => {
    const realBook = books[idx];
    return {
      ...preset,
      bookId: realBook?.id || null,
      title: realBook?.title || preset.title,
      subtitle: realBook?.categoryProdi || preset.subtitle,
    };
  });

  return (
    <div className="relative pt-8 pb-2">
      <div className="flex items-end justify-center gap-3 sm:gap-5 px-2 overflow-x-auto">
        {spines.map((spine, idx) => (
          <motion.button
            key={spine.id}
            type="button"
            onClick={() => navigate(spine.bookId ? `/books/${spine.bookId}` : '/catalog')}
            initial={{ opacity: 0, y: 40, rotate: spine.rotate }}
            animate={{ opacity: 1, y: 0, rotate: spine.rotate }}
            transition={{
              type: 'spring',
              stiffness: 190,
              damping: 18,
              delay: idx * 0.07,
            }}
            whileHover={{
              y: -22,
              rotate: 0,
              scale: 1.03,
              transition: { type: 'spring', stiffness: 280, damping: 16 },
            }}
            whileTap={{ scale: 0.98 }}
            style={{
              backgroundColor: spine.color,
              color: spine.textColor,
              height: `${spine.height}px`,
              width: `${spine.width}px`,
            }}
            className="group relative shrink-0 rounded-md shadow-book flex flex-col items-center justify-between py-4 px-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#14534B] focus:ring-offset-4"
            title={`Lihat buku: ${spine.title}`}
          >
            {/* Accent top line */}
            <span className="h-0.5 w-6 rounded-full bg-current opacity-40" />

            {/* Vertical Book Spine Title */}
            <div className="flex flex-1 items-center justify-center overflow-hidden py-2">
              <span
                style={{ writingMode: 'vertical-rl' }}
                className="font-serif text-sm sm:text-base font-bold tracking-wide line-clamp-1 max-h-[180px]"
              >
                {spine.title}
              </span>
            </div>

            {/* Bottom badge */}
            <span className="text-[8px] font-bold uppercase tracking-widest opacity-75 text-center leading-tight line-clamp-1">
              UTB
            </span>
          </motion.button>
        ))}
      </div>

      {/* Editorial shelf baseline */}
      <div className="mx-auto mt-1 h-[2px] w-full max-w-2xl bg-[#14534B]/25 rounded-full" />
      <p className="mt-3 text-center text-xs font-medium text-stone-500">
        Arahkan kursor atau klik punggung buku di atas untuk membuka cuplikan koleksi UTB-Book
      </p>
    </div>
  );
}
