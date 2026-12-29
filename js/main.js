// 進行・操作・くずれる演出
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { createGame, KINDS, CFG } from './core.js';
import { createView } from './view.js';
import * as A from './audio.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = (a, b) => a + Math.random() * (b - a);
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('burger3-' + k)); return v ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('burger3-' + k, JSON.stringify(v)); } catch {} } };
let best = store.get('best', 0), ease = Math.min(0.6, store.get('ease', 0.15)), saves = store.get('saves', 0);
const G = createGame(), view = createView($('cv'));
let extra = [], crash = null, passed = false, dSm = 0, creakT = 0, heartT = 0, sweatT = 0, happyT = 0, arrow = null;

// ---- 文字と紙ふぶき
function pop(text, x, y, cls = '') { const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = text; e.style.left = clamp(x, 90, innerWidth - 90) + 'px'; e.style.top = clamp(y, 60, innerHeight - 40) + 'px'; $('fx').append(e); setTimeout(() => e.remove(), 1600); }
function popAt(text, wx, wy, cls) { const [x, y] = view.screen(wx, wy); pop(text, x, y, cls); }
function confetti(n = 70) { const c = ['#E5432D', '#F6B92B', '#4FAE3C', '#FFF4DF', '#4E93B8']; for (let i = 0; i < n; i++) { const e = document.createElement('div'); e.className = 'conf'; e.style.cssText = `left:${R(0, 100)}vw;background:${c[i % 5]};animation-duration:${R(1.7, 3.2)}s;animation-delay:${R(0, .7)}s`; $('fx').append(e); setTimeout(() => e.remove(), 4200); } }
const JUICE = { patty: ['#74391A', '#4E230D'], cheese: ['#FFC52E', '#FFE07A'], lettuce: ['#6CC24A', '#A5E07F'], tomato: ['#D9342B', '#FF8B70'], egg: ['#FFFDF5', '#FFB81C'], bacon: ['#C8443A', '#F2B6A8'], onion: ['#E3CCEE', '#C79BDD'], topbun: ['#D98C3A', '#FFF1D0'] };

function cmText() { $('cm').textContent = G.cm(); }
function showBest() { $('best').hidden = !best || !$('title').classList.contains('go'); $('bestCm').textContent = best + 'cm'; view.flag.visible = best > 0; view.flag.position.y = best / CFG.cm; }
function reset(auto) {
  G.reset(ease); view.resetRoof(); extra = []; crash = null; passed = false; dSm = 0; input.on = null;
  $('result').hidden = true; $('fx').textContent = ''; $('score').classList.remove('rec'); cmText(); showBest(); view.face('smile'); view.cam.init = auto ? view.cam.init : false; A.setCount(0); A.danger(0);
  if (auto) { G.start(); A.musicStart(); }
}
function begin() { if (G.state !== 'ready') return; $('title').classList.add('go'); $('guide').classList.add('go'); $('score').hidden = false; showBest(); G.start(); A.musicStart(); }

// ---- できごと
function events() {
  for (const e of G.events.splice(0)) {
    if (e.type === 'land') {
      A.sfx(e.key); view.burst(e.x, e.y - 0.1, 0.35, e.perfect ? 16 : 9, JUICE[e.key], 2, 2.6, 0.055); A.setCount(G.pieces.length);
      if (e.perfect) { A.sfx('perfect', e.streak); popAt(e.streak > 1 ? `ぴったり×${e.streak}` : 'ぴったり！', e.x, e.y + 0.45, 'y s'); happyT = 0.9; }
      cmText(); const s = $('score'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump');
      if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
      if (best && !passed && G.cm() > best) { passed = true; s.classList.add('rec'); A.sfx('flag'); pop('しんきろく！', innerWidth / 2, innerHeight * 0.3, 'y'); confetti(36); view.flag.visible = false; $('best').hidden = true; happyT = 1.6; }
    } else if (e.type === 'miss') {
      const f = e.f; A.sfx('miss'); extra.push({ key: f.key, x: f.x, y: f.y, z: 0, vx: e.dir * 1.2, vy: -f.spd, vz: 2.2, ry: f.spin, rx: 0, rz: 0, wx: R(2, 5), wz: -e.dir * R(1, 4), life: 1.6 });
    } else if (e.type === 'beep') { A.sfx('beep', e.n); const t = G.top(); popAt(e.n > 3 ? 'ピッ！！' : 'ピッ', t.x + (e.n % 2 ? 0.55 : -0.55), t.y + 0.25 + e.n * 0.08, 'beep b' + e.n); view.cam.shake = 0.025 * e.n; }
    else if (e.type === 'warn') { A.sfx('beep', 1); const t = G.top(); popAt('おっとっと！', t.x, t.y + 0.55, 'y s'); }
    else if (e.type === 'roof') breakRoof(e.x);
    else if (e.type === 'balance') { A.sfx('balance'); const t = G.top(); popAt('バランス！', t.x, t.y + 0.7, 'g'); happyT = 0.8;
    } else if (e.type === 'save') { A.sfx('save'); const t = G.top(); popAt('セーフ！', t.x, t.y + 0.5, 'g'); view.burst(t.x, t.y, 0.3, 16, ['#A8F08A', '#fff'], 2.4, 3, 0.05); happyT = 1; saves++; store.set('saves', saves); }
    else if (e.type === 'crash') startCrash(e.dir);
  }
}

// ---- やねを つきぬけて 外へ
function breakRoof(x) {
  view.breakRoof(x); A.sfx('crash'); setTimeout(() => A.sfx('flag'), 450); view.cam.shake = 0.3; happyT = 2.2;
  $('flash').animate([{ opacity: 0.5 }, { opacity: 0 }], { duration: 600 }); pop('やねを つきぬけた！', innerWidth / 2, innerHeight * 0.3, 'y'); confetti(40);
  view.burst(x, CFG.roofY, 0.2, 60, ['#B5763F', '#8A5430', '#E5432D', '#FFF4DF'], 4, 5, 0.11, 1.4);
  if (navigator.vibrate) try { navigator.vibrate([40, 30, 80]); } catch {}
}

// ---- くずれる：スローで飛びちる → 下までおりる → 上のバンズが「ぽすっ」
function startCrash(dir) {
  const w = new CANNON.World({ gravity: new CANNON.Vec3(0, -11, 0) }); w.solver.iterations = 8; w.allowSleep = true; w.defaultContactMaterial.friction = 0.45; w.defaultContactMaterial.restitution = 0.28;
  const st = (shape, x, y, z) => { const b = new CANNON.Body({ mass: 0, shape }); b.position.set(x, y, z); w.addBody(b); };
  st(new CANNON.Box(new CANNON.Vec3(5.5, 0.5, 2.5)), 0, -0.59, -0.3); st(new CANNON.Sphere(1.15), G.x, -0.22, 0);   // おさらの上は、つるんとすべって落ちる（見えないドーム）
  const dome = w.bodies[1]; dome.material = new CANNON.Material(); const bm = new CANNON.Material(); w.addContactMaterial(new CANNON.ContactMaterial(dome.material, bm, { friction: 0, restitution: 0.35 }));
  const T = G.top().y, bodies = [];
  const mk = (kind, x, y, z, q, k) => { const s = kind.shape === 'cyl' ? new CANNON.Cylinder(kind.r, kind.r, Math.max(0.1, kind.h), 10) : new CANNON.Box(new CANNON.Vec3(kind.w / 2, Math.max(0.05, kind.h / 2), kind.d / 2));
    const b = new CANNON.Body({ mass: kind.m, shape: s, linearDamping: 0.04, angularDamping: 0.12, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 }); b.position.set(x, y, z); b.quaternion.copy(q);
    b.velocity.set((Math.random() < 0.72 ? dir : -dir) * R(1.6, 4.2), R(1.6, 5.2) * (0.55 + 0.55 * k), R(-0.9, 2.8)); b.angularVelocity.set(R(-5, 5), R(-4, 4), -dir * R(1, 7));
    b.addEventListener('collide', ev => { const v = Math.abs(ev.contact.getImpactVelocityAlongNormal()); if (v > 2.6 && crash && crash.t > 1) A.sfx('thud'); }); b.material = bm; b.collisionFilterMask = 1; b.collisionFilterGroup = 2; w.addBody(b); bodies.push(b); return b; };
  const Z = new THREE.Vector3(0, 0, -1), Y = new THREE.Vector3(0, 1, 0), a = new THREE.Quaternion(), c = new THREE.Quaternion();
  const keep = G.pieces[0]; if (keep) { keep.body = { position: new CANNON.Vec3(G.x + clamp(keep.off, -0.1, 0.1), KINDS.bun.h + keep.kind.h / 2, 0), quaternion: new CANNON.Quaternion() }; }   // いちばん下の1まいは残る
  for (const p of G.pieces.slice(1)) { a.setFromAxisAngle(Z, p.a).multiply(c.setFromAxisAngle(Y, p.spin)); p.body = mk(p.kind, p.x, p.y, 0, a, p.y / T); }
  if (G.falling) { const f = G.falling; extra.push({ key: f.key, x: f.x, y: f.y, z: 0, vx: 0, vy: -1, vz: 1, rx: 0, ry: f.spin, rz: 0, wx: 3, wz: 2, life: 2 }); G.falling = null; }
  const t = G.top(); crash = { w, bodies, t: 0, x: t.x, y: t.y, bun: null, done: false, boom: false };
  A.musicStop(); A.sfx('snap'); view.face('panic'); showArrow(0);
}
function stepCrash(dt) {
  const c = crash; c.t += dt; const t = c.t;
  if (!c.boom && t > 0.12) { c.boom = true; A.sfx('crash'); view.cam.shake = 0.5; $('flash').animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 450 }); pop('どっか〜ん！', innerWidth / 2, innerHeight * 0.36, 'boom');
    for (const p of G.pieces) view.burst(p.body.position.x, p.body.position.y, 0.3, 6, JUICE[p.key], 4.5, 5.5, 0.085, 1.5); if (navigator.vibrate) try { navigator.vibrate([60, 40, 120]); } catch {} }
  c.slow = t < 1.25 ? 0.24 : t < 1.7 ? 0.24 + (t - 1.25) / 0.45 * 0.76 : 1;   // スロー
  const d = dt * c.slow, n = Math.max(1, Math.ceil(d * 120)); for (let i = 0; i < n; i++) c.w.step(d / n);
  c.sim = (c.sim || 0) + d; if (!c.mix && c.sim > 0.45) { c.mix = true; for (const b of c.bodies) b.collisionFilterMask = 3; }   // 散ってから、具材どうしもぶつかる
  if (t > 2.3 && t < 3.6) for (const b of c.bodies) { const dx = b.position.x - G.x, q = Math.hypot(dx, b.position.z); if (q < 1.05 && b.position.y > 0.35) { b.wakeUp(); b.velocity.x += Math.sign(dx || 1) * 14 * d; b.velocity.z += 4 * d; } }
  if (t > 1.3) view.face('dizzy');
  if (!c.bun && t > 4.3) {
    const y = KINDS.bun.h + (G.pieces[0] ? G.pieces[0].kind.h : 0);
    c.bun = { key: 'topbun', x: G.x, y: y + 5.5, z: 0, rx: 0, ry: 1, rz: 0.16, to: y + KINDS.topbun.h / 2 - 0.02, bt: 0, sq: 0 }; extra.push(c.bun); A.sfx('bunfall');
  }
  if (c.bun) { const b = c.bun; b.bt += dt; const k = Math.min(1, b.bt / 0.62); if (k < 1) { b.y = b.to + 5.5 * (1 - k * k); b.rz = 0.16 * Math.cos(k * 9); } else {
    if (!b.hit) { b.hit = b.bt; A.sfx('posu'); view.cam.shake = 0.05; popAt('ぽすっ', b.x, b.to + 0.75, 'posu'); view.burst(b.x, b.to - 0.15, 0.3, 26, ['#FFFFFF', '#FFF1D0', '#F6D9A8'], 2.6, 1.4, 0.1, 0.8);
      for (const o of c.bodies) { const dx = o.position.x - b.x, dz = o.position.z, r = Math.hypot(dx, dz); if (r < 2.8 && r > 0.65) { o.wakeUp(); o.velocity.y += 1.1 * (1 - r / 2.6); } } }
    const q = b.bt - b.hit; b.y = b.to; b.rz = 0.09 * Math.exp(-q * 5) * Math.cos(q * 16) + 0.07; b.sq = 0.5 * Math.exp(-q * 6) * Math.cos(q * 17);
    if (!c.done && q > 2.3) showResult(); } }
}
const RB = (k, r) => `<ruby>${k}<rt>${r}</rt></ruby>`;
const CMP = [[17, 'えんぴつ'], [21, 'ペットボトル'], [30, 'ものさし'], [38, 'ボウリングのピン'], [70, 'つくえ'], [85, 'バット'], [117, `${RB('小学', 'しょうがく')}1${RB('年生', 'ねんせい')}`], [183, `${RB('自動', 'じどう')}はんばいき`], [200, 'ドア'], [243, 'バレーボールのネット'], [305, 'バスケのゴール'], [380, `2${RB('階', 'かい')}だてバス`], [500, 'キリン']];
function showResult() {
  crash.done = true; const cm = G.cm(), isNew = cm > best, first = !best; ease = G.nextEase(); store.set('ease', ease); if (isNew) { best = cm; store.set('best', best); }
  $('rCm').textContent = cm; let t = ''; for (const [h, n] of CMP) if (cm >= h) t = n; $('rCmp').innerHTML = t ? `${t}より ${RB('高', 'たか')}い！` : '';
  $('rBest').innerHTML = $('best').querySelector('svg').outerHTML + `<span>${best}cm</span>`; $('rBest').hidden = isNew; $('result').classList.toggle('new', isNew && !first); $('result').hidden = false; $('score').hidden = true; $('best').hidden = true;
  if (isNew) { A.sfx(first ? 'result' : 'record'); confetti(first ? 40 : 110); } else A.sfx('result');
}
function again() { A.unlock(); A.sfx('tap'); $('score').hidden = false; reset(true); }
$('again').addEventListener('click', again);

// ---- 立て直しの向きを教える矢印（なれるまで）
function showArrow(dir) { if (!arrow) { arrow = document.createElement('div'); arrow.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + max(14vh,120px));pointer-events:none;transition:opacity .15s;opacity:0'; arrow.innerHTML = '<svg viewBox="0 0 150 90" width="150" style="width:min(170px,30vw,19vh);display:block"><path d="M8 32h72V8l62 37-62 37V58H8z" fill="#FFD84A" stroke="#3B2216" stroke-width="8" stroke-linejoin="round"/></svg>'; document.body.append(arrow); }
  if (dir) { const s = Math.sin(performance.now() / 110) * 9; arrow.style.transform = `translateX(calc(-50% + ${dir * (44 + s)}px)) scaleX(${dir})`; } arrow.style.opacity = dir ? 1 : 0; }

// ---- 操作
const input = { on: null, x: 0 }, keys = {};
const cv = $('cv');
cv.addEventListener('pointerdown', e => { A.unlock(); if (crash) return; input.on = e.pointerId; input.x = e.clientX; G.tx = G.x; try { cv.setPointerCapture(e.pointerId); } catch {} begin(); });
cv.addEventListener('pointermove', e => { if (input.on !== e.pointerId) return; G.tx = clamp(G.tx + (e.clientX - input.x) * view.perPx() * 1.2, -CFG.range, CFG.range); input.x = e.clientX; });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (input.on === e.pointerId) input.on = null; if (n === 'pointerup') A.unlock(); });
addEventListener('touchend', () => A.unlock(), { passive: true });
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys[e.key] = 1; A.unlock(); if (!crash) begin(); e.preventDefault(); } else if ((e.key === 'Enter' || e.key === ' ') && !$('result').hidden && document.activeElement !== $('again') && !e.repeat) again(); });
addEventListener('keyup', e => { keys[e.key] = 0; });
const sndUI = () => $('snd').classList.toggle('off', !A.isOn()); sndUI();
$('snd').addEventListener('click', () => { A.setOn(!A.isOn()); A.unlock(); sndUI(); });
let hidden = false; document.addEventListener('visibilitychange', () => { hidden = document.hidden; A.pause(hidden); last = performance.now(); });

const wide = () => innerWidth > innerHeight * 1.1;

// ---- くり返し
function tick(dt) {
  const k = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0); if (k) G.tx = clamp(G.x + k * 0.42, -CFG.range, CFG.range);
  if (!crash) G.step(dt * (1 - 0.3 * dSm));   // 限界が近いほど、時間がゆっくりに
  events();
  const play = G.state === 'play', d = play ? clamp((G.danger - 0.5) / 0.5, 0, 1) : 0; dSm += (d - dSm) * Math.min(1, dt * 8);
  if (play) {
    A.danger(dSm); const t = G.top(), dir = Math.sign(G.th);
    if (dSm > 0.12 && (creakT -= dt) <= 0) { A.sfx('creak', dSm); creakT = 1.1 - 0.6 * dSm; }
    if (dSm > 0.45 && (heartT -= dt) <= 0) { A.sfx('heart'); heartT = 0.75 - 0.4 * dSm; }
    if (dSm > 0.3 && (sweatT -= dt) <= 0) { view.burst(t.x + dir * 0.3, t.y + 0.15, 0.4, 3, ['#8ED8F8', '#D8F4FF'], 1.6, 2.6, 0.065, 0.6); sweatT = 0.16; }
    happyT -= dt; view.face(G.danger > 0.9 ? 'panic' : G.danger > 0.55 ? 'worry' : happyT > 0 ? 'happy' : 'smile');
    showArrow(G.danger > 0.8 && saves < 6 ? dir : 0);
  }
  $('edge').style.opacity = crash ? 0 : dSm * 0.85;
  if (crash) stepCrash(dt);
  for (let i = extra.length - 1; i >= 0; i--) { const e = extra[i];
    if (e.life !== undefined) { const s = crash ? dt * crash.slow : dt; e.life -= s; e.vy -= 9 * s; e.x += e.vx * s; e.y += e.vy * s; e.z += e.vz * s; e.rx += e.wx * s; e.rz += e.wz * s; if (e.life <= 0) extra.splice(i, 1); } }
  view.sync(G, extra);
  if (crash) { const t = crash.t;
    if (t < 1.25) view.update(dt, crash.y, { rate: 4, zoom: 0.92, x: crash.x * 0.3, slow: crash.slow });   // 見上げたまま、スローで
    else view.update(dt, 0.6, { rate: t < 2.9 ? 2.2 : 4, head: 3.2, zoom: t > 2.9 ? 0.82 : 1, x: t > 2.9 ? G.x + (wide() ? 1.3 : 0) : G.x * 0.5, mid: t > 2.9 ? (wide() ? 1.3 : 1.7) : undefined, slow: crash.slow }); }
  else { const t = G.top(), r = G.state === 'ready', cx = r ? 0 : (t.x + G.x) * 0.22;
    let span = Math.abs(G.x - cx) + 0.8; for (const p of G.pieces) span = Math.max(span, Math.abs(p.x - cx) + 0.75);   // 曲がっても 画面から はみ出さないように
    view.update(dt, r ? 0.6 : G.height, r ? {} : { x: cx, span, zoom: 1 - 0.04 * dSm }); }
}
let last = performance.now(), manual = false;
function frame(now) { requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, 1 / 24); last = now; if (!hidden && !manual) tick(dt); }
reset(false); if (document.fonts) document.fonts.load('700 20px BUD');
requestAnimationFrame(frame);
window.__G = { G, view, A, tick, get crash() { return crash; }, get extra() { return extra; }, manual(v) { manual = v; }, begin, again };
