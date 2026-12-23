// GameDistribution build only (npm run build:gd). The Play Store / web build never loads any of this.
declare global { interface Window { gdsdk?: { showAd: (t?: string) => Promise<unknown> }; } }
interface Hooks { pause: () => void; start: () => void; }
let hooks: Hooks | undefined, lastAd = 0, sdkPaused = false, busy = false;
export const isSdkPaused = () => sdkPaused;
export function gdBind(h: Hooks) { hooks = h; }
/** the SDK tells us when to stop and when to start again (called from window.GD_OPTIONS.onEvent) */
export function gdOnEvent(e: { name?: string }) {
  if (e?.name === 'SDK_GAME_PAUSE') { sdkPaused = true; hooks?.pause(); }
  else if (e?.name === 'SDK_GAME_START') { sdkPaused = false; hooks?.start(); }
}
function ad(cb: () => void) {
  let done = false;
  busy = true;
  const fin = () => { if (done) return; done = true; busy = false; lastAd = Date.now(); cb(); };
  try {
    if (window.gdsdk?.showAd) {
      const p = window.gdsdk.showAd();
      p.then(fin, fin);
      setTimeout(() => { if (!done && !sdkPaused) fin(); }, 2500); // the SDK never paused us: carry on
      return;
    }
  } catch { /* SDK blocked: play on */ }
  fin();
}
/** preroll: on the Play click */
export function gdPreroll(cb: () => void) { if (!busy) ad(cb); } // a second tap while the ad is loading is ignored
/** midroll: only at a natural break and at most every 2 minutes */
export function gdMidroll(cb: () => void) { if (busy) return; if (Date.now() - lastAd >= 120000) ad(cb); else cb(); }
window.addEventListener('gd-event', ((e: CustomEvent) => gdOnEvent(e.detail)) as EventListener);
(window as unknown as { __gdEvent: typeof gdOnEvent }).__gdEvent = gdOnEvent;
