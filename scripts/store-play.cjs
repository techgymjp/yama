// Google Play 用の 15 言語の画像を作る（play-publisher が読む docs/store/play/<言語>/ に保存）
//   スクリーンショット: docs/store/ の ja-*.png / en-*.png（store-shots.cjs で撮影）に、その言語のキャプションの帯を付ける。
//     ゲームは日本語と英語だけなので、ja-JP は日本語の画面、ほかの言語は英語の画面を使う
//   フィーチャー グラフィック（1024×500）: 三ツ峠山からの富士山の景色に、Google Play に登録済みのその言語のタイトルを重ねる
// 使い方: npm run build && npx vite preview --port 4173 --outDir www を起動しておき、node scripts/store-play.cjs
// （フォントは Noto Sans / Noto Sans CJK / Noto Sans Thai / Noto Sans Arabic を使う）
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = process.env.SHOT_URL || 'http://localhost:4173/';
const STORE = path.join(__dirname, '..', 'docs', 'store');
const OUT = path.join(STORE, 'play');

const SHOTS = ['1-top', '2-fuji', '3-alps', '4-skytree', '5-result'];

// タイトルは Google Play に登録済みのものをそのまま使う（変えるときは Play の掲載文と合わせる）
const L = {
  'ja-JP': {
    title: '山探し：山の名前当てクイズ｜山座同定・富士山・百名山', font: "'Noto Sans CJK JP'",
    caps: ['現在地・好きな場所・展望台からスタート', '景色の中からお題の山を探してタップ', '標高データで本物の山並みを再現', '展望台からの眺めでも遊べる', '10問の正解数とタイムで腕試し'],
  },
  'en-US': {
    title: 'Spot the Mountain: Japan Quiz',
    caps: ['Start from your location, any spot, or an observation deck', 'Find the named mountain in the view and tap it', 'Real ridgelines rebuilt from elevation data', 'Play from observation deck views too', '10 questions: test your score and time'],
  },
  'es-419': {
    title: 'Encuentra la montaña: Japón',
    caps: ['Empieza desde tu ubicación, cualquier lugar o un mirador', 'Encuentra la montaña indicada en el paisaje y tócala', 'Cordilleras reales recreadas con datos de elevación', 'Juega también desde las vistas de miradores', '10 preguntas: pon a prueba tus aciertos y tu tiempo'],
  },
  'pt-BR': {
    title: 'Ache a Montanha: Quiz Japão',
    caps: ['Comece da sua localização, de qualquer lugar ou de um mirante', 'Ache a montanha pedida na paisagem e toque nela', 'Cordilheiras reais recriadas com dados de altitude', 'Jogue também com a vista dos mirantes', '10 perguntas: teste seus acertos e seu tempo'],
  },
  'de-DE': {
    title: 'Berge finden: Japan-Quiz',
    caps: ['Starte am Standort, an jedem Ort oder auf einem Aussichtsturm', 'Finde den gesuchten Berg im Panorama und tippe ihn an', 'Echte Bergketten aus Höhendaten nachgebildet', 'Auch mit der Aussicht von Aussichtstürmen spielbar', '10 Fragen: Teste deine Treffer und deine Zeit'],
  },
  'fr-FR': {
    title: 'Trouve la montagne : Japon',
    caps: ['Pars de ta position, d’un lieu au choix ou d’un belvédère', 'Trouve la montagne demandée dans le paysage et touche-la', 'De vraies crêtes recréées à partir des données d’altitude', 'Joue aussi depuis la vue des belvédères', '10 questions : teste ton score et ton temps'],
  },
  'it-IT': {
    title: 'Trova la montagna: Giappone',
    caps: ['Parti dalla tua posizione, da un luogo a scelta o da un belvedere', 'Trova nel paesaggio la montagna richiesta e toccala', 'Vere catene montuose ricreate dai dati di altitudine', 'Gioca anche dalla vista dei punti panoramici', '10 domande: metti alla prova risposte e tempo'],
  },
  'ko-KR': {
    title: '산 찾기: 일본 산 이름 퀴즈', font: "'Noto Sans CJK KR'",
    caps: ['현재 위치·원하는 장소·전망대에서 시작', '풍경 속에서 문제의 산을 찾아 탭하세요', '고도 데이터로 실제 산줄기를 재현', '전망대에서 보는 풍경으로도 플레이', '10문제의 정답 수와 시간으로 실력 확인'],
  },
  'zh-TW': {
    title: '找山：日本山名猜謎', font: "'Noto Sans CJK TC'",
    caps: ['從目前位置、任選地點或展望台開始', '在風景中找出題目的山並點一下', '以標高資料重現真實山稜', '也能從展望台的視野遊玩', '10題的答對數與時間，挑戰你的實力'],
  },
  id: {
    title: 'Temukan Gunung: Kuis Jepang',
    caps: ['Mulai dari lokasimu, tempat pilihan, atau dek observasi', 'Temukan gunung yang diminta di pemandangan lalu ketuk', 'Punggung gunung asli dibuat ulang dari data ketinggian', 'Main juga dari pemandangan dek observasi', '10 soal: uji jumlah jawaban benar dan waktumu'],
  },
  'ru-RU': {
    title: 'Найди гору: викторина Японии',
    caps: ['Начните с вашего места, любой точки или смотровой площадки', 'Найдите заданную гору в пейзаже и коснитесь её', 'Настоящие хребты, воссозданные по данным о высотах', 'Играйте и с видом со смотровых площадок', '10 вопросов: проверьте точность и время'],
  },
  vi: {
    title: 'Tìm Núi: Đố Vui Nhật Bản',
    caps: ['Bắt đầu từ vị trí của bạn, nơi bất kỳ hoặc đài quan sát', 'Tìm ngọn núi được hỏi trong khung cảnh và chạm vào', 'Dãy núi thật được tái hiện từ dữ liệu độ cao', 'Chơi cả với khung cảnh từ đài quan sát', '10 câu hỏi: thử tài số câu đúng và thời gian'],
  },
  'tr-TR': {
    title: 'Dağı Bul: Japonya Bilgi Oyunu',
    caps: ['Konumundan, istediğin yerden ya da seyir terasından başla', 'İstenen dağı manzarada bul ve dokun', 'Yükseklik verisiyle yeniden oluşturulan gerçek sıradağlar', 'Seyir teraslarının manzarasıyla da oyna', '10 soru: doğru sayını ve süreni test et'],
  },
  th: {
    title: 'หาภูเขา: ควิซญี่ปุ่น', font: "'Noto Sans Thai', 'Noto Sans'",
    caps: ['เริ่มจากตำแหน่งของคุณ สถานที่ที่เลือก หรือจุดชมวิว', 'หาภูเขาตามโจทย์ในทิวทัศน์แล้วแตะเลย', 'จำลองแนวเขาจริงจากข้อมูลความสูง', 'เล่นจากวิวบนจุดชมวิวได้ด้วย', '10 ข้อ: วัดฝีมือด้วยจำนวนข้อที่ถูกและเวลา'],
  },
  ar: {
    title: 'اكتشف الجبل: مسابقة اليابان', font: "'Noto Sans Arabic', 'Noto Sans'", rtl: true,
    caps: ['ابدأ من موقعك أو من أي مكان أو من منصة مشاهدة', 'ابحث عن الجبل المطلوب في المنظر واضغط عليه', 'سلاسل جبلية حقيقية من بيانات الارتفاع', 'العب أيضًا من إطلالة منصات المشاهدة', '10 أسئلة: اختبر عدد إجاباتك الصحيحة ووقتك'],
  },
};

const b64 = (f) => fs.readFileSync(f).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// スクリーンショット 1920×1080: 上にキャプションの帯、下にゲーム画面
function shotHtml(img, cap, lang) {
  const c = L[lang];
  const font = c.font || "'Noto Sans'";
  return `<html lang="${lang}"><body style="margin:0;width:1920px;height:1080px;position:relative;overflow:hidden;background:#0d1b2e;font-family:${font},sans-serif">
    <img src="data:image/png;base64,${img}" style="position:absolute;inset:-40px;width:2000px;height:1160px;filter:blur(28px) brightness(0.55)">
    <div style="position:absolute;left:0;right:0;top:0;height:170px;background:linear-gradient(180deg,#10284a,#0d1b2e);display:flex;align-items:center;justify-content:center;padding:0 60px;box-sizing:border-box">
      <div id="cap" dir="${c.rtl ? 'rtl' : 'ltr'}" style="color:#fff;font-weight:800;font-size:68px;line-height:1.15;text-align:center;white-space:nowrap"><span style="color:#ffd166">▲</span> ${esc(cap)}</div>
    </div>
    <img src="data:image/png;base64,${img}" style="position:absolute;top:180px;left:${(1920 - 1600) / 2}px;width:1600px;height:900px;border-radius:18px 18px 0 0;box-shadow:0 0 40px rgba(0,0,0,.6)">
  </body></html>`;
}

// フィーチャー グラフィック 1024×500
function fgHtml(bg, icon, lang) {
  const c = L[lang];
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

// 全角の「：」「｜」のあとで改行する（日本語・中国語のタイトル）
// 区切りのある行は途中で折り返さず、入りきらなければ文字を小さくする
const titleHtml = (t) => (/[：｜]/.test(t)
  ? esc(t).replace(/：/g, '：\n').replace(/｜/g, '\n').split('\n').map((x) => `<span style="white-space:nowrap">${x}</span>`).join('<br>')
  : esc(t));

// 文字が枠に収まるまで小さくする
async function fit(p, sel, { maxW, maxH, min }) {
  await p.evaluate(async ({ sel, maxW, maxH, min }) => {
    await document.fonts.ready;
    const el = document.querySelector(sel);
    let s = parseFloat(getComputedStyle(el).fontSize);
    while (s > min && (el.scrollWidth > maxW || el.getBoundingClientRect().height > maxH)) { s -= 2; el.style.fontSize = s + 'px'; }
  }, { sel, maxW, maxH, min });
}

async function background(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('yama.lang', 'ja'); } catch (e) {} });
  const p = await ctx.newPage();
  await p.goto(URL); await p.waitForTimeout(300);
  await p.click('#btn-start-place');
  await p.fill('#search', '三ツ峠山'); await p.dispatchEvent('#search', 'change');
  await p.click('#btn-picker-ok');
  await p.waitForFunction(() => window.__yama && window.__yama.game.target, null, { timeout: 150000 });
  await p.waitForTimeout(4800);
  await p.evaluate(() => {
    const s = window.__yama;
    const t = s.peaks.find((x) => x.name === '富士山' && x.visible);
    s.game.target = t; s.fov = 36;
    s.heading = (t.az - 7 + 360) % 360;
    const f = innerWidth / (s.fov * Math.PI / 180);
    s.pitch = Math.atan(t.tanAlt + (0.36 - 0.5) * innerHeight / f) * 180 / Math.PI;
    window.dispatchEvent(new Event('resize'));
  });
  await p.waitForTimeout(3500);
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
  const icon = b64(path.join(__dirname, '..', 'assets', 'icon-only.png'));
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  for (const lang of only) {
    const dir = path.join(OUT, lang, 'screenshots');
    fs.rmSync(path.join(OUT, lang), { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const src = lang === 'ja-JP' ? 'ja' : 'en';
    for (let i = 0; i < SHOTS.length; i++) {
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.setContent(shotHtml(b64(path.join(STORE, `${src}-${SHOTS[i]}.png`)), L[lang].caps[i], lang));
      await fit(page, '#cap', { maxW: 1800, maxH: 160, min: 40 });
      await page.screenshot({ path: path.join(dir, `${SHOTS[i]}.jpg`), type: 'jpeg', quality: 90 });
    }
    await page.setViewportSize({ width: 1024, height: 500 });
    await page.setContent(fgHtml(bg, icon, lang));
    await fit(page, '#title', { maxW: 520, maxH: 230, min: 30 });
    await page.screenshot({ path: path.join(OUT, lang, 'feature-graphic.png') });
    console.log(`${lang}: done`);
  }
  await browser.close();
})();
