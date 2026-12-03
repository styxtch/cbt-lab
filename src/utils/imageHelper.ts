const MAX_DIMENSION = 1200;
const MAX_RAW_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
    img.src = src;
  });
}

/**
 * Mengonversi file gambar lokal menjadi Data URL yang ringan (max 1200px)
 * agar hemat ruang IndexedDB dan otomatis terbawa pada Backup JSON & Snapshot Review.
 */
export async function processQuestionImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (PNG, JPG, WebP, atau SVG).');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 8 MB).');
  }

  const rawDataUrl = await readAsDataUrl(file);
  // Biarkan SVG atau gambar kecil (< 220 KB) apa adanya tanpa kompresi ulang
  if (file.type === 'image/svg+xml' || file.size < 220 * 1024) {
    return rawDataUrl;
  }

  const img = await loadImage(rawDataUrl);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  ctx.drawImage(img, 0, 0, width, height);
  const outputMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  const compressed = canvas.toDataURL(outputMime, 0.82);

  return compressed.length < rawDataUrl.length ? compressed : rawDataUrl;
}
