// A 3D pink lily built entirely in code: six bending petals, stamens, pistil, stem and leaves.
// lily.set(p) opens it: 0 = closed bud, 1 = fully open. Materials glow softly at night (setGlow).
import * as THREE from 'three';

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function petalTexture(seed) {
  const W = 1024, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const r = rand(seed);
  g.fillStyle = '#fff7f9'; g.fillRect(0, 0, W, H);
  // soft pink body
  g.filter = 'blur(26px)';
  g.fillStyle = '#ec6b98'; g.beginPath(); g.ellipse(W * 0.42, H / 2, W * 0.36, H * 0.30, 0, 0, Math.PI * 2); g.fill();
  g.filter = 'blur(14px)';
  g.fillStyle = '#d63a72'; g.beginPath(); g.ellipse(W * 0.34, H / 2, W * 0.26, H * 0.15, 0, 0, Math.PI * 2); g.fill();
  // green-gold nectary at the base
  g.filter = 'blur(10px)';
  g.fillStyle = '#cfd56f'; g.beginPath(); g.ellipse(W * 0.02, H / 2, W * 0.07, H * 0.12, 0, 0, Math.PI * 2); g.fill();
  // midrib
  g.filter = 'blur(2px)';
  g.strokeStyle = 'rgba(160,20,70,0.55)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(W * 0.04, H / 2); g.lineTo(W * 0.82, H / 2); g.stroke();
  // fine veins
  g.filter = 'blur(1px)';
  for (let i = 0; i < 18; i++) {
    const off = (i / 17 - 0.5) * H * 0.7;
    g.strokeStyle = `rgba(190,40,90,${0.10 + r() * 0.12})`; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(W * 0.05, H / 2 + off * 0.2);
    g.quadraticCurveTo(W * 0.4, H / 2 + off, W * (0.72 + r() * 0.15), H / 2 + off * 0.7); g.stroke();
  }
  // speckles
  g.filter = 'none';
  for (let i = 0; i < 320; i++) {
    const x = W * (0.07 + Math.pow(r(), 1.3) * 0.5);
    const spread = H * 0.22 * (1 - Math.abs(x / W - 0.3));
    const y = H / 2 + (r() + r() + r() - 1.5) * spread;
    const rad = 1.4 + r() * 3.4;
    g.fillStyle = `rgba(${110 + r() * 40},${8 + r() * 16},${45 + r() * 20},${0.75 + r() * 0.25})`;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  // white margins + tip
  const edge = g.createLinearGradient(0, 0, 0, H);
  edge.addColorStop(0, 'rgba(255,250,252,0.95)'); edge.addColorStop(0.16, 'rgba(255,250,252,0)');
  edge.addColorStop(0.84, 'rgba(255,250,252,0)'); edge.addColorStop(1, 'rgba(255,250,252,0.95)');
  g.fillStyle = edge; g.fillRect(0, 0, W, H);
  const tip = g.createLinearGradient(W * 0.7, 0, W, 0);
  tip.addColorStop(0, 'rgba(255,250,252,0)'); tip.addColorStop(1, 'rgba(255,250,252,0.9)');
  g.fillStyle = tip; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const petalTex = [petalTexture(7), petalTexture(41)];

const petalMats = petalTex.map((map) => new THREE.MeshPhysicalMaterial({
  map, side: THREE.DoubleSide, roughness: 0.48, sheen: 0.7, sheenRoughness: 0.45,
  sheenColor: new THREE.Color('#ffc1d6'), clearcoat: 0.08,
  emissive: new THREE.Color('#ff5c9c'), emissiveMap: map, emissiveIntensity: 0,
}));
const stemMat = new THREE.MeshStandardMaterial({ color: '#4f7f35', roughness: 0.7 });
const leafMat = new THREE.MeshStandardMaterial({ color: '#3f7030', roughness: 0.55, side: THREE.DoubleSide });
const filamentMat = new THREE.MeshStandardMaterial({ color: '#e8efd2', roughness: 0.6, emissive: new THREE.Color('#ffd0e4'), emissiveIntensity: 0 });
const antherMat = new THREE.MeshStandardMaterial({ color: '#8c3a14', roughness: 0.9 });
const stigmaMat = new THREE.MeshStandardMaterial({ color: '#a9bf6a', roughness: 0.6 });

// ---------- one petal: a bendable strip rebuilt every frame ----------
const NU = 48, NV = 14;
class Petal {
  constructor(angle, len, width, mat, seed) {
    this.angle = angle; this.len = len; this.width = width; this.seed = seed;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((NU + 1) * (NV + 1) * 3);
    const uv = new Float32Array((NU + 1) * (NV + 1) * 2);
    const idx = [];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const k = i * (NV + 1) + j;
      uv[k * 2] = i / NU; uv[k * 2 + 1] = j / NV;
      if (i < NU && j < NV) { const a = k, b = k + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.rotation.y = angle;
  }
  update(tilt, curl, cup, r0) {
    const pos = this.mesh.geometry.attributes.position.array;
    const ds = this.len / NU;
    let px = r0, py = 0;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      const th = tilt + curl * u * u;
      const s = Math.sin(th), c = Math.cos(th);
      const w = this.width * (0.1 + 0.9 * Math.sin(Math.PI * Math.pow(u, 0.62))) * Math.pow(1 - u, 0.12);
      for (let j = 0; j <= NV; j++) {
        const v = (j / NV) * 2 - 1;
        const wave = 0.018 * Math.sin(u * 22 + this.seed) * v * v * u;
        const inward = cup * w * v * v + wave;
        const k = (i * (NV + 1) + j) * 3;
        // X = outward, Y = up, Z = across; inward normal = (-cos, sin)
        pos[k] = px - c * inward;
        pos[k + 1] = py + s * inward;
        pos[k + 2] = w * v;
      }
      px += s * ds; py += c * ds;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

// ---------- a whole lily ----------
const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

class Lily {
  constructor(scale = 1, stemLen = 2.2, lean = 0) {
    this.group = new THREE.Group();
    this.head = new THREE.Group();
    this.group.add(this.head);
    this.petals = [];
    for (let i = 0; i < 6; i++) {
      const inner = i % 2 === 1;
      const p = new Petal(i * Math.PI / 3 + (inner ? 0.05 : 0), inner ? 1.5 : 1.42, inner ? 0.36 : 0.27, petalMats[i % 2], i * 1.7);
      p.inner = inner;
      this.petals.push(p);
      this.head.add(p.mesh);
    }
    // stamens
    this.stamens = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + Math.PI / 6;
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        pts.push(new THREE.Vector3(Math.sin(0.32 + 0.25 * u) * u * 1.05, Math.cos(0.32 * u) * u * 1.0, 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const g = new THREE.Group();
      const fil = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.012, 6, false), filamentMat);
      const anth = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.13, 4, 8), antherMat);
      const end = pts[pts.length - 1];
      anth.position.copy(end); anth.rotation.x = Math.PI / 2; anth.rotation.z = 0.3;
      g.add(fil, anth); g.rotation.y = a;
      this.stamens.push(g); this.head.add(g);
    }
    // pistil
    const pPts = [0, 0.3, 0.6, 0.9, 1.15].map((y, k) => new THREE.Vector3(0.05 * Math.sin(k), y, 0.04 * k / 4));
    this.pistil = new THREE.Group();
    this.pistil.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pPts), 16, 0.02, 8, false), filamentMat));
    const stg = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), stigmaMat);
    stg.position.copy(pPts[pPts.length - 1]); stg.scale.set(1, 0.7, 1);
    this.pistil.add(stg); this.head.add(this.pistil);
    // stem + leaves
    const sPts = [];
    for (let k = 0; k <= 10; k++) { const u = k / 10; sPts.push(new THREE.Vector3(lean * u * u * 0.6, -stemLen * (1 - u), 0.05 * Math.sin(u * 3))); }
    const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sPts), 30, 0.045, 8, false), stemMat);
    this.group.add(stem);
    const top = sPts[sPts.length - 1];
    this.head.position.set(top.x, top.y + 0.02, top.z);
    const calyx = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), stemMat);
    calyx.scale.set(1, 1.4, 1); calyx.position.copy(this.head.position).add(new THREE.Vector3(0, -0.06, 0));
    this.group.add(calyx);
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.12, 0.45, 0, 0.95); leafShape.quadraticCurveTo(-0.12, 0.45, 0, 0);
    for (let k = 0; k < 5; k++) {
      const leaf = new THREE.Mesh(new THREE.ShapeGeometry(leafShape, 12), leafMat);
      const y = -stemLen * (0.35 + k * 0.13);
      leaf.position.set(0, y, 0);
      leaf.rotation.set(-0.9 - (k % 2) * 0.2, k * 2.1, 0.2);
      this.group.add(leaf);
    }
    this.group.scale.setScalar(scale);
  }
  set(p) {
    this.petals.forEach((pt, i) => {
      const q = ease(clamp01(p * 1.25 - (pt.inner ? 0.18 : 0) - (i % 3) * 0.02));
      const tilt = lerp(0.06, pt.inner ? 1.02 : 1.12, q);
      const curl = lerp(-0.12, pt.inner ? 1.75 : 1.95, Math.pow(q, 1.3));
      const cup = lerp(1.05, 0.28, q);
      const r0 = lerp(0.03, 0.07, q);
      pt.update(tilt, curl, cup, r0);
    });
    const sq = ease(clamp01(p * 1.3 - 0.25));
    this.stamens.forEach((s) => { s.scale.setScalar(lerp(0.35, 1, sq)); s.rotation.z = 0; });
    this.pistil.scale.setScalar(lerp(0.4, 1, sq));
  }
}


export { Lily };
/** night glow for every lily: 0 by day, 1 at full night */
const DAY_GLOW = new THREE.Color('#ffffff'), NIGHT_GLOW = new THREE.Color('#ff5c9c');
export function setGlow(n, time) {
  // by day a little light shines through the petals; at night they glow pink
  petalMats.forEach((m) => {
    m.emissive.copy(DAY_GLOW).lerp(NIGHT_GLOW, n);
    m.emissiveIntensity = (0.34 * (1 - n) + 1.25 * n) * (0.92 + 0.08 * Math.sin(time * 1.7));
  });
  filamentMat.emissiveIntensity = n * 0.9;
}
