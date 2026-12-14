// Pengujian otomatis: NORMAL, BERMASALAH, SETELAH KONTROL. Jalankan: npm test  (atau node src/tests.js)
const fs = require('fs'), path = require('path');
const caesar = require('./caesar'), aes = require('./aes');
const PESAN = 'Besok jam 10 kita bertemu di kampus untuk tugas kelompok.';
const SANDI = 'KataSandiContoh#2026';

const ditolak = (token, sandi) => { try { aes.dekripsi(token, sandi); return false; } catch (e) { return e instanceof aes.DekripsiGagal; } };
const ubahTengah = (t) => { const i = t.length >> 1; return t.slice(0, i) + (t[i] !== 'A' ? 'A' : 'B') + t.slice(i + 1); };

const KASUS = [
  ['T01', 'NORMAL', 'Caesar: enkripsi lalu dekripsi', () => {
    const s = caesar.enkripsi(PESAN, 7); return [caesar.dekripsi(s, 7) === PESAN && s !== PESAN, `Sandi: ${s.slice(0, 40)}...`]; }],
  ['T02', 'NORMAL', 'AES-GCM: enkripsi lalu dekripsi', () => {
    const t = aes.enkripsi(PESAN, SANDI); return [aes.dekripsi(t, SANDI) === PESAN, `Panjang token ${t.length} karakter`]; }],
  ['T03', 'NORMAL', 'AES-GCM: karakter Unicode/emoji', () => {
    const x = 'Halo é ñ 你好 😀 — data sintetis'; return [aes.dekripsi(aes.enkripsi(x, SANDI), SANDI) === x, 'Unicode utuh']; }],
  ['T04', 'NORMAL', 'AES-GCM: dua enkripsi pesan sama berbeda hasil', () =>
    [aes.enkripsi(PESAN, SANDI) !== aes.enkripsi(PESAN, SANDI), 'Pesan & sandi sama -> token berbeda (salt+nonce acak)']],
  ['T05', 'BERMASALAH', 'Caesar: brute force tanpa kunci', () => {
    const b = caesar.bruteForce(caesar.enkripsi(PESAN, 3))[0];
    return [b.kandidat === PESAN && b.kunci === 3, `Penyerang tanpa kunci menebak kunci=${b.kunci} dari hanya 25 kemungkinan`]; }],
  ['T06', 'BERMASALAH', 'Caesar: data diubah tidak terdeteksi', () => {
    const s = caesar.enkripsi(PESAN, 3); const keluar = caesar.dekripsi(s.slice(0, -4) + 'zzz' + s.slice(-1), 3);
    return [keluar !== PESAN, `Dekripsi 'sukses' tanpa peringatan -> '${keluar.slice(-12)}'`]; }],
  ['T07', 'BERMASALAH', 'Caesar: pola huruf bocor', () =>
    [caesar.enkripsi('aaaa bbbb', 5).split(' ')[0] === 'ffff', 'Pola huruf berulang tetap terlihat (rawan analisis frekuensi)']],
  ['T08', 'KONTROL', 'AES-GCM: kata sandi salah', () => [ditolak(aes.enkripsi(PESAN, SANDI), 'KataSandiSalah'), 'Kata sandi salah ditolak']],
  ['T09', 'KONTROL', 'AES-GCM: token dimodifikasi', () =>
    [ditolak(ubahTengah(aes.enkripsi(PESAN, SANDI)), SANDI), 'Ubah 1 karakter token -> ditolak (integritas GCM)']],
  ['T10', 'KONTROL', 'AES-GCM: token terpotong / format salah', () =>
    [ditolak(aes.enkripsi(PESAN, SANDI).slice(0, 30), SANDI) && ditolak('bukan-token!!', SANDI), 'Token terpotong/format salah ditolak']],
  ['T11', 'KONTROL', 'AES-GCM: kata sandi kosong', () => {
    try { aes.enkripsi(PESAN, ''); return [false, 'Kata sandi kosong diterima (tidak diharapkan)']; }
    catch { return [true, 'Kata sandi kosong ditolak']; } }],
  ['T12', 'KONTROL', 'AES-GCM: tebak kata sandi (kamus kecil)', () => {
    const t = aes.enkripsi(PESAN, SANDI), tebakan = ['123456', 'password', 'qwerty', 'admin', 'KataSandiContoh', SANDI];
    const mulai = performance.now(); let ketemu = null;
    for (const g of tebakan) { try { aes.dekripsi(t, g); ketemu = g; break; } catch { /* salah */ } }
    const ms = (performance.now() - mulai) / tebakan.length;
    return [ketemu === SANDI, `Tiap tebakan ~${Math.round(ms)} ms (600.000 iterasi PBKDF2); sandi lemah tetap bisa ditebak -> sandi harus kuat`]; }],
];

function jalankan() {
  return KASUS.map(([kode, kondisi, deskripsi, fn]) => {
    let lulus, catatan;
    try { [lulus, catatan] = fn(); } catch (e) { lulus = false; catatan = `Exception tak terduga: ${e.message}`; }
    return { kode, kondisi, deskripsi, lulus: !!lulus, catatan };
  });
}
module.exports = { jalankan };

if (require.main === module) {
  const hasil = jalankan(), garis = '='.repeat(100);
  const baris = ['HASIL PENGUJIAN - Demo Enkripsi & Dekripsi Pesan (JavaScript)', `Waktu: ${new Date().toLocaleString('id-ID')}`,
    '(Demo pembelajaran, data sintetis)', garis];
  for (const h of hasil) baris.push(`${h.kode} | ${h.kondisi.padEnd(10)} | ${h.lulus ? 'LULUS' : 'GAGAL'} | ${h.deskripsi}`, `      catatan: ${h.catatan}`);
  const n = hasil.filter((h) => h.lulus).length;
  baris.push(garis, `Ringkasan: ${n}/${hasil.length} pengujian LULUS`);
  console.log(baris.join('\n'));
  fs.writeFileSync(path.join(__dirname, '..', 'hasil_pengujian.txt'), baris.join('\n') + '\n');
  process.exit(n === hasil.length ? 0 : 1);
}
