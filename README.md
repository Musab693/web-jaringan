# NirKabel Quest

Website media pembelajaran interaktif jaringan nirkabel untuk siswa SMK jurusan TKJ. Siswa belajar secara bertahap lewat 8 level berisi materi singkat, video, simulasi interaktif, dan kuis bergaya game retro.

## Cara Menjalankan

1. Pasang **Node.js** di komputer Anda (unduh dari situs resmi nodejs.org jika belum ada).
2. Buka folder proyek ini lewat terminal / Command Prompt / PowerShell.
3. Pasang paket server dengan perintah:
   ```
   npm install
   ```
4. Jalankan website dengan perintah:
   ```
   npm start
   ```
5. Buka browser lalu kunjungi alamat: **http://localhost:3000**

## Penjelasan Folder

- `public/` — Berisi seluruh halaman dan aset yang dilihat siswa di browser.
- `public/css/` — Berisi file gaya tampilan dan warna website (`style.css`).
- `public/js/` — Berisi kode logika peta level, halaman belajar, dan simulasi interaktif.
- `public/data/` — Berisi file `levels.json` tempat menyimpan semua materi, video, dan soal kuis.
- `public/img/` — Berisi ikon dan gambar pixel berformat SVG.

## Cara Mengganti Video YouTube

Semua level 1–8 sudah dipasangi ID video YouTube di `public/data/levels.json`. Jika guru ingin mengganti video dengan video lain:

1. Buka YouTube dan cari video materi jaringan nirkabel (disarankan video **berbahasa Indonesia** berdurasi singkat **5–10 menit** agar siswa tidak bosan).
2. Salin **ID video** dari alamat browser, yaitu kode di belakang `v=` (atau bagian setelah `youtu.be/` tanpa parameter `?si=...`). Contoh: pada link `https://www.youtube.com/watch?v=AbCdEf12345`, ID videonya adalah `AbCdEf12345`.
3. Buka file `public/data/levels.json` menggunakan editor teks (misalnya Notepad atau VS Code).
4. Cari bagian `"video"` pada level yang diinginkan, lalu ganti nilai `"id"` dengan ID video tersebut dan sesuaikan `"judul"`.
5. Simpan file lalu muat ulang halaman di browser.

## Catatan Simulasi

Setiap simulasi pada level 1–8 dilengkapi tombol **Putar / Jeda** untuk menghentikan atau melanjutkan animasi kapan saja, serta tombol **Ulangi Simulasi** untuk mengembalikan simulasi ke kondisi awal.

## Cara Mengubah Materi dan Soal Kuis

Guru dapat mengubah materi, daftar istilah, atau soal kuis langsung di file `public/data/levels.json` tanpa menyentuh kode program:

- Ubah teks di bagian `"materi"` dan `"istilah"` untuk memperbarui bahan bacaan.
- Ubah pertanyaan, pilihan jawaban, indeks `"benar"` (dihitung mulai dari `0` untuk pilihan pertama), dan `"bahas"` di bagian `"kuis"`.
- Pastikan format tanda kutip dan koma JSON tetap rapi agar website dapat membacanya.

## Catatan Penyimpanan Progres

Progres belajar, bintang, dan XP disimpan langsung di `localStorage` pada browser masing-masing siswa tanpa database. Jika siswa menghapus data/cache browser atau berganti perangkat, progres akan kembali ke awal.
