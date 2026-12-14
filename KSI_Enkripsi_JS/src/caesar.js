// Sandi Caesar: SANGAT LEMAH. Sengaja dipakai sebagai "kondisi bermasalah". Hanya untuk belajar.
const KATA_UMUM = new Set(['yang','dan','di','ke','dari','ini','itu','untuk','pesan','rahasia','dengan','adalah',
  'kita','saya','kamu','akan','tidak','pada','dalam','data','keamanan','informasi','besok','bertemu','jam',
  'sore','kampus','tugas','kelompok']);

function cekKunci(k) {
  if (!Number.isInteger(k) || k < 1 || k > 25) throw new Error('Kunci Caesar harus bilangan bulat 1 sampai 25.');
}
function geser(teks, k) {
  return String(teks).replace(/[a-z]/gi, (ch) => {
    const dasar = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode((((ch.charCodeAt(0) - dasar + k) % 26) + 26) % 26 + dasar);
  });
}
const enkripsi = (teks, k) => { cekKunci(k); return geser(teks, k); };
const dekripsi = (teks, k) => { cekKunci(k); return geser(teks, -k); };
const skor = (teks) => teks.toLowerCase().split(/[^a-z]+/).filter((w) => KATA_UMUM.has(w)).length;

// Serangan brute force: coba 25 kunci tanpa tahu kuncinya, urut dari skor tertinggi.
function bruteForce(sandi) {
  const hasil = [];
  for (let k = 1; k <= 25; k++) { const kandidat = geser(sandi, -k); hasil.push({ kunci: k, kandidat, skor: skor(kandidat) }); }
  return hasil.sort((a, b) => b.skor - a.skor);
}
module.exports = { enkripsi, dekripsi, bruteForce };
