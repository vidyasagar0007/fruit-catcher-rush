// Shared, decoded artwork. The same sprites appear in the game, menus and collection.
const sprites = new Map();
export function sprite(key) {
  if (!sprites.has(key)) {
    const img = new Image();
    img.src = 'assets/' + key + '.webp';
    sprites.set(key, img);
  }
  return sprites.get(key);
}
export const img = (key, alt = '') => `<img src="assets/${key}.webp" alt="${alt}">`;
const glyphs = {
  help: 'M8 8a4 4 0 1 1 5 4c-1 .4-1 1-1 2m0 4v.1',
  sound: 'M3 9v6h4l5 4V5L7 9H3m13 0q3 3 0 6m3-9q5 6 0 12',
  mute: 'M3 9v6h4l5 4V5L7 9H3m13-1 6 8m0-8-6 8',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6 6 18',
  pause: 'M8 6v12M16 6v12',
  play: 'M5 4Q5 1 8 3L21 11Q22 12 21 13L8 21Q5 23 5 20Z',
  settings: 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 5a7 7 0 1 0 .01 0',
  heart: 'M12 21C-7 9 5 0 12 7 19 0 31 9 12 21Z',
  freeze:
    'M12 2v20M4 7l16 10M4 17 20 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10l3-1-1-3M18 18l-1-3 3-1M4 14l3 1-1 3M18 6l-1 3 3 1',
};
export function icon(key) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[key]}" fill="${['play', 'heart'].includes(key) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${{ play: 1, heart: 1, freeze: 2, sound: 2.7, mute: 2.7, pause: 4.8 }[key] || 3.8}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
export function decorate() {
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  const group = document.querySelector('#floaters');
  for (const [key, x, y, size, angle] of [
    ['watermelon', 16, 39, 14, -23],
    ['banana', 26, 65, 11, 15],
    ['kiwi', 10, 75, 8, 22],
    ['pineapple', 83, 39, 16, 24],
    ['strawberry', 74, 66, 11, -16],
    ['grapes', 91, 73, 8, 20],
  ]) {
    const el = document.createElement('div');
    el.style.cssText = `--x:${x}%;--y:${y}%;--sz:${size}em;--rot:${angle}deg;animation-delay:-${x / 13}s`;
    el.innerHTML = img(key) + '<i></i><i></i>';
    group.append(el);
  }
}
export function drawSprite(ctx, key, x, y, d, rotation = 0) {
  const art = sprite(key);
  if (!art.naturalWidth) return;
  const w = Math.min(d, (d * art.naturalWidth) / art.naturalHeight),
    h = Math.min(d, (d * art.naturalHeight) / art.naturalWidth);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(art, -w / 2, -h / 2, w, h);
  ctx.restore();
}
