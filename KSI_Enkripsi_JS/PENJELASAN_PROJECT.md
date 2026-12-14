# Penjelasan Lengkap Project: Demo Enkripsi & Dekripsi Pesan (KSI_Enkripsi_JS)

Dokumen ini menjelaskan secara menyeluruh mengenai kegunaan, struktur, alur kerja, serta detail syntax dari setiap bagian kode pada project **Demo Enkripsi dan Dekripsi Pesan** berbasis Node.js.

---

## 1. Kegunaan & Tujuan Project

Project ini dibuat sebagai media pembelajaran (**Final Project KSI - CPMK 9, Topik 2**) untuk membandingkan secara langsung antara **algoritma kriptografi klasik yang lemah** dengan **algoritma kriptografi modern yang kuat**:

1. **Kondisi Bermasalah (Sandi Caesar)**:
   - Menunjukkan mengapa sandi geser (*Caesar Cipher*) sangat tidak aman.
   - Ruang kunci hanya 25 kemungkinan (`1`–`25`), sehingga mudah dipecahkan dengan *brute force* tanpa mengetahui kunci.
   - Tidak memiliki mekanisme integritas data (perubahan pada *ciphertext* tidak terdeteksi saat dekripsi).
   - Pola huruf yang berulang tetap terlihat (rawan analisis frekuensi).

2. **Kondisi Setelah Kontrol (AES-256-GCM)**:
   - Menunjukkan standar enkripsi modern yang menjaga **kerahasiaan** (*confidentiality*) sekaligus **integritas/keaslian** (*authenticity*) data.
   - Kunci 32 byte dibuat dari kata sandi menggunakan hash **SHA-256**. Implementasi saat ini **tidak** memakai PBKDF2 atau salt, sehingga proses ini tidak memperlambat tebakan kata sandi; jangan gunakan kata sandi lemah atau data penting.
   - Menggunakan **IV/nonce** acak 12 byte pada setiap enkripsi, sehingga pesan dan sandi yang sama biasanya menghasilkan token berbeda.
   - Menggunakan **Authentication Tag (16 byte)** dari mode GCM untuk menolak dekripsi jika kata sandi salah atau jika 1 karakter saja pada token dimodifikasi.

3. **Tanpa Dependensi Eksternal**:
   - Seluruh project hanya menggunakan modul bawaan Node.js (`http`, `fs`, `path`, `crypto`), sehingga tidak memerlukan `npm install`.

---

## 2. Struktur Direktori & Berkas

| Berkas | Fungsi Utama |
|---|---|
| `package.json` | Metadata project, konfigurasi script (`npm start`, `npm test`), dan syarat versi Node.js (`>=18`). |
| `server.js` | Server HTTP lokal pada `127.0.0.1` yang melayani tampilan web dan endpoint API (`POST /api/...`). |
| `public/index.html` | Antarmuka web interaktif dengan 3 tab: **Caesar (lemah)**, **AES-256-GCM (kuat)**, dan **Pengujian**. |
| `src/caesar.js` | Implementasi Sandi Caesar (enkripsi, dekripsi, dan serangan *brute force*). |
| `src/aes.js` | Implementasi enkripsi & dekripsi menggunakan **AES-256-GCM**, dengan kunci dari hash SHA-256 kata sandi. |
| `src/tests.js` | 12 skenario pengujian otomatis (*Normal*, *Bermasalah*, *Kontrol*) yang juga menghasilkan `hasil_pengujian.txt`. |
| `hasil_pengujian.txt` | Output laporan hasil pengujian otomatis dari `npm test`. |

---

## 3. Alur Kerja Aplikasi (Flow)

### A. Alur Web & API
1. Pengguna menjalankan `node server.js`. Server mendengarkan di `http://127.0.0.1:3000` (hanya dapat diakses dari komputer lokal).
2. Saat pengguna membuka `http://localhost:3000` di browser:
   - `server.js` menerima request `GET /` dan mengirimkan file `public/index.html`.
3. Saat pengguna menekan tombol di browser (misal: **Enkripsi**, **Dekripsi**, **Pecahkan tanpa kunci**, atau **Jalankan pengujian**):
   - JavaScript di `public/index.html` memanggil fungsi `api(url, body)` menggunakan `fetch(..., { method: 'POST' })`.
   - `server.js` mencocokkan `url` dengan objek `rute`, membaca body JSON, lalu memanggil fungsi yang sesuai di `src/caesar.js`, `src/aes.js`, atau `src/tests.js`.
   - Hasil dikembalikan dalam format JSON `{ ok: true, ... }` atau `{ ok: false, ditolak: ..., error: ... }`.

### B. Alur Pengujian CLI
1. Pengguna menjalankan `npm test` (atau `node src/tests.js`).
2. `src/tests.js` menjalankan 12 kasus uji (`T01`–`T12`), mencetak ringkasan ke terminal, dan menyimpannya ke `hasil_pengujian.txt`.

---

## 4. Penjelasan Detail Syntax & Logika Per-File

### 4.1. `server.js` (Server HTTP & Routing)

```js
const http = require('http'), fs = require('fs'), path = require('path');
const caesar = require('./src/caesar'), aes = require('./src/aes'), tests = require('./src/tests');
const PORT = process.env.PORT || 3000, HOST = '127.0.0.1', PUBLIC = path.join(__dirname, 'public');
```
- `require(...)`: Mengimpor modul bawaan Node.js dan modul lokal.
- `HOST = '127.0.0.1'`: Memastikan server hanya mendengarkan koneksi lokal (*loopback*), tidak terbuka ke jaringan luar.
- `PORT = process.env.PORT || 3000`: Menggunakan port dari *environment variable* jika ada, atau default `3000`.

**Tabel Routing (`rute`)**:
```js
const rute = {
  '/api/caesar/enkripsi': (b) => ({ hasil: caesar.enkripsi(b.teks, Number(b.kunci)) }),
  '/api/caesar/dekripsi': (b) => ({ hasil: caesar.dekripsi(b.teks, Number(b.kunci)) }),
  '/api/caesar/bruteforce': (b) => ({ kandidat: caesar.bruteForce(String(b.teks)).slice(0, 5) }),
  '/api/aes/enkripsi': (b) => { const token = aes.enkripsi(b.teks, b.sandi); return { token, detail: aes.detail(token) }; },
  '/api/aes/dekripsi': (b) => ({ hasil: aes.dekripsi(b.token, b.sandi) }),
  '/api/pengujian': () => ({ hasil: tests.jalankan() }),
};
```
- Setiap kunci pada `rute` adalah path URL API, dan nilainya adalah fungsi yang menerima payload `b` (hasil `JSON.parse`) lalu mengembalikan objek respons.
- `.slice(0, 5)` pada *brute force* mengambil 5 kandidat teratas dengan skor kata umum tertinggi.

**Penanganan Request `POST` & Error**:
```js
req.on('data', (c) => { body += c; if (body.length > 1e5) req.destroy(); });
req.on('end', () => {
  try { kirim(res, 200, { ok: true, ...rute[url](JSON.parse(body || '{}')) }); }
  catch (e) { kirim(res, e instanceof aes.DekripsiGagal ? 200 : 400, { ok: false, ditolak: e instanceof aes.DekripsiGagal, error: e.message }); }
});
```
- `if (body.length > 1e5) req.destroy();`: Menghentikan request jika panjang teks body melewati 100.000 karakter; ini batas panjang string, bukan pengukuran byte yang persis.
- `e instanceof aes.DekripsiGagal ? 200 : 400`: Jika dekripsi AES ditolak (sandi salah/token diubah), server tetap mengembalikan HTTP `200` dengan flag `ditolak: true` agar frontend dapat menampilkannya sebagai penolakan kriptografi yang valid, sedangkan error input lain mendapat HTTP `400`.

---

### 4.2. `src/caesar.js` (Sandi Caesar & Brute Force)

**Validasi Kunci**:
```js
function cekKunci(k) {
  if (!Number.isInteger(k) || k < 1 || k > 25) throw new Error('Kunci Caesar harus bilangan bulat 1 sampai 25.');
}
```
- Memastikan kunci adalah bilangan bulat `1` sampai `25`.

**Fungsi Pergeseran Huruf (`geser`)**:
```js
function geser(teks, k) {
  return String(teks).replace(/[a-z]/gi, (ch) => {
    const dasar = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode((((ch.charCodeAt(0) - dasar + k) % 26) + 26) % 26 + dasar);
  });
}
```
- `String(teks)`: Memastikan nilai yang diberikan menjadi string sebelum diproses. Contohnya, angka `123` menjadi teks `"123"`.
- `.replace(/[a-z]/gi, ...)`: Mencari setiap huruf Latin dari `a` sampai `z` di seluruh teks. Flag `g` berarti semua kemunculan diproses, sedangkan `i` membuat pencarian tidak membedakan huruf besar dan kecil. Fungsi callback dijalankan satu kali untuk setiap huruf yang cocok. Angka, spasi, tanda baca, dan karakter di luar rentang tersebut tidak cocok dengan pola, sehingga tetap seperti semula.
- `ch`: Huruf yang sedang diproses callback, misalnya `'A'` atau `'b'`.
- `const dasar = ch <= 'Z' ? 65 : 97`: Memilih kode awal alfabet berdasarkan kapitalisasi. Untuk huruf besar, dasarnya kode ASCII `'A'` (`65`); untuk huruf kecil, dasarnya kode ASCII `'a'` (`97`). Karena itu, huruf besar tetap besar dan huruf kecil tetap kecil setelah digeser.
- `ch.charCodeAt(0) - dasar`: Mengubah kode karakter menjadi posisi alfabet dari `0` sampai `25`. Contoh: `'A'` menghasilkan `65 - 65 = 0`, `'C'` menghasilkan `2`, dan `'a'` menghasilkan `97 - 97 = 0`.
- `... + k`: Menambahkan jumlah posisi pergeseran. Nilai `k` positif menggeser huruf ke depan; nilai negatif menggesernya ke belakang. Fungsi enkripsi memberikan `k`, sedangkan dekripsi memberikan `-k`.
- `(((posisi + k) % 26) + 26) % 26`: Mengembalikan posisi ke rentang `0`–`25`, sehingga pergeseran berputar kembali ke awal alfabet. Penambahan `26` sebelum modulo kedua diperlukan karena operator `%` JavaScript dapat menghasilkan nilai negatif. Contohnya, posisi `'A'` (`0`) digeser `-3`: `((0 - 3) % 26 + 26) % 26` menghasilkan `23`, yaitu posisi `'X'`.
- `String.fromCharCode(posisi + dasar)`: Mengubah posisi hasil kembali menjadi kode karakter dengan menambahkan dasar alfabet yang sesuai, lalu mengubah kode itu menjadi huruf.

**Contoh langkah demi langkah** dengan `geser('Abc XYZ! 123', 3)`:

| Karakter awal | Kapital? | Posisi awal | Hitungan posisi baru | Hasil |
|---|---:|---:|---:|---|
| `A` | Ya | `0` | `(0 + 3) % 26 = 3` | `D` |
| `b` | Tidak | `1` | `(1 + 3) % 26 = 4` | `e` |
| `c` | Tidak | `2` | `(2 + 3) % 26 = 5` | `f` |
| `X` | Ya | `23` | `(23 + 3) % 26 = 0` | `A` |
| `Y` | Ya | `24` | `(24 + 3) % 26 = 1` | `B` |
| `Z` | Ya | `25` | `(25 + 3) % 26 = 2` | `C` |
| `! 123` | — | — | Tidak diproses oleh pola | `! 123` |

Hasil akhirnya adalah **`Def ABC! 123`**. Pergeseran `X`, `Y`, dan `Z` menunjukkan sifat melingkar alfabet: setelah `Z`, hitungan kembali ke `A`. Pada dekripsi, fungsi `dekripsi(teks, k)` memanggil `geser(teks, -k)`, sehingga menggeser huruf ke belakang dan membalikkan proses enkripsi.

**Brute Force & Penilaian (`skor`)**:
```js
const skor = (teks) => teks.toLowerCase().split(/[^a-z]+/).filter((w) => KATA_UMUM.has(w)).length;

function bruteForce(sandi) {
  const hasil = [];
  for (let k = 1; k <= 25; k++) { const kandidat = geser(sandi, -k); hasil.push({ kunci: k, kandidat, skor: skor(kandidat) }); }
  return hasil.sort((a, b) => b.skor - a.skor);
}
```
- `bruteForce` mencoba semua 25 kemungkinan kunci (`k = 1..25`), menghitung berapa banyak kata bahasa Indonesia umum (`KATA_UMUM`) yang muncul pada hasil dekripsi, lalu mengurutkannya dari skor tertinggi.

---

### 4.3. `src/aes.js` (AES-256-GCM)

**Pembuatan Kunci & Format Token**:
```js
const buatKunci = (sandi) => crypto.createHash('sha256').update(String(sandi)).digest();
```
- `createHash('sha256')`: Menghasilkan digest SHA-256 sepanjang **32 byte (256 bit)** dari kata sandi. Panjang ini sesuai dengan kunci AES-256, tetapi SHA-256 biasa hanya dijalankan sekali; ia bukan fungsi penurunan kunci lambat seperti PBKDF2.
- Token dikembalikan sebagai tiga bagian teks heksadesimal yang dipisahkan titik dua: **`iv:ciphertext:tag`**. IV berukuran 12 byte (24 karakter hex), ciphertext panjangnya mengikuti pesan, dan tag berukuran 16 byte (32 karakter hex). Format ini berbeda dari format base64url biner.

**Proses Enkripsi**:
```js
function enkripsi(pesan, sandi) {
  if (!sandi) throw new Error('Kata sandi tidak boleh kosong.');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', buatKunci(sandi), iv);
  const hasil = cipher.update(String(pesan), 'utf8', 'hex') + cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${hasil}:${tag}`;
}
```
- `crypto.randomBytes(12)`: Membuat IV/nonce acak 12 byte. IV tidak perlu dirahasiakan dan disimpan bersama ciphertext, tetapi sebaiknya tidak digunakan ulang dengan kunci yang sama.
- `createCipheriv('aes-256-gcm', ...)`: Membuat proses enkripsi AES dengan kunci 256 bit dan mode GCM.
- `cipher.update(..., 'utf8', 'hex')` dan `cipher.final('hex')`: Mengenkripsi teks UTF-8 dan menghasilkan ciphertext heksadesimal.
- `cipher.getAuthTag()`: Mengambil tag autentikasi 16 byte yang dipakai untuk mendeteksi kata sandi yang salah atau perubahan data.

**Penguraian & Proses Dekripsi**:
```js
const bagian = String(token).trim().split(':');
if (bagian.length !== 3 || !bagian[0] || !bagian[2]) {
  throw new DekripsiGagal('Format token tidak valid.');
}
```
- `urai(token)` memisahkan token menjadi tiga bagian berdasarkan `:`. Jika jumlah bagian bukan tiga, atau IV/tag kosong, token ditolak.
- Saat dekripsi, program mengubah IV dan tag dari hex kembali ke byte, memasang tag pada `decipher`, lalu memverifikasi autentikasi ketika `decipher.final()` dijalankan. Jika kata sandi salah atau data berubah, verifikasi gagal dan program melempar `DekripsiGagal` dengan pesan umum.
- Fungsi `detail(token)` memecah token yang sama untuk ditampilkan di antarmuka sebagai IV/nonce, ciphertext, dan tag.

**Batasan penting implementasi saat ini**: hash SHA-256 langsung bukan PBKDF2 dan tidak menggunakan salt. Jika kata sandi lemah, penyerang yang memperoleh token dapat mencoba banyak tebakan secara offline. AES-GCM memberi kerahasiaan dan pemeriksaan integritas, tetapi tidak membuat kata sandi lemah menjadi kuat.

---

### 4.4. `src/tests.js` (Pengujian Otomatis)

`src/tests.js` mendefinisikan array `KASUS` berisi 12 pengujian yang dibagi menjadi 3 kondisi:
- **NORMAL (`T01`–`T04`)**:
  - `T01`: Enkripsi & dekripsi Caesar.
  - `T02`: Enkripsi & dekripsi AES-GCM.
  - `T03`: Dukungan karakter Unicode/emoji pada AES-GCM.
  - `T04`: Dua enkripsi pesan & sandi yang sama menghasilkan token berbeda.
- **BERMASALAH (`T05`–`T07`)**:
  - `T05`: *Brute force* Caesar berhasil menebak kunci tanpa tahu kuncinya.
  - `T06`: Perubahan data pada *ciphertext* Caesar tidak terdeteksi.
  - `T07`: Pola huruf berulang pada Caesar tetap terlihat.
- **KONTROL (`T08`–`T12`)**:
  - `T08`: Kata sandi salah pada AES-GCM ditolak.
  - `T09`: Modifikasi 1 karakter pada token AES-GCM ditolak.
  - `T10`: Token terpotong / format salah ditolak.
  - `T11`: Kata sandi kosong ditolak.
  - `T12`: Simulasi mencoba kata sandi dari kamus kecil. Pada implementasi sekarang, fungsi hash yang dipakai hanya SHA-256 langsung, bukan PBKDF2; karena itu pengujian ini tidak menunjukkan biaya 600.000 iterasi.

**Catatan kesesuaian T12**: teks catatan yang ditulis oleh kode pengujian masih menyebut “600.000 iterasi PBKDF2”, padahal `src/aes.js` saat ini tidak menjalankan PBKDF2. Klaim tersebut sudah tidak sesuai dengan implementasi dan hasil waktunya tidak boleh dianggap sebagai ukuran kekuatan derivasi kata sandi.

Bagian `if (require.main === module)` memastikan kode cetak terminal dan penulisan `hasil_pengujian.txt` hanya berjalan ketika file dieksekusi langsung via CLI (`node src/tests.js` atau `npm test`), bukan saat di-`require` oleh `server.js`.

---

### 4.5. `public/index.html` (Antarmuka Web)

- Terdiri dari 3 panel tab (`role="tabpanel"`): **Caesar**, **AES-256-GCM**, dan **Pengujian**.
- Menggunakan helper ringkas di `<script>`:
  - `$(id)`: Shorthand `document.getElementById(id)`.
  - `esc(s)`: Melakukan *HTML escaping* (`&`, `<`, `>`, `"`, `'`) untuk mencegah XSS saat menampilkan teks ke DOM.
  - `api(url, body)`: Mengirim request `POST` JSON ke `server.js` dan mengembalikan hasil `r.json()`.
  - `tampil(el, cls, html)`: Menampilkan hasil dengan kelas warna `.ok` (hijau) atau `.bad` (merah).

---

## 5. Cara Menjalankan & Menguji

1. **Menjalankan Server Web**:
   ```powershell
   node server.js
   ```
   Buka `http://localhost:3000` di browser. Tekan `Ctrl+C` untuk menghentikan server.
   *(Untuk menggunakan port lain di PowerShell: `$env:PORT=4000; node server.js`)*

2. **Menjalankan Pengujian Otomatis (CLI)**:
   ```powershell
   npm test
   ```
   Hasil pengujian akan tampil di terminal dan otomatis tersimpan ke `hasil_pengujian.txt`.

