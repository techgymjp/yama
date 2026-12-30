// Web 版のシェア用画像（public/ogp.jpg、1200×630）を作る。全言語共通なので文字や操作ボタンは入れない
//   npm run build && npx vite preview --port 4173 --outDir www   （別のターミナルで）
//   NODE_PATH=$(npm root -g) node scripts/ogp.cjs
// 三ツ峠山から見た富士山を、画面の表示（お題・コンパス・ボタンなど）を隠して撮る
const { chromium } = require('playwright');
const path = require('path');

const URL = process.env.SHOT_URL || 'http://localhost:4173/';
const OUT = path.join(__dirname, '..', 'public', 'ogp.jpg');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('yama.lang', 'ja'); localStorage.setItem('yama.difficulty', 'normal'); } catch (e) {} });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(URL); await p.waitForTimeout(500);
  await p.click('#btn-start-place');
  await p.fill('#search', process.env.OGP_FROM || '三ツ峠山'); await p.dispatchEvent('#search', 'change');
  await p.click('#btn-picker-ok');
  await p.waitForFunction(() => window.__yama && window.__yama.game.target, null, { timeout: 150000 });
  await p.waitForTimeout(4800);
  await p.evaluate(({ dh, fov, at }) => {
    const s = window.__yama;
    const t = s.peaks.find((x) => x.name === '富士山' && x.visible);
    Object.assign(s.game, { target: t, misses: 0, hinted: false, revealed: false });
    s.fov = fov;
    s.heading = (t.az + dh + 360) % 360;
    const f = innerWidth / (s.fov * Math.PI / 180);
    s.pitch = Math.atan(t.tanAlt + (at - 0.5) * innerHeight / f) * 180 / Math.PI;
    window.__yamaQuest();
    window.dispatchEvent(new Event('resize'));
  }, { dh: Number(process.env.OGP_DH || 0), fov: Number(process.env.OGP_FOV || 26), at: Number(process.env.OGP_AT || 0.36) });
  await p.waitForTimeout(3500);
  await p.addStyleTag({ content: '#topbar,#compass,#height-ctrl,#toolbar,#toast,#overlay,#quest,.label,.marker{display:none!important}' });
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT, type: 'jpeg', quality: 88 });
  await browser.close();
  console.log('wrote', OUT);
})();
