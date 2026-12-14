// AES-256-GCM versi sederhana menggunakan modul bawaan Node.js (crypto).
// Format token: teks "iv:ciphertext:tag" dalam format hex (mudah dibaca dan dipahami).
const crypto = require('crypto');

class DekripsiGagal extends Error {}

// Ubah kata sandi menjadi kunci 32 byte (256 bit) menggunakan SHA-256
const buatKunci = (sandi) => crypto.createHash('sha256').update(String(sandi)).digest();

function enkripsi(pesan, sandi) {
  if (!sandi) throw new Error('Kata sandi tidak boleh kosong.');
  const iv = crypto.randomBytes(12); // IV/Nonce acak 12 byte
  const cipher = crypto.createCipheriv('aes-256-gcm', buatKunci(sandi), iv);

  const hasil = cipher.update(String(pesan), 'utf8', 'hex') + cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');

  return `${iv.toString('hex')}:${hasil}:${tag}`;
}

function urai(token) {
  const bagian = String(token).trim().split(':');
  if (bagian.length !== 3 || !bagian[0] || !bagian[2]) {
    throw new DekripsiGagal('Format token tidak valid.');
  }
  return { iv: bagian[0], ciphertext: bagian[1], tag: bagian[2] };
}

function dekripsi(token, sandi) {
  if (!sandi) throw new Error('Kata sandi tidak boleh kosong.');
  const { iv, ciphertext, tag } = urai(token);

  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', buatKunci(sandi), Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(tag, 'hex'));
    return decipher.update(ciphertext, 'hex', 'utf8') + decipher.final('utf8');
  } catch {
    throw new DekripsiGagal('Dekripsi ditolak: kata sandi salah ATAU data telah dimodifikasi.');
  }
}

const detail = (token) => {
  const { iv, ciphertext, tag } = urai(token);
  return { nonce: iv, ciphertext, tag };
};

module.exports = { enkripsi, dekripsi, detail, DekripsiGagal };
