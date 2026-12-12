const decorations = {
  rabbit: [
    [
      ['M45 35 C32 32 28 24 32 18 Q36 12 47 27 Q45 11 51 9 Q62 9 57 28 Q66 16 73 20 Q79 27 60 37 Z', '#aed4b9', '#6d9a81', true],
      ['M36 36 C44 29 63 32 69 41 C76 53 48 82 36 87 C26 89 24 82 25 72 C26 57 28 43 36 36 Z', '#f7b68d', '#b8796c', true],
      ['M28 57 Q35 55 40 60 M38 77 Q38 73 47 70 M57 46 Q60 44 68 45', null, '#c47e67'],
    ],
    [
      [flowerShape(), '#efafc6', '#b87591', true],
      [ovalShape(48, 48, 13, 13), '#ffe3a1', '#c99a64'],
      ['M44 47 L44 48 M52 47 L52 48 M45 53 Q48 56 51 53', null, '#a8735d'],
    ],
  ],
  mouse: [
    [
      ['M13 47 L60 20 Q65 17 69 20 L84 35 Q88 39 85 45 L84 71 Q84 77 78 78 L16 79 Q11 79 11 73 L10 53 Q10 49 13 47 Z', '#f8ca72', '#b38b64', true],
      ['M12 48 L60 20 Q65 17 69 20 L84 35 Q90 40 81 45 L21 56 Q10 58 12 48 Z', '#ffe3a3', '#b38b64'],
      ['M31 43 a5 3 0 1 0 10 0 a5 3 0 1 0 -10 0 M58 32 a5 3 0 1 0 10 0 a5 3 0 1 0 -10 0 M22 65 a5 4 0 1 0 10 0 a5 4 0 1 0 -10 0 M61 62 a7 5 0 1 0 14 0 a7 5 0 1 0 -14 0 M45 71 a3 2 0 1 0 6 0 a3 2 0 1 0 -6 0', '#eeb875', '#c99963'],
    ],
    [
      ['M46 16 Q49 11 52 16 L62 36 L83 39 Q91 41 85 47 L70 62 L73 83 Q74 91 67 87 L48 77 L29 87 Q22 90 23 83 L27 62 L11 47 Q6 41 14 39 L35 36 Z', '#ded0f5', '#937dae', true],
      ['M39 51 L39 52 M58 51 L58 52 M45 58 Q49 64 53 58', null, '#795f97'],
      ['M24 54 L28 54 M70 54 L74 54', null, '#d78ea9'],
    ],
  ],
  cat: [
    [
      ['M63 45 Q77 24 85 34 Q87 38 82 49 Q87 61 83 66 Q78 72 64 54 Z', '#94c3de', '#678ca5', true],
      ['M13 50 Q25 31 46 32 Q63 33 70 49 Q66 65 44 69 Q26 70 13 55 Q10 52 13 50 Z', '#badbea', '#678ca5', true],
      ['M46 32 Q39 18 51 22 L65 36 M44 68 Q58 80 61 64', '#a6cde2', '#678ca5', true],
      ['M13 50 Q25 31 46 32 Q63 33 70 49 Q66 65 44 69 Q26 70 13 55 Q10 52 13 50 Z', '#badbea', '#678ca5'],
      ['M33 36 Q43 49 35 66 M47 42 Q54 45 48 50 M54 50 Q61 54 54 58 M46 54 Q53 57 47 61', null, '#7199b1'],
      ['M23 48 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0', '#5a758c', '#5a758c'],
    ],
    [
      ['M48 48 C57 48 59 55 66 61 C73 67 76 74 70 79 C64 85 55 78 48 78 C41 78 32 85 26 79 C20 74 23 67 30 61 C37 55 39 48 48 48 Z', '#efb3be', '#b87e90', true],
      [ovalShape(18, 43, 7, 10, -.61), '#efb3be', '#b87e90', true],
      [ovalShape(36, 28, 8, 11, -.20), '#efb3be', '#b87e90', true],
      [ovalShape(60, 28, 8, 11, .20), '#efb3be', '#b87e90', true],
      [ovalShape(78, 43, 7, 10, .61), '#efb3be', '#b87e90', true],
    ],
  ],
  dog: [
    [
      ['M26 37 Q14 35 15 24 Q16 16 24 15 Q33 14 39 27 L66 41 Q73 35 81 40 Q88 45 85 53 Q83 57 78 59 Q82 65 79 71 Q76 79 67 78 Q58 77 56 67 L30 53 Q22 59 15 55 Q8 50 11 43 Q14 37 26 37 Z', '#fae3bc', '#ad876b', true],
      ['M27 30 Q31 32 33 38 M62 66 Q66 72 71 71', null, '#ca9e78'],
    ],
    [
      [ovalShape(48, 23, 8, 8), '#f6d69f', '#b48556', true],
      [ovalShape(48, 69, 10, 13), '#e9b170', '#b48556', true],
      ['M48 25 C60 25 69 33 70 47 Q71 58 77 65 Q79 69 73 72 Q48 77 23 72 Q17 69 19 65 Q25 58 26 47 C27 33 36 25 48 25 Z', '#f8d488', '#b48556', true],
      ['M20 66 Q48 62 76 66 Q79 69 73 72 Q48 77 23 72 Q17 69 20 66 Z', '#ffe5a9', '#b48556'],
      ['M34 50 Q34 37 43 34 M30 55 L29 58', null, '#ffedba'],
    ],
  ],
  christmas: [
    [
      ['M30 80 L32 38 C33 25 43 17 56 18 C70 18 78 28 77 38 L77 42 C77 49 65 49 64 42 L64 38 C64 34 61 31 56 31 C50 31 46 34 45 41 L43 80 Q42 87 35 87 Q29 86 30 80 Z', '#fff1dc', '#ad5e62', true],
      ['M32 42 L45 47 L44 55 L32 50 Z M31 60 L44 65 L43 74 L31 69 Z M39 26 Q42 23 47 20 L53 31 Q47 33 45 38 Z M57 18 Q65 19 69 23 L64 37 Q63 31 55 31 Z M67 42 L77 36 L77 42 Q76 49 69 47 Z', '#d9767b', '#d9767b'],
    ],
    [
      ['M44 72 H55 V86 H44 Z', '#c37d61', '#8f6755', true],
      ['M48 17 Q50 13 53 18 L67 37 Q68 40 65 42 L62 43 L75 58 Q78 62 73 64 L68 65 L82 77 Q85 81 80 83 H18 Q13 82 17 78 L30 65 L25 64 Q21 62 25 58 L38 43 L34 42 Q30 41 33 37 Z', '#75ad92', '#4d7f66', true],
      ['M48 7 Q50 4 52 7 L55 14 L63 15 Q66 16 63 19 L57 24 L58 32 Q58 35 55 34 L50 30 L44 34 Q41 35 41 31 L43 24 L37 19 Q34 16 38 15 L45 14 Z', '#ffe09a', '#c29258', true],
      ['M32 66 Q47 73 68 66 M38 48 Q49 53 62 49', null, '#c0e0b7'],
      [ovalShape(48, 43, 3.6, 3.6), '#ffc2bf', '#b66b70'],
      [ovalShape(62, 58, 3.6, 3.6), '#ffe39f', '#c99b60'],
      [ovalShape(35, 61, 3.6, 3.6), '#ffe39f', '#c99b60'],
      [ovalShape(51, 73, 3.6, 3.6), '#ffc2bf', '#b66b70'],
    ],
  ],
};

function ovalShape(x, y, width, height, tilt = 0) {
  const path = new Path2D();
  path.ellipse(x, y, width, height, tilt, 0, Math.PI * 2);
  return path;
}

function flowerShape() {
  const path = new Path2D();
  const petalStep = Math.PI * 2 / 5;
  const root = 23;
  const ax = root * Math.cos(petalStep / 2);
  const ay = root * Math.sin(petalStep / 2);
  for (let i = 0; i < 5; i++) {
    const angle = i * petalStep - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const point = (x, y) => [48 + x * cos - y * sin, 48 + x * sin + y * cos];
    if (!i) path.moveTo(...point(ax, -ay));
    path.bezierCurveTo(...point(25, -19), ...point(39, -18), ...point(39, 0));
    path.bezierCurveTo(...point(39, 18), ...point(25, 19), ...point(ax, ay));
  }
  path.closePath();
  return path;
}

export function paintMotif(canvas, theme, index, zoom = 1) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / 96, canvas.height / 96);
  ctx.translate(48, 48);
  ctx.scale(zoom, zoom);
  ctx.translate(-48, -48);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [shape, fill, edge, backing] of decorations[theme][index]) {
    const path = typeof shape === 'string' ? new Path2D(shape) : shape;
    if (backing) {
      ctx.strokeStyle = '#fffaf7';
      ctx.lineWidth = 8;
      ctx.stroke(path);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.15;
    ctx.stroke(path);
  }
}
