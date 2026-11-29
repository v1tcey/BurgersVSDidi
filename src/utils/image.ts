/**
 * Compresses an uploaded image file to a lightweight square WebP/JPEG data URL
 * so localStorage and exported JSON stay compact and fast.
 */
export function compressAvatarFile(file: File, size = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Неверный формат изображения'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }

        // Center crop to square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function createPlaceholderAvatar(label: string, faction: 'blue' | 'red'): string {
  const bg = faction === 'blue' ? '#0f294a' : '#420d18';
  const accent = faction === 'blue' ? '#38bdf8' : '#f43f5e';
  const initials = label
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || 'CMD';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="${bg}"/>
    <circle cx="64" cy="64" r="54" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.45"/>
    <text x="64" y="72" text-anchor="middle" fill="#f8fafc" font-family="monospace" font-weight="700" font-size="36">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}