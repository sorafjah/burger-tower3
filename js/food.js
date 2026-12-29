// 具材の3Dモデル。形とテクスチャはすべてコードで作る。一度作ったものは使い回す
import * as THREE from 'three';
import { KINDS } from './core.js';
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 4;
  return t;
}
const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.75 }, o));
const gloss = o => new THREE.MeshPhysicalMaterial(Object.assign({ roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }, o));
const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const C = s => new THREE.Color(s);

// 映りこみ用の やわらかい明かり
function envMap(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(64, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dff0ff'); g.addColorStop(0.5, '#fff6e6'); g.addColorStop(0.56, '#c99a6a'); g.addColorStop(1, '#6a4a32'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) })));
  for (const [x, y, z, r] of [[-5, 6, 5, 1.6], [6, 3, 3, 1]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5) })); m.position.set(x, y, z); s.add(m); }
  const t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

function blotch(c, w, h, cols, n, r0, r1, a = 0.6) {
  for (let i = 0; i < n; i++) { const x = R(0, w), y = R(0, h), r = R(r0, r1); c.globalAlpha = a * R(0.4, 1); c.fillStyle = cols[i % cols.length]; for (const dx of [-w, 0, w]) { c.beginPath(); c.arc(x + dx, y, r, 0, TAU); c.fill(); } }
  c.globalAlpha = 1;
}
// 断面の線 [[半径, 高さ], …] を ぐるっと回した形。f で 1点ずつ ゆがめる・色をつける
function lathe(profile, seg, f, color) {
  const pts = new THREE.SplineCurve(profile.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(profile.length * 5);
  for (const p of pts) p.x = Math.max(0, p.x);
  const g = new THREE.LatheGeometry(pts, seg), p = g.attributes.position, v = new THREE.Vector3(), cols = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const th = Math.atan2(v.x, v.z), rad = Math.hypot(v.x, v.z);
    if (f) f(v, th, rad); p.setXYZ(i, v.x, v.y, v.z);
    if (color) { const c = color(v, th, rad); cols.push(c.r, c.g, c.b); }
  }
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  // つぎめの影を消す
  const n = g.attributes.normal, m = pts.length, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < m; i++) { a.fromBufferAttribute(n, i); b.fromBufferAttribute(n, seg * m + i); a.add(b).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(seg * m + i, a.x, a.y, a.z); }
  return g;
}
// でこぼこ（なめらかな ゆらぎ）
const bumpy = (x, y, z) => Math.sin(x * 13 + z * 7) * Math.sin(z * 11 - y * 17) + 0.6 * Math.sin(x * 29 - z * 23 + y * 31);

const BUILD = {
  bun(K, add) {
    const h = K.h / 2, r = K.r;
    const crust = std({ roughness: 0.55, map: canvasTex(256, 128, (c, w, ht) => { const g = c.createLinearGradient(0, 0, 0, ht); g.addColorStop(0, '#F3C47A'); g.addColorStop(0.3, '#E09A45'); g.addColorStop(1, '#B9691F'); c.fillStyle = g; c.fillRect(0, 0, w, ht); blotch(c, w, ht, ['#C77A2A', '#F0B766'], 160, 1, 5, 0.35); }) });
    add(lathe([[0, -h], [r * 0.82, -h], [r * 0.97, -h * 0.55], [r, h * 0.1], [r * 0.97, h * 0.75], [r * 0.88, h], [0, h]], 56), crust);
    const crumb = std({ roughness: 0.95, map: canvasTex(256, 256, (c, w, ht) => { c.fillStyle = '#F8DDAA'; c.fillRect(0, 0, w, ht); blotch(c, w, ht, ['#E3B675', '#FFF2D4'], 700, 1, 5, 0.7); }) });
    const top = add(new THREE.CircleGeometry(r * 0.89, 48), crumb, h + 0.004); top.rotation.x = -Math.PI / 2;
  },
  topbun(K, add) {
    const h = K.h / 2, r = K.r, H = K.h - 0.04;
    const dome = a => [r * 1.02 * Math.pow(Math.cos(a), 0.8), -h + 0.04 + H * Math.pow(Math.sin(a), 0.9)];
    const prof = [[0, -h], [r * 0.8, -h], [r * 0.96, -h + 0.01]]; for (let i = 0; i <= 8; i++) prof.push(dome(i / 8 * Math.PI / 2)); prof[prof.length - 1][0] = 0;
    add(lathe(prof, 56, null, v => C('#F4C57A').lerp(C('#C4701F'), THREE.MathUtils.smoothstep(v.y, -h + 0.04, h))), gloss({ vertexColors: true, roughness: 0.45, clearcoat: 0.45 }));
    const seed = new THREE.SphereGeometry(0.038, 8, 6); seed.scale(1, 0.4, 0.62);
    const sm = std({ color: '#FFF0C9', roughness: 0.45 });
    for (let i = 0; i < 34; i++) { const a = 0.45 + Math.sqrt(Math.random()) * 1.05, ph = i * 2.4, [rr, y] = dome(a); const s = add(seed, sm, y + 0.006); s.position.x = rr * Math.cos(ph); s.position.z = rr * Math.sin(ph); s.rotation.set(0, -ph + R(-0.8, 0.8), 0); s.rotateZ(-Math.max(0, 1.35 - a)); }
  },
  patty(K, add) {
    const h = K.h / 2, r = K.r;
    const meat = canvasTex(512, 256, (c, w, ht) => { c.fillStyle = '#7A3C1B'; c.fillRect(0, 0, w, ht); blotch(c, w, ht, ['#4A2009', '#9C5226', '#35150A', '#B56A36'], 2200, 1.5, 7, 0.8); blotch(c, w, ht, ['#E9B184'], 140, 0.8, 2, 0.8); });
    add(lathe([[0, -h], [r * 0.7, -h], [r * 0.95, -h * 0.75], [r * 1.03, 0], [r * 0.95, h * 0.75], [r * 0.7, h], [0, h]], 72, (v, th) => { const n = bumpy(v.x, v.y, v.z), f = 1 + 0.028 * n + 0.015 * Math.sin(th * 7); v.x *= f; v.z *= f; v.y += 0.012 * n; }),
      gloss({ map: meat, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
    const grill = std({ color: '#2A0F05', roughness: 0.5 });
    for (let i = -2; i <= 2; i++) { const len = 2 * Math.sqrt(Math.max(0, (r * 0.8) ** 2 - (i * 0.19) ** 2)); const b = add(new THREE.BoxGeometry(len, 0.018, 0.05), grill, h + 0.012); b.position.x = i * 0.135; b.position.z = i * 0.135; b.rotation.y = Math.PI / 4; }
  },
  cheese(K, add) {
    const w = K.w, h = K.h, g = new THREE.BoxGeometry(w, h, K.d, 28, 1, 28), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const rad = Math.hypot(v.x, v.z), over = Math.max(0, rad - 0.5), drip = 1 + 0.9 * Math.pow(Math.max(0, Math.sin(Math.atan2(v.z, v.x) * 6 + 1.3)), 4);
      if (over > 0) { const k = (0.5 + over * 0.45) / rad; v.x *= k; v.z *= k; v.y -= Math.min(0.26, over * 0.85 * drip); }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); add(g, gloss({ color: '#FFB81F', roughness: 0.38, clearcoat: 0.4 }));
  },
  lettuce(K, add) {
    const r = K.r, dark = C('#3E9A2C'), light = C('#B8EC6A'), rib = C('#D9F5A8');
    const leaf = (scale, y, turn, m) => {
      const prof = [[0, -0.028]]; for (let i = 1; i <= 8; i++) prof.push([r * i / 8, -0.028]); prof.push([r * 1.015, 0]); for (let i = 8; i >= 1; i--) prof.push([r * i / 8, 0.028]); prof.push([0, 0.028]);
      const g = lathe(prof, 112, (v, th, rad) => { const e = Math.pow(rad / r, 2.2), f = 1 + e * (0.08 * Math.sin(8 * th + turn) + 0.05 * Math.sin(19 * th)); v.x *= f * scale; v.z *= f * scale; v.y += e * (0.085 * Math.sin(10 * th + turn * 2) + 0.035 * Math.sin(23 * th)) + 0.012 * bumpy(v.x, 0, v.z); },
        (v, th, rad) => { const e = Math.min(1, rad / (r * scale)); const c = dark.clone().lerp(light, e * e); if (Math.abs(Math.sin(th * 5 + turn)) < 0.09 && e > 0.15) c.lerp(rib, 0.65); return c; });
      add(g, m, y);
    };
    const m = gloss({ vertexColors: true, roughness: 0.55, clearcoat: 0.3, side: THREE.DoubleSide });
    leaf(1, -0.028, 0, m); leaf(0.86, 0.035, 2.4, m);
  },
  tomato(K, add) {
    const h = K.h / 2, r = K.r;
    const face = canvasTex(512, 512, (c, w) => {
      const o = w / 2; c.fillStyle = '#C8221B'; c.fillRect(0, 0, w, w);
      c.fillStyle = '#F4644A'; c.beginPath(); c.arc(o, o, w * 0.45, 0, TAU); c.fill();
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.save(); c.translate(o + Math.cos(a) * w * 0.24, o + Math.sin(a) * w * 0.24); c.rotate(a); c.fillStyle = '#C92A20'; c.beginPath(); c.ellipse(0, 0, w * 0.125, w * 0.11, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,190,90,.35)'; c.beginPath(); c.ellipse(-8, 0, w * 0.07, w * 0.07, 0, 0, TAU); c.fill(); c.fillStyle = '#FFE29A'; for (let s = 0; s < 6; s++) { c.beginPath(); c.ellipse(R(-38, 30), R(-32, 32), 10, 6, R(0, 3), 0, TAU); c.fill(); } c.restore(); }
      c.strokeStyle = '#FFB49E'; c.lineWidth = 14; for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU; c.beginPath(); c.moveTo(o, o); c.lineTo(o + Math.cos(a) * w * 0.4, o + Math.sin(a) * w * 0.4); c.stroke(); }
      c.fillStyle = '#FFB49E'; c.beginPath(); c.arc(o, o, 34, 0, TAU); c.fill();
    });
    add(lathe([[0, -h], [r * 0.9, -h], [r, -h * 0.5], [r, h * 0.5], [r * 0.9, h], [0, h]], 56), gloss({ color: '#CF2318', roughness: 0.22, clearcoat: 1 }));
    for (const s of [1, -1]) { const d = add(new THREE.CircleGeometry(r * 0.92, 48), gloss({ map: face, roughness: 0.25, clearcoat: 0.8 }), s * (h + 0.004)); d.rotation.x = -s * Math.PI / 2; }
  },
  egg(K, add) {
    const r = K.r, y0 = -K.h / 2;
    const g = lathe([[0, y0], [r * 0.5, y0], [r * 0.92, y0 + 0.005], [r * 1.02, y0 + 0.03], [r * 0.9, y0 + 0.07], [r * 0.45, y0 + 0.085], [0, y0 + 0.09]], 72, (v, th, rad) => { const f = 1 + (rad / r) * (0.09 * Math.sin(3 * th + 2) + 0.06 * Math.sin(5 * th) + 0.02 * Math.sin(13 * th)); v.x *= f; v.z *= f; },
      (v, th, rad) => C('#FFFEF7').lerp(C('#D99A48'), THREE.MathUtils.smoothstep(rad / r + 0.05 * Math.sin(9 * th), 0.86, 1.08)));
    add(g, gloss({ vertexColors: true, roughness: 0.3, clearcoat: 0.6 }));
    const yolk = new THREE.SphereGeometry(0.23, 32, 16, 0, TAU, 0, Math.PI / 2); yolk.scale(1, 0.62, 1);
    const y = add(yolk, gloss({ color: '#FFA609', emissive: '#7a3c00', emissiveIntensity: 0.25, roughness: 0.12, clearcoat: 1 }), y0 + 0.065); y.position.x = 0.09; y.position.z = 0.05;
  },
  bacon(K, add) {
    const tex = canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#A9271F'; c.fillRect(0, 0, w, h);
      const band = (y, th, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * 0.03 + y) * 9); for (let x = w; x >= 0; x -= 16) c.lineTo(x, y + th + Math.sin(x * 0.025 + y * 2) * 9); c.fill(); };
      band(14, 34, '#F7C9B5'); band(72, 16, '#D4604C'); band(112, 44, '#FBDCC8'); band(178, 14, '#7E1812'); band(208, 28, '#F2B6A0'); blotch(c, w, h, ['#7a1a10', '#ffd9c8'], 260, 1, 4, 0.45);
    });
    const m = gloss({ map: tex, roughness: 0.4, clearcoat: 0.5 });
    for (const [z, ph] of [[-0.02, 0]]) {
      const g = new THREE.BoxGeometry(K.w, 0.055, K.d, 48, 1, 6), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), zz = p.getZ(i); p.setY(i, p.getY(i) + 0.055 * Math.sin(x * 10 + ph + zz * 2)); p.setZ(i, zz * (1 + 0.1 * Math.sin(x * 13)) + 0.035 * Math.sin(x * 7)); }
      g.computeVertexNormals(); const b = add(g, m, 0); b.position.z = z;
    }
  },
  onion(K, add) {
    // 紫たまねぎの輪切り：白い切り口に紫のふち。輪が何本も重なる
    const flesh = gloss({ color: '#F7EDF9', roughness: 0.3, clearcoat: 0.6 }), skin = gloss({ color: '#8E3A93', roughness: 0.3 }), line = gloss({ color: '#B867BE', roughness: 0.35 });
    const loop = (r, ph, cx) => Array.from({ length: 56 }, (_, i) => { const a = i / 56 * Math.PI * 2, k = r * (1 + 0.035 * Math.sin(a * 3 + ph) + 0.015 * Math.sin(a * 7 + ph * 2)); return new THREE.Vector2(cx + Math.cos(a) * k, Math.sin(a) * k); });
    [[0.47, 0.375, 0, 0.11, skin], [0.352, 0.275, 0.018, 0.095, line], [0.252, 0.18, 0.032, 0.11, line], [0.155, 0.085, 0.045, 0.09, line]].forEach(([ro, ri, cx, h, side], i) => {
      const sh = new THREE.Shape(loop(ro - 0.008, i, cx)); sh.holes.push(new THREE.Path(loop(ri + 0.008, i, cx).reverse()));
      const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.024, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(0, -(h - 0.024) / 2, 0); add(g, [flesh, side], 0);
      const edge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop(ro - 0.012, i, cx).map(v => new THREE.Vector3(v.x, h / 2, -v.y)), true), 80, i ? 0.007 : 0.014, 6, true); add(edge, side, 0);
    });
  },
};

const CACHE = {};
function makeMesh(key) {
  if (!CACHE[key]) {
    const grp = new THREE.Group();
    const add = (geo, m, y = 0) => { const me = new THREE.Mesh(geo, m); me.position.y = y; me.castShadow = true; me.receiveShadow = true; grp.add(me); return me; };
    BUILD[key](KINDS[key], add); CACHE[key] = grp;
  }
  return CACHE[key].clone();
}

export { makeMesh, canvasTex, std, envMap };
