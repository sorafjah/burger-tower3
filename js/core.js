// ゲームの仕組み（画面なしでも動く）。ぐらつき＝タワー全体のかたむき（ほうきを手に立てる計算）＋つなぎ目ごとのばね
export const KINDS = {
  patty:   { shape: 'cyl', r: 0.56, h: 0.27, m: 1.1 },
  cheese:  { shape: 'box', w: 1.10, d: 1.10, h: 0.08, m: 0.5 },
  lettuce: { shape: 'cyl', r: 0.66, h: 0.14, m: 0.4 },
  tomato:  { shape: 'cyl', r: 0.50, h: 0.17, m: 0.6 },
  egg:     { shape: 'cyl', r: 0.56, h: 0.14, m: 0.6 },
  bacon:   { shape: 'box', w: 1.15, d: 0.50, h: 0.09, m: 0.5 },
  onion:   { shape: 'cyl', r: 0.46, h: 0.11, m: 0.4 },
  bun:     { shape: 'cyl', r: 0.62, h: 0.30, m: 1 },
  topbun:  { shape: 'cyl', r: 0.62, h: 0.42, m: 0.7 },
  skewer:  { shape: 'cyl', r: 0.12, h: 1.6, m: 0.3 },
};
export const CFG = {
  range: 2.9, maxSpeed: 7, accel: 26, follow: 13,
  spawnH: 3.5, cm: 30, skewerEvery: 10, perfect: 0.13,
  B: 0.105,            // バンズを動かした時に、かたむきが変わる強さ
  help: 2.1,           // 立て直す向きの時の後押し
  hurt: 0.62,          // かたむきを悪くする向きの時の手かげん
  capOut: 0.2,         // 限界をこえた後、たおれていく速さの上限（小さいほど、ねばる）
  jointW: 15, jointZ: 0.2,
};
const BAG = ['patty', 'cheese', 'lettuce', 'tomato', 'egg', 'bacon', 'onion', 'patty', 'lettuce'];
export const halfW = k => k.shape === 'cyl' ? k.r : Math.min(k.w, 1.1) / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createGame(rand = Math.random) {
  const g = { state: 'ready', ease: 0, events: [] };
  g.reset = ease => {
    Object.assign(g, { state: 'ready', ease, pieces: [], falling: null, missed: 0, x: 0, v: 0, a: 0, tx: 0, th: 0, om: 0,
      base: 0, bag: [], t: 0, wait: 0.25, streak: 0, perfects: 0, warned: false, peak: 0, danger: 0, thc: 0.3, skewers: 0, needSkewer: false, height: KINDS.bun.h });
    g.events.length = 0; next(); g.falling.hover = true; g.falling.y = 2.35; g.falling.x = 0.35 * (rand() < 0.5 ? -1 : 1); fk();
  };
  function kindKey() {
    if (!g.bag.length) { g.bag = BAG.slice(); for (let i = g.bag.length - 1; i > 0; i--) { const r = Math.floor(rand() * (i + 1)); [g.bag[i], g.bag[r]] = [g.bag[r], g.bag[i]]; } }
    if (!g.pieces.length) { const i = g.bag.indexOf('patty'); if (i >= 0) return g.bag.splice(i, 1)[0]; }
    return g.bag.pop();
  }
  const N = () => g.pieces.length, act = () => g.pieces.length - g.base;
  function top() {
    if (!N()) return { x: g.x, y: KINDS.bun.h, a: 0, r: KINDS.bun.r };
    const p = g.pieces[N() - 1]; return { x: p.tx, y: p.ty, a: p.a, r: halfW(p.kind) };
  }
  g.top = top;
  // 下から順に位置を決める
  function fk() {
    let x = g.x, y = KINDS.bun.h, a = 0;
    for (const p of g.pieces) {
      const c = Math.cos(a), s = Math.sin(a); x += p.off * c; y -= p.off * s;
      a += p.L; p.a = a;
      const s2 = Math.sin(a), c2 = Math.cos(a);
      p.x = x + s2 * p.kind.h / 2; p.y = y + c2 * p.kind.h / 2;
      x += s2 * p.kind.h; y += c2 * p.kind.h; p.tx = x; p.ty = y;
    }
  }
  function next() {
    const t = top(), n = N(), skew = g.needSkewer, key = skew ? 'skewer' : kindKey();
    // はじめの3個はほぼ真上。あとは少しずつ左右に広がる
    const reach = skew ? 0.7 : n < 3 ? [0, 0.35, 0.6][n] : Math.min(1.9, 0.75 + n * 0.05) * (1 - 0.25 * g.ease);
    let dir = rand() < 0.5 ? -1 : 1;
    if (Math.abs(g.th) > g.thc * 0.4 && rand() < 0.8) dir = Math.sign(g.th);   // かたむいた方に出す＝取りに行くと立て直せる
    if (Math.abs(g.x) > 1.5 && rand() < 0.85) dir = -Math.sign(g.x);
    const x = clamp(t.x + dir * reach * (0.45 + 0.55 * rand()), -2.6, 2.6);
    g.falling = { key, kind: KINDS[key], x, y: t.y + CFG.spawnH, spin: rand() * 6.28, spd: (skew ? 1.9 : Math.min(3.1, 1.75 + n * 0.028)) * (1 - 0.14 * g.ease) };
    g.events.push({ type: 'spawn', key });
  }
  g.start = () => { if (g.state === 'ready') { g.state = 'play'; g.falling.hover = false; } };
  function land(f, dx) {
    if (f.key === 'skewer') {   // くし：下を全部かためて、まっすぐにする
      g.needSkewer = false; g.skewers++; g.base = N(); g.th = 0; g.om = 0; g.warned = false; g.peak = 0;
      let sum = 0; for (const p of g.pieces) { p.fix = true; sum += p.off; }
      for (const p of g.pieces) p.offT = p.off * 0.35;
      g.events.push({ type: 'skewer', n: g.skewers }); return;
    }
    const t = top(), lim = t.r * 0.9, perfect = Math.abs(dx) <= CFG.perfect * (1 + 0.5 * g.ease);
    const off = perfect ? dx * 0.3 : clamp(dx, -lim, lim) * (0.72 - 0.2 * g.ease);
    const p = { key: f.key, kind: f.kind, off, L: 0, V: 0, spin: f.spin, age: 0 };
    g.pieces.push(p); g.height += f.kind.h;
    const n = act(), nd = clamp(dx / t.r, -1.2, 1.2), hard = 0.85 + 0.075 * N();
    if (perfect) { g.streak++; g.perfects++; g.om *= 0.45; g.th *= 0.85; }
    else { g.streak = 0; g.om += nd * (0.17 + 0.03 * Math.min(10, n + 2 * g.skewers)) * (0.6 + 0.5 * f.kind.m) * hard * (1 - 0.35 * g.ease); }
    // のった所の近くは、ぷるんとゆれる
    for (let i = Math.max(g.base, N() - 6); i < N(); i++) g.pieces[i].V += (nd * 0.5 + (rand() - 0.5) * 0.5) * (perfect ? 0.4 : 1);
    if (N() % CFG.skewerEvery === 0) g.needSkewer = true;
    fk(); g.events.push({ type: 'land', key: f.key, perfect, streak: g.streak, x: p.tx, y: p.ty, dx });
  }
  function tower(h) {
    const n = act(), tot = N(), e = g.ease;
    let com = 0, m = 0, x = 0, H = 0.3;
    for (let i = g.base; i < N(); i++) { const p = g.pieces[i]; x += p.off; com += x * p.kind.m; m += p.kind.m; H += p.kind.h; }
    const s = (10.5 - 0.55 * Math.min(n + 2.5 * g.skewers, 13)) / (1 + 0.02 * tot) * (1 + 0.4 * e);   // 高いほど、ふんばりが弱い
    const thc = g.thc = Math.min(0.5, 0.24 + 0.028 * n);
    if (!n) { g.th *= 1 - 5 * h; g.om *= 1 - 8 * h; g.danger = 0; }
    else {
      const lim = thc * Math.min(0.37, 0.2 + 0.006 * tot), bias = clamp(0.62 * com / m / Math.max(H, 0.7), -lim, lim) * (1 - 0.35 * e);
      const r = g.th / thc;
      let acc = s * bias - s * g.th * (1 - Math.min(r * r, 2.2)) - 2 * (0.13 + 0.07 * e) * Math.sqrt(s) * g.om;
      const lev = Math.min(1.35, 0.3 + n * 0.07 + tot * 0.012);
      let push = -CFG.B * lev * g.a;
      push *= push * g.th < 0 ? 1 + (CFG.help - 1) * clamp(Math.abs(r) - 0.3, 0, 1) + 0.35 * e : CFG.hurt * (1 - 0.35 * e);
      acc += push; g.om += acc * h;
      if (Math.abs(r) > 1 && g.om * g.th > 0) { const cap = CFG.capOut * (1 + 0.006 * tot) * (1 - 0.3 * e); if (Math.abs(g.om) > cap) g.om += (Math.sign(g.om) * cap - g.om) * Math.min(1, 9 * h); }
      g.th += g.om * h; g.danger = Math.abs(g.th) / thc;
    }
    const w0 = CFG.jointW * CFG.jointW, cw = 2 * CFG.jointZ * CFG.jointW;
    for (let i = 0; i < N(); i++) {
      const p = g.pieces[i]; p.age += h;
      if (p.fix) { p.L += -p.L * Math.min(1, 10 * h); p.V = 0; p.off += (p.offT - p.off) * Math.min(1, 6 * h); continue; }
      p.V += (w0 * (g.th / n - p.L) - cw * p.V) * h; p.L += p.V * h;
    }
    fk();
    if (n && g.danger > 0.8 && !g.warned) { g.warned = true; g.events.push({ type: 'warn' }); }
    g.peak = Math.max(g.peak, g.danger);
    if (g.warned && g.danger < 0.5) { if (g.peak > 1) g.events.push({ type: 'save' }); g.warned = false; g.peak = 0; }
    if (tot < 4 && g.danger > 0.9) { g.th = Math.sign(g.th) * thc * 0.9; if (g.om * g.th > 0) g.om = 0; g.danger = 0.9; }
    if (n && g.danger > 1.75) { g.state = 'crash'; g.events.push({ type: 'crash', dir: Math.sign(g.th) }); }
  }
  g.step = dt => {
    if (!(dt > 0) || (g.state !== 'play' && g.state !== 'ready')) return;
    const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)), h = dt / n;
    for (let i = 0; i < n && g.state !== 'crash'; i++) {
      const want = clamp((clamp(g.tx, -CFG.range, CFG.range) - g.x) * CFG.follow, -CFG.maxSpeed, CFG.maxSpeed);
      const nv = g.v + clamp(want - g.v, -CFG.accel * h, CFG.accel * h);
      g.a = (nv - g.v) / h; g.v = nv; g.x += nv * h;
      tower(h);
    }
    if (g.state !== 'play') { if (g.falling && g.falling.hover) g.falling.spin += dt; return; }
    g.t += dt;
    const f = g.falling;
    if (!f) { if ((g.wait -= dt) <= 0) next(); return; }
    f.y -= f.spd * dt * (g.danger > 1 ? 0.6 : 1); f.spin += dt * 1.1;
    const t = top(), low = f.y - f.kind.h / 2;
    if (low <= t.y) {
      const dx = f.x - t.x, w = f.key === 'skewer' ? 0.62 : (t.r + halfW(f.kind)) * (0.74 + 0.14 * g.ease);
      g.falling = null; g.wait = 0.22;
      if (Math.abs(dx) <= w) land(f, dx); else { g.missed++; g.streak = 0; g.events.push({ type: 'miss', f, dir: Math.sign(dx) }); }
    }
  };
  // 次の回のやさしさ（-0.5〜1）。早くくずれたら少しやさしく、よく積めたら少し手ごわく
  g.nextEase = () => { const n = N(); return clamp(g.ease + (n < 8 ? 0.34 : n < 14 ? 0.17 : n < 24 ? 0 : n < 40 ? -0.17 : -0.34), -0.5, 1); };
  g.cm = () => Math.round(g.height * CFG.cm);
  g.reset(0);
  return g;
}
