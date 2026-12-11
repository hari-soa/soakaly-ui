export interface Size {
  width: number;
  height: number;
}

export const fitWithin = (size: Size, maxSide: number): Size => {
  const longest = Math.max(size.width, size.height);
  if (longest <= maxSide) {
    return { width: size.width, height: size.height };
  }
  const ratio = maxSide / longest;
  return { width: Math.max(1, Math.round(size.width * ratio)), height: Math.max(1, Math.round(size.height * ratio)) };
};

export const POSTER_MAX_SIDE = 1200;

export const LOCAL_MAX_SIDE = 800;

const loadBitmap = async (file: Blob): Promise<ImageBitmap> => createImageBitmap(file);

export const resizeImage = async (file: Blob, maxSide: number, quality = 0.82): Promise<Blob> => {
  const bitmap = await loadBitmap(file);
  const target = fitWithin({ width: bitmap.width, height: bitmap.height }, maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Image processing is not available');
  }
  context.drawImage(bitmap, 0, 0, target.width, target.height);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Image processing failed'))), 'image/jpeg', quality);
  });
};

export const blobToDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The image could not be read'));
    reader.readAsDataURL(blob);
  });

export const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header = '', payload = ''] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? 'application/octet-stream';
  const bytes = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: mime });
};
