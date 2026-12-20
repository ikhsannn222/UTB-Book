import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { AppError } from './apiResponse';

const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export async function saveCoverUpload(file) {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new AppError('File gambar tidak ditemukan.', 400);
  }

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    throw new AppError(
      'Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.',
      400
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new AppError('Ukuran gambar maksimal 2 MB.', 400);
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(uploadDir, { recursive: true });

  const fileName = `cover-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(uploadDir, fileName);

  await fs.writeFile(fullPath, buffer);

  return `/uploads/${fileName}`;
}
