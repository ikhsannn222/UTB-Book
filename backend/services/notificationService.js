import prisma from '@/lib/prisma';

function formatDateId(date) {
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatRupiah(amount) {
  return Number(amount || 0).toLocaleString('id-ID');
}

export const NotificationTemplates = {
  dueH2: ({ name, title, code, dueDate }) =>
    `Halo Kak ${name}! Sekadar mengingatkan dengan ramah, masa peminjaman buku "${title}" (${code}) di Perpustakaan UTB tinggal 2 hari lagi (Jatuh Tempo: ${formatDateId(dueDate)}). Jika masih perlu waktu membacanya, kamu bisa melakukan perpanjangan mandiri (+7 hari) lewat aplikasi UTB-Book selama tidak ada antrean peminat lain.`,

  dueH1: ({ name, title, code, dueDate }) =>
    `Halo Kak ${name}! Mengingatkan kembali, besok adalah batas akhir pengembalian buku "${title}" (${code}) di Perpustakaan UTB (Jatuh Tempo: Besok, ${formatDateId(dueDate)}). Yuk kembalikan tepat waktu di meja sirkulasi atau ajukan perpanjangan di web agar terhindar dari denda keterlambatan Rp1.000/hari.`,

  overdue: ({ name, title, dueDate, daysLate, totalFine }) =>
    `Halo Kak ${name}, masa peminjaman buku "${title}" telah melewati batas jatuh tempo (${formatDateId(dueDate)}). Keterlambatan: ${daysLate} hari, Total Denda Berjalan: Rp${formatRupiah(totalFine)} (Rp1.000/hari). Untuk sementara hak peminjaman dan booking ditangguhkan otomatis. Silakan segera mengembalikan buku dan menyelesaikan administrasi di meja sirkulasi perpustakaan.`,

  waitlistAvailable: ({ name, title, rackLocation }) =>
    `Kabar gembira, Kak ${name}! Buku yang kamu tunggu di daftar Waiting List UTB-Book kini sudah tersedia kembali di rak perpustakaan. Judul: "${title}" | Lokasi Rak: ${rackLocation} | Status: Tersedia di Rak. Yuk segera buka aplikasi UTB-Book untuk melakukan booking (tahan 24 jam) sebelum dipinjam mahasiswa lain!`,
};

export async function createNotification({
  userId,
  type = 'system',
  title,
  message,
  channel = 'in_app',
  tx = null,
}) {
  const client = tx || prisma;
  return client.notification.create({
    data: {
      userId,
      type,
      title,
      message,
      channel,
    },
  });
}

export async function notifyWaitingListForBook(bookId, tx = null) {
  const client = tx || prisma;
  const book = await client.book.findUnique({ where: { id: bookId } });
  if (!book) return 0;

  const waiters = await client.waitingList.findMany({
    where: {
      bookId,
      status: 'waiting',
    },
    include: {
      user: { select: { id: true, name: true, whatsappNumber: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  if (waiters.length === 0) return 0;

  const now = new Date();
  for (const w of waiters) {
    const msg = NotificationTemplates.waitlistAvailable({
      name: w.user.name,
      title: book.title,
      rackLocation: book.rackLocation,
    });

    await client.waitingList.update({
      where: { id: w.id },
      data: {
        status: 'notified',
        isNotified: true,
        notifiedAt: now,
      },
    });

    await createNotification({
      userId: w.user.id,
      type: 'waitlist',
      title: `Buku Tersedia: ${book.title}`,
      message: msg,
      channel: 'in_app',
      tx: client,
    });
  }

  return waiters.length;
}
