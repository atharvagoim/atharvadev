// Shrinks a screenshot in the browser so uploads stay small.
export async function toJpegDataUrl(file) {
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error('That file could not be read as an image. Use a JPG, PNG or WebP.'); }
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}
