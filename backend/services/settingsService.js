import prisma from '@/lib/prisma';

const DEFAULTS = {
  fine_per_day: 1000,
  max_active_books: 2,
  loan_duration_days: 7,
  extension_duration_days: 7,
  max_extensions: 1,
  booking_expiry_hours: 24,
  max_daily_cancellations: 3,
  library_name: 'Perpustakaan Universitas Teknologi Bandung',
  library_hours: 'Senin - Jumat, 08:00 - 16:30 WIB',
  extra_blacklist_words: '',
};

export async function getBusinessRules() {
  const rows = await prisma.systemSetting.findMany();
  const map = { ...DEFAULTS };
  for (const r of rows) {
    if (
      [
        'fine_per_day',
        'max_active_books',
        'loan_duration_days',
        'extension_duration_days',
        'max_extensions',
        'booking_expiry_hours',
        'max_daily_cancellations',
      ].includes(r.key)
    ) {
      const parsed = Number(r.value);
      if (!Number.isNaN(parsed) && parsed > 0) {
        map[r.key] = parsed;
      }
    } else {
      map[r.key] = r.value;
    }
  }
  return map;
}

export async function getAllSettings() {
  const rows = await prisma.systemSetting.findMany({
    orderBy: { key: 'asc' },
  });
  return rows;
}

export async function upsertSettings(updates = {}) {
  const entries = Object.entries(updates);
  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.systemSetting.upsert({
        where: { key },
        update: { value: String(value ?? '') },
        create: { key, value: String(value ?? '') },
      })
    )
  );
  return getAllSettings();
}
