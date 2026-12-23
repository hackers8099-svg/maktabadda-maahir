// Book files (PDF, EPUB, audio) live on the server; only buyers and the admin can fetch them.
import { request } from './client.js';

export function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  return request('POST', 'admin/files', form);
}
export const getFile = (key) => request('GET', 'files/' + key, undefined, 'blob');

// Shrinks an image so it is quick to load. Returns a data URL.
export function shrinkImage(file, max = 700, type = 'image/jpeg') {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL(type, 0.85));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export const prettySize = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB');
