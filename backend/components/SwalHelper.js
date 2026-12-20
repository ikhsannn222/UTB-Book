'use client';

import Swal from 'sweetalert2';

const baseConfig = {
  confirmButtonColor: '#14534B',
  cancelButtonColor: '#6B7280',
  customClass: {
    popup: 'rounded-2xl font-sans',
    confirmButton: 'rounded-xl px-5 py-2.5 font-semibold',
    cancelButton: 'rounded-xl px-5 py-2.5 font-semibold',
  },
};

export function showSuccess(title, text = '') {
  return Swal.fire({
    ...baseConfig,
    icon: 'success',
    title,
    text,
    timer: 2600,
    timerProgressBar: true,
  });
}

export function showError(title, text = '') {
  return Swal.fire({
    ...baseConfig,
    icon: 'error',
    title,
    text,
  });
}

export function showWarning(title, text = '') {
  return Swal.fire({
    ...baseConfig,
    icon: 'warning',
    title,
    text,
  });
}

export function showInfo(title, text = '') {
  return Swal.fire({
    ...baseConfig,
    icon: 'info',
    title,
    text,
  });
}

export async function confirmAction({
  title = 'Konfirmasi Tindakan',
  text = 'Apakah Anda yakin ingin melanjutkan?',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  danger = false,
}) {
  const result = await Swal.fire({
    ...baseConfig,
    icon: danger ? 'warning' : 'question',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: danger ? '#D94E28' : '#14534B',
  });
  return result.isConfirmed;
}
