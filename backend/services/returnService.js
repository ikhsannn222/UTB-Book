import prisma from '@/lib/prisma';
import { AppError } from '@/lib/apiResponse';
import { getBusinessRules } from './settingsService';
import { createNotification, notifyWaitingListForBook } from './notificationService';

export function calculateDaysLate(dueDate, referenceDate = new Date()) {
  const due = new Date(dueDate);
  const ref = new Date(referenceDate);
  // Bandingkan berdasarkan batas hari kalender (00:00)
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const refStart = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const diffMs = refStart.getTime() - dueStart.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Scan QR buku di menu Pengembalian -> temukan transaksi pinjam aktif terakhir & kalkulasi estimasi denda
 */
export async function lookupActiveLoanForReturn(qrRaw) {
  const code = (qrRaw || '').trim();
  const rules = await getBusinessRules();

  const copy = await prisma.bookCopy.findFirst({
    where: {
      OR: [{ inventoryCode: code }, { qrCodeHash: code }],
    },
    include: {
      book: true,
      loans: {
        where: { status: { in: ['aktif', 'terlambat'] } },
        include: {
          user: {
            select: {
              id: true,
              nim: true,
              name: true,
              email: true,
              whatsappNumber: true,
              isBlocked: true,
            },
          },
          fine: true,
        },
        orderBy: { loanDate: 'desc' },
        take: 1,
      },
    },
  });

  if (!copy) {
    throw new AppError(`Eksemplar buku dengan kode "${code}" tidak ditemukan.`, 404);
  }

  const activeLoan = copy.loans[0];
  if (!activeLoan) {
    throw new AppError(
      `Eksemplar ${copy.inventoryCode} tidak sedang dalam status dipinjam (status saat ini: ${copy.status}).`,
      400
    );
  }

  const daysLate = calculateDaysLate(activeLoan.dueDate);
  const lateFineAmount = daysLate * rules.fine_per_day;

  return {
    copy: {
      id: copy.id,
      inventoryCode: copy.inventoryCode,
      rackLocation: copy.rackLocation || copy.book.rackLocation,
      status: copy.status,
      book: copy.book,
    },
    loan: activeLoan,
    calculation: {
      daysLate,
      finePerDay: rules.fine_per_day,
      lateFineAmount,
      isOverdue: daysLate > 0,
    },
  };
}

/**
 * Memproses pengembalian di Meja Sirkulasi (Flowchart 3A)
 */
export async function processReturn({
  qrCode,
  condition,
  payImmediately = false,
  damageFineAmount = 0,
  replacementNote = null,
  petugasId,
}) {
  const rules = await getBusinessRules();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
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

    const activeLoan = await tx.loan.findFirst({
      where: {
        bookCopyId: copy.id,
        status: { in: ['aktif', 'terlambat'] },
      },
      include: {
        user: true,
        fine: true,
      },
      orderBy: { loanDate: 'desc' },
    });

    if (!activeLoan) {
      throw new AppError(
        `Tidak ada transaksi peminjaman aktif untuk eksemplar ${copy.inventoryCode}.`,
        400
      );
    }

    const daysLate = calculateDaysLate(activeLoan.dueDate, now);
    const lateFine = daysLate * rules.fine_per_day;
    const isSevereDamageOrLost = condition === 'rusak_berat' || condition === 'hilang';

    // Tutup transaksi pinjaman
    const updatedLoan = await tx.loan.update({
      where: { id: activeLoan.id },
      data: {
        status: 'kembali',
        returnedAt: now,
        returnCondition: condition,
      },
    });

    let fineRecord = null;
    let notifiedWaiters = 0;

    if (isSevereDamageOrLost) {
      // JALUR BUKU RUSAK BERAT / HILANG (Flowchart 3A)
      await tx.bookCopy.update({
        where: { id: copy.id },
        data: {
          status: 'rusak_hilang',
          notes: replacementNote || `Dilaporkan ${condition.replace('_', ' ')} pada ${now.toISOString().slice(0, 10)}`,
        },
      });

      const totalAmount = lateFine + Number(damageFineAmount || 0);

      fineRecord = await tx.fine.upsert({
        where: { loanId: activeLoan.id },
        update: {
          fineType: condition,
          daysLate,
          totalAmount,
          replacementNote:
            replacementNote ||
            `Tanggungan penggantian buku fisik (${condition === 'hilang' ? 'Hilang' : 'Rusak Berat'})`,
          isPaid: false,
          paidAt: null,
        },
        create: {
          loanId: activeLoan.id,
          fineType: condition,
          daysLate,
          totalAmount,
          replacementNote:
            replacementNote ||
            `Tanggungan penggantian buku fisik (${condition === 'hilang' ? 'Hilang' : 'Rusak Berat'})`,
          isPaid: false,
        },
      });

      // Bekukan akun mahasiswa sampai verifikasi penggantian/pelunasan di meja sirkulasi
      await tx.user.update({
        where: { id: activeLoan.userId },
        data: { isBlocked: true },
      });

      await createNotification({
        userId: activeLoan.userId,
        type: 'fine',
        title: `Akun Dibekukan — Tanggungan Buku ${condition === 'hilang' ? 'Hilang' : 'Rusak Berat'}`,
        message: `Buku "${copy.book.title}" (${copy.inventoryCode}) dikembalikan dengan kondisi ${condition.replace('_', ' ')}. Akun Anda dibekukan sementara hingga penggantian buku fisik / pelunasan dikonfirmasi petugas.`,
        tx,
      });
    } else {
      // JALUR BUKU AMAN (BAGUS / RUSAK RINGAN)
      await tx.bookCopy.update({
        where: { id: copy.id },
        data: { status: 'tersedia' },
      });

      const extraFine = condition === 'rusak_ringan' ? Number(damageFineAmount || 0) : 0;
      const totalAmount = lateFine + extraFine;

      if (totalAmount > 0) {
        const fineType = daysLate > 0 ? 'keterlambatan' : 'rusak_ringan';
        fineRecord = await tx.fine.upsert({
          where: { loanId: activeLoan.id },
          update: {
            fineType,
            daysLate,
            totalAmount,
            replacementNote: replacementNote || undefined,
            isPaid: Boolean(payImmediately),
            paidAt: payImmediately ? now : null,
            confirmedByPetugasId: payImmediately ? petugasId : null,
          },
          create: {
            loanId: activeLoan.id,
            fineType,
            daysLate,
            totalAmount,
            replacementNote: replacementNote || undefined,
            isPaid: Boolean(payImmediately),
            paidAt: payImmediately ? now : null,
            confirmedByPetugasId: payImmediately ? petugasId : null,
          },
        });

        if (payImmediately) {
          // Cek apakah masih ada tanggungan lain yang belum lunas atau pinjaman terlambat lain
          const [otherUnpaid, otherOverdue] = await Promise.all([
            tx.fine.count({
              where: { isPaid: false, loan: { userId: activeLoan.userId } },
            }),
            tx.loan.count({
              where: { userId: activeLoan.userId, status: 'terlambat' },
            }),
          ]);

          if (otherUnpaid === 0 && otherOverdue === 0) {
            await tx.user.update({
              where: { id: activeLoan.userId },
              data: { isBlocked: false },
            });
          }

          await createNotification({
            userId: activeLoan.userId,
            type: 'fine',
            title: 'Pengembalian & Pelunasan Denda Berhasil',
            message: `Buku "${copy.book.title}" telah dikembalikan dan denda Rp${totalAmount.toLocaleString('id-ID')} telah lunas. Anda kini dapat menulis ulasan untuk buku ini!`,
            tx,
          });
        } else {
          // Akun tetap terblokir sampai denda dilunasi
          await tx.user.update({
            where: { id: activeLoan.userId },
            data: { isBlocked: true },
          });

          await createNotification({
            userId: activeLoan.userId,
            type: 'fine',
            title: 'Pengembalian Tercatat — Denda Belum Lunas',
            message: `Buku "${copy.book.title}" telah dikembalikan dengan denda Rp${totalAmount.toLocaleString('id-ID')} (${daysLate} hari terlambat). Akun Anda tetap terblokir hingga denda dilunasi di meja sirkulasi.`,
            tx,
          });
        }
      } else {
        // Tepat waktu & bagus: pastikan blokir dibuka bila tidak ada tanggungan lain
        const [otherUnpaid, otherOverdue] = await Promise.all([
          tx.fine.count({
            where: { isPaid: false, loan: { userId: activeLoan.userId } },
          }),
          tx.loan.count({
            where: { userId: activeLoan.userId, status: 'terlambat' },
          }),
        ]);

        if (otherUnpaid === 0 && otherOverdue === 0 && activeLoan.user.isBlocked) {
          await tx.user.update({
            where: { id: activeLoan.userId },
            data: { isBlocked: false },
          });
        }

        await createNotification({
          userId: activeLoan.userId,
          type: 'system',
          title: `Pengembalian Tepat Waktu: ${copy.book.title}`,
          message: `Terima kasih telah mengembalikan buku "${copy.book.title}" tepat waktu! Fitur Rating & Ulasan kini terbuka untuk buku ini.`,
          tx,
        });
      }

      // Update Waiting List karena status eksemplar kini 'tersedia'
      notifiedWaiters = await notifyWaitingListForBook(copy.bookId, tx);
    }

    return {
      loan: updatedLoan,
      fine: fineRecord,
      notifiedWaiters,
      bookCopyStatus: isSevereDamageOrLost ? 'rusak_hilang' : 'tersedia',
    };
  });
}
