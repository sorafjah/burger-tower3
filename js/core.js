// ゲームの仕組み（画面なしでも動く）。ぐらつき＝段と段のつなぎ目が1つずつ別のばね（burger-tower2 の方式）。ぐにゃぐにゃしなって、限界をこえてもしばらく耐える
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
};
export const CFG = {
  range: 2.2, maxSpeed: 6.5, accel: 22, follow: 12,
  spawnH: 2.9, cm: 30, perfect: 0.13,
  gravity: 12, stiffS: 9, kBase: 80, zeta: 0.12,
  couple: 0.12,        // バンズの加速を具材がどれだけ感じるか（大きいほど、よく揺れる）
  softenStart: 0.55, soften: 0.3,   // 限界に近づくと、ばねがやわらかくなって、ぐい〜んと曲がる
  breakAngle: 0.45,    // つなぎ目1つの限界
  leanLimit: 0.95,     // タワー全体の限界（上の段の傾き）
  breakTime: 3.4,      // 限界をこえたまま、この秒数で「どっかーん」（その前にもどればセーフ）
  beeps: 4,
  warnAt: 0.72,        // ここをこえたら早めに知らせる（まだ余裕がある）
  roofY: 2.7,          // やねの高さ。ここまで積むと つきぬけて 外に出る
  hardRatio: 2.5,      // 限界のこの倍まで一気に曲がった時だけ、待たずにくずれる
  kick: 2.6, kickI0: 0.5, landWobble: 0.14, keepOff: 0.6, tall: 0.12,
  counterRate: 3, counterFull: 0.45,   // 傾いた反対がわにのせると「バランス！」で戻る
};
const BAG = ['patty', 'cheese', 'lettuce', 'tomato', 'egg', 'bacon', 'onion', 'patty', 'lettuce'];
export const halfW = k => k.shape === 'cyl' ? k.r : Math.min(k.w, 1.1) / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createGame(rand = Math.random) {
  const g = { state: 'ready', ease: 0, events: [] };
  g.reset = ease => {
    Object.assign(g, { state: 'ready', ease, pieces: [], falling: null, missed: 0, x: 0, v: 0, a: 0, tx: 0, th: 0,
      bag: [], t: 0, wait: 0.25, streak: 0, perfects: 0, warned: false, peak: 0, danger: 0, over: 0, beepN: 0, roofed: false, height: KINDS.bun.h });
    g.events.length = 0; next(); g.falling.hover = true; g.falling.y = 2.35; g.falling.x = 0.35 * (rand() < 0.5 ? -1 : 1); fk();
  };
  function kindKey() {
    if (!g.bag.length) { g.bag = BAG.slice(); for (let i = g.bag.length - 1; i > 0; i--) { const r = Math.floor(rand() * (i + 1)); [g.bag[i], g.bag[r]] = [g.bag[r], g.bag[i]]; } }
    if (!g.pieces.length) { const i = g.bag.indexOf('patty'); if (i >= 0) return g.bag.splice(i, 1)[0]; }
    return g.bag.pop();
  }
  const N = () => g.pieces.length;
  function top() {
    if (!N()) return { x: g.x, y: KINDS.bun.h, a: 0, r: KINDS.bun.r };
    const p = g.pieces[N() - 1]; return { x: p.tx, y: p.ty, a: p.a, r: halfW(p.kind) };
  }
  g.top = top;
  // 下から順に、つなぎ目の曲がりから位置と向きを決める（a は + が右への傾き）
  function fk() {
    let x = g.x, y = KINDS.bun.h, a = 0;
    for (const p of g.pieces) {
      p.px = x + p.off * Math.cos(a); p.py = y - p.off * Math.sin(a);
      a += p.L; p.a = a;
      const s = Math.sin(a), c = Math.cos(a);
      p.x = p.px + s * p.kind.h / 2; p.y = p.py + c * p.kind.h / 2;
      x = p.px + s * p.kind.h; y = p.py + c * p.kind.h; p.tx = x; p.ty = y;
    }
  }
  function next() {
    const t = top(), n = N(), key = kindKey();
    // はじめの3個はほぼ真上。あとは少しずつ左右に広がる
    const reach = n < 3 ? [0, 0.35, 0.6][n] : Math.min(1.9, 0.8 + n * 0.06) * (1 - 0.2 * g.ease);
    let dir = rand() < 0.5 ? -1 : 1;
    if (g.danger > 0.45 && rand() < 0.8) dir = Math.sign(-g.th) || dir;   // ピンチの時は、傾いた反対がわに出やすい＝取れば立て直せる
    if (Math.abs(g.x) > 1.3 && rand() < 0.85) dir = -Math.sign(g.x);
    const sos = g.danger > CFG.warnAt;   // ピンチ：必ず反対がわの近くに、少し低いところから出す＝まにあう
    if (sos) dir = Math.sign(-g.th) || dir;
    const x = clamp((n ? (t.x + g.x) / 2 : g.x) + dir * (sos ? Math.min(reach, 0.8) : reach) * (0.45 + 0.55 * rand()), -2.0, 2.0);
    g.falling = { key, kind: KINDS[key], x, y: t.y + (sos ? 2.2 : CFG.spawnH), spin: rand() * 6.28, spd: Math.min(2.5, 1.65 + n * 0.025) * (1 - 0.14 * g.ease) };
    g.events.push({ type: 'spawn', key });
  }
  g.start = () => { if (g.state === 'ready') { g.state = 'play'; g.falling.hover = false; } };
  function land(f, dx) {
    const t = top(), lim = t.r * 0.95, perfect = Math.abs(dx) <= CFG.perfect * (1 + 0.5 * g.ease);
    const off = perfect ? dx * 0.3 : clamp(dx, -lim, lim) * (CFG.keepOff - 0.15 * g.ease);
    // 傾いている反対がわにのせると、下のつなぎ目が戻る
    const push = []; let best = 0;
    if (Math.abs(dx) > 0.04) {
      const so = Math.min(1, Math.abs(dx) / (lim * CFG.counterFull)), side = Math.sign(dx);
      g.pieces.forEach((q, j) => {
        if (Math.abs(q.L) < 0.035 || Math.sign(q.L) === side) return;
        push[j] = so; q.push = -q.L * so; q.V *= 1 - so; best = Math.max(best, so);
      });
    }
    const p = { key: f.key, kind: f.kind, off, L: 0, V: 0, push: 0, spin: f.spin };
    g.pieces.push(p); g.height += f.kind.h; fk();
    // のった勢いで、ぷるんとゆれる
    const wob = (rand() * 2 - 1) * CFG.landWobble;
    for (let j = 0; j < N(); j++) {
      const q = g.pieces[j]; if (!q.I) continue;
      const pa = j ? g.pieces[j - 1].a : 0, d = (p.x - q.px + wob) * Math.cos(pa) - (p.y - q.py) * 0;
      q.V += (1 - (push[j] || 0)) * CFG.kick * p.kind.m * f.spd * d / (q.I + CFG.kickI0) * (perfect ? 0.45 : 1) * (1 - 0.25 * g.ease);
    }
    if (perfect) { g.streak++; g.perfects++; for (const q of g.pieces) q.V *= 0.6; } else g.streak = 0;
    if (best > 0.3 && g.peak > 0.5) g.events.push({ type: 'balance' });
    g.events.push({ type: 'land', key: f.key, perfect, streak: g.streak, x: p.tx, y: p.ty, dx });
    if (!g.roofed && g.height >= CFG.roofY) { g.roofed = true; g.wait = 1.5; g.over = 0; g.events.push({ type: 'roof', x: p.tx }); }
  }
  function tower(h) {
    const n = N(), e = g.ease;
    const cpl = CFG.couple * (1 - 0.25 * e) / (1 + CFG.tall * Math.max(0, n - 6)), ax = g.a * cpl, G = CFG.gravity;
    // 上から順に重さをまとめて、つなぎ目ごとに倒そうとする力を計算する
    let M = 0, X = 0, Y = 0, J = 0;
    for (let j = n - 1; j >= 0; j--) {
      const q = g.pieces[j], m = q.kind.m;
      M += m; X += m * q.x; Y += m * q.y; J += m * (q.x * q.x + q.y * q.y + q.kind.h * q.kind.h / 12);
      const mx = X - M * q.px, my = Y - M * q.py, pa = j ? g.pieces[j - 1].a : 0, c = Math.cos(pa), s = Math.sin(pa);
      const dx = mx * c - my * s, dy = Math.max(0, mx * s + my * c);   // 下の段から見た重心
      const I = q.I = 0.05 + J - 2 * (q.px * X + q.py * Y) + M * (q.px * q.px + q.py * q.py);
      const k0 = (CFG.stiffS * G * dy + CFG.kBase) * (1 + 0.22 * e);
      const damp = 2 * CFG.zeta * Math.sqrt(k0 * I) * (Math.abs(q.L) > CFG.breakAngle ? 3 : 1);
      let sf = clamp((Math.abs(q.L) / CFG.breakAngle - CFG.softenStart) / (1 - CFG.softenStart), 0, 1); sf = sf * sf * (3 - 2 * sf);
      const k = k0 * (1 - CFG.soften * sf), den = 1 + h * damp / I + h * h * k / I;
      q.V = (q.V + h * (G * dx - ax * dy - k * q.L) / I) / den;
      q.L = clamp(q.L + h * q.V, -1.3, 1.3);
      if (q.push) { const st = Math.sign(q.push) * Math.min(Math.abs(q.push), CFG.counterRate * h); q.L += st; q.push -= st; }
    }
    fk();
    let joint = 0, lean = 0;
    for (const q of g.pieces) { if (Math.abs(q.L) > Math.abs(joint)) joint = q.L; if (Math.abs(q.a) > Math.abs(lean)) lean = q.a; }
    const rj = Math.abs(joint) / CFG.breakAngle, rl = Math.abs(lean) / (CFG.leanLimit * (1 + 0.15 * e));
    g.danger = Math.max(rj, rl); g.th = rl > rj ? lean : joint;
    if (n && g.danger > CFG.warnAt && !g.warned) { g.warned = true; g.events.push({ type: 'warn' }); }
    g.peak = Math.max(g.peak, g.danger);
    if (g.warned && g.danger < 0.5) { if (g.peak > 0.9) g.events.push({ type: 'save' }); g.warned = false; g.peak = 0; }
    if (n < 4) { g.over = 0; g.beepN = 0; return; }   // はじめの3個ではくずれない
    // 限界をこえている間は「ピッ」が進む。戻れば、少しずつ帳消し
    g.over = g.danger > 1 ? g.over + h : Math.max(0, g.over - h * 2);
    const limit = CFG.breakTime * (1 + 0.3 * e), b = g.over > 0 && g.danger > 1 ? Math.min(CFG.beeps, 1 + Math.floor(g.over / (limit / CFG.beeps))) : 0;
    if (b > g.beepN) { g.beepN = b; g.events.push({ type: 'beep', n: b }); } else if (!g.over) g.beepN = 0;
    if (g.over > limit || g.danger > CFG.hardRatio) { g.state = 'crash'; g.events.push({ type: 'crash', dir: Math.sign(g.th) || 1 }); }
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
      const dx = f.x - t.x, w = (t.r + halfW(f.kind)) * (0.74 + 0.14 * g.ease);
      g.falling = null; g.wait = g.danger > CFG.warnAt ? 0.12 : 0.3;
      if (Math.abs(dx) <= w) land(f, dx); else { g.missed++; g.streak = 0; g.events.push({ type: 'miss', f, dir: Math.sign(dx) }); }
    }
  };
  // 次の回のやさしさ（-0.5〜1）。早くくずれたら少しやさしく、よく積めたら少し手ごわく
  g.nextEase = () => { const n = N(); return clamp(g.ease + (n < 10 ? 0.25 : n < 16 ? 0.1 : n < 26 ? 0 : n < 36 ? -0.15 : -0.3), -0.5, 0.6); };
  g.cm = () => Math.round(g.height * CFG.cm);
  g.reset(0);
  return g;
}
