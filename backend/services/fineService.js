import prisma from '@/lib/prisma';
import { AppError } from '@/lib/apiResponse';
import { createNotification, notifyWaitingListForBook } from './notificationService';

/**
 * Konfirmasi pelunasan denda / verifikasi penggantian buku fisik oleh petugas
 */
export async function confirmFinePayment({
  fineId,
  petugasId,
  replacementNote = null,
  restoreCopyStatus = true,
}) {
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const fine = await tx.fine.findUnique({
      where: { id: fineId },
      include: {
        loan: {
          include: {
            user: true,
            bookCopy: { include: { book: true } },
          },
        },
      },
    });

    if (!fine) throw new AppError('Data denda tidak ditemukan.', 404);
    if (fine.isPaid) throw new AppError('Denda ini sudah berstatus lunas.', 400);

    const updatedFine = await tx.fine.update({
      where: { id: fineId },
      data: {
        isPaid: true,
        paidAt: now,
        confirmedByPetugasId: petugasId,
        replacementNote: replacementNote || fine.replacementNote,
      },
      include: {
        loan: {
          include: {
            user: { select: { id: true, nim: true, name: true } },
            bookCopy: { include: { book: true } },
          },
        },
        confirmedByPetugas: { select: { id: true, nim: true, name: true } },
      },
    });

    // Jika ini adalah denda buku rusak berat / hilang dan mahasiswa sudah mengganti buku fisik,
    // pulihkan status eksemplar ke 'tersedia' dan kabari waiting list
    let notifiedWaiters = 0;
    if (
      restoreCopyStatus &&
      (fine.fineType === 'rusak_berat' || fine.fineType === 'hilang') &&
      fine.loan.bookCopy.status === 'rusak_hilang'
    ) {
      await tx.bookCopy.update({
        where: { id: fine.loan.bookCopyId },
        data: {
          status: 'tersedia',
          notes: `Buku pengganti diverifikasi petugas pada ${now.toISOString().slice(0, 10)}`,
        },
      });
      notifiedWaiters = await notifyWaitingListForBook(fine.loan.bookCopy.bookId, tx);
    }

    // Cek apakah mahasiswa masih punya denda belum lunas atau pinjaman terlambat lain
    const [remainingUnpaid, remainingOverdue] = await Promise.all([
      tx.fine.count({
        where: {
          isPaid: false,
          loan: { userId: fine.loan.userId },
        },
      }),
      tx.loan.count({
        where: {
          userId: fine.loan.userId,
          status: 'terlambat',
        },
      }),
    ]);

    let accountUnblocked = false;
    if (remainingUnpaid === 0 && remainingOverdue === 0) {
      await tx.user.update({
        where: { id: fine.loan.userId },
        data: { isBlocked: false },
      });
      accountUnblocked = true;
    }

    await createNotification({
      userId: fine.loan.userId,
      type: 'fine',
      title: 'Pelunasan Denda / Penggantian Dikonfirmasi',
      message: `Administrasi untuk buku "${fine.loan.bookCopy.book.title}" telah dikonfirmasi lunas oleh petugas.${accountUnblocked ? ' Akun UTB-Book Anda kini aktif kembali dan fitur ulasan telah terbuka!' : ''}`,
      tx,
    });

    return {
      fine: updatedFine,
      accountUnblocked,
      notifiedWaiters,
    };
  });
}
