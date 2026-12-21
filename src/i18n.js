// 15 言語の切り替え（文言は src/lang/<言語>.js）
// - 言語は端末（ブラウザ）の言語から決め、トップ画面で切り替えられる（保存する）
// - HTML は data-i18n（文字）/ data-i18n-html（HTML）/ data-i18n-placeholder / data-i18n-aria / data-i18n-title で指定する
// - 山の名前: 日本語・中国語（繁体字）は漢字、ほかの言語はよみがなをローマ字にして「Mt. Fuji」「Yarigatake」のように表す
// - アラビア語は右から左（dir="rtl"）
import ja from './lang/ja.js';
import en from './lang/en.js';
import es from './lang/es.js';
import pt from './lang/pt.js';
import de from './lang/de.js';
import fr from './lang/fr.js';
import it from './lang/it.js';
import ko from './lang/ko.js';
import zhTW from './lang/zh-TW.js';
import id from './lang/id.js';
import ru from './lang/ru.js';
import vi from './lang/vi.js';
import tr from './lang/tr.js';
import th from './lang/th.js';
import ar from './lang/ar.js';

const DICT = { ja, en, es, pt, de, fr, it, ko, 'zh-TW': zhTW, id, ru, vi, tr, th, ar };
// 言語の一覧（切り替えメニューの表示名はその言語自身の名前）
export const LANGS = [
  ['ja', '日本語'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['fr', 'Français'],
  ['it', 'Italiano'], ['ko', '한국어'], ['zh-TW', '繁體中文'], ['id', 'Bahasa Indonesia'], ['ru', 'Русский'],
  ['vi', 'Tiếng Việt'], ['tr', 'Türkçe'], ['th', 'ไทย'], ['ar', 'العربية'],
];

// 端末の言語（例: pt-BR, zh-Hant-TW, in-ID）を対応する言語に。対応していなければ英語
export function matchLang(tag) {
  const l = String(tag || '').toLowerCase();
  if (/^zh/.test(l)) return 'zh-TW'; // 中国語は繁体字だけ対応
  if (/^(in|id)\b/.test(l)) return 'id';
  const base = l.split(/[-_]/)[0];
  return DICT[base] ? base : 'en';
}
function detect() {
  try { const v = localStorage.getItem('yama.lang'); if (v && DICT[v]) return v; } catch { /* 保存できない環境 */ }
  const l = (navigator.languages && navigator.languages[0]) || navigator.language || 'ja';
  return matchLang(l);
}
export let lang = detect();
// 山の名前などをローマ字・英語名で出す言語か（日本語と中国語（繁体字）は漢字で出す）
export const isEn = () => lang !== 'ja' && lang !== 'zh-TW';
export const isJa = () => lang === 'ja';
// 全角のかっこを使う言語（日本語・中国語）
export const paren = (s) => (lang === 'ja' || lang === 'zh-TW' ? `（${s}）` : ` (${s})`);

export function t(key, vars = {}) {
  let s = DICT[lang][key] ?? DICT.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function setLang(l) {
  lang = DICT[l] ? l : 'en';
  try { localStorage.setItem('yama.lang', lang); } catch { /* 保存できない環境 */ }
  applyI18n();
}

export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('app.title');
  root.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((e) => { e.placeholder = t(e.dataset.i18nPlaceholder); });
  root.querySelectorAll('[data-i18n-aria]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-title]').forEach((e) => { e.title = t(e.dataset.i18nTitle); });
}

// ---- 山の名前のローマ字（ヘボン式・長音は省略） ----
const KANA = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho', ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo', ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo', じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゔ: 'vu',
};
const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
export function romaji(kana) {
  const s = toHira(kana);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (s[i] === 'っ') { const nx = KANA[s.slice(i + 1, i + 3)] || KANA[s[i + 1]] || ''; out += nx.startsWith('ch') ? 't' : (nx[0] || ''); continue; }
    if (s[i] === 'ー') continue;
    if (KANA[two]) { out += KANA[two]; i++; continue; }
    out += KANA[s[i]] ?? s[i];
  }
  // 長音を省略（とうきょう → tokyo、おおやま → oyama）
  return out.replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u');
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// 「〜さん・〜ざん・〜やま」は「Mt. 〜」、それ以外（〜だけ・〜みね など）はそのままローマ字
// 英語で定着している呼び方（自動のローマ字化ではうまくいかないもの）
const NAME_EN = {
  立山: 'Tateyama', 丹沢大山: 'Tanzawa-Oyama', 鳳凰山: 'Mt. Hoo', 月山: 'Gassan', 大山: 'Daisen',
  富士山: 'Mt. Fuji', 大雪山: 'Daisetsuzan', 八ヶ岳: 'Yatsugatake',
};
export function mountainEn(yomi, name = '') {
  if (NAME_EN[name] && !(name === '大山' && yomi !== 'だいせん')) return NAME_EN[name];
  if (!yomi) return name;
  const y = toHira(yomi);
  const m = y.match(/^(.+?)(さん|ざん|やま)$/);
  // 「山」の前が短い（3 文字以下）ときは、ひとつの言葉としてローマ字にする（大山 → Oyama、月山 → Gassan）
  if (m && romaji(m[1]).length > 3 && !/おお$/.test(m[1])) return `Mt. ${cap(romaji(m[1]))}`;
  return cap(romaji(y));
}

// ---- 都道府県・地域 ----
const PREF = {
  北海道: 'Hokkaido', 青森県: 'Aomori', 岩手県: 'Iwate', 宮城県: 'Miyagi', 秋田県: 'Akita', 山形県: 'Yamagata', 福島県: 'Fukushima',
  茨城県: 'Ibaraki', 栃木県: 'Tochigi', 群馬県: 'Gunma', 埼玉県: 'Saitama', 千葉県: 'Chiba', 東京都: 'Tokyo', 神奈川県: 'Kanagawa',
  新潟県: 'Niigata', 富山県: 'Toyama', 石川県: 'Ishikawa', 福井県: 'Fukui', 山梨県: 'Yamanashi', 長野県: 'Nagano', 岐阜県: 'Gifu',
  静岡県: 'Shizuoka', 愛知県: 'Aichi', 三重県: 'Mie', 滋賀県: 'Shiga', 京都府: 'Kyoto', 大阪府: 'Osaka', 兵庫県: 'Hyogo', 奈良県: 'Nara',
  和歌山県: 'Wakayama', 鳥取県: 'Tottori', 島根県: 'Shimane', 岡山県: 'Okayama', 広島県: 'Hiroshima', 山口県: 'Yamaguchi',
  徳島県: 'Tokushima', 香川県: 'Kagawa', 愛媛県: 'Ehime', 高知県: 'Kochi', 福岡県: 'Fukuoka', 佐賀県: 'Saga', 長崎県: 'Nagasaki',
  熊本県: 'Kumamoto', 大分県: 'Oita', 宮崎県: 'Miyazaki', 鹿児島県: 'Kagoshima', 沖縄県: 'Okinawa',
};
export const prefEn = (p) => (p || '').split('・').map((x) => PREF[x] || x).join(' / ');
export const AREA_EN = { 東京: 'Tokyo', '神奈川・千葉': 'Kanagawa / Chiba', 東海: 'Tokai', 関西: 'Kansai', 九州: 'Kyushu', 北海道: 'Hokkaido' };
