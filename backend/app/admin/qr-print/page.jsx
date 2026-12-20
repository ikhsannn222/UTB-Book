'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  CheckSquare,
  Square,
  Printer,
  PlusCircle,
  Library,
  Eye,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import Modal from '@/components/Modal';
import { showError, showSuccess } from '@/components/SwalHelper';

/**
 * Halaman Cetak Label QR Buku
 * Memenuhi seluruh Revisi Wajib:
 * - Logo UTB-Book + Gambar QR + Kode Inventaris
 * - Fitur Pilih Semua & Batalkan Semua (Revisi #4)
 * - Tombol Kembali (Revisi #5)
 * - Modal Input QR Manual (Revisi #3)
 * - Preview sebelum cetak + cetak rapi
 */
export default function AdminQrPrintPage() {
  const router = useRouter();
  const [copies, setCopies] = useState([]);
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [manualItems, setManualItems] = useState([]);
  const [qrImages, setQrImages] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  // Modal Input QR Manual (Revisi Wajib #3)
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualCodeInput, setManualCodeInput] = useState('');
  const [manualTitleInput, setManualTitleInput] = useState('');
  const [manualRackInput, setManualRackInput] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiFetch('/api/book-copies');
        const list = res.data || [];
        setCopies(list);
        // Generate QR data URLs secara paralel agar halaman terbuka instan
        const entries = await Promise.all(
          list.map(async (cp) => [
            cp.inventoryCode,
            await QRCode.toDataURL(cp.inventoryCode, {
              width: 180,
              margin: 1,
              color: { dark: '#14534B', light: '#FFFFFF' },
            }),
          ])
        );
        setQrImages(Object.fromEntries(entries));
      } catch (err) {
        showError('Gagal Memuat Eksemplar', err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const allItems = [
    ...manualItems,
    ...copies.map((cp) => ({
      code: cp.inventoryCode,
      title: cp.book.title,
      rack: cp.rackLocation || cp.book.rackLocation,
      isManual: false,
    })),
  ];

  const filteredItems = allItems.filter(
    (item) =>
      item.code.toLowerCase().includes(search.toLowerCase()) ||
      item.title.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelect = (code) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  // Revisi Wajib #4: Pilih Semua & Batalkan Semua
  const selectAll = () => {
    setSelectedCodes(filteredItems.map((i) => i.code));
  };

  const deselectAll = () => {
    setSelectedCodes([]);
  };

  // Revisi Wajib #3: Tambah QR Manual lewat Modal
  const handleAddManualQr = async (e) => {
    e.preventDefault();
    const lines = manualCodeInput
      .split(/[\n,]/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    if (lines.length === 0) {
      return showError('Kode QR Kosong', 'Masukkan minimal satu kode QR (contoh: UTB-BK01-001).');
    }

    const newManuals = [];
    const newQrMap = { ...qrImages };
    const newSelected = new Set(selectedCodes);

    for (const code of lines) {
      // Jika kode sudah ada di inventaris database, cukup pilih otomatis
      const existsInDb = copies.some((c) => c.inventoryCode.toUpperCase() === code);
      const existsInManual = manualItems.some((m) => m.code === code);

      if (!existsInDb && !existsInManual) {
        newManuals.push({
          code,
          title: manualTitleInput.trim() || 'Label QR Manual UTB-Book',
          rack: manualRackInput.trim() || 'Rak Umum',
          isManual: true,
        });
      }

      if (!newQrMap[code]) {
        newQrMap[code] = await QRCode.toDataURL(code, {
          width: 180,
          margin: 1,
          color: { dark: '#14534B', light: '#FFFFFF' },
        });
      }
      newSelected.add(code);
    }

    if (newManuals.length > 0) {
      setManualItems((prev) => [...newManuals, ...prev]);
    }
    setQrImages(newQrMap);
    setSelectedCodes([...newSelected]);
    setManualCodeInput('');
    setManualTitleInput('');
    setManualRackInput('');
    setManualModalOpen(false);
    showSuccess(
      'QR Manual Ditambahkan',
      `${lines.length} kode QR siap ditampilkan di preview cetak.`
    );
  };

  const removeManualItem = (code) => {
    setManualItems((prev) => prev.filter((m) => m.code !== code));
    setSelectedCodes((prev) => prev.filter((c) => c !== code));
  };

  const itemsToPrint = allItems.filter((item) => selectedCodes.includes(item.code));

  const handlePrint = () => {
    if (itemsToPrint.length === 0) {
      return showError('Belum Ada Label Dipilih', 'Pilih minimal satu label QR untuk dicetak.');
    }
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Control Toolbar (hidden saat print) */}
      <div className="no-print rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* REVISI WAJIB #5: Tombol Kembali */}
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FBF9F5] px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 transition"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali
            </button>
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">Cetak Stiker Label QR Buku</h2>
              <p className="text-xs text-stone-500">
                Terpilih: <strong className="text-[#14534B]">{itemsToPrint.length}</strong> label siap cetak
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* REVISI WAJIB #3: Modal Input QR Manual */}
            <button
              type="button"
              onClick={() => setManualModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#14534B] bg-[#E6F2F0] px-3.5 py-2 text-xs font-bold text-[#14534B] hover:bg-[#14534B] hover:text-white transition"
            >
              <PlusCircle className="h-4 w-4" /> Input QR Manual
            </button>

            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
            >
              <Eye className="h-4 w-4" /> {previewMode ? 'Mode Pilih' : 'Preview Cetak'}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={itemsToPrint.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:opacity-40 shadow-sm"
            >
              <Printer className="h-4 w-4" /> Cetak ({itemsToPrint.length})
            </button>
          </div>
        </div>

        {/* REVISI WAJIB #4: Pilih Semua & Batalkan Semua */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter kode inventaris atau judul buku..."
            className="w-full sm:w-72 rounded-xl border border-stone-200 bg-[#FBF9F5] px-3.5 py-2 text-xs"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14534B] hover:bg-[#E6F2F0]"
            >
              <CheckSquare className="h-3.5 w-3.5" /> Pilih Semua
            </button>
            <button
              type="button"
              onClick={deselectAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100"
            >
              <Square className="h-3.5 w-3.5" /> Batalkan Semua
            </button>
          </div>
        </div>
      </div>

      {/* Mode Pilihan Eksemplar */}
      {!previewMode && (
        <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {loading ? (
            <p className="text-sm text-stone-400">Membuat QR Code eksemplar...</p>
          ) : (
            filteredItems.map((item) => {
              const checked = selectedCodes.includes(item.code);
              return (
                <div
                  key={item.code}
                  onClick={() => toggleSelect(item.code)}
                  className={`cursor-pointer rounded-2xl border p-4 transition flex items-center gap-3 ${
                    checked
                      ? 'border-[#14534B] bg-[#E6F2F0]/45 ring-2 ring-[#14534B]/15'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className="h-16 w-16 shrink-0 rounded-xl border border-stone-200 bg-white p-1">
                    {qrImages[item.code] && (
                      <img src={qrImages[item.code]} alt={item.code} className="h-full w-full object-contain" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-extrabold text-[#14534B]">{item.code}</span>
                      {item.isManual && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeManualItem(item.code);
                          }}
                          className="text-red-500 hover:text-red-700"
                          title="Hapus label manual"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#1F2937] line-clamp-1">{item.title}</p>
                    <p className="text-[11px] text-stone-500">{item.rack}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Printable Preview Sheet */}
      <div className={previewMode ? 'block' : 'hidden print-only'}>
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs print:border-0 print:p-0 print:shadow-none">
          <div className="no-print mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
            <p className="text-sm font-bold text-[#1F2937]">
              Preview Halaman Cetak ({itemsToPrint.length} Stiker Label QR)
            </p>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14534B] px-4 py-2 text-xs font-bold text-white"
            >
              <Printer className="h-4 w-4" /> Cetak Sekarang
            </button>
          </div>

          {itemsToPrint.length === 0 ? (
            <p className="py-12 text-center text-sm text-stone-500">
              Belum ada label QR yang dipilih. Kembali ke mode pilih atau gunakan Input QR Manual.
            </p>
          ) : (
            <div className="qr-label-grid grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {itemsToPrint.map((item) => (
                <div
                  key={item.code}
                  className="qr-label-card flex flex-col items-center rounded-xl border-2 border-[#14534B] bg-white p-4 text-center"
                >
                  {/* Logo UTB-Book */}
                  <div className="mb-2 flex items-center gap-1.5 border-b border-stone-200 pb-1.5 w-full justify-center">
                    <div className="flex h-5 w-5 items-center justify-center rounded bg-[#14534B] text-amber-300">
                      <Library className="h-3 w-3" />
                    </div>
                    <span className="font-serif text-xs font-bold text-[#14534B]">
                      UTB-Book Perpustakaan
                    </span>
                  </div>

                  {/* Gambar QR */}
                  <div className="my-1 h-32 w-32">
                    {qrImages[item.code] && (
                      <img src={qrImages[item.code]} alt={item.code} className="h-full w-full object-contain" />
                    )}
                  </div>

                  {/* Kode Inventaris & Info */}
                  <p className="mt-1 rounded-md bg-[#14534B] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {item.code}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-[#1F2937] line-clamp-1">
                    {item.title}
                  </p>
                  <p className="text-[10px] text-stone-500">{item.rack}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Input QR Manual (Revisi Wajib #3) */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Input Kode QR Manual"
        subtitle="Masukkan satu atau beberapa kode eksemplar (pisahkan dengan baris baru atau koma) untuk langsung masuk daftar cetak."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddManualQr} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              Kode Eksemplar / QR *
            </label>
            <textarea
              rows={3}
              required
              value={manualCodeInput}
              onChange={(e) => setManualCodeInput(e.target.value)}
              placeholder={'UTB-BK01-001\nUTB-BK05-002'}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 font-mono text-sm focus:border-[#14534B] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Label Judul (Opsional)
              </label>
              <input
                value={manualTitleInput}
                onChange={(e) => setManualTitleInput(e.target.value)}
                placeholder="Clean Code"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Lokasi Rak (Opsional)
              </label>
              <input
                value={manualRackInput}
                onChange={(e) => setManualRackInput(e.target.value)}
                placeholder="Rak C-01"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setManualModalOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-semibold text-stone-600"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#14534B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F3F39]"
            >
              Tambahkan ke Daftar Cetak
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
