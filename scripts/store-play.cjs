// Google Play 用の 15 言語の画像を作る（play-publisher が読む docs/store/play/<言語>/ に保存）
//   スクリーンショット 1920×1080 × 5 枚: その言語のゲーム画面を撮り、上にその言語の見出しの帯を付ける
//     見出しは直訳ではなく、各言語でこのジャンルの検索によく使われる語（山・クイズ・富士山・地理 など）を入れた短い文
//     1 枚目は一番の見どころ（景色の中の富士山を当てる場面）で、文字を大きく
//   フィーチャー グラフィック 1024×500: 三ツ峠山からの富士山の景色に、Google Play に登録済みのその言語のタイトルを重ねる
// 使い方: npm run build && npx vite preview --port 4173 --outDir www を起動しておき、
//   node scripts/store-play.cjs [ja-JP,en-US,...]
// （フォントは Noto Sans / Noto Sans CJK / Noto Sans Thai / Noto Sans Arabic を使う）
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = process.env.SHOT_URL || 'http://localhost:4173/';
const OUT = path.join(__dirname, '..', 'docs', 'store', 'play');

// game: ゲームの言語コード / title: Google Play に登録済みのタイトル（変えるときは Play の掲載文と合わせる）
// caps: 1 富士山を当てる / 2 山名つきの山並み / 3 スカイツリーの展望台から / 4 結果 / 5 トップ画面
const L = {
  'ja-JP': {
    game: 'ja', title: '山探し：山の名前当てクイズ｜山座同定・富士山・百名山', font: "'Noto Sans CJK JP'",
    caps: ['景色から富士山を当てる山クイズ', '百名山の山並みを地形データで再現', 'スカイツリー展望台から山探し', '10問の山座同定クイズでタイム勝負', '現在地から見える山を探そう'],
  },
  'en-US': {
    game: 'en', title: 'Spot the Mountain: Japan Quiz',
    caps: ['Spot Mt. Fuji in a real Japan view', 'Name the famous mountains of Japan', 'Mountain quiz from Tokyo Skytree', '10-question mountain quiz against the clock', 'Find the mountains around you'],
  },
  'es-419': {
    game: 'es', title: 'Encuentra la montaña: Japón',
    caps: ['Encuentra el monte Fuji en un paisaje real', 'Las montañas famosas de Japón con relieve real', 'Quiz de montañas desde el Tokyo Skytree', 'Trivia de geografía: 10 preguntas contra reloj', 'Descubre las montañas desde tu ubicación'],
  },
  'pt-BR': {
    game: 'pt', title: 'Ache a Montanha: Quiz Japão',
    caps: ['Ache o monte Fuji numa paisagem real', 'As montanhas famosas do Japão em relevo real', 'Quiz de montanhas da Tokyo Skytree', 'Quiz de geografia: 10 perguntas contra o tempo', 'Descubra as montanhas da sua localização'],
  },
  'de-DE': {
    game: 'de', title: 'Berge finden: Japan-Quiz',
    caps: ['Finde den Fuji im echten Japan-Panorama', 'Japans berühmte Berge im echten Relief', 'Berg-Quiz vom Tokyo Skytree aus', 'Geografie-Quiz: 10 Fragen auf Zeit', 'Entdecke die Berge rund um deinen Standort'],
  },
  'fr-FR': {
    game: 'fr', title: 'Trouve la montagne : Japon',
    caps: ['Trouve le mont Fuji dans un vrai paysage', 'Les montagnes célèbres du Japon en vrai relief', 'Quiz montagne depuis la Tokyo Skytree', 'Quiz de géographie : 10 questions chrono', 'Découvre les montagnes autour de toi'],
  },
  'it-IT': {
    game: 'it', title: 'Trova la montagna: Giappone',
    caps: ['Trova il monte Fuji in un vero panorama', 'Le montagne famose del Giappone in rilievo reale', 'Quiz sulle montagne dalla Tokyo Skytree', 'Quiz di geografia: 10 domande a tempo', 'Scopri le montagne intorno a te'],
  },
  'ko-KR': {
    game: 'ko', title: '산 찾기: 일본 산 이름 퀴즈', font: "'Noto Sans CJK KR'",
    caps: ['실제 풍경에서 후지산 찾기', '일본 명산을 실제 지형으로 재현', '도쿄 스카이트리 전망대에서 산 퀴즈', '10문제 산 이름 퀴즈, 시간 기록 도전', '내 위치에서 보이는 산 찾기'],
  },
  'zh-TW': {
    game: 'zh-TW', title: '找山：日本山名猜謎', font: "'Noto Sans CJK TC'",
    caps: ['在真實風景中找出富士山', '以真實地形重現日本名山', '從東京晴空塔展望台猜山', '10題山名猜謎，挑戰最快時間', '找出你所在位置看得到的山'],
  },
  id: {
    game: 'id', title: 'Temukan Gunung: Kuis Jepang',
    caps: ['Temukan Gunung Fuji di pemandangan nyata', 'Gunung terkenal Jepang dengan medan asli', 'Kuis gunung dari Tokyo Skytree', 'Kuis geografi: 10 soal adu cepat', 'Temukan gunung di sekitar lokasimu'],
  },
  'ru-RU': {
    game: 'ru', title: 'Найди гору: викторина Японии',
    caps: ['Найдите Фудзи на реальном пейзаже', 'Знаменитые горы Японии с настоящим рельефом', 'Викторина о горах с Tokyo Skytree', 'Викторина по географии: 10 вопросов на время', 'Найдите горы вокруг себя'],
  },
  vi: {
    game: 'vi', title: 'Tìm Núi: Đố Vui Nhật Bản',
    caps: ['Tìm núi Phú Sĩ trong khung cảnh thật', 'Núi nổi tiếng Nhật Bản với địa hình thật', 'Đố vui về núi từ Tokyo Skytree', 'Đố vui địa lý: 10 câu tính giờ', 'Tìm những ngọn núi quanh bạn'],
  },
  'tr-TR': {
    game: 'tr', title: 'Dağı Bul: Japonya Bilgi Oyunu',
    caps: ['Gerçek manzarada Fuji Dağı\'nı bul', 'Japonya\'nın ünlü dağları gerçek arazide', 'Tokyo Skytree\'den dağ bilgi yarışması', 'Coğrafya testi: süreli 10 soru', 'Çevrendeki dağları keşfet'],
  },
  th: {
    game: 'th', title: 'หาภูเขา: ควิซญี่ปุ่น', font: "'Noto Sans Thai', 'Noto Sans'",
    caps: ['หาภูเขาไฟฟูจิในวิวจริง', 'ภูเขาดังของญี่ปุ่นจากภูมิประเทศจริง', 'ควิซภูเขาจากโตเกียวสกายทรี', 'ควิซภูมิศาสตร์ 10 ข้อ แข่งกับเวลา', 'หาภูเขารอบตัวคุณ'],
  },
  ar: {
    game: 'ar', title: 'اكتشف الجبل: مسابقة اليابان', font: "'Noto Sans Arabic', 'Noto Sans'", rtl: true,
    caps: ['اعثر على جبل فوجي في منظر حقيقي', 'جبال اليابان الشهيرة بتضاريس حقيقية', 'مسابقة جبال من برج طوكيو سكاي تري', 'اختبار جغرافيا: 10 أسئلة ضد الوقت', 'اكتشف الجبال من حولك'],
  },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- ゲーム画面の撮影（960×540 を 2 倍で 1920×1080） ----------
async function openGame(browser, lang) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('yama.lang', l); localStorage.setItem('yama.difficulty', 'normal'); } catch (e) {} }, lang);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(URL);
  await p.waitForTimeout(500);
  return p;
}
async function startFrom(p, search) {
  await p.click('#btn-start-place');
  await p.fill('#search', search); await p.dispatchEvent('#search', 'change');
  await p.click('#btn-picker-ok');
  await p.waitForFunction(() => window.__yama && window.__yama.game.target, null, { timeout: 150000 });
  await p.waitForTimeout(4800); // 開始時のお知らせが消えるまで
}
async function startDeck(p, index) {
  await p.click('#btn-start-place');
  await p.selectOption('#deck-select', { index });
  await p.click('#btn-picker-ok');
  await p.waitForFunction(() => window.__yama && window.__yama.game.target, null, { timeout: 150000 });
  await p.waitForTimeout(4800);
}
// お題をその山にして、山が見える向きにする（お題の文言はその言語でゲームに描き直させる）
async function questFor(p, name, { dh = 0, fov, at = 0.56, game } = {}) {
  await p.evaluate(({ name, dh, fov, at, game }) => {
    const s = window.__yama;
    const t = s.peaks.find((x) => x.name === name && x.visible);
    Object.assign(s.game, { target: t, misses: 0, hinted: false, revealed: false }, game || {});
    if (fov) s.fov = fov;
    s.heading = (t.az + dh + 360) % 360;
    const f = innerWidth / (s.fov * Math.PI / 180);
    s.pitch = Math.atan(t.tanAlt + (at - 0.5) * innerHeight / f) * 180 / Math.PI;
    window.__yamaQuest();
    window.dispatchEvent(new Event('resize'));
  }, { name, dh, fov, at, game });
  await p.waitForTimeout(3500);
}
async function tapTarget(p) {
  const pos = await p.evaluate(() => {
    const s = window.__yama, t = s.game.target, f = innerWidth / (s.fov * Math.PI / 180);
    return {
      x: innerWidth / 2 + ((((t.az - s.heading) + 540) % 360) - 180) * Math.PI / 180 * f,
      y: innerHeight / 2 - f * (t.tanAlt - Math.tan(s.pitch * Math.PI / 180)) + 8,
    };
  });
  await p.mouse.click(pos.x, pos.y);
  await p.waitForTimeout(450);
}
const RESULT = ['富士山', '北岳', '丹沢山', '間ノ岳', '槍ヶ岳', '金峰山', '蓼科山', '赤岳', '大菩薩嶺', '雲取山'];
const PTS = [100, 100, 80, 100, 60, 100, 100, 0, 100, 100];
const MS = [4200, 7900, 11200, 6100, 15800, 5300, 8800, 21000, 6900, 9400];

async function gameShots(browser, lang) {
  const shots = {};
  // 1. 三ツ峠山から富士山を当てる → 4. そのまま最後の問題に正解して結果画面
  {
    const p = await openGame(browser, lang);
    await startFrom(p, '三ツ峠山');
    await questFor(p, '富士山', { dh: 9, fov: 44, at: 0.42, game: { round: 3, points: 180, correct: 2, totalMs: 21000 } });
    await p.evaluate(() => { window.__yama.game.qStart = performance.now() - 6400; });
    await tapTarget(p);
    shots.fuji = await p.screenshot();
    await p.waitForTimeout(2500);
    await p.evaluate(({ RESULT, PTS, MS }) => {
      const s = window.__yama, g = s.game;
      const name = (n) => { const m = s.peaks.find((x) => x.name === n); return m ? window.__yamaName(m) : n; };
      g.history = RESULT.slice(0, 9).map((n, i) => ({ name: name(n), ok: PTS[i] > 0, pts: PTS[i], ms: MS[i] }));
      g.points = PTS.slice(0, 9).reduce((a, b) => a + b, 0); g.correct = 8; g.totalMs = MS.slice(0, 9).reduce((a, b) => a + b, 0);
    }, { RESULT, PTS, MS });
    await questFor(p, '雲取山', { game: { round: 10 } });
    await p.evaluate((ms9) => { window.__yama.game.qStart = performance.now() - ms9; }, MS[9]);
    await tapTarget(p);
    await p.waitForSelector('#result:not(.hidden)', { timeout: 15000 });
    await p.addStyleTag({ content: '#result-list{margin:6px 0!important}#result-list li{padding:0 2px!important;font-size:12.5px!important}#result-score{font-size:38px!important}#result-title{font-size:22px!important}.result-row{display:none!important}' });
    await p.waitForTimeout(600);
    shots.result = await p.screenshot();
    await p.context().close();
  }
  // 2. 木曽駒ヶ岳から南アルプス（山名つき）
  {
    const p = await openGame(browser, lang);
    await startFrom(p, '木曽駒ヶ岳');
    await questFor(p, '北岳', { dh: 10, fov: 34, game: { round: 5, points: 380, correct: 4, totalMs: 52000 } });
    await p.evaluate(() => { window.__yama.game.qStart = performance.now() - 3200; });
    await p.click('#btn-labels'); await p.waitForTimeout(800);
    shots.alps = await p.screenshot();
    await p.context().close();
  }
  // 3. 東京スカイツリー天望回廊から富士山の方角
  {
    const p = await openGame(browser, lang);
    await startDeck(p, 1);
    await questFor(p, '富士山', { dh: 3, fov: 16, at: 0.5, game: { round: 2, points: 100, correct: 1, totalMs: 9800 } });
    await p.evaluate(() => { window.__yama.game.qStart = performance.now() - 4100; });
    await p.click('#btn-labels'); await p.waitForTimeout(800);
    shots.deck = await p.screenshot();
    await p.context().close();
  }
  // 5. トップ画面
  {
    const p = await openGame(browser, lang);
    shots.top = await p.screenshot();
    await p.context().close();
  }
  return [shots.fuji, shots.alps, shots.deck, shots.result, shots.top];
}

// ---------- 見出しの帯を付けて 1920×1080 に ----------
function shotHtml(img, cap, c, first) {
  const font = c.font || "'Noto Sans'";
  const band = first ? 210 : 170;
  const h = 1080 - band - 10, w = Math.round(h * 16 / 9);
  return `<html><body style="margin:0;width:1920px;height:1080px;position:relative;overflow:hidden;background:#0d1b2e;font-family:${font},sans-serif">
    <img src="data:image/png;base64,${img}" style="position:absolute;inset:-40px;width:2000px;height:1160px;filter:blur(28px) brightness(0.55)">
    <div style="position:absolute;left:0;right:0;top:0;height:${band}px;background:linear-gradient(180deg,#10284a,#0d1b2e);display:flex;align-items:center;justify-content:center;padding:0 60px;box-sizing:border-box">
      <div id="cap" dir="${c.rtl ? 'rtl' : 'ltr'}" style="color:#fff;font-weight:800;font-size:${first ? 96 : 68}px;line-height:1.15;text-align:center;white-space:nowrap"><span style="color:#ffd166">▲</span> ${esc(cap)}</div>
    </div>
    <img src="data:image/png;base64,${img}" style="position:absolute;top:${band + 10}px;left:${(1920 - w) / 2}px;width:${w}px;height:${h}px;border-radius:18px 18px 0 0;box-shadow:0 0 40px rgba(0,0,0,.6)">
  </body></html>`;
}

// 全角の「：」「｜」のあとで改行し、区切りのある行は途中で折り返さない（日本語・中国語のタイトル）
const titleHtml = (t) => (/[：｜]/.test(t)
  ? esc(t).replace(/：/g, '：\n').replace(/｜/g, '\n').split('\n').map((x) => `<span style="white-space:nowrap">${x}</span>`).join('<br>')
  : esc(t));
function fgHtml(bg, icon, c, lang) {
  const font = c.font || "'Noto Sans'";
  const rtl = !!c.rtl;
  return `<html dir="${rtl ? 'rtl' : 'ltr'}" lang="${lang}"><body style="margin:0;width:1024px;height:500px;position:relative;overflow:hidden;font-family:${font},sans-serif">
    <img src="data:image/png;base64,${bg}" style="position:absolute;inset:0;width:1024px;height:500px;${rtl ? 'transform:scaleX(-1)' : ''}">
    <div style="position:absolute;inset:0;background:linear-gradient(${rtl ? 270 : 90}deg,rgba(10,20,40,0.85) 0%,rgba(10,20,40,0.6) 45%,rgba(10,20,40,0) 72%)"></div>
    <div style="position:absolute;${rtl ? 'right' : 'left'}:64px;top:0;bottom:0;width:520px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;color:#fff">
      <img src="data:image/png;base64,${icon}" style="width:104px;height:104px;border-radius:22px;box-shadow:0 4px 18px rgba(0,0,0,.4)">
      <div id="title" style="font-size:60px;font-weight:800;line-height:1.2;margin-top:20px;word-break:keep-all;text-shadow:0 2px 10px rgba(0,0,0,.55)">${titleHtml(c.title)}</div>
    </div></body></html>`;
}

// 文字が枠に収まるまで小さくする
async function fit(p, sel, { maxW, maxH, min }) {
  await p.evaluate(async ({ sel, maxW, maxH, min }) => {
    await document.fonts.ready;
    const el = document.querySelector(sel);
    let s = parseFloat(getComputedStyle(el).fontSize);
    while (s > min && (el.scrollWidth > maxW || el.getBoundingClientRect().height > maxH)) { s -= 2; el.style.fontSize = s + 'px'; }
  }, { sel, maxW, maxH, min });
}

// フィーチャー グラフィックの背景: 三ツ峠山からの富士山（文字や操作ボタンなし）
async function background(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('yama.lang', 'ja'); } catch (e) {} });
  const p = await ctx.newPage();
  await p.goto(URL); await p.waitForTimeout(300);
  await startFrom(p, '三ツ峠山');
  await questFor(p, '富士山', { dh: -7, fov: 36, at: 0.36 });
  await p.addStyleTag({ content: '#topbar,#compass,#height-ctrl,#toolbar,#toast,#overlay{display:none!important}' });
  await p.waitForTimeout(500);
  const buf = await p.screenshot();
  await ctx.close();
  return buf.toString('base64');
}

(async () => {
  const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(L);
  const browser = await chromium.launch();
  const bg = await background(browser);
  const icon = fs.readFileSync(path.join(__dirname, '..', 'assets', 'icon-only.png')).toString('base64');
  for (const locale of only) {
    const c = L[locale];
    const imgs = await gameShots(browser, c.game);
    const dir = path.join(OUT, locale, 'screenshots');
    fs.rmSync(path.join(OUT, locale), { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    for (let i = 0; i < imgs.length; i++) {
      await page.setContent(shotHtml(imgs[i].toString('base64'), c.caps[i], c, i === 0));
      await fit(page, '#cap', { maxW: 1800, maxH: i === 0 ? 200 : 160, min: 40 });
      await page.screenshot({ path: path.join(dir, `${i + 1}.jpg`), type: 'jpeg', quality: 90 });
    }
    await page.setViewportSize({ width: 1024, height: 500 });
    await page.setContent(fgHtml(bg, icon, c, locale));
    await fit(page, '#title', { maxW: 520, maxH: 230, min: 30 });
    await page.screenshot({ path: path.join(OUT, locale, 'feature-graphic.png') });
    await page.close();
    console.log(`${locale}: done`);
  }
  await browser.close();
})();
