/**
 * Local & Production Background Scheduler untuk UTB-Book
 * - Jalankan satu kali: node scripts/scheduler.js --once
 * - Jalankan sebagai daemon cron: node scripts/scheduler.js
 *
 * Jadwal:
 * - Tiap 15 menit: memeriksa booking melewati 24 jam
 * - Tiap hari pukul 00:01 WIB: memeriksa pengingat H-2/H-1 jatuh tempo & denda keterlambatan Rp1.000/hari
 */

const cron = require('node-cron');
const path = require('path');
const fs = require('fs');

// Load .env sederhana tanpa dependensi ekstra
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const BACKEND_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const CRON_SECRET = process.env.CRON_SECRET || 'utb-book-cron-secret-2026';

async function triggerCron(label) {
  const startedAt = new Date().toISOString();
  console.log(`[UTB-Book Scheduler][${startedAt}] Menjalankan: ${label}...`);
  try {
    const res = await fetch(`${BACKEND_URL}/api/cron/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-cron-secret': CRON_SECRET,
      },
    });
    const json = await res.json();
    if (!res.ok) {
      console.error(`[UTB-Book Scheduler] Gagal (${res.status}):`, json);
      return;
    }
    console.log(`[UTB-Book Scheduler] Sukses:`, json.data);
  } catch (err) {
    console.error(`[UTB-Book Scheduler] Error koneksi ke ${BACKEND_URL}:`, err.message);
  }
}

const runOnce = process.argv.includes('--once');

if (runOnce) {
  triggerCron('Eksekusi Sekali Jalan (--once)').then(() => process.exit(0));
} else {
  console.log('UTB-Book Background Scheduler aktif.');
  console.log(`Target API: ${BACKEND_URL}/api/cron/run`);
  console.log('Jadwal: Cek booking tiap 15 menit & cek jatuh tempo/denda harian pukul 00:01 WIB.');

  // Jalankan sekali saat startup
  triggerCron('Startup Check');

  // Tiap 15 menit (cek booking 24 jam)
  cron.schedule('*/15 * * * *', () => triggerCron('Pengecekan Berkala 15 Menit'));

  // Tiap hari pukul 00:01 WIB
  cron.schedule('1 0 * * *', () => triggerCron('Scheduler Harian 00:01 WIB'), {
    timezone: 'Asia/Jakarta',
  });
}
