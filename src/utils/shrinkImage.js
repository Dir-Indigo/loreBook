import { loadImage } from './imageOptimizer';

const encode = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/** Reduce una imagen antes de subirla (lado mayor de 1200 px), sin recortarla. */
export async function shrinkImage(file, maxSide = 1200, quality = 0.8) {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    const webp = await encode(canvas, 'image/webp', quality);
    if (webp?.type === 'image/webp') return webp;
    // Navegadores sin WebP: JPEG, con fondo blanco donde hubiera transparencia
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const jpeg = await encode(canvas, 'image/jpeg', quality);
    if (!jpeg) throw new Error('encode');
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}
