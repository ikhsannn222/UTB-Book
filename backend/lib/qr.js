import crypto from 'crypto';
import QRCode from 'qrcode';

export function generateQrHash(inventoryCode) {
  return crypto
    .createHash('sha256')
    .update(`UTB-BOOK:${inventoryCode}:${Date.now()}`)
    .digest('hex')
    .slice(0, 24)
    .toUpperCase();
}

export function buildInventoryCode(bookId, sequenceNumber) {
  const bk = String(bookId).padStart(2, '0');
  const seq = String(sequenceNumber).padStart(3, '0');
  return `UTB-BK${bk}-${seq}`;
}

export function generateBookingCode() {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BKG-${stamp}-${rand}`;
}

export async function generateQrDataUrl(text) {
  return QRCode.toDataURL(String(text), {
    width: 280,
    margin: 2,
    color: {
      dark: '#14534B',
      light: '#FFFFFF',
    },
  });
}
