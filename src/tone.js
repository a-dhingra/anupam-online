// Which text goes on a background: whichever of the palette's dark or light ink reads better.
export const DARK = '#1f2e3d', LIGHT = '#fff6ee';
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** 'dark' means a dark background, so light text. 'silver' is a light background too dark for navy captions. */
export const tone = (bg) => {
  if (contrast(bg, LIGHT) >= contrast(bg, DARK)) return 'dark';
  return contrast(bg, '#3a5068') < 4.5 ? 'silver' : 'light';
};
