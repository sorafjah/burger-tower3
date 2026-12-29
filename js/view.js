// 3Dの画面：具材・お店・町・空・宇宙・つぶつぶ・カメラ
import * as THREE from 'three';
import { KINDS } from './core.js';
import { makeMesh, canvasTex, std, envMap } from './food.js';
import { createWorld } from './world.js';
const V = THREE.Vector3, R = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, UP = new V(0, 1, 0);
export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), FOV = 48, camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 600);
  scene.environment = envMap(renderer); scene.environmentIntensity = 0.45;
  const hemi = new THREE.HemisphereLight('#ffffff', '#f3c48a', 1.15), sun = new THREE.DirectionalLight('#fff3df', 2.1), rim = new THREE.DirectionalLight('#bfe4ff', 0.9);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -7, near: 0.5, far: 40 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  rim.position.set(-5, 4, -6); const front = new THREE.DirectionalLight('#fff4e4', 0.95); front.position.set(1.5, 3, 9); scene.add(hemi, sun, sun.target, rim, front);

  const world = createWorld(scene);
  const movers = world.movers;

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
  const flag = new THREE.Group(); scene.add(flag); flag.visible = false;
  {
    const mt = new THREE.MeshBasicMaterial({ color: '#E5432D' }), dm = new THREE.MeshBasicMaterial({ color: '#FFF4DF' });
    for (let i = 0; i < 17; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.02), dm); d.position.set(-3.2 + i * 0.4, 0, -0.95); flag.add(d); }
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8), std({ color: '#7A3E1D' })); p.position.set(3.1 * s, 0.42, -0.95); const cg = new THREE.PlaneGeometry(0.7, 0.44, 8, 1); cg.translate(0.35, 0, 0); const c = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#E5432D', side: 2 })); c.position.set(3.1 * s, 0.66, -0.95); if (s > 0) c.scale.x = -1; flag.add(p, c); movers.push(t => { const a = cg.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 7 - t * 6) * 0.07 * a.getX(i) * 1.6); a.needsUpdate = true; }); }
  }

  // ---- つぶつぶ
  const PN = 260, parts = Array.from({ length: PN }, () => ({ l: 0 })), pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ color: '#fff' }), PN); pm.frustumCulled = false; scene.add(pm); let pi = 0; const col = new THREE.Color();
  function burst(x, y, z, n, cols, sp, up, size, life = 0.7) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), p = parts[pi]; Object.assign(p, { x, y, z, vx: Math.cos(a) * R(0.3, 1) * sp, vz: Math.sin(a) * R(0.2, 1) * sp * 0.8, vy: R(0.3, 1) * up, s: size * R(0.5, 1.2), l: life * R(0.6, 1.1), L: life }); pm.setColorAt(pi, col.set(cols[i % cols.length])); pi = (pi + 1) % PN; } if (pm.instanceColor) pm.instanceColor.needsUpdate = true; }
  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), pv = new V(), sv = new V();
  function stepParts(dt) { for (let i = 0; i < PN; i++) { const p = parts[i]; if (p.l > 0) { p.l -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < -0.05 && Math.abs(p.x) < 6) { p.y = -0.05; p.vx *= 0.8; p.vz *= 0.8; p.vy = 0; } } const s = p.l > 0 ? p.s * Math.min(1, p.l / p.L * 2.5) : 0; mtx.compose(pv.set(p.x || 0, p.y || 0, p.z || 0), q0, sv.setScalar(s)); pm.setMatrixAt(i, mtx); } pm.instanceMatrix.needsUpdate = true; }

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
    for (const e of extra) { const m = meshOf(e, e.key); m.position.set(e.x, e.y, e.z); if (e.q) m.quaternion.copy(e.q); else m.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); const s = e.sq || 0; m.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); }
    for (const [o, m] of vis) if (!m.userData.seen) { scene.remove(m); vis.delete(o); }
  }

  // ---- カメラ：下のバンズから てっぺんまで ぜんぶ入れて、下から見上げる
  const cam = { x: 0, y: 2, z: 9, half: 3, mid: 2, shake: 0, init: false }, tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2)); let W = 1, HH = 1, base = 3, time = 0;
  function resize() { W = innerWidth; HH = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, HH, false); camera.aspect = W / HH; base = Math.max(2.9, 2.2 / camera.aspect); }
  addEventListener('resize', resize); resize();
  // topY：タワーのてっぺん。o.head：その上に あけておく高さ
  function update(dt, topY, o = {}) {
    time += dt; const k = cam.init ? 1 - Math.exp(-dt * (o.rate || 2.4)) : 1, floor = -0.55;
    const half = Math.max(base, (topY + (o.head ?? 3.4) - floor) / 2, (o.span || 0) / camera.aspect) * (o.zoom || 1), mid = o.mid ?? floor + half;
    cam.half += (half - cam.half) * k; cam.mid += (mid - cam.mid) * k; cam.x += ((o.x ?? 0) - cam.x) * k; cam.init = true; cam.shake *= Math.exp(-dt * 4.2);
    const z = cam.half / tan, tall = clamp((cam.half - 3) / 5, 0, 1);
    cam.z = z; cam.y = Math.max(0.7, cam.mid * (0.9 - 0.65 * tall));   // 高くなるほど 下から見上げる
    const sh = cam.shake, sx = Math.sin(time * 71) * sh, sy = Math.cos(time * 59) * sh;
    camera.position.set(cam.x + sx, cam.y + sy + (o.lift || 0), z); camera.lookAt(cam.x + sx * 0.4, cam.mid + sy * 0.4, 0); camera.updateProjectionMatrix();
    world.update(time, topY);
    for (const f of movers) f(time);
    const reach = Math.max(8, topY + 4); Object.assign(sun.shadow.camera, { top: reach, bottom: -reach, left: -7, right: 7 }); sun.shadow.camera.updateProjectionMatrix();
    sun.position.set(2, topY * 0.5 + 16, 5); sun.target.position.set(0, topY * 0.5, 0); stepParts(dt * (o.slow ?? 1)); renderer.render(scene, camera);
  }
  const pr = new V();
  const view = { breakRoof: world.breakRoof, resetRoof: world.resetRoof, renderer, scene, camera, cam, plate, face: k => face(k), flag, burst, sync, update, resize, perPx: () => 2 * cam.half / HH,
    screen(x, y) { pr.set(x, y, 0).project(camera); return [(pr.x * 0.5 + 0.5) * W, (-pr.y * 0.5 + 0.5) * HH]; } };
  return view;
}
