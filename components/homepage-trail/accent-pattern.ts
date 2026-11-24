// Animated accent patterns: the card patterns drawn live, ported from the "Accent patterns" generator (the team's artifact): an Ising lattice (Metropolis) under a
// moving noise field for the light leaks, the pulsing cells and the canvas dots, and a small random network (CPPN) over (x, y, r, a slowly turning latent) for
// the colour-shifting squares, the rotated lines and the rotated squares. Each pattern draws its ink on its background, in the generator's colour pairs.
//
// Where an accent picture is in the markup it is marked with which one it is (`data-accent`, ACCENTS below). watchAccents() lays a canvas exactly over each
// marked picture (the same box, transform, opacity, filter and clip, read every frame, so a picture that a version or a trigger moves keeps moving) and draws
// the matching pattern there, live, while it is on screen; the picture itself is hidden. A script that swaps the picture swaps its mark too, and the pattern
// follows. Inside an element marked `data-accent-frame` (a bento whose cards open, close and move: the scroll bento, the morph bento) the pattern is laid over
// the whole frame instead and each card is a window onto it (the canvas covers the picture's card): a card that changes size or place shows more or less of a
// pattern that stays still, never shifting or shaking with it. AccentPainter draws one pattern into any canvas (the 3D gallery's textures use it directly). Under prefers-reduced-motion the patterns hold still.

/* ---------- utilities ---------- */
function mulberry32(a: number): () => number { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gaussR(r: () => number): number { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const smooth = (e0: number, e1: number, x: number): number => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
type RGB = [number, number, number];
const hexToRgb = (h: string): RGB => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const rgba = (c: RGB, a: number): string => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;

function makeNoise(seed: number): (x: number, y: number, z: number) => number {
  const r = mulberry32(seed * 9301 + 49297), p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j]!, p[i]!]; }
  const h = (x: number, y: number, z: number): number => p[(p[(p[x & 255]! + (y & 255)) & 255]! + (z & 255)) & 255]! / 255;
  const f = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);
  const n3 = (x: number, y: number, z: number): number => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = f(x - xi), yf = f(y - yi), zf = f(z - zi);
    const a = lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), xf), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf);
    const b = lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf);
    return lerp(a, b, zf);
  };
  return (x, y, z) => n3(x, y, z) * 0.65 + n3(x * 2.03 + 17.1, y * 2.03 + 3.3, z * 1.7 + 9.2) * 0.35;
}

/* Compositional Pattern Producing Network: a random MLP of (x, y, r, latent) */
function makeCPPN(seed: number, nOut: number): (x: number, y: number, z1: number, z2: number, out: Float32Array) => Float32Array {
  const r = mulberry32(seed * 7919 + 13);
  const sizes = [6, 16, 16, 16, nOut];
  const acts: ((x: number) => number)[] = [Math.tanh, Math.sin, x => Math.exp(-x * x) * 2 - 1, Math.tanh];
  const layers: { nin: number; nout: number; W: Float32Array; B: Float32Array; act: (x: number) => number }[] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const nin = sizes[l]!, nout = sizes[l + 1]!, W = new Float32Array(nin * nout), B = new Float32Array(nout);
    const std = ((l === 0 ? 1.1 : 1.7) / Math.sqrt(nin)) * (l === 0 ? 1.6 : 1);
    for (let i = 0; i < W.length; i++) W[i] = gaussR(r) * std;
    for (let i = 0; i < nout; i++) B[i] = gaussR(r) * 0.3;
    layers.push({ nin, nout, W, B, act: l < acts.length ? acts[l]! : Math.tanh });
  }
  const bufs = sizes.map(s => new Float32Array(s));
  return (x, y, z1, z2, out) => {
    const inp = bufs[0]!; inp[0] = x; inp[1] = y; inp[2] = Math.sqrt(x * x + y * y); inp[3] = z1; inp[4] = z2; inp[5] = 1;
    for (let l = 0; l < layers.length; l++) {
      const L = layers[l]!, a = bufs[l]!, b = bufs[l + 1]!, last = l === layers.length - 1;
      for (let o = 0; o < L.nout; o++) {
        let s = L.B[o]!; const off = o * L.nin;
        for (let i = 0; i < L.nin; i++) s += L.W[off + i]! * a[i]!;
        b[o] = last ? Math.tanh(s) : L.act(s);
      }
    }
    for (let i = 0; i < nOut; i++) out[i] = bufs[bufs.length - 1]![i]!;
    return out;
  };
}

/* ---------- Ising lattice (Metropolis, optional anisotropy + external field) ---------- */
class Ising {
  cols: number; rows: number; N: number; r: () => number; s: Int8Array; v: Float32Array; h: Float32Array;
  constructor(cols: number, rows: number, seed: number) {
    this.cols = cols; this.rows = rows; this.N = cols * rows;
    this.r = mulberry32(seed * 31 + 7);
    this.s = new Int8Array(this.N);
    for (let i = 0; i < this.N; i++) this.s[i] = this.r() < 0.5 ? 1 : -1;
    this.v = new Float32Array(this.N);   // eased display value 0..1
    for (let i = 0; i < this.N; i++) this.v[i] = this.s[i]! > 0 ? 1 : 0;
    this.h = new Float32Array(this.N);
  }
  step(flips: number, T: number, Jx: number, Jy: number): void {
    const { cols, rows, s, h, r } = this;
    for (let k = 0; k < flips; k++) {
      const i = (r() * this.N) | 0, x = i % cols, y = (i / cols) | 0;
      const l = s[y * cols + ((x - 1 + cols) % cols)]!, rt = s[y * cols + ((x + 1) % cols)]!;
      const u = s[((y - 1 + rows) % rows) * cols + x]!, d = s[((y + 1) % rows) * cols + x]!;
      const dE = 2 * s[i]! * (Jx * (l + rt) + Jy * (u + d) + h[i]!);
      if (dE <= 0 || r() < Math.exp(-dE / T)) s[i] = -s[i]! as 1 | -1;
    }
  }
  settle(): void { for (let i = 0; i < this.N; i++) this.v[i] = this.s[i]! > 0 ? 1 : 0; }
  ease(k: number): void { for (let i = 0; i < this.N; i++) { const t = this.s[i]! > 0 ? 1 : 0; this.v[i]! += (t - this.v[i]!) * k; } }
}

/* ---------- Patterns ---------- */
// st.W, st.H: the area the pattern is laid out over (its lattice); st.cx, st.cy, st.span: the centre and size the networks' field is laid out by (fixed for
// the pattern's life, so the field never moves); st.vx, st.vy, st.vw, st.vh: the part being drawn, so a box that grows or moves within the area keeps the
// same pattern under it
type St = {
  W: number; H: number; vx: number; vy: number; vw: number; vh: number; cx: number; cy: number; span: number; cell: number; seed: number; speed: number; contrast: number; zoom: number; temp: number; ink: RGB; t: number;
  cols?: number; rows?: number; ising?: Ising; noise?: (x: number, y: number, z: number) => number; nf?: Float32Array; mask?: Float32Array;
  net?: (x: number, y: number, z1: number, z2: number, out: Float32Array) => Float32Array; out?: Float32Array;
};
type Pattern = { cell: number; temp?: number; init(st: St): void; update(st: St, dt: number, t: number): void; draw(ctx: CanvasRenderingContext2D, st: St): void };
const latent = (st: St): [number, number] => { const t = st.t * 0.18; return [Math.sin(t) * 0.9, Math.cos(t * 0.83) * 0.9]; };
const fieldScale = (st: St): number => 2.4 / (st.span * st.zoom);
// the cells under the part being drawn: [x0, x1) by [y0, y1), within the lattice when there is one
const cellsIn = (st: St): { x0: number; x1: number; y0: number; y1: number } => {
  const c = st.cell, maxX = st.cols ?? Infinity, maxY = st.rows ?? Infinity;
  return { x0: Math.max(0, Math.floor(st.vx / c)), x1: Math.min(maxX, Math.ceil((st.vx + st.vw) / c) + 1), y0: Math.max(0, Math.floor(st.vy / c)), y1: Math.min(maxY, Math.ceil((st.vy + st.vh) / c) + 1) };
};

const PATTERNS: Record<PatternName, Pattern> = {
  canvas: {
    cell: 12, temp: 1.2,
    init(st) {
      st.cols = Math.ceil(st.W / st.cell) + 1; st.rows = Math.ceil(st.H / st.cell) + 1;
      st.ising = new Ising(st.cols, st.rows, st.seed); st.noise = makeNoise(st.seed + 5); st.nf = new Float32Array(st.cols * st.rows);
      this.update(st, 0, 0);
      for (let i = 0; i < 30; i++) st.ising.step(st.ising.N, st.temp, 1, 1);
      st.ising.settle();
    },
    update(st, dt, t) {
      const { cols, rows } = st as Required<St>, z = st.zoom, h = st.ising!.h, sc = 12 / st.cell;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const n = st.noise!(x * 0.03 / (z * sc), y * 0.03 / (z * sc), t * 0.04); h[y * cols + x] = (n - 0.34) * 2.6; st.nf![y * cols + x] = n; }
      if (!dt) return;
      st.ising!.step(Math.round(st.ising!.N * 0.05 * st.speed * dt * 60), st.temp, 1, 1);
      st.ising!.ease(1 - Math.pow(0.9, dt * 60 * Math.max(st.speed, 0.05)));
    },
    draw(ctx, st) {
      const { cell, ink } = st, cols = st.cols!, v = st.ising!.v, k = st.contrast;
      const s = Math.max(1, Math.round(cell / 6)), off = Math.round((cell - s) / 2);
      const { x0, x1, y0, y1 } = cellsIn(st);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const a = v[y * cols + x]!, px = Math.round(x * cell) + off, py = Math.round(y * cell) + off, n = st.nf![y * cols + x]!;
        const dark = smooth(0.5, 1, a) * lerp(0.55, 1, smooth(0.3, 0.6, n)), light = smooth(0.5, 1, 1 - a) * lerp(0.4, 1, smooth(0.36, 0.2, n));
        if (dark > 0.01) { ctx.fillStyle = rgba(ink, clamp(dark * k, 0, 1)); ctx.fillRect(px, py, s, s); }
        else if (light > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(light * 0.9 * k, 0, 1).toFixed(3)})`; ctx.fillRect(px, py, s, s); }
      }
    },
  },
  leaks: {
    cell: 23, temp: 1.0,
    init(st) {
      st.cols = Math.ceil(st.W / st.cell) + 1; st.rows = Math.ceil(st.H / st.cell) + 1;
      st.ising = new Ising(st.cols, st.rows, st.seed); st.noise = makeNoise(st.seed);
      this.update(st, 0, 0);
      for (let i = 0; i < 40; i++) st.ising.step(st.ising.N, st.temp, 0.12, 1.6);
      st.ising.settle();
    },
    update(st, dt, t) {
      const { cols, rows } = st as Required<St>, h = st.ising!.h, z = st.zoom;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) h[y * cols + x] = (st.noise!(x * 0.09 / z, y * 0.11 / z, t * 0.05) - 0.47) * 3.4;
      if (!dt) return;
      st.ising!.step(Math.round(st.ising!.N * 0.06 * st.speed * dt * 60), st.temp, 0.12, 1.6);
      st.ising!.ease(1 - Math.pow(0.88, dt * 60 * Math.max(st.speed, 0.05)));
    },
    draw(ctx, st) {
      const { cell, ink } = st, cols = st.cols!, v = st.ising!.v, k = st.contrast;
      const hair = Math.max(1, cell / 23), bar = Math.max(2, cell * 0.18), { x0, x1, y0, y1 } = cellsIn(st);
      for (let x = x0; x < x1; x++) {
        const cx = Math.round(x * cell + cell * 0.5);
        ctx.fillStyle = rgba(ink, 0.13 * k);
        ctx.fillRect(cx - hair / 2, st.vy, hair, st.vh);
        const shade = 0.34 + 0.22 * st.noise!(x * 0.37, 3.1, 7.3);
        for (let y = y0; y < y1; y++) {
          const a = v[y * cols + x]!; if (a < 0.02) continue;
          const y0 = Math.round(y * cell), y1 = Math.round((y + 1) * cell);
          ctx.fillStyle = rgba(ink, clamp(a * shade * k, 0, 1));
          ctx.fillRect(cx - bar / 2, y0, bar, y1 - y0);
        }
      }
    },
  },
  pulse: {
    cell: 21, temp: 2.3,
    init(st) {
      st.cols = Math.ceil(st.W / st.cell) + 1; st.rows = Math.ceil(st.H / st.cell) + 1;
      st.ising = new Ising(st.cols, st.rows, st.seed); st.noise = makeNoise(st.seed + 3); st.mask = new Float32Array(st.cols * st.rows);
      this.update(st, 0, 0);
      for (let i = 0; i < 10; i++) st.ising.step(st.ising.N, st.temp, 1, 1);
    },
    update(st, dt, t) {
      const { cols, rows } = st as Required<St>, z = st.zoom;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        st.mask![y * cols + x] = smooth(0.4, 0.6, st.noise!(x * 0.07 / z, y * 0.07 / z, t * 0.06));
        st.ising!.h[y * cols + x] = 0.15 * Math.sin(t * 1.6 + x * 0.25 + y * 0.18);
      }
      if (!dt) return;
      st.ising!.step(Math.round(st.ising!.N * 0.08 * st.speed * dt * 60), st.temp, 1, 1);
      st.ising!.ease(1 - Math.pow(0.9, dt * 60 * Math.max(st.speed, 0.05)));
    },
    draw(ctx, st) {
      const { cell, ink } = st, cols = st.cols!, v = st.ising!.v, k = st.contrast;
      const rmax = cell * 0.17, rmin = cell * 0.045, { x0, x1, y0, y1 } = cellsIn(st);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * cols + x, m = st.mask![i]!; if (m < 0.03) continue;
        const a = v[i]!, rad = (rmin + (rmax - rmin) * a) * (0.35 + 0.65 * m);
        ctx.fillStyle = rgba(ink, clamp((0.18 + 0.5 * a) * m * k, 0, 1));
        ctx.beginPath(); ctx.arc(x * cell + cell * 0.5, y * cell + cell * 0.5, rad, 0, Math.PI * 2); ctx.fill();
      }
    },
  },
  colorsq: {
    cell: 20,
    init(st) { st.net = makeCPPN(st.seed, 2); st.out = new Float32Array(2); },
    update() {},
    draw(ctx, st) {
      const { cell, ink } = st, k = st.contrast, o = st.out!, z = latent(st);
      const s = Math.max(2, Math.round(cell * 0.3)), sc = fieldScale(st), { x0, x1, y0, y1 } = cellsIn(st);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const cx = x * cell + cell * 0.5, cy = y * cell + cell * 0.5;
        st.net!((cx - st.cx) * sc, (cy - st.cy) * sc, z[0], z[1], o);
        let v = (o[0]! + 1) / 2; v = Math.round(smooth(0.15, 0.85, v) * 4) / 4;   // posterised tone levels
        const a = lerp(0.06, 0.72, v) * smooth(-0.85, -0.2, o[1]! * 0.9 + 0.4);
        if (a < 0.015) continue;
        ctx.fillStyle = rgba(ink, clamp(a * k, 0, 1));
        ctx.fillRect(Math.round(cx - s / 2), Math.round(cy - s / 2), s, s);
      }
    },
  },
  lines: {
    cell: 22,
    init(st) { st.net = makeCPPN(st.seed + 11, 2); st.out = new Float32Array(2); },
    update() {},
    draw(ctx, st) {
      const { cell, ink } = st, k = st.contrast, o = st.out!, z = latent(st);
      const len = cell * 0.5, sc = fieldScale(st) * 0.55, { x0, x1, y0, y1 } = cellsIn(st);
      ctx.lineWidth = Math.max(1, cell / 18); ctx.lineCap = 'round';
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const cx = x * cell + cell * 0.5, cy = y * cell + cell * 0.5;
        st.net!((cx - st.cx) * sc, (cy - st.cy) * sc, z[0], z[1], o);
        const a = smooth(-0.9, 0.5, o[1]!) * 0.6; if (a < 0.015) continue;
        const ang = o[0]! * Math.PI * 0.9, dx = (Math.cos(ang) * len) / 2, dy = (Math.sin(ang) * len) / 2;
        ctx.strokeStyle = rgba(ink, clamp(a * k, 0, 1));
        ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
      }
    },
  },
  rotsq: {
    cell: 17,
    init(st) { st.net = makeCPPN(st.seed + 23, 3); st.out = new Float32Array(3); },
    update() {},
    draw(ctx, st) {
      const { cell, ink } = st, k = st.contrast, o = st.out!, z = latent(st);
      const size = cell * 0.38, sc = fieldScale(st), { x0, x1, y0, y1 } = cellsIn(st), cols = Math.max(0, x1 - x0), rows = Math.max(0, y1 - y0);
      const n = cols * rows, A = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n);
      if (!n) return;
      for (let i = 0; i < n; i++) { const x = x0 + (i % cols), y = y0 + ((i / cols) | 0); st.net!((x * cell + cell * 0.5 - st.cx) * sc, (y * cell + cell * 0.5 - st.cy) * sc, z[0], z[1], o); A[i] = o[0]!; B[i] = o[1]!; C[i] = o[2]!; }
      const med = Float32Array.from(A).sort()[n >> 1]!;   // adaptive threshold: about half squares, half lines
      for (let i = 0; i < n; i++) {
        const x = x0 + (i % cols), y = y0 + ((i / cols) | 0), cx = x * cell + cell * 0.5, cy = y * cell + cell * 0.5;
        const sq = smooth(med - 0.12, med + 0.12, A[i]!);   // 1 = square, 0 = thin rotated line
        const w = lerp(Math.max(1, cell / 15), size, sq), h = lerp(size * 1.4, size, sq), ang = B[i]! * Math.PI * (1 - sq);
        const a = lerp(0.5, 0.8, sq) * lerp(0.6, 1, (C[i]! + 1) / 2);
        ctx.fillStyle = rgba(ink, clamp(a * k, 0, 1));
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
      }
    },
  },
};
export type PatternName = 'canvas' | 'leaks' | 'pulse' | 'colorsq' | 'lines' | 'rotsq';
export type Accent = { pattern: PatternName; bg: string; ink: string };

// the generator's colour pairs: a background and the ink drawn on it
const INK: Record<string, string> = { '#f5f4f2': '#bcbcba', '#f57853': '#cc4343', '#d6de65': '#b5c427', '#544ba3': '#8c97f1', '#8c97f1': '#544ba3', '#92c482': '#2e7560', '#2e7560': '#92c482', '#cb7ed7': '#5d386b', '#5d386b': '#cb7ed7' };
/** The project's accent pictures, each as the live pattern closest to it: the striped ones are light leaks, the soft fields of square dots colour-shifting
 *  squares, the clusters of round dots pulsing cells; each in its picture's colour, with the generator's ink for it. */
export const ACCENTS: Record<string, Accent> = {
  '1': { pattern: 'colorsq', bg: '#544ba3', ink: INK['#544ba3']! },
  '2': { pattern: 'colorsq', bg: '#f57853', ink: INK['#f57853']! },
  '3': { pattern: 'colorsq', bg: '#8c97f1', ink: INK['#8c97f1']! },
  '4': { pattern: 'colorsq', bg: '#2e7560', ink: INK['#2e7560']! },
  '5': { pattern: 'leaks', bg: '#f57853', ink: INK['#f57853']! },
  '6': { pattern: 'pulse', bg: '#d6de65', ink: '#f2852c' },   // (its dots are orange: the generator's other ink for chartreuse)
  '7': { pattern: 'pulse', bg: '#5d386b', ink: INK['#5d386b']! },
  '8': { pattern: 'leaks', bg: '#92c482', ink: INK['#92c482']! },
  green: { pattern: 'leaks', bg: '#2e7560', ink: INK['#2e7560']! },
  orange: { pattern: 'leaks', bg: '#f57853', ink: INK['#f57853']! },
  yellow: { pattern: 'leaks', bg: '#d6de65', ink: INK['#d6de65']! },
};
/** A striped pattern tile of a colour (the 3D gallery's): light leaks on it, in the generator's ink for it (or the colour darkened when it has none). */
export function accentForTint(tint: string): Accent {
  const bg = tint.toLowerCase();
  const ink = INK[bg] ?? `#${[1, 3, 5].map(n => Math.max(0, parseInt(bg.slice(n, n + 2), 16) - 51).toString(16).padStart(2, '0')).join('')}`;
  return { pattern: 'leaks', bg, ink };
}

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One live pattern: laid out over an area (grown when a bigger box asks for it), stepped in time and drawn into a box of any size from its top left. */
export class AccentPainter {
  accent: Accent;
  private st: St | null = null;
  private seed: number;
  private t = 0;
  constructor(accent: Accent, seed = 7) { this.accent = accent; this.seed = seed; }
  // the area the pattern is laid out over: at least the window (or the frame), with room around it, so a box that grows or moves (a cell opening, a card
  // filling the window, a card pushed aside) keeps its pattern; laid out again, larger, only if a box goes past it
  private ensure(right: number, bottom: number, centre: { x: number; y: number; span: number }): St {
    const P = PATTERNS[this.accent.pattern];
    if (this.st && right <= this.st.W && bottom <= this.st.H) return this.st;
    const win = Math.max(typeof innerWidth === 'number' ? innerWidth : 0, typeof innerHeight === 'number' ? innerHeight : 0);
    const W = Math.ceil(Math.max(right, this.st?.W ?? 0, win) * 1.25), H = Math.ceil(Math.max(bottom, this.st?.H ?? 0, win) * 1.25);
    const field = this.st ? { x: this.st.cx, y: this.st.cy, span: this.st.span } : centre;   // (the networks' field keeps its place for the pattern's life)
    const st: St = { W, H, vx: 0, vy: 0, vw: 0, vh: 0, cx: field.x, cy: field.y, span: field.span, cell: P.cell, seed: this.seed, speed: 1, contrast: 1, zoom: 1, temp: P.temp ?? 1, ink: hexToRgb(this.accent.ink), t: this.t };
    P.init(st);
    this.st = st;
    return st;
  }
  /** Moves the pattern on by dt seconds (nothing under reduced motion). */
  step(dt: number): void {
    if (!this.st || reduced()) return;
    this.t += dt; this.st.t = this.t;
    PATTERNS[this.accent.pattern].update(this.st, dt, this.t);
  }
  /** Draws it into ctx over a box w by h (in the context's units), its background first: the pattern from its top left, or, with `at`, the part of a
   *  frame (frameW by frameH) that the box covers when its top left is at (x, y) in the frame, so boxes anywhere in the frame show one still pattern. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, at?: { x: number; y: number; frameW: number; frameH: number }, offset = 0): void {
    // (in a frame, the pattern's area starts a margin above and left of the frame, so a box pushed a little past its edge still has pattern under it)
    const margin = at ? Math.max(at.frameW, at.frameH) * 0.3 : 0, x = (at?.x ?? 0) + margin, y = (at?.y ?? 0) + margin;
    const centre = at ? { x: margin + at.frameW / 2, y: margin + at.frameH / 2, span: Math.min(at.frameW, at.frameH) } : { x: w / 2, y: h / 2, span: Math.min(w, h) };
    const st = this.ensure(x + w, y + h, centre);
    st.vx = x; st.vy = y; st.vw = w; st.vh = h;
    ctx.save();
    ctx.translate(-x - offset, -y - offset);   // (`offset`: the box starts that far before the context's origin)
    ctx.fillStyle = this.accent.bg; ctx.fillRect(x, y, w, h);
    PATTERNS[this.accent.pattern].draw(ctx, st);
    ctx.restore();
  }
}

/* ---------- the overlay on each marked picture ---------- */
type Tracked = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; painter: AccentPainter; key: string; visible: boolean };
const tracked = new Map<HTMLImageElement, Tracked>();
let started = false, frame = 0, last = 0, scanTimer = 0, seedCount = 0;
let io: IntersectionObserver | null = null;
const COPIED = ['transform', 'transformOrigin', 'opacity', 'filter', 'clipPath', 'borderRadius', 'zIndex'] as const;

function track(img: HTMLImageElement): void {
  const key = img.dataset.accent ?? '';
  const accent = ACCENTS[key];
  if (!accent) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'accent-pattern';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;margin:0;padding:0;border:0;pointer-events:none;display:block';
  img.after(canvas);
  img.style.visibility = 'hidden';
  tracked.set(img, { canvas, ctx: canvas.getContext('2d')!, painter: new AccentPainter(accent, 7 + 13 * seedCount++), key, visible: true });
  io?.observe(img);
}

function scan(): void {
  scanTimer = 0;
  document.querySelectorAll<HTMLImageElement>('img[data-accent]').forEach(img => { if (!tracked.has(img)) track(img); });
}

function loop(now: number): void {
  frame = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (const [img, t] of tracked) {
    if (!img.isConnected) { t.canvas.remove(); io?.unobserve(img); tracked.delete(img); continue; }
    if (!t.canvas.isConnected || t.canvas.previousElementSibling !== img) img.after(t.canvas);
    const key = img.dataset.accent ?? '';
    if (key !== t.key && ACCENTS[key]) { t.key = key; t.painter = new AccentPainter(ACCENTS[key]!, 7 + 13 * seedCount++); }
    if (!t.visible) continue;
    // in a frame: the card is a mask over the frame's pattern. The canvas covers the card on the screen's own pixel grid (its edges on whole device pixels, a
    // canvas pixel for each screen pixel, never stretched), and the pattern is drawn at its place in the frame: a point of the pattern lands on the same screen
    // pixel whatever the card does, so a card that grows, shrinks or slides shows more or less of a pattern that stays exactly still
    const frameEl = img.closest<HTMLElement>('[data-accent-frame]'), card = img.parentElement;
    if (frameEl && card) {
      const cr = card.getBoundingClientRect(), fr = frameEl.getBoundingClientRect(), zoom = fr.width / (frameEl.offsetWidth || 1) || 1;
      const w = cr.width / zoom, h = cr.height / zoom, s = t.canvas.style;
      if (w < 1 || h < 1) { s.display = 'none'; continue; }
      const cs = getComputedStyle(img);
      // the device pixels the card covers (whole ones, a little past its fractional edges; the card clips the rest)
      const dx0 = Math.floor(cr.left * dpr), dy0 = Math.floor(cr.top * dpr), pw = Math.max(1, Math.ceil(cr.right * dpr) - dx0), ph = Math.max(1, Math.ceil(cr.bottom * dpr) - dy0);
      const cardBorder = { x: card.clientLeft, y: card.clientTop };   // (the canvas is placed from the card's padding box)
      s.display = 'block'; s.transform = 'none'; s.borderRadius = '0';
      s.left = `${(dx0 / dpr - cr.left) / zoom - cardBorder.x}px`; s.top = `${(dy0 / dpr - cr.top) / zoom - cardBorder.y}px`;
      s.width = `${pw / dpr / zoom}px`; s.height = `${ph / dpr / zoom}px`;
      s.opacity = cs.opacity; s.filter = cs.filter; s.zIndex = cs.zIndex;
      if (parseFloat(cs.opacity) < 0.005) continue;
      if (t.canvas.width !== pw || t.canvas.height !== ph) { t.canvas.width = pw; t.canvas.height = ph; }
      t.painter.step(dt);
      // a pattern unit (a frame px) is dpr * zoom device px; the card's top left is at (cr.left * dpr - dx0, cr.top * dpr - dy0) on the canvas
      const k = dpr * zoom;
      t.ctx.setTransform(k, 0, 0, k, cr.left * dpr - dx0, cr.top * dpr - dy0);
      const pad = 2 / k;   // (the pattern a hair past the card's edges, under the whole-pixel border of the canvas)
      t.painter.draw(t.ctx, w + 2 * pad, h + 2 * pad, { x: (cr.left - fr.left) / zoom - pad, y: (cr.top - fr.top) / zoom - pad, frameW: frameEl.offsetWidth, frameH: frameEl.offsetHeight }, pad);
      continue;
    }
    const w = img.offsetWidth, h = img.offsetHeight;
    if (w < 1 || h < 1) { t.canvas.style.display = 'none'; continue; }
    const cs = getComputedStyle(img), s = t.canvas.style;
    s.display = 'block';
    s.left = `${img.offsetLeft}px`; s.top = `${img.offsetTop}px`; s.width = `${w}px`; s.height = `${h}px`;
    for (const p of COPIED) s[p] = cs[p];
    if (parseFloat(cs.opacity) < 0.005) continue;   // (not seen: not drawn)
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (t.canvas.width !== pw || t.canvas.height !== ph) { t.canvas.width = pw; t.canvas.height = ph; }
    t.painter.step(dt);
    t.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    t.painter.draw(t.ctx, w, h);
  }
}

/** Draws the live accent patterns over every picture marked `data-accent`, from now on (pictures added later are found too). Safe to call more than once. */
export function watchAccents(): void {
  if (started || typeof document === 'undefined' || typeof requestAnimationFrame !== 'function') return;   // (the unit tests load every component in Node)
  started = true;
  if (typeof IntersectionObserver === 'function') io = new IntersectionObserver(entries => { for (const e of entries) { const t = tracked.get(e.target as HTMLImageElement); if (t) t.visible = e.isIntersecting; } }, { rootMargin: '200px' });
  new MutationObserver(() => { if (!scanTimer) scanTimer = window.setTimeout(scan, 50); }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
  frame = requestAnimationFrame(loop);
  void frame;
}
