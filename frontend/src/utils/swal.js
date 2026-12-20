import Swal from 'sweetalert2';

const theme = {
  confirmButtonColor: '#14534B',
  cancelButtonColor: '#6B7280',
  background: '#FFFFFF',
  color: '#1F2937',
  customClass: {
    popup: 'rounded-3xl font-sans shadow-2xl',
    confirmButton: 'rounded-full px-6 py-2.5 text-sm font-semibold',
    cancelButton: 'rounded-full px-6 py-2.5 text-sm font-semibold',
  },
};

export const swalSuccess = (title, text = '') =>
  Swal.fire({ ...theme, icon: 'success', title, text, timer: 2800, timerProgressBar: true });

export const swalError = (title, text = '') =>
  Swal.fire({ ...theme, icon: 'error', title, text });

export const swalWarning = (title, text = '') =>
  Swal.fire({ ...theme, icon: 'warning', title, text });

export const swalInfo = (title, text = '') =>
  Swal.fire({ ...theme, icon: 'info', title, text });

export async function swalConfirm({
  title = 'Konfirmasi',
  text = 'Apakah Anda yakin ingin melanjutkan?',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  danger = false,
}) {
  const res = await Swal.fire({
    ...theme,
    icon: danger ? 'warning' : 'question',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    confirmButtonColor: danger ? '#D94E28' : '#14534B',
  });
  return res.isConfirmed;
}
