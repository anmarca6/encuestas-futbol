// Recorta la imagen al centro en un cuadrado y la devuelve como data URL WebP. Solo en el navegador.
export async function resizeImageToDataUrl(file: File, size = 256, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo procesar la imagen.');
  const scale = Math.max(size / bitmap.width, size / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
  bitmap.close();
  return canvas.toDataURL('image/webp', quality);
}

// Reduce la imagen para que su lado mayor no supere maxSide, sin recortarla, y la comprime hasta que el
// data URL no supere maxLength caracteres. Solo en el navegador.
export async function fitImageToDataUrl(file: File, maxSide = 800, maxLength = 250_000): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    let side = maxSide;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo procesar la imagen.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.8, 0.65, 0.5]) {
        const dataUrl = canvas.toDataURL('image/webp', quality);
        if (dataUrl.length <= maxLength) return dataUrl;
      }
      side = Math.round(side * 0.75);
    }
    throw new Error('La imagen es demasiado compleja para reducirla lo suficiente.');
  } finally {
    bitmap.close();
  }
}

const AVATAR_SIDE = 384;
const AVATAR_MAX_LENGTH = 150_000;
const MAX_PHOTO_BYTES = 40 * 1024 * 1024;

// Decodifica la foto del usuario sea cual sea su formato; si el navegador no puede, prueba con un <img> (acepta algunos formatos que createImageBitmap no).
async function decodePhoto(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new window.Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error('decode'));
        element.src = url;
      });
      return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      const heic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
      throw new Error(heic
        ? 'Este navegador no puede leer fotos HEIC. Elige la foto en JPG o PNG, o haz una captura de pantalla.'
        : 'No hemos podido leer ese archivo como una imagen. Prueba con otra foto (JPG, PNG o WebP).');
    }
  }
}

// Foto de perfil lista para subir: cualquier imagen se recorta al centro en un cuadrado, se reduce y se comprime a WebP
// (o JPEG si el navegador no escribe WebP) hasta que pese poco. El usuario no tiene que preocuparse del formato ni del tamaño.
export async function prepareAvatarDataUrl(file: File): Promise<string> {
  if (file.size > MAX_PHOTO_BYTES) throw new Error('Esa foto pesa demasiado. Elige una de menos de 40 MB.');
  const photo = await decodePhoto(file);
  try {
    if (!photo.width || !photo.height) throw new Error('No hemos podido leer ese archivo como una imagen. Prueba con otra foto.');
    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIDE;
    canvas.height = AVATAR_SIDE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo procesar la imagen.');
    // Fondo blanco: las fotos con transparencia (PNG) no se quedan en negro al pasar a JPEG.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
    const side = Math.min(photo.width, photo.height);
    context.drawImage(photo.source, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, AVATAR_SIDE, AVATAR_SIDE);
    for (const type of ['image/webp', 'image/jpeg']) {
      for (const quality of [0.85, 0.75, 0.6, 0.45]) {
        const dataUrl = canvas.toDataURL(type, quality);
        if (dataUrl.startsWith(`data:${type}`) && dataUrl.length <= AVATAR_MAX_LENGTH) return dataUrl;
      }
    }
    throw new Error('La foto es demasiado compleja para reducirla. Prueba con otra.');
  } finally {
    photo.close();
  }
}
