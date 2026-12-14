// Server lokal (tanpa dependensi). Hanya mendengarkan 127.0.0.1 -> tidak dapat diakses dari jaringan lain.
const http = require('http'), fs = require('fs'), path = require('path');
const caesar = require('./src/caesar'), aes = require('./src/aes'), tests = require('./src/tests');
const PORT = process.env.PORT || 3000, HOST = '127.0.0.1', PUBLIC = path.join(__dirname, 'public');

const rute = {
  '/api/caesar/enkripsi': (b) => ({ hasil: caesar.enkripsi(b.teks, Number(b.kunci)) }),
  '/api/caesar/dekripsi': (b) => ({ hasil: caesar.dekripsi(b.teks, Number(b.kunci)) }),
  '/api/caesar/bruteforce': (b) => ({ kandidat: caesar.bruteForce(String(b.teks)).slice(0, 5) }),
  '/api/aes/enkripsi': (b) => { const token = aes.enkripsi(b.teks, b.sandi); return { token, detail: aes.detail(token) }; },
  '/api/aes/dekripsi': (b) => ({ hasil: aes.dekripsi(b.token, b.sandi) }),
  '/api/pengujian': () => ({ hasil: tests.jalankan() }),
};

function kirim(res, kode, obj) { res.writeHead(kode, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'POST' && rute[url]) {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try { kirim(res, 200, { ok: true, ...rute[url](JSON.parse(body || '{}')) }); }
      catch (e) { kirim(res, e instanceof aes.DekripsiGagal ? 200 : 400, { ok: false, ditolak: e instanceof aes.DekripsiGagal, error: e.message }); }
    });
    return;
  }
  if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
    return fs.readFile(path.join(PUBLIC, 'index.html'), (err, data) => {
      if (err) { res.writeHead(500); return res.end('Gagal membaca index.html'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(data);
    });
  }
  res.writeHead(404); res.end('Tidak ditemukan');
}).listen(PORT, HOST, () => console.log(`Demo berjalan di http://localhost:${PORT}  (tekan Ctrl+C untuk berhenti)`));
