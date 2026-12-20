import prisma from '@/lib/prisma';
import { getBusinessRules } from './settingsService';
import { expireOverdueBookings } from './bookingService';
import { calculateDaysLate } from './returnService';
import { createNotification, NotificationTemplates } from './notificationService';

/**
 * Menjalankan seluruh proses otomatis latar belakang:
 * 1. Cek booking lewat 24 jam -> hangus, +1 batal harian, stok tersedia, notif waiting list
 * 2. Pengingat jatuh tempo H-2 dan H-1 (Flowchart 3B - 00.01 WIB)
 * 3. Cek peminjaman melewati jatuh tempo -> ubah ke 'terlambat', hitung denda harian Rp1.000/buku, blokir akun, kirim notifikasi
 */
export async function runAllScheduledJobs() {
  const now = new Date();
  const rules = await getBusinessRules();

  // 1. Booking 24 jam expiry (paksa tanpa throttle)
  const bookingResult = await expireOverdueBookings({ force: true });

  // 2. Ambil semua pinjaman aktif & terlambat
  const openLoans = await prisma.loan.findMany({
    where: {
      status: { in: ['aktif', 'terlambat'] },
    },
    include: {
      user: true,
      bookCopy: { include: { book: true } },
      fine: true,
    },
  });

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let remindersSent = 0;
  let overdueProcessed = 0;

  for (const loan of openLoans) {
    const due = new Date(loan.dueDate);
    const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.round((dueStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));

    // A. Pengingat H-2 atau H-1 jatuh tempo
    if (diffDays === 2 || diffDays === 1) {
      const notifType = diffDays === 2 ? 'due_h2' : 'due_h1';
      // Hindari duplikasi pengingat pada hari yang sama
      const alreadySent = await prisma.notification.findFirst({
        where: {
          userId: loan.userId,
          type: notifType,
          createdAt: { gte: todayStart },
          message: { contains: loan.bookCopy.inventoryCode },
        },
      });

      if (!alreadySent) {
        const templateFn = diffDays === 2 ? NotificationTemplates.dueH2 : NotificationTemplates.dueH1;
        const msg = templateFn({
          name: loan.user.name,
          title: loan.bookCopy.book.title,
          code: loan.bookCopy.inventoryCode,
          dueDate: loan.dueDate,
        });

        await createNotification({
          userId: loan.userId,
          type: notifType,
          title:
            diffDays === 2
              ? `Pengingat H-2 Jatuh Tempo: ${loan.bookCopy.book.title}`
              : `Pengingat H-1 Jatuh Tempo: ${loan.bookCopy.book.title}`,
          message: msg,
          channel: 'in_app',
        });
        remindersSent += 1;
      }
    }

    // B. Melewati jatuh tempo (diffDays < 0)
    if (diffDays < 0) {
      const daysLate = calculateDaysLate(loan.dueDate, now);
      const totalAmount = daysLate * rules.fine_per_day;

      await prisma.$transaction(async (tx) => {
        if (loan.status !== 'terlambat') {
          await tx.loan.update({
            where: { id: loan.id },
            data: { status: 'terlambat' },
          });
        }

        await tx.fine.upsert({
          where: { loanId: loan.id },
          update: {
            daysLate,
            totalAmount,
          },
          create: {
            loanId: loan.id,
            fineType: 'keterlambatan',
            daysLate,
            totalAmount,
            isPaid: false,
          },
        });

        if (!loan.user.isBlocked) {
          await tx.user.update({
            where: { id: loan.userId },
            data: { isBlocked: true },
          });
        }

        const alreadyNotifiedToday = await tx.notification.findFirst({
          where: {
            userId: loan.userId,
            type: 'overdue',
            createdAt: { gte: todayStart },
            title: { contains: loan.bookCopy.book.title },
          },
        });

        if (!alreadyNotifiedToday) {
          const msg = NotificationTemplates.overdue({
            name: loan.user.name,
            title: loan.bookCopy.book.title,
            dueDate: loan.dueDate,
            daysLate,
            totalFine: totalAmount,
          });

          await createNotification({
            userId: loan.userId,
            type: 'overdue',
            title: `Keterlambatan & Denda: ${loan.bookCopy.book.title}`,
            message: msg,
            channel: 'in_app',
            tx,
          });
        }
      });

      overdueProcessed += 1;
    }
  }

  return {
    executedAt: now.toISOString(),
    expiredBookings: bookingResult.expiredCount,
    remindersSent,
    overdueProcessed,
  };
}
