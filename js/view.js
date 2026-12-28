// 3Dの画面：具材・お店・町・空・宇宙・つぶつぶ・カメラ
import * as THREE from 'three';
import { KINDS } from './core.js';
import { makeMesh, canvasTex, speckle, std } from './food.js';
const V = THREE.Vector3, R = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, UP = new V(0, 1, 0);
export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), FOV = 40, camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  const hemi = new THREE.HemisphereLight('#ffffff', '#f3c48a', 1.7), sun = new THREE.DirectionalLight('#fff3df', 2.3), rim = new THREE.DirectionalLight('#bfe4ff', 0.9);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -7, near: 0.5, far: 40 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  rim.position.set(-5, 4, -6); const front = new THREE.DirectionalLight('#fff4e4', 0.95); front.position.set(1.5, 3, 9); scene.add(hemi, sun, sun.target, rim, front);

  // ---- 空（高さで色がかわる）
  const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying float h; void main(){ h = position.y*.5+.5; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: 'uniform vec3 a,b; varying float h; void main(){ gl_FragColor = vec4(mix(b,a,smoothstep(0.,1.,h)),1.);\n#include <colorspace_fragment>\n}' }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const SKY = [[0, '#6CC6EC', '#CDEFF0'], [14, '#4FB2EE', '#BFE9F7'], [28, '#2F86DE', '#9BD6F6'], [40, '#23439F', '#6C8FE0'], [50, '#12154A', '#4A3E94'], [64, '#070719', '#1D1950']].map(([y, a, b]) => [y, new THREE.Color(a), new THREE.Color(b)]);
  function setSky(y) { let i = 0; while (i < SKY.length - 2 && y > SKY[i + 1][0]) i++; const k = clamp((y - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]), 0, 1); skyU.a.value.lerpColors(SKY[i][1], SKY[i + 1][1], k); skyU.b.value.lerpColors(SKY[i][2], SKY[i + 1][2], k); }

  // ---- テーブル
  {
    const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#FFF7EC'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(229,67,45,.6)'; c.fillRect(0, 0, w / 2, h); c.fillRect(0, 0, w, h / 2); }, [11, 5]);
    const t = new THREE.Mesh(new THREE.BoxGeometry(11, 0.3, 5), std({ map: tex, roughness: 0.95 })); t.position.set(0, -0.24, -0.3); t.receiveShadow = true;
    const tex2 = tex.clone(); tex2.repeat.set(11, 1.4); tex2.needsUpdate = true;
    const f = new THREE.Mesh(new THREE.BoxGeometry(11.04, 1.5, 0.1), std({ map: tex2, roughness: 0.95 })); f.position.set(0, -0.84, 2.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.6, 9, 4.4), std({ color: '#B5703A' })); body.position.set(0, -5, -0.4); scene.add(t, f, body);
  }

  // ---- 背景（高く積むと下へ流れていく）
  const bg = new THREE.Group(); scene.add(bg); const movers = [];
  const box = (w, h, d, col, x, y, z, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std({ color: col, roughness: 0.9, ...o })); m.position.set(x, y, z); bg.add(m); return m; };
  {
    const wall = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#8FD6CC'; c.fillRect(0, 0, w, h); c.fillStyle = '#A4E0D7'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.beginPath(); c.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 10, 0, 7); c.fill(); } }, [8, 2.2]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(60, 16, 0.6), new THREE.MeshBasicMaterial({ map: wall })); m.position.set(0, 0.6, -6.3); bg.add(m);
    box(60, 2.6, 0.7, '#E9A24B', 0, -2.6, -6.25); box(60, 0.18, 0.9, '#FFF4DF', 0, -1.25, -6.2);
    // たなと びん
    for (const [sx, sy] of [[-5.4, 2.2], [5.4, 2.2], [-5.4, 4.6], [5.4, 4.6]]) {
      box(4.6, 0.16, 0.9, '#A9632E', sx, sy, -5.6);
      const cols = ['#E5432D', '#F6B92B', '#4FAE3C', '#FFF4DF', '#7A3E1D'];
      for (let i = 0; i < 6; i++) { const c = cols[(i + (sy > 3 ? 2 : 0) + (sx > 0 ? 1 : 0)) % 5], x = sx - 1.85 + i * 0.74, g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.8, 16), std({ color: c, roughness: 0.4 })); b.position.y = 0.4; const n = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 16), std({ color: i % 2 ? c : '#FFF4DF' })); n.position.y = 1; g.add(b, n); g.position.set(x, sy + 0.08, -5.6); bg.add(g); }
    }
    // メニュー板
    const menu = canvasTex(512, 320, (c, w, h) => { c.fillStyle = '#4A2A18'; c.fillRect(0, 0, w, h); c.fillStyle = '#FFF4DF'; c.fillRect(16, 16, w - 32, h - 32); const B = (x, y, s) => { const L = [['#D98C3A', 0, 40], ['#7DC24A', 40, 12], ['#74391A', 52, 22], ['#FFC52E', 74, 10], ['#D98C3A', 84, 24]]; for (const [col, dy, hh] of L) { c.fillStyle = col; c.beginPath(); c.roundRect(x - 55 * s, y + dy * s, 110 * s, hh * s, dy === 0 ? [40 * s, 40 * s, 4, 4] : 6 * s); c.fill(); } }; B(110, 90, 1.1); B(260, 70, 1.4); B(415, 90, 1.1); c.fillStyle = '#E5432D'; for (const x of [110, 260, 415]) c.fillRect(x - 42, 250, 84, 12); });
    const mb = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.1), new THREE.MeshLambertMaterial({ map: menu })); mb.position.set(0, 4.4, -5.9); bg.add(mb);
    // しましまの ひさし
    for (let i = 0; i < 34; i++) { const s = box(1.5, 0.22, 2.6, i % 2 ? '#FFF4DF' : '#E5432D', -25 + i * 1.5, 8.7, -5.6); s.rotation.x = 0.5; }
    // 町
    const win = (base, on) => canvasTex(128, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = Math.random() < 0.3 ? '#FFE9A8' : on; c.fillRect(x * 32 + 7, y * 32 + 7, 18, 19); } });
    const T = [['#F2B48C', '#8EC7DA'], ['#F7D98B', '#8EC7DA'], ['#B9D8A6', '#7FB6D0'], ['#E99A8B', '#A9DDEA'], ['#C7B6E3', '#8AB7DD'], ['#FFF0D6', '#83BFD8']].map(a => win(...a));
    for (let row = 0; row < 3; row++) for (let i = 0; i < 17; i++) {
      const w = R(2.6, 4), h = R(12, 18) + row * 5, tx = T[(i * 5 + row * 2) % 6], m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), new THREE.MeshLambertMaterial({ map: tx, color: ['#ffffff', '#d9ecf6', '#b8dcee'][row] }));
      m.position.set(-34 + i * 4.2 + row * 1.6, h / 2 - 5, -12 - row * 6); bg.add(m);
      if (i % 3 === 0) { const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 2.2, 4), std({ color: ['#D9583F', '#4E93B8', '#E0A33A'][row] })); r.rotation.y = Math.PI / 4; r.position.set(m.position.x, h - 5 + 1.1, m.position.z); bg.add(r); }
    }
    // 雲
    const cm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#9fc3dd', emissiveIntensity: 0.35 }), sg = new THREE.SphereGeometry(1, 18, 12);
    for (let i = 0; i < 26; i++) { const g = new THREE.Group(), n = 5; for (let k = 0; k < n; k++) { const s = new THREE.Mesh(sg, cm), q = 1 - Math.abs(k - 2) / 3.2; s.scale.set(1.25 * q + 0.3, 0.85 * q + 0.15, 0.8 * q + 0.2); s.position.set((k - 2) * 1.05, q * 0.35, R(-0.3, 0.3)); g.add(s); } g.scale.setScalar(R(0.8, 1.7)); g.position.set(R(-18, 18), 17 + i * 1.15, R(-20, -8)); bg.add(g); movers.push(t => { g.position.x = ((g.position.x + 26 + 0.004 * (i % 3 + 1)) % 52) - 26; }); }
    // 気球
    { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 18), std({ map: canvasTex(256, 32, (c, w, h) => { ['#E5432D', '#FFF4DF', '#F6B92B', '#FFF4DF', '#4FAE3C', '#FFF4DF', '#4E93B8', '#FFF4DF'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 32, 0, 32, h); }); }) })); b.scale.y = 1.15; const k = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), std({ color: '#9A5B2A' })); k.position.y = -2.4; g.add(b, k); bg.add(g); movers.push(t => g.position.set(-3.6 + Math.sin(t * 0.2) * 1.2, 23 + Math.sin(t * 0.6) * 0.4, -6)); }
    // 鳥
    for (let i = 0; i < 5; i++) { const g = new THREE.Group(), wg = new THREE.PlaneGeometry(0.7, 0.24); wg.translate(0.35, 0, 0); const mt = new THREE.MeshBasicMaterial({ color: '#ffffff', side: 2 }), a = new THREE.Mesh(wg, mt), b = new THREE.Mesh(wg, mt); b.rotation.y = Math.PI; a.rotation.x = b.rotation.x = -0.9; const A = new THREE.Group(), B = new THREE.Group(); A.add(a); B.add(b); g.add(A, B); bg.add(g); movers.push(t => { const f = Math.sin(t * 7 + i) * 0.5; A.rotation.z = f; B.rotation.z = -f; g.position.set(((t * 1.1 + i * 0.9) % 24) - 12, 19 + (i % 3) * 0.7 + Math.sin(t + i) * 0.2, -5.5 - i * 0.2); }); }
    // 星・月・わっかの星・UFO
    const sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { sp[i * 3] = R(-45, 45); sp[i * 3 + 1] = 44 + Math.pow(Math.random(), 0.8) * 110; sp[i * 3 + 2] = R(-34, -26); }
    const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); bg.add(new THREE.Points(stg, new THREE.PointsMaterial({ color: '#FFF3C8', size: 0.52, transparent: true, map: canvasTex(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }), depthWrite: false })));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 24), std({ roughness: 1, emissive: '#6b6248', emissiveIntensity: 0.5, map: canvasTex(256, 128, (c, w, h) => speckle(c, w, h, '#F3E7B8', ['#D9CB95', '#CDBE88'], 46, 11)) })); moon.position.set(4.6, 53, -13); bg.add(moon);
    const sat = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(1.8, 32, 20), std({ color: '#F2A65A', emissive: '#7a3d1a', emissiveIntensity: 0.4 })), ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.5, 60), new THREE.MeshBasicMaterial({ color: '#FFE3A8', side: 2, transparent: true, opacity: 0.8 })); ring.rotation.x = 1.25; sat.add(ball, ring); sat.rotation.z = 0.35; sat.position.set(-5.5, 63, -14); bg.add(sat);
    const ufo = new THREE.Group(), u1 = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), std({ color: '#C9D3E6', metalness: 0.5, roughness: 0.3 })), u2 = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), std({ color: '#8EF0D0', emissive: '#2aa07c', emissiveIntensity: 0.6 })); u1.scale.y = 0.26; u2.position.y = 0.22; ufo.add(u1, u2); for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#FFD84A' : '#FF7B6A' })); l.position.set(Math.cos(i * 0.785) * 0.95, 0, Math.sin(i * 0.785) * 0.95); ufo.add(l); } bg.add(ufo); movers.push(t => { ufo.position.set(Math.sin(t * 0.5) * 4, 57.5 + Math.sin(t * 1.3) * 0.5, -5); ufo.rotation.y = t; ufo.rotation.z = Math.cos(t * 0.5) * 0.2; });
  }

  // ---- 下のバンズ（顔つき）とおさら
  const plate = new THREE.Group(); scene.add(plate); let face;
  {
    const H = KINDS.bun.h, dish = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.84, 0.08, 56), std({ color: '#FFFFFF', roughness: 0.25 })); dish.position.y = -0.045; dish.castShadow = dish.receiveShadow = true;
    const rm = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.026, 8, 56), std({ color: '#E5432D', roughness: 0.4 })); rm.rotation.x = Math.PI / 2;
    const bun = makeMesh('bun'); bun.position.y = H / 2; plate.add(dish, rm, bun);
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 128; const cx = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const fm = new THREE.Mesh(new THREE.CylinderGeometry(KINDS.bun.r + 0.006, KINDS.bun.r + 0.006, H * 0.92, 24, 1, true, -0.72, 1.44), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); fm.position.y = H / 2; plate.add(fm);
    let cur = ''; face = k => {
      if (k === cur) return; cur = k; const c = cx; c.clearRect(0, 0, 384, 128); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = '#3B2216'; c.lineWidth = 9;
      const E = [126, 258], ln = (...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }, dot = (x, y, r, col = '#3B2216') => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
      for (const x of [84, 300]) { c.fillStyle = 'rgba(229,90,70,.5)'; c.beginPath(); c.ellipse(x, 82, 21, 13, 0, 0, 7); c.fill(); }
      if (k === 'smile' || k === 'worry') { for (const x of E) { dot(x, 52, 16); dot(x + 5, 46, 5.5, '#fff'); } c.beginPath(); k === 'smile' ? c.arc(192, 62, 21, 0.35, Math.PI - 0.35) : c.arc(192, 98, 16, Math.PI + 0.4, -0.4); c.stroke(); }
      if (k === 'happy') { for (const x of E) { c.beginPath(); c.arc(x, 60, 17, Math.PI + 0.2, -0.2); c.stroke(); } c.fillStyle = '#A32B1E'; c.beginPath(); c.arc(192, 62, 25, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); }
      if (k === 'panic') { for (const x of E) { dot(x, 52, 25); dot(x, 52, 18, '#fff'); dot(x, 52, 7); } c.fillStyle = '#A32B1E'; c.beginPath(); c.ellipse(192, 88, 19, 23, 0, 0, 7); c.fill(); c.stroke(); }
      if (k === 'dizzy') { for (const x of E) { ln([x - 15, 38], [x + 15, 66]); ln([x + 15, 38], [x - 15, 66]); } ln([164, 92], [178, 82], [192, 92], [206, 82], [220, 92]); }
      tx.needsUpdate = true;
    }; face('smile');
  }

  // ---- 自己ベストの旗と点線
  const flag = new THREE.Group(); scene.add(flag); flag.visible = false; let cloth;
  {
    const mt = new THREE.MeshBasicMaterial({ color: '#E5432D' }), dm = new THREE.MeshBasicMaterial({ color: '#FFF4DF' });
    for (let i = 0; i < 17; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.02), dm); d.position.set(-3.2 + i * 0.4, 0, -0.95); flag.add(d); }
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8), std({ color: '#7A3E1D' })); p.position.set(3.1 * s, 0.42, -0.95); const cg = new THREE.PlaneGeometry(0.7, 0.44, 8, 1); cg.translate(0.35, 0, 0); const c = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#E5432D', side: 2 })); c.position.set(3.1 * s, 0.66, -0.95); if (s > 0) c.scale.x = -1; flag.add(p, c); movers.push(t => { const a = cg.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 7 - t * 6) * 0.07 * a.getX(i) * 1.6); a.needsUpdate = true; }); }
  }

  // ---- つぶつぶ
  const PN = 260, parts = Array.from({ length: PN }, () => ({ l: 0 })), pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: '#fff' }), PN); pm.frustumCulled = false; scene.add(pm); let pi = 0; const col = new THREE.Color();
  function burst(x, y, z, n, cols, sp, up, size, life = 0.7) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), p = parts[pi]; Object.assign(p, { x, y, z, vx: Math.cos(a) * R(0.3, 1) * sp, vz: Math.sin(a) * R(0.2, 1) * sp * 0.8, vy: R(0.3, 1) * up, s: size * R(0.5, 1.2), l: life * R(0.6, 1.1), L: life }); pm.setColorAt(pi, col.set(cols[i % cols.length])); pi = (pi + 1) % PN; } if (pm.instanceColor) pm.instanceColor.needsUpdate = true; }
  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), pv = new V(), sv = new V();
  function stepParts(dt) { for (let i = 0; i < PN; i++) { const p = parts[i]; if (p.l > 0) { p.l -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < -0.05 && Math.abs(p.x) < 5.4) { p.y = -0.05; p.vx *= 0.8; p.vz *= 0.8; p.vy = 0; } } const s = p.l > 0 ? p.s * Math.min(1, p.l / p.L * 2.5) : 0; mtx.compose(pv.set(p.x || 0, p.y || 0, p.z || 0), q0, sv.setScalar(s)); pm.setMatrixAt(i, mtx); } pm.instanceMatrix.needsUpdate = true; }

  // ---- 具材の見た目を合わせる
  const vis = new Map(), ql = new THREE.Quaternion(), qy = new THREE.Quaternion(), ZZ = new V(0, 0, -1);
  const meshOf = (o, key) => { let m = vis.get(o); if (!m) { m = makeMesh(key); scene.add(m); vis.set(o, m); } m.userData.seen = true; return m; };
  function sync(g, extra) {
    for (const m of vis.values()) m.userData.seen = false;
    plate.position.x = g.x;
    for (const p of g.pieces) {
      const m = meshOf(p, p.key);
      if (p.body) { m.position.copy(p.body.position); m.quaternion.copy(p.body.quaternion); m.scale.setScalar(1); continue; }
      m.position.set(p.x, p.y, 0); m.quaternion.copy(ql.setFromAxisAngle(ZZ, p.a)).multiply(qy.setFromAxisAngle(UP, p.spin));
      const k = p.age < 0.42 ? Math.sin(p.age * 22) * Math.exp(-p.age * 7) * 0.42 : 0; m.scale.set(1 + k * 0.45, 1 - k, 1 + k * 0.45);
    }
    const f = g.falling; if (f) { const m = meshOf(f, f.key); m.position.set(f.x, f.y + (f.hover ? Math.sin(f.spin * 2.4) * 0.09 : 0), 0); m.quaternion.setFromAxisAngle(UP, f.spin); m.scale.setScalar(1); }
    for (const e of extra) { const m = meshOf(e, e.key); m.position.set(e.x, e.y, e.z); if (e.q) m.quaternion.copy(e.q); else m.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); const s = e.sq || 0; m.scale.set(1 + s * 0.5, (e.len ? e.len / KINDS.skewer.h : 1) * (1 - s), 1 + s * 0.5); }
    for (const [o, m] of vis) if (!m.userData.seen) { scene.remove(m); vis.delete(o); }
  }

  // ---- カメラ
  const cam = { x: 0, y: 2, z: 9, alt: 0, shake: 0, zoom: 1, init: false }, tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2)); let W = 1, HH = 1, halfV = 3, time = 0;
  function resize() { W = innerWidth; HH = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, HH, false); camera.aspect = W / HH; halfV = Math.max(3.15, 3.35 / camera.aspect); }
  addEventListener('resize', resize); resize();
  function update(dt, topX, topY, o = {}) {
    time += dt; const low = halfV * 0.5 - 0.25, ty = o.y ?? Math.max(low, topY + 1.4), k = cam.init ? 1 - Math.exp(-dt * (o.rate || 3.2)) : 1, z = halfV / tan * (o.zoom || 1);
    cam.x += ((o.x ?? topX * 0.45) - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (z - cam.z) * k; cam.alt += (Math.max(0, (o.alt ?? topY) - 0.95) - cam.alt) * k; const al = cam.alt; cam.init = true; cam.shake *= Math.exp(-dt * 4.2);
    const sh = cam.shake, sx = Math.sin(time * 71) * sh, sy = Math.cos(time * 59) * sh;
    camera.position.set(cam.x + sx, cam.y + cam.z * 0.13 + sy, cam.z); camera.lookAt(cam.x + sx * 0.4, cam.y - 0.1 + sy * 0.4, 0); camera.updateProjectionMatrix();
    const scroll = 6.6 * al + 0.95 * al * al; bg.position.y = cam.y - low - scroll; view.scroll = scroll; setSky(scroll);
    for (const f of movers) f(time);
    sun.position.set(cam.x + 1.1, cam.y + 14, 3.2); sun.target.position.set(cam.x, cam.y - 2, 0); stepParts(dt * (o.slow ?? 1)); renderer.render(scene, camera);
  }
  const pr = new V();
  const view = { renderer, scene, camera, cam, plate, face: k => face(k), flag, burst, sync, update, resize, scroll: 0, halfW: () => halfV * camera.aspect, perPx: () => 2 * halfV / HH, low: () => halfV * 0.5 - 0.25,
    screen(x, y) { pr.set(x, y, 0).project(camera); return [(pr.x * 0.5 + 0.5) * W, (-pr.y * 0.5 + 0.5) * HH]; } };
  return view;
}
