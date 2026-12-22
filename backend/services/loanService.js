import prisma from '@/lib/prisma';
import { AppError } from '@/lib/apiResponse';
import { getBusinessRules } from './settingsService';
import { expireOverdueBookings } from './bookingService';
import { createNotification } from './notificationService';

/**
 * Scan 1 (Meja Sirkulasi): Cari profil mahasiswa + kuota + booking aktif
 */
export async function lookupMemberForCirculation(nimRaw) {
  await expireOverdueBookings();
  const nim = (nimRaw || '').trim();
  const rules = await getBusinessRules();

  const user = await prisma.user.findUnique({
    where: { nim },
    select: {
      id: true,
      nim: true,
      name: true,
      email: true,
      whatsappNumber: true,
      role: true,
      isBlocked: true,
      dailyCancelCount: true,
      lastCancelDate: true,
    },
  });

  if (!user || user.role !== 'mahasiswa') {
    throw new AppError(`Akun mahasiswa dengan NIM "${nim}" tidak ditemukan.`, 404);
  }

  const [activeLoans, activeBookings, unpaidFines] = await Promise.all([
    prisma.loan.findMany({
      where: { userId: user.id, status: { in: ['aktif', 'terlambat'] } },
      include: { bookCopy: { include: { book: true } }, fine: true },
      orderBy: { dueDate: 'asc' },
    }),
    prisma.booking.findMany({
      where: { userId: user.id, status: 'aktif' },
      include: { bookCopy: { include: { book: true } } },
      orderBy: { bookedAt: 'desc' },
    }),
    prisma.fine.findMany({
      where: { isPaid: false, loan: { userId: user.id } },
      include: { loan: { include: { bookCopy: { include: { book: true } } } } },
    }),
  ]);

  return {
    user,
    quota: {
      used: activeLoans.length + activeBookings.length,
      max: rules.max_active_books,
      activeLoansCount: activeLoans.length,
      activeBookingsCount: activeBookings.length,
    },
    activeLoans,
    activeBookings,
    unpaidFines,
  };
}

/**
 * Scan 2 (Meja Sirkulasi): Cari eksemplar berdasarkan inventoryCode atau qrCodeHash
 */
export async function lookupBookCopyForCirculation(qrRaw) {
  await expireOverdueBookings();
  const code = (qrRaw || '').trim();

  const copy = await prisma.bookCopy.findFirst({
    where: {
      OR: [{ inventoryCode: code }, { qrCodeHash: code }],
    },
    include: {
      book: true,
      bookings: {
        where: { status: 'aktif' },
        include: { user: { select: { id: true, nim: true, name: true } } },
        take: 1,
      },
      loans: {
        where: { status: { in: ['aktif', 'terlambat'] } },
        include: { user: { select: { id: true, nim: true, name: true } }, fine: true },
        orderBy: { loanDate: 'desc' },
        take: 1,
      },
    },
  });

  if (!copy) {
    throw new AppError(`Eksemplar buku dengan kode QR "${code}" tidak ditemukan.`, 404);
  }

  // POIN 3: Sertakan seluruh eksemplar saudara untuk judul yang sama agar petugas melihat kode mana yang dipinjam & mana yang tersisa
  const siblingCopies = await prisma.bookCopy.findMany({
    where: { bookId: copy.bookId },
    select: {
      id: true,
      inventoryCode: true,
      status: true,
      rackLocation: true,
    },
    orderBy: { inventoryCode: 'asc' },
  });

  return { ...copy, siblingCopies };
}

/**
 * Transaksi Peminjaman di Meja Sirkulasi (Flowchart 2A - Hybrid Booking & Direct)
 */
export async function createLoan({ nim, qrCode, petugasId }) {
  await expireOverdueBookings();
  const rules = await getBusinessRules();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const student = await tx.user.findUnique({ where: { nim: nim.trim() } });
    if (!student || student.role !== 'mahasiswa') {
      throw new AppError(`Mahasiswa dengan NIM "${nim}" tidak ditemukan.`, 404);
    }

    // Row lock pada book_copies berdasarkan kode inventaris / hash QR
    const lockedRows = await tx.$queryRaw`
      SELECT id FROM book_copies
      WHERE inventory_code = ${qrCode.trim()} OR qr_code_hash = ${qrCode.trim()}
      LIMIT 1
      FOR UPDATE
    `;

    if (!Array.isArray(lockedRows) || lockedRows.length === 0) {
      throw new AppError(`Eksemplar buku "${qrCode}" tidak ditemukan.`, 404);
    }

    const copy = await tx.bookCopy.findUnique({
      where: { id: Number(lockedRows[0].id) },
      include: { book: true },
    });

    if (copy.status === 'dipinjam') {
      const availableSiblings = await tx.bookCopy.findMany({
        where: { bookId: copy.bookId, status: 'tersedia' },
        select: { inventoryCode: true },
        orderBy: { inventoryCode: 'asc' },
      });
      const availableList = availableSiblings.map((c) => c.inventoryCode).join(', ');
      throw new AppError(
        availableList
          ? `Eksemplar ${copy.inventoryCode} sudah dipinjam. Eksemplar lain yang masih tersedia untuk judul ini: ${availableList}.`
          : `Eksemplar ${copy.inventoryCode} sudah dipinjam dan tidak ada eksemplar tersedia lainnya saat ini.`,
        400
      );
    }

    if (copy.status === 'rusak_hilang') {
      throw new AppError('Eksemplar buku berstatus rusak/hilang sehingga tidak dapat dipinjam.', 400);
    }

    let matchedBookingId = null;

    if (copy.status === 'dibooking') {
      // JALUR LEWAT BOOKING ONLINE (Flowchart 2A)
      const activeBooking = await tx.booking.findFirst({
        where: { bookCopyId: copy.id, status: 'aktif' },
      });

      if (!activeBooking || activeBooking.userId !== student.id) {
        throw new AppError('Buku Sedang Dibooking Mahasiswa Lain.', 403);
      }

      // Keamanan tambahan: pastikan akun tidak terblokir karena keterlambatan pinjaman lain
      if (student.isBlocked) {
        throw new AppError(
          'Akun Terblokir. Selesaikan tanggungan denda atau buku rusak terlebih dahulu di meja sirkulasi.',
          403
        );
      }

      matchedBookingId = activeBooking.id;
      await tx.booking.update({
        where: { id: activeBooking.id },
        data: { status: 'selesai' },
      });
    } else {
      // JALUR DATANG LANGSUNG TANPA BOOKING (Flowchart 2A)
      if (student.isBlocked) {
        throw new AppError(
          'Akun Terblokir, Selesaikan Denda / Tanggungan Buku Terlebih Dahulu.',
          403
        );
      }

      const [activeLoansCount, activeBookingsCount] = await Promise.all([
        tx.loan.count({
          where: { userId: student.id, status: { in: ['aktif', 'terlambat'] } },
        }),
        tx.booking.count({
          where: { userId: student.id, status: 'aktif' },
        }),
      ]);

      if (activeLoansCount + activeBookingsCount >= rules.max_active_books) {
        throw new AppError(
          `Kuota Maksimal ${rules.max_active_books} Buku Tercapai (gabungan pinjaman aktif dan booking aktif).`,
          400
        );
      }
    }

    const dueDate = new Date(now.getTime() + rules.loan_duration_days * 24 * 60 * 60 * 1000);

    await tx.bookCopy.update({
      where: { id: copy.id },
      data: { status: 'dipinjam' },
    });

    const loan = await tx.loan.create({
      data: {
        userId: student.id,
        bookCopyId: copy.id,
        verifiedByPetugasId: petugasId,
        bookingId: matchedBookingId,
        loanDate: now,
        dueDate,
        extensionCount: 0,
        status: 'aktif',
      },
      include: {
        user: { select: { id: true, nim: true, name: true, email: true } },
        bookCopy: { include: { book: true } },
        verifiedByPetugas: { select: { id: true, nim: true, name: true } },
      },
    });

    // Tandai waiting list user untuk buku ini selesai jika ada
    await tx.waitingList.updateMany({
      where: {
        userId: student.id,
        bookId: copy.bookId,
        status: { in: ['waiting', 'notified'] },
      },
      data: { status: 'fulfilled' },
    });

    await createNotification({
      userId: student.id,
      type: 'system',
      title: `Peminjaman Tercatat: ${copy.book.title}`,
      message: `Buku "${copy.book.title}" (${copy.inventoryCode}) berhasil dipinjam. Jatuh tempo pengembalian: ${dueDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} (${rules.loan_duration_days} hari).`,
      tx,
    });

    return loan;
  });
}

/**
 * Perpanjangan Masa Pinjam +7 Hari (Flowchart 2B)
 */
export async function extendLoan({ loanId, actorUser }) {
  const rules = await getBusinessRules();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({
      where: { id: loanId },
      include: {
        bookCopy: { include: { book: true } },
        user: { select: { id: true, nim: true, name: true, isBlocked: true } },
      },
    });

    if (!loan) throw new AppError('Transaksi peminjaman tidak ditemukan.', 404);

    if (actorUser.role === 'mahasiswa' && loan.userId !== actorUser.id) {
      throw new AppError('Anda tidak berhak memperpanjang peminjaman milik mahasiswa lain.', 403);
    }

    if (loan.status === 'kembali') {
      throw new AppError('Buku sudah dikembalikan sehingga tidak dapat diperpanjang.', 400);
    }

    // 1. Cek apakah sudah melewati jatuh tempo
    if (loan.status === 'terlambat' || now > new Date(loan.dueDate)) {
      throw new AppError(
        'Tolak: Buku Sudah Terlambat melewati tanggal jatuh tempo. Buku harus dikembalikan dan denda diselesaikan di meja sirkulasi.',
        400
      );
    }

    // 2. Cek batas maksimal perpanjangan 1x
    if (loan.extensionCount >= rules.max_extensions) {
      throw new AppError(
        `Tolak: Batas Perpanjangan Maksimal ${rules.max_extensions}x Tercapai.`,
        400
      );
    }

    // 3. Cek apakah ada peminat lain di daftar tunggu (Waiting List)
    const waitingCount = await tx.waitingList.count({
      where: {
        bookId: loan.bookCopy.bookId,
        status: 'waiting',
        userId: { not: loan.userId },
      },
    });

    if (waitingCount > 0) {
      throw new AppError(
        'Perpanjangan Dinonaktifkan: Buku sedang ditunggu mahasiswa lain di daftar tunggu (Waiting List).',
        400
      );
    }

    const newDueDate = new Date(
      new Date(loan.dueDate).getTime() + rules.extension_duration_days * 24 * 60 * 60 * 1000
    );

    const updated = await tx.loan.update({
      where: { id: loanId },
      data: {
        dueDate: newDueDate,
        extensionCount: loan.extensionCount + 1,
      },
      include: {
        bookCopy: { include: { book: true } },
        user: { select: { id: true, nim: true, name: true } },
      },
    });

    await createNotification({
      userId: loan.userId,
      type: 'system',
      title: `Perpanjangan Berhasil: ${loan.bookCopy.book.title}`,
      message: `Masa pinjam buku "${loan.bookCopy.book.title}" diperpanjang +${rules.extension_duration_days} hari. Tanggal jatuh tempo baru: ${newDueDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.`,
      tx,
    });

    return updated;
  });
}
