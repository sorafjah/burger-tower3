// 背景：丘の上のテーブルから見た町と空。高く積むほど 夕方 → 夜 → 星空。となりに背くらべの立て看板
import * as THREE from 'three';
import { canvasTex, std } from './food.js';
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
  function draws() {
    const X = 1.95, Z = -1.05;
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.07, 20, 0.07), std({ color: '#FFF4DF', transparent: true, opacity: 0.75 })); pole.position.set(X, 10 - 0.09, Z); add(pole);
    for (let cm = 50; cm <= 550; cm += 50) {
      const y = cm / 30, big = cm % 100 === 0, tick = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.4 : 0.26, big ? 0.07 : 0.045, 0.08), new THREE.MeshBasicMaterial({ color: '#E5432D' })); tick.position.set(X, y, Z + 0.05); add(tick);
      if (big) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(192, 80, c => label(c, cm / 100 + 'm', 96, 62, 58)), depthWrite: false, fog: false })); s.scale.set(0.82, 0.34, 1); s.position.set(X + 0.42, y, Z + 0.1); add(s); }
    }
    for (const [cm, name] of [[70, 'つくえ'], [117, 'こども'], [183, 'はんばいき'], [305, 'バスケゴール'], [500, 'キリン']]) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, fog: false, map: canvasTex(384, 80, c => { c.font = '700 40px BUD, sans-serif'; const w = c.measureText(name).width + 36, x = 384 - w - 4; c.beginPath(); c.roundRect(x, 8, w, 64, 18); c.fillStyle = 'rgba(255,244,223,.92)'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#3B2216'; c.stroke(); c.fillStyle = '#3B2216'; c.fillText(name, x + 18, 55); }) }));
      s.scale.set(1.9, 0.4, 1); s.position.set(X - 1.02, cm / 30, Z + 0.1); add(s);
    }
  }
  if (document.fonts) document.fonts.load('700 40px BUD', 'つくえこどもはんばいきバスケゴールキリンm0123456789').then(draws, draws); else draws();

  const a = new THREE.Color(), b = new THREE.Color(); let cur = 0;
  function update(time, topY) {
    cur += (topY - cur) * 0.03;
    let i = 0; while (i < KEY.length - 2 && cur > KEY[i + 1][0]) i++; const k = clamp((cur - KEY[i][0]) / (KEY[i + 1][0] - KEY[i][0]), 0, 1);
    const mix = j => a.copy(KEY[i][1][j]).lerp(b.copy(KEY[i + 1][1][j]), k);
    U.top.value.copy(mix(0)); U.bot.value.copy(mix(1)); U.sunC.value.copy(mix(2)); scene.fog.color.copy(mix(3));
    const night = clamp((cur - 4.5) / 3, 0, 1); for (const m of nightMats) m.opacity = night; nightObj.visible = night > 0.5;
  }
  return { movers, update };
}
