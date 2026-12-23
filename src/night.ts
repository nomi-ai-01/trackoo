import * as THREE from 'three';

/**
 * v181: night lights. Every lit thing shares one material, so the night button (extras.ts) switches all of them at once:
 * windows on the buildings, a lamp on each rail pole and on each pavement lamp. By day they are not drawn at all.
 */
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,244,200,1)'); g.addColorStop(0.22, 'rgba(255,214,120,0.6)'); g.addColorStop(1, 'rgba(255,180,70,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function winTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d')!, cols = ['#ffe29a', '#ffd27a', '#fff0c4', '#ffc861', '#bfe6ff'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    if (rnd() > 0.4) continue;
    x.fillStyle = cols[Math.floor(rnd() * cols.length)];
    x.fillRect(i * 32 + 7, j * 32 + 6, 18, 20);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const winMat = new THREE.MeshBasicMaterial({ map: winTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const glowMat = new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
export const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
winMat.visible = false; glowMat.visible = false;
export function setNight(on: boolean) { winMat.visible = on; glowMat.visible = on; }

/** lit windows over a facade: `w`, `h` in the building's own units, `worldW`, `worldH` in metres (decides how many windows) */
export function windowPlane(w: number, h: number, worldW: number, worldH: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv as THREE.BufferAttribute;
  const cx = Math.max(2, Math.round(worldW / 2.8)) / 8, cy = Math.max(2, Math.round(worldH / 3.4)) / 8, ox = Math.random(), oy = Math.random();
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cx + ox, uv.getY(i) * cy + oy);
  const m = new THREE.Mesh(geo, winMat); m.renderOrder = 2; return m;
}
export function lampGlow(size: number): THREE.Sprite { const s = new THREE.Sprite(glowMat); s.scale.set(size, size, 1); return s; }
