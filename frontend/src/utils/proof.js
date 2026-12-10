
// ==========================================
// FILE UPLOAD SECURITY 
// VALIDASI FOTO BUKTI PENGANTARAN
// ==========================================

export const MAX_PROOF_BYTES = 5 * 1024 * 1024

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false'

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png'
]

const ALLOWED_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png'
]

// ==========================================
// VALIDASI FILE
// ==========================================

export function validateProofImage(file) {
  if (!file) {
    throw new Error('Pilih foto terlebih dahulu.')
  }

  // 1. Validasi ekstensi file
  const extension = file.name
    .split('.')
    .pop()
    .toLowerCase()

  if (
    !file.name.includes('.') ||
    !ALLOWED_EXTENSIONS.includes(extension)
  ) {
    throw new Error(
      'Ekstensi file harus JPG, JPEG, atau PNG.'
    )
  }

  // 2. Validasi MIME type
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      'File harus berupa gambar JPG, JPEG, atau PNG.'
    )
  }

  // 3. Kesesuaian ekstensi dan MIME type
  const expectedType =
    extension === 'png' ? 'image/png' : 'image/jpeg'

  if (file.type !== expectedType) {
    throw new Error(
      'Format gambar tidak sesuai dengan ekstensi file.'
    )
  }

  // 4. Validasi file kosong
  if (file.size === 0) {
    throw new Error('File foto kosong atau rusak.')
  }

  // 5. Validasi ukuran maksimal 5 MB
  if (file.size > MAX_PROOF_BYTES) {
    throw new Error(
      'Ukuran foto maksimal 5 MB.'
    )
  }

  // Pembatasan khusus penyimpanan demo
  if (DEMO_MODE && file.size > 450 * 1024) {
    throw new Error(
      'Foto maksimal 450 KB pada mode demo.'
    )
  }

  return true
}

// ==========================================
// MEMBACA FILE FOTO
// ==========================================

export async function readProofImage(file) {
  validateProofImage(file)

  // Membaca gambar untuk preview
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
