export const MAX_RAW_CV_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB batas pilih file mentah
export const COMPRESS_SIZE_THRESHOLD_BYTES = 5 * 1024 * 1024; // Kompres otomatis bila > 5 MB
export const COMPRESS_LARGE_DIM_SIZE_THRESHOLD_BYTES = 1 * 1024 * 1024; // atau > 1 MB & dimensi > 1200px
export const MAX_TARGET_SIDE_PX = 1200;
export const HARD_COMPRESSED_LIMIT_BYTES = 4 * 1024 * 1024; // Aman jauh di bawah batas 5 MB
export const IDEAL_COMPRESSED_LIMIT_BYTES = 1.5 * 1024 * 1024; // Target ideal 300 KB – 1,5 MB

const DIMENSION_STEPS = [1200, 960, 768] as const;
const QUALITY_STEPS = [0.85, 0.78, 0.7, 0.6, 0.5] as const;

export interface CompressCvPhotoResult {
  file: File;
  compressed: boolean;
  originalSize: number;
  finalSize: number;
  width: number;
  height: number;
}

/** Hitung dimensi resize dengan mempertahankan rasio aspek (tidak memperbesar gambar kecil). */
export function computeFitDimensions(
  width: number,
  height: number,
  maxSide: number
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const safeMax = Math.max(1, Math.round(maxSide));
  const longest = Math.max(safeW, safeH);

  if (longest <= safeMax) {
    return { width: safeW, height: safeH };
  }

  const ratio = safeMax / longest;
  return {
    width: Math.max(1, Math.round(safeW * ratio)),
    height: Math.max(1, Math.round(safeH * ratio)),
  };
}

/** Format ukuran file ke bahasa Indonesia yang santai (contoh: "420 KB", "7,4 MB"). */
export function formatFileSizeId(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe < 1024) return `${Math.round(safe)} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}

/** Deteksi file HEIC / HEIF dari kamera iPhone yang sering belum didukung canvas browser. */
export function isHeicImageFile(file: { type?: string; name?: string }): boolean {
  const mime = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  return (
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

/** Tentukan apakah foto perlu dikompres otomatis sebelum di-upload ke Supabase Storage. */
export function shouldCompressCvImage(bytes: number, width: number, height: number): boolean {
  if (bytes > COMPRESS_SIZE_THRESHOLD_BYTES) return true;
  if (bytes > COMPRESS_LARGE_DIM_SIZE_THRESHOLD_BYTES && Math.max(width, height) > MAX_TARGET_SIDE_PX) {
    return true;
  }
  return false;
}

/** Pastikan ekstensi nama file selalu selaras dengan MIME hasil kompresi. */
export function replaceFileExtension(filename: string, mimeType: string): string {
  const ext = mimeType === 'image/webp' ? 'webp' : mimeType === 'image/jpeg' ? 'jpg' : 'png';
  const base = String(filename || 'foto-cv')
    .replace(/\.[^.]+$/, '')
    .trim();
  return `${base || 'foto-cv'}.${ext}`;
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function decodeImageWithOrientation(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close?.(),
      };
    } catch {
      // Fallback ke Image + objectURL bila browser tidak mendukung opsi orientation atau decode bitmap gagal
    }
  }

  return new Promise<DecodedImage>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => {
          URL.revokeObjectURL(objectUrl);
        },
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Foto ini tidak bisa dibaca oleh browser. Pastikan formatnya JPG, PNG, atau WebP yang valid.'
        )
      );
    };

    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function drawResizedToCanvas(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  targetW: number,
  targetH: number,
  fillWhiteBg: boolean
): void {
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar lewat canvas.');
  }
  ctx.clearRect(0, 0, targetW, targetH);
  if (fillWhiteBg) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, targetW, targetH);
}

/**
 * Validasi & auto-kompres foto CV di sisi browser sebelum di-upload ke Supabase Storage.
 * - Menerima JPG, PNG, WebP hingga 20 MB (serta GIF kecil <= 5 MB tanpa kompresi).
 * - Kompres otomatis ke WebP (fallback JPEG dengan background putih) jika > 5 MB
 *   atau jika > 1 MB dan sisi terpanjang > 1200px.
 */
export async function compressCvPhoto(file: File): Promise<CompressCvPhotoResult> {
  if (isHeicImageFile(file)) {
    throw new Error(
      'Format HEIC/HEIF dari iPhone belum didukung langsung di browser. Silakan ubah dulu ke JPG atau PNG lalu upload ulang ya.'
    );
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format foto belum didukung. Pilih gambar berformat JPG, PNG, atau WebP ya.');
  }

  if (file.size > MAX_RAW_CV_IMAGE_BYTES) {
    throw new Error(
      `Ukuran file terlalu besar (${formatFileSizeId(file.size)}). Maksimal file mentah yang bisa dipilih adalah 20 MB.`
    );
  }

  // Biarkan GIF kecil lolos tanpa menghilangkan animasi
  if (file.type === 'image/gif') {
    if (file.size > COMPRESS_SIZE_THRESHOLD_BYTES) {
      throw new Error(
        'File GIF di atas 5 MB tidak bisa dikompres otomatis. Gunakan format JPG, PNG, atau WebP ya.'
      );
    }
    return {
      file,
      compressed: false,
      originalSize: file.size,
      finalSize: file.size,
      width: 0,
      height: 0,
    };
  }

  const decoded = await decodeImageWithOrientation(file);
  const canvas = document.createElement('canvas');

  try {
    const needsCompression = shouldCompressCvImage(file.size, decoded.width, decoded.height);
    if (!needsCompression) {
      return {
        file,
        compressed: false,
        originalSize: file.size,
        finalSize: file.size,
        width: decoded.width,
        height: decoded.height,
      };
    }

    let bestBlob: Blob | null = null;
    let bestWidth = decoded.width;
    let bestHeight = decoded.height;
    let webpSupported = true;

    for (const maxSide of DIMENSION_STEPS) {
      const { width: targetW, height: targetH } = computeFitDimensions(
        decoded.width,
        decoded.height,
        maxSide
      );

      // Coba WebP dulu bila didukung browser
      if (webpSupported) {
        drawResizedToCanvas(canvas, decoded.source, targetW, targetH, false);
        for (const quality of QUALITY_STEPS) {
          const blob = await canvasToBlob(canvas, 'image/webp', quality);
          if (!blob || blob.type !== 'image/webp') {
            webpSupported = false;
            break;
          }
          if (!bestBlob || blob.size < bestBlob.size) {
            bestBlob = blob;
            bestWidth = targetW;
            bestHeight = targetH;
          }
          if (blob.size <= IDEAL_COMPRESSED_LIMIT_BYTES) {
            const compressedFile = new File(
              [blob],
              replaceFileExtension(file.name, 'image/webp'),
              { type: 'image/webp', lastModified: Date.now() }
            );
            return {
              file: compressedFile,
              compressed: true,
              originalSize: file.size,
              finalSize: compressedFile.size,
              width: targetW,
              height: targetH,
            };
          }
        }
      }

      // Jika WebP tidak didukung atau ukuran masih di atas batas aman 4 MB, coba JPEG berlatar putih
      if (!webpSupported || !bestBlob || bestBlob.size > HARD_COMPRESSED_LIMIT_BYTES) {
        drawResizedToCanvas(canvas, decoded.source, targetW, targetH, true);
        for (const quality of QUALITY_STEPS) {
          const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
          if (!blob) continue;
          if (!bestBlob || blob.size < bestBlob.size) {
            bestBlob = blob;
            bestWidth = targetW;
            bestHeight = targetH;
          }
          if (blob.size <= IDEAL_COMPRESSED_LIMIT_BYTES) {
            const compressedFile = new File(
              [blob],
              replaceFileExtension(file.name, 'image/jpeg'),
              { type: 'image/jpeg', lastModified: Date.now() }
            );
            return {
              file: compressedFile,
              compressed: true,
              originalSize: file.size,
              finalSize: compressedFile.size,
              width: targetW,
              height: targetH,
            };
          }
        }
      }

      // Sudah di bawah 4 MB dan bukan kondisi darurat, lanjut coba dimensi lebih kecil hanya jika masih > 4 MB
      if (bestBlob && bestBlob.size <= HARD_COMPRESSED_LIMIT_BYTES) {
        break;
      }
    }

    if (!bestBlob) {
      throw new Error('Gagal memproses kompresi foto di browser. Coba pilih gambar lain ya.');
    }

    if (bestBlob.size > COMPRESS_SIZE_THRESHOLD_BYTES) {
      throw new Error(
        `Foto masih terlalu besar setelah dikompres (${formatFileSizeId(bestBlob.size)}). Coba perkecil atau crop foto dulu lalu upload ulang ya.`
      );
    }

    const finalMime = bestBlob.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const compressedFile = new File([bestBlob], replaceFileExtension(file.name, finalMime), {
      type: finalMime,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      compressed: true,
      originalSize: file.size,
      finalSize: compressedFile.size,
      width: bestWidth,
      height: bestHeight,
    };
  } finally {
    decoded.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Ubah pesan error upload Supabase menjadi bahasa santai yang mudah dipahami. */
export function formatStorageUploadError(rawMessage: string): string {
  const msg = String(rawMessage || '').trim();
  const lower = msg.toLowerCase();

  if (lower.includes('row-level security') || lower.includes('permission') || lower.includes('unauthorized') || lower.includes('not authorized')) {
    return 'Izin upload ke Supabase Storage belum aktif atau sesi admin kamu perlu login ulang. Coba login ulang atau tempel URL gambar di bawah ya.';
  }
  if (lower.includes('payload') || lower.includes('maximum allowed size') || lower.includes('too large') || lower.includes('413')) {
    return 'Ukuran foto masih melebihi batas upload Supabase Storage. Coba pilih atau crop foto yang lebih ringan ya.';
  }
  if (lower.includes('bucket') && lower.includes('not found')) {
    return 'Bucket penyimpanan portfolio-media belum ditemukan di Supabase. Pastikan bucket sudah dibuat atau tempel URL gambar langsung di bawah ya.';
  }
  return msg || 'Gagal mengunggah foto CV. Coba lagi beberapa saat ya.';
}
