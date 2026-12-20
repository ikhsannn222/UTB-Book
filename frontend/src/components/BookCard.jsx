import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Star, MapPin } from 'lucide-react';
import { resolveCoverUrl } from '../services/api';

export default function BookCard({ book }) {
  const cover = resolveCoverUrl(book.coverImage);
  const [imgError, setImgError] = useState(false);
  const available = book.stock?.available ?? 0;
  const total = book.stock?.total ?? 0;

  return (
    <div className="group h-full transition-transform duration-200 ease-out hover:-translate-y-1">
      <Link
        to={`/books/${book.id}`}
        className="flex h-full flex-col overflow-hidden rounded-3xl border border-stone-200/80 bg-white p-4 shadow-sm transition-shadow duration-200 group-hover:shadow-lg"
      >
        {/* Book Cover Container */}
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#EFECE4] mb-4">
          {cover && !imgError ? (
            <img
              src={cover}
              alt={book.title}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#14534B] to-[#0F3F39] p-5 text-center text-white">
              <BookOpen className="h-8 w-8 text-amber-300 mb-2 opacity-85" />
              <p className="font-serif text-sm font-bold line-clamp-3">{book.title}</p>
              <p className="mt-1 text-[11px] text-teal-200 line-clamp-1">{book.author}</p>
            </div>
          )}

          {/* Top Badges */}
          {book.isNewCollection && (
            <div className="absolute left-2.5 top-2.5">
              <span className="rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                Koleksi Baru
              </span>
            </div>
          )}

          <div className="absolute bottom-2.5 right-2.5">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
                available > 0 ? 'bg-white text-[#14534B]' : 'bg-[#D94E28] text-white'
              }`}
            >
              {available > 0 ? `${available}/${total} Tersedia` : 'Stok Habis'}
            </span>
          </div>
        </div>

        {/* Metadata */}
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#14534B]">
              {book.categoryProdi}
            </p>
            <h3 className="mt-1 font-serif text-lg font-bold leading-snug text-[#1F2937] line-clamp-2 group-hover:text-[#14534B] transition-colors">
              {book.title}
            </h3>
            <p className="mt-1 text-xs text-stone-500 line-clamp-1">{book.author}</p>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
            <span className="inline-flex items-center gap-1 text-stone-500">
              <MapPin className="h-3.5 w-3.5 text-[#14534B]" />
              {book.rackLocation}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
              <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
              {book.averageRating > 0 ? book.averageRating : 'Baru'}
              <span className="text-stone-400 font-normal">({book.reviewCount || 0})</span>
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
