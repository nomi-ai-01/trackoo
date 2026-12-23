import { defineConfig, type Plugin } from 'vite';

const GD = process.env.GD === '1';

/** GameDistribution build: adds the SDK to <head>, removes web links from the credits text */
const gdHtml = (): Plugin => ({
  name: 'trackoo-gd',
  transformIndexHtml(html) {
    if (!GD) return html;
    const sdk = `<script>window.GD_OPTIONS={gameId:"YOUR_GD_GAME_ID",onEvent:function(e){if(window.__gdEvent)window.__gdEvent(e);else(window.__gdQ=window.__gdQ||[]).push(e);}};</script>\n<script src="https://html5.api.gamedistribution.com/main.min.js"></script>`;
    const clean = html.split('\n').map((l) => (/CC BY|Vecteezy|Pixabay|Poly Pizza|Sketchfab|Kenney|Mixamo/.test(l)
      ? l.replace(/\(?\b[a-z0-9.-]+\.[a-z]{2,}\/[^\s<)]*\)?/gi, '').replace(/\b(Vecteezy|Kenney|Pixabay)\.(com|nl)\b/gi, '$1').replace(/Poly Pizza \(poly\.pizza,?\s*/gi, 'Poly Pizza (') : l)).join('\n');
    return clean.replace('<head>', '<head>\n' + sdk);
  },
});

export default defineConfig({
  base: './',
  server: { host: true },
  define: { __GD__: JSON.stringify(GD) },
  plugins: [gdHtml()],
  build: { chunkSizeWarningLimit: 1500 },
});
