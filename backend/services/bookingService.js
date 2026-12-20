import prisma from '@/lib/prisma';
import { AppError } from '@/lib/apiResponse';
import { generateBookingCode } from '@/lib/qr';
import { getBusinessRules } from './settingsService';
import { createNotification, notifyWaitingListForBook } from './notificationService';

function isSameCalendarDay(d1, d2) {
  if (!d1 || !d2) return false;
  const a = new Date(d1);
  const b = new Date(d2);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Mengembalikan jumlah pembatalan/hangus booking hari ini (reset otomatis jika ganti hari)
 */
export function getTodayCancelCount(user, now = new Date()) {
  if (!user?.lastCancelDate) return 0;
  return isSameCalendarDay(user.lastCancelDate, now) ? user.dailyCancelCount : 0;
}

// Throttle pengecekan otomatis saat read request agar tidak membebani tiap query katalog/dashboard
let lastExpiryCheckAt = 0;
const EXPIRY_THROTTLE_MS = 60 * 1000;

/**
 * Memeriksa dan menghanguskan seluruh booking yang melewati batas 24 jam (Flowchart 1 - Sistem Timer)
 */
export async function expireOverdueBookings({ force = false } = {}) {
  const nowMs = Date.now();
  if (!force && nowMs - lastExpiryCheckAt < EXPIRY_THROTTLE_MS) {
    return { expiredCount: 0, throttled: true };
  }
  lastExpiryCheckAt = nowMs;

  const now = new Date();
  const expiredBookings = await prisma.booking.findMany({
    where: {
      status: 'aktif',
      expiresAt: { lte: now },
    },
    include: {
      user: true,
      bookCopy: { include: { book: true } },
    },
  });

  if (expiredBookings.length === 0) {
    return { expiredCount: 0 };
  }

  let expiredCount = 0;

  for (const booking of expiredBookings) {
    await prisma.$transaction(async (tx) => {
      // Re-check status agar idempotent
      const current = await tx.booking.findUnique({ where: { id: booking.id } });
      if (!current || current.status !== 'aktif') return;

      await tx.booking.update({
        where: { id: booking.id },
        data: { status: 'hangus' },
      });

      const currentCopy = await tx.bookCopy.findUnique({ where: { id: booking.bookCopyId } });
      if (currentCopy && currentCopy.status === 'dibooking') {
        await tx.bookCopy.update({
          where: { id: booking.bookCopyId },
          data: { status: 'tersedia' },
        });
      }

      const freshUser = await tx.user.findUnique({ where: { id: booking.userId } });
      const prevTodayCount = getTodayCancelCount(freshUser, now);

      await tx.user.update({
        where: { id: booking.userId },
        data: {
          dailyCancelCount: prevTodayCount + 1,
          lastCancelDate: now,
        },
      });

      await createNotification({
        userId: booking.userId,
        type: 'booking',
        title: 'Booking Hangus Otomatis (24 Jam)',
        message: `Reservasi buku "${booking.bookCopy.book.title}" (${booking.bookCopy.inventoryCode}) telah melewati batas waktu 24 jam dan dibatalkan otomatis. Stok dikembalikan ke rak.`,
        tx,
      });

      await notifyWaitingListForBook(booking.bookCopy.bookId, tx);
      expiredCount += 1;
    });
  }

  return { expiredCount };
}

/**
 * Membuat booking online baru dengan row-level locking MySQL (anti double booking)
 */
export async function createBooking({ userId, bookId }) {
  // Pastikan booking kedaluwarsa sudah dibersihkan terlebih dahulu
  await expireOverdueBookings({ force: true });

  const rules = await getBusinessRules();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('Akun pengguna tidak ditemukan.', 404);

    // 1. Cek blokir akun (denda / buku rusak)
    if (user.isBlocked) {
      throw new AppError(
        'Akun Terblokir. Silakan selesaikan tanggungan denda atau penggantian buku di meja sirkulasi perpustakaan terlebih dahulu.',
        403
      );
    }

    // 2. Cek kuota maksimal 2 buku (gabungan pinjaman aktif + booking aktif)
    const [activeLoansCount, activeBookingsCount] = await Promise.all([
      tx.loan.count({
        where: {
          userId,
          status: { in: ['aktif', 'terlambat'] },
        },
      }),
      tx.booking.count({
        where: {
          userId,
          status: 'aktif',
        },
      }),
    ]);

    if (activeLoansCount + activeBookingsCount >= rules.max_active_books) {
      throw new AppError(
        `Kuota Maksimal ${rules.max_active_books} Buku Tercapai (gabungan booking aktif dan peminjaman aktif).`,
        400
      );
    }

    // 3. Cegah mahasiswa membooking judul yang sama dua kali secara aktif
    const duplicateActiveBooking = await tx.booking.findFirst({
      where: {
        userId,
        status: 'aktif',
        bookCopy: { bookId },
      },
    });
    if (duplicateActiveBooking) {
      throw new AppError('Anda sudah memiliki booking aktif untuk judul buku ini.', 400);
    }

    const duplicateActiveLoan = await tx.loan.findFirst({
      where: {
        userId,
        status: { in: ['aktif', 'terlambat'] },
        bookCopy: { bookId },
      },
    });
    if (duplicateActiveLoan) {
      throw new AppError('Anda sedang meminjam judul buku ini.', 400);
    }

    // 4. Cek batas batal/hangus harian maksimal 3x (Flowchart 1)
    const todayCancelCount = getTodayCancelCount(user, now);
    if (todayCancelCount >= rules.max_daily_cancellations) {
      throw new AppError(
        `Batas Maksimal ${rules.max_daily_cancellations}x Batal/Hangus Booking Harian telah tercapai. Anda dapat melakukan booking kembali besok.`,
        400
      );
    }

    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) throw new AppError('Buku tidak ditemukan.', 404);

    // 5. Row-level locking pada eksemplar yang tersedia (anti race condition)
    const lockedCopies = await tx.$queryRaw`
      SELECT id FROM book_copies
      WHERE book_id = ${bookId} AND status = 'tersedia'
      ORDER BY id ASC
      LIMIT 1
      FOR UPDATE
    `;

    if (!Array.isArray(lockedCopies) || lockedCopies.length === 0) {
      throw new AppError(
        'Seluruh eksemplar buku ini sedang tidak tersedia di rak. Anda dapat mendaftar Waiting List (Ingatkan Saya).',
        409,
        { code: 'STOCK_EMPTY' }
      );
    }

    const copyId = Number(lockedCopies[0].id);
    const expiresAt = new Date(now.getTime() + rules.booking_expiry_hours * 60 * 60 * 1000);

    await tx.bookCopy.update({
      where: { id: copyId },
      data: { status: 'dibooking' },
    });

    const booking = await tx.booking.create({
      data: {
        bookingCode: generateBookingCode(),
        userId,
        bookCopyId: copyId,
        bookedAt: now,
        expiresAt,
        status: 'aktif',
      },
      include: {
        bookCopy: { include: { book: true } },
        user: { select: { id: true, nim: true, name: true, email: true } },
      },
    });

    // Jika mahasiswa sebelumnya berada di waiting list buku ini, tandai terpenuhi
    await tx.waitingList.updateMany({
      where: {
        userId,
        bookId,
        status: { in: ['waiting', 'notified'] },
      },
      data: { status: 'fulfilled' },
    });

    await createNotification({
      userId,
      type: 'booking',
      title: `Tiket Booking Terbit: ${book.title}`,
      message: `Eksemplar ${booking.bookCopy.inventoryCode} berhasil dikunci untuk Anda selama ${rules.booking_expiry_hours} jam (Kode: ${booking.bookingCode}). Tunjukkan QR Anggota Anda ke petugas meja sirkulasi sebelum batas waktu berakhir.`,
      tx,
    });

    return booking;
  });
}

/**
 * Membatalkan booking aktif -> tambah batal harian +1, kembalikan stok ke 'tersedia'
 */
export async function cancelBooking({ bookingId, actorUser }) {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: {
        bookCopy: { include: { book: true } },
        user: true,
      },
    });

    if (!booking) throw new AppError('Data booking tidak ditemukan.', 404);

    if (actorUser.role === 'mahasiswa' && booking.userId !== actorUser.id) {
      throw new AppError('Anda tidak berhak membatalkan booking milik mahasiswa lain.', 403);
    }

    if (booking.status !== 'aktif') {
      throw new AppError(`Booking tidak dapat dibatalkan karena berstatus "${booking.status}".`, 400);
    }

    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'batal' },
      include: {
        bookCopy: { include: { book: true } },
        user: { select: { id: true, nim: true, name: true } },
      },
    });

    if (booking.bookCopy.status === 'dibooking') {
      await tx.bookCopy.update({
        where: { id: booking.bookCopyId },
        data: { status: 'tersedia' },
      });
    }

    // Tambah catatan pembatalan harian mahasiswa sesuai Flowchart 1
    const prevTodayCount = getTodayCancelCount(booking.user, now);
    await tx.user.update({
      where: { id: booking.userId },
      data: {
        dailyCancelCount: prevTodayCount + 1,
        lastCancelDate: now,
      },
    });

    await createNotification({
      userId: booking.userId,
      type: 'booking',
      title: 'Booking Dibatalkan',
      message: `Booking buku "${booking.bookCopy.book.title}" (${booking.bookCopy.inventoryCode}) telah dibatalkan. Stok buku dikembalikan ke rak.`,
      tx,
    });

    await notifyWaitingListForBook(booking.bookCopy.bookId, tx);

    return updated;
  });
}
