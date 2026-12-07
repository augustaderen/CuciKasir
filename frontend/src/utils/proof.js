
// ==========================================
// VALIDASI FOTO BUKTI PENGANTARAN
// ==========================================

// DEMO ONLY:
// Foto disimpan bersama transaksi di localStorage.
// Pada sistem produksi, foto harus diunggah ke
// backend dan disimpan di storage yang aman.

export const MAX_PROOF_BYTES = 450 * 1024

// ==========================================
// MEMBACA FILE FOTO
// ==========================================

export async function readProofImage(file) {
  if (!file) {
    throw new Error('Pilih foto terlebih dahulu.')
  }

  // Validasi format gambar
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ]

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      'File harus JPG, PNG, atau WebP.'
    )
  }

  // Validasi ukuran gambar
  if (file.size > MAX_PROOF_BYTES) {
    throw new Error(
      'Foto maksimal 450 KB untuk demo. Kompres foto terlebih dahulu.'
    )
  }

  // Mengubah gambar menjadi Data URL
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      resolve(reader.result)
    }

    reader.onerror = () => {
      reject(
        new Error('Foto tidak dapat dibaca.')
      )
    }

    reader.readAsDataURL(file)
  })
}
