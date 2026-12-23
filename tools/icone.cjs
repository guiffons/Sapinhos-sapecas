// Gera public/icone.png e electron/recursos/icon.png a partir do próprio sprite do Croak. Uso: npm run dev, depois node tools/icone.cjs
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:3000/');
  const d = await p.evaluate(async () => {
    const { frog } = await import('/src/gfx/frogs.ts'), { spr } = await import('/src/gfx/pix.ts');
    const a = document.createElement('canvas'); a.width = a.height = 64; const g = a.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#0d1430'; g.fillRect(4, 0, 56, 64); g.fillRect(0, 4, 64, 56); g.fillRect(2, 2, 60, 60);
    const disco = (x, y, r, c) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r + r - j * j)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } };
    disco(32, 28, 24, '#c98a1e'); disco(32, 27, 23, '#ffe27a'); disco(29, 24, 18, '#fff3b0'); disco(20, 16, 3, '#e8c050'); disco(44, 20, 4, '#e8c050'); disco(47, 32, 2, '#e8c050');
    spr(g, frog(0, { eyes: 0 }, { s: 1.5 }), 32, 60);
    const o = document.createElement('canvas'); o.width = o.height = 512; const q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(a, 0, 0, 512, 512); return o.toDataURL('image/png');
  });
  const buf = Buffer.from(d.split(',')[1], 'base64'), r = path.join(__dirname, '..'); for (const f of ['public/icone.png', 'electron/recursos/icon.png']) fs.writeFileSync(path.join(r, f), buf); await b.close();
})();
