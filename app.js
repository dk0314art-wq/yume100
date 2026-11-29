/* 夢100リスト — app.js
 * データはすべて端末内の IndexedDB に保存する（写真も含む）。外部サービスへの通信はしない。
 */
(() => {
'use strict';

/* ---------- 定数 ---------- */
const APP_VERSION = '1.2.0';
const GOAL = 100;
const MILESTONES = [10, 25, 50, 75, 100];
const NS = 'http://www.w3.org/2000/svg';

const CATS_DEFAULT = [
  { id: 'work',   name: '仕事・キャリア',   color: '#3F6FD9' },
  { id: 'money',  name: 'お金・資産',       color: '#B88A2A' },
  { id: 'health', name: '健康・美容',       color: '#3B9E6E' },
  { id: 'family', name: '家族・パートナー', color: '#D65D78' },
  { id: 'people', name: '人間関係',         color: '#DB7B38' },
  { id: 'hobby',  name: '趣味・遊び',       color: '#8E63D2' },
  { id: 'learn',  name: '学び・自己成長',   color: '#2A93A8' },
  { id: 'life',   name: '暮らし・環境',     color: '#7A8649' },
];
const CAT_IDS = CATS_DEFAULT.map(c => c.id);
const PALETTE = ['#3F6FD9', '#5B5FD6', '#8E63D2', '#BE559A', '#D65D78', '#CF4F3E',
                 '#DB7B38', '#B88A2A', '#7A8649', '#3B9E6E', '#2A93A8', '#6B7280'];

const STATUS = {
  want:  { label: '叶えたい' },
  doing: { label: '進行中' },
  done:  { label: '達成済み' },
};
const PRIORITY = { 3: '高', 2: '中', 1: '低' };
const SORTS = [
  { id: 'new',      label: '新しく書いた順' },
  { id: 'old',      label: '古い順' },
  { id: 'priority', label: '優先度が高い順' },
  { id: 'when',     label: '叶えたい時期が近い順' },
  { id: 'status',   label: '進行中を先に' },
  { id: 'title',    label: '名前順' },
];

const PROMPTS = {
  work:   ['10年後、どんな肩書きで紹介されたいですか？', 'お金をもらわなくても、やってみたい仕事は？', 'いつか一緒に働いてみたい人は？', '仕事で一度は立ってみたい舞台は？'],
  money:  ['お金の心配がなくなったら、最初に何をしますか？', 'いつか手に入れたい「一生もの」は？', 'いくら貯まったら、心から安心できますか？', '大切な人のためにお金を使うなら、何に使いたいですか？'],
  health: ['10年後、どんな体で朝を迎えていたいですか？', '一度は出てみたい大会やレースは？', 'ずっと続けたい習慣は？', '自分をいたわる、とっておきのご褒美は？'],
  family: ['大切な人と行きたい場所は？', '家族に贈りたい体験や言葉は？', '理想の記念日の過ごし方は？', '親や子どもに見せたい景色は？'],
  people: ['もう一度会いたい人は誰ですか？', 'いつか会ってみたい憧れの人は？', '仲間と一緒にやってみたいことは？', 'どんな人たちに囲まれていたいですか？'],
  hobby:  ['子どもの頃にやりたかったことは？', '一生に一度は見たい景色は？', '時間を忘れて没頭したいことは？', '行ってみたい国や街は？'],
  learn:  ['身につけたい技術や言葉は？', '挑戦してみたい資格や試験は？', '深く学んでみたい分野は？', '人に教えられるほど極めたいことは？'],
  life:   ['理想の朝を過ごす部屋は、どんな部屋ですか？', '住んでみたい街は？', '手放したいもの、迎え入れたいものは？', '暮らしに取り入れたい「お気に入り」は？'],
};

const CHEERS = [
  '夢がひとつ、現実になりました。',
  'ここまで歩いてきた自分に、大きな拍手を。',
  '書いた夢が、本当になりました。',
  '最高の一歩です。次の夢も、きっと近づいています。',
  'この瞬間を、ずっと覚えておきましょう。',
];
const MILESTONE_MSG = {
  10:  '10個の夢が叶いました。夢を叶える力が、確かに育っています。',
  25:  '25個達成。リストの4分の1が、もう現実です。',
  50:  '50個達成。折り返し地点です。ここまでの道のりを誇ってください。',
  75:  '75個達成。残りの夢も、すぐそこまで来ています。',
  100: '100個の夢を叶えました。本当におめでとうございます。新しい夢も、ここから書き足していけます。',
};
const TAGLINES = [
  '今日も、夢にひとつ近づく日。',
  '書いた夢から、未来は動き出します。',
  '大きな夢も、小さな夢も、ここに。',
  '叶えたい未来を、毎日ながめよう。',
];

/* ---------- アイコン（信頼できる固定の SVG） ---------- */
const ICONS = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  balance: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/><path d="M12 12H3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  vision: '<rect x="3.5" y="3.5" width="7" height="9" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.6"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.6"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.6"/>',
  records: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.6M16 6h2.5a2.5 2.5 0 0 1-2.6 3.6"/><path d="M12 13v4M8.5 20h7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  sort: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  list: '<rect x="4" y="5" width="5" height="5" rx="1.3"/><rect x="4" y="14" width="5" height="5" rx="1.3"/><path d="M12 7.5h8M12 16.5h8"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  shuffle: '<path d="M4 7h3.5c2 0 3 1 4.2 3l1.6 3c1.2 2 2.2 3 4.2 3H20M4 16h3.5c1.3 0 2.2-.4 3-1.3M13.3 8.3c.8-.9 1.7-1.3 3-1.3H20M17.5 4.5 20 7l-2.5 2.5M17.5 13.5 20 16l-2.5 2.5"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
  backup: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/>',
  restore: '<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13"/>',
  palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.5 1.6-1.5h2a4.1 4.1 0 0 0 4.1-4.2C20.5 6.6 16.7 3.5 12 3.5z"/><circle cx="7.8" cy="11" r="1.1"/><circle cx="10.5" cy="7.4" r="1.1"/><circle cx="15" cy="7.6" r="1.1"/>',
  trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6 7l1 12a1.5 1.5 0 0 0 1.5 1.4h7a1.5 1.5 0 0 0 1.5-1.4L18 7M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  sparkle: '<path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z"/><path d="M18.5 15.5c.3 1.6 1 2.4 2.5 2.7-1.5.3-2.2 1-2.5 2.6-.3-1.6-1-2.3-2.5-2.6 1.5-.3 2.2-1.1 2.5-2.7z"/>',
  flag: '<path d="M5.5 21V4.5M5.5 4.5h11l-2 4 2 4h-11"/>',
  // カテゴリー
  work:   '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M8.5 7.5V6A1.5 1.5 0 0 1 10 4.5h4A1.5 1.5 0 0 1 15.5 6v1.5M3.5 12.5h17"/>',
  money:  '<circle cx="12" cy="12" r="8.5"/><path d="m9 7.5 3 4.2 3-4.2M12 11.7V17M9.3 12.8h5.4M9.3 15h5.4"/>',
  health: '<path d="M5.5 18.5c0-7.6 4.8-12.4 13-13 0 8.4-4.8 13-12.2 13z"/><path d="M5.5 18.5 12.6 11.4"/>',
  family: '<path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/>',
  people: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19.5c0-3.1 2.5-5.5 5.5-5.5s5.5 2.4 5.5 5.5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.2 14.1c2.5.3 4.3 2.4 4.3 5.1"/>',
  hobby:  '<path d="m12 3.8 2.3 5 5.4.6-4 3.7 1.1 5.4L12 15.8l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  learn:  '<path d="M4 6A1.5 1.5 0 0 1 5.5 4.5H11v15H5.5A1.5 1.5 0 0 1 4 18zM20 6a1.5 1.5 0 0 0-1.5-1.5H13v15h5.5A1.5 1.5 0 0 0 20 18z"/>',
  life:   '<path d="M4.5 11 12 4.5l7.5 6.5v8a1 1 0 0 1-1 1h-4.3v-5.5H9.8V20H5.5a1 1 0 0 1-1-1z"/>',
  none:   '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>',
};

/* ---------- 小さな道具 ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const pad = n => String(n).padStart(2, '0');
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const clampStr = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
let reduceMotion = false;

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const c of kids.flat()) if (c != null) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
function icon(name, cls = '') {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('class', 'ic ' + cls);
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ICONS[name] || ICONS.none;
  return el;
}
function hashStr(str) { let x = 2166136261; for (const ch of str) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619); } return x >>> 0; }
function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y) return '';
  return d ? `${y}年${m}月${d}日` : `${y}年${m}月`;
}
function fmtMonth(v) { if (!v) return ''; const [y, m] = v.split('-').map(Number); return y && m ? `${y}年${m}月` : ''; }
function fmtBytes(n) { if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + 'KB'; return (n / 1024 / 1024).toFixed(1) + 'MB'; }
function daysSince(ts) { return Math.floor((Date.now() - ts) / 86400000); }

/* ---------- 保存（IndexedDB。使えないときはメモリ） ---------- */
const store = {
  db: null,
  mem: null,
  async init() {
    try {
      if (!('indexedDB' in window)) throw new Error('no idb');
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('dream100', 1);
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains('dreams')) d.createObjectStore('dreams', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('images')) d.createObjectStore('images', { keyPath: 'key' });
          if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
        r.onblocked = () => rej(new Error('blocked'));
        setTimeout(() => rej(new Error('timeout')), 6000);
      });
    } catch (e) {
      console.warn('IndexedDB unavailable', e);
      this.mem = { dreams: new Map(), images: new Map(), meta: new Map() };
    }
  },
  get persistent() { return !!this.db; },
  _req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async getAll(name) {
    if (this.mem) return [...this.mem[name].values()];
    const t = this.db.transaction(name, 'readonly');
    return this._req(t.objectStore(name).getAll());
  },
  async get(name, key) {
    if (this.mem) return this.mem[name].get(key);
    const t = this.db.transaction(name, 'readonly');
    return this._req(t.objectStore(name).get(key));
  },
  async keys(name) {
    if (this.mem) return [...this.mem[name].keys()];
    const t = this.db.transaction(name, 'readonly');
    return this._req(t.objectStore(name).getAllKeys());
  },
  /** ops: [{s:'dreams', op:'put'|'delete'|'clear', v, k}] を1つのトランザクションで */
  async write(ops) {
    if (!ops.length) return;
    if (this.mem) {
      for (const o of ops) {
        const m = this.mem[o.s];
        if (o.op === 'put') m.set(o.s === 'dreams' ? o.v.id : o.v.key, o.v);
        else if (o.op === 'delete') m.delete(o.k);
        else if (o.op === 'clear') m.clear();
      }
      return;
    }
    const names = [...new Set(ops.map(o => o.s))];
    await new Promise((res, rej) => {
      let t;
      try { t = this.db.transaction(names, 'readwrite'); } catch (e) { rej(e); return; }
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('AbortError'));
      try {
        for (const o of ops) {
          const os = t.objectStore(o.s);
          if (o.op === 'put') os.put(o.v);
          else if (o.op === 'delete') os.delete(o.k);
          else if (o.op === 'clear') os.clear();
        }
      } catch (e) { try { t.abort(); } catch (_) {} rej(e); }
    });
  },
};

/* ---------- 状態 ---------- */
const S = {
  dreams: [],
  cats: CATS_DEFAULT.map(c => ({ ...c })),
  settings: { view: 'grid', sort: 'new', theme: 'system', motion: 'auto', lastBackupAt: null, milestones: [] },
  tab: 'home',
  filterCat: 'all',
  filterStatus: 'all',
  query: '',
  visionMode: 'want',
  shuffle: 0,
  tagline: TAGLINES[Math.floor(Math.random() * TAGLINES.length)],
  lastRing: { reg: 0, done: 0 },
  scroll: {},
  hideBackupBanner: false,
};

const catById = id => S.cats.find(c => c.id === id) || null;
const catColor = id => (catById(id) || { color: '#8A8D94' }).color;
const catName = id => (catById(id) || { name: '未分類' }).name;
const doneDreams = () => S.dreams.filter(d => d.status === 'done');

function saveSettings() {
  return store.write([{ s: 'meta', op: 'put', v: { key: 'settings', value: S.settings } }]).catch(e => showSaveError(e));
}

/* ---------- 画像（圧縮・読み込み） ---------- */
const urlCache = new Map();
function loadImageEl(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('decode'));
    img.src = src;
  });
}
async function resizeToBlob(source, maxSide, quality) {
  const sw = source.naturalWidth || source.width, sh = source.naturalHeight || source.height;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale)), hgt = Math.max(1, Math.round(sh * scale));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = hgt;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, hgt);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, hgt);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', quality));
  if (!blob) throw new Error('encode');
  return { blob, w, h: hgt };
}
/** ファイル → 自動で小さくした本体（長辺1600px）と一覧用（長辺640px） */
async function processImage(file) {
  if (file.size > 60 * 1024 * 1024) throw Object.assign(new Error('too big'), { userMsg: '写真が大きすぎます（60MBまで）。' });
  const url = URL.createObjectURL(file);
  try {
    let img;
    try { img = await loadImageEl(url); }
    catch (e) { throw Object.assign(e, { userMsg: 'この写真は読み込めませんでした。JPEG か PNG の写真でお試しください。' }); }
    const full = await resizeToBlob(img, 1600, 0.82);
    const thumb = await resizeToBlob(img, 640, 0.78);
    return { full, thumb };
  } finally { URL.revokeObjectURL(url); }
}
async function imageRecords(id, proc) {
  const [fb, tb] = await Promise.all([proc.full.blob.arrayBuffer(), proc.thumb.blob.arrayBuffer()]);
  return [
    { key: id, buf: fb, type: 'image/jpeg', w: proc.full.w, h: proc.full.h },
    { key: id + ':t', buf: tb, type: 'image/jpeg', w: proc.thumb.w, h: proc.thumb.h },
  ];
}
const imgDeleteOps = id => [{ s: 'images', op: 'delete', k: id }, { s: 'images', op: 'delete', k: id + ':t' }];
function dropUrl(id) {
  for (const k of [id, id + ':t']) { const u = urlCache.get(k); if (u) { URL.revokeObjectURL(u.url); urlCache.delete(k); } }
}
async function getImageInfo(id, kind = 'thumb') {
  if (!id) return null;
  const key = kind === 'thumb' ? id + ':t' : id;
  if (urlCache.has(key)) return urlCache.get(key);
  let rec = await store.get('images', key).catch(() => null);
  if (!rec && kind === 'thumb') return getImageInfo(id, 'full');
  if (!rec) return null;
  const info = { url: URL.createObjectURL(new Blob([rec.buf], { type: rec.type || 'image/jpeg' })), w: rec.w, h: rec.h };
  urlCache.set(key, info);
  return info;
}
function imgEl(id, kind = 'thumb', alt = '', cls = '') {
  const img = h('img', { alt, class: cls, decoding: 'async', draggable: 'false' });
  img.classList.add('img-loading');
  getImageInfo(id, kind).then(info => {
    if (!info) { img.classList.add('img-missing'); return; }
    img.onload = () => img.classList.remove('img-loading');
    img.src = info.url;
    if (info.w && info.h) img.style.setProperty('--ar', `${info.w} / ${info.h}`);
  });
  return img;
}

/* ---------- テーマ・動き ---------- */
const mqDark = window.matchMedia('(prefers-color-scheme: dark)');
const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function applyTheme() {
  const root = document.documentElement;
  if (S.settings.theme === 'light' || S.settings.theme === 'dark') root.setAttribute('data-theme', S.settings.theme);
  else if (root.dataset.appTheme) root.removeAttribute('data-theme');
  root.dataset.appTheme = S.settings.theme;
  reduceMotion = S.settings.motion === 'reduce' || mqMotion.matches;
  root.classList.toggle('rm', reduceMotion);
}
mqMotion.addEventListener?.('change', applyTheme);

/* ---------- トースト ---------- */
function toast(msg, { action, onAction, duration = 2600, kind = '' } = {}) {
  const box = $('#toasts');
  const el = h('div', { class: 'toast ' + kind, role: kind === 'error' ? 'alert' : 'status' },
    kind === 'error' ? h('span', { class: 'toast-dot', 'aria-hidden': 'true' }) : null,
    h('span', { class: 'toast-msg', text: msg }));
  let timer;
  const close = () => { clearTimeout(timer); el.classList.add('out'); setTimeout(() => el.remove(), reduceMotion ? 0 : 250); };
  if (action) el.append(h('button', { class: 'toast-action', type: 'button', onclick: () => { close(); onAction && onAction(); } }, action));
  box.append(el);
  timer = setTimeout(close, duration);
  return close;
}
function showSaveError(e) {
  console.error(e);
  const quota = e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message)));
  toast(quota
    ? '保存できませんでした。端末の空き容量が足りないようです。写真を減らすか、空き容量を増やしてから、もう一度お試しください。'
    : '保存できませんでした。入力した内容はそのまま残っています。もう一度お試しください。', { kind: 'error', duration: 7000 });
}

/* ---------- シート（下から出る画面） ---------- */
const sheetStack = [];
function lockScroll(on) {
  document.documentElement.classList.toggle('locked', on);
}
function openSheet({ title = '', left, right, content, className = '', onClose, label }) {
  const layer = h('div', { class: 'sheet-layer' });
  const backdrop = h('div', { class: 'sheet-backdrop' });
  const api = { closed: false, beforeClose: null };
  const mkBtn = spec => spec ? h('button', {
    type: 'button', class: 'bar-btn' + (spec.primary ? ' primary' : ''),
    onclick: () => spec.onClick(api), 'aria-label': spec.aria || null,
  }, spec.icon ? icon(spec.icon) : spec.label) : null;
  const leftBtn = mkBtn(left), rightBtn = mkBtn(right);
  const header = h('div', { class: 'sheet-header' },
    h('div', { class: 'sheet-grabber', 'aria-hidden': 'true' }),
    h('div', { class: 'sheet-bar' },
      h('div', { class: 'sheet-bar-side' }, leftBtn),
      h('h2', { class: 'sheet-title', text: title }),
      h('div', { class: 'sheet-bar-side right' }, rightBtn)));
  const body = h('div', { class: 'sheet-body' });
  if (content) body.append(content);
  const panel = h('div', { class: 'sheet ' + className, role: 'dialog', 'aria-modal': 'true', 'aria-label': label || title || '詳細', tabindex: '-1' }, header, body);
  layer.append(backdrop, panel);
  $('#sheets').append(layer);
  sheetStack.push(api);
  lockScroll(true);
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
  setTimeout(() => panel.focus({ preventScroll: true }), 30);

  Object.assign(api, {
    el: panel, body, leftBtn, rightBtn,
    setContent(c) { body.replaceChildren(c); },
    async tryClose() {
      if (api.beforeClose && !(await api.beforeClose())) return;
      api.close();
    },
    close() {
      if (api.closed) return;
      api.closed = true;
      const i = sheetStack.indexOf(api); if (i >= 0) sheetStack.splice(i, 1);
      layer.classList.remove('open');
      layer.classList.add('closing');
      setTimeout(() => {
        layer.remove();
        if (!sheetStack.length && !$('.dialog-layer')) lockScroll(false);
        onClose && onClose();
      }, reduceMotion ? 0 : 320);
    },
  });
  backdrop.addEventListener('click', () => api.tryClose());

  // 下へ引っぱって閉じる
  let startY = null, dy = 0;
  header.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    startY = e.clientY; dy = 0; panel.classList.add('dragging');
    header.setPointerCapture(e.pointerId);
  });
  header.addEventListener('pointermove', e => {
    if (startY == null) return;
    dy = Math.max(0, e.clientY - startY);
    panel.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (startY == null) return;
    startY = null; panel.classList.remove('dragging'); panel.style.transform = '';
    if (dy > 110) api.tryClose();
  };
  header.addEventListener('pointerup', end);
  header.addEventListener('pointercancel', end);
  return api;
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('.dialog-layer')) return;
  const top = sheetStack[sheetStack.length - 1];
  if (top) top.tryClose();
});

/** ページ内の確認ダイアログ。押したボタンの key を返す（やめたら null） */
function confirmDialog({ title, message, buttons }) {
  return new Promise(resolve => {
    const layer = h('div', { class: 'dialog-layer' });
    const done = key => {
      layer.classList.remove('open');
      setTimeout(() => { layer.remove(); if (!sheetStack.length) lockScroll(false); }, reduceMotion ? 0 : 200);
      resolve(key);
    };
    const box = h('div', { class: 'dialog', tabindex: '-1', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'dialog-text' },
        h('h3', { class: 'dialog-title', text: title }),
        message ? h('p', { class: 'dialog-msg', text: message }) : null),
      h('div', { class: 'dialog-buttons' + (buttons.length > 2 ? ' stacked' : '') },
        buttons.map(b => h('button', { type: 'button', class: 'dialog-btn ' + (b.style || ''), onclick: () => done(b.key) }, b.label))));
    layer.append(box);
    layer.addEventListener('click', e => { if (e.target === layer) done(null); });
    layer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } });
    document.body.append(layer);
    lockScroll(true);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
    setTimeout(() => box.focus({ preventScroll: true }), 50);
  });
}

/* ---------- 共通の部品 ---------- */
function seg(options, value, onChange, { id, small = false, label } = {}) {
  const wrap = h('div', { class: 'seg' + (small ? ' small' : ''), role: 'radiogroup', 'aria-label': label || null, id: id || null });
  const btns = options.map(o => h('button', {
    type: 'button', class: 'seg-btn', role: 'radio', 'aria-checked': String(o.value === value),
    onclick: () => {
      if (wrap.dataset.value === String(o.value)) return;
      set(o.value); onChange(o.value);
    },
  }, o.label));
  const thumb = h('span', { class: 'seg-thumb', 'aria-hidden': 'true' });
  wrap.append(thumb, ...btns);
  wrap.style.setProperty('--n', options.length);
  function set(v) {
    wrap.dataset.value = String(v);
    const i = Math.max(0, options.findIndex(o => o.value === v));
    wrap.style.setProperty('--i', i);
    btns.forEach((b, j) => b.setAttribute('aria-checked', String(j === i)));
  }
  set(value);
  wrap.setValue = set;
  return wrap;
}
function catTag(id, { small = false } = {}) {
  const c = catById(id);
  const el = h('span', { class: 'tag' + (small ? ' small' : '') }, h('span', { class: 'tag-dot' }), c ? c.name : '未分類');
  el.style.setProperty('--c', c ? c.color : '#8A8D94');
  return el;
}
function statusPill(st) {
  return h('span', { class: 'status status-' + st }, st === 'done' ? icon('check') : null, STATUS[st].label);
}
function placeholderArt(catId, cls = '') {
  const el = h('div', { class: 'ph ' + cls, 'aria-hidden': 'true' }, icon(catById(catId) ? catId : 'none'));
  el.style.setProperty('--c', catColor(catId));
  return el;
}
function field(label, control, { hint, id } = {}) {
  return h('div', { class: 'field' },
    h('label', { class: 'field-label', for: id || null }, label),
    control,
    hint ? h('p', { class: 'field-hint', text: hint }) : null);
}
function emptyState({ art, title, text, actions = [] }) {
  return h('div', { class: 'empty' }, art, h('h3', { class: 'empty-title', text: title }), h('p', { class: 'empty-text', text }), actions.length ? h('div', { class: 'empty-actions' }, actions) : null);
}
function btn(label, onClick, cls = '', ic) {
  return h('button', { type: 'button', class: 'btn ' + cls, onclick: onClick }, ic ? icon(ic) : null, h('span', { text: label }));
}

/* ---------- 進捗リング ---------- */
function progressRings(reg, done) {
  const denom = Math.max(GOAL, reg);
  const R1 = 52, R2 = 38, C1 = 2 * Math.PI * R1, C2 = 2 * Math.PI * R2;
  const from = S.lastRing;
  const mk = (r, cls, C, frac) => {
    const c = s('circle', { cx: 60, cy: 60, r, class: 'ring-val ' + cls, 'stroke-dasharray': C.toFixed(2), 'stroke-dashoffset': (C * (1 - frac)).toFixed(2), transform: 'rotate(-90 60 60)' });
    return c;
  };
  const fA0 = Math.min(1, from.reg / Math.max(GOAL, from.reg || 0)), fB0 = Math.min(1, from.done / Math.max(GOAL, from.reg || 0));
  const fA = Math.min(1, reg / denom), fB = Math.min(1, done / denom);
  const a = mk(R1, 'ring-a', C1, fA0), b = mk(R2, 'ring-b', C2, fB0);
  const svg = s('svg', { viewBox: '0 0 120 120', class: 'rings', role: 'img', 'aria-label': `登録${reg}件、達成${done}件` },
    s('circle', { cx: 60, cy: 60, r: R1, class: 'ring-track ring-a' }),
    s('circle', { cx: 60, cy: 60, r: R2, class: 'ring-track ring-b' }),
    a, b);
  a.style.opacity = fA > 0 ? 1 : 0;
  b.style.opacity = fB > 0 ? 1 : 0;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    a.style.strokeDashoffset = (C1 * (1 - fA)).toFixed(2);
    b.style.strokeDashoffset = (C2 * (1 - fB)).toFixed(2);
  }));
  S.lastRing = { reg, done };
  return h('div', { class: 'rings-wrap' }, svg,
    h('div', { class: 'rings-center' }, h('span', { class: 'rings-num num', text: String(done) }), h('span', { class: 'rings-sub', text: '達成' })));
}
function miniRing(frac, color) {
  const R = 15, C = 2 * Math.PI * R;
  const svg = s('svg', { viewBox: '0 0 36 36', class: 'mini-ring', 'aria-hidden': 'true' },
    s('circle', { cx: 18, cy: 18, r: R, class: 'mini-track' }),
    frac > 0 ? s('circle', { cx: 18, cy: 18, r: R, class: 'mini-val', 'stroke-dasharray': C.toFixed(2), 'stroke-dashoffset': (C * (1 - frac)).toFixed(2), transform: 'rotate(-90 18 18)' }) : null);
  svg.style.setProperty('--c', color);
  return svg;
}

/* ---------- 画面の骨組み ---------- */
const TABS = [
  { id: 'home', label: 'ホーム', icon: 'home', title: '夢100リスト' },
  { id: 'balance', label: 'バランス', icon: 'balance', title: 'バランス' },
  { id: 'add', label: '夢を追加', icon: 'plus' },
  { id: 'vision', label: 'ビジョン', icon: 'vision', title: 'ビジョンボード' },
  { id: 'records', label: '達成記録', icon: 'records', title: '達成記録' },
];
/* キーボードが出たとき：シートをキーボードの上までにし、入力欄を見える位置へ。下のタブは隠す */
function watchKeyboard() {
  const vv = window.visualViewport;
  const root = document.documentElement;
  const update = () => {
    const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    root.style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px');
    root.classList.toggle('kb-open', kb > 80);
  };
  if (vv) { vv.addEventListener('resize', update); vv.addEventListener('scroll', update); }
  document.addEventListener('focusin', e => {
    const t = e.target;
    if (!t.matches || !t.matches('input:not([type=file]):not([type=color]), textarea')) return;
    root.classList.add('typing');
    setTimeout(() => { if (document.activeElement === t) t.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); }, 320);
  });
  document.addEventListener('focusout', () => setTimeout(() => {
    const a = document.activeElement;
    if (!(a && a.matches && a.matches('input, textarea'))) root.classList.remove('typing');
  }, 50));
}
/* ふつうのアプリと同じ触り心地：指で広げる拡大を止め、画面全体のびよんと引っぱる動きも止める（中身だけスクロール） */
function lockAppGestures() {
  const stop = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, { passive: false }));
  const canScroll = (el, dy, dx) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (dy && /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) {
        if ((dy > 0 && n.scrollTop > 0) || (dy < 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1)) return true;
        return n.matches('#view, .sheet-body'); // 端でも、その中だけで止まる（overscroll-behavior: contain）
      }
      if (dx && /(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) return true;
    }
    return false;
  };
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1) { e.preventDefault(); return; }
    const t = e.touches[0];
    const dy = t.clientY - sy, dx = t.clientX - sx;
    const vertical = Math.abs(dy) >= Math.abs(dx);
    if (e.target.closest && e.target.closest('.sheet-header')) return; // シートを下へ引いて閉じる操作
    if (!canScroll(e.target, vertical ? dy : 0, vertical ? 0 : dx)) e.preventDefault();
  }, { passive: false });
  // ダブルタップの拡大は touch-action: manipulation と viewport の設定で止める（連続タップは消さない）
}
function buildChrome() {
  lockAppGestures();
  watchKeyboard();
  const nav = $('#tabbar');
  nav.replaceChildren(...TABS.map(t => {
    if (t.id === 'add') {
      return h('button', { type: 'button', class: 'tab tab-add', 'aria-label': '夢を追加', onclick: () => openDreamForm({}) },
        h('span', { class: 'tab-add-btn' }, icon('plus')), h('span', { class: 'tab-label', text: t.label }));
    }
    return h('button', { type: 'button', class: 'tab', 'data-tab': t.id, onclick: () => go(t.id) },
      icon(t.icon), h('span', { class: 'tab-label', text: t.label }));
  }));
  $('#view').addEventListener('scroll', onScroll, { passive: true });
}
function onScroll() {
  $('#topbar').classList.toggle('show', scroller().scrollTop > 56);
}
function go(tab, opts = {}) {
  if (S.tab !== tab) S.scroll[S.tab] = scroller().scrollTop;
  const changed = S.tab !== tab;
  S.tab = tab;
  render();
  const sc = scroller();
  sc.scrollTop = opts.keepScroll ? (S.scroll[tab] || 0) : (changed ? (S.scroll[tab] || 0) : sc.scrollTop);
  if (opts.top) sc.scrollTop = 0;
  onScroll();
}
function render() {
  document.querySelectorAll('#tabbar .tab[data-tab]').forEach(b => {
    const on = b.dataset.tab === S.tab;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  const t = TABS.find(x => x.id === S.tab);
  $('#topbarTitle').textContent = t.title;
  const view = $('#view');
  view.classList.remove('enter');
  const node = ({ home: renderHome, balance: renderBalance, vision: renderVision, records: renderRecords })[S.tab]();
  view.replaceChildren(node);
  void view.offsetWidth;
  view.classList.add('enter');
}
function rerender() { const sc = scroller(); const y = sc.scrollTop; render(); sc.scrollTop = y; }
/** 画面の中で動くのは #view だけ（下のタブは動かない） */
function scroller() { return $('#view'); }

function pageHeader(title, sub, extra) {
  return h('header', { class: 'page-head' },
    h('div', { class: 'page-head-row' },
      h('div', { class: 'page-head-text' },
        sub ? h('p', { class: 'eyebrow', text: sub }) : null,
        h('h1', { class: 'large-title', text: title })),
      extra || null));
}

/* ---------- ホーム ---------- */
function renderHome() {
  const all = S.dreams;
  const done = doneDreams().length;
  const dateStr = new Intl.DateTimeFormat('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
  const root = h('div', { class: 'page home' });
  root.append(pageHeader('夢100リスト', dateStr,
    h('button', { type: 'button', class: 'icon-btn round', 'aria-label': '設定', onclick: openSettings }, icon('gear'))));
  root.append(h('p', { class: 'tagline', text: S.tagline }));

  // まとめ
  const reg = all.length;
  const rate = Math.round(done / Math.max(GOAL, reg) * 100);
  const left = GOAL - reg;
  root.append(h('section', { class: 'card summary', 'aria-label': '進み具合' },
    progressRings(reg, done),
    h('div', { class: 'summary-stats' },
      h('div', { class: 'stat' }, h('span', { class: 'stat-label' }, h('i', { class: 'key key-a' }), '登録'), h('span', { class: 'stat-val' }, h('b', { class: 'num', text: String(reg) }), h('small', { text: ' / ' + GOAL }))),
      h('div', { class: 'stat' }, h('span', { class: 'stat-label' }, h('i', { class: 'key key-b' }), '達成'), h('span', { class: 'stat-val' }, h('b', { class: 'num', text: String(done) }), h('small', { text: ' 個' }))),
      h('div', { class: 'stat' }, h('span', { class: 'stat-label', text: '達成率' }), h('span', { class: 'stat-val' }, h('b', { class: 'num', text: String(rate) }), h('small', { text: ' %' }))),
    ),
    h('p', { class: 'summary-note', text: reg === 0 ? '100個の夢を、ここから書いていきましょう。' : left > 0 ? `あと${left}個、夢を書き足せます。` : '100個を超えても、夢はいくつでも書き足せます。' }),
  ));

  if (!all.length) {
    root.append(emptyState({
      art: h('div', { class: 'empty-art' }, icon('sparkle')),
      title: '最初の夢を書いてみましょう',
      text: '大きな夢も、小さな夢も大歓迎です。タイトルだけで登録できます。',
      actions: [btn('夢を追加する', () => openDreamForm({}), 'primary', 'plus'), btn('思いつかないときは', () => openPrompts(), 'plain', 'bulb')],
    }));
    return root;
  }

  // バックアップのお知らせ
  const lb = S.settings.lastBackupAt;
  if (!S.hideBackupBanner && (!lb || daysSince(lb) >= 14)) {
    root.append(h('section', { class: 'notice' },
      icon('backup', 'notice-ic'),
      h('div', { class: 'notice-text' },
        h('b', { text: lb ? `前回のバックアップから${daysSince(lb)}日たちました` : '夢はこの端末の中にだけ保存されています' }),
        h('span', { text: '機種変更やデータの消去に備えて、バックアップを保存しておくと安心です。' })),
      h('div', { class: 'notice-actions' },
        h('button', { type: 'button', class: 'link-btn strong', onclick: openBackup }, '保存する'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => { S.hideBackupBanner = true; rerender(); } }, 'あとで'))));
  }

  // 今日の夢
  const td = todayDream();
  if (td) root.append(todayCard(td));

  // 検索・並び替え・表示切り替え
  const q = h('input', { type: 'search', id: 'q', class: 'search-input', placeholder: '夢を検索', value: S.query, enterkeyhint: 'search', autocomplete: 'off', 'aria-label': '夢を検索' });
  q.addEventListener('input', () => { S.query = q.value; renderHomeList(); });
  root.append(h('div', { class: 'section-head' }, h('h2', { class: 'section-title', text: 'わたしの夢' })));
  root.append(h('div', { class: 'toolbar' },
    h('label', { class: 'search' }, icon('search'), q),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': '並び替え：' + SORTS.find(x => x.id === S.settings.sort).label, onclick: openSortSheet }, icon('sort')),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': S.settings.view === 'grid' ? 'リスト表示にする' : 'グリッド表示にする', onclick: () => { S.settings.view = S.settings.view === 'grid' ? 'list' : 'grid'; saveSettings(); rerender(); } }, icon(S.settings.view === 'grid' ? 'list' : 'grid'))));

  root.append(seg([
    { value: 'all', label: 'すべて' }, { value: 'want', label: '叶えたい' }, { value: 'doing', label: '進行中' }, { value: 'done', label: '達成済み' },
  ], S.filterStatus, v => { S.filterStatus = v; renderHomeList(); }, { small: true, label: 'ステータスで絞り込み', id: 'statusSeg' }));

  // カテゴリー
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'カテゴリーで絞り込み' });
  const mkChip = (id, label, color) => {
    const c = h('button', { type: 'button', class: 'chip' + (S.filterCat === id ? ' on' : ''), 'aria-pressed': String(S.filterCat === id), onclick: () => { S.filterCat = id; chips.querySelectorAll('.chip').forEach(x => { const on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); renderHomeList(); } },
      color ? h('span', { class: 'chip-dot' }) : null, label);
    if (color) c.style.setProperty('--c', color);
    return c;
  };
  chips.append(mkChip('all', 'すべて'));
  S.cats.forEach(c => chips.append(mkChip(c.id, c.name, c.color)));
  if (S.dreams.some(d => !catById(d.category))) chips.append(mkChip('none', '未分類', '#8A8D94'));
  root.append(h('div', { class: 'chips-scroll' }, chips));

  root.append(h('div', { id: 'homeList' }));
  queueMicrotask(() => {
    renderHomeList();
    const on = chips.querySelector('.chip.on');
    if (on && on.offsetLeft > chips.parentElement.clientWidth - 60) chips.parentElement.scrollLeft = on.offsetLeft - 16;
  });
  return root;
}
function filteredDreams() {
  const q = S.query.trim().toLowerCase();
  let list = S.dreams.filter(d => {
    if (S.filterStatus !== 'all' && d.status !== S.filterStatus) return false;
    if (S.filterCat === 'none') { if (catById(d.category)) return false; }
    else if (S.filterCat !== 'all' && d.category !== S.filterCat) return false;
    if (q) {
      const hay = [d.title, d.detail, d.why, d.firstStep, d.reflection, catName(d.category)].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const by = S.settings.sort;
  const stOrder = { doing: 0, want: 1, done: 2 };
  list.sort((a, b) => {
    switch (by) {
      case 'old': return a.createdAt - b.createdAt;
      case 'priority': return (b.priority || 2) - (a.priority || 2) || b.createdAt - a.createdAt;
      case 'when': return (a.when || '9999') < (b.when || '9999') ? -1 : (a.when || '9999') > (b.when || '9999') ? 1 : b.createdAt - a.createdAt;
      case 'status': return stOrder[a.status] - stOrder[b.status] || b.createdAt - a.createdAt;
      case 'title': return a.title.localeCompare(b.title, 'ja');
      default: return b.createdAt - a.createdAt;
    }
  });
  return list;
}
function renderHomeList() {
  const box = $('#homeList');
  if (!box) return;
  const list = filteredDreams();
  const grid = S.settings.view === 'grid';
  if (!list.length) {
    const q = S.query.trim();
    box.replaceChildren(h('div', { class: 'empty small' },
      h('p', { class: 'empty-title', text: q ? `「${q}」に合う夢は見つかりませんでした` : 'この条件の夢はまだありません' }),
      h('p', { class: 'empty-text', text: q ? 'ことばを変えて探してみましょう。' : '新しい夢を書き足してみませんか。' }),
      q ? null : btn('夢を追加する', () => openDreamForm({ presetCat: CAT_IDS.includes(S.filterCat) ? S.filterCat : null }), 'tinted', 'plus')));
    return;
  }
  const wrap = h('div', { class: grid ? 'dream-grid' : 'dream-list' });
  list.forEach((d, i) => {
    const card = grid ? gridCard(d) : listCard(d);
    if (!reduceMotion && i < 12) card.style.animationDelay = (i * 28) + 'ms';
    wrap.append(card);
  });
  box.replaceChildren(h('p', { class: 'count-note', text: `${list.length}件の夢` }), wrap);
}
function gridCard(d) {
  const media = d.photoId ? h('div', { class: 'card-media' }, imgEl(d.photoId, 'thumb', '')) : h('div', { class: 'card-media' }, placeholderArt(d.category));
  if (d.status === 'done') media.append(h('span', { class: 'done-badge', 'aria-label': '達成済み' }, icon('check')));
  return h('button', { type: 'button', class: 'dream-card' + (d.status === 'done' ? ' is-done' : ''), onclick: () => openDetail(d.id) },
    media,
    h('div', { class: 'card-body' },
      h('h3', { class: 'card-title', text: d.title }),
      h('div', { class: 'card-meta' }, catTag(d.category, { small: true }), d.status !== 'done' ? statusPill(d.status) : null)));
}
function listCard(d) {
  const thumb = d.photoId ? h('div', { class: 'row-thumb' }, imgEl(d.photoId, 'thumb', '')) : h('div', { class: 'row-thumb' }, placeholderArt(d.category, 'small'));
  return h('button', { type: 'button', class: 'dream-row' + (d.status === 'done' ? ' is-done' : ''), onclick: () => openDetail(d.id) },
    thumb,
    h('div', { class: 'row-body' },
      h('h3', { class: 'row-title', text: d.title }),
      h('div', { class: 'card-meta' }, catTag(d.category, { small: true }), statusPill(d.status))),
    icon('chevron', 'row-chev'));
}
function todayDream() {
  const pool = S.dreams.filter(d => d.status !== 'done');
  const list = (pool.length ? pool : S.dreams).slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  if (!list.length) return null;
  const n = list.length;
  return list[(hashStr(todayISO()) + S.shuffle) % n];
}
function todayCard(d) {
  const hasPhoto = !!d.photoId;
  const card = h('section', { class: 'today' + (hasPhoto ? ' has-photo' : ''), 'aria-label': '今日の夢' });
  card.style.setProperty('--c', catColor(d.category));
  if (hasPhoto) card.append(imgEl(d.photoId, 'full', '', 'today-img'), h('div', { class: 'today-scrim' }));
  else card.append(placeholderArt(d.category, 'today-ph'));
  card.append(h('div', { class: 'today-content' },
    h('div', { class: 'today-top' },
      h('span', { class: 'today-eyebrow', text: '今日の夢' }),
      S.dreams.length > 1 ? h('button', { type: 'button', class: 'today-shuffle', 'aria-label': 'ほかの夢を見る', onclick: e => { e.stopPropagation(); S.shuffle++; const n = todayCard(todayDream()); card.replaceWith(n); } }, icon('shuffle')) : null),
    h('button', { type: 'button', class: 'today-main', onclick: () => openDetail(d.id) },
      h('h2', { class: 'today-title', text: d.title }),
      d.firstStep ? h('p', { class: 'today-step' }, h('span', { text: '小さな第一歩' }), d.firstStep) :
        d.why ? h('p', { class: 'today-step' }, h('span', { text: 'なぜ叶えたい？' }), d.why) :
          h('p', { class: 'today-step muted', text: '今日、この夢のためにできることは何でしょう。' }))));
  return card;
}
function openSortSheet() {
  const list = h('div', { class: 'group' }, SORTS.map(o => h('button', {
    type: 'button', class: 'cell', role: 'menuitemradio', 'aria-checked': String(S.settings.sort === o.id),
    onclick: () => { S.settings.sort = o.id; saveSettings(); sheet.close(); rerender(); },
  }, h('span', { class: 'cell-label', text: o.label }), S.settings.sort === o.id ? icon('check', 'cell-check') : null)));
  const sheet = openSheet({ title: '並び替え', className: 'compact', right: { label: '閉じる', onClick: a => a.close() }, content: h('div', { class: 'sheet-pad' }, list) });
}

/* ---------- バランス ---------- */
function catStats() {
  return S.cats.map(c => {
    const ds = S.dreams.filter(d => d.category === c.id);
    const done = ds.filter(d => d.status === 'done').length;
    return { cat: c, count: ds.length, done, rate: ds.length ? done / ds.length : 0 };
  });
}
function wedgePath(cx, cy, r0, r1, a0, a1) {
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)].map(v => v.toFixed(2)).join(' ');
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}
function balanceWheel(stats) {
  const size = 340, cx = 170, cy = 170, r0 = 34, rMax = 132, rIcon = 154;
  const max = Math.max(1, ...stats.map(x => x.count));
  const svg = s('svg', { viewBox: `0 0 ${size} ${size}`, class: 'wheel', role: 'img', 'aria-label': 'カテゴリーごとの登録数と達成数' });
  const step = Math.PI * 2 / stats.length, gap = 0.035;
  stats.forEach((st, i) => {
    const a0 = -Math.PI / 2 + i * step + gap, a1 = a0 + step - gap * 2;
    const rReg = r0 + (rMax - r0) * Math.sqrt(st.count / max);
    const rDone = r0 + (rMax - r0) * Math.sqrt(st.done / max);
    const g = s('g', { class: 'wedge', tabindex: '0', role: 'button', 'aria-label': `${st.cat.name}：登録${st.count}件、達成${st.done}件` });
    g.style.setProperty('--c', st.cat.color);
    g.append(s('path', { d: wedgePath(cx, cy, r0, rMax, a0, a1), class: 'wedge-bg' }));
    if (st.count) g.append(s('path', { d: wedgePath(cx, cy, r0, rReg, a0, a1), class: 'wedge-reg' }));
    if (st.done) g.append(s('path', { d: wedgePath(cx, cy, r0, rDone, a0, a1), class: 'wedge-done' }));
    const am = (a0 + a1) / 2;
    const ix = cx + rIcon * Math.cos(am), iy = cy + rIcon * Math.sin(am);
    const ig = s('g', { transform: `translate(${(ix - 10).toFixed(1)} ${(iy - 10).toFixed(1)}) scale(0.8333)`, class: 'wedge-icon' });
    ig.innerHTML = ICONS[st.cat.id] || ICONS.none;
    g.append(ig);
    const goCat = () => { S.filterCat = st.cat.id; S.filterStatus = 'all'; S.query = ''; go('home', { top: true }); };
    g.addEventListener('click', goCat);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goCat(); } });
    svg.append(g);
  });
  const total = S.dreams.length;
  svg.append(s('text', { x: cx, y: cy - 2, class: 'wheel-num num', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, String(total)));
  svg.append(s('text', { x: cx, y: cy + 17, class: 'wheel-sub', 'text-anchor': 'middle' }, '夢'));
  return svg;
}
function renderBalance() {
  const stats = catStats();
  const root = h('div', { class: 'page balance' });
  root.append(pageHeader('バランス', 'バランスホイール'));
  root.append(h('p', { class: 'tagline', text: '8つの分野で、夢の広がりをながめてみましょう。' }));
  const card = h('section', { class: 'card wheel-card' }, balanceWheel(stats),
    h('div', { class: 'wheel-legend' },
      h('span', {}, h('i', { class: 'lg lg-reg' }), '登録した夢'),
      h('span', {}, h('i', { class: 'lg lg-done' }), '叶えた夢'),
      h('span', { class: 'muted', text: '分野をタップすると夢を表示します' })));
  root.append(card);

  const group = h('div', { class: 'group cat-rows' });
  stats.forEach(st => {
    const row = h('button', { type: 'button', class: 'cell cat-row', onclick: () => { S.filterCat = st.cat.id; S.filterStatus = 'all'; S.query = ''; go('home', { top: true }); } },
      h('span', { class: 'cat-ic' }, icon(st.cat.id)),
      h('span', { class: 'cell-main' },
        h('span', { class: 'cell-label', text: st.cat.name }),
        h('span', { class: 'cell-sub', text: st.count ? `登録 ${st.count}・達成 ${st.done}` : 'まだ夢がありません' })),
      h('span', { class: 'cat-rate' }, miniRing(st.rate, st.cat.color), h('span', { class: 'num rate-num', text: st.count ? Math.round(st.rate * 100) + '%' : '—' })),
      icon('chevron', 'row-chev'));
    row.style.setProperty('--c', st.cat.color);
    group.append(row);
  });
  root.append(h('div', { class: 'section-head' }, h('h2', { class: 'section-title', text: '分野ごとの達成率' }),
    h('button', { type: 'button', class: 'link-btn', onclick: openCategoryEditor }, '名前と色を変える')));
  root.append(group);

  const empties = stats.filter(x => !x.count);
  if (S.dreams.length && empties.length) {
    const c = empties[hashStr(todayISO()) % empties.length].cat;
    root.append(h('section', { class: 'card hint-card' },
      h('span', { class: 'hint-ic' }, icon('bulb')),
      h('div', { class: 'hint-text' },
        h('b', { text: `「${c.name}」の夢を考えてみませんか` }),
        h('span', { text: PROMPTS[c.id] ? PROMPTS[c.id][0] : '思いつくままに書いてみましょう。' })),
      h('button', { type: 'button', class: 'link-btn strong', onclick: () => openPrompts(c.id) }, '質問を見る')));
  }
  return root;
}

/* ---------- ビジョンボード ---------- */
function renderVision() {
  const root = h('div', { class: 'page vision' });
  root.append(pageHeader('ビジョンボード', '写真でながめる未来'));
  const withPhoto = S.dreams.filter(d => d.photoId || d.achievedPhotoId);
  root.append(seg([{ value: 'want', label: 'これから叶える夢' }, { value: 'all', label: 'すべての夢' }], S.visionMode,
    v => { S.visionMode = v; rerender(); }, { small: true, label: '表示する夢' }));
  const list = withPhoto.filter(d => S.visionMode === 'all' || d.status !== 'done')
    .sort((a, b) => (b.priority || 2) - (a.priority || 2) || b.createdAt - a.createdAt);
  if (!list.length) {
    root.append(emptyState({
      art: h('div', { class: 'empty-art board' }, h('span'), h('span'), h('span'), h('span')),
      title: withPhoto.length ? 'これから叶える夢の写真はまだありません' : '写真を添えると、ここに並びます',
      text: '行きたい場所、なりたい姿、手に入れたいもの。好きな写真を夢に添えて、毎日ながめるボードを作りましょう。',
      actions: [btn('写真つきで夢を追加', () => openDreamForm({}), 'primary', 'camera')],
    }));
    return root;
  }
  const board = h('div', { class: 'board' });
  list.forEach((d, i) => {
    const pid = d.status === 'done' && d.achievedPhotoId ? d.achievedPhotoId : (d.photoId || d.achievedPhotoId);
    const tile = h('button', { type: 'button', class: 'tile' + (d.status === 'done' ? ' is-done' : ''), onclick: () => openDetail(d.id), 'aria-label': d.title },
      imgEl(pid, 'thumb', ''),
      h('span', { class: 'tile-cap' }, d.status === 'done' ? icon('check', 'tile-check') : null, h('span', { text: d.title })));
    tile.style.setProperty('--c', catColor(d.category));
    if (!reduceMotion && i < 14) tile.style.animationDelay = (i * 35) + 'ms';
    board.append(tile);
  });
  root.append(board);
  return root;
}

/* ---------- 達成記録 ---------- */
function achievedOrder() {
  return doneDreams().slice().sort((a, b) => (a.achievedAt || '') < (b.achievedAt || '') ? -1 : (a.achievedAt || '') > (b.achievedAt || '') ? 1 : (a.achievedTs || a.updatedAt) - (b.achievedTs || b.updatedAt));
}
function renderRecords() {
  const root = h('div', { class: 'page records' });
  root.append(pageHeader('達成記録', '叶えた夢のタイムライン'));
  const ordered = achievedOrder();
  if (!ordered.length) {
    root.append(emptyState({
      art: h('div', { class: 'empty-art' }, icon('records')),
      title: '最初の「叶った」を待っています',
      text: '夢を叶えたら、夢の画面で「叶えた！」を押してください。日付・写真・感想が、ここに時系列で残ります。',
      actions: S.dreams.length ? [btn('夢の一覧を見る', () => go('home', { top: true }), 'tinted')] : [btn('夢を追加する', () => openDreamForm({}), 'primary', 'plus')],
    }));
    return root;
  }
  const year = String(new Date().getFullYear());
  const thisYear = ordered.filter(d => (d.achievedAt || '').startsWith(year)).length;
  root.append(h('section', { class: 'card rec-summary' },
    h('div', { class: 'stat' }, h('span', { class: 'stat-label', text: '叶えた夢' }), h('span', { class: 'stat-val' }, h('b', { class: 'num', text: String(ordered.length) }), h('small', { text: ' 個' }))),
    h('div', { class: 'stat' }, h('span', { class: 'stat-label', text: year + '年' }), h('span', { class: 'stat-val' }, h('b', { class: 'num', text: String(thisYear) }), h('small', { text: ' 個' }))),
    h('div', { class: 'stat' }, h('span', { class: 'stat-label', text: '次の節目' }), h('span', { class: 'stat-val' }, (() => { const n = MILESTONES.find(m => m > ordered.length); return n ? [h('b', { class: 'num', text: String(n - ordered.length) }), h('small', { text: ' 個先' })] : [h('b', { text: '100+' })]; })()))));

  const tl = h('ol', { class: 'timeline' });
  let lastMonth = '';
  ordered.map((d, i) => ({ d, n: i + 1 })).reverse().forEach(({ d, n }) => {
    const ym = (d.achievedAt || '').slice(0, 7);
    if (ym !== lastMonth) { tl.append(h('li', { class: 'tl-month', text: ym ? fmtMonth(ym) : '日付なし' })); lastMonth = ym; }
    const pid = d.achievedPhotoId || d.photoId;
    const isMs = MILESTONES.includes(n);
    const item = h('li', { class: 'tl-item' + (isMs ? ' milestone' : '') },
      h('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
      h('button', { type: 'button', class: 'tl-card', onclick: () => openDetail(d.id) },
        h('div', { class: 'tl-top' },
          h('span', { class: 'tl-date', text: d.achievedAt ? fmtDate(d.achievedAt) : '日付なし' }),
          h('span', { class: 'tl-n' + (isMs ? ' ms' : '') }, isMs ? icon('sparkle') : null, `${n}個目`)),
        h('h3', { class: 'tl-title', text: d.title }),
        catTag(d.category, { small: true }),
        pid ? h('div', { class: 'tl-photo' }, imgEl(pid, 'thumb', '')) : null,
        d.reflection ? h('blockquote', { class: 'tl-quote', text: d.reflection }) : null));
    item.style.setProperty('--c', catColor(d.category));
    tl.append(item);
  });
  root.append(tl);
  return root;
}

/* ---------- 写真の入力欄 ---------- */
let fieldSeq = 0;
function photoField(currentId, { emptyLabel = '写真を追加', hint = '写真は自動で軽くして保存します' } = {}) {
  const st = { mode: 'keep', id: currentId, proc: null, url: null };
  const inputId = 'photo-' + (++fieldSeq);
  const input = h('input', { type: 'file', accept: 'image/*', class: 'visually-hidden', id: inputId, tabindex: '-1', 'aria-hidden': 'true' });
  const box = h('div', { class: 'photo-field' });
  const pick = () => input.click();
  function draw() {
    box.replaceChildren();
    const show = st.mode === 'new' || (st.mode === 'keep' && st.id);
    if (show) {
      let img;
      if (st.mode === 'new') { img = h('img', { alt: '選んだ写真', src: st.url }); img.style.setProperty('--ar', `${st.proc.full.w} / ${st.proc.full.h}`); }
      else img = imgEl(st.id, 'full', '登録済みの写真');
      box.append(h('div', { class: 'photo-preview' }, img,
        h('div', { class: 'photo-actions' },
          h('button', { type: 'button', class: 'pill-btn', onclick: pick }, icon('camera'), '変更'),
          h('button', { type: 'button', class: 'pill-btn', onclick: () => { st.mode = 'remove'; draw(); } }, icon('trash'), '削除'))));
    } else {
      box.append(h('button', { type: 'button', class: 'photo-empty', onclick: pick },
        icon('camera'), h('span', { class: 'photo-empty-label', text: emptyLabel }), h('span', { class: 'photo-empty-hint', text: hint })));
    }
  }
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0];
    input.value = '';
    if (!f) return;
    box.classList.add('busy');
    box.setAttribute('aria-busy', 'true');
    try {
      const proc = await processImage(f);
      if (st.url) URL.revokeObjectURL(st.url);
      st.proc = proc; st.url = URL.createObjectURL(proc.full.blob); st.mode = 'new';
      draw();
      toast(`写真を${fmtBytes(proc.full.blob.size)}に軽くしました`);
    } catch (e) {
      console.error(e);
      toast(e.userMsg || '写真を読み込めませんでした。別の写真でお試しください。', { kind: 'error', duration: 5000 });
    } finally { box.classList.remove('busy'); box.removeAttribute('aria-busy'); }
  });
  draw();
  return {
    el: h('div', {}, box, input),
    get dirty() { return st.mode !== 'keep'; },
    /** 保存用：新しい id・入れる記録・消す id を返す */
    async commit() {
      const out = { id: st.id || null, puts: [], dels: [] };
      if (st.mode === 'new') {
        const nid = uid();
        out.puts = await imageRecords(nid, st.proc);
        if (st.id) out.dels.push(st.id);
        out.id = nid;
      } else if (st.mode === 'remove') {
        if (st.id) out.dels.push(st.id);
        out.id = null;
      }
      return out;
    },
    cleanup() { if (st.url) URL.revokeObjectURL(st.url); },
  };
}

/* ---------- 夢の登録・編集 ---------- */
function openDreamForm({ dream = null, presetCat = null, hint = null }) {
  const isEdit = !!dream;
  const d0 = dream ? { ...dream } : { title: '', category: presetCat || '', detail: '', why: '', when: '', priority: 2, status: 'want', firstStep: '', achievedAt: '', reflection: '' };
  const draft = { ...d0 };

  const titleIn = h('input', { type: 'text', id: 'f-title', class: 'input input-title', maxlength: '80', placeholder: '例：オーロラを見に行く', value: draft.title, autocomplete: 'off', enterkeyhint: 'done', 'aria-required': 'true' });
  const titleErr = h('p', { class: 'field-error', id: 'f-title-err', role: 'alert', hidden: true }, 'タイトルを入れてください。ひとことで大丈夫です。');
  titleIn.setAttribute('aria-describedby', 'f-title-err');
  titleIn.addEventListener('input', () => { draft.title = titleIn.value; if (titleIn.value.trim()) { titleErr.hidden = true; titleIn.classList.remove('invalid'); } });
  titleIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); titleIn.blur(); } });

  const photo = photoField(draft.photoId || null);

  // カテゴリー
  const catBox = h('div', { class: 'cat-pick', role: 'radiogroup', 'aria-label': 'カテゴリー' });
  const drawCats = () => {
    catBox.replaceChildren(...S.cats.map(c => {
      const on = draft.category === c.id;
      const b = h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), role: 'radio', 'aria-checked': String(on), onclick: () => { draft.category = on ? '' : c.id; drawCats(); } },
        h('span', { class: 'chip-dot' }), c.name);
      b.style.setProperty('--c', c.color);
      return b;
    }));
  };
  drawCats();

  const statusSeg = seg([{ value: 'want', label: '叶えたい' }, { value: 'doing', label: '進行中' }, { value: 'done', label: '達成済み' }],
    draft.status, v => { draft.status = v; achBox.hidden = v !== 'done'; }, { label: 'ステータス' });
  const prioSeg = seg([{ value: 1, label: '低' }, { value: 2, label: '中' }, { value: 3, label: '高' }], draft.priority || 2, v => { draft.priority = v; }, { label: '優先度' });
  const whenIn = h('input', { type: 'month', id: 'f-when', class: 'input', value: draft.when || '' });
  whenIn.addEventListener('input', () => { draft.when = whenIn.value; });
  const whenClear = h('button', { type: 'button', class: 'link-btn', onclick: () => { whenIn.value = ''; draft.when = ''; } }, '「いつか」にする');
  const ta = (id, key, ph, rows = 3) => {
    const t = h('textarea', { id, class: 'input textarea', rows: String(rows), placeholder: ph, maxlength: '2000' });
    t.value = draft[key] || '';
    t.addEventListener('input', () => { draft[key] = t.value; });
    return t;
  };
  const stepIn = h('input', { type: 'text', id: 'f-step', class: 'input', placeholder: '例：旅行の貯金口座をつくる', value: draft.firstStep || '', maxlength: '200' });
  stepIn.addEventListener('input', () => { draft.firstStep = stepIn.value; });

  // 達成の記録（ステータスが達成済みのとき）
  const achDate = h('input', { type: 'date', id: 'f-ach-date', class: 'input', value: draft.achievedAt || todayISO(), max: todayISO() });
  achDate.addEventListener('input', () => { draft.achievedAt = achDate.value; });
  const achPhoto = photoField(draft.achievedPhotoId || null, { emptyLabel: '達成の写真を追加', hint: 'その日の一枚を残しましょう' });
  const achBox = h('div', { class: 'form-group', hidden: draft.status !== 'done' },
    h('p', { class: 'group-title', text: '達成の記録' }),
    field('達成した日', achDate, { id: 'f-ach-date' }),
    field('達成の写真', achPhoto.el),
    field('感想', ta('f-reflect', 'reflection', 'どんな気持ちでしたか？', 3), { id: 'f-reflect' }));

  const more = h('div', { class: 'more', hidden: !isEdit });
  more.append(
    h('div', { class: 'form-group' },
      field('ステータス', statusSeg),
      field('優先度', prioSeg),
      field('叶えたい時期', h('div', { class: 'inline' }, whenIn, whenClear), { id: 'f-when', hint: '空のままなら「いつか」です' })),
    h('div', { class: 'form-group' },
      field('夢の詳細', ta('f-detail', 'detail', 'どんな場面を思い描いていますか？'), { id: 'f-detail' }),
      field('なぜ叶えたいのか', ta('f-why', 'why', '叶えたら、どんな気持ちになりそうですか？'), { id: 'f-why' }),
      field('夢を叶えるための小さな第一歩', stepIn, { id: 'f-step', hint: '今日か明日にできるくらいの、小さなことがおすすめです' })),
    achBox);
  const moreBtn = h('button', { type: 'button', class: 'more-btn', hidden: isEdit, 'aria-expanded': 'false', onclick: () => { more.hidden = false; moreBtn.hidden = true; } },
    h('span', { text: 'くわしく書く' }), h('span', { class: 'more-sub', text: '理由・時期・第一歩など（あとからでも大丈夫です）' }));

  const content = h('div', { class: 'sheet-pad form' },
    hint ? h('div', { class: 'hint-banner' }, icon('bulb'), h('span', { text: hint })) : null,
    h('div', { class: 'form-group' }, field('夢のタイトル', h('div', {}, titleIn, titleErr), { id: 'f-title' })),
    h('div', { class: 'form-group' }, field('写真', photo.el)),
    h('div', { class: 'form-group' }, field('カテゴリー', catBox)),
    moreBtn, more,
    h('button', { type: 'button', class: 'btn primary big wide', onclick: () => sheet.rightBtn.click() }, h('span', { text: isEdit ? '保存する' : 'この夢を追加する' })),
    isEdit ? h('div', { class: 'form-danger' }, btn('この夢を削除', () => deleteDream(dream.id, sheet), 'danger-plain', 'trash')) : null,
    !isEdit ? h('button', { type: 'button', class: 'link-btn center', onclick: () => { sheet.close(); openPrompts(draft.category || null); } }, icon('bulb'), '夢が思いつかないときは') : null);

  const isDirty = () => photo.dirty || achPhoto.dirty || ['title', 'category', 'detail', 'why', 'when', 'priority', 'status', 'firstStep', 'achievedAt', 'reflection']
    .some(k => String(draft[k] ?? '') !== String(d0[k] ?? ''));

  let saving = false;
  const sheet = openSheet({
    title: isEdit ? '夢を編集' : '新しい夢',
    left: { label: 'キャンセル', onClick: a => a.tryClose() },
    right: {
      label: isEdit ? '保存' : '追加', primary: true, onClick: async a => {
        if (saving) return;
        const title = titleIn.value.trim();
        if (!title) { titleErr.hidden = false; titleIn.classList.add('invalid'); titleIn.focus(); return; }
        saving = true; a.rightBtn.disabled = true;
        try {
          const now = Date.now();
          const p = await photo.commit();
          const ap = await achPhoto.commit();
          const d = {
            ...(dream || {}),
            id: dream ? dream.id : uid(),
            createdAt: dream ? dream.createdAt : now,
            updatedAt: now,
            title,
            category: draft.category || '',
            detail: (draft.detail || '').trim(),
            why: (draft.why || '').trim(),
            when: draft.when || '',
            priority: Number(draft.priority) || 2,
            status: draft.status,
            firstStep: (draft.firstStep || '').trim(),
            photoId: p.id,
            achievedPhotoId: ap.id,
            achievedAt: draft.status === 'done' ? (draft.achievedAt || todayISO()) : (draft.achievedAt || ''),
            reflection: (draft.reflection || '').trim(),
          };
          const becameDone = d.status === 'done' && (!dream || dream.status !== 'done');
          if (becameDone) { d.achievedTs = now; d.achievedAt = d.achievedAt || todayISO(); }
          if (d.status !== 'done') d.achievedAt = '';
          const ops = [{ s: 'dreams', op: 'put', v: d },
            ...[...p.puts, ...ap.puts].map(v => ({ s: 'images', op: 'put', v })),
            ...[...p.dels, ...ap.dels].flatMap(imgDeleteOps)];
          await store.write(ops);
          [...p.dels, ...ap.dels].forEach(dropUrl);
          upsertLocal(d);
          requestPersist();
          photo.cleanup(); achPhoto.cleanup();
          a.close();
          if (becameDone) celebrate(d);
          else toast(isEdit ? '保存しました' : (S.dreams.length === 1 ? '最初の夢が加わりました。ここから始まります。' : '夢が加わりました'));
          refreshOpenDetail(d.id);
          rerender();
        } catch (e) {
          showSaveError(e);
        } finally { saving = false; a.rightBtn.disabled = false; }
      },
    },
    content,
    className: 'form-sheet',
    onClose: () => { photo.cleanup(); achPhoto.cleanup(); },
  });
  sheet.beforeClose = async () => {
    if (saving) return false;
    if (!isDirty()) return true;
    const k = await confirmDialog({ title: isEdit ? '変更を破棄しますか？' : '入力した内容を破棄しますか？', message: '保存していない内容は消えます。', buttons: [{ key: 'keep', label: '編集を続ける', style: 'cancel' }, { key: 'discard', label: '破棄する', style: 'danger' }] });
    return k === 'discard';
  };
  if (!isEdit) setTimeout(() => titleIn.focus({ preventScroll: true }), reduceMotion ? 50 : 360);
}
function upsertLocal(d) {
  const i = S.dreams.findIndex(x => x.id === d.id);
  if (i >= 0) S.dreams[i] = d; else S.dreams.push(d);
}
let persistAsked = false;
function requestPersist() {
  if (persistAsked) return; persistAsked = true;
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (_) {}
}

/* ---------- 夢の詳細 ---------- */
let detailSheet = null;
function refreshOpenDetail(id) {
  if (detailSheet && !detailSheet.closed && detailSheet.dreamId === id) {
    const d = S.dreams.find(x => x.id === id);
    if (d) detailSheet.setContent(detailContent(d)); else detailSheet.close();
  }
}
function openDetail(id) {
  const d = S.dreams.find(x => x.id === id);
  if (!d) return;
  detailSheet = openSheet({
    title: '', label: d.title,
    left: { label: '閉じる', onClick: a => a.close() },
    right: { label: '編集', onClick: () => { const cur = S.dreams.find(x => x.id === id); if (cur) openDreamForm({ dream: cur }); } },
    content: detailContent(d), className: 'detail-sheet',
  });
  detailSheet.dreamId = id;
}
function detailContent(d) {
  const c = catById(d.category);
  const root = h('div', { class: 'detail' });
  root.style.setProperty('--c', catColor(d.category));
  root.append(d.photoId ? h('div', { class: 'detail-hero' }, imgEl(d.photoId, 'full', d.title)) : h('div', { class: 'detail-hero' }, placeholderArt(d.category, 'large')));
  const metaBits = [catTag(d.category), statusPill(d.status)];
  root.append(h('div', { class: 'detail-head' },
    h('h2', { class: 'detail-title', text: d.title }),
    h('div', { class: 'card-meta' }, metaBits),
    h('dl', { class: 'facts' },
      h('div', {}, h('dt', { text: '叶えたい時期' }), h('dd', { text: d.when ? fmtMonth(d.when) : 'いつか' })),
      h('div', {}, h('dt', { text: '優先度' }), h('dd', { text: PRIORITY[d.priority || 2] })),
      h('div', {}, h('dt', { text: '書いた日' }), h('dd', { class: 'num', text: (() => { const t = new Date(d.createdAt); return `${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()}`; })() })))));

  if (d.status !== 'done') {
    root.append(h('div', { class: 'detail-actions' },
      seg([{ value: 'want', label: '叶えたい' }, { value: 'doing', label: '進行中' }], d.status, async v => {
        const upd = { ...d, status: v, updatedAt: Date.now() };
        try { await store.write([{ s: 'dreams', op: 'put', v: upd }]); upsertLocal(upd); toast(v === 'doing' ? '進行中にしました。一歩ずつ進みましょう。' : '叶えたい夢に戻しました'); refreshOpenDetail(d.id); rerender(); }
        catch (e) { showSaveError(e); refreshOpenDetail(d.id); }
      }, { label: 'ステータス' }),
      h('button', { type: 'button', class: 'btn primary big achieve-btn', onclick: () => openAchieve(d.id) }, icon('sparkle'), h('span', { text: '叶えた！' }))));
  }

  if (d.firstStep && d.status !== 'done') {
    root.append(h('section', { class: 'step-card' }, h('p', { class: 'step-label' }, icon('flag'), '小さな第一歩'), h('p', { class: 'step-text', text: d.firstStep })));
  }
  if (d.status === 'done') {
    const ach = h('section', { class: 'ach-card' },
      h('p', { class: 'ach-label' }, icon('records'), d.achievedAt ? `${fmtDate(d.achievedAt)}に叶えました` : '叶えました'),
      d.achievedPhotoId ? h('div', { class: 'ach-photo' }, imgEl(d.achievedPhotoId, 'full', '達成の写真')) : null,
      d.reflection ? h('blockquote', { class: 'ach-quote', text: d.reflection }) : h('p', { class: 'muted small-text', text: '感想は「編集」から書き足せます。' }));
    root.append(ach);
  }
  const sec = (label, text) => text ? h('section', { class: 'detail-sec' }, h('h3', { class: 'detail-sec-title', text: label }), h('p', { class: 'detail-sec-text', text })) : null;
  [sec('夢の詳細', d.detail), sec('なぜ叶えたいのか', d.why), d.status === 'done' ? sec('小さな第一歩', d.firstStep) : null].forEach(x => { if (x) root.append(x); });
  if (!d.detail && !d.why && !d.firstStep) {
    root.append(h('button', { type: 'button', class: 'soft-card', onclick: () => openDreamForm({ dream: d }) },
      h('b', { text: 'この夢をもう少しふくらませませんか' }),
      h('span', { text: 'なぜ叶えたいのか、小さな第一歩を書くと、夢がぐっと近づきます。' })));
  }
  root.append(h('div', { class: 'detail-foot' },
    d.status === 'done' ? h('button', { type: 'button', class: 'link-btn', onclick: () => undoAchieve(d.id) }, '達成済みを取り消す') : null,
    h('button', { type: 'button', class: 'link-btn danger', onclick: () => deleteDream(d.id, detailSheet) }, icon('trash'), 'この夢を削除')));
  void c;
  return root;
}

/* ---------- 達成 ---------- */
function openAchieve(id) {
  const d = S.dreams.find(x => x.id === id);
  if (!d) return;
  const dateIn = h('input', { type: 'date', id: 'a-date', class: 'input', value: todayISO(), max: todayISO() });
  const ph = photoField(d.achievedPhotoId || null, { emptyLabel: '達成の写真を追加', hint: 'その日の一枚を残しましょう（なくても大丈夫です）' });
  const refl = h('textarea', { id: 'a-reflect', class: 'input textarea', rows: '4', placeholder: 'どんな気持ちでしたか？ 未来の自分へのメッセージにもなります。', maxlength: '2000' });
  let saving = false;
  const content = h('div', { class: 'sheet-pad form' },
    h('div', { class: 'achieve-hero' }, h('span', { class: 'achieve-ic' }, icon('sparkle')), h('p', { class: 'achieve-for', text: d.title }), h('p', { class: 'muted', text: '叶った瞬間を、記録に残しましょう。' })),
    h('div', { class: 'form-group' },
      field('達成した日', dateIn, { id: 'a-date' }),
      field('達成の写真', ph.el),
      field('感想', refl, { id: 'a-reflect' })),
    h('button', { type: 'button', class: 'btn primary big wide', id: 'a-save', onclick: () => save() }, h('span', { text: '達成を記録する' })));
  const sheet = openSheet({ title: '達成を記録', left: { label: 'キャンセル', onClick: a => a.tryClose() }, content, onClose: () => ph.cleanup() });
  sheet.beforeClose = async () => {
    if (saving) return false;
    if (!ph.dirty && !refl.value.trim()) return true;
    return (await confirmDialog({ title: '記録をやめますか？', message: '入力した内容は消えます。', buttons: [{ key: 'keep', label: '続ける', style: 'cancel' }, { key: 'discard', label: 'やめる', style: 'danger' }] })) === 'discard';
  };
  async function save() {
    if (saving) return; saving = true;
    const b = $('#a-save', content); b.disabled = true;
    try {
      const p = await ph.commit();
      const upd = { ...d, prevStatus: d.status, status: 'done', achievedAt: dateIn.value || todayISO(), achievedTs: Date.now(), achievedPhotoId: p.id, reflection: refl.value.trim() || d.reflection || '', updatedAt: Date.now() };
      await store.write([{ s: 'dreams', op: 'put', v: upd }, ...p.puts.map(v => ({ s: 'images', op: 'put', v })), ...p.dels.flatMap(imgDeleteOps)]);
      p.dels.forEach(dropUrl);
      upsertLocal(upd);
      ph.cleanup();
      sheet.close();
      refreshOpenDetail(d.id);
      rerender();
      celebrate(upd);
    } catch (e) { showSaveError(e); } finally { saving = false; b.disabled = false; }
  }
}
async function undoAchieve(id) {
  const d = S.dreams.find(x => x.id === id);
  if (!d) return;
  const k = await confirmDialog({ title: '達成済みを取り消しますか？', message: '感想と写真は残ります。もう一度「叶えた！」を押すと記録できます。', buttons: [{ key: 'no', label: 'やめる', style: 'cancel' }, { key: 'yes', label: '取り消す', style: 'primary' }] });
  if (k !== 'yes') return;
  const upd = { ...d, status: d.prevStatus && d.prevStatus !== 'done' ? d.prevStatus : 'doing', achievedAt: '', updatedAt: Date.now() };
  try { await store.write([{ s: 'dreams', op: 'put', v: upd }]); upsertLocal(upd); refreshOpenDetail(id); rerender(); toast('達成済みを取り消しました'); }
  catch (e) { showSaveError(e); }
}
function celebrate(d) {
  const count = doneDreams().length;
  let ms = null;
  if (MILESTONES.includes(count) && !S.settings.milestones.includes(count)) {
    ms = count; S.settings.milestones.push(count); saveSettings();
  }
  if (!reduceMotion) confetti(ms ? 2 : 1, d);
  showCelebration(d, count, ms);
}
function showCelebration(d, count, ms) {
  const layer = h('div', { class: 'celebrate-layer' + (ms ? ' is-ms' : '') });
  const close = () => { layer.classList.remove('open'); setTimeout(() => { layer.remove(); if (!sheetStack.length) lockScroll(false); }, reduceMotion ? 0 : 260); };
  const card = h('div', { class: 'celebrate', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'おめでとうございます' },
    ms ? h('div', { class: 'ms-badge' }, h('span', { class: 'ms-num num', text: String(ms) }), h('span', { class: 'ms-sub', text: '個達成' })) :
      h('div', { class: 'cel-ic' }, icon('sparkle')),
    h('p', { class: 'cel-eyebrow', text: ms ? '特別な節目' : `${count}個目の夢が叶いました` }),
    h('h2', { class: 'cel-title', text: 'おめでとうございます！' }),
    h('p', { class: 'cel-dream', text: d.title }),
    h('p', { class: 'cel-msg', text: ms ? MILESTONE_MSG[ms] : CHEERS[Math.floor(Math.random() * CHEERS.length)] }),
    h('div', { class: 'cel-actions' },
      h('button', { type: 'button', class: 'btn primary wide', onclick: close }, h('span', { text: 'ありがとう' })),
      h('button', { type: 'button', class: 'btn plain wide', onclick: () => { close(); sheetStack.slice().forEach(sh => sh.close()); go('records', { top: true }); } }, h('span', { text: '達成記録を見る' }))));
  layer.append(card);
  layer.addEventListener('click', e => { if (e.target === layer) close(); });
  document.body.append(layer);
  lockScroll(true);
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
  setTimeout(() => card.focus({ preventScroll: true }), 80);
}
function confetti(power, d) {
  const cv = $('#confetti');
  const ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cv.classList.add('on');
  const colors = [catColor(d.category), ...S.cats.map(c => c.color), '#F4C542', '#FFFFFF'];
  const N = power === 2 ? 260 : 150;
  const parts = Array.from({ length: N }, (_, i) => {
    const fromLeft = i % 2 === 0;
    const ang = (fromLeft ? -60 : -120) * Math.PI / 180 + (Math.random() - 0.5) * 0.9;
    const sp = (power === 2 ? 13 : 11) + Math.random() * 7;
    return {
      x: fromLeft ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.2),
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
      r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      c: colors[Math.floor(Math.random() * colors.length)], shape: Math.random() < 0.3 ? 'c' : 'r',
      tilt: Math.random() * Math.PI,
    };
  });
  const t0 = performance.now();
  const dur = power === 2 ? 4200 : 3200;
  function frame(t) {
    const el = t - t0;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.32;
      p.x += p.vx; p.y += p.vy; p.r += p.vr; p.tilt += 0.12;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (dur - el) / 600));
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.shape === 'c') { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.4, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.tilt)), p.w, p.h * Math.abs(Math.cos(p.tilt)) + 1);
      ctx.restore();
    }
    if (el < dur) requestAnimationFrame(frame);
    else { ctx.clearRect(0, 0, W, H); cv.classList.remove('on'); }
  }
  requestAnimationFrame(frame);
}

/* ---------- 削除と取り消し ---------- */
async function deleteDream(id, fromSheet) {
  const d = S.dreams.find(x => x.id === id);
  if (!d) return;
  const k = await confirmDialog({ title: 'この夢を削除しますか？', message: `「${d.title}」と、その写真を削除します。直後なら元に戻せます。`, buttons: [{ key: 'no', label: 'キャンセル', style: 'cancel' }, { key: 'yes', label: '削除', style: 'danger' }] });
  if (k !== 'yes') return;
  const imgIds = [d.photoId, d.achievedPhotoId].filter(Boolean);
  let saved = [];
  try {
    for (const iid of imgIds) for (const key of [iid, iid + ':t']) { const r = await store.get('images', key); if (r) saved.push(r); }
    await store.write([{ s: 'dreams', op: 'delete', k: id }, ...imgIds.flatMap(imgDeleteOps)]);
  } catch (e) { showSaveError(e); return; }
  S.dreams = S.dreams.filter(x => x.id !== id);
  imgIds.forEach(dropUrl);
  sheetStack.slice().forEach(sh => sh.close());
  void fromSheet;
  rerender();
  toast(`「${d.title.length > 14 ? d.title.slice(0, 14) + '…' : d.title}」を削除しました`, {
    action: '元に戻す', duration: 7000,
    onAction: async () => {
      try {
        await store.write([{ s: 'dreams', op: 'put', v: d }, ...saved.map(v => ({ s: 'images', op: 'put', v }))]);
        upsertLocal(d); rerender(); toast('元に戻しました');
      } catch (e) { showSaveError(e); }
    },
  });
}

/* ---------- 質問（夢が思いつかないとき） ---------- */
function openPrompts(catId = null) {
  let cur = catId && PROMPTS[catId] ? catId : S.cats[0].id;
  const list = h('div', { class: 'prompt-list' });
  const chips = h('div', { class: 'chips wrap' });
  const draw = () => {
    chips.replaceChildren(...S.cats.map(c => {
      const b = h('button', { type: 'button', class: 'chip' + (cur === c.id ? ' on' : ''), 'aria-pressed': String(cur === c.id), onclick: () => { cur = c.id; draw(); } }, h('span', { class: 'chip-dot' }), c.name);
      b.style.setProperty('--c', c.color);
      return b;
    }));
    list.replaceChildren(...(PROMPTS[cur] || []).map(q => {
      const b = h('button', { type: 'button', class: 'prompt', onclick: () => { sheet.close(); openDreamForm({ presetCat: cur, hint: q }); } },
        h('span', { class: 'prompt-q', text: q }), h('span', { class: 'prompt-go', text: '書いてみる' }));
      b.style.setProperty('--c', catColor(cur));
      return b;
    }));
  };
  draw();
  const sheet = openSheet({
    title: '夢のヒント', right: { label: '閉じる', onClick: a => a.close() },
    content: h('div', { class: 'sheet-pad' },
      h('p', { class: 'lead', text: '答えを考えるうちに、夢が見つかるかもしれません。気になった質問をタップしてみてください。' }),
      chips, list),
  });
}

/* ---------- カテゴリーの編集 ---------- */
function openCategoryEditor() {
  const draft = S.cats.map(c => ({ ...c }));
  const listBox = h('div', { class: 'group cat-edit' });
  let openId = null;
  const draw = () => {
    listBox.replaceChildren(...draft.map(c => {
      const sw = h('button', { type: 'button', class: 'swatch', 'aria-label': `${c.name}の色を変える`, 'aria-expanded': String(openId === c.id), onclick: () => { openId = openId === c.id ? null : c.id; draw(); } });
      sw.style.setProperty('--c', c.color);
      const name = h('input', { type: 'text', class: 'input bare', id: 'cat-' + c.id, value: c.name, maxlength: '16', 'aria-label': 'カテゴリー名' });
      name.addEventListener('input', () => { c.name = name.value; });
      const row = h('div', { class: 'cat-edit-row' }, h('div', { class: 'cat-edit-main' }, sw, name));
      if (openId === c.id) {
        const custom = h('input', { type: 'color', class: 'color-input', value: c.color, 'aria-label': '好きな色を選ぶ' });
        custom.addEventListener('input', () => { c.color = custom.value; sw.style.setProperty('--c', c.color); });
        row.append(h('div', { class: 'palette' },
          PALETTE.map(col => { const b = h('button', { type: 'button', class: 'pal' + (col.toLowerCase() === c.color.toLowerCase() ? ' on' : ''), 'aria-label': '色 ' + col, onclick: () => { c.color = col; draw(); } }); b.style.setProperty('--c', col); return b; }),
          h('label', { class: 'pal custom', title: 'ほかの色' }, custom)));
      }
      return row;
    }));
  };
  draw();
  openSheet({
    title: 'カテゴリー',
    left: { label: 'キャンセル', onClick: a => a.close() },
    right: {
      label: '保存', primary: true, onClick: async a => {
        const cleaned = draft.map((c, i) => ({ id: c.id, name: c.name.trim() || CATS_DEFAULT[i].name, color: isHex(c.color) ? c.color : CATS_DEFAULT[i].color }));
        try {
          await store.write([{ s: 'meta', op: 'put', v: { key: 'categories', value: cleaned } }]);
          S.cats = cleaned; a.close(); rerender(); toast('カテゴリーを保存しました');
        } catch (e) { showSaveError(e); }
      },
    },
    content: h('div', { class: 'sheet-pad' },
      h('p', { class: 'lead', text: '名前と色は、自分の言葉に変えられます。色の丸をタップすると選べます。' }),
      listBox,
      h('button', { type: 'button', class: 'link-btn center', onclick: () => { draft.forEach((c, i) => { c.name = CATS_DEFAULT[i].name; c.color = CATS_DEFAULT[i].color; }); openId = null; draw(); } }, '最初の名前と色に戻す')),
  });
}

/* ---------- 設定 ---------- */
function openSettings() {
  const lb = S.settings.lastBackupAt;
  const usage = h('span', { class: 'cell-sub', text: '計算中…' });
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { usage.textContent = `使っている容量：約${fmtBytes(e.usage || 0)}`; }).catch(() => { usage.textContent = ''; });
  else usage.textContent = '';
  const restoreIn = h('input', { type: 'file', accept: '.json,application/json,text/plain', class: 'visually-hidden', id: 'restore-file', tabindex: '-1', 'aria-hidden': 'true' });
  restoreIn.addEventListener('change', () => { const f = restoreIn.files && restoreIn.files[0]; restoreIn.value = ''; if (f) restoreFromFile(f); });
  const cell = (ic, label, sub, onClick, cls = '') => h('button', { type: 'button', class: 'cell ' + cls, onclick: onClick },
    h('span', { class: 'cell-ic ' + cls }, icon(ic)),
    h('span', { class: 'cell-main' }, h('span', { class: 'cell-label', text: label }), sub ? (sub instanceof Node ? sub : h('span', { class: 'cell-sub', text: sub })) : null),
    icon('chevron', 'row-chev'));
  const content = h('div', { class: 'sheet-pad settings' },
    h('p', { class: 'group-title', text: 'データ' }),
    h('div', { class: 'group' },
      cell('backup', 'バックアップを保存', lb ? `前回：${fmtDate(new Date(lb).toISOString().slice(0, 10))}` : 'まだ保存していません', () => openBackup()),
      cell('restore', 'バックアップから復元', '保存したファイルを読み込みます', () => restoreIn.click())),
    restoreIn,
    h('p', { class: 'group-foot' }, store.persistent
      ? 'データと写真は、この端末のブラウザの中にだけ保存されます。どこにも送られません。そのぶん、機種変更やブラウザのデータ消去で消えてしまうので、ときどきバックアップを保存してください。'
      : 'いまはこの端末に保存できない状態です（プライベートブラウズなど）。画面を閉じると消えるので、バックアップを保存してください。', h('br'), usage),
    h('p', { class: 'group-title', text: '表示' }),
    h('div', { class: 'group pad' },
      field('テーマ', seg([{ value: 'system', label: '自動' }, { value: 'light', label: 'ライト' }, { value: 'dark', label: 'ダーク' }], S.settings.theme, v => { S.settings.theme = v; applyTheme(); saveSettings(); }, { label: 'テーマ' })),
      field('アニメーション', seg([{ value: 'auto', label: '端末に合わせる' }, { value: 'reduce', label: '減らす' }], S.settings.motion, v => { S.settings.motion = v; applyTheme(); saveSettings(); }, { label: 'アニメーション' }))),
    h('p', { class: 'group-title', text: 'カスタマイズ' }),
    h('div', { class: 'group' },
      cell('palette', 'カテゴリーの名前と色', '8つの分野を自分好みに', () => openCategoryEditor()),
      cell('bulb', '夢のヒント', '思いつかないときの質問集', () => openPrompts())),
    h('div', { class: 'group' },
      cell('trash', 'すべてのデータを消去', 'この端末の夢と写真をすべて消します', () => wipeAll(), 'danger')),
    h('p', { class: 'about', text: `夢100リスト ${APP_VERSION}` }));
  openSheet({ title: '設定', right: { label: '完了', primary: true, onClick: a => a.close() }, content });
}
async function wipeAll() {
  const k = await confirmDialog({ title: 'すべてのデータを消去しますか？', message: `${S.dreams.length}個の夢と写真が、この端末から消えます。元に戻せません。先にバックアップを保存しておくと安心です。`, buttons: [{ key: 'no', label: 'キャンセル', style: 'cancel' }, { key: 'yes', label: 'すべて消去', style: 'danger' }] });
  if (k !== 'yes') return;
  try {
    await store.write([{ s: 'dreams', op: 'clear' }, { s: 'images', op: 'clear' }, { s: 'meta', op: 'clear' }]);
  } catch (e) { showSaveError(e); return; }
  for (const [, v] of urlCache) URL.revokeObjectURL(v.url);
  urlCache.clear();
  S.dreams = []; S.cats = CATS_DEFAULT.map(c => ({ ...c }));
  S.settings = { view: 'grid', sort: 'new', theme: S.settings.theme, motion: S.settings.motion, lastBackupAt: null, milestones: [] };
  await saveSettings();
  S.filterCat = 'all'; S.filterStatus = 'all'; S.query = '';
  sheetStack.slice().forEach(sh => sh.close());
  go('home', { top: true });
  toast('すべてのデータを消去しました');
}

/* ---------- バックアップ ---------- */
function blobToDataURL(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
}
function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function buildBackup(onProgress) {
  const ids = new Set();
  S.dreams.forEach(d => { if (d.photoId) ids.add(d.photoId); if (d.achievedPhotoId) ids.add(d.achievedPhotoId); });
  const head = { app: 'dream100', format: 1, appVersion: APP_VERSION, exportedAt: new Date().toISOString(), categories: S.cats, settings: { view: S.settings.view, sort: S.settings.sort, milestones: S.settings.milestones }, dreams: S.dreams };
  const headJson = JSON.stringify(head);
  const parts = [headJson.slice(0, -1), ',"images":['];
  let i = 0, first = true;
  for (const id of ids) {
    const rec = await store.get('images', id);
    i++; onProgress && onProgress(i, ids.size);
    if (!rec) continue;
    const dataUrl = await blobToDataURL(new Blob([rec.buf], { type: rec.type || 'image/jpeg' }));
    parts.push((first ? '' : ',') + JSON.stringify({ id, type: rec.type || 'image/jpeg', w: rec.w, h: rec.h, data: dataUrl }));
    first = false;
  }
  parts.push(']}');
  return { blob: new Blob(parts, { type: 'application/json' }), photos: ids.size };
}
async function deliverFile(blob, filename) {
  // 1) Claude の Artifact で開いているとき：保存の確認画面を出す
  if (window.claude && typeof window.claude.use === 'function') {
    let dl = null;
    try { dl = await window.claude.use('downloads'); } catch (_) { dl = null; }
    if (dl) {
      try { await dl.save({ filename, data: blob }); return 'saved'; }
      catch (e) { if (e && e.code === 'declined') return 'declined'; if (e && e.code === 'host_unavailable') throw Object.assign(new Error('host'), { userMsg: 'このアプリの画面ではファイルを保存できません。ブラウザかパソコンで開いて保存してください。' }); }
    }
  }
  // 2) iPhone などで共有シートが使えるとき（「ファイルに保存」を選べます）
  try {
    const file = new File([blob], filename, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      await navigator.share({ files: [file], title: '夢100リストのバックアップ' });
      return 'saved';
    }
  } catch (e) { if (e && e.name === 'AbortError') return 'declined'; }
  // 3) ふつうのダウンロード
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'saved';
}
function openBackup() {
  const photos = new Set(S.dreams.flatMap(d => [d.photoId, d.achievedPhotoId].filter(Boolean))).size;
  const status = h('p', { class: 'backup-status', 'aria-live': 'polite' });
  let built = null;
  const mainBtn = h('button', { type: 'button', class: 'btn primary big wide', id: 'backup-go' }, h('span', { text: 'バックアップを作る' }));
  const content = h('div', { class: 'sheet-pad' },
    h('div', { class: 'backup-hero' }, h('span', { class: 'backup-ic' }, icon('backup')),
      h('p', { class: 'backup-count' }, h('b', { class: 'num', text: String(S.dreams.length) }), '個の夢・', h('b', { class: 'num', text: String(photos) }), '枚の写真')),
    h('p', { class: 'lead', text: '夢と写真を、1つのファイル（JSON）にまとめて保存します。iPhone では「ファイルに保存」を選ぶと、iCloud Drive などに残せます。' }),
    mainBtn, status,
    h('p', { class: 'group-foot', text: '新しい端末では、設定の「バックアップから復元」でこのファイルを選ぶと元どおりになります。' }));
  const sheet = openSheet({ title: 'バックアップ', right: { label: '閉じる', onClick: a => a.close() }, content });
  const filename = `夢100リスト_バックアップ_${todayISO()}.json`;
  mainBtn.addEventListener('click', async () => {
    mainBtn.disabled = true;
    try {
      if (!built) {
        status.textContent = '作っています…';
        built = await buildBackup((i, n) => { status.textContent = `写真をまとめています… ${i} / ${n}`; });
        status.textContent = `準備ができました（${fmtBytes(built.blob.size)}）。下のボタンで保存してください。`;
        mainBtn.querySelector('span').textContent = 'ファイルを保存する';
        mainBtn.disabled = false;
        return;
      }
      const r = await deliverFile(built.blob, filename);
      if (r === 'declined') { status.textContent = '保存をやめました。もう一度押すと保存できます。'; }
      else {
        S.settings.lastBackupAt = Date.now(); saveSettings();
        S.hideBackupBanner = false;
        sheet.close(); rerender();
        toast('バックアップを書き出しました。保存先を確かめておくと安心です。', { duration: 4000 });
      }
    } catch (e) {
      console.error(e);
      status.textContent = e.userMsg || 'バックアップを保存できませんでした。もう一度お試しください。';
    } finally { mainBtn.disabled = false; }
  });
}
function sanitizeDream(x) {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string' || !String(x.title || '').trim()) return null;
  const st = ['want', 'doing', 'done'].includes(x.status) ? x.status : 'want';
  return {
    id: x.id.slice(0, 80), title: clampStr(x.title, 80).trim(),
    category: typeof x.category === 'string' ? x.category.slice(0, 40) : '',
    detail: clampStr(x.detail, 2000), why: clampStr(x.why, 2000), firstStep: clampStr(x.firstStep, 200), reflection: clampStr(x.reflection, 2000),
    when: /^\d{4}-\d{2}$/.test(x.when || '') ? x.when : '',
    priority: [1, 2, 3].includes(Number(x.priority)) ? Number(x.priority) : 2,
    status: st, prevStatus: ['want', 'doing'].includes(x.prevStatus) ? x.prevStatus : undefined,
    achievedAt: /^\d{4}-\d{2}-\d{2}$/.test(x.achievedAt || '') ? x.achievedAt : '',
    achievedTs: Number(x.achievedTs) || undefined,
    photoId: typeof x.photoId === 'string' ? x.photoId : null,
    achievedPhotoId: typeof x.achievedPhotoId === 'string' ? x.achievedPhotoId : null,
    createdAt: Number(x.createdAt) || Date.now(), updatedAt: Number(x.updatedAt) || Date.now(),
  };
}
async function restoreFromFile(file) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch (e) { toast('このファイルは読み込めませんでした。夢100リストのバックアップ（.json）を選んでください。', { kind: 'error', duration: 6000 }); return; }
  if (!data || data.app !== 'dream100' || !Array.isArray(data.dreams)) { toast('夢100リストのバックアップではないようです。ファイルを確かめてください。', { kind: 'error', duration: 6000 }); return; }
  const dreams = data.dreams.map(sanitizeDream).filter(Boolean);
  const images = Array.isArray(data.images) ? data.images.filter(im => im && typeof im.id === 'string' && typeof im.data === 'string' && im.data.startsWith('data:image/')) : [];
  const when = data.exportedAt ? fmtDate(String(data.exportedAt).slice(0, 10)) : '日付不明';
  const k = await confirmDialog({
    title: 'バックアップから復元',
    message: `${when}のバックアップ：${dreams.length}個の夢・${images.length}枚の写真。\n「置き換える」は今のデータを消してから復元します。「追加する」は今のデータを残したまま取り込みます（同じ夢は上書き）。`,
    buttons: [{ key: 'replace', label: '置き換えて復元', style: 'danger' }, { key: 'merge', label: '今のデータに追加', style: 'primary' }, { key: null, label: 'キャンセル', style: 'cancel' }],
  });
  if (!k) return;
  const closeToast = toast('復元しています…', { duration: 600000 });
  try {
    const recs = [];
    let n = 0;
    for (const im of images) {
      n++;
      const comma = im.data.indexOf(',');
      const bytes = b64ToBytes(im.data.slice(comma + 1));
      const type = /^image\/(jpeg|png|webp|gif)$/.test(im.type) ? im.type : 'image/jpeg';
      const blob = new Blob([bytes], { type });
      const url = URL.createObjectURL(blob);
      try {
        const img = await loadImageEl(url);
        const th = await resizeToBlob(img, 640, 0.78);
        recs.push({ key: im.id, buf: bytes.buffer, type, w: img.naturalWidth, h: img.naturalHeight },
          { key: im.id + ':t', buf: await th.blob.arrayBuffer(), type: 'image/jpeg', w: th.w, h: th.h });
      } catch (e) { console.warn('skip image', im.id, e); }
      finally { URL.revokeObjectURL(url); }
      if (n % 5 === 0) await new Promise(r => setTimeout(r, 0));
    }
    const ops = [];
    if (k === 'replace') ops.push({ s: 'dreams', op: 'clear' }, { s: 'images', op: 'clear' });
    dreams.forEach(v => ops.push({ s: 'dreams', op: 'put', v }));
    recs.forEach(v => ops.push({ s: 'images', op: 'put', v }));
    let cats = null;
    if (Array.isArray(data.categories) && data.categories.length === 8) {
      cats = CATS_DEFAULT.map((c, i) => {
        const x = data.categories.find(y => y && y.id === c.id) || data.categories[i] || {};
        return { id: c.id, name: clampStr(x.name, 16).trim() || c.name, color: isHex(x.color) ? x.color : c.color };
      });
      ops.push({ s: 'meta', op: 'put', v: { key: 'categories', value: cats } });
    }
    await store.write(ops);
    for (const [, v] of urlCache) URL.revokeObjectURL(v.url);
    urlCache.clear();
    if (k === 'replace') S.dreams = dreams; else dreams.forEach(upsertLocal);
    if (cats) S.cats = cats;
    if (data.settings && Array.isArray(data.settings.milestones)) S.settings.milestones = [...new Set([...S.settings.milestones, ...data.settings.milestones.filter(m => MILESTONES.includes(m))])];
    // 達成済みの節目は、もう一度お祝いしない
    const cnt = doneDreams().length;
    MILESTONES.filter(m => m <= cnt).forEach(m => { if (!S.settings.milestones.includes(m)) S.settings.milestones.push(m); });
    await saveSettings();
    closeToast();
    sheetStack.slice().forEach(sh => sh.close());
    S.filterCat = 'all'; S.filterStatus = 'all'; S.query = '';
    go('home', { top: true });
    toast(`復元しました（${dreams.length}個の夢）`);
    requestPersist();
  } catch (e) {
    closeToast();
    showSaveError(e);
  }
}

/* ---------- 起動 ---------- */
async function boot() {
  await store.init();
  try {
    const [dreams, settings, cats] = await Promise.all([store.getAll('dreams'), store.get('meta', 'settings'), store.get('meta', 'categories')]);
    S.dreams = (dreams || []).map(sanitizeDream).filter(Boolean);
    if (settings && settings.value) S.settings = { ...S.settings, ...settings.value };
    if (!Array.isArray(S.settings.milestones)) S.settings.milestones = [];
    if (cats && Array.isArray(cats.value) && cats.value.length === 8) S.cats = cats.value.map((c, i) => ({ id: CAT_IDS[i], name: clampStr(c.name, 16) || CATS_DEFAULT[i].name, color: isHex(c.color) ? c.color : CATS_DEFAULT[i].color }));
  } catch (e) {
    console.error(e);
    toast('保存したデータを読み込めませんでした。ページを開き直してみてください。', { kind: 'error', duration: 8000 });
  }
  applyTheme();
  buildChrome();
  render();
  document.documentElement.classList.add('ready');
  if (!store.persistent) toast('この状態では夢を保存できません（プライベートブラウズなど）。', { kind: 'error', duration: 8000 });
  // 置いたサイトで開いたときだけ、オフライン用の仕組みを入れる（Artifact では使えません）
  if ('serviceWorker' in navigator && document.querySelector('link[rel="manifest"]')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();
})();
