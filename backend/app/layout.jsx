import './globals.css';

export const metadata = {
  title: 'UTB-Book Admin — Sistem Informasi Perpustakaan UTB',
  description: 'Dashboard Administrasi dan Meja Sirkulasi Perpustakaan Digital Universitas Teknologi Bandung',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
