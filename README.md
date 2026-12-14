# Demo Enkripsi dan Dekripsi Pesan - JavaScript (Node.js) + Web Localhost

Final Project KSI - CPMK 9, Topik 2.
**DEMO INI HANYA UNTUK BELAJAR, BUKAN UNTUK MENGAMANKAN DATA PENTING.** Gunakan pesan dan kata sandi contoh.

## Persiapan
Pasang **Node.js 18 atau lebih baru** dari https://nodejs.org (pilih versi LTS), lalu cek:
```
node --version
```
Tidak ada dependensi tambahan (tidak perlu `npm install`): hanya modul bawaan Node.js.

## Menjalankan
```
node server.js
```
Buka **http://localhost:3000** di browser. Hentikan dengan `Ctrl+C`.
(Port lain: PowerShell `$env:PORT=4000; node server.js`.)

## Pengujian otomatis (tanpa browser)
```
npm test
```
Hasil juga disimpan ke `hasil_pengujian.txt`. Pengujian juga bisa dijalankan dari tab "Pengujian" di web.

## Struktur
| Berkas | Fungsi |
|---|---|
| `server.js` | Server HTTP lokal + API (hanya 127.0.0.1) |
| `public/index.html` | Tampilan web (3 tab: Caesar, AES-256-GCM, Pengujian) |
| `src/caesar.js` | Sandi Caesar + brute force (kondisi bermasalah) |
| `src/aes.js` | AES-256-GCM + SHA-256 (kontrol, format hex `iv:ciphertext:tag`) |
| `src/tests.js` | 12 pengujian: normal, bermasalah, setelah kontrol |

## Keamanan
Server hanya mendengarkan `127.0.0.1`, tidak menyimpan pesan/sandi ke disk, dan tidak memakai layanan eksternal. Format token menggunakan teks hex sederhana (`iv:ciphertext:tag`).
