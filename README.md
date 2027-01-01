# KasirKita — Aplikasi Kasir Offline (Konsep Griyo POS)

Aplikasi kasir (*Point of Sales* / POS) **100% offline** untuk UMKM (toko ritel, warung, kafe, laundry, percetakan, servis, kue pesanan, dan usaha jasa lainnya). Tidak memerlukan koneksi internet dan tanpa biaya berlangganan.

---

## ✨ Fitur Utama (Ala Griyo POS)

1. **Kasir & Transaksi Fleksibel (Ritel & Jasa)**
   - Keranjang belanja cepat, pencarian nama/SKU/barcode (tekan `Enter` untuk langsung masuk keranjang), filter kategori, catatan per item, diskon & pajak opsional.
   - **Metode Pembayaran:** Tunai (hitung kembalian otomatis + tombol uang pas), Non-Tunai (QRIS / Transfer / E-Wallet / Debit), serta **DP / Cicilan (Kasbon / Piutang)** dengan jatuh tempo.
   - **Status Progres Pesanan:** `Antri` → `Proses` → `Selesai` → `Diambil` (cocok untuk laundry, bengkel, penjahit, katering, dan pesanan).

2. **Struk Thermal 58mm / 80mm & WhatsApp**
   - Preview struk rapi ala printer thermal mini Bluetooth/USB.
   - **Cetak Struk** langsung (`window.print()` dengan layout khusus 58mm/80mm).
   - **Kirim WhatsApp** (otomatis membentuk pesan nota rapi ke nomor pelanggan) & **Salin Teks** saat sedang offline.

3. **Produk, Jasa, Bahan Baku & Stok Opname**
   - Mendukung item **Barang** (mengurangi stok otomatis saat terjual) dan **Jasa** (tanpa pengurangan stok).
   - Harga modal (HPP) & harga jual untuk perhitungan margin dan laba otomatis.
   - Manajemen **Bahan Baku** terpisah + peringatan stok menipis.
   - Fitur **Stok Opname / Penyesuaian** lengkap dengan riwayat mutasi stok.

4. **Keuangan, Arus Kas & Utang-Piutang**
   - **Arus Kas (Cash Flow)** otomatis dari seluruh pembayaran penjualan, cicilan piutang, pembelian stok, pelunasan utang, pengeluaran, dan tambah/tarik kas manual.
   - **Pembelian Stok dari Supplier** (bisa tunai, transfer, atau tempo/utang — plus opsi auto-tambah stok produk).
   - **Pengeluaran Operasional** (listrik, gaji, kemasan, sewa, dll).
   - **Utang Supplier & Piutang Pelanggan** lengkap dengan tombol *Terima Bayar / Cicilan* dan riwayat pembayaran.

5. **Pelanggan & Supplier**
   - Catatan lengkap nama, WhatsApp, alamat, total belanja/pembelian, dan sisa piutang/utang.

6. **Laporan & Statistik Bisnis (Offline SVG Charts)**
   - Filter periode: Hari Ini, 7 Hari, 30 Hari, Semua, atau rentang tanggal kustom.
   - Omzet, Laba Kotor, Laba Bersih, Nilai Aset Stok, Produk Terlaris, Pelanggan Teratas, dan grafik metode pembayaran.
   - **Export CSV** (siap dibuka di Microsoft Excel) & **Cetak Laporan**.

7. **Multi-User PIN & Backup Data**
   - Hak akses **Owner / Admin** (akses penuh) vs **Kasir** (transaksi, pesanan, kontak).
   - PIN default: Owner `1234` &bull; Kasir `0000` (bisa diaktifkan/nonaktifkan di Pengaturan).
   - **Backup & Restore JSON** untuk mencadangkan seluruh data ke flashdisk atau Google Drive.
   - Mendukung logo toko kustom & pengaturan footer struk.

---

## 🚀 Cara Menjalankan

### Cara 1: Mode Aplikasi Desktop (Tanpa Jendela CMD & Tanpa Address Bar)
1. Klik dua kali [`buat-shortcut-desktop.bat`](buat-shortcut-desktop.bat) sekali saja untuk membuat ikon **KasirKita POS** di Desktop.
2. Selanjutnya cukup klik dua kali ikon **KasirKita POS** di Desktop (atau file [`launch-app.vbs`](launch-app.vbs)). Aplikasi terbuka di jendela tersendiri tanpa address bar dan server lokal berjalan otomatis di latar belakang.
3. Jika suatu saat ingin menghentikan server latar belakang, klik dua kali [`stop-server.bat`](stop-server.bat).

### Cara 2: Menggunakan `run.bat` (Dengan Jendela Log Server)
Klik dua kali file:
```
kasir-offline\run.bat
```
- Jika **Node.js** terpasang, server lokal otomatis jalan di `http://127.0.0.1:3035` dan seluruh data tersimpan otomatis di `kasir-offline\data\database.json` **serta** di `localStorage` browser.
- Jika tidak ada Node.js, aplikasi tetap terbuka langsung di browser (`index.html`) dan menyimpan semua data secara lokal di browser.

### Cara 2: Buka Langsung Tanpa Server (Standalone)
Klik dua kali file `kasir-offline\index.html` di browser apa saja (Chrome/Edge/Firefox). Semua fitur berjalan **100% offline** tanpa internet.

### Cara 3: Menggunakan Terminal
```bash
cd kasir-offline
node server.js
```
Lalu buka `http://127.0.0.1:3035`.
