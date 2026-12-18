export interface CompressedImageResult {
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
}

export async function compressImageToWebP(
  file: File,
  maxWidth = 1200,
  targetBytes = 92_000,
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please drop or select a valid image file (PNG, JPG, WebP).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode the selected image.'));
      image.src = bitmapUrl;
    });

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let mime: 'image/webp' | 'image/jpeg' = 'image/webp';
    let dataUrl = canvas.toDataURL(mime, 0.84);
    if (!dataUrl.startsWith('data:image/webp')) {
      mime = 'image/jpeg';
      dataUrl = canvas.toDataURL(mime, 0.82);
    }

    let quality = 0.78;
    while (estimateBase64Bytes(dataUrl) > targetBytes && quality >= 0.44) {
      dataUrl = canvas.toDataURL(mime, quality);
      quality -= 0.08;
    }

    const sizeKB = Math.max(1, Math.round(estimateBase64Bytes(dataUrl) / 1024));
    return { dataUrl, sizeKB, width, height };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function estimateBase64Bytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.floor((b64.length * 3) / 4);
}
