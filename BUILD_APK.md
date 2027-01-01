# Panduan Build APK Android — KasirKita POS (Capacitor + GitHub Actions)

Dengan **GitHub Actions**, Anda **tidak perlu install Android Studio** di PC. Server GitHub akan otomatis membuat file **`KasirKita-POS-v1.2.apk`** secara gratis di cloud.

---

## Langkah 1 — Buat Repository Baru di GitHub
1. Buka https://github.com/new (login dulu jika belum).
2. Isi **Repository name**, misalnya: `kasirkita-pos`.
3. Pilih **Private** (disarankan, agar kode aplikasi hanya milik Anda — tetap gratis untuk GitHub Actions!).
4. Jangan centang *Add a README / .gitignore*. Klik **Create repository**.
5. Salin URL repository yang muncul, contoh:
   `https://github.com/username-anda/kasirkita-pos.git`

---

## Langkah 2 — Push Folder `kasir-offline` ke GitHub
Buka **PowerShell** atau **Command Prompt** di folder `kasir-offline`:

```powershell
cd C:\Users\Acer\Documents\App\kasir-offline
git init
git add .
git commit -m "KasirKita POS siap build APK"
git branch -M main
git remote add origin https://github.com/username-anda/kasirkita-pos.git
git push -u origin main
```

> **Aman!** File `data/database.json` (data transaksi & PIN Anda di PC) sudah otomatis diabaikan oleh `.gitignore`, jadi **tidak ikut ter-upload** ke GitHub.

---

## Langkah 3 — Download File `.apk`
1. Buka repository GitHub Anda → klik tab **Actions**.
2. Anda akan melihat proses **`Build KasirKita APK`** sedang berjalan (tunggu sekitar **2–4 menit** sampai centang hijau ✅).
3. Klik nama run tersebut → gulir ke bawah ke bagian **Artifacts**.
4. Klik **`KasirKita-POS-APK`** untuk mengunduh file `.zip`.
5. Ekstrak `.zip` tersebut → di dalamnya ada file **`KasirKita-POS-v1.2.apk`**!

---

## Langkah 4 — Install di HP Android
1. Kirim file `KasirKita-POS-v1.2.apk` ke HP Android (via kabel USB / Google Drive / WhatsApp).
2. Buka file APK tersebut → jika diminta izin, aktifkan **Izinkan dari sumber ini**.
3. Klik **Install** → selesai! Aplikasi **KasirKita POS** berjalan **100% offline** di HP Anda.

---

## Cara Update APK di Kemudian Hari
Setiap kali Anda mengubah file di `kasir-offline/`, cukup jalankan:
```powershell
git add .
git commit -m "Update fitur"
git push
```
GitHub Actions otomatis membangun ulang APK terbaru.
Anda juga bisa menekan tombol **Run workflow** manual di tab **Actions**.

---

## Catatan Penting
- Di dalam APK Android, semua data disimpan secara lokal di perangkat HP (`localStorage`) dan **tidak** terhubung ke `database.json` di PC.
- Lakukan **Backup JSON** berkala dari menu **Pengaturan** di HP.
- Jika ingin cetak langsung ke **printer thermal Bluetooth 58mm** dari HP (tanpa dialog PDF Android), fitur tombol **RawBT** bisa ditambahkan kapan saja.
