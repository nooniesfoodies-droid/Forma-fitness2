export interface CompressedImageResult {
  dataUrl: string;
  originalKb: number;
  compressedKb: number;
}

/**
 * Compresses an uploaded/captured image on-device using an offscreen HTMLCanvasElement
 * before saving locally to IndexedDB so storage stays fast and compact.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 960,
  quality = 0.74,
): Promise<CompressedImageResult> {
  const originalKb = Math.max(1, Math.round(file.size / 1024));

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image file'));
    };
    reader.onerror = () => reject(new Error('Could not read selected image'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unsupported image format'));
    image.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas compression unavailable');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const compressedUrl = canvas.toDataURL('image/jpeg', quality);
  const base64Bytes = Math.round(((compressedUrl.length - 'data:image/jpeg;base64,'.length) * 3) / 4);
  const compressedKb = Math.max(1, Math.round(base64Bytes / 1024));

  return {
    dataUrl: compressedUrl,
    originalKb,
    compressedKb,
  };
}
