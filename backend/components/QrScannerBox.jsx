'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Camera, CameraOff, Keyboard, ScanLine } from 'lucide-react';

/**
 * Komponen Scanner QR Berbasis Kamera (html5-qrcode) + Fallback Input Manual
 * REVISI WAJIB #11: Video stream dipastikan TIDAK mirrored (transform: scaleX(1))
 */
export default function QrScannerBox({
  onScan,
  placeholder = 'Ketik manual NIM atau Kode QR (misal: UTB-BK01-001)',
  label = 'Pemindai QR Code',
  activeHint = 'Arahkan QR Code ke kamera',
  disabled = false,
}) {
  const rawId = useId().replace(/:/g, '');
  const elementId = `utb-qr-reader-${rawId}`;
  const scannerRef = useRef(null);
  const lastScannedRef = useRef({ text: '', time: 0 });

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualValue, setManualValue] = useState('');

  const stopCamera = async () => {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState?.();
        if (state === 2) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {
      // ignore cleanup errors
    } finally {
      setCameraActive(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await stopCamera();

      const scanner = new Html5Qrcode(elementId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 220, height: 220 },
          disableFlip: true, // mencegah mirroring internal
        },
        async (decodedText) => {
          const now = Date.now();
          if (
            decodedText === lastScannedRef.current.text &&
            now - lastScannedRef.current.time < 3500
          ) {
            return;
          }
          // Jangan proses ulang ketika SweetAlert2 modal sedang tampil
          if (document.querySelector('.swal2-container')) {
            return;
          }
          lastScannedRef.current = { text: decodedText, time: now };
          await onScan?.(decodedText.trim());
        },
        () => {
          // frame scan miss diabaikan
        }
      );

      setCameraActive(true);
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        'Kamera tidak tersedia atau izin ditolak browser. Gunakan kolom input manual di bawah — alur sistem berjalan identik.'
      );
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const val = manualValue.trim();
    if (!val || disabled) return;
    onScan?.(val);
    setManualValue('');
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F2F0] text-[#14534B]">
            <ScanLine className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#1F2937]">{label}</p>
            <p className="text-xs text-stone-500">{activeHint}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            cameraActive
              ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
              : 'bg-[#14534B] text-white hover:bg-[#0F3F39]'
          }`}
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-3.5 w-3.5" /> Matikan Kamera
            </>
          ) : (
            <>
              <Camera className="h-3.5 w-3.5" /> Aktifkan Kamera
            </>
          )}
        </button>
      </div>

      {/* Container video dengan proteksi non-mirrored */}
      <div
        className={`qr-scanner-no-mirror overflow-hidden rounded-xl border border-dashed border-stone-300 bg-stone-50 ${
          cameraActive ? 'min-h-[250px]' : 'h-0 border-0'
        }`}
      >
        <div id={elementId} className="w-full" />
      </div>

      {cameraError && (
        <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {cameraError}
        </div>
      )}

      {/* Cadangan Input Manual */}
      <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2">
        <div className="relative flex-1">
          <Keyboard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={manualValue}
            onChange={(e) => setManualValue(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-2.5 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#14534B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14534B]/15"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !manualValue.trim()}
          className="rounded-xl bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-40 transition"
        >
          Proses
        </button>
      </form>
    </div>
  );
}
