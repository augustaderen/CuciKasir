export const MAX_MB = 5

// Kembalikan teks error, atau '' bila foto valid (hanya JPG/PNG, maks. 5 MB).
export function validateImage(file) {
  if (!file) return 'Pilih file foto.'
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'Format harus JPG atau PNG.'
  if (file.size > MAX_MB * 1024 * 1024) return `Ukuran maksimal ${MAX_MB} MB.`
  return ''
}

// Perkecil foto (sisi terpanjang maks. 1280px, JPEG kualitas 0,75) → hasil berupa data URL.
// Supaya hemat kuota unggah dan muat di penyimpanan browser.
export function compressImage(file, max = 1280, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Foto tidak bisa dibaca.')) }
    img.src = url
  })
}
