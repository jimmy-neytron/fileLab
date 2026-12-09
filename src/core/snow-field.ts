/** A bounded, local snow simulation. Coordinates and mass use CSS pixels. */
const CELL = 8;
const MAX_SPRAY = 65;
type Random = () => number;
interface Flake { x: number; y: number; vx: number; vy: number; radius: number; opacity: number; phase: number; mass: number; spray: boolean }
export class SnowField {
  width = 1;
  height = 1;
  maxDepth = 36;
  depths = new Float32Array(1);
  flakes: Flake[] = [];
  private count = 0;
  private age = 0;
  private readonly random: Random;
  constructor(width: number, height: number, random: Random = Math.random) {
    this.random = random;
    this.resize(width, height);
  }
  resize(width: number, height: number) {
    width = Math.max(1, width); height = Math.max(1, height);
    const previous = this.depths, oldWidth = this.width, oldHeight = this.height;
    this.width = width; this.height = height;
    this.maxDepth = Math.min(width <= 600 ? 30 : 48, height * .10);
    this.depths = new Float32Array(Math.max(1, Math.ceil(width / CELL)));
    for (let i = 0; i < this.depths.length; i++) {
      const index = Math.min(previous.length - 1, Math.floor(i * previous.length / this.depths.length));
      this.depths[i] = Math.min(this.maxDepth, previous[index]);
    }
    for (const flake of this.flakes) { flake.x *= width / oldWidth; flake.y *= height / oldHeight; }
    this.count = Math.max(24, Math.min(100, Math.round(width / 15)));
    this.flakes = this.flakes.filter(f => !f.spray).slice(0, this.count);
    while (this.flakes.length < this.count) this.flakes.push(this.newFlake(true));
  }
  private newFlake(scattered = false): Flake {
    const r = this.random;
    const radius = .8 + r() * 1.65;
    return { x: r() * this.width, y: scattered ? r() * this.height : -5 - r() * 30,
      vx: (r() - .5) * 14, vy: 24 + r() * 44, radius, opacity: .32 + r() * .56,
      phase: r() * Math.PI * 2, mass: 35 + radius * 17, spray: false };
  }
  private column(x: number) { return Math.max(0, Math.min(this.depths.length - 1, Math.floor(x / CELL))); }
  depthAt(x: number) { return this.depths[this.column(x)]; }
  private deposit(x: number, mass: number) {
    const center = this.column(x);
    // Spread each landing across adjacent columns to avoid spikes.
    const targets = [[center, .5], [Math.max(0, center - 1), .25], [Math.min(this.depths.length - 1, center + 1), .25]];
    for (const [i, weight] of targets) this.depths[i] = Math.min(this.maxDepth, this.depths[i] + mass * weight / CELL);
  }
  /** Push only snow near the pointer. No click or drag capture is needed. */
  sweep(x: number, y: number, dx: number, dy: number) {
    const speed = Math.hypot(dx, dy);
    if (speed < 1 || y < this.height - this.maxDepth - 26 || x < 0 || x > this.width) return;
    const radius = 33, direction = Math.abs(dx) > 1 ? Math.sign(dx) : 0;
    const strength = Math.min(.72, speed / 70);
    const left = this.column(x - radius), right = this.column(x + radius);
    const moved: { i: number; amount: number }[] = [];
    for (let i = left; i <= right; i++) {
      const distance = Math.abs((i + .5) * CELL - x);
      const depth = this.depths[i];
      if (depth < .05 || y < this.height - depth - 18 || distance >= radius) continue;
      const amount = depth * strength * (1 - distance / radius);
      this.depths[i] -= amount;
      moved.push({ i, amount });
    }
    let sprayCount = this.flakes.length - this.count;
    for (const { i, amount } of moved) {
      const side = direction || (i * CELL < x ? -1 : 1);
      const target = Math.max(0, Math.min(this.depths.length - 1, i + side * (4 + Math.floor(this.random() * 4))));
      const sprayMass = amount > .3 && sprayCount < MAX_SPRAY ? amount * CELL * .24 : 0;
      this.deposit((target + .5) * CELL, amount * CELL - sprayMass);
      if (sprayMass) {
        this.flakes.push({ x: Math.min(this.width - 1, (i + .5) * CELL), y: this.height - this.depths[i] - 3,
          vx: side * (35 + Math.min(110, speed * 2) + this.random() * 35), vy: -35 - this.random() * 55,
          radius: 1 + this.random() * 1.2, opacity: .86, phase: 0, mass: sprayMass, spray: true });
        sprayCount++;
      }
    }
  }
  step(dt: number) {
    dt = Math.max(0, Math.min(.05, dt));
    this.age += dt;
    for (let i = this.flakes.length - 1; i >= 0; i--) {
      const f = this.flakes[i];
      if (f.spray) { f.vy += 240 * dt; f.vx *= Math.exp(-1.4 * dt); }
      f.x += (f.vx + (f.spray ? 0 : Math.sin(this.age * .8 + f.phase) * 11)) * dt;
      f.y += f.vy * dt;
      if (f.spray) {
        if (f.x < 0 || f.x > this.width) { f.x = Math.max(0, Math.min(this.width - 1, f.x)); f.vx *= -.35; }
      } else if (f.x < -4) f.x = this.width + 3;
      else if (f.x > this.width + 4) f.x = -3;
      if (f.vy >= 0 && f.y + f.radius >= this.height - this.depthAt(f.x)) {
        this.deposit(f.x, f.mass);
        if (f.spray) this.flakes.splice(i, 1);
        else this.flakes[i] = this.newFlake();
      }
    }
    // Relax steep slopes while preserving mass. Small ridges remain visible.
    for (let i = 0; i < this.depths.length - 1; i++) {
      const delta = this.depths[i] - this.depths[i + 1];
      if (Math.abs(delta) > 3) {
        const flow = Math.sign(delta) * (Math.abs(delta) - 3) * Math.min(.24, dt * 3);
        this.depths[i] -= flow; this.depths[i + 1] += flow;
      }
    }
  }
  draw(ctx: CanvasRenderingContext2D, dark: boolean) {
    ctx.clearRect(0, 0, this.width, this.height);
    const bottom = this.height;
    ctx.beginPath(); ctx.moveTo(0, bottom);
    ctx.lineTo(0, bottom - this.depths[0]);
    for (let i = 0; i < this.depths.length - 1; i++) {
      const x = Math.min(this.width, (i + .5) * CELL);
      const nextX = Math.min(this.width, (i + 1.5) * CELL);
      const y = bottom - this.depths[i], nextY = bottom - this.depths[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    ctx.lineTo(this.width, bottom - this.depths[this.depths.length - 1]);
    ctx.lineTo(this.width, bottom); ctx.closePath();
    const gradient = ctx.createLinearGradient(0, bottom - this.maxDepth, 0, bottom);
    gradient.addColorStop(0, dark ? 'rgba(248,252,255,.90)' : 'rgba(245,251,255,.97)');
    gradient.addColorStop(1, dark ? 'rgba(171,201,226,.65)' : 'rgba(158,190,221,.70)');
    ctx.fillStyle = gradient; ctx.fill();
    ctx.fillStyle = dark ? '#f2f9ff' : '#719bc7';
    for (const f of this.flakes) {
      ctx.globalAlpha = f.opacity * (dark ? 1 : .78);
      ctx.beginPath(); ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** Canvas lifecycle is independent of Vue and stops when hidden or removed. */
export function mountSnow(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const ctx: CanvasRenderingContext2D = context;
  const field = new SnowField(window.innerWidth, window.innerHeight);
  let frame = 0, last = 0, disposed = false;
  let pointer: { x: number; y: number; time: number } | undefined;
  const draw = () => field.draw(ctx, document.documentElement.dataset.theme === 'dark');
  function resize() {
    field.resize(window.innerWidth, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000 / (field.width * field.height)));
    canvas.width = Math.max(1, Math.round(field.width * dpr));
    canvas.height = Math.max(1, Math.round(field.height * dpr));
    ctx.setTransform(canvas.width / field.width, 0, 0, canvas.height / field.height, 0, 0);
    if (!document.hidden) draw();
  }
  function tick(now: number) {
    if (disposed || document.hidden) { frame = 0; last = 0; return; }
    if (!last) last = now;
    if (now - last >= 30) { field.step((now - last) / 1000); draw(); last = now; }
    frame = requestAnimationFrame(tick);
  }
  function visibility() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0; pointer = undefined;
    if (!document.hidden && !disposed) frame = requestAnimationFrame(tick);
  }
  function move(event: PointerEvent) {
    if (document.hidden || !event.isPrimary) return;
    const { clientX: x, clientY: y } = event;
    const now = performance.now();
    if (pointer && now - pointer.time < 180) field.sweep(x, y, x - pointer.x, y - pointer.y);
    pointer = { x, y, time: now };
  }
  function resetPointer() { pointer = undefined; }
  resize(); visibility();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', move, { passive: true, capture: true });
  window.addEventListener('pointercancel', resetPointer, { passive: true });
  window.addEventListener('blur', resetPointer);
  document.addEventListener('visibilitychange', visibility);
  return () => {
    disposed = true; if (frame) cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointercancel', resetPointer);
    window.removeEventListener('blur', resetPointer);
    document.removeEventListener('visibilitychange', visibility);
    ctx.clearRect(0, 0, field.width, field.height);
  };
}
