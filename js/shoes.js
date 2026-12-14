// Mahsulot rasmi bo'lmaganda chiziladigan poyabzal siluetlari.
// Rasm qo'shilsa (catalog.json -> "image" yoki rang ichida "image"), o'sha rasm ko'rsatiladi.
window.ShoeArt = (() => {
  const SHAPES = {
    sneaker: {
      body: 'M14 22 C11 32 9 42 9 50 L9 56 Q9 60 13 60 L106 60 Q115 60 115 53 Q115 45 103 42 L82 36 C71 33 63 27 57 19 L52 14 C46 21 37 25 26 23 Z',
      details: 'M9 53 L115 53 M58 25 L66 22 M63 30 L71 27 M69 34 L77 31',
    },
    heel: {
      body: 'M12 14 Q9 25 13 33 L17 35 L19 64 L24 64 L26 38 C40 43 55 52 71 58 L107 62 Q116 62 115 56 Q113 50 100 47 C87 44 77 41 66 35 C55 29 47 22 41 14 Q29 20 12 14 Z',
      details: 'M15 18 Q27 23 39 17',
    },
    boot: {
      body: 'M22 4 L52 4 L53 30 C61 38 80 40 99 44 Q114 47 114 56 Q114 62 108 62 L34 62 L34 68 L16 68 L16 52 C16 36 19 20 22 4 Z',
      details: 'M22 11 L52 11 M16 61 L34 61 M53 30 C47 34 40 35 33 33',
    },
    flat: {
      body: 'M10 42 C9 50 9 55 13 57 L107 58 Q116 58 116 52 Q116 46 104 43 C89 39 74 34 61 31 C49 37 32 38 19 34 Z',
      details: 'M10 54 L116 55 M61 31 C63 36 67 38 73 38',
    },
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function isDark(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return false;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 120;
  }

  function shoe(shape, hex) {
    const s = SHAPES[shape] || SHAPES.sneaker;
    const color = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#8A8F8C';
    const detail = isDark(color) ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.28)';
    return '<svg class="shoe" viewBox="0 0 120 72" aria-hidden="true">'
      + '<ellipse class="shoe-shadow" cx="62" cy="66" rx="52" ry="3.5"/>'
      + `<path class="shoe-body" d="${s.body}" fill="${color}" stroke-width="1.2" stroke-linejoin="round"/>`
      + `<path d="${s.details}" fill="none" stroke="${detail}" stroke-width="1.6" stroke-linecap="round"/>`
      + '</svg>';
  }

  // Mahsulot ko'rinishi: rasm bo'lsa rasm, bo'lmasa poyabzal silueti
  function stage(product, colorIndex = 0) {
    if (!product) return '';
    const color = (product.colors && product.colors[colorIndex]) || {};
    const image = color.image || product.image;
    if (image) return `<img class="photo" src="${esc(image)}" alt="" loading="lazy">`;
    return `<span class="stage">${shoe(product.shape, color.hex)}</span>`;
  }

  return { stage };
})();
