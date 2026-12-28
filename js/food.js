// 具材の3Dモデル（ハンバーガータワー2のものをもとに、厚みと顔などを足した）
import * as THREE from 'three';
import { KINDS } from './core.js';
const CFG = { kinds: KINDS, plateKind: KINDS.bun };
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
function speckle(ctx, w, h, base, dots, n, size) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = dots[i % dots.length];
    ctx.globalAlpha = 0.25 + Math.random() * 0.4;
    ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, Math.random() * size + 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function roundedDiscGeo(r, h, bevel, seg = 40) {
  const b = Math.min(bevel, h / 2 - 0.001), pts = [new THREE.Vector2(0, -h / 2)];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, -h / 2 + b + Math.sin(a) * b)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); }
  pts.push(new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(pts, seg);
}
function wavyGeo(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  return geo;
}
const MAT = {};
function mat(key, make) { return MAT[key] || (MAT[key] = make()); }
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.75 }, o));

function makeMesh(key) {
  const K = key === 'bun' ? CFG.plateKind : CFG.kinds[key];
  const grp = new THREE.Group();
  const add = (geo, m, y = 0) => { const me = new THREE.Mesh(geo, m); me.position.y = y; me.castShadow = true; me.receiveShadow = true; grp.add(me); return me; };
  if (key === 'bun') {
    add(roundedDiscGeo(K.r, K.h, 0.09), mat('bun', () => std({ color: '#D98C3A', roughness: 0.6 })));
    add(new THREE.CylinderGeometry(K.r * 0.9, K.r * 0.9, 0.012, 40), mat('crumb', () => std({ map: canvasTex(128, 128, (c, w, h) => speckle(c, w, h, '#F6D9A8', ['#E8C189', '#FFF1D6'], 300, 2)) })), K.h / 2 - 0.002);
  } else if (key === 'topbun') {
    const pts = [new THREE.Vector2(0, -K.h / 2), new THREE.Vector2(K.r - 0.05, -K.h / 2), new THREE.Vector2(K.r, -K.h / 2 + 0.05)];
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; pts.push(new THREE.Vector2(K.r * Math.cos(a), -K.h / 2 + 0.05 + (K.h - 0.05) * Math.pow(Math.sin(a), 0.85))); }
    add(new THREE.LatheGeometry(pts, 40), mat('topbun', () => std({ color: '#D98C3A', roughness: 0.5 })));
    const seedGeo = new THREE.SphereGeometry(0.035, 8, 6); seedGeo.scale(1, 0.45, 0.6);
    const sm = mat('seed', () => std({ color: '#FFF1D0' }));
    for (let i = 0; i < 18; i++) {
      const a = 0.35 + Math.random() * 0.95, ph = Math.random() * Math.PI * 2;
      const rr = K.r * Math.cos(a) * 0.97, y = -K.h / 2 + 0.05 + (K.h - 0.05) * Math.pow(Math.sin(a), 0.85) + 0.01;
      const s = new THREE.Mesh(seedGeo, sm); s.position.set(rr * Math.cos(ph), y, rr * Math.sin(ph));
      s.rotation.set(0, -ph, (Math.PI / 2 - a) * 0.9); grp.add(s);
    }
  } else if (key === 'skewer') {
    add(new THREE.CylinderGeometry(0.035, 0.02, K.h, 10), mat('stick', () => std({ color: '#F0CE8E' })));
    const ol = add(new THREE.SphereGeometry(0.15, 20, 14), mat('olive', () => std({ color: '#7DB63A', roughness: 0.35 })), K.h / 2 - 0.02); ol.scale.y = 1.15;
    add(new THREE.SphereGeometry(0.06, 12, 8), mat('pimento', () => std({ color: '#E5432D', roughness: 0.4 })), K.h / 2 + 0.14);
  } else if (key === 'patty') {
    add(roundedDiscGeo(K.r, K.h, 0.09), mat('patty', () => std({ roughness: 0.95,
      map: canvasTex(256, 128, (c, w, h) => speckle(c, w, h, '#74391A', ['#4E230D', '#9A5328', '#3A1A08'], 900, 3)) })));
  } else if (key === 'cheese') {
    const geo = wavyGeo(new THREE.BoxGeometry(K.w, K.h, K.d, 10, 1, 10), (v) => {
      const d = Math.max(Math.abs(v.x), Math.abs(v.z)); v.y -= Math.max(0, d - 0.38) * 0.35;
    });
    add(geo, mat('cheese', () => std({ color: '#FFC52E', roughness: 0.45 })));
  } else if (key === 'lettuce') {
    const geo = wavyGeo(new THREE.CylinderGeometry(K.r, K.r * 0.96, K.h, 72, 1), (v) => {
      const th = Math.atan2(v.z, v.x), rad = Math.hypot(v.x, v.z);
      if (rad > 0.01) { const f = 1 + 0.07 * Math.sin(9 * th) + 0.04 * Math.sin(17 * th + 1); v.x *= f; v.z *= f; v.y += 0.03 * Math.sin(11 * th) * (rad / K.r); }
    });
    add(geo, mat('lettuce', () => std({ color: '#6CC24A', roughness: 0.6, flatShading: true })));
  } else if (key === 'tomato') {
    const top = mat('tomTop', () => std({ roughness: 0.4, map: canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#D9342B'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#F06B55'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#E2463A';
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.beginPath(); c.ellipse(w / 2 + Math.cos(a) * w * 0.24, h / 2 + Math.sin(a) * h * 0.24, w * 0.12, w * 0.08, a, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#FFE7A6';
      for (let i = 0; i < 5; i++) for (let s = 0; s < 4; s++) { const a = i / 5 * Math.PI * 2 + (s - 1.5) * 0.12; c.beginPath(); c.ellipse(w / 2 + Math.cos(a) * w * 0.25, h / 2 + Math.sin(a) * h * 0.25, 5, 3, a, 0, Math.PI * 2); c.fill(); }
    }) }));
    add(new THREE.CylinderGeometry(K.r, K.r, K.h, 40), [mat('tomSide', () => std({ color: '#D9342B', roughness: 0.4 })), top, top]);
  } else if (key === 'egg') {
    const geo = wavyGeo(new THREE.CylinderGeometry(K.r, K.r, K.h * 0.55, 56, 1), (v) => {
      const th = Math.atan2(v.z, v.x), f = 1 + 0.07 * Math.sin(5 * th) + 0.05 * Math.sin(3 * th + 2); v.x *= f; v.z *= f;
    });
    add(geo, mat('white', () => std({ color: '#FFFDF5', roughness: 0.5 })), -K.h * 0.2);
    const yolk = new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); yolk.scale(1, 0.55, 1);
    const y = add(yolk, mat('yolk', () => std({ color: '#FFB81C', roughness: 0.3 })), -K.h * 0.2 + K.h * 0.27);
    y.position.x = 0.08; y.position.z = 0.04;
  } else if (key === 'bacon') {
    const geo = wavyGeo(new THREE.BoxGeometry(K.w, K.h, K.d, 30, 1, 2), (v) => { v.y += 0.035 * Math.sin(v.x * 9); });
    add(geo, mat('bacon', () => std({ roughness: 0.55, map: canvasTex(64, 128, (c, w, h) => {
      const bands = ['#B8352C', '#F2B6A8', '#C8443A', '#F6CFC4', '#A82E25', '#E07B6A', '#B8352C'];
      bands.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * h / bands.length, w, h / bands.length + 1); });
    }) })));
  } else if (key === 'onion') {
    const m = mat('onion', () => std({ color: '#E3CCEE', roughness: 0.35 }));
    const t1 = new THREE.TorusGeometry(0.36, 0.045, 10, 48); t1.rotateX(Math.PI / 2);
    const t2 = new THREE.TorusGeometry(0.22, 0.04, 10, 40); t2.rotateX(Math.PI / 2);
    add(t1, m); add(t2, mat('onion2', () => std({ color: '#C79BDD', roughness: 0.35 })));
  }
  return grp;
}

export { makeMesh, canvasTex, speckle, std, roundedDiscGeo };
