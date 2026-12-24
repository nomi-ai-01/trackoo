import * as THREE from 'three';

/**
 * v182: lit windows at night, from the buildings' own textures. The Kenney building models paint every window with a blue swatch of one
 * shared colour texture. At night an "emissive map" made from that same texture (only the blue window pixels, in warm light, the rest black)
 * is switched on, so the real windows glow. Nothing is added to the scene; by day the emissive colour is black (no effect).
 */
const mats: THREE.MeshLambertMaterial[] = [];
const cache = new Map<unknown, THREE.Texture>();
let night = false;

function isWindow(r: number, g: number, b: number) { return b > 180 && b - r > 70 && g - r > 20; }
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
    }
  });
}
export function setNight(on: boolean) { night = on; for (const m of mats) apply(m); }
