// 背景：丘の上のテーブルから見た町と空。高く積むほど 夕方 → 夜 → 星空。となりに背くらべの立て看板
import * as THREE from 'three';
import { canvasTex, std } from './food.js';
import { CFG } from './core.js';
const R = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;

function puff(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y - r * 0.2, r * 0.15, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.7, `rgba(${col},${a * 0.9})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
const cloudTex = () => canvasTex(512, 256, c => {
  for (let i = 0; i < 26; i++) { const x = R(90, 420), k = 1 - Math.abs(x - 256) / 200; puff(c, x, 182 - k * R(15, 85), 28 + k * R(20, 55), '214,230,246', 0.95); }
  for (let i = 0; i < 26; i++) { const x = R(100, 410), k = 1 - Math.abs(x - 256) / 200; puff(c, x, 168 - k * R(20, 90), 22 + k * R(16, 46), '255,255,255', 0.95); }
});

export function createWorld(scene) {
  const movers = [], root = new THREE.Group(); scene.add(root);
  const add = m => (root.add(m), m);
  const lam = (col, o) => new THREE.MeshLambertMaterial({ color: col, ...o });
  scene.fog = new THREE.Fog('#cfe8f4', 40, 190);

  // ---- 空と太陽
  const U = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunP: { value: new THREE.Vector2(0.72, 0.8) }, asp: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: U, toneMapped: false,
    vertexShader: 'varying vec2 v; void main(){ v = position.xy*.5+.5; gl_Position = vec4(position.xy,1.,1.); }',
    fragmentShader: 'uniform vec3 top,bot,sunC; uniform vec2 sunP; uniform float asp; varying vec2 v; void main(){ vec3 c = mix(bot, top, smoothstep(0.1,1.,v.y)); float d = length((v-sunP)*vec2(asp,1.)); c += sunC*(.55*smoothstep(.04,.032,d) + .18*exp(-d*8.)); gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; sky.onBeforeRender = (r, s, cam) => { U.asp.value = cam.aspect; }; add(sky);
  const KEY = [[0, '#2F8FE0', '#D4F1F6', '#fff3c0', '#cfe8f4'], [3.5, '#3A7FD6', '#FFE6BE', '#ffe0a0', '#eedfc8'], [5.5, '#4B4FA8', '#FF9E6B', '#ffb060', '#d99a8a'], [7.5, '#141A52', '#6A4B96', '#8a7ac0', '#4a3f78'], [10, '#05061C', '#1E2260', '#404080', '#161a44']]
    .map(([y, ...c]) => [y, c.map(x => new THREE.Color(x))]);

  // ---- テーブル
  {
    const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#FFF7EC'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(224,60,44,.55)'; c.fillRect(0, 0, w / 2, h); c.fillRect(0, 0, w, h / 2); for (let i = 0; i < 2600; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(90,40,20,.08)'; c.fillRect(R(0, w), R(0, h), 2, 2); } }, [12, 5]);
    const t = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 5), std({ map: tex, roughness: 0.95 })); t.position.set(0, -0.24, -0.3); t.receiveShadow = true; add(t);
    const tex2 = tex.clone(); tex2.repeat.set(12, 0.8); tex2.needsUpdate = true;
    const f = new THREE.Mesh(new THREE.BoxGeometry(12.04, 0.8, 0.08), std({ map: tex2, roughness: 0.95 })); f.position.set(0, -0.6, 2.2); add(f);
    const wood = std({ color: '#9A5A2C', roughness: 0.7 });
    for (const x of [-5.4, 5.4]) for (const z of [1.7, -2.3]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 4.6, 16), wood); l.position.set(x, -2.6, z); add(l); }
  }

  // ---- 地面と丘
  const G0 = -4.9;
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), lam('#8CCB62', { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < 0.5 ? '#e4f2d8' : '#f4ffd9'; c.beginPath(); c.arc(R(0, w), R(0, h), R(1, 6), 0, 7); c.fill(); } }, [30, 20]) })); g.rotation.x = -Math.PI / 2; g.position.set(0, G0, -150); add(g); }
  { const sg = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const [x, z, sx, sy, col] of [[-60, -120, 55, 17, '#7FBF7A'], [30, -135, 70, 22, '#72B48A'], [95, -125, 50, 15, '#83C27C'], [-25, -90, 34, 7, '#9BD16A'], [48, -80, 30, 8, '#8FC964']]) { const h = new THREE.Mesh(sg, lam(col)); h.position.set(x, G0, z); h.scale.set(sx, sy, 20); add(h); } }

  // ---- 町（小さく見える家と木。タワーの大きさが分かる）
  {
    const walls = ['#FFF2DC', '#FFD9C2', '#DCEBFF', '#FFF0A8', '#E8DDF6', '#DDF2D8'], roofs = ['#D9573F', '#3F7FB0', '#8A5A44', '#E09A35', '#4E9A6B'];
    const winT = canvasTex(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#7FAFCB'; for (const [x, y] of [[9, 12], [39, 12], [9, 40]]) c.fillRect(x, y, 16, 14); c.fillStyle = '#B5784A'; c.fillRect(38, 38, 16, 26); });
    const bg = new THREE.BoxGeometry(1, 1, 1), rg = new THREE.ConeGeometry(0.78, 1, 4); rg.rotateY(Math.PI / 4);
    const leaf = new THREE.IcosahedronGeometry(1, 1), trunk = new THREE.CylinderGeometry(0.12, 0.18, 1, 8);
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), col = new THREE.Color();
    // 同じ形は まとめて描く（軽くするため）
    const many = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); add(m); return m; };
    const put = (m, i, x, y, z, sx, sy, sz, c) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q, S.set(sx, sy, sz))); if (c) m.setColorAt(i, col.set(c)); };
    const NH = 110, NT = 150, house = many(bg, lam('#ffffff', { map: winT }), NH), roof = many(rg, lam('#ffffff'), NH), stem = many(trunk, lam('#8A5A35'), NT), crown = many(leaf, lam('#ffffff', { flatShading: true }), NT);
    for (let i = 0; i < NH; i++) {
      const z = R(-72, -9), x = R(-48, 48), w = R(1.1, 2.1), h = R(0.9, z < -40 && Math.random() < 0.3 ? 5 : 1.8), rh = R(0.6, 1);
      put(house, i, x, G0 + h / 2, z, w, h, w * 0.8, walls[i % 6]); put(roof, i, x, G0 + h + rh / 2, z, w, rh, w * 0.8, roofs[i % 5]);
    }
    for (let i = 0; i < NT; i++) { const z = R(-75, -6), x = R(-52, 52), s = R(0.45, 1); put(stem, i, x, G0 + s * 0.65, z, 1, s * 1.3, 1); put(crown, i, x, G0 + s * 1.9, z, s * 0.8, s, s * 0.8, ['#4FA653', '#66B84E', '#3F9160'][i % 3]); }
  }

  // ---- 雲・気球・鳥
  {
    const tx = [cloudTex(), cloudTex(), cloudTex()], clouds = [];
    for (let i = 0; i < 24; i++) { const z = i < 8 ? R(-45, -30) : R(-22, -8), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx[i % 3], depthWrite: false, fog: false, opacity: 0.95 })); const w = i < 8 ? R(9, 17) : R(4.5, 8); s.scale.set(w, w / 2, 1); s.position.set(R(-28, 28), i < 8 ? R(3, 18) : 4 + (i - 8) * 1.15 + R(-0.6, 0.6), z); add(s); clouds.push(s); movers.push(() => { s.position.x = ((s.position.x + 34 + 0.003 * (1 + i % 3)) % 68) - 34; }); }
    const stripes = canvasTex(256, 32, c => ['#E5432D', '#FFF4DF', '#F6B92B', '#FFF4DF', '#4FAE3C', '#FFF4DF', '#4E93B8', '#FFF4DF'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 32, 0, 32, 32); }));
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), std({ map: stripes, roughness: 0.6 })); b.scale.y = 1.2; const k = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), std({ color: '#9A5B2A' })); k.position.y = -1.7; g.add(b, k); add(g); movers.push(t => g.position.set(-7 + Math.sin(t * 0.15) * 2, 7 + Math.sin(t * 0.5) * 0.4, -10));
    for (let i = 0; i < 6; i++) { const bird = new THREE.Group(), wg = new THREE.PlaneGeometry(0.5, 0.15); wg.translate(0.25, 0, 0); const mt = new THREE.MeshBasicMaterial({ color: '#f4f9ff', side: 2 }), a = new THREE.Mesh(wg, mt), c = new THREE.Mesh(wg, mt); c.scale.x = -1; a.rotation.x = c.rotation.x = -0.8; bird.add(a, c); add(bird); movers.push(t => { const f = Math.sin(t * 8 + i) * 0.55; a.rotation.z = f; c.rotation.z = -f; bird.position.set(((t * 0.9 + i * 0.8) % 36) - 18, 5.2 + (i % 3) * 0.45 + Math.sin(t + i) * 0.15, -7 - i * 0.3); }); }
  }

  // ---- 星・月・UFO（夜になると見える）
  const nightMats = []; let nightObj;
  {
    const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = R(-90, 90); p[i * 3 + 1] = R(-2, 100); p[i * 3 + 2] = R(-90, -70); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const sm = new THREE.PointsMaterial({ color: '#FFF3C8', size: 0.7, transparent: true, fog: false, depthWrite: false, map: canvasTex(32, 32, c => puff(c, 16, 16, 16, '255,255,255', 1)) }); nightMats.push(sm); add(new THREE.Points(sg, sm));
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, depthWrite: false, transparent: true, map: canvasTex(256, 256, c => { puff(c, 128, 128, 126, '255,240,180', 0.35); c.fillStyle = '#FFF2C4'; c.beginPath(); c.arc(128, 128, 76, 0, 7); c.fill(); c.fillStyle = 'rgba(214,194,130,.55)'; for (const [x, y, r] of [[102, 105, 17], [150, 145, 23], [160, 92, 9], [95, 160, 11]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }) })); moon.scale.set(6, 6, 1); moon.position.set(8, 13, -30); add(moon); nightMats.push(moon.material);
    const ufo = new THREE.Group(), u1 = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), std({ color: '#C9D3E6', metalness: 0.6, roughness: 0.25 })), u2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 14), std({ color: '#8EF0D0', emissive: '#2aa07c', emissiveIntensity: 0.8 })); u1.scale.y = 0.27; u2.position.y = 0.22; ufo.add(u1, u2); for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#FFD84A' : '#FF7B6A' })); l.position.set(Math.cos(i * 0.785) * 0.95, 0, Math.sin(i * 0.785) * 0.95); ufo.add(l); } add(ufo); nightObj = ufo; movers.push(t => { ufo.position.set(Math.sin(t * 0.4) * 6, 11.5 + Math.sin(t * 1.3) * 0.4, -8); ufo.rotation.y = t; });
  }

  // ---- ものさしと背くらべの名札（1目もり＝30cm）
  const label = (c, text, x, y, size) => { c.font = `700 ${size}px BUD, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = size * 0.24; c.strokeStyle = '#3B2216'; c.strokeText(text, x, y); c.fillStyle = '#FFF4DF'; c.fillText(text, x, y); };
  const high = [];
  function draws() {
    const X = 1.95, Z = -1.05;
    const pm = std({ color: '#FFF4DF', transparent: true, opacity: 0.75 }), RH = CFG.roofY, bar = (y0, y1) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, y1 - y0, 0.07), pm); p.position.set(X, (y0 + y1) / 2, Z); return add(p); }, up = (m, y) => { if (y > RH) { high.push(m); m.visible = broken; } return add(m); };
    bar(-0.09, RH); up(bar(RH, 19), 19);
    for (let cm = 50; cm <= 550; cm += 50) {
      const y = cm / 30, big = cm % 100 === 0, tick = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.4 : 0.26, big ? 0.07 : 0.045, 0.08), new THREE.MeshBasicMaterial({ color: '#E5432D' })); tick.position.set(X, y, Z + 0.05); up(tick, y);
      if (big) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(192, 80, c => label(c, cm / 100 + 'm', 96, 62, 58)), depthWrite: false, fog: false })); s.scale.set(0.82, 0.34, 1); s.position.set(X + 0.42, y, Z + 0.1); up(s, y); }
    }
    for (const [cm, name] of [[70, 'つくえ'], [117, 'こども'], [183, 'はんばいき'], [305, 'バスケゴール'], [500, 'キリン']]) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, fog: false, map: canvasTex(384, 80, c => { c.font = '700 40px BUD, sans-serif'; const w = c.measureText(name).width + 36, x = 384 - w - 4; c.beginPath(); c.roundRect(x, 8, w, 64, 18); c.fillStyle = 'rgba(255,244,223,.92)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#3B2216'; c.stroke(); c.fillStyle = '#3B2216'; c.fillText(name, x + 18, 55); }) }));
      s.scale.set(1.9, 0.4, 1); s.position.set(X - 1.02, cm / 30, Z + 0.1); up(s, cm / 30);
    }
  }
  let broken = false;
  if (document.fonts) document.fonts.load('700 40px BUD', 'つくえこどもはんばいきバスケゴールキリンm0123456789').then(draws, draws); else draws();

  const a = new THREE.Color(), b = new THREE.Color(); let cur = 0;
  function update(time, topY) {
    cur += (topY - cur) * 0.03;
    let i = 0; while (i < KEY.length - 2 && cur > KEY[i + 1][0]) i++; const k = clamp((cur - KEY[i][0]) / (KEY[i + 1][0] - KEY[i][0]), 0, 1);
    const mix = j => a.copy(KEY[i][1][j]).lerp(b.copy(KEY[i + 1][1][j]), k);
    U.top.value.copy(mix(0)); U.bot.value.copy(mix(1)); U.sunC.value.copy(mix(2)); scene.fog.color.copy(mix(3));
    const night = clamp((cur - 4.5) / 3, 0, 1); for (const m of nightMats) m.opacity = night; nightObj.visible = night > 0.5;
  }
  // ---- 家の中（はじめはここ）。やねを つきぬけると、上が 外になる
  const RY = CFG.roofY;
  const wallTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#FFE3B8'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFD9A3'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 30, h); c.fillStyle = 'rgba(229,120,70,.35)'; for (let y = 32; y < h; y += 64) for (let x = 47; x < w; x += 64) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }, [16, 4]);
  const flat = (w, h, o) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, ...o }));
  const wood = (rep) => canvasTex(256, 128, (c, w, h) => { for (let i = 0; i < 4; i++) { c.fillStyle = ['#A9693A', '#9C5F33', '#B37342', '#A06235'][i]; c.fillRect(0, i * 32, w, 32); c.fillStyle = '#6E3F1F'; c.fillRect(0, i * 32, w, 3); c.fillRect((i * 97) % 256, i * 32, 3, 32); } }, rep);
  const room = new THREE.Group(); add(room);
  { // かべ（下は こしかべ）
    const H = RY + 5, wall = flat(60, H, { map: wallTex }); wall.position.set(0, RY - H / 2, -2.9); room.add(wall);
    const low = flat(60, 4.4, { map: wood([20, 8]) }); low.position.set(0, -2.7, -2.88); room.add(low);
    const rail = flat(60, 0.12, { color: '#FFF4DF' }); rail.position.set(0, -0.5, -2.86); room.add(rail);
    const pic = (x, y, w, h, draw) => { const m = flat(w, h, { transparent: true, map: canvasTex(256, Math.round(256 * h / w), draw) }); m.position.set(x, y, -2.84); room.add(m); };
    for (const x of [-1.85, 1.75]) pic(x, 1.4, 1.15, 1.0, (c, w, h) => { c.fillStyle = '#FFF4DF'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6DB9F0'); g.addColorStop(1, '#DDF3FA'); c.fillStyle = g; c.fillRect(14, 14, w - 28, h - 28); c.fillStyle = '#8CCB62'; c.beginPath(); c.ellipse(w * 0.4, h - 14, w * 0.4, h * 0.22, 0, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; for (const [a, b, r] of [[80, 70, 22], [106, 64, 28], [134, 72, 20]]) { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); } c.fillStyle = '#FFF4DF'; c.fillRect(w / 2 - 5, 0, 10, h); c.fillRect(0, h / 2 - 5, w, 10); c.fillStyle = '#E5432D'; c.fillRect(0, 0, 26, h * 0.5); c.fillRect(w - 26, 0, 26, h * 0.5); });
    pic(-0.8, 2.05, 0.55, 0.55, (c, w) => { c.fillStyle = '#FFF4DF'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, 7); c.fill(); c.lineWidth = 14; c.strokeStyle = '#E5432D'; c.stroke(); c.strokeStyle = '#3B2216'; c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(w / 2, 60); c.lineTo(w / 2, w / 2); c.lineTo(180, w / 2); c.stroke(); });
  }
  // やね（てんじょう）。つきぬけるまでは、上は ずっと 屋根うら
  const attic = new THREE.Group(), beam = new THREE.Group(), gap = new THREE.Group(); add(attic); add(beam); add(gap);
  {
    const up = flat(60, 30, { map: wood([10, 14]), color: '#ffe9cc' }); up.position.set(0, RY + 15, -1.3); attic.add(up);
    for (let x = -12; x <= 12; x += 3) { const b = flat(0.22, 30, { color: '#A06A3E' }); b.position.set(x + 1.5, RY + 15, -1.28); attic.add(b); }
    for (let y = 2.2; y < 14; y += 2.2) { const b = flat(60, 0.18, { color: '#B27B4C' }); b.position.set(0, RY + y, -1.27); attic.add(b); }
    const slabM = std({ map: wood([1, 1]), roughness: 0.8 }), tile = std({ color: '#D9573F', roughness: 0.6 });
    const piece = (grp, x, w) => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 1.7), slabM), t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 1.8), tile); t.position.y = 0.17; g.add(s, t); g.position.set(x, RY + 0.11, -1.8); grp.add(g); return g; };
    for (let i = -20; i < 20; i++) piece(beam, i * 0.8 + 0.4, 0.78);
  }
  // つきぬけた穴の ふち と、とびちる板
  const flying = [];
  const out = new THREE.Group(); add(out); out.visible = false;
  { // 外：となりの家のやねと木（高いところに ちょっと見える）
    for (const [x, col] of [[-6.5, '#3F7FB0'], [6.8, '#4E9A6B']]) { const r = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 4), lam(col)); r.rotation.y = Math.PI / 4; r.position.set(x, RY - 0.1, -7); out.add(r); }
    for (const [x, s] of [[-3.8, 0.8], [3.9, 0.65], [9, 1]]) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), lam('#4FA653', { flatShading: true })); t.position.set(x, RY - 0.2, -8); out.add(t); }
  }
  let last = 0;
  function breakRoof(x) {
    if (broken) return; broken = true; for (const m of high) m.visible = true; attic.visible = false; out.visible = true;
    for (const g of beam.children) { const dx = g.position.x - x; if (Math.abs(dx) < 1.3) flying.push({ g, x: g.position.x, y: g.position.y, z: g.position.z, vx: dx * R(1.5, 3) || R(-2, 2), vy: R(2.5, 6), w: R(-7, 7), t: 0 }); }
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 4), std({ color: '#B5763F' })); j.position.set(x + s * 1.33, RY + 0.11, -1.2 - i * 0.6); j.rotation.z = s * Math.PI / 2; gap.add(j); }
  }
  function resetRoof() {
    broken = false; for (const m of high) m.visible = false; attic.visible = true; out.visible = false; gap.clear(); flying.length = 0;
    for (const g of beam.children) { g.visible = true; g.position.y = RY + 0.11; g.position.z = -1.8; g.position.x = g.userData.x ?? (g.userData.x = g.position.x); g.rotation.set(0, 0, 0); }
  }
  resetRoof();
  movers.push(now => { const dt = Math.min(0.05, Math.max(0, now - last)); last = now; for (const f of flying) { if (!f.g.visible) continue; f.t += dt; f.vy -= 8 * dt; f.g.position.x += f.vx * dt; f.g.position.y += f.vy * dt; f.g.position.z += 0.6 * dt; f.g.rotation.z += f.w * dt; if (f.t > 1.6) f.g.visible = false; } });

  return { movers, update, breakRoof, resetRoof };
}
