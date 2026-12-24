import * as THREE from 'three';

/**
 * v182: the picture on the billboards. Our own little adverts (the game itself), drawn on one shared canvas and changed every few
 * seconds, so every billboard in the world shows the same running advert. A tiny cost: one 512x256 canvas, redrawn about 9 times a second.
 */
const W = 512, H = 256;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
const cx = cv.getContext('2d')!;
export const adTex = new THREE.CanvasTexture(cv);
adTex.colorSpace = THREE.SRGBColorSpace; adTex.anisotropy = 4;
export const adMat = new THREE.MeshBasicMaterial({ map: adTex });

const FONT = "'Arial Black','Impact',Arial,sans-serif";
function text(t: string, x: number, y: number, size: number, fill: string, stroke = '', lw = 0) {
  cx.font = `900 ${size}px ${FONT}`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  if (stroke) { cx.lineWidth = lw; cx.strokeStyle = stroke; cx.lineJoin = 'round'; cx.strokeText(t, x, y); }
  cx.fillStyle = fill; cx.fillText(t, x, y);
}
function bg(a: string, b: string) { const g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
function coin(x: number, y: number, r: number) {
  cx.fillStyle = '#ffcf33'; cx.strokeStyle = '#b36b00'; cx.lineWidth = r * 0.16; cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill(); cx.stroke();
  cx.fillStyle = '#fff3a8'; cx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, rr = i % 2 ? r * 0.28 : r * 0.62; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  cx.closePath(); cx.fill();
}
const ADS: ((t: number) => void)[] = [
  (t) => { bg('#1636d8', '#081a70'); text('TRACKOO', 256, 100, 118, '#ffd21f', '#0a1550', 14); text('RUN  DODGE  COLLECT', 256, 196, 34, '#ffffff'); cx.fillStyle = '#ffd21f'; cx.fillRect(60, 222, 392 * (0.5 + 0.5 * Math.sin(t * 2)), 6); },
  (t) => { bg('#7a2bd6', '#e0408a'); for (let i = 0; i < 5; i++) coin(70 + i * 96, 60 + Math.sin(t * 3 + i) * 8, 28); text('DAILY REWARD', 256, 140, 74, '#ffffff', '#4b1478', 10); text('CLAIM UP TO 600 COINS', 256, 214, 32, '#ffe9a8'); },
  (t) => { bg('#ffb21f', '#ff5a1f'); text('GOLD RUSH', 256, 92, 104, '#ffffff', '#8a2c00', 12); text('x4 SCORE', 256, 190, 80, '#2a1200'); cx.fillStyle = 'rgba(255,255,255,.5)'; cx.fillRect(0, 226 + Math.sin(t * 4) * 4, W, 8); },
  (t) => { bg('#2d9bff', '#14e0c4'); text('JETPACK', 256, 88, 108, '#ffffff', '#0a4a78', 12); text('FLY OVER THE CITY', 256, 178, 40, '#06324f'); cx.fillStyle = '#ff5a3c'; cx.beginPath(); cx.moveTo(256 + Math.sin(t * 2) * 90, 214); cx.lineTo(244 + Math.sin(t * 2) * 90, 244); cx.lineTo(268 + Math.sin(t * 2) * 90, 244); cx.closePath(); cx.fill(); },
  (t) => { bg('#1f1f4d', '#0a8f7a'); text('BEAT 1,000,000', 256, 96, 70, '#ffffff', '#001a33', 9); text('TOP RUNNER', 256, 166, 64, '#7dffe3'); text(t % 1 < 0.5 ? 'CAN YOU?' : 'GO GO GO', 256, 226, 34, '#ffd21f'); },
];
let started = false, lastKey = '';
function draw(now: number) {
  const slot = 4, i = Math.floor(now / slot), ph = now % slot, n = ADS.length;
  const k = `${i}|${Math.round(now * 9)}`; if (k === lastKey) return; lastKey = k;
  cx.save();
  if (ph < 0.45) { // new advert slides in from the right, the old one slides out to the left
    const e = 1 - ph / 0.45, off = e * e * W;
    cx.save(); cx.translate(-(W - off), 0); ADS[(i - 1 + n * 4) % n](now); cx.restore();
    cx.save(); cx.translate(off, 0); ADS[i % n](now); cx.restore();
  } else ADS[i % n](now);
  const sx = ((now * 140) % (W + 200)) - 100; // a light streak
  const g = cx.createLinearGradient(sx - 60, 0, sx + 60, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = g; cx.fillRect(sx - 60, 0, 120, H);
  cx.restore(); adTex.needsUpdate = true;
}
/** call once when a billboard exists: starts the little timer */
export function startAds() {
  if (started) return; started = true; draw(0);
  setInterval(() => { if (!document.hidden) draw(performance.now() / 1000); }, 110);
}
const planeGeo = new THREE.PlaneGeometry(3.5, 1.45);
/** an advert on the face of a billboard; `z` is the panel's front or back plane, `flip` turns it to the back side */
export function adPlane(z: number, flip: boolean): THREE.Mesh {
  const m = new THREE.Mesh(planeGeo, adMat); m.position.set(0, 3.39, z); if (flip) m.rotation.y = Math.PI; m.renderOrder = 1; return m;
}
