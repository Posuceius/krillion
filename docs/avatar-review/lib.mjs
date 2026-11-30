export class C {
  constructor(n) {
    this.n = n;
    this.g = Array.from({ length: n }, () => Array(n).fill('.'));
  }
  clone() {
    const c = new C(this.n);
    c.g = this.g.map((r) => r.slice());
    return c;
  }
  in(x, y) {
    return x >= 0 && y >= 0 && x < this.n && y < this.n;
  }
  get(x, y) {
    return this.in(x, y) ? this.g[y][x] : '.';
  }
  px(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (this.in(x, y)) this.g[y][x] = c;
    return this;
  }
  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
    return this;
  }
  ell(cx, cy, rx, ry, c, test) {
    for (let y = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!test || test(x, y))) this.g[y][x] = c;
      }
    return this;
  }
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
    return this;
  }
  poly(pts, c) {
    for (let y = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++) {
        const px = x + 0.5, py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.g[y][x] = c;
      }
    return this;
  }
  art(x0, y0, rows, map = {}) {
    rows.forEach((r, j) => {
      [...r].forEach((ch, i) => {
        if (ch === '.' || ch === ' ') return;
        this.px(x0 + i, y0 + j, map[ch] ?? ch);
      });
    });
    return this;
  }
  replace(from, to, test) {
    for (let y = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++) if (this.g[y][x] === from && (!test || test(x, y))) this.g[y][x] = to;
    return this;
  }
  outline(c = 'o', diag = false) {
    const add = [];
    for (let y = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++) {
        if (this.g[y][x] !== '.') continue;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        if (diag) nb.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
        if (nb.some(([dx, dy]) => { const v = this.get(x + dx, y + dy); return v !== '.' && v !== c; })) add.push([x, y]);
      }
    for (const [x, y] of add) this.g[y][x] = c;
    return this;
  }
  shade(from, to, dx = 1, dy = 1, edge = ['.', 'o']) {
    const add = [];
    for (let y = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++) {
        if (this.g[y][x] !== from) continue;
        const a = dx ? this.get(x + dx, y) : null;
        const b = dy ? this.get(x, y + dy) : null;
        if ((a !== null && edge.includes(a)) || (b !== null && edge.includes(b))) add.push([x, y]);
      }
    for (const [x, y] of add) this.g[y][x] = to;
    return this;
  }
  flipX() {
    this.g = this.g.map((r) => r.slice().reverse());
    return this;
  }
  shift(dx, dy) {
    const g = Array.from({ length: this.n }, () => Array(this.n).fill('.'));
    for (let y = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++) {
        const nx = x + dx, ny = y + dy;
        if (this.in(nx, ny)) g[ny][nx] = this.g[y][x];
      }
    this.g = g;
    return this;
  }
  rows() {
    return this.g.map((r) => r.join(''));
  }
}

export const sprite = (size, palette, nFrames, draw, opts = {}) => ({
  size,
  hangs: !!opts.hangs,
  trail: opts.trail ?? null,
  palette: { o: '#22152b', ...palette },
  frames: Array.from({ length: nFrames }, (_, i) => {
    const c = new C(size);
    draw(c, i, nFrames);
    return c.rows();
  }),
});
