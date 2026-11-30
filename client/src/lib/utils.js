const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2024-06" -> "Jun 2024"
export function fmtMonth(v) {
  if (!v) return '';
  const [y, m] = String(v).split('-');
  return m ? `${MONTHS[Number(m) - 1] || ''} ${y}`.trim() : y;
}

export function fmtRange(start, end, current = 'Present') {
  const s = fmtMonth(start);
  const e = end ? fmtMonth(end) : current;
  return s ? `${s} - ${e}` : e === current ? '' : e;
}

export const lines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
export const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
export const cx = (...c) => c.filter(Boolean).join(' ');

// Resize an image in the browser and return a compressed data URL.
// Keeps uploads small enough to store directly in MongoDB (no file host needed).
export function imageToDataUrl(file, { maxSize = 1400, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/webp', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image.'));
    };
    img.src = url;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read that file.'));
    r.readAsDataURL(file);
  });
}
