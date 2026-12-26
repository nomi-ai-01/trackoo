import * as THREE from 'three';

/**
 * v182: lit windows at night, from the buildings' own textures. The Kenney building models paint every window with a blue swatch of one
 * shared colour texture. At night an "emissive map" made from that same texture (only the blue window pixels, in warm light, the rest black)
 * is switched on, so the real windows glow. Nothing is added to the scene; by day the emissive colour is black (no effect).
 */
const mats: THREE.MeshLambertMaterial[] = [];
const glass: { m: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial; c: THREE.Color }[] = [];
const WARM = new THREE.Color(0xffc468);
const cache = new Map<unknown, THREE.Texture>();
let night = false;

/** window glass is blue / teal / cyan (hue 160..250, clearly coloured, not dark) */
function isWindow(r: number, g: number, b: number) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx < 100 || (mx - mn) / mx < 0.28) return false;
  let h: number;
  if (mx === r) h = 60 * (((g - b) / (mx - mn) + 6) % 6); else if (mx === g) h = 60 * ((b - r) / (mx - mn) + 2); else h = 60 * ((r - g) / (mx - mn) + 4);
  return h >= 160 && h <= 250;
}
function windowMap(tex: THREE.Texture): THREE.Texture | null {
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  if (!img || !img.width) return null;
  let t = cache.get(img); if (t) return t;
  const w = Math.min(512, img.width), h = Math.min(512, img.height), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    if (isWindow(p[i], p[i + 1], p[i + 2])) { const l = (p[i] + p[i + 1] + p[i + 2]) / 765; p[i] = 255; p[i + 1] = 185 + 60 * l; p[i + 2] = 90 + 90 * l; }
    else { p[i] = 0; p[i + 1] = 0; p[i + 2] = 0; }
    p[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = tex.flipY; t.channel = tex.channel;
  cache.set(img, t); return t;
}
function apply(m: THREE.MeshLambertMaterial) {
  if (night) { const e = m.map ? windowMap(m.map) : null; if (e) { m.emissiveMap = e; m.emissive.setScalar(1.15); } }
  else m.emissive.setScalar(0);
  m.needsUpdate = true;
}
/** the building models call this once; the materials then follow the night button */
export function registerNight(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const l = m as THREE.MeshLambertMaterial;
      if (l.isMeshLambertMaterial && l.map && !mats.includes(l)) { mats.push(l); if (night) apply(l); }
      else if (!l.map && /window/i.test(l.name) && !/frame/i.test(l.name) && !glass.some((g) => g.m === l)) { const g = { m: l, c: l.color.clone() }; glass.push(g); if (night) applyGlass(g); }
    }
  });
}
function applyGlass(g: (typeof glass)[number]) {
  const m = g.m as THREE.MeshLambertMaterial;
  if (night) { if (m.emissive) m.emissive.copy(WARM); else m.color.copy(WARM); } else if (m.emissive) m.emissive.setScalar(0); else m.color.copy(g.c);
  m.needsUpdate = true;
}
export function setNight(on: boolean) {
  night = on; for (const m of mats) apply(m); for (const g of glass) applyGlass(g);
  poolMat.visible = on;
}

/** the light of a street lamp on the ground below it (soft warm round patch on the road / the tracks), only at night */
function poolTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,205,120,0.55)'); g.addColorStop(0.5, 'rgba(255,190,100,0.22)'); g.addColorStop(1, 'rgba(255,180,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const poolMat = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
poolMat.visible = false;
const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function lightPool(radius: number): THREE.Mesh { const m = new THREE.Mesh(poolGeo, poolMat); m.scale.set(radius * 2, 1, radius * 2); m.renderOrder = 1; return m; }
