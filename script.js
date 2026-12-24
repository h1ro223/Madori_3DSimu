'use strict';
/* =========================================================
   MADORI WALK ～間取り3Dシミュレータ～
   made by hiro / ヒロ  https://github.com/h1ro223
   ========================================================= */

/* ---------- 定数（単位はすべてcm） ---------- */
const MOD = 91;          // 1マス(半間×2)=91cm
const WALL_T = 12;       // 壁の厚さ
const CEIL_H = 240;      // 天井高
const FH = 270;          // 階高（床から上の階の床まで）
const DOOR_H = 200;      // ドアの高さ
const EYE_H = 163;       // 身長175cmの目の高さ
const RAIL_H = 110;      // 手すり・腰壁の高さ
const STEP_UP = 40;      // 段差として登れる高さ
const GL = -30;          // 地面の高さ（1階床=0）
const SAVE_KEY = 'madoriwalk_plan_v1';
const SET_KEY = 'madoriwalk_settings_v1';

/* ---------- ユーティリティ ---------- */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
let _uid = Math.floor(Math.random() * 1e6);
const uid = () => 'i' + (++_uid).toString(36) + Math.floor(Math.random() * 1296).toString(36);
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const snapV = (v, s) => (s > 0 ? Math.round(v / s) * s : v);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isNum = (v) => typeof v === 'number' && isFinite(v);
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
const isTouch = () => ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const isMobileView = () => window.innerWidth < 760;

/* ---------- 部屋の種類 ---------- */
// floor: 床材 / fc: 床色 / wc: 壁色 / c2: 図面の色
const ROOM_TYPES = {
  entrance: { n: '玄関', floor: 'stone', fc: '#8f8a82', wc: '#f3efe6', c2: '#d9d4cb', hall: true },
  hall:     { n: 'ホール', floor: 'wood', fc: '#c89a64', wc: '#f5f1e8', c2: '#efe2cc', hall: true },
  corridor: { n: '廊下', floor: 'wood', fc: '#c89a64', wc: '#f5f1e8', c2: '#efe2cc', hall: true },
  ldk:      { n: 'LDK', floor: 'wood', fc: '#b98552', wc: '#f7f4ee', c2: '#f6e3c4' },
  living:   { n: 'リビング', floor: 'wood', fc: '#b98552', wc: '#f7f4ee', c2: '#f6e3c4' },
  dining:   { n: 'ダイニング', floor: 'wood', fc: '#b98552', wc: '#f7f4ee', c2: '#f7e8cf' },
  kitchen:  { n: 'キッチン', floor: 'wood', fc: '#c6a27a', wc: '#f8f7f3', c2: '#f3ead9' },
  japanese: { n: '和室', floor: 'tatami', fc: '#c9c58a', wc: '#efe3c8', c2: '#e1e5b9' },
  western:  { n: '洋室', floor: 'wood', fc: '#c28f5c', wc: '#f4f1ec', c2: '#eddcc3' },
  bedroom:  { n: '寝室', floor: 'carpet', fc: '#9c8a78', wc: '#eef0f3', c2: '#e4dbeb' },
  kids:     { n: '子供部屋', floor: 'wood', fc: '#d2a46f', wc: '#eaf4fb', c2: '#dcebf3' },
  study:    { n: '書斎', floor: 'wood', fc: '#8e6a45', wc: '#ece7df', c2: '#e6dccd' },
  bath:     { n: '浴室', floor: 'tile', fc: '#d7dde2', wc: '#e9eef2', c2: '#cfe4ef', wet: true },
  wash:     { n: '洗面所', floor: 'tile', fc: '#e4e1da', wc: '#f4f6f7', c2: '#dcecf1', wet: true },
  toilet:   { n: 'トイレ', floor: 'tile', fc: '#e2ddd2', wc: '#f6f3ec', c2: '#e3eef1', wet: true },
  storage:  { n: '収納', floor: 'wood', fc: '#b08a5e', wc: '#efebe4', c2: '#e2d8c9', small: true },
  wic:      { n: 'WIC', floor: 'wood', fc: '#b08a5e', wc: '#efebe4', c2: '#e2d8c9', small: true },
  garage:   { n: 'ガレージ', floor: 'stone', fc: '#7d7f82', wc: '#dcdcdc', c2: '#d2d3d5' },
  balcony:  { n: 'バルコニー', floor: 'deck', fc: '#8c8f93', wc: '#d9dcdf', c2: '#d6dade', open: true, outdoor: true },
  deck:     { n: '中庭デッキ', floor: 'deck', fc: '#9b7650', wc: '#d9d0c0', c2: '#dccbb0', open: true, outdoor: true },
  void:     { n: '吹き抜け', floor: null, fc: '#ffffff', wc: '#f7f4ee', c2: '#ffffff', open: true, noFloor: true },
};
const ROOM_ORDER = ['entrance', 'hall', 'corridor', 'ldk', 'living', 'dining', 'kitchen', 'japanese', 'western', 'bedroom', 'kids', 'study', 'bath', 'wash', 'toilet', 'storage', 'wic', 'garage', 'balcony', 'deck', 'void'];
const isOpenT = (t) => !!(ROOM_TYPES[t] && ROOM_TYPES[t].open);
const isHallT = (t) => !!(ROOM_TYPES[t] && ROOM_TYPES[t].hall);

/* ---------- 家具の定義（w:幅 d:奥行 h:高さ） ---------- */
// p: floor=床置き / surface=机などの上にも置ける / wall=壁掛け / ceil=天井
// act: スペースキーのアクション
const FURN = {
  dchair:   { n: 'ダイニングチェア', cat: '座る', i: '🪑', w: 44, d: 50, h: 85, c: '#8a5a32', p: 'floor', act: 'sit', seat: 45 },
  ochair:   { n: 'オフィスチェア', cat: '座る', i: '💺', w: 62, d: 62, h: 108, c: '#2f3440', p: 'floor', act: 'sit', seat: 47 },
  stool:    { n: 'スツール', cat: '座る', i: '🍄', w: 38, d: 38, h: 65, c: '#c08a52', p: 'floor', act: 'sit', seat: 65 },
  sofa1:    { n: '1人掛けソファ', cat: '座る', i: '🛋️', w: 86, d: 86, h: 80, c: '#6d7f8c', p: 'floor', act: 'sit', seat: 44 },
  sofa3:    { n: '3人掛けソファ', cat: '座る', i: '🛋️', w: 205, d: 90, h: 80, c: '#7b8a72', p: 'floor', act: 'sit', seat: 44 },
  zabuton:  { n: '座布団', cat: '座る', i: '🟥', w: 55, d: 60, h: 8, c: '#8c2f3a', p: 'floor', act: 'sit', seat: 8, nocol: true },
  dtable:   { n: 'ダイニングテーブル', cat: 'テーブル', i: '🍽️', w: 140, d: 80, h: 72, c: '#9b6b3f', p: 'floor', srf: true },
  ltable:   { n: 'ローテーブル', cat: 'テーブル', i: '🟫', w: 100, d: 50, h: 40, c: '#7a5233', p: 'floor', srf: true },
  zataku:   { n: '座卓', cat: 'テーブル', i: '🍵', w: 120, d: 75, h: 33, c: '#5a3a22', p: 'floor', srf: true },
  kotatsu:  { n: 'こたつ', cat: 'テーブル', i: '🔥', w: 80, d: 80, h: 40, c: '#b5523b', p: 'floor', srf: true, act: 'kotatsu', pad: [16, 16] },
  desk:     { n: 'デスク', cat: 'テーブル', i: '🗒️', w: 120, d: 60, h: 72, c: '#e8e2d8', p: 'floor', srf: true },
  tv:       { n: 'テレビ', cat: '家電', i: '📺', w: 150, d: 42, h: 122, c: '#3a2b20', p: 'floor', act: 'tv' },
  pc:       { n: 'パソコン', cat: '家電', i: '💻', w: 60, d: 28, h: 46, c: '#222428', p: 'surface', act: 'pc' },
  fridge:   { n: '冷蔵庫', cat: '家電', i: '🧊', w: 65, d: 68, h: 182, c: '#eef0f2', p: 'floor', act: 'open' },
  washer:   { n: '洗濯機', cat: '家電', i: '🌀', w: 60, d: 62, h: 105, c: '#f2f3f5', p: 'floor', act: 'washer' },
  kitchen:  { n: 'キッチン', cat: '水回り', i: '🍳', w: 255, d: 65, h: 235, c: '#f1ede6', p: 'floor', act: 'water' },
  washstand:{ n: '洗面台', cat: '水回り', i: '🚰', w: 75, d: 55, h: 190, c: '#f4f4f2', p: 'floor', act: 'water' },
  toilet:   { n: 'トイレ', cat: '水回り', i: '🚽', w: 42, d: 72, h: 82, c: '#f7f7f5', p: 'floor', act: 'flush' },
  bathtub:  { n: '浴槽', cat: '水回り', i: '🛁', w: 160, d: 80, h: 58, c: '#e9eef0', p: 'floor', act: 'tub' },
  bed_s:    { n: 'シングルベッド', cat: '寝具', i: '🛏️', w: 100, d: 205, h: 85, c: '#8a6a4c', p: 'floor', act: 'sleep', seat: 52 },
  bed_d:    { n: 'ダブルベッド', cat: '寝具', i: '🛏️', w: 145, d: 205, h: 90, c: '#5e4a3a', p: 'floor', act: 'sleep', seat: 54 },
  bookshelf:{ n: '本棚', cat: '収納', i: '📚', w: 90, d: 30, h: 180, c: '#a57a4f', p: 'floor', srf: true },
  chest:    { n: 'チェスト', cat: '収納', i: '🗄️', w: 80, d: 42, h: 90, c: '#c9a27a', p: 'floor', act: 'open', srf: true },
  wardrobe: { n: 'ワードローブ', cat: '収納', i: '🚪', w: 100, d: 60, h: 200, c: '#d8cbb8', p: 'floor', act: 'open' },
  shoebox:  { n: '下駄箱', cat: '収納', i: '👟', w: 90, d: 36, h: 100, c: '#b89470', p: 'floor', act: 'open', srf: true },
  floorlamp:{ n: 'フロアライト', cat: '照明', i: '💡', w: 40, d: 40, h: 160, c: '#d9c9a8', p: 'floor', act: 'light' },
  desklamp: { n: 'デスクライト', cat: '照明', i: '🔦', w: 18, d: 26, h: 45, c: '#2c2f35', p: 'surface', act: 'light' },
  ceilinglight: { n: 'シーリングライト', cat: '照明', i: '⭕', w: 56, d: 56, h: 12, c: '#ffffff', p: 'ceil', act: 'light' },
  downlight:{ n: 'ダウンライト', cat: '照明', i: '🔘', w: 14, d: 14, h: 3, c: '#ffffff', p: 'ceil', act: 'light' },
  pendant:  { n: 'ペンダントライト', cat: '照明', i: '🏮', w: 36, d: 36, h: 70, c: '#2d2d2d', p: 'ceil', act: 'light' },
  switch:   { n: '照明スイッチ', cat: '照明', i: '🎚️', w: 8, d: 2, h: 12, c: '#f5f5f0', p: 'wall', act: 'switch', e: 115 },
  rug:      { n: 'ラグ', cat: 'インテリア', i: '🟪', w: 200, d: 140, h: 1, c: '#8b7aa8', p: 'floor', rug: true, nocol: true },
  plant:    { n: '観葉植物', cat: 'インテリア', i: '🪴', w: 45, d: 45, h: 125, c: '#3f7a3a', p: 'floor', pad: [14, 14] },
  curtain:  { n: 'カーテン', cat: 'インテリア', i: '🎐', w: 180, d: 14, h: 235, c: '#c9b48f', p: 'floor', act: 'curtain', nocol: true, pad: [5, 2] },
  clock:    { n: '掛け時計', cat: 'インテリア', i: '🕒', w: 32, d: 5, h: 32, c: '#3b3b3b', p: 'wall', e: 185 },
  painting: { n: '絵画', cat: 'インテリア', i: '🖼️', w: 64, d: 4, h: 48, c: '#6b4a2b', p: 'wall', e: 130 },
  piano:    { n: 'ピアノ', cat: 'インテリア', i: '🎹', w: 150, d: 62, h: 122, c: '#141414', p: 'floor', act: 'piano' },
  butsudan: { n: '仏壇', cat: '和室', i: '🪔', w: 60, d: 48, h: 125, c: '#3a2414', p: 'floor', act: 'bell', pad: [18, 0] },
};
const FURN_ORDER = Object.keys(FURN);
const FURN_CATS = ['座る', 'テーブル', '家電', '水回り', '寝具', '収納', '照明', 'インテリア', '和室'];
const ACT_LABEL = { sit: '座る', sleep: '寝る', tv: 'テレビ', pc: 'パソコン', open: '開ける', washer: '洗濯する', water: '水を出す', flush: '流す', tub: 'お湯はり', light: '照明', switch: 'スイッチ', curtain: 'カーテン', piano: '弾く', bell: 'おりんを鳴らす', kotatsu: 'こたつ' };

const DOOR_KINDS = {
  swing:  { n: '開き戸', i: '🚪', w: 80 },
  slide:  { n: '片引き戸', i: '↔️', w: 80 },
  slide2: { n: '引き違い戸', i: '⇆', w: 160 },
  glass:  { n: 'ガラス戸(掃き出し)', i: '🪟', w: 170 },
  open:   { n: '開口(壁なし)', i: '⬚', w: 120 },
};
const WIN_KINDS = {
  normal: { n: '腰窓', w: 150, sill: 90, h: 110 },
  tall:   { n: '掃き出し窓', w: 170, sill: 10, h: 190 },
  small:  { n: '小窓', w: 60, sill: 110, h: 60 },
  high:   { n: '高窓', w: 120, sill: 170, h: 45 },
};

const SW_FLOOR = ['#c89a64', '#a8754a', '#7a5233', '#e0c9a6', '#f0ece4', '#d8d2c8', '#9a958c', '#c9c58a', '#5f6b78', '#3d3d3d'];
const SW_WALL = ['#f7f4ee', '#ffffff', '#efe3c8', '#e3ecf3', '#e6f1e4', '#f6e1e1', '#ddd9f0', '#c9c2b6', '#6f7b86', '#2f343a'];
const SW_FURN = ['#ffffff', '#e8e2d8', '#c9a27a', '#9b6b3f', '#5a3a22', '#2f3440', '#141414', '#7b8a72', '#6d7f8c', '#8c2f3a', '#d97b4a', '#e6c34a', '#8b7aa8', '#4f86c6'];
const SW_DOOR = ['#f2eee6', '#d9c3a0', '#a5774d', '#6b4a2e', '#3a2a1e', '#ffffff', '#5d6f7d', '#2b2e33'];

/* ---------- 図面データ ---------- */
function newFloor() { return { rooms: [], doors: [], windows: [], furn: [], stairs: [] }; }
function newPlan() { return { v: 1, name: '', floorCount: 1, floors: [newFloor(), newFloor(), newFloor()] }; }
let plan = newPlan();

function mkRoom(type, x, y, w, h, name) {
  const T = ROOM_TYPES[type];
  const r = { id: uid(), type, x, y, w, h, fc: T.fc, wc: T.wc };
  if (name) r.name = name;
  return r;
}
function roomName(r) { return r.name || ROOM_TYPES[r.type].n; }
function mkFurn(t, x, y, r, extra) {
  const d = FURN[t];
  const f = { id: uid(), t, x, y, r: r || 0, c: d.c, e: 0 };
  if (d.p === 'ceil') f.e = CEIL_H - d.h;
  if (d.p === 'wall') f.e = d.e;
  return Object.assign(f, extra || {});
}
function fpOf(f) { const d = FURN[f.t]; return f.r % 2 ? { w: d.d, h: d.w } : { w: d.w, h: d.d }; }
function furnRect(f) { const s = fpOf(f); return { x: f.x - s.w / 2, y: f.y - s.h / 2, w: s.w, h: s.h }; }
/* 葉や扉などのはみ出しを含めた範囲（家具を置く時の判定用） */
function padRect(f) {
  const R = furnRect(f), p = FURN[f.t].pad; if (!p) return R;
  const px = f.r % 2 ? p[1] : p[0], py = f.r % 2 ? p[0] : p[1];
  return { x: R.x - px, y: R.y - py, w: R.w + px * 2, h: R.h + py * 2 };
}
function tatami(w, h) { return (w * h) / 16200; } // 1畳≒1.62㎡
function fmtM(cm) { return (cm / 100).toFixed(2) + 'm'; }

/* 読み込んだデータを安全な形に整える（壊れていても起動できるように） */
function sanitizePlan(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.floors)) return null;
  const out = newPlan();
  out.name = typeof p.name === 'string' ? p.name.slice(0, 60) : '';
  out.floorCount = clamp(Math.round(Number(p.floorCount) || 1), 1, 3);
  const okDir = (v) => [0, 1, 2, 3].includes(v);
  for (let fi = 0; fi < 3; fi++) {
    const F = p.floors[fi]; if (!F || typeof F !== 'object') continue;
    const O = out.floors[fi];
    (Array.isArray(F.rooms) ? F.rooms : []).forEach((r) => {
      if (!r || !ROOM_TYPES[r.type] || ![r.x, r.y, r.w, r.h].every(isNum) || r.w < 10 || r.h < 10) return;
      const R = mkRoom(r.type, r.x, r.y, r.w, r.h, typeof r.name === 'string' ? r.name.slice(0, 20) : '');
      R.id = typeof r.id === 'string' ? r.id : R.id;
      if (Array.isArray(r.pts) && r.pts.length >= 6 && r.pts.length <= 60 && r.pts.every((q) => Array.isArray(q) && isNum(q[0]) && isNum(q[1]))) { // 形を変えた部屋（壊れていたら四角に戻す）
        const P = cleanPts(r.pts.map((q) => [R.x + q[0], R.y + q[1]])); if (shapeOk(P)) setShape(R, gridOutline(ptsGrid(P)));
      }
      if (/^#[0-9a-f]{6}$/i.test(r.fc)) R.fc = r.fc; if (/^#[0-9a-f]{6}$/i.test(r.wc)) R.wc = r.wc;
      O.rooms.push(R);
    });
    (Array.isArray(F.doors) ? F.doors : []).forEach((d) => {
      if (!d || !DOOR_KINDS[d.k] || !['h', 'v'].includes(d.o) || ![d.x, d.y, d.w].every(isNum)) return;
      O.doors.push({ id: typeof d.id === 'string' ? d.id : uid(), o: d.o, x: d.x, y: d.y, w: clamp(d.w, 40, 400), k: d.k, hinge: d.hinge ? 1 : 0, side: d.side ? 1 : 0, c: /^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#f2eee6' });
    });
    (Array.isArray(F.windows) ? F.windows : []).forEach((w) => {
      if (!w || !['h', 'v'].includes(w.o) || ![w.x, w.y, w.w, w.sill, w.h].every(isNum)) return;
      O.windows.push({ id: typeof w.id === 'string' ? w.id : uid(), o: w.o, x: w.x, y: w.y, w: clamp(w.w, 30, 400), sill: clamp(w.sill, 0, 200), h: clamp(w.h, 20, 230), k: WIN_KINDS[w.k] ? w.k : 'normal' });
    });
    (Array.isArray(F.stairs) ? F.stairs : []).forEach((s) => {
      if (!s || ![s.x, s.y, s.w, s.l].every(isNum)) return;
      O.stairs.push({ id: typeof s.id === 'string' ? s.id : uid(), x: s.x, y: s.y, w: clamp(s.w, 60, 200), l: clamp(s.l, 150, 500), dir: okDir(s.dir) ? s.dir : 0 });
    });
    (Array.isArray(F.furn) ? F.furn : []).forEach((f) => {
      if (!f || !FURN[f.t] || ![f.x, f.y].every(isNum)) return;
      const n = mkFurn(f.t, f.x, f.y, okDir(f.r) ? f.r : 0);
      n.id = typeof f.id === 'string' ? f.id : n.id;
      if (/^#[0-9a-f]{6}$/i.test(f.c)) n.c = f.c;
      if (isNum(f.e)) n.e = clamp(f.e, 0, 260);
      if (typeof f.sw === 'string') n.sw = f.sw;
      O.furn.push(n);
    });
    fixCornerItems(O);
  }
  return out;
}

/* 角の壁に食い込んでいる絵画・時計を、壁に沿ってずらす */
function fixCornerItems(F) {
  for (const f of F.furn) {
    if (f.t !== 'painting' && f.t !== 'clock') continue;
    const room = [...F.rooms].reverse().find((r) => inRoom(r, f.x, f.y)); if (!room) continue;
    const horiz = f.r % 2 === 0, inw = f.r < 2 ? 1 : -1;
    const wallC = (horiz ? f.y : f.x) - inw * (WALL_T / 2 + FURN[f.t].d / 2 + 0.5);
    const al = horiz ? f.x : f.y, e = roomEdges(room).find((q) => q.o === (horiz ? 'h' : 'v') && q.inw === inw && Math.abs(q.c - wallC) <= 2 && al >= q.a && al <= q.b);
    if (!e) continue; // 部屋の壁に付いていないものは触らない
    const m = WALL_T / 2 + FURN[f.t].w / 2 + 1; if (e.b - e.a < m * 2) continue;
    if (horiz) f.x = clamp(f.x, e.a + m, e.b - m); else f.y = clamp(f.y, e.a + m, e.b - m);
  }
}

/* ---------- 保存（localStorage） ---------- */
let saveTimer = 0;
function savePlanNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(plan)); } catch (e) { /* 容量不足などは無視 */ } }
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(savePlanNow, 400); }
function loadPlanSaved() {
  try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; return sanitizePlan(JSON.parse(s)); }
  catch (e) { try { localStorage.removeItem(SAVE_KEY); } catch (e2) {} return null; }
}

/* ---------- 設定 ---------- */
const SET = { bgm: true, bgmVol: 0.5, seVol: 0.8, snap: 45.5, grid: true, ghost: true, sens: 1, quality: 'high' };
function loadSettings() {
  try { const s = JSON.parse(localStorage.getItem(SET_KEY) || '{}'); for (const k in SET) if (k in s && typeof s[k] === typeof SET[k]) SET[k] = s[k]; }
  catch (e) { /* 壊れていたら初期値 */ }
}
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} }

/* ---------- 元に戻す / やり直す ---------- */
const HIST = { stack: [], idx: -1 };
function histReset() { HIST.stack = [JSON.stringify(plan)]; HIST.idx = 0; }
function commit() {
  const s = JSON.stringify(plan);
  if (HIST.stack[HIST.idx] === s) return;
  HIST.stack = HIST.stack.slice(0, HIST.idx + 1); HIST.stack.push(s);
  if (HIST.stack.length > 80) HIST.stack.shift();
  HIST.idx = HIST.stack.length - 1;
  scheduleSave();
  if (typeof onPlanChanged === 'function') onPlanChanged();
}
function undo() { if (HIST.idx > 0) { HIST.idx--; plan = JSON.parse(HIST.stack[HIST.idx]); scheduleSave(); if (typeof onPlanReplaced === 'function') onPlanReplaced(); se('ui'); } }
function redo() { if (HIST.idx < HIST.stack.length - 1) { HIST.idx++; plan = JSON.parse(HIST.stack[HIST.idx]); scheduleSave(); if (typeof onPlanReplaced === 'function') onPlanReplaced(); se('ui'); } }

/* ---------- トースト / モーダル ---------- */
let toastT = 0;
function toast(msg, ms) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 1900); }
function openModal(html, bind) { $('modalBox').innerHTML = html; $('modal').classList.remove('hidden'); if (bind) bind($('modalBox')); }
function closeModal() { $('modal').classList.add('hidden'); }

/* =========================================================
   サウンド（Web Audioで全部生成。外部音源なし）
   ========================================================= */
const AU = { ctx: null, master: null, bgmBus: null, seBus: null, noise: null, loops: new Map(), bgm: { track: null, next: 0, step: 0 } };
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);

function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { AU.ctx = new AC(); } catch (e) { return; }
  const c = AU.ctx;
  AU.master = c.createGain(); AU.master.gain.value = 0.9; AU.master.connect(c.destination);
  AU.bgmBus = c.createGain(); AU.bgmBus.connect(AU.master);
  AU.seBus = c.createGain(); AU.seBus.connect(AU.master);
  const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  AU.noise = buf;
  const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0);
  applyVolumes();
  setInterval(bgmTick, 60);
}
function applyVolumes() {
  if (!AU.ctx) return;
  AU.bgmBus.gain.setTargetAtTime(SET.bgm ? SET.bgmVol * 0.55 : 0, AU.ctx.currentTime, 0.05);
  AU.seBus.gain.setTargetAtTime(SET.seVol, AU.ctx.currentTime, 0.02);
}
function tone(f, dur, o) {
  o = o || {}; const c = AU.ctx; if (!c) return;
  const t = (o.t != null ? o.t : c.currentTime) + (o.delay || 0);
  const osc = c.createOscillator(); osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + dur);
  if (o.detune) osc.detune.value = o.detune;
  const g = c.createGain(); const v = o.vol != null ? o.vol : 0.2; const a = o.a != null ? o.a : 0.005;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; osc.connect(fl); node = fl; }
  node.connect(g); g.connect(o.bus || AU.seBus);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noiseHit(dur, o) {
  o = o || {}; const c = AU.ctx; if (!c) return;
  const t = (o.t != null ? o.t : c.currentTime) + (o.delay || 0);
  const s = c.createBufferSource(); s.buffer = AU.noise; s.loop = true;
  const f = c.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 1000, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  f.Q.value = o.q || 0.7;
  const g = c.createGain(); const v = o.vol != null ? o.vol : 0.2; const a = o.a != null ? o.a : 0.003;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(o.bus || AU.seBus);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
const STEP_SND = {
  wood: () => { noiseHit(0.08, { f: 520, vol: 0.18 }); tone(105, 0.06, { vol: 0.12 }); },
  tatami: () => { noiseHit(0.1, { f: 320, vol: 0.12 }); },
  tile: () => { noiseHit(0.035, { ft: 'highpass', f: 2200, vol: 0.08 }); tone(420, 0.03, { vol: 0.05, type: 'triangle' }); },
  stone: () => { noiseHit(0.05, { ft: 'bandpass', f: 1500, vol: 0.12, q: 1.2 }); },
  deck: () => { noiseHit(0.07, { f: 700, vol: 0.15 }); tone(160, 0.08, { vol: 0.1, type: 'triangle' }); },
  carpet: () => { noiseHit(0.09, { f: 240, vol: 0.09 }); },
  grass: () => { noiseHit(0.07, { ft: 'bandpass', f: 3200, vol: 0.08, q: 0.8 }); },
};
function se(n, p) {
  if (!AU.ctx || SET.seVol <= 0) return;
  switch (n) {
    case 'ui': tone(880, 0.06, { type: 'triangle', vol: 0.08 }); break;
    case 'tab': tone(660, 0.05, { type: 'triangle', vol: 0.07 }); tone(990, 0.05, { type: 'triangle', vol: 0.05, delay: 0.04 }); break;
    case 'place': tone(150, 0.14, { to: 80, vol: 0.25 }); noiseHit(0.08, { f: 600, vol: 0.15 }); break;
    case 'remove': tone(620, 0.12, { to: 260, type: 'triangle', vol: 0.12 }); break;
    case 'draw': tone(520, 0.05, { type: 'square', vol: 0.03, lp: 1500 }); break;
    case 'error': tone(180, 0.18, { type: 'square', vol: 0.06, lp: 900 }); break;
    case 'doorOpen': noiseHit(0.42, { ft: 'bandpass', f: 520, f2: 300, vol: 0.12, q: 3 }); tone(210, 0.32, { to: 150, type: 'sawtooth', vol: 0.025, lp: 700 }); tone(1500, 0.03, { vol: 0.05 }); break;
    case 'doorClose': noiseHit(0.16, { f: 260, vol: 0.45 }); tone(85, 0.14, { vol: 0.3 }); tone(2200, 0.02, { vol: 0.04, delay: 0.02 }); break;
    case 'slide': noiseHit(0.45, { ft: 'bandpass', f: 1300, f2: 700, vol: 0.12, q: 1.5 }); noiseHit(0.06, { f: 400, vol: 0.2, delay: 0.42 }); break;
    case 'switch': noiseHit(0.02, { ft: 'highpass', f: 3000, vol: 0.18 }); tone(1600, 0.02, { vol: 0.06 }); break;
    case 'sit': noiseHit(0.22, { f: 220, vol: 0.2 }); break;
    case 'open': tone(320, 0.05, { vol: 0.08 }); noiseHit(0.14, { f: 900, vol: 0.08 }); break;
    case 'close': noiseHit(0.1, { f: 300, vol: 0.25 }); tone(110, 0.08, { vol: 0.15 }); break;
    case 'flush':
      noiseHit(2.4, { ft: 'bandpass', f: 350, f2: 1300, vol: 0.32, q: 0.8, a: 0.15 });
      noiseHit(1.6, { ft: 'bandpass', f: 1200, f2: 300, vol: 0.2, q: 1.2, delay: 1.0 }); break;
    case 'bell': [1260, 3180, 2510, 4920].forEach((f, i) => tone(f, 4.2 - i * 0.6, { vol: 0.09 / (i + 1), a: 0.002 })); break;
    case 'tv': tone(15000, 0.15, { vol: 0.03 }); noiseHit(0.08, { f: 3000, vol: 0.05 }); break;
    case 'fanfare': [60, 64, 67, 72, 76].forEach((m, i) => { tone(mf(m), 0.35, { type: 'triangle', vol: 0.12, delay: i * 0.08 }); tone(mf(m + 12), 0.25, { type: 'square', vol: 0.02, delay: i * 0.08, lp: 3000 }); }); break;
    case 'piano': {
      const scales = [[60, 64, 67, 72, 71, 67, 69, 72], [67, 71, 74, 79, 77, 74, 72, 71], [65, 69, 72, 76, 74, 72, 69, 65], [72, 76, 79, 84, 79, 76, 72, 67]];
      const mel = pick(scales);
      mel.forEach((m, i) => { const t = i * 0.22; tone(mf(m), 1.2, { type: 'triangle', vol: 0.14, delay: t }); tone(mf(m) * 2, 0.6, { vol: 0.04, delay: t }); if (i % 2 === 0) tone(mf(m - 24), 1.4, { type: 'triangle', vol: 0.08, delay: t }); });
      break;
    }
    case 'kotatsu': tone(60, 0.3, { vol: 0.06 }); noiseHit(0.3, { f: 200, vol: 0.05 }); break;
    case 'step': (STEP_SND[p] || STEP_SND.wood)(); break;
  }
}
/* 鳴りっぱなしの音（水・砂嵐など）。距離で音量が変わる */
function loopStart(id, kind, pos) {
  if (!AU.ctx) return; loopStop(id);
  const c = AU.ctx, g = c.createGain(); g.gain.value = 0; g.connect(AU.seBus);
  const nodes = []; let base = 0.2;
  const nz = (ft, f, q) => { const s = c.createBufferSource(); s.buffer = AU.noise; s.loop = true; const fl = c.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; fl.Q.value = q || 0.7; s.connect(fl); fl.connect(g); s.start(); nodes.push(s); };
  const os = (type, f, v) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; const gg = c.createGain(); gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(); nodes.push(o); };
  if (kind === 'water') { nz('bandpass', 1400, 0.6); nz('lowpass', 500); base = 0.22; }
  else if (kind === 'fill') { nz('bandpass', 700, 0.5); base = 0.25; }
  else if (kind === 'static') { nz('highpass', 1500); base = 0.08; }
  else if (kind === 'beep') { os('sine', 1000, 0.25); base = 0.06; }
  else if (kind === 'washer') { os('sawtooth', 52, 0.12); nz('lowpass', 300); base = 0.18; }
  else if (kind === 'hum') { os('sine', 60, 0.3); base = 0.05; }
  AU.loops.set(id, { g, nodes, pos, base });
}
function loopStop(id) {
  const L = AU.loops.get(id); if (!L) return;
  try { L.g.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.05); L.nodes.forEach((n) => { try { n.stop(AU.ctx.currentTime + 0.3); } catch (e) {} }); } catch (e) {}
  AU.loops.delete(id);
}
function loopsStopAll() { for (const id of [...AU.loops.keys()]) loopStop(id); }
function loopsUpdate(px, py, pz) {
  if (!AU.ctx) return;
  for (const L of AU.loops.values()) {
    const d = Math.hypot(L.pos.x - px, (L.pos.y - py) * 2.2, L.pos.z - pz);
    const v = L.base * Math.pow(clamp(1 - d / 9, 0, 1), 1.5);
    L.g.gain.setTargetAtTime(v, AU.ctx.currentTime, 0.1);
  }
}

/* ---------- BGM（自動作曲のループ） ---------- */
const BGM = {
  edit: { bpm: 84, ch: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], bass: [41, 40, 38, 36], drums: true },
  walk: { bpm: 64, ch: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 53, 59]], bass: [36, 33, 29, 31], drums: false },
};
function setBgm(name) { AU.bgm.track = name; }
function bgmTick() {
  const c = AU.ctx; if (!c) return;
  if (!AU.bgm.track || !SET.bgm || document.hidden) { AU.bgm.next = c.currentTime + 0.1; return; }
  const T = BGM[AU.bgm.track]; const sp = 60 / T.bpm / 4;
  if (AU.bgm.next < c.currentTime) AU.bgm.next = c.currentTime + 0.05;
  while (AU.bgm.next < c.currentTime + 0.35) { bgmStep(T, AU.bgm.step, AU.bgm.next, sp); AU.bgm.next += sp; AU.bgm.step = (AU.bgm.step + 1) % 64; }
}
function bgmStep(T, step, t, sp) {
  const bar = Math.floor(step / 16), s = step % 16, ch = T.ch[bar], B = AU.bgmBus;
  if (s === 0) ch.forEach((n) => { tone(mf(n), sp * 16, { type: 'triangle', vol: 0.022, a: 0.45, t, bus: B, lp: 900 }); tone(mf(n), sp * 16, { vol: 0.02, a: 0.6, t, bus: B, detune: 7 }); });
  if (T.drums) {
    if (s === 0 || s === 10) tone(120, 0.2, { to: 45, vol: 0.22, t, bus: B });
    if (s === 4 || s === 12) noiseHit(0.12, { ft: 'bandpass', f: 1800, vol: 0.07, t, bus: B, q: 0.9 });
    if (s % 2 === 0) noiseHit(0.03, { ft: 'highpass', f: 7000, vol: s % 4 === 2 ? 0.035 : 0.02, t, bus: B });
    if (s === 0 || s === 8 || (s === 14 && Math.random() < 0.5)) tone(mf(T.bass[bar]), sp * (s === 14 ? 2 : 6), { type: 'triangle', vol: 0.12, t, bus: B, a: 0.01 });
    if (s % 2 === 0 && Math.random() < 0.55) { const f = mf(pick(ch) + 12); tone(f, 0.7, { vol: 0.05, t, bus: B }); tone(f * 2, 0.35, { vol: 0.012, t, bus: B }); }
  } else {
    if (s === 0 || s === 8) tone(mf(T.bass[bar]), sp * 8, { type: 'triangle', vol: 0.07, t, bus: B, a: 0.05 });
    if (Math.random() < 0.12) { const f = mf(pick(ch) + 24); tone(f, 1.6, { vol: 0.04, t, bus: B }); tone(f * 2.76, 0.8, { vol: 0.01, t, bus: B }); }
  }
}

/* =========================================================
   形の計算（壁・開口・床・階段）2Dと3Dで共通
   ========================================================= */
const rectOf = (r) => ({ x: r.x, y: r.y, w: r.w, h: r.h });
const inRect = (x, y, r, m) => { m = m || 0; return x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m; };
function rectsOverlap(a, b, eps) { eps = eps || 0; return a.x < b.x + b.w - eps && b.x < a.x + a.w - eps && a.y < b.y + b.h - eps && b.y < a.y + a.h - eps; }
function subtractRect(a, b) {
  if (!rectsOverlap(a, b, 0.01)) return [a];
  const out = [], ax2 = a.x + a.w, ay2 = a.y + a.h, bx2 = b.x + b.w, by2 = b.y + b.h;
  if (b.y > a.y) out.push({ x: a.x, y: a.y, w: a.w, h: b.y - a.y });
  if (by2 < ay2) out.push({ x: a.x, y: by2, w: a.w, h: ay2 - by2 });
  const y1 = Math.max(a.y, b.y), y2 = Math.min(ay2, by2);
  if (b.x > a.x) out.push({ x: a.x, y: y1, w: b.x - a.x, h: y2 - y1 });
  if (bx2 < ax2) out.push({ x: bx2, y: y1, w: ax2 - bx2, h: y2 - y1 });
  return out.filter((r) => r.w > 0.5 && r.h > 0.5);
}
function subtractAll(rects, holes) { let cur = rects; for (const h of holes) { const n = []; for (const r of cur) n.push(...subtractRect(r, h)); cur = n; } return cur; }

/* ---------- 部屋の形（直角だけの多角形） ----------
   ふつうの四角い部屋は x,y,w,h だけ。形を変えた部屋は、外枠の左上からの相対座標を
   時計回りに並べた pts を持つ（x,y,w,h は外枠になる） */
const MIN_ROOM = 45, MIN_STEP = 10; // 部屋の最小の幅・段差の最小
const _shapeCache = new WeakMap();
const r1 = (v) => Math.round(v * 10) / 10;
function roomPts(r) { return r.pts ? r.pts.map(([x, y]) => [r.x + x, r.y + y]) : [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]]; }
/* 重なった点・まっすぐな途中の点を取り除く */
function cleanPts(P) {
  let p = P.map(([x, y]) => [r1(x), r1(y)]), again = true;
  while (again && p.length > 3) {
    again = false;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      if ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) { p.splice(i, 1); again = true; break; }
    }
  }
  return p;
}
function inPts(p, x, y) {
  let c = false;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a[0] === b[0] && (y >= a[1]) !== (y >= b[1]) && x < a[0]) c = !c; }
  return c;
}
/* 点の座標で格子に分けて、内側のマスを調べる */
function ptsGrid(p, extra) {
  const uq = (k) => [...new Set(p.map((q) => q[k]).concat(extra ? (k ? [extra.y, extra.y + extra.h] : [extra.x, extra.x + extra.w]).map(r1) : []))].sort((a, b) => a - b);
  const xs = uq(0), ys = uq(1), cell = [];
  for (let j = 0; j < ys.length - 1; j++) { cell.push([]); for (let i = 0; i < xs.length - 1; i++) cell[j].push(inPts(p, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)); }
  return { xs, ys, cell };
}
/* 内側のマスの外周を時計回りにたどる。ひと続きで穴のない形だけ返す（それ以外はnull） */
function gridOutline({ xs, ys, cell }) {
  const at = (i, j) => !!(cell[j] && cell[j][i]), next = new Map(); let n = 0, dup = false;
  const edge = (a, b, c, d) => { const k = a + ',' + b; if (next.has(k)) dup = true; next.set(k, [c, d]); n++; };
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    if (!at(i, j)) continue;
    if (!at(i, j - 1)) edge(i, j, i + 1, j);
    if (!at(i + 1, j)) edge(i + 1, j, i + 1, j + 1);
    if (!at(i, j + 1)) edge(i + 1, j + 1, i, j + 1);
    if (!at(i - 1, j)) edge(i, j + 1, i, j);
  }
  if (!n || dup) return null;
  const k0 = next.keys().next().value, out = []; let cur = k0.split(',').map(Number);
  do { out.push([xs[cur[0]], ys[cur[1]]]); cur = next.get(cur.join(',')); } while (cur && cur.join(',') !== k0 && out.length <= n);
  return out.length === n ? cleanPts(out) : null;
}
/* 部屋の形として使えるか（自分と交わらない・細すぎない） */
function shapeOk(p) {
  if (!p || p.length < 4 || p.length > 60 || p.length % 2) return false;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[0] === b[0]) === (a[1] === b[1]) || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < MIN_STEP - 0.01) return false; }
  const o = gridOutline(ptsGrid(p)); if (!o || o.length !== p.length) return false;
  const E = ptsEdges(p);
  for (const e of E) for (const f of E) {
    if (e === f || e.o !== f.o || e.inw === f.inw) continue;
    const a = Math.max(e.a, f.a), b = Math.min(e.b, f.b), gap = (f.c - e.c) * e.inw; if (b - a < 0.5) continue;
    const m = (a + b) / 2, c = (e.c + f.c) / 2, inside = e.o === 'h' ? inPts(p, m, c) : inPts(p, c, m);
    if (gap > 0 && gap < MIN_ROOM - 0.01 && inside) return false;
    if (gap < 0 && gap > -20 && !inside) return false; // 外側のすき間が細すぎる
  }
  return true;
}
/* 形に四角を足す（add=true）・くり抜く（false） */
function polyRect(p, R, add) {
  const G = ptsGrid(p, R);
  for (let j = 0; j < G.ys.length - 1; j++) for (let i = 0; i < G.xs.length - 1; i++) { const x = (G.xs[i] + G.xs[i + 1]) / 2, y = (G.ys[j] + G.ys[j + 1]) / 2; if (x > R.x && x < R.x + R.w && y > R.y && y < R.y + R.h) G.cell[j][i] = add; }
  const o = gridOutline(G); return shapeOk(o) ? o : null;
}
/* 形を部屋にセットする（四角に戻ったら pts は消す） */
function setShape(r, P) {
  const p = cleanPts(P), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  r.x = Math.min(...xs); r.y = Math.min(...ys); r.w = r1(Math.max(...xs) - r.x); r.h = r1(Math.max(...ys) - r.y);
  if (p.length === 4) delete r.pts; else r.pts = p.map(([x, y]) => [r1(x - r.x), r1(y - r.y)]);
}
/* 形の情報（重ならない四角に分けたもの・一番広い四角・面積）。計算は形が変わった時だけ */
function shapeInfo(r) {
  let S = _shapeCache.get(r.pts); if (S) return S;
  const { xs, ys, cell } = ptsGrid(r.pts), rects = [], open = new Map(); let area = 0, main = null, best = -1;
  for (let j = 0; j < ys.length - 1; j++) {
    const row = new Map();
    for (let i = 0; i < xs.length - 1; i++) {
      if (!cell[j][i]) continue; let k = i; while (k + 1 < xs.length - 1 && cell[j][k + 1]) k++;
      const key = i + '-' + k, h = ys[j + 1] - ys[j], prev = open.get(key);
      if (prev) { prev.h += h; row.set(key, prev); } else { const q = { x: xs[i], y: ys[j], w: xs[k + 1] - xs[i], h }; rects.push(q); row.set(key, q); }
      area += (xs[k + 1] - xs[i]) * h; i = k;
    }
    open.clear(); row.forEach((v, k) => open.set(k, v));
  }
  for (let j0 = 0; j0 < ys.length - 1; j0++) for (let i0 = 0; i0 < xs.length - 1; i0++) {
    let lim = xs.length - 1;
    for (let j = j0; j < ys.length - 1; j++) {
      let i = i0; while (i < lim && cell[j][i]) i++; lim = i; if (lim <= i0) break;
      const w = xs[lim] - xs[i0], h = ys[j + 1] - ys[j0]; if (w * h > best) { best = w * h; main = { x: xs[i0], y: ys[j0], w, h }; }
    }
  }
  S = { rects, main, area }; _shapeCache.set(r.pts, S); return S;
}
const roomRects = (r) => (r.pts ? shapeInfo(r).rects.map((q) => ({ x: r.x + q.x, y: r.y + q.y, w: q.w, h: q.h })) : [rectOf(r)]);
const roomArea = (r) => (r.pts ? shapeInfo(r).area : r.w * r.h);
/* 部屋の中で一番広い四角（名前の表示や、3Dで立つ位置に使う） */
function roomMain(r) { if (!r.pts) return rectOf(r); const m = shapeInfo(r).main; return { x: r.x + m.x, y: r.y + m.y, w: m.w, h: m.h }; }
function inRoom(r, x, y) { return x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h && (!r.pts || inPts(r.pts, x - r.x, y - r.y)); }
/* 四角Rが、壁の内側にすっぽり入っているか */
function rectInRoom(r, R, m) {
  const q = { x: R.x - m, y: R.y - m, w: R.w + m * 2, h: R.h + m * 2 };
  if (q.x < r.x || q.y < r.y || q.x + q.w > r.x + r.w || q.y + q.h > r.y + r.h) return false;
  if (!r.pts) return true;
  let a = 0; for (const s of roomRects(r)) a += Math.max(0, Math.min(q.x + q.w, s.x + s.w) - Math.max(q.x, s.x)) * Math.max(0, Math.min(q.y + q.h, s.y + s.h) - Math.max(q.y, s.y));
  return a >= q.w * q.h - 0.5;
}

/* 階段：dir=上る方向 0北 1東 2南 3西 */
function stairRect(s) { const v = s.dir % 2 === 0; const w = v ? s.w : s.l, h = v ? s.l : s.w; return { x: s.x - w / 2, y: s.y - h / 2, w, h }; }
function stairT(s, px, py) {
  const r = stairRect(s); let t;
  switch (s.dir) { case 0: t = (r.y + r.h - py) / r.h; break; case 2: t = (py - r.y) / r.h; break; case 1: t = (px - r.x) / r.w; break; default: t = (r.x + r.w - px) / r.w; }
  return clamp(t, 0, 1);
}

function roomAt(fi, x, y, pred) {
  const R = plan.floors[fi].rooms;
  for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; if (inRoom(r, x, y) && (!pred || pred(r))) return r; }
  return null;
}
function wallKind(A, B) {
  if (!A && !B) return 'none';
  if (A && B && A === B) return 'none';
  const ta = A ? A.type : null, tb = B ? B.type : null;
  const oa = ta && isOpenT(ta), ob = tb && isOpenT(tb);
  if (A && B) {
    if (!oa && !ob) return 'full';
    if (oa && ob) return ta === tb ? 'none' : 'rail';
    const open = oa ? ta : tb, solid = oa ? tb : ta;
    if (open === 'void' && isHallT(solid)) return 'rail';
    return 'full';
  }
  return isOpenT(ta || tb) ? 'rail' : 'full';
}
/* 窓の幅いっぱいに普通の壁があるか（手すりや壁のない場所はfalse） */
function winOnWall(fi, w) {
  return [-w.w / 2 + 2, 0, w.w / 2 - 2].every((d) => {
    const al = lineAlong(w) + d, c = lineCoord(w);
    const A = w.o === 'h' ? roomAt(fi, al, c - 1) : roomAt(fi, c - 1, al);
    const B = w.o === 'h' ? roomAt(fi, al, c + 1) : roomAt(fi, c + 1, al);
    return wallKind(A, B) === 'full';
  });
}
/* ドアの場所に壁の線があるか（部屋の形を変えて壁がなくなった場所はfalse） */
function doorOnWall(fi, d) {
  const al = lineAlong(d), c = lineCoord(d);
  return (d.o === 'h' ? wallKind(roomAt(fi, al, c - 1), roomAt(fi, al, c + 1)) : wallKind(roomAt(fi, c - 1, al), roomAt(fi, c + 1, al))) !== 'none';
}
function lineCoord(it) { return it.o === 'h' ? it.y : it.x; }
function lineAlong(it) { return it.o === 'h' ? it.x : it.y; }

/* 壁の計算：部屋の辺から壁を作り、ドアや窓の分だけ穴をあける */
function computeWalls(fi) {
  const F = plan.floors[fi];
  const groups = new Map();
  const add = (o, c, a, b) => { c = Math.round(c * 2) / 2; const k = o + c; let g = groups.get(k); if (!g) { g = { o, c, iv: [] }; groups.set(k, g); } g.iv.push([Math.min(a, b), Math.max(a, b)]); };
  for (const r of F.rooms) for (const e of roomEdges(r)) add(e.o, e.c, e.a, e.b);
  const pieces = [], lines = [];
  for (const g of groups.values()) {
    const pts = [...new Set(g.iv.flat().map((v) => Math.round(v * 2) / 2))].sort((p, q) => p - q);
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1]; if (b - a < 0.5) continue; const m = (a + b) / 2;
      if (!g.iv.some(([p, q]) => p <= m && q >= m)) continue;
      const A = g.o === 'h' ? roomAt(fi, m, g.c - 1) : roomAt(fi, g.c - 1, m);
      const B = g.o === 'h' ? roomAt(fi, m, g.c + 1) : roomAt(fi, g.c + 1, m);
      const kind = wallKind(A, B);
      const last = segs[segs.length - 1];
      if (last && Math.abs(last.b - a) < 0.6 && last.A === A && last.B === B && last.kind === kind) last.b = b;
      else segs.push({ a, b, A, B, kind });
    }
    let ln = null;
    for (const s of segs) { if (s.kind === 'none') { ln = null; continue; } if (ln && Math.abs(ln.b - s.a) < 0.6) ln.b = s.b; else { ln = { o: g.o, c: g.c, a: s.a, b: s.b }; lines.push(ln); } }
    const ops = [];
    for (const d of F.doors) if (d.o === g.o && Math.abs(lineCoord(d) - g.c) < 1) { const p = lineAlong(d); ops.push({ a: p - d.w / 2, b: p + d.w / 2, y0: 0, y1: d.k === 'open' ? 9999 : DOOR_H + (d.k === 'glass' ? 10 : 0), door: d }); }
    for (const w of F.windows) if (w.o === g.o && Math.abs(lineCoord(w) - g.c) < 1 && winOnWall(fi, w)) { const p = lineAlong(w); ops.push({ a: p - w.w / 2, b: p + w.w / 2, y0: w.sill, y1: w.sill + w.h, win: w }); }
    for (const s of segs) {
      if (s.kind === 'none') continue;
      const H = s.kind === 'rail' ? RAIL_H : FH;
      const cuts = [s.a, s.b];
      for (const o of ops) if (o.b > s.a && o.a < s.b) cuts.push(clamp(o.a, s.a, s.b), clamp(o.b, s.a, s.b));
      const cs = [...new Set(cuts)].sort((p, q) => p - q);
      for (let i = 0; i < cs.length - 1; i++) {
        const a = cs[i], b = cs[i + 1]; if (b - a < 0.5) continue; const m = (a + b) / 2;
        const op = ops.find((o) => o.a < m && o.b > m);
        const goesOn = (at, key) => segs.some((o) => o !== s && o.kind === s.kind && Math.abs(o[key] - at) < 0.6);
        const e0 = Math.abs(a - s.a) < 0.1 && !goesOn(s.a, 'b') ? WALL_T / 2 : 0, e1 = Math.abs(b - s.b) < 0.1 && !goesOn(s.b, 'a') ? WALL_T / 2 : 0;
        const mk = (y0, y1) => { if (y1 - y0 > 0.5) pieces.push({ o: g.o, c: g.c, a: a - e0, b: b + e1, y0, y1, A: s.A, B: s.B, kind: s.kind, op: !!op }); };
        if (!op) mk(0, H); else { mk(0, Math.min(op.y0, H)); mk(Math.max(op.y1, 0), H); }
      }
    }
  }
  return { pieces, lines };
}

/* 一番近い壁の線を探す */
function nearestLine(fi, x, y, maxD) {
  const { lines } = computeWalls(fi);
  let best = null, bd = maxD;
  for (const l of lines) {
    const along = l.o === 'h' ? x : y, perp = l.o === 'h' ? y : x;
    if (along < l.a - 5 || along > l.b + 5) continue;
    const d = Math.abs(perp - l.c);
    if (d < bd) { bd = d; best = { line: l, along: clamp(along, l.a, l.b), side: perp < l.c ? -1 : 1, dist: d }; }
  }
  return best;
}

/* 床のある範囲（下の階の階段の穴を除く） */
function floorRects(fi) {
  const F = plan.floors[fi]; const holes = fi > 0 ? plan.floors[fi - 1].stairs.map(stairRect) : [];
  const out = [];
  for (const r of F.rooms) { if (ROOM_TYPES[r.type].noFloor) continue; subtractAll(roomRects(r), holes).forEach((q) => out.push(Object.assign(q, { room: r }))); }
  return out;
}
function ceilRects(fi) {
  const F = plan.floors[fi]; const up = fi + 1 < plan.floorCount ? plan.floors[fi + 1] : null;
  const holes = F.stairs.map(stairRect).concat(up ? up.rooms.filter((r) => r.type === 'void').flatMap(roomRects) : []);
  const out = [];
  for (const r of F.rooms) { if (ROOM_TYPES[r.type].outdoor) continue; subtractAll(roomRects(r), holes).forEach((q) => out.push(Object.assign(q, { room: r }))); }
  return out;
}
function roofRects(fi) {
  const F = plan.floors[fi]; const up = fi + 1 < plan.floorCount ? plan.floors[fi + 1].rooms.flatMap(roomRects) : [];
  const out = [];
  for (const r of F.rooms) { if (ROOM_TYPES[r.type].outdoor) continue; subtractAll(roomRects(r), up).forEach((q) => out.push(q)); }
  return out;
}

/* 部屋の辺（inward=部屋の内側の向き） */
function roomEdges(r) {
  if (r.pts) return ptsEdges(roomPts(r));
  return [
    { o: 'h', c: r.y, a: r.x, b: r.x + r.w, inw: 1, s: 'n' },
    { o: 'h', c: r.y + r.h, a: r.x, b: r.x + r.w, inw: -1, s: 's' },
    { o: 'v', c: r.x, a: r.y, b: r.y + r.h, inw: 1, s: 'w' },
    { o: 'v', c: r.x + r.w, a: r.y, b: r.y + r.h, inw: -1, s: 'e' },
  ];
}
/* 時計回りの点の並びから辺を作る（i=何番目の辺か） */
function ptsEdges(p) {
  return p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    if (a[1] === b[1]) { const inw = b[0] > a[0] ? 1 : -1; return { o: 'h', c: a[1], a: Math.min(a[0], b[0]), b: Math.max(a[0], b[0]), inw, s: inw > 0 ? 'n' : 's', i }; }
    const inw = b[1] > a[1] ? -1 : 1; return { o: 'v', c: a[0], a: Math.min(a[1], b[1]), b: Math.max(a[1], b[1]), inw, s: inw > 0 ? 'w' : 'e', i };
  });
}
function doorEdge(d, r) { const along = lineAlong(d); return roomEdges(r).find((e) => e.o === d.o && Math.abs(e.c - lineCoord(d)) < 1 && along > e.a && along < e.b) || null; }
const rotFacing = (o, inw) => (o === 'h' ? (inw > 0 ? 0 : 2) : (inw > 0 ? 1 : 3));
/* 壁掛け家具の位置（壁の面にくっつける） */
function wallItemPos(o, c, along, inw, t) {
  const off = WALL_T / 2 + FURN[t].d / 2 + 0.5;
  return o === 'h' ? { x: along, y: c + inw * off, r: rotFacing(o, inw) } : { x: c + inw * off, y: along, r: rotFacing(o, inw) };
}
/* 角の壁に食い込まないように、壁に沿った位置を内側へ寄せる */
function awayFromCorner(fi, o, c, along, inw, t) {
  let r = null;
  for (const d of [0, 3, -3]) { r = o === 'h' ? roomAt(fi, along + d, c + inw * 3) : roomAt(fi, c + inw * 3, along + d); if (r) break; }
  if (!r) return along;
  const e = roomEdges(r).find((q) => q.o === o && q.inw === inw && Math.abs(q.c - c) < 2 && along >= q.a - 4 && along <= q.b + 4); if (!e) return along;
  const m = WALL_T / 2 + FURN[t].w / 2 + 1;
  return e.b - e.a < m * 2 ? along : clamp(along, e.a + m, e.b - m);
}
/* 壁の開口（ドア・窓）と重なっていないか */
function wallSpotFree(fi, o, c, along, half, y0, y1) {
  const F = plan.floors[fi];
  for (const d of F.doors) if (d.o === o && Math.abs(lineCoord(d) - c) < WALL_T && Math.abs(lineAlong(d) - along) < d.w / 2 + half + 4) return false;
  for (const w of F.windows) if (w.o === o && Math.abs(lineCoord(w) - c) < WALL_T && Math.abs(lineAlong(w) - along) < w.w / 2 + half + 4 && y1 > w.sill - 5 && y0 < w.sill + w.h + 5) return false;
  for (const f of F.furn) { const D = FURN[f.t]; if (D.p !== 'wall') continue; const fo = f.r % 2 === 0 ? 'h' : 'v'; if (fo !== o) continue; const fa = o === 'h' ? f.x : f.y, fc = o === 'h' ? f.y : f.x; if (Math.abs(fc - c) < WALL_T + 10 && Math.abs(fa - along) < D.w / 2 + half + 2 && y1 > f.e && y0 < f.e + D.h) return false; }
  return true;
}

/* 天井照明をつけたら、その部屋の壁にスイッチを自動でセット */
function autoSwitch(fi, f) {
  if (FURN[f.t].p !== 'ceil') return null;
  const F = plan.floors[fi]; const room = roomAt(fi, f.x, f.y); if (!room) return null;
  let sw = F.furn.find((o) => o.t === 'switch' && inRect(o.x, o.y, room, 12) && roomAt(fi, o.x, o.y) === room);
  if (!sw) sw = makeSwitchFor(fi, room);
  if (sw) f.sw = sw.id;
  return sw;
}
function makeSwitchFor(fi, room) {
  const F = plan.floors[fi]; const tries = [];
  for (const d of F.doors) { const e = doorEdge(d, room); if (!e) continue; const al = lineAlong(d); for (const sg of [1, -1]) tries.push({ e, along: al + sg * (d.w / 2 + 16) }); }
  for (const e of roomEdges(room)) for (const k of [0.15, 0.5, 0.85]) tries.push({ e, along: e.a + (e.b - e.a) * k });
  const hidden = (sw) => F.furn.some((f) => FURN[f.t].p === 'floor' && !FURN[f.t].rug && f.e + FURN[f.t].h > 110 && rectsOverlap(padRect(f), furnRect(sw), -1.5));
  for (const [t, strict] of tries.map((t) => [t, true]).concat(tries.map((t) => [t, false]))) { // 空いている場所がなければ重なりを許す
    const { e, along } = t; if (along < e.a + 12 || along > e.b - 12) continue;
    const kind = (() => { const a = e.o === 'h' ? roomAt(fi, along, e.c - 1) : roomAt(fi, e.c - 1, along); const b = e.o === 'h' ? roomAt(fi, along, e.c + 1) : roomAt(fi, e.c + 1, along); return wallKind(a, b); })();
    if (kind !== 'full') continue;
    if (!wallSpotFree(fi, e.o, e.c, along, 5, 110, 130)) continue;
    const p = wallItemPos(e.o, e.c, along, e.inw, 'switch');
    const sw = mkFurn('switch', p.x, p.y, p.r); if (strict && hidden(sw)) continue;
    F.furn.push(sw); return sw;
  }
  return null;
}
function switchLights(fi, sw) { return plan.floors[fi].furn.filter((f) => f.sw === sw.id); }
function findFurnFloor(id) { for (let fi = 0; fi < 3; fi++) { const f = plan.floors[fi].furn.find((o) => o.id === id); if (f) return { fi, f }; } return null; }

/* 机などの上に置くときの高さ */
function surfaceHeightAt(fi, x, y, exceptId) {
  let h = 0;
  for (const f of plan.floors[fi].furn) { if (f.id === exceptId || !FURN[f.t].srf) continue; if (inRect(x, y, furnRect(f), -2)) h = Math.max(h, f.e + FURN[f.t].h); }
  return h;
}

/* 床に置いた家具同士・ドアの動く範囲と重なるか（自動配置用） */
function doorZones(fi, room) {
  const z = [];
  for (const d of plan.floors[fi].doors) {
    const e = doorEdge(d, room); if (!e) continue;
    const al = lineAlong(d), depth = d.k === 'swing' ? d.w + 10 : 70;
    if (d.o === 'h') z.push({ x: al - d.w / 2 - 5, y: e.inw > 0 ? e.c : e.c - depth, w: d.w + 10, h: depth });
    else z.push({ x: e.inw > 0 ? e.c : e.c - depth, y: al - d.w / 2 - 5, w: depth, h: d.w + 10 });
  }
  return z;
}
function furnFits(fi, room, f, opt) {
  opt = opt || {};
  const D = FURN[f.t]; const R = padRect(f);
  if (!rectInRoom(room, R, WALL_T / 2 - 0.5)) return false;
  if (D.p === 'ceil' || D.p === 'wall') return true;
  const F = plan.floors[fi];
  if (!D.rug) {
    for (const o of F.furn) { const OD = FURN[o.t]; if (o.id === f.id || OD.rug || OD.p !== 'floor' && OD.p !== 'surface') continue; if (OD.p === 'surface' && o.e > 0) continue; if (rectsOverlap(R, padRect(o), -1)) return false; } // 1cm以上すき間をあける
    if (!opt.ignoreDoors) for (const z of doorZones(fi, room)) if (rectsOverlap(R, z, 1)) return false;
  }
  for (const s of F.stairs) if (rectsOverlap(R, stairRect(s), 1)) return false;
  if (fi > 0) for (const s of plan.floors[fi - 1].stairs) if (rectsOverlap(R, stairRect(s), 1)) return false;
  for (const w of F.windows) { if (D.nocol || D.h < 5 || (w.sill > 40 && D.h + f.e < w.sill + 15)) continue; const ww = w.o === 'h' ? { x: w.x - w.w / 2, y: w.y - 40, w: w.w, h: 80 } : { x: w.x - 40, y: w.y - w.w / 2, w: 80, h: w.w }; if (rectsOverlap(R, ww, 1)) return false; }
  return true;
}
/* 部屋の壁ぞい・中央などに置く候補を作る */
function wallCands(area, t, side, mode) {
  const d = FURN[t], ins = WALL_T / 2 + 1, out = [], [px, pz] = d.pad || [0, 0];
  const sides = side === 'any' ? shuffle(['n', 's', 'e', 'w']) : Array.isArray(side) ? side : [side];
  for (const s of sides) {
    const r = { n: 0, w: 1, s: 2, e: 3 }[s];
    const horiz = s === 'n' || s === 's';
    const len = horiz ? area.w : area.h, half = d.w / 2 + px;
    const lo = (horiz ? area.x : area.y) + ins + half, hi = (horiz ? area.x + area.w : area.y + area.h) - ins - half;
    if (hi < lo) continue;
    const list = [];
    if (mode === 'corner') { for (let k = 0; k <= 8; k++) { list.push(lo + k * 10, hi - k * 10); } }
    else { const mid = (lo + hi) / 2; list.push(mid); for (let k = 1; k <= 30; k++) { list.push(mid - k * 10, mid + k * 10); } }
    for (const v of list) {
      if (v < lo - 0.1 || v > hi + 0.1) continue;
      const back = ins + d.d / 2 + pz;
      if (s === 'n') out.push({ x: v, y: area.y + back, r });
      if (s === 's') out.push({ x: v, y: area.y + area.h - back, r });
      if (s === 'w') out.push({ x: area.x + back, y: v, r });
      if (s === 'e') out.push({ x: area.x + area.w - back, y: v, r });
    }
    void len;
  }
  return out;
}
function tryPlace(fi, room, t, cands, extra, opt) {
  const F = plan.floors[fi];
  for (const c of cands) {
    const f = mkFurn(t, Math.round(c.x), Math.round(c.y), c.r, extra);
    if (furnFits(fi, room, f, opt)) { F.furn.push(f); return f; }
  }
  return null;
}

/* =========================================================
   図面エディタ（2D）描画
   ========================================================= */
const ED = {
  fi: 0, tool: 'select', roomType: 'western', doorKind: 'swing', winKind: 'normal', furnType: 'sofa3', furnCat: '座る', rot: 0,
  view: { x: 450, y: 400, s: 0.6 }, sel: null, act: null, ptrs: new Map(), pinch: null, hover: null,
  dirty: true, cw: 300, ch: 300, dpr: 1, cv: null, ctx: null, spaceHeld: false, active: false,
};
const w2s = (x, y) => [(x - ED.view.x) * ED.view.s + ED.cw / 2, (y - ED.view.y) * ED.view.s + ED.ch / 2];
const s2w = (sx, sy) => [(sx - ED.cw / 2) / ED.view.s + ED.view.x, (sy - ED.ch / 2) / ED.view.s + ED.view.y];
const edF = () => plan.floors[ED.fi];

function edResize() {
  const wrap = $('canvasWrap'); if (!wrap || !ED.cv) return;
  const r = wrap.getBoundingClientRect();
  ED.cw = Math.max(50, r.width); ED.ch = Math.max(50, r.height); ED.dpr = Math.min(window.devicePixelRatio || 1, 2);
  ED.cv.width = Math.round(ED.cw * ED.dpr); ED.cv.height = Math.round(ED.ch * ED.dpr);
  ED.cv.style.width = ED.cw + 'px'; ED.cv.style.height = ED.ch + 'px';
  ED.dirty = true;
}
function fitView() {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); }
  if (!isFinite(x0)) { x0 = 0; y0 = 0; x1 = 910; y1 = 910; }
  ED.view.x = (x0 + x1) / 2; ED.view.y = (y0 + y1) / 2;
  ED.view.s = clamp(Math.min(ED.cw / (x1 - x0 + 220), ED.ch / (y1 - y0 + 220)), 0.05, 4);
  ED.dirty = true;
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function rrect(c, x, y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* 部屋の形の線を引く（strokeやclipの前に呼ぶ） */
function roomPath(c, r) { c.beginPath(); roomPts(r).forEach(([x, y], i) => { const [sx, sy] = w2s(x, y); if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }); c.closePath(); }
function edRender() {
  const c = ED.ctx; if (!c) return;
  ED.dirty = false;
  c.setTransform(ED.dpr, 0, 0, ED.dpr, 0, 0);
  c.fillStyle = '#f2f0ea'; c.fillRect(0, 0, ED.cw, ED.ch); c.lineJoin = 'round';
  const s = ED.view.s;
  if (SET.grid) drawGrid(c, s);
  const F = edF();
  if (ED.fi > 0 && SET.ghost) {
    c.save(); c.setLineDash([6, 5]); c.strokeStyle = 'rgba(90,100,120,.45)'; c.lineWidth = 1.2;
    for (const r of plan.floors[ED.fi - 1].rooms) { roomPath(c, r); c.stroke(); }
    c.restore();
  }
  for (const r of F.rooms) drawRoomFill(c, r, s);
  if (ED.fi > 0) for (const st of plan.floors[ED.fi - 1].stairs) {
    const R = stairRect(st); const [x, y] = w2s(R.x, R.y);
    c.save(); c.fillStyle = 'rgba(40,50,70,.18)'; c.fillRect(x, y, R.w * s, R.h * s);
    c.setLineDash([5, 4]); c.strokeStyle = '#46506a'; c.lineWidth = 1.5; c.strokeRect(x, y, R.w * s, R.h * s); c.restore();
    if (s > 0.25) { c.fillStyle = '#46506a'; c.font = `${Math.max(9, 11 * Math.min(1.4, s * 1.6))}px sans-serif`; c.textAlign = 'center'; c.fillText('階段の穴', x + R.w * s / 2, y + R.h * s / 2); }
  }
  F.furn.filter((f) => FURN[f.t].rug).forEach((f) => drawFurnTop(c, f));
  for (const st of F.stairs) drawStairs(c, st, s);
  const { pieces } = computeWalls(ED.fi);
  for (const p of pieces) {
    if (p.y0 > 0.5) continue;
    const full = p.kind === 'full' && p.y1 > 150;
    c.fillStyle = p.kind === 'rail' ? '#8b97a6' : full ? '#2b2f36' : '#6b7480';
    const t = (p.kind === 'rail' ? WALL_T * 0.6 : WALL_T) * s, tt = Math.max(full ? 2.5 : 1.5, t);
    if (p.o === 'h') { const [x0, y0] = w2s(p.a, p.c); c.fillRect(x0, y0 - tt / 2, (p.b - p.a) * s, tt); }
    else { const [x0, y0] = w2s(p.c, p.a); c.fillRect(x0 - tt / 2, y0, tt, (p.b - p.a) * s); }
  }
  for (const w of F.windows) { c.globalAlpha = winOnWall(ED.fi, w) ? 1 : 0.3; drawWindow(c, w, s); } c.globalAlpha = 1; // 3Dに出ない窓は薄く
  for (const d of F.doors) { c.globalAlpha = doorOnWall(ED.fi, d) ? 1 : 0.3; drawDoor(c, d, s); } c.globalAlpha = 1;
  const order = { floor: 0, surface: 1, wall: 2, ceil: 3 };
  F.furn.filter((f) => !FURN[f.t].rug).sort((a, b) => order[FURN[a.t].p] - order[FURN[b.t].p] || a.e - b.e).forEach((f) => drawFurnTop(c, f));
  for (const r of F.rooms) drawRoomLabel(c, r, s);
  drawSelection(c, s);
  drawPreview(c, s);
  drawScaleBar(c, s);
}
function drawGrid(c, s) {
  const [wx0, wy0] = s2w(0, 0), [wx1, wy1] = s2w(ED.cw, ED.ch);
  const draw = (step, col, lw) => {
    if (step * s < 6) return;
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
    for (let x = Math.floor(wx0 / step) * step; x <= wx1; x += step) { const sx = Math.round((x - ED.view.x) * s + ED.cw / 2) + 0.5; c.moveTo(sx, 0); c.lineTo(sx, ED.ch); }
    for (let y = Math.floor(wy0 / step) * step; y <= wy1; y += step) { const sy = Math.round((y - ED.view.y) * s + ED.ch / 2) + 0.5; c.moveTo(0, sy); c.lineTo(ED.cw, sy); }
    c.stroke();
  };
  draw(MOD / 2, '#e8e4dc', 1); draw(MOD, '#dcd6cb', 1); draw(MOD * 5, '#c9c1b3', 1);
}
function drawRoomFill(c, r, s) {
  const T = ROOM_TYPES[r.type]; const [x, y] = w2s(r.x, r.y); const w = r.w * s, h = r.h * s;
  c.save(); roomPath(c, r); c.clip();
  c.fillStyle = T.c2; c.fillRect(x, y, w, h);
  c.globalAlpha = 0.35; c.fillStyle = r.fc; c.fillRect(x, y, w, h); c.globalAlpha = 1;
  if (r.type === 'void') { c.strokeStyle = 'rgba(120,130,150,.5)'; c.lineWidth = 1; c.beginPath(); for (let k = -h; k < w; k += 12) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); }
  else if (T.floor === 'tatami' && s > 0.15) {
    c.strokeStyle = 'rgba(90,90,40,.35)'; c.lineWidth = 1; c.beginPath();
    for (let yy = r.y; yy < r.y + r.h; yy += MOD) { const sy = (yy - ED.view.y) * s + ED.ch / 2; c.moveTo(x, sy); c.lineTo(x + w, sy); }
    for (let xx = r.x; xx < r.x + r.w; xx += MOD * 2) { const sx = (xx - ED.view.x) * s + ED.cw / 2; c.moveTo(sx, y); c.lineTo(sx, y + h); }
    c.stroke();
  } else if ((T.floor === 'tile' || T.floor === 'stone') && s > 0.3) {
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); const st = T.floor === 'tile' ? 30 : 45;
    for (let yy = r.y; yy < r.y + r.h; yy += st) { const sy = (yy - ED.view.y) * s + ED.ch / 2; c.moveTo(x, sy); c.lineTo(x + w, sy); }
    for (let xx = r.x; xx < r.x + r.w; xx += st) { const sx = (xx - ED.view.x) * s + ED.cw / 2; c.moveTo(sx, y); c.lineTo(sx, y + h); }
    c.stroke();
  } else if ((T.floor === 'wood' || T.floor === 'deck') && s > 0.3) {
    c.strokeStyle = 'rgba(120,80,40,.12)'; c.lineWidth = 1; c.beginPath(); const st = T.floor === 'deck' ? 14 : 12;
    for (let yy = r.y; yy < r.y + r.h; yy += st) { const sy = (yy - ED.view.y) * s + ED.ch / 2; c.moveTo(x, sy); c.lineTo(x + w, sy); }
    c.stroke();
  }
  c.restore();
  if (T.outdoor) { c.save(); c.setLineDash([4, 4]); c.strokeStyle = '#7c8794'; roomPath(c, r); c.stroke(); c.restore(); }
}
function drawRoomLabel(c, r, s) {
  const M = roomMain(r); const [x, y] = w2s(M.x + M.w / 2, M.y + M.h / 2); const w = M.w * s, h = M.h * s;
  if (w < 26 || h < 16 || r.name === ' ') return;
  const fs = clamp(Math.min(w, h) * 0.16, 9, 16);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `bold ${fs}px "Hiragino Sans","Noto Sans JP",sans-serif`;
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.fillStyle = '#3a3f4a';
  const nm = roomName(r); c.strokeText(nm, x, y - fs * 0.45); c.fillText(nm, x, y - fs * 0.45);
  if (r.type !== 'void' && h > fs * 2.6) {
    c.font = `${fs * 0.78}px sans-serif`; const A = roomArea(r), t = tatami(A, 1); const txt = (t >= 1 ? t.toFixed(1) + '畳 / ' : '') + (A / 10000).toFixed(1) + '㎡';
    c.strokeText(txt, x, y + fs * 0.65); c.fillStyle = '#6a7080'; c.fillText(txt, x, y + fs * 0.65);
  }
  c.textBaseline = 'alphabetic';
}
function drawStairs(c, st, s) {
  const R = stairRect(st); const [x, y] = w2s(R.x, R.y); const w = R.w * s, h = R.h * s;
  c.fillStyle = '#e9dcc6'; c.fillRect(x, y, w, h); c.strokeStyle = '#7c6a52'; c.lineWidth = 1.2; c.strokeRect(x, y, w, h);
  const n = 15; c.beginPath();
  for (let i = 1; i < n; i++) { if (st.dir % 2 === 0) { const yy = y + (h * i) / n; c.moveTo(x, yy); c.lineTo(x + w, yy); } else { const xx = x + (w * i) / n; c.moveTo(xx, y); c.lineTo(xx, y + h); } }
  c.strokeStyle = 'rgba(124,106,82,.6)'; c.lineWidth = 1; c.stroke();
  const cx = x + w / 2, cy = y + h / 2, L = (st.dir % 2 === 0 ? h : w) * 0.36; const dx = [0, 1, 0, -1][st.dir], dy = [-1, 0, 1, 0][st.dir];
  c.strokeStyle = '#c0392b'; c.fillStyle = '#c0392b'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx - dx * L, cy - dy * L); c.lineTo(cx + dx * L, cy + dy * L); c.stroke();
  c.beginPath(); c.arc(cx - dx * L, cy - dy * L, 3, 0, 7); c.fill();
  const ax = cx + dx * L, ay = cy + dy * L, a = 7;
  c.beginPath(); c.moveTo(ax + dx * a, ay + dy * a); c.lineTo(ax - dy * a * 0.7, ay + dx * a * 0.7); c.lineTo(ax + dy * a * 0.7, ay - dx * a * 0.7); c.closePath(); c.fill();
  if (s > 0.3) { c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText('上', cx + dy * 12 + dx * 0, cy - dx * 12); }
}
/* ドア・窓：線の上の位置をローカル座標に */
function lineXform(c, it) { const [x, y] = w2s(it.x, it.y); c.translate(x, y); if (it.o === 'v') c.rotate(Math.PI / 2); }
function drawWindow(c, w, s) {
  c.save(); lineXform(c, w);
  const L = w.w * s, T = Math.max(4, WALL_T * s);
  c.fillStyle = '#ffffff'; c.fillRect(-L / 2, -T / 2, L, T);
  c.strokeStyle = '#3d8fd1'; c.lineWidth = 1.2; c.strokeRect(-L / 2, -T / 2, L, T);
  c.beginPath(); c.moveTo(-L / 2, 0); c.lineTo(L / 2, 0); c.stroke();
  if (w.sill < 40) { c.beginPath(); c.moveTo(-L / 2, -T / 4); c.lineTo(0, -T / 4); c.moveTo(0, T / 4); c.lineTo(L / 2, T / 4); c.stroke(); }
  c.restore();
}
function drawDoor(c, d, s) {
  c.save(); lineXform(c, d);
  const L = d.w * s, T = Math.max(4, WALL_T * s);
  c.fillStyle = '#f2f0ea'; c.fillRect(-L / 2, -T / 2 - 0.5, L, T + 1);
  const hs = d.hinge ? 1 : -1;
  // 縦向き(v)は回転しているので、sideの向きを合わせる
  let ss = d.side ? 1 : -1; if (d.o === 'v') ss = -ss;
  c.strokeStyle = '#5a4632'; c.lineWidth = 1.6;
  if (d.k === 'swing') {
    const px = hs * L / 2; c.beginPath(); c.moveTo(px, 0); c.lineTo(px, ss * L); c.stroke();
    c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath();
    const a0 = ss > 0 ? Math.PI / 2 : -Math.PI / 2, a1 = hs > 0 ? Math.PI : 0;
    let dl = a0 - a1; while (dl > Math.PI) dl -= Math.PI * 2; while (dl <= -Math.PI) dl += Math.PI * 2;
    c.arc(px, 0, L, a1, a1 + dl, dl < 0); c.stroke(); c.setLineDash([]);
    c.fillStyle = d.c; c.strokeStyle = '#5a4632'; c.lineWidth = 1; c.fillRect(px - 2, 0, 4, ss * L); c.strokeRect(px - 2, 0, 4, ss * L);
  } else if (d.k === 'slide') {
    c.fillStyle = d.c; const o = ss * (T / 2 + 2.5);
    c.fillRect(-L / 2, o - 2.5, L, 5); c.strokeRect(-L / 2, o - 2.5, L, 5);
    c.beginPath(); c.moveTo(-hs * L * 0.3, o + ss * 7); c.lineTo(hs * L * 0.3, o + ss * 7); c.stroke();
  } else if (d.k === 'slide2' || d.k === 'glass') {
    c.fillStyle = d.k === 'glass' ? '#cfe7f7' : d.c;
    c.fillRect(-L / 2, -T / 4 - 2, L / 2 + 3, 4); c.strokeRect(-L / 2, -T / 4 - 2, L / 2 + 3, 4);
    c.fillRect(-3, T / 4 - 2, L / 2 + 3, 4); c.strokeRect(-3, T / 4 - 2, L / 2 + 3, 4);
  } else {
    c.setLineDash([4, 3]); c.strokeStyle = '#9a8a74'; c.lineWidth = 1; c.beginPath(); c.moveTo(-L / 2, 0); c.lineTo(L / 2, 0); c.stroke();
  }
  c.restore();
}
/* 家具の上から見た絵 */
function drawFurnTop(c, f, ghost) {
  const D = FURN[f.t]; if (!D) return; const s = ED.view.s; const [sx, sy] = w2s(f.x, f.y);
  const W = D.w * s, H = D.d * s, col = f.c || D.c;
  c.save(); c.translate(sx, sy); c.rotate(-f.r * Math.PI / 2);
  if (ghost) c.globalAlpha = 0.55;
  const dark = shade(col, -0.35), light = shade(col, 0.35);
  const box = (x, y, w, h, fill, r) => { rrect(c, x, y, w, h, r == null ? 2 : r); c.fillStyle = fill; c.fill(); c.strokeStyle = dark; c.lineWidth = 1; c.stroke(); };
  const t = f.t;
  if (D.p === 'ceil') {
    c.setLineDash([3, 3]); c.strokeStyle = '#d9a400'; c.fillStyle = 'rgba(255,214,90,.35)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(0, 0, Math.max(5, W / 2), 0, 7); c.fill(); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#d9a400'; c.beginPath(); c.arc(0, 0, 2.2, 0, 7); c.fill();
  } else if (D.p === 'wall') {
    box(-Math.max(W, 5) / 2, -Math.max(H, 4) / 2, Math.max(W, 5), Math.max(H, 4), t === 'switch' ? '#ffffff' : col, 1);
    if (t === 'switch') { c.fillStyle = '#d9a400'; c.fillRect(-2, -1, 4, 2); }
  } else if (t === 'rug') {
    box(-W / 2, -H / 2, W, H, col, 4); c.strokeStyle = light; c.lineWidth = Math.max(1, 4 * s); rrect(c, -W / 2 + 6 * s, -H / 2 + 6 * s, W - 12 * s, H - 12 * s, 3); c.stroke();
  } else if (t === 'sofa1' || t === 'sofa3') {
    box(-W / 2, -H / 2, W, H, col, 6); box(-W / 2 + 2, -H / 2 + 2, W - 4, 22 * s, dark, 4);
    box(-W / 2 + 1, -H / 2 + 2, 18 * s, H - 4, dark, 4); box(W / 2 - 18 * s - 1, -H / 2 + 2, 18 * s, H - 4, dark, 4);
    if (t === 'sofa3') { c.strokeStyle = dark; c.beginPath(); for (let k = 1; k < 3; k++) { const xx = -W / 2 + 18 * s + ((W - 36 * s) * k) / 3; c.moveTo(xx, -H / 2 + 24 * s); c.lineTo(xx, H / 2 - 4); } c.stroke(); }
  } else if (t === 'dchair' || t === 'ochair' || t === 'stool' || t === 'zabuton') {
    if (t === 'stool') { c.beginPath(); c.arc(0, 0, W / 2, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = dark; c.stroke(); }
    else { box(-W / 2, -H / 2, W, H, t === 'ochair' ? shade(col, 0.15) : col, t === 'zabuton' ? 6 : 4); if (t !== 'zabuton') box(-W / 2, -H / 2, W, 8 * s + 2, dark, 2); }
  } else if (t === 'bed_s' || t === 'bed_d') {
    box(-W / 2, -H / 2, W, H, col, 3); box(-W / 2 + 4 * s, -H / 2 + 8 * s, W - 8 * s, H - 12 * s, '#f6f4ef', 4);
    const pw = t === 'bed_d' ? (W - 20 * s) / 2 : W - 20 * s;
    for (let k = 0; k < (t === 'bed_d' ? 2 : 1); k++) box(-W / 2 + 10 * s + k * (pw + 4 * s), -H / 2 + 14 * s, pw - 4 * s, 34 * s, '#ffffff', 6);
    box(-W / 2 + 4 * s, -H / 2 + H * 0.42, W - 8 * s, H * 0.55, '#7d97b8', 4);
  } else if (t === 'tv') {
    box(-W / 2, -H / 2, W, H, col, 2); c.fillStyle = '#111'; c.fillRect(-W * 0.4, -H / 2 + 10 * s, W * 0.8, 6 * s);
  } else if (t === 'kitchen') {
    box(-W / 2, -H / 2, W, H, col, 2); box(-W * 0.38, -H / 2 + 12 * s, 70 * s, 40 * s, '#c9d1d8', 6);
    c.fillStyle = '#222'; rrect(c, W * 0.05, -H / 2 + 8 * s, 70 * s, 48 * s, 3); c.fill();
    c.strokeStyle = '#ff6a3d'; [[0.13, 0.3], [0.3, 0.3], [0.21, 0.7]].forEach(([a, b]) => { c.beginPath(); c.arc(-W / 2 + W * (0.5 + a * 0.6), -H / 2 + (8 + 48 * b) * s, 9 * s, 0, 7); c.stroke(); });
  } else if (t === 'toilet') {
    box(-W / 2, -H / 2, W, 20 * s, col, 3); c.beginPath(); c.ellipse(0, H * 0.12, W * 0.45, H * 0.36, 0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = dark; c.stroke();
  } else if (t === 'bathtub') {
    box(-W / 2, -H / 2, W, H, col, 6); box(-W / 2 + 8 * s, -H / 2 + 8 * s, W - 16 * s, H - 16 * s, '#a9d4ec', 12);
  } else if (t === 'washstand') {
    box(-W / 2, -H / 2, W, H, col, 3); c.beginPath(); c.ellipse(0, 4 * s, W * 0.3, H * 0.28, 0, 0, 7); c.fillStyle = '#dfe8ee'; c.fill(); c.stroke();
  } else if (t === 'washer') {
    box(-W / 2, -H / 2, W, H, col, 4); c.beginPath(); c.arc(0, 4 * s, W * 0.3, 0, 7); c.fillStyle = '#b9cbd8'; c.fill(); c.stroke();
  } else if (t === 'plant') {
    c.fillStyle = '#7a5a3a'; c.beginPath(); c.arc(0, 0, W * 0.32, 0, 7); c.fill();
    c.fillStyle = col; for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; c.beginPath(); c.ellipse(Math.cos(a) * W * 0.22, Math.sin(a) * W * 0.22, W * 0.22, W * 0.1, a, 0, 7); c.fill(); }
  } else if (t === 'floorlamp') {
    c.beginPath(); c.arc(0, 0, W / 2, 0, 7); c.fillStyle = '#f3e7c8'; c.fill(); c.strokeStyle = dark; c.stroke(); c.fillStyle = '#d9a400'; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill();
  } else if (t === 'curtain') {
    c.strokeStyle = dark; c.lineWidth = 2; c.beginPath(); for (let k = 0; k <= 20; k++) { const xx = -W / 2 + (W * k) / 20; const yy = Math.sin(k * 1.6) * H * 0.3; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
  } else if (t === 'piano') {
    box(-W / 2, -H / 2, W, H, col, 2); c.fillStyle = '#fafafa'; c.fillRect(-W / 2 + 6 * s, H / 2 - 16 * s, W - 12 * s, 14 * s);
  } else if (t === 'pc') {
    box(-W / 2, -H / 2, W, 6 * s, col, 1); box(-W * 0.35, H / 2 - 14 * s, W * 0.7, 12 * s, '#d8dbe0', 1);
  } else if (t === 'dtable' || t === 'ltable' || t === 'zataku' || t === 'desk' || t === 'kotatsu') {
    if (t === 'kotatsu') box(-W / 2 - 8 * s, -H / 2 - 8 * s, W + 16 * s, H + 16 * s, shade(col, 0.2), 8);
    box(-W / 2, -H / 2, W, H, t === 'kotatsu' ? '#a2774f' : col, 3);
  } else {
    box(-W / 2, -H / 2, W, H, col, 2);
    if (t === 'bookshelf' || t === 'chest' || t === 'shoebox' || t === 'wardrobe' || t === 'fridge') { c.strokeStyle = dark; c.beginPath(); c.moveTo(-W / 2, H / 2 - 4 * s); c.lineTo(W / 2, H / 2 - 4 * s); if (t === 'wardrobe') { c.moveTo(0, -H / 2); c.lineTo(0, H / 2); } c.stroke(); }
    if (t === 'butsudan') { c.fillStyle = '#d6a93a'; c.fillRect(-W * 0.3, -H * 0.2, W * 0.6, H * 0.3); }
  }
  c.restore();
  if (!ghost && s > 0.55 && W > 34 && D.p !== 'wall' && D.p !== 'ceil' && t !== 'rug') {
    c.font = '10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.8)'; c.fillStyle = '#333';
    c.strokeText(D.n, sx, sy); c.fillText(D.n, sx, sy); c.textBaseline = 'alphabetic';
  }
}
function selObj() {
  const S = ED.sel; if (!S) return null; const F = edF();
  const list = { room: F.rooms, door: F.doors, win: F.windows, furn: F.furn, stair: F.stairs }[S.kind];
  return list ? list.find((o) => o.id === S.id) || null : null;
}
function roomHandles(r) {
  if (r.pts) { // 形を変えた部屋は、角と辺の真ん中に丸を出す（短い辺は角だけ）
    const p = roomPts(r), out = p.map(([x, y], i) => ['v' + i, x, y]);
    for (const e of ptsEdges(p)) { const m = (e.a + e.b) / 2; if ((e.b - e.a) * ED.view.s > 40) out.push(['e' + e.i, e.o === 'h' ? m : e.c, e.o === 'h' ? e.c : m]); }
    return out;
  }
  const x0 = r.x, y0 = r.y, x1 = r.x + r.w, y1 = r.y + r.h, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return [['nw', x0, y0], ['n', mx, y0], ['ne', x1, y0], ['e', x1, my], ['se', x1, y1], ['s', mx, y1], ['sw', x0, y1], ['w', x0, my]];
}
function drawSelection(c, s) {
  const o = selObj(); if (!o) return; const k = ED.sel.kind;
  c.save(); c.strokeStyle = '#ff7a1a'; c.lineWidth = 2;
  if (k === 'room') {
    const [x, y] = w2s(o.x, o.y); c.setLineDash([6, 4]); roomPath(c, o); c.stroke(); c.setLineDash([]);
    for (const [, hx, hy] of roomHandles(o)) { const [px, py] = w2s(hx, hy); c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill(); c.stroke(); }
    c.font = 'bold 12px sans-serif'; c.fillStyle = '#ff7a1a'; c.textAlign = 'center';
    if (!o.pts) { c.fillText(fmtM(o.w), x + o.w * s / 2, y - 10); c.save(); c.translate(x - 10, y + o.h * s / 2); c.rotate(-Math.PI / 2); c.fillText(fmtM(o.h), 0, 0); c.restore(); }
    else for (const e of roomEdges(o)) { // 辺ごとの長さを外側に書く
      if ((e.b - e.a) * s < 46) continue; const m = (e.a + e.b) / 2, [px, py] = e.o === 'h' ? w2s(m, e.c) : w2s(e.c, m);
      c.save(); c.translate(px, py); if (e.o === 'v') c.rotate(-Math.PI / 2); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)';
      const dy = -e.inw * 12 + (e.inw > 0 ? 0 : 8); c.strokeText(fmtM(e.b - e.a), 0, dy); c.fillText(fmtM(e.b - e.a), 0, dy); c.restore();
    }
  } else if (k === 'door' || k === 'win') {
    c.translate(...w2s(o.x, o.y)); if (o.o === 'v') c.rotate(Math.PI / 2); const L = o.w * s; c.strokeRect(-L / 2 - 3, -Math.max(8, WALL_T * s), L + 6, Math.max(16, WALL_T * s * 2));
  } else if (k === 'furn') {
    const R = furnRect(o); const [x, y] = w2s(R.x, R.y); c.strokeRect(x - 3, y - 3, Math.max(6, R.w * s) + 6, Math.max(6, R.h * s) + 6);
  } else if (k === 'stair') {
    const R = stairRect(o); const [x, y] = w2s(R.x, R.y); c.strokeRect(x - 3, y - 3, R.w * s + 6, R.h * s + 6);
  }
  c.restore();
}
function drawPreview(c, s) {
  const A = ED.act;
  if (A && A.type === 'newRoom') {
    const r = normRect(A); const [x, y] = w2s(r.x, r.y);
    c.save(); c.fillStyle = 'rgba(255,140,40,.18)'; c.strokeStyle = '#ff7a1a'; c.lineWidth = 2; c.setLineDash([6, 4]);
    c.fillRect(x, y, r.w * s, r.h * s); c.strokeRect(x, y, r.w * s, r.h * s); c.setLineDash([]);
    const txt = `${fmtM(r.w)} × ${fmtM(r.h)}  ${tatami(r.w, r.h).toFixed(1)}畳`;
    c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#fff'; c.fillStyle = '#c25400';
    c.strokeText(txt, x + r.w * s / 2, y - 10); c.fillText(txt, x + r.w * s / 2, y - 10); c.restore();
  }
  if (A && A.type === 'extend') { // 広げる・へこませる四角
    const [px, py] = A.edge.o === 'h' ? w2s(A.along, A.edge.c) : w2s(A.edge.c, A.along);
    c.save();
    if (A.moved && A.R) {
      const [x, y] = w2s(A.R.x, A.R.y), col = !A.ok ? '#e23b3b' : A.add ? '#ff7a1a' : '#3d8bfd';
      c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 4]); c.globalAlpha = 0.16; c.fillStyle = col; c.fillRect(x, y, A.R.w * s, A.R.h * s); c.globalAlpha = 1; c.strokeRect(x, y, A.R.w * s, A.R.h * s); c.setLineDash([]);
      const txt = A.ok ? `${A.add ? '＋' : '－'} ${fmtM(A.R.w)} × ${fmtM(A.R.h)}` : 'この形にはできないよ';
      c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#fff'; c.fillStyle = col; c.strokeText(txt, x + A.R.w * s / 2, y + A.R.h * s / 2); c.fillText(txt, x + A.R.w * s / 2, y + A.R.h * s / 2);
    }
    c.fillStyle = '#e23b3b'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 8, 0, 7); c.fill(); c.stroke(); c.restore();
  }
  const H = ED.hover;
  if (H && H.edge && !A) { const [px, py] = w2s(H.edge[0], H.edge[1]); c.save(); c.fillStyle = 'rgba(226,59,59,.75)'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 6, 0, 7); c.fill(); c.stroke(); c.restore(); }
  if (!H || A) return;
  if ((ED.tool === 'door' || ED.tool === 'window') && H.line) {
    const item = previewOpening(H.wx, H.wy); if (!item) return;
    c.save(); c.globalAlpha = 0.55; if (ED.tool === 'door') drawDoor(c, item, s); else drawWindow(c, item, s); c.restore();
  }
  if (ED.tool === 'furn' && H.f) drawFurnTop(c, H.f, true);
}
function drawScaleBar(c, s) {
  const len = 100 * s; const x = 14, y = ED.ch - 16;
  c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - 6, y - 18, len + 50, 26);
  c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, y); c.lineTo(x + len, y); c.lineTo(x + len, y - 5); c.stroke();
  c.fillStyle = '#333'; c.font = '11px sans-serif'; c.textAlign = 'left'; c.fillText('1m', x + len + 6, y);
}
function normRect(A) {
  const x0 = Math.min(A.x0, A.x1), y0 = Math.min(A.y0, A.y1);
  return { x: x0, y: y0, w: Math.abs(A.x1 - A.x0), h: Math.abs(A.y1 - A.y0) };
}

/* =========================================================
   図面エディタ（2D）操作とパネル
   ========================================================= */
const TOOLS = [['select', '👆', '選択'], ['room', '⬛', '部屋'], ['door', '🚪', 'ドア'], ['window', '🪟', '窓'], ['stair', '🪜', '階段'], ['furn', '🛋️', '家具'], ['erase', '🧽', '消す'], ['pan', '✋', '移動']];

/* ---------- 部屋の形を変える（広げる・へこませる） ---------- */
/* 部屋の線の上か。選んでいる部屋を優先する */
function edgeHit(wx, wy, px) {
  const tol = (px || 11) / ED.view.s, S = ED.sel && ED.sel.kind === 'room' ? selObj() : null;
  for (const r of (S ? [S] : []).concat([...edF().rooms].reverse())) {
    let best = null, bd = tol;
    for (const e of roomEdges(r)) { const al = e.o === 'h' ? wx : wy, d = Math.abs((e.o === 'h' ? wy : wx) - e.c); if (d <= bd && al > e.a - tol && al < e.b + tol) { bd = d; best = { room: r, edge: e, along: snapAlong(e, al) }; } }
    if (best) return best;
  }
  return null;
}
/* 線の上の位置を、方眼と角にぴったり合わせる */
function snapAlong(e, v) { const t = 14 / ED.view.s; if (Math.abs(v - e.a) < t) return e.a; if (Math.abs(v - e.b) < t) return e.b; return clamp(snapV(v, SET.snap), e.a, e.b); }
/* その部屋の壁に付いているドア・窓・壁掛けを覚えておく */
function collectAttach(r) {
  const F = edF(), E = roomEdges(r), out = [];
  for (const o of F.doors.concat(F.windows)) { const al = lineAlong(o), e = E.find((q) => q.o === o.o && Math.abs(q.c - lineCoord(o)) < 1 && al > q.a && al < q.b); if (e) out.push({ o, x: o.x, y: o.y, ori: o.o, inw: e.inw, c: e.c, al, half: o.w / 2, op: true }); }
  for (const o of F.furn) {
    if (FURN[o.t].p !== 'wall') continue; const ori = o.r % 2 ? 'v' : 'h', inw = o.r < 2 ? 1 : -1, al = ori === 'h' ? o.x : o.y, c = (ori === 'h' ? o.y : o.x) - inw * (WALL_T / 2 + FURN[o.t].d / 2 + 0.5);
    if (E.some((q) => q.o === ori && q.inw === inw && Math.abs(q.c - c) < 2 && al > q.a && al < q.b)) out.push({ o, x: o.x, y: o.y, ori, inw, c, al, half: FURN[o.t].w / 2 });
  }
  return out;
}
/* 壁が動いたら、付いていたものも一緒に動かす（元の場所に壁が残っていればそのまま） */
function refitAttach(r, att) {
  const E = roomEdges(r), fits = (t, q, m) => t.al - t.half > q.a + m && t.al + t.half < q.b - m;
  for (const t of att) {
    t.o.x = t.x; t.o.y = t.y;
    if (t.op) { const at = (d) => (t.ori === 'h' ? wallKind(roomAt(ED.fi, t.al + d, t.c - 1), roomAt(ED.fi, t.al + d, t.c + 1)) : wallKind(roomAt(ED.fi, t.c - 1, t.al + d), roomAt(ED.fi, t.c + 1, t.al + d))); if ([-t.half + 2, 0, t.half - 2].every((d) => at(d) !== 'none')) continue; }
    else if (E.some((q) => q.o === t.ori && q.inw === t.inw && Math.abs(q.c - t.c) < 2 && t.al > q.a && t.al < q.b)) continue;
    const c = E.filter((q) => q.o === t.ori && q.inw === t.inw && fits(t, q, 2)).sort((a, b) => Math.abs(a.c - t.c) - Math.abs(b.c - t.c))[0];
    if (!c) continue; if (t.ori === 'h') t.o.y = t.y + c.c - t.c; else t.o.x = t.x + c.c - t.c;
  }
}
function startExtend(hit, p) {
  closeShapeMenu(); ED.sel = { kind: 'room', id: hit.room.id }; ED.hover = null; renderProps();
  ED.act = { type: 'extend', room: hit.room, edge: hit.edge, along: hit.along, orig: roomPts(hit.room), att: collectAttach(hit.room), sx: p.x, sy: p.y, moved: false, R: null, ok: true, add: true };
  ED.dirty = true;
}
function updateExtend(A, wx, wy) {
  const E = A.edge, h = E.o === 'h', MINW = Math.max(MIN_ROOM + 0.5, 45.5);
  const raw = h ? wx : wy, c1 = snapV(h ? wy : wx, SET.snap);
  let a0 = A.along, a1 = Math.abs(raw - E.a) < 14 / ED.view.s ? E.a : Math.abs(raw - E.b) < 14 / ED.view.s ? E.b : snapV(raw, SET.snap);
  if (Math.abs(a1 - a0) < MINW) { // ほぼまっすぐ引いた時は、最小の幅で作る
    const dir = a0 <= E.a + 0.5 ? 1 : a0 >= E.b - 0.5 ? -1 : raw >= a0 ? 1 : -1; a1 = a0 + dir * MINW;
    if (a1 > E.b) { a1 = E.b; a0 = Math.max(E.a, a1 - MINW); } else if (a1 < E.a) { a1 = E.a; a0 = Math.min(E.b, a1 + MINW); }
  }
  setShape(A.room, A.orig); A.R = null; A.ok = true;
  if (Math.abs(c1 - E.c) >= MIN_STEP) {
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1), c0 = Math.min(c1, E.c), d = Math.abs(c1 - E.c);
    A.R = h ? { x: lo, y: c0, w: hi - lo, h: d } : { x: c0, y: lo, w: d, h: hi - lo }; A.add = (c1 - E.c) * E.inw < 0;
    const np = polyRect(A.orig, A.R, A.add); A.ok = !!np; if (np) setShape(A.room, np);
  }
  refitAttach(A.room, A.att);
}
/* 角・辺の丸を動かした時の新しい形 */
function reshape(P, h, sx, sy) {
  const n = P.length, i = Number(h.slice(1)), p = P.map((q) => q.slice());
  const move = (k, v) => { // k番目の辺を動かす。となりの角とほぼ同じ位置なら、ぴったりそろえる
    const a = p[k], b = p[(k + 1) % n], ax = P[k][1] === P[(k + 1) % n][1] ? 1 : 0;
    for (const s of [P[(k + n - 1) % n][ax], P[(k + 2) % n][ax]]) if (Math.abs(v - s) < MIN_STEP) v = s;
    a[ax] = v; b[ax] = v;
  };
  const val = (k) => (P[k][1] === P[(k + 1) % n][1] ? sy : sx);
  if (h[0] === 'e') move(i, val(i)); else { const k = (i + n - 1) % n; move(k, val(k)); move(i, val(i)); }
  const q = cleanPts(p); return shapeOk(q) ? q : null;
}
function closeShapeMenu() { const m = $('shapeMenu'); if (m) m.classList.remove('show'); }
/* 線の上を右クリック・長押しした時のメニュー */
function openShapeMenu(A, p) {
  const m = $('shapeMenu'), E = A.edge, h = E.o === 'h', r = A.room, L = E.b - E.a, step = Math.max(MOD, SET.snap);
  const items = [], big = MIN_ROOM + 0.5;
  if (A.along - E.a >= big && E.b - A.along >= big) items.push(['a', h ? '⬅ ここから左を広げる' : '⬆ ここから上を広げる'], ['b', h ? '➡ ここから右を広げる' : '⬇ ここから下を広げる']);
  items.push(['all', '↔ この線をまるごと広げる']);
  if (L >= big * 2) items.push(['bump', '➕ ここに出っ張りを作る'], ['dent', '➖ ここをへこませる']);
  if (r.pts) items.push(['rect', '⬛ 四角い部屋に戻す']);
  m.innerHTML = `<b>${esc(roomName(r))}の形</b>` + items.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('') + '<small>線の上から直接ドラッグしても作れるよ</small>';
  m.classList.add('show'); const openT = performance.now();
  m.style.left = clamp(p.x + 10, 6, Math.max(6, ED.cw - m.offsetWidth - 6)) + 'px'; m.style.top = clamp(p.y + 10, 6, Math.max(6, ED.ch - m.offsetHeight - 6)) + 'px';
  m.onclick = (e) => {
    if (performance.now() - openT < 350) return; // 長押しを離した時の指で押されないように
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; closeShapeMenu();
    const half = Math.min(MOD, L / 2 - 0.5), mid = clamp(A.along, E.a + half, E.b - half);
    const span = k === 'a' ? [E.a, A.along] : k === 'b' ? [A.along, E.b] : k === 'all' ? [E.a, E.b] : [mid - half, mid + half];
    let np = null, add = k !== 'dent';
    if (k === 'rect') np = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
    else for (const d of [step, MIN_ROOM + 0.5]) { const c1 = E.c - E.inw * d * (add ? 1 : -1), c0 = Math.min(c1, E.c); np = polyRect(A.orig, h ? { x: span[0], y: c0, w: span[1] - span[0], h: d } : { x: c0, y: span[0], w: d, h: span[1] - span[0] }, add); if (np) break; }
    if (!np) { toast('ここではその形にできないよ'); se('error'); return; }
    setShape(r, np); refitAttach(r, A.att); se('place'); commit(); renderProps(); ED.dirty = true;
    toast(k === 'rect' ? '四角い部屋に戻したよ' : '白い丸をドラッグすると、大きさを変えられるよ', 2400);
  };
}

function ptrPos(e) { const r = ED.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, type: e.pointerType }; }
function edInit() {
  ED.cv = $('plan'); ED.ctx = ED.cv.getContext('2d');
  const cv = ED.cv;
  cv.addEventListener('pointerdown', edDown);
  cv.addEventListener('pointermove', edMove);
  cv.addEventListener('pointerup', edUp);
  cv.addEventListener('pointercancel', edUp);
  cv.addEventListener('pointerleave', () => { ED.hover = null; ED.dirty = true; });
  $('shapeMenu').addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('wheel', edWheel, { passive: false });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  if (window.ResizeObserver) new ResizeObserver(edResize).observe($('canvasWrap'));
  window.addEventListener('resize', edResize);
  renderToolbar(); renderPalette(); renderFloorTabs();
  $('props').addEventListener('click', propsClick);
  $('props').addEventListener('input', propsInput);
  $('props').addEventListener('change', propsChange);
  $('palette').addEventListener('click', paletteClick);
  $('palette').addEventListener('change', paletteChange);
  (function loop() { requestAnimationFrame(loop); if (ED.active && ED.dirty) edRender(); })();
}
function edDown(e) {
  e.preventDefault(); audioInit(); clearTimeout(ED.lp); closeShapeMenu();
  try { ED.cv.setPointerCapture(e.pointerId); } catch (_) {}
  const p = ptrPos(e); ED.ptrs.set(e.pointerId, p);
  if (ED.ptrs.size === 2) {
    const [a, b] = [...ED.ptrs.values()];
    finishAct();
    ED.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: ED.view.s, w: s2w((a.x + b.x) / 2, (a.y + b.y) / 2) };
    return;
  }
  if (ED.ptrs.size > 2) return;
  const [wx, wy] = s2w(p.x, p.y);
  if (ED.shapeArm && e.button === 0) { ED.shapeArm = false; const hit = edgeHit(wx, wy, 22); if (hit) startExtend(hit, p); else toast('部屋の線の上から始めてね'); return; }
  if (ED.tool === 'select' || ED.tool === 'room') {
    if (e.button === 2) { const hit = edgeHit(wx, wy, 11); if (hit) { startExtend(hit, p); return; } }
    else if (e.pointerType !== 'mouse' && !ED.spaceHeld) { // 長押し
      const S = ED.sel && ED.sel.kind === 'room' ? selObj() : null, onH = ED.tool === 'select' && S && roomHandles(S).some(([, hx, hy]) => { const [px, py] = w2s(hx, hy); return Math.hypot(px - p.x, py - p.y) < 16; });
      const hit = onH ? null : edgeHit(wx, wy, 16);
      if (hit) ED.lp = setTimeout(() => { if (ED.ptrs.size !== 1 || ED.pinch || (ED.act && ED.act.moved)) return; startExtend(hit, p); se('ui'); if (navigator.vibrate) navigator.vibrate(15); }, 450);
    }
  }
  if (e.button === 1 || e.button === 2 || ED.tool === 'pan' || ED.spaceHeld) { ED.act = { type: 'pan', sx: p.x, sy: p.y, vx: ED.view.x, vy: ED.view.y }; return; }
  if (ED.tool === 'select') {
    const S = selObj();
    if (S && ED.sel.kind === 'room') { const near = roomHandles(S).map(([h, hx, hy]) => { const [px, py] = w2s(hx, hy); return [h, Math.hypot(px - p.x, py - p.y)]; }).sort((a, b) => a[1] - b[1])[0]; if (near && near[1] < 16) { ED.act = { type: 'resize', h: near[0], sx: p.x, sy: p.y, orig: rectOf(S), pts: S.pts ? roomPts(S) : null, att: collectAttach(S), moved: false }; return; } }
    const hit = hitTest(wx, wy);
    if (hit) {
      const same = ED.sel && ED.sel.id === hit.id; ED.sel = hit; const o = selObj();
      ED.act = { type: 'move', kind: hit.kind, sx: p.x, sy: p.y, wx, wy, orig: JSON.parse(JSON.stringify(o)), carry: collectCarry(hit.kind, o), moved: false };
      if (!same) { renderProps(); se('ui'); }
      ED.dirty = true; return;
    }
    if (ED.sel) { ED.sel = null; renderProps(); }
    ED.act = { type: 'pan', sx: p.x, sy: p.y, vx: ED.view.x, vy: ED.view.y }; ED.dirty = true; return;
  }
  if (ED.tool === 'room') { const x = snapV(wx, SET.snap), y = snapV(wy, SET.snap); ED.act = { type: 'newRoom', x0: x, y0: y, x1: x, y1: y, sx: p.x, sy: p.y, moved: false }; return; }
  ED.act = { type: 'tap', sx: p.x, sy: p.y, wx, wy, vx: ED.view.x, vy: ED.view.y };
}
function edMove(e) {
  const p = ptrPos(e);
  if (ED.ptrs.has(e.pointerId)) ED.ptrs.set(e.pointerId, p);
  if (ED.pinch && ED.ptrs.size >= 2) {
    const [a, b] = [...ED.ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, s = clamp(ED.pinch.s * d / ED.pinch.d, 0.05, 4);
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    ED.view.s = s; ED.view.x = ED.pinch.w[0] - (cx - ED.cw / 2) / s; ED.view.y = ED.pinch.w[1] - (cy - ED.ch / 2) / s; ED.dirty = true; return;
  }
  const [wx, wy] = s2w(p.x, p.y); const A = ED.act;
  if (!A) { if (p.type === 'mouse') updateHover(wx, wy); return; }
  const dpx = Math.hypot(p.x - A.sx, p.y - A.sy); if (dpx > 8) clearTimeout(ED.lp);
  if (A.type === 'tap' && dpx > 9) A.type = 'pan';
  switch (A.type) {
    case 'pan': ED.view.x = A.vx - (p.x - A.sx) / ED.view.s; ED.view.y = A.vy - (p.y - A.sy) / ED.view.s; ED.dirty = true; break;
    case 'newRoom': A.x1 = snapV(wx, SET.snap); A.y1 = snapV(wy, SET.snap); if (dpx > 4) A.moved = true; ED.dirty = true; break;
    case 'move': if (!A.moved && dpx < 6) return; A.moved = true; doMove(A, wx, wy); ED.dirty = true; break;
    case 'resize': doResize(A, wx, wy); A.moved = true; ED.dirty = true; break;
    case 'extend': if (!A.moved && dpx < 8) return; A.moved = true; updateExtend(A, wx, wy); ED.dirty = true; break;
  }
}
function edUp(e) {
  const p = ED.ptrs.get(e.pointerId) || ptrPos(e); ED.ptrs.delete(e.pointerId); clearTimeout(ED.lp);
  if (ED.pinch) { if (ED.ptrs.size < 2) { ED.pinch = null; ED.act = null; ED.ptrs.clear(); } return; }
  const A = ED.act; ED.act = null; if (!A) return;
  const [wx, wy] = s2w(p.x, p.y);
  if (A.type === 'newRoom') {
    const r = normRect(A);
    if (r.w >= 45 && r.h >= 45) { const R = mkRoom(ED.roomType, r.x, r.y, r.w, r.h); edF().rooms.push(R); ED.sel = { kind: 'room', id: R.id }; se('place'); commit(); renderProps(); }
    else { const hit = hitTest(wx, wy); ED.sel = hit; renderProps(); }
  } else if (A.type === 'move' || A.type === 'resize') { if (A.moved) { commit(); renderProps(); } }
  else if (A.type === 'extend') {
    if (e.type === 'pointercancel') cancelExtend(A);
    else if (!A.moved) openShapeMenu(A, p);
    else if (!A.ok) { cancelExtend(A); toast('その形にはできないよ（細すぎるか、途中で切れちゃう）', 2400); se('error'); }
    else if (A.R) { se('place'); commit(); renderProps(); }
  }
  else if (A.type === 'tap') doTap(A.wx, A.wy);
  ED.dirty = true;
}
function cancelExtend(A) { setShape(A.room, A.orig); refitAttach(A.room, A.att); ED.dirty = true; }
function finishAct() { const A = ED.act; ED.act = null; clearTimeout(ED.lp); if (A && A.type === 'extend' && A.moved) cancelExtend(A); if (A && (A.type === 'move' || A.type === 'resize') && A.moved) commit(); ED.dirty = true; }
function edWheel(e) {
  e.preventDefault(); closeShapeMenu(); const p = ptrPos(e); const [wx, wy] = s2w(p.x, p.y);
  ED.view.s = clamp(ED.view.s * Math.exp(-e.deltaY * 0.0015), 0.05, 4);
  ED.view.x = wx - (p.x - ED.cw / 2) / ED.view.s; ED.view.y = wy - (p.y - ED.ch / 2) / ED.view.s; ED.dirty = true;
}
function zoomBy(k) { ED.view.s = clamp(ED.view.s * k, 0.05, 4); ED.dirty = true; }
function updateHover(wx, wy) {
  const t = ED.tool;
  if (t === 'door' || t === 'window') ED.hover = { wx, wy, line: !!nearestLine(ED.fi, wx, wy, 40 / ED.view.s + 15) };
  else if (t === 'furn') ED.hover = { wx, wy, f: makeFurnAt(ED.furnType, wx, wy) };
  else { // 選んでいる部屋の線の上では「ここから形を変えられる」印を出す
    const S = (t === 'select' || t === 'room') && ED.sel && ED.sel.kind === 'room' ? selObj() : null; let edge = null;
    if (S && !roomHandles(S).some(([, hx, hy]) => Math.hypot(hx - wx, hy - wy) * ED.view.s < 16)) { const h = edgeHit(wx, wy, 9); if (h && h.room === S) edge = h.edge.o === 'h' ? [h.along, h.edge.c] : [h.edge.c, h.along]; }
    if (!edge && !ED.hover) return;
    ED.hover = edge ? { wx, wy, edge } : null;
  }
  ED.dirty = true;
}
function hitTest(wx, wy) {
  const F = edF(); const tol = 9 / ED.view.s; const layers = { wall: 4, ceil: 3, surface: 2, floor: 1 };
  let best = null, bl = -1;
  for (let i = F.furn.length - 1; i >= 0; i--) {
    const f = F.furn[i], D = FURN[f.t], R = furnRect(f);
    const pad = Math.min(R.w, R.h) < 24 ? tol : 1;
    if (!inRect(wx, wy, R, pad)) continue;
    const L = D.rug ? 0 : D.p === 'surface' && f.e > 0 ? 2.5 : layers[D.p];
    if (L > bl) { bl = L; best = { kind: 'furn', id: f.id }; }
  }
  if (best && bl >= 1) return best;
  for (const d of F.doors) if (onOpening(d, wx, wy, tol)) return { kind: 'door', id: d.id };
  for (const w of F.windows) if (onOpening(w, wx, wy, tol)) return { kind: 'win', id: w.id };
  if (best) return best;
  for (const s of F.stairs) if (inRect(wx, wy, stairRect(s))) return { kind: 'stair', id: s.id };
  const r = roomAt(ED.fi, wx, wy); if (r) return { kind: 'room', id: r.id };
  return null;
}
function onOpening(d, wx, wy, tol) { const al = d.o === 'h' ? wx : wy, pp = d.o === 'h' ? wy : wx; return Math.abs(al - lineAlong(d)) < d.w / 2 + 2 && Math.abs(pp - lineCoord(d)) < WALL_T / 2 + tol; }
function collectCarry(kind, o) {
  const F = edF(), out = [];
  if (kind === 'room') {
    for (const f of F.furn) if (inRoom(o, f.x, f.y)) out.push({ o: f, x: f.x, y: f.y });
    for (const s of F.stairs) if (inRoom(o, s.x, s.y)) out.push({ o: s, x: s.x, y: s.y });
    for (const d of F.doors.concat(F.windows)) { const onEdge = roomEdges(o).some((e) => e.o === d.o && Math.abs(e.c - lineCoord(d)) < 1 && lineAlong(d) > e.a && lineAlong(d) < e.b); if (onEdge) out.push({ o: d, x: d.x, y: d.y }); }
  } else if (kind === 'furn' && FURN[o.t].srf) {
    const R = furnRect(o); for (const f of F.furn) if (f.id !== o.id && f.e > 0 && FURN[f.t].p === 'surface' && inRect(f.x, f.y, R)) out.push({ o: f, x: f.x, y: f.y });
  }
  return out;
}
function placeOnLine(o, nl) {
  const l = nl.line; let al = snapV(nl.along, 5);
  if (l.b - l.a > o.w + 8) al = clamp(al, l.a + o.w / 2 + 4, l.b - o.w / 2 - 4);
  o.o = l.o; if (l.o === 'h') { o.x = al; o.y = l.c; } else { o.x = l.c; o.y = al; }
}
function doMove(A, wx, wy) {
  const o = selObj(); if (!o) return; const dx = wx - A.wx, dy = wy - A.wy;
  if (A.kind === 'room') {
    const nx = snapV(A.orig.x + dx, SET.snap), ny = snapV(A.orig.y + dy, SET.snap), mx = nx - A.orig.x, my = ny - A.orig.y;
    o.x = nx; o.y = ny; for (const c of A.carry) { c.o.x = c.x + mx; c.o.y = c.y + my; }
  } else if (A.kind === 'stair') {
    const R0 = stairRect(A.orig); const sn = Math.min(SET.snap, 45.5);
    o.x = snapV(R0.x + dx, sn) + R0.w / 2; o.y = snapV(R0.y + dy, sn) + R0.h / 2;
  } else if (A.kind === 'door' || A.kind === 'win') {
    const nl = nearestLine(ED.fi, wx, wy, 60 / ED.view.s + 20); if (nl) { const prev = { o: o.o, x: o.x, y: o.y }; placeOnLine(o, nl); if (A.kind === 'win' && !winOnWall(ED.fi, o)) Object.assign(o, prev); }
  } else if (A.kind === 'furn') {
    const D = FURN[o.t];
    if (D.p === 'wall') { const nl = nearestLine(ED.fi, wx, wy, 70 / ED.view.s + 30); if (nl) { const p = wallItemPos(nl.line.o, nl.line.c, awayFromCorner(ED.fi, nl.line.o, nl.line.c, snapV(nl.along, 5), nl.side, o.t), nl.side, o.t); o.x = p.x; o.y = p.y; o.r = p.r; } }
    else {
      o.x = snapV(A.orig.x + dx, 5); o.y = snapV(A.orig.y + dy, 5);
      if (D.p === 'surface') o.e = surfaceHeightAt(ED.fi, o.x, o.y, o.id);
      for (const c of A.carry) { c.o.x = c.x + (o.x - A.orig.x); c.o.y = c.y + (o.y - A.orig.y); }
    }
  }
}
function doResize(A, wx, wy) {
  const o = selObj(); if (!o) return; const R = A.orig;
  if (A.pts) { const np = reshape(A.pts, A.h, snapV(wx, SET.snap), snapV(wy, SET.snap)); if (np) { setShape(o, np); refitAttach(o, A.att); } return; }
  let x0 = R.x, y0 = R.y, x1 = R.x + R.w, y1 = R.y + R.h; const sx = snapV(wx, SET.snap), sy = snapV(wy, SET.snap);
  if (A.h.includes('w')) x0 = Math.min(sx, x1 - 45); if (A.h.includes('e')) x1 = Math.max(sx, x0 + 45);
  if (A.h.includes('n')) y0 = Math.min(sy, y1 - 45); if (A.h.includes('s')) y1 = Math.max(sy, y0 + 45);
  o.x = x0; o.y = y0; o.w = x1 - x0; o.h = y1 - y0; refitAttach(o, A.att);
}
function previewOpening(wx, wy) {
  const nl = nearestLine(ED.fi, wx, wy, 40 / ED.view.s + 15); if (!nl) return null; const l = nl.line;
  const isDoor = ED.tool === 'door'; let w = isDoor ? DOOR_KINDS[ED.doorKind].w : WIN_KINDS[ED.winKind].w;
  w = Math.min(w, l.b - l.a - 8); if (w < 40) return null;
  const al = clamp(snapV(nl.along, 5), l.a + w / 2 + 4, l.b - w / 2 - 4);
  const pos = l.o === 'h' ? { x: al, y: l.c } : { x: l.c, y: al };
  if (isDoor) return Object.assign({ id: uid(), o: l.o, w, k: ED.doorKind, hinge: 0, side: nl.side > 0 ? 1 : 0, c: ED.doorKind === 'glass' ? '#cfd6dc' : '#f2eee6' }, pos);
  const K = WIN_KINDS[ED.winKind]; return Object.assign({ id: uid(), o: l.o, w, sill: K.sill, h: K.h, k: ED.winKind }, pos);
}
function openingConflict(it, fi) {
  const F = plan.floors[fi == null ? ED.fi : fi];
  return F.doors.concat(F.windows).some((d) => d.id !== it.id && d.o === it.o && Math.abs(lineCoord(d) - lineCoord(it)) < 2 && Math.abs(lineAlong(d) - lineAlong(it)) < (d.w + it.w) / 2 + 2);
}
function makeFurnAt(t, wx, wy) {
  const D = FURN[t];
  if (D.p === 'wall') { const nl = nearestLine(ED.fi, wx, wy, 70 / ED.view.s + 30); if (!nl) return null; const p = wallItemPos(nl.line.o, nl.line.c, awayFromCorner(ED.fi, nl.line.o, nl.line.c, snapV(nl.along, 5), nl.side, t), nl.side, t); return mkFurn(t, p.x, p.y, p.r); }
  const f = mkFurn(t, snapV(wx, 5), snapV(wy, 5), D.p === 'ceil' ? 0 : ED.rot);
  if (D.p === 'surface') f.e = surfaceHeightAt(ED.fi, f.x, f.y);
  return f;
}
function doTap(wx, wy) {
  const F = edF(), tool = ED.tool;
  if (tool === 'erase') { const h = hitTest(wx, wy); if (h) { deleteItem(h); se('remove'); commit(); } return; }
  if (tool === 'door' || tool === 'window') {
    const it = previewOpening(wx, wy);
    if (!it) { toast('壁（部屋のふち）の近くをタップしてね'); se('error'); return; }
    if (openingConflict(it)) { toast('ほかのドアや窓と重なっているよ'); se('error'); return; }
    if (tool === 'window' && !winOnWall(ED.fi, it)) { toast('手すりの場所には窓を付けられないよ'); se('error'); return; }
    (tool === 'door' ? F.doors : F.windows).push(it); ED.sel = { kind: tool === 'door' ? 'door' : 'win', id: it.id };
    se('place'); commit(); renderProps(); return;
  }
  if (tool === 'stair') {
    if (ED.fi >= plan.floorCount - 1) { toast('いちばん上の階には階段を置けないよ（階数を増やしてね）', 2600); se('error'); return; }
    const st = { id: uid(), x: 0, y: 0, w: 80, l: 273, dir: 0 }; const R = stairRect(st);
    st.x = snapV(wx - R.w / 2, 45.5) + R.w / 2; st.y = snapV(wy - R.h / 2, 45.5) + R.h / 2;
    F.stairs.push(st); ED.sel = { kind: 'stair', id: st.id }; se('place'); commit(); renderProps();
    toast('上の階のこの場所に、自動で穴があくよ', 2400); return;
  }
  if (tool === 'furn') {
    const f = makeFurnAt(ED.furnType, wx, wy);
    if (!f) { toast('壁の近くをタップしてね'); se('error'); return; }
    F.furn.push(f);
    if (FURN[f.t].p === 'ceil') { if (autoSwitch(ED.fi, f)) toast('照明スイッチも壁にセットしたよ'); }
    ED.sel = { kind: 'furn', id: f.id }; se('place'); commit(); renderProps();
  }
}
function deleteItem(h) {
  const F = edF(); const key = { room: 'rooms', door: 'doors', win: 'windows', furn: 'furn', stair: 'stairs' }[h.kind];
  const i = F[key].findIndex((o) => o.id === h.id); if (i < 0) return;
  const [o] = F[key].splice(i, 1);
  if (h.kind === 'furn' && o.t === 'switch') F.furn.forEach((f) => { if (f.sw === o.id) delete f.sw; });
  if (ED.sel && ED.sel.id === h.id) { ED.sel = null; renderProps(); }
}
function rotateSel() {
  const o = selObj(); if (!o) return;
  if (ED.sel.kind === 'furn') { if (FURN[o.t].p === 'wall') return; o.r = (o.r + 1) % 4; }
  else if (ED.sel.kind === 'stair') o.dir = (o.dir + 1) % 4;
  else if (ED.sel.kind === 'door') { o.hinge ^= 1; if (!o.hinge) o.side ^= 1; }
  else return;
  se('ui'); commit(); ED.dirty = true;
}
function nudgeSel(dx, dy) {
  const o = selObj(); if (!o) return; const k = ED.sel.kind;
  if (k === 'door' || k === 'win') { if (o.o === 'h') o.x += dx || dy; else o.y += dy || dx; }
  else { o.x += dx; o.y += dy; if (k === 'room') collectCarry('room', Object.assign({}, o, { x: o.x - dx, y: o.y - dy })).forEach((c) => { c.o.x += dx; c.o.y += dy; }); }
  commit(); ED.dirty = true;
}

/* ---------- ツールバー・パレット ---------- */
function renderToolbar() {
  $('toolbar').innerHTML = TOOLS.map(([k, i, n]) => `<button class="tool${ED.tool === k ? ' on' : ''}" data-tool="${k}"><span>${i}</span><small>${n}</small></button>`).join('')
    + `<div class="tool-sep"></div><button class="tool" data-tool="zin"><span>＋</span><small>拡大</small></button><button class="tool" data-tool="zout"><span>－</span><small>縮小</small></button><button class="tool" data-tool="fit"><span>⤢</span><small>全体</small></button>`;
  $('toolbar').querySelectorAll('button').forEach((b) => b.onclick = () => {
    const t = b.dataset.tool;
    if (t === 'zin') return zoomBy(1.25); if (t === 'zout') return zoomBy(0.8); if (t === 'fit') return fitView();
    setTool(t);
  });
}
function setTool(t) { ED.tool = t; ED.hover = null; ED.shapeArm = false; closeShapeMenu(); if (t !== 'select') { ED.sel = null; renderProps(); } renderToolbar(); renderPalette(); se('ui'); ED.dirty = true; }
function renderPalette() {
  const t = ED.tool; let h = '';
  const help = (s) => `<p class="help">${s}</p>`;
  if (t === 'select') h = help('タップで選んで、ドラッグで動かせるよ。部屋は白い丸で大きさを変えられる。2本指でズーム。') + help('<b>部屋の形</b>：部屋の線の上を<b>右クリック</b>（スマホは<b>長押し</b>）するとメニューが出るよ。そのままドラッグすると、外側は広がって、内側はへこむ。') + snapUI();
  else if (t === 'room') h = `<div class="pal-title">部屋の種類 <small>（ドラッグで描く）</small></div><div class="chips">` + ROOM_ORDER.map((k) => `<button class="chip${ED.roomType === k ? ' on' : ''}" data-room="${k}"><i style="background:${ROOM_TYPES[k].c2};border-color:${shade(ROOM_TYPES[k].fc, -0.2)}"></i>${ROOM_TYPES[k].n}</button>`).join('') + '</div>' + snapUI();
  else if (t === 'door') h = `<div class="pal-title">ドアの種類 <small>（壁をタップ）</small></div><div class="chips">` + Object.entries(DOOR_KINDS).map(([k, d]) => `<button class="chip${ED.doorKind === k ? ' on' : ''}" data-door="${k}">${d.i} ${d.n}</button>`).join('') + '</div>';
  else if (t === 'window') h = `<div class="pal-title">窓の種類 <small>（壁をタップ）</small></div><div class="chips">` + Object.entries(WIN_KINDS).map(([k, d]) => `<button class="chip${ED.winKind === k ? ' on' : ''}" data-win="${k}">${d.n}</button>`).join('') + '</div>';
  else if (t === 'stair') h = help('タップで階段を置くよ（幅80cm・長さ2.73m・15段）。赤い矢印が上る方向。上の階のその場所に穴が自動であくよ。');
  else if (t === 'furn') {
    h = `<div class="pal-title">家具 <button class="mini" data-act="rot">⟳ 置く向き ${['↓', '→', '↑', '←'][ED.rot]}</button></div><div class="cats">` + FURN_CATS.map((c) => `<button class="cat${ED.furnCat === c ? ' on' : ''}" data-cat="${c}">${c}</button>`).join('') + '</div><div class="fgrid">'
      + FURN_ORDER.filter((k) => FURN[k].cat === ED.furnCat).map((k) => `<button class="fitem${ED.furnType === k ? ' on' : ''}" data-furn="${k}"><span>${FURN[k].i}</span><small>${FURN[k].n}</small></button>`).join('') + '</div>';
  } else if (t === 'erase') h = help('消したいもの（家具・ドア・窓・階段・部屋）をタップしてね。');
  else if (t === 'pan') h = help('ドラッグで画面を動かせるよ。');
  $('palette').innerHTML = h;
}
function snapUI() {
  return `<div class="pal-title">ぴったり合わせる間隔</div><select class="sel" data-set="snap">${[[91, '91cm（1マス）'], [45.5, '45.5cm（半マス）'], [10, '10cm'], [1, '1cm（自由）']].map(([v, n]) => `<option value="${v}"${SET.snap === v ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
}
function paletteClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.room) { ED.roomType = b.dataset.room; }
  else if (b.dataset.door) ED.doorKind = b.dataset.door;
  else if (b.dataset.win) ED.winKind = b.dataset.win;
  else if (b.dataset.cat) ED.furnCat = b.dataset.cat;
  else if (b.dataset.furn) ED.furnType = b.dataset.furn;
  else if (b.dataset.act === 'rot') ED.rot = (ED.rot + 1) % 4;
  se('ui'); renderPalette(); ED.dirty = true;
}
function paletteChange(e) { const s = e.target.closest('[data-set]'); if (s && s.dataset.set === 'snap') { SET.snap = Number(s.value); saveSettings(); } }

/* ---------- プロパティ ---------- */
function swatches(list, cur, key) {
  return `<div class="sw">${list.map((c) => `<button class="swc${c.toLowerCase() === String(cur).toLowerCase() ? ' on' : ''}" style="background:${c}" data-col="${key}" data-v="${c}"></button>`).join('')}<label class="swpick">🎨<input type="color" data-colin="${key}" value="${cur}"></label></div>`;
}
function renderProps() {
  const el = $('props'); const o = selObj();
  if (!o) { el.innerHTML = ''; el.classList.remove('show'); return; }
  const k = ED.sel.kind; let h = '';
  const head = (t) => `<div class="ph"><b>${t}</b><button class="x" data-a="close">✕</button></div>`;
  const btns = (extra) => `<div class="pbtns">${extra || ''}<button data-a="del" class="danger">🗑 削除</button></div>`;
  if (k === 'room') {
    h = head('部屋：' + esc(roomName(o)))
      + `<div class="chips small">${ROOM_ORDER.map((t) => `<button class="chip${o.type === t ? ' on' : ''}" data-rtype="${t}"><i style="background:${ROOM_TYPES[t].c2}"></i>${ROOM_TYPES[t].n}</button>`).join('')}</div>`
      + `<div class="prow"><label>名前</label><input type="text" data-f="name" maxlength="20" placeholder="${ROOM_TYPES[o.type].n}" value="${esc(o.name || '')}"></div>`
      + (o.pts ? `<div class="pinfo">外枠：幅${Math.round(o.w)}cm × 奥行${Math.round(o.h)}cm（角が${o.pts.length}個）</div>`
        : `<div class="prow"><label>幅</label><input type="number" data-f="w" value="${Math.round(o.w)}" min="45" step="1">cm <label>奥行</label><input type="number" data-f="h" value="${Math.round(o.h)}" min="45" step="1">cm</div>`)
      + `<div class="pinfo">${tatami(roomArea(o), 1).toFixed(1)}畳 / ${(roomArea(o) / 10000).toFixed(2)}㎡</div>`
      + `<div class="pbtns"><button data-a="shape">📐 広げる・へこませる</button>${o.pts ? '<button data-a="torect">⬛ 四角に戻す</button>' : ''}</div>`
      + `<div class="plabel">床の色</div>${swatches(SW_FLOOR, o.fc, 'fc')}<div class="plabel">壁の色</div>${swatches(SW_WALL, o.wc, 'wc')}`
      + btns(`<button data-a="dup">⧉ 複製</button>`);
  } else if (k === 'door') {
    h = head('ドア：' + DOOR_KINDS[o.k].n)
      + `<div class="chips small">${Object.entries(DOOR_KINDS).map(([t, d]) => `<button class="chip${o.k === t ? ' on' : ''}" data-dkind="${t}">${d.i} ${d.n}</button>`).join('')}</div>`
      + `<div class="prow"><label>幅</label><select data-f="dw">${[60, 70, 80, 90, 100, 120, 150, 160, 170, 180, 240, 300].map((v) => `<option${Math.round(o.w) === v ? ' selected' : ''}>${v}</option>`).join('')}${[60, 70, 80, 90, 100, 120, 150, 160, 170, 180, 240, 300].includes(Math.round(o.w)) ? '' : `<option selected>${Math.round(o.w)}</option>`}</select>cm</div>`
      + `<div class="pbtns"><button data-a="hinge">↔ 吊り元を反対に</button><button data-a="side">⇅ 開く側を反対に</button></div>`
      + (o.k !== 'open' ? `<div class="plabel">ドアの色</div>${swatches(SW_DOOR, o.c, 'dc')}` : '') + btns();
  } else if (k === 'win') {
    h = head('窓：' + (WIN_KINDS[o.k] || WIN_KINDS.normal).n)
      + `<div class="chips small">${Object.entries(WIN_KINDS).map(([t, d]) => `<button class="chip${o.k === t ? ' on' : ''}" data-wkind="${t}">${d.n}</button>`).join('')}</div>`
      + `<div class="prow"><label>幅</label><select data-f="ww">${[45, 60, 90, 120, 150, 170, 180, 240].map((v) => `<option${Math.round(o.w) === v ? ' selected' : ''}>${v}</option>`).join('')}${[45, 60, 90, 120, 150, 170, 180, 240].includes(Math.round(o.w)) ? '' : `<option selected>${Math.round(o.w)}</option>`}</select>cm</div>`
      + `<div class="pinfo">床から${o.sill}cm〜${o.sill + o.h}cm</div>` + btns();
  } else if (k === 'stair') {
    h = head('階段') + `<div class="pbtns"><button data-a="rot">⟳ 向きを回転</button></div>`
      + `<div class="prow"><label>長さ</label><select data-f="sl">${[273, 300, 364].map((v) => `<option${o.l === v ? ' selected' : ''}>${v}</option>`).join('')}</select>cm <label>幅</label><select data-f="sw">${[75, 80, 90, 100].map((v) => `<option${o.w === v ? ' selected' : ''}>${v}</option>`).join('')}</select>cm</div>`
      + `<div class="pinfo">15段・1段${(FH / 15).toFixed(0)}cm。上の階のこの場所は自動で穴になるよ。</div>` + btns();
  } else if (k === 'furn') {
    const D = FURN[o.t];
    let extra = '';
    if (D.p === 'wall') extra += `<div class="prow"><label>高さ</label><input type="range" data-f="fe" min="20" max="${CEIL_H - D.h}" value="${o.e}"><span>${Math.round(o.e)}cm</span></div>`;
    if (D.p === 'ceil') { const sw = o.sw && edF().furn.find((s) => s.id === o.sw); extra += `<div class="pinfo">スイッチ：${sw ? '連動中 ✓' : 'なし'}</div><div class="pbtns"><button data-a="resw">🎚 スイッチを自動で付け直す</button></div>`; }
    if (o.t === 'switch') extra += `<div class="pinfo">この壁スイッチにつながる照明：${switchLights(ED.fi, o).length}個</div>`;
    if (D.p === 'surface') extra += `<div class="pinfo">置いている高さ：${Math.round(o.e)}cm</div>`;
    h = head(`${D.i} ${D.n}`) + `<div class="pinfo">${D.w}×${D.d}×高さ${D.h}cm${D.act ? '　3Dでスペース：' + ACT_LABEL[D.act] : ''}</div>`
      + (D.p !== 'wall' && D.p !== 'ceil' ? `<div class="pbtns"><button data-a="rot">⟳ 回転</button></div>` : '')
      + extra + `<div class="plabel">色</div>${swatches(SW_FURN, o.c, 'c')}` + btns(`<button data-a="dup">⧉ 複製</button>`);
  }
  el.innerHTML = h; el.classList.add('show');
}
function propsClick(e) {
  const b = e.target.closest('button'); if (!b) return; const o = selObj(); if (!o) return; const F = edF();
  const a = b.dataset.a;
  if (a === 'close') { ED.sel = null; renderProps(); ED.dirty = true; return; }
  if (a === 'del') { deleteItem(ED.sel); se('remove'); commit(); ED.dirty = true; return; }
  if (a === 'shape') { ED.shapeArm = true; se('ui'); toast('部屋の線の上からドラッグしてね（外側で広がる・内側でへこむ）', 3200); return; }
  if (a === 'torect') { const att = collectAttach(o); setShape(o, [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]]); refitAttach(o, att); se('ui'); commit(); renderProps(); ED.dirty = true; return; }
  if (a === 'rot') { rotateSel(); renderProps(); return; }
  if (a === 'hinge') { o.hinge ^= 1; se('ui'); commit(); ED.dirty = true; return; }
  if (a === 'side') { o.side ^= 1; se('ui'); commit(); ED.dirty = true; return; }
  if (a === 'resw') { delete o.sw; const sw = autoSwitch(ED.fi, o); toast(sw ? 'スイッチをつなげたよ' : 'スイッチを置ける壁がなかったよ'); commit(); renderProps(); ED.dirty = true; return; }
  if (a === 'dup') {
    const n = JSON.parse(JSON.stringify(o)); n.id = uid();
    if (ED.sel.kind === 'room') { n.x += Math.max(SET.snap, 45.5); n.y += Math.max(SET.snap, 45.5); F.rooms.push(n); ED.sel = { kind: 'room', id: n.id }; }
    else { n.x += 20; n.y += 20; delete n.sw; F.furn.push(n); if (FURN[n.t].p === 'ceil') autoSwitch(ED.fi, n); ED.sel = { kind: 'furn', id: n.id }; }
    se('place'); commit(); renderProps(); ED.dirty = true; return;
  }
  if (b.dataset.rtype) { o.type = b.dataset.rtype; o.fc = ROOM_TYPES[o.type].fc; o.wc = ROOM_TYPES[o.type].wc; se('ui'); commit(); renderProps(); ED.dirty = true; return; }
  if (b.dataset.dkind) { o.k = b.dataset.dkind; if (o.k === 'glass') o.c = '#cfd6dc'; se('ui'); commit(); renderProps(); ED.dirty = true; return; }
  if (b.dataset.wkind) { const K = WIN_KINDS[b.dataset.wkind]; o.k = b.dataset.wkind; o.sill = K.sill; o.h = K.h; se('ui'); commit(); renderProps(); ED.dirty = true; return; }
  if (b.dataset.col) { setColor(o, b.dataset.col, b.dataset.v); renderProps(); }
}
function setColor(o, key, v) { const k = key === 'dc' ? 'c' : key; o[k] = v; commit(); ED.dirty = true; }
function propsInput(e) {
  const t = e.target; const o = selObj(); if (!o) return;
  if (t.dataset.f === 'fe') { o.e = Number(t.value); t.nextElementSibling.textContent = o.e + 'cm'; ED.dirty = true; }
}
function propsChange(e) {
  const t = e.target; const o = selObj(); if (!o) return; const f = t.dataset.f;
  if (t.dataset.colin) { setColor(o, t.dataset.colin, t.value); renderProps(); return; }
  if (f === 'name') { o.name = t.value.trim().slice(0, 20); commit(); ED.dirty = true; return; }
  if (f === 'w' || f === 'h') { const v = clamp(Number(t.value) || 45, 45, 5000), att = collectAttach(o); o[f] = v; refitAttach(o, att); commit(); renderProps(); ED.dirty = true; return; }
  if (f === 'dw' || f === 'ww') { o.w = Number(t.value); commit(); ED.dirty = true; return; }
  if (f === 'sl') { o.l = Number(t.value); commit(); ED.dirty = true; return; }
  if (f === 'sw') { o.w = Number(t.value); commit(); ED.dirty = true; return; }
  if (f === 'fe') { commit(); return; }
}

/* ---------- 階のタブ・面積 ---------- */
function renderFloorTabs() {
  let h = '';
  for (let i = 0; i < 3; i++) h += `<button class="ftab${ED.fi === i ? ' on' : ''}${i >= plan.floorCount ? ' off' : ''}" data-fl="${i}">${i + 1}F</button>`;
  $('floorTabs').innerHTML = h;
  $('floorTabs').querySelectorAll('button').forEach((b) => b.onclick = () => {
    const i = Number(b.dataset.fl);
    if (i >= plan.floorCount) { plan.floorCount = i + 1; commit(); toast(`${i + 1}階建てにしたよ`); }
    ED.fi = i; ED.sel = null; renderProps(); renderFloorTabs(); se('tab'); ED.dirty = true;
  });
  $('floorCount').value = String(plan.floorCount);
  updateAreaInfo();
}
function updateAreaInfo() {
  let tot = 0, cur = 0;
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) { if (isOpenT(r.type)) continue; const a = roomArea(r) / 10000; tot += a; if (fi === ED.fi) cur += a; }
  $('areaInfo').textContent = `${ED.fi + 1}F ${cur.toFixed(1)}㎡（${(cur / 1.62).toFixed(1)}畳） / 延床 ${tot.toFixed(1)}㎡`;
  $('planName').textContent = plan.name || '';
}
function onPlanChanged() { ED.dirty = true; updateAreaInfo(); }
function onPlanReplaced() { closeShapeMenu(); ED.act = null; if (ED.fi >= plan.floorCount) ED.fi = plan.floorCount - 1; if (!selObj()) ED.sel = null; renderProps(); renderFloorTabs(); ED.dirty = true; }

/* =========================================================
   おまかせ自動生成
   ========================================================= */
const GEN_CATS = { random: '🎲 完全ランダム', normal: '🏠 まとも系', original: '✨ オリジナル系', funny: '🤪 ふざけ系' };
function genHouse(cat) {
  const old = plan; plan = newPlan(); let name = '';
  try {
    if (cat === 'random') cat = pick(['normal', 'normal', 'original', 'funny']);
    if (cat === 'normal') name = genNormal();
    else if (cat === 'original') name = pick([genCourtyard, genMachiya, genAtrium, genNarrow3, genDeckHouse])();
    else name = pick([genToilets, genLongHall, genBathCenter, genTenBed, genMaze, genChairs, genTvs])();
  } catch (e) { console.error(e); plan = old; return null; }
  plan.name = name; const res = plan; plan = old; return res;
}
const RM = (fi, t, x, y, w, h, n) => { const r = mkRoom(t, x * MOD, y * MOD, w * MOD, h * MOD, n); plan.floors[fi].rooms.push(r); return r; };

/* 列（col）を左から並べる。col = {w, stack:[{t,d,n}], stair} */
function layRow(fi, cols, y0) {
  let x = 0; const out = [];
  for (const col of cols) {
    let y = y0;
    for (const it of col.stack) { out.push(RM(fi, it.t, x, y, col.w, it.d, it.n)); y += it.d; }
    if (col.stair) { const bottom = y * MOD; plan.floors[fi].stairs.push({ id: uid(), x: x * MOD + WALL_T / 2 + 42, y: bottom - 273 / 2, w: 80, l: 273, dir: 0 }); }
    col.x = x; x += col.w;
  }
  return out;
}
function fillCols(rem, types, depth) {
  const cols = []; let k = 0; const list = shuffle(types.slice());
  while (rem > 0.01) {
    let w, t;
    if (rem <= 2) { w = rem; t = pick(['storage', 'wic']); }
    else if (rem <= 5) { w = rem; t = list[k++ % list.length]; }
    else { w = ri(3, 4); t = list[k++ % list.length]; }
    cols.push({ w, stack: [{ t, d: depth }] }); rem -= w;
  }
  return cols;
}
/* 予約した列（階段など）を決まったx位置に置き、すき間を埋める */
function rowWithReserved(W, reserved, gapFill) {
  reserved.sort((a, b) => a.x - b.x); const cols = []; let x = 0;
  for (const r of reserved) { if (r.x > x) cols.push(...gapFill(r.x - x)); cols.push(r.col); x = r.x + r.col.w; }
  if (W > x) cols.push(...gapFill(W - x));
  return cols;
}
function layoutNormal(o) {
  o = o || {};
  const floors = o.floors || pick([1, 2, 2, 2, 3]);
  const W = o.W || (floors === 1 ? ri(13, 15) : ri(10, 12)), n = 4, s = floors === 1 ? 4 : ri(4, 5);
  plan.floorCount = floors;
  // ---- 1階 北側 ----
  const wet = [{ w: 2, stack: [{ t: 'bath', d: 2 }, { t: 'wash', d: 2 }] }, { w: 1, stack: [{ t: 'storage', d: 2 }, { t: 'toilet', d: 2 }] }];
  const stairCol = floors > 1 ? { w: 2, stack: [{ t: 'hall', d: 4, n: '階段ホール' }], stair: true } : null;
  const remN = W - 3 - (stairCol ? 2 : 0);
  const fillN = fillCols(remN, floors === 1 ? ['bedroom', 'western', 'kids'] : ['japanese', 'western', 'study'], n);
  const groups = shuffle([wet, ...(stairCol ? [[stairCol]] : []), ...fillN.map((c) => [c])]);
  layRow(0, groups.flat(), 0);
  RM(0, 'corridor', 0, n, W, 1);
  // ---- 1階 南側 ----
  const ent = { w: 2, stack: [{ t: 'hall', d: s - 2 }, { t: 'entrance', d: 2 }] };
  const hasJ = !fillN.some((c) => c.stack[0].t === 'japanese') && chance(0.6) && W >= 11;
  const deckW = o.deck ? 3 : 0;
  const ldkW = W - 2 - (hasJ ? 3 : 0) - deckW - (floors === 1 && W >= 14 ? 3 : 0);
  const ldk = { w: ldkW, stack: [{ t: 'ldk', d: s }] };
  const south = [ldk];
  if (hasJ) south.push({ w: 3, stack: [{ t: 'japanese', d: s }] });
  if (deckW) south.splice(1, 0, { w: 3, stack: [{ t: 'deck', d: s, n: 'ウッドデッキ' }] });
  if (floors === 1 && W >= 14) south.push({ w: 3, stack: [{ t: 'western', d: s }] });
  const ei = pick([0, south.length, 1]); south.splice(Math.min(ei, south.length), 0, ent);
  layRow(0, south, n + 1);
  // ---- 2階・3階 ----
  if (floors >= 2) {
    const sx = stairCol.x; const res2 = [{ x: sx, col: { w: 2, stack: [{ t: 'hall', d: 4 }] } }];
    let sx2 = -1;
    if (floors === 3) { sx2 = sx + 4 <= W ? sx + 2 : sx - 2; res2.push({ x: sx2, col: { w: 2, stack: [{ t: 'hall', d: 4, n: '階段ホール' }], stair: true } }); }
    let toiletDone = false;
    const gapUp = (types) => (gw) => {
      const cols = [];
      if (!toiletDone && gw >= 1) { cols.push({ w: 1, stack: [{ t: 'storage', d: 2 }, { t: 'toilet', d: 2 }] }); gw -= 1; toiletDone = true; }
      if (gw > 0) cols.push(...fillCols(gw, types, n));
      return cols;
    };
    layRow(1, rowWithReserved(W, res2, gapUp(['western', 'kids', 'wic'])), 0);
    RM(1, 'corridor', 0, n, W, 1);
    let south2;
    if (o.atrium) {
      const ldkCol = south.find((c) => c === ldk); const vx = ldkCol.x, vw = Math.min(4, ldkCol.w - 1);
      south2 = rowWithReserved(W, [{ x: vx, col: { w: vw, stack: [{ t: 'void', d: s }] } }], (gw) => fillCols(gw, ['bedroom', 'kids', 'western'], s));
    } else {
      south2 = [{ w: Math.min(5, W - 6), stack: [{ t: 'bedroom', d: s, n: '主寝室' }] }, ...fillCols(W - Math.min(5, W - 6), ['kids', 'western', 'kids'], s)];
      if (chance(0.5)) south2.reverse();
    }
    layRow(1, south2, n + 1);
    if (!o.atrium || chance(0.5)) { const bw = ri(4, W); const bx = ri(0, W - bw); RM(1, 'balcony', bx, n + 1 + s, bw, 1.5); }
    if (floors === 3) {
      toiletDone = false;
      layRow(2, rowWithReserved(W, [{ x: sx2, col: { w: 2, stack: [{ t: 'hall', d: 4 }] } }], gapUp(['western', 'storage', 'study'])), 0);
      RM(2, 'corridor', 0, n, W, 1);
      layRow(2, fillCols(W, ['western', 'kids', 'western'], s), n + 1);
      const bw = ri(3, W); RM(2, 'balcony', ri(0, W - bw), n + 1 + s, bw, 1.5);
    }
  }
  return { floors, W };
}
function countLDK() {
  let n = 0; for (let fi = 0; fi < plan.floorCount; fi++) n += plan.floors[fi].rooms.filter((r) => ['bedroom', 'western', 'kids', 'study', 'japanese'].includes(r.type)).length;
  return n;
}
const floorLabel = (n) => (n === 1 ? '平屋' : n + '階建て');
function genNormal() {
  const L = layoutNormal(); finalize();
  return `${pick(['南玄関の', '王道の', 'ファミリー向け', 'すっきり', 'ゆったり'])}${countLDK()}LDK（${floorLabel(L.floors)}）`;
}
function genAtrium() { layoutNormal({ floors: 2, atrium: true }); finalize(); return `吹き抜けリビングの${countLDK()}LDK`; }
function genDeckHouse() { layoutNormal({ floors: pick([1, 2]), deck: true }); finalize(); return 'ウッドデッキのある家'; }
function genCourtyard() {
  plan.floorCount = 1;
  RM(0, 'bath', 0, 0, 2, 2); RM(0, 'wash', 0, 2, 2, 2); RM(0, 'storage', 2, 0, 1, 2); RM(0, 'toilet', 2, 2, 1, 2);
  RM(0, 'bedroom', 3, 0, 4, 4, '主寝室'); RM(0, 'wic', 7, 0, 1, 4); RM(0, 'western', 8, 0, 3, 4);
  RM(0, 'corridor', 0, 4, 11, 1);
  RM(0, 'ldk', 0, 5, 4, 7); RM(0, 'deck', 4, 5, 3, 4, '中庭'); RM(0, 'corridor', 4, 9, 3, 1, '縁側'); RM(0, 'entrance', 4, 10, 3, 2);
  RM(0, 'japanese', 7, 5, 4, 4); RM(0, 'kids', 7, 9, 4, 3);
  finalize(); return '中庭のある平屋（コの字型）';
}
function genMachiya() {
  plan.floorCount = 1;
  RM(0, 'wash', 1, 0, 2, 2); RM(0, 'bath', 3, 0, 2, 2);
  RM(0, 'toilet', 1, 2, 1, 2); RM(0, 'storage', 2, 2, 1, 2); RM(0, 'kitchen', 3, 2, 2, 2, '台所');
  RM(0, 'dining', 1, 4, 4, 3, '茶の間'); RM(0, 'deck', 1, 7, 4, 3, '坪庭');
  RM(0, 'japanese', 1, 10, 4, 4, '奥座敷'); RM(0, 'western', 1, 14, 4, 3, 'みせの間');
  RM(0, 'corridor', 0, 0, 1, 17, '通り庭'); RM(0, 'entrance', 0, 17, 2, 2); RM(0, 'study', 2, 17, 3, 2, '帳場');
  finalize(); return '京町家風 うなぎの寝床（坪庭つき）';
}
function genNarrow3() {
  plan.floorCount = 3;
  layRow(0, [{ w: 2, stack: [{ t: 'hall', d: 4 }], stair: true }, { w: 2, stack: [{ t: 'bath', d: 2 }, { t: 'wash', d: 2 }] }, { w: 1, stack: [{ t: 'storage', d: 2 }, { t: 'toilet', d: 2 }] }], 0);
  RM(0, 'corridor', 0, 4, 5, 1); layRow(0, [{ w: 2, stack: [{ t: 'hall', d: 3 }, { t: 'entrance', d: 2 }] }, { w: 3, stack: [{ t: 'bedroom', d: 5 }] }], 5);
  layRow(1, [{ w: 2, stack: [{ t: 'hall', d: 4 }] }, { w: 2, stack: [{ t: 'hall', d: 4 }], stair: true }, { w: 1, stack: [{ t: 'storage', d: 2 }, { t: 'toilet', d: 2 }] }], 0);
  RM(1, 'corridor', 0, 4, 5, 1); RM(1, 'ldk', 0, 5, 5, 5);
  layRow(2, [{ w: 2, stack: [{ t: 'wic', d: 4 }] }, { w: 2, stack: [{ t: 'hall', d: 4 }] }, { w: 1, stack: [{ t: 'storage', d: 4 }] }], 0);
  RM(2, 'corridor', 0, 4, 5, 1); RM(2, 'kids', 0, 5, 2.5, 5); RM(2, 'western', 2.5, 5, 2.5, 5); RM(2, 'balcony', 0, 10, 5, 1.5);
  finalize(); return '3階建ての狭小住宅（2階リビング）';
}
/* ---- ふざけ系 ---- */
function genToilets() {
  layoutNormal({ floors: pick([1, 2]) });
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) if (!isHallT(r.type) && !isOpenT(r.type) && !['bath', 'wash'].includes(r.type) && chance(0.75)) { r.type = 'toilet'; r.fc = ROOM_TYPES.toilet.fc; r.wc = ROOM_TYPES.toilet.wc; }
  finalize({ funny: 'toilets' });
  let n = 0; for (let fi = 0; fi < plan.floorCount; fi++) n += plan.floors[fi].furn.filter((f) => f.t === 'toilet').length;
  return `トイレが${n}個ある家`;
}
function genLongHall() {
  plan.floorCount = 1; const L = pick([30, 36, 44]);
  RM(0, 'storage', L - 8, 0, 1, 2); RM(0, 'toilet', L - 8, 2, 1, 2); RM(0, 'bath', L - 7, 0, 2, 2); RM(0, 'wash', L - 7, 2, 2, 2); RM(0, 'western', L - 5, 0, 5, 4);
  RM(0, 'corridor', 0, 4, L, 1); RM(0, 'entrance', 0, 5, 2, 2);
  RM(0, 'japanese', L - 10, 5, 3, 4); RM(0, 'ldk', L - 7, 5, 7, 5);
  finalize(); return `廊下が${Math.round(L * 0.91)}mもある家`;
}
function genBathCenter() {
  layoutNormal({ floors: pick([1, 2]) });
  const F = plan.floors[0]; const i = F.rooms.findIndex((r) => r.type === 'ldk');
  if (i >= 0) {
    const r = F.rooms[i]; F.rooms.splice(i, 1);
    if (r.w >= r.h) { const a = snapV(r.w * 0.38, 45.5), b = snapV(r.w * 0.24, 45.5); F.rooms.push(mkRoom('living', r.x, r.y, a, r.h), mkRoom('bath', r.x + a, r.y, b, r.h, 'お風呂'), mkRoom('dining', r.x + a + b, r.y, r.w - a - b, r.h, 'ダイニングキッチン')); }
    else { const a = snapV(r.h * 0.38, 45.5), b = snapV(r.h * 0.24, 45.5); F.rooms.push(mkRoom('living', r.x, r.y, r.w, a), mkRoom('bath', r.x, r.y + a, r.w, b, 'お風呂'), mkRoom('dining', r.x, r.y + a + b, r.w, r.h - a - b, 'ダイニングキッチン')); }
  }
  finalize(); return 'リビングの真ん中にお風呂がある家';
}
function genTenBed() {
  plan.floorCount = 1; let k = 1;
  const nb = () => ({ w: 3, stack: [{ t: 'bedroom', d: 3, n: '寝室' + k++ }] });
  layRow(0, [nb(), nb(), { w: 2, stack: [{ t: 'storage', d: 1 }, { t: 'toilet', d: 2 }] }, nb(), nb(), nb()], 0);
  RM(0, 'corridor', 0, 3, 17, 1);
  layRow(0, [nb(), nb(), { w: 2, stack: [{ t: 'hall', d: 1 }, { t: 'entrance', d: 2 }] }, nb(), nb(), nb()], 4);
  finalize(); return '寝室が10部屋ある家（リビングなし）';
}
function genMaze() {
  plan.floorCount = 1; const C = 8, R = 6, cs = 2; const F = plan.floors[0];
  const cells = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) {
    let t = 'hall', n = '';
    if (x === 0 && y === R - 1) t = 'entrance'; if (x === C - 1 && y === 0) { t = 'western'; n = 'ゴール🏆'; }
    cells.push({ x, y, room: RM(0, t, x * cs, y * cs, cs, cs, n || (t === 'hall' ? ' ' : '')), seen: false });
  }
  const at = (x, y) => cells[y * C + x];
  const stack = [at(0, R - 1)]; stack[0].seen = true;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [c.x + dx, c.y + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < C && y < R && !at(x, y).seen);
    if (!nbs.length) { stack.pop(); continue; }
    const [nx, ny] = pick(nbs); const n = at(nx, ny); n.seen = true; stack.push(n);
    const o = nx !== c.x ? 'v' : 'h';
    const d = o === 'v' ? { o, x: Math.max(nx, c.x) * cs * MOD, y: (c.y * cs + cs / 2) * MOD } : { o, x: (c.x * cs + cs / 2) * MOD, y: Math.max(ny, c.y) * cs * MOD };
    F.doors.push(Object.assign({ id: uid(), w: 130, k: 'open', hinge: 0, side: 0, c: '#f2eee6' }, d));
  }
  finalize({ noDoors: true, noWindows: true, maze: true });
  return '迷路の家（右上のゴールをめざせ）';
}
function genChairs() {
  layoutNormal({ floors: pick([1, 2]) }); finalize();
  let n = 0;
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) {
    if (!['ldk', 'western', 'japanese'].includes(r.type)) continue;
    for (let y = r.y + 40; y < r.y + r.h - 30; y += 55) for (let x = r.x + 35; x < r.x + r.w - 30; x += 50) if (tryPlace(fi, r, 'dchair', [{ x, y, r: ri(0, 3) }])) n++;
  }
  return `イスが${n}脚ある家`;
}
function genTvs() {
  layoutNormal({ floors: pick([1, 2]) }); finalize();
  let n = 0;
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) { if (isOpenT(r.type)) continue; for (let k = 0; k < 6; k++) if (tryPlace(fi, r, 'tv', wallCands(r, 'tv', 'any', 'corner'))) n++; }
  return `テレビが${n}台ある家`;
}

/* ---- ドア・窓・家具・照明の自動配置 ---- */
function finalize(o) {
  o = o || {};
  for (let fi = 0; fi < plan.floorCount; fi++) {
    if (!o.noDoors) genDoors(fi);
    if (fi === 0) entranceDoor(0);
    if (!o.noWindows) genWindows(fi);
    for (const r of plan.floors[fi].rooms) furnish(fi, r, o);
    for (const r of plan.floors[fi].rooms) lightRoom(fi, r, o);
    if (o.maze) {
      const F = plan.floors[fi], ent = F.rooms.find((r) => r.type === 'entrance');
      const sw = ent && makeSwitchFor(fi, ent);
      if (sw) F.furn.forEach((f) => { if (FURN[f.t].p === 'ceil') f.sw = sw.id; });
    }
  }
}
function sharedEdge(a, b) {
  const ov = (p0, p1, q0, q1) => [Math.max(p0, q0), Math.min(p1, q1)];
  if (Math.abs(a.x + a.w - b.x) < 1 || Math.abs(b.x + b.w - a.x) < 1) { const c = Math.abs(a.x + a.w - b.x) < 1 ? b.x : a.x; const [s, e] = ov(a.y, a.y + a.h, b.y, b.y + b.h); if (e - s > 1) return { o: 'v', c, a: s, b: e }; }
  if (Math.abs(a.y + a.h - b.y) < 1 || Math.abs(b.y + b.h - a.y) < 1) { const c = Math.abs(a.y + a.h - b.y) < 1 ? b.y : a.y; const [s, e] = ov(a.x, a.x + a.w, b.x, b.x + b.w); if (e - s > 1) return { o: 'h', c, a: s, b: e }; }
  return null;
}
const LIVING_T = ['ldk', 'living', 'dining', 'kitchen'];
const PRIV_T = ['bedroom', 'western', 'kids', 'study', 'japanese'];
function doorPref(t, nt) {
  const H = isHallT(nt);
  switch (t) {
    case 'bath': return nt === 'wash' ? 1 : 0;
    case 'wash': return H ? 1 : LIVING_T.includes(nt) ? 2 : nt === 'toilet' ? 4 : 0;
    case 'toilet': return H ? 1 : nt === 'wash' ? 3 : 0;
    case 'storage': case 'wic': return PRIV_T.includes(nt) ? 1 : H ? 2 : LIVING_T.includes(nt) || nt === 'wash' ? 3 : 0;
    case 'balcony': return PRIV_T.includes(nt) || LIVING_T.includes(nt) ? 1 : H ? 2 : 0;
    case 'deck': return LIVING_T.includes(nt) || nt === 'japanese' ? 1 : H ? 1.5 : 0;
    case 'garage': return nt === 'entrance' ? 1 : H ? 2 : 0;
    case 'void': return 0;
    default: return H ? 1 : LIVING_T.includes(nt) ? 2 : PRIV_T.includes(nt) ? 4 : 0;
  }
}
function genDoors(fi) {
  const F = plan.floors[fi], R = F.rooms;
  const adj = [];
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const e = sharedEdge(R[i], R[j]); if (e && e.b - e.a >= 60) adj.push(Object.assign({ p: R[i], q: R[j] }, e)); }
  const linked = new Set(); const key = (a, b) => (a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id);
  for (const d of F.doors) for (const e of adj) if (e.o === d.o && Math.abs(e.c - lineCoord(d)) < 1 && lineAlong(d) > e.a && lineAlong(d) < e.b) linked.add(key(e.p, e.q));
  const add = (e, r, o) => {
    if (linked.has(key(r, o))) return true;
    const L = e.b - e.a; let kind = 'swing', w = 80;
    const ts = [r.type, o.type];
    if (isHallT(r.type) && isHallT(o.type)) { kind = 'open'; w = Math.min(L - 2, 360); }
    else if (LIVING_T.includes(r.type) && LIVING_T.includes(o.type)) { kind = 'open'; w = Math.min(L - 40, 300); }
    else if (ts.includes('balcony') || ts.includes('deck')) { kind = 'glass'; w = 170; }
    else if (ts.includes('bath')) { kind = 'slide'; w = 75; }
    else if (ts.includes('wash')) { kind = 'slide'; w = 75; }
    else if (ts.includes('toilet')) { kind = 'swing'; w = 70; }
    else if (ts.includes('japanese')) { kind = L >= 200 ? 'slide2' : 'slide'; w = kind === 'slide2' ? 160 : 80; }
    else if (ts.includes('storage') || ts.includes('wic')) { kind = pick(['slide', 'swing']); w = 75; }
    else if (LIVING_T.includes(r.type) || LIVING_T.includes(o.type)) { kind = pick(['swing', 'swing', 'slide']); w = 80; }
    w = Math.min(w, L - 12); if (w < 55) return false;
    const room = isHallT(r.type) ? o : r;
    const cands = kind === 'open' || kind === 'glass' || kind === 'slide2' ? [(e.a + e.b) / 2] : shuffle([e.a + 10 + w / 2, e.b - 10 - w / 2]).concat([(e.a + e.b) / 2]);
    for (let k = 1; k < 12; k++) cands.push(e.a + 10 + w / 2 + k * 15);
    for (const al of cands) {
      if (al - w / 2 < e.a + 4 || al + w / 2 > e.b - 4) continue;
      const pos = e.o === 'h' ? { x: al, y: e.c } : { x: e.c, y: al };
      const rc = e.o === 'h' ? room.y + room.h / 2 : room.x + room.w / 2;
      let side = rc > e.c ? 1 : 0; if (room.type === 'toilet') side ^= 1;
      const d = Object.assign({ id: uid(), o: e.o, w, k: kind, hinge: al - e.a < e.b - al ? 0 : 1, side, c: kind === 'glass' ? '#cfd6dc' : '#f2eee6' }, pos);
      if (openingConflict(d, fi)) continue;
      F.doors.push(d); linked.add(key(r, o)); return true;
    }
    return false;
  };
  const nbs = (r) => adj.filter((e) => e.p === r || e.q === r).map((e) => ({ e, o: e.p === r ? e.q : e.p }));
  for (const e of adj) if (isHallT(e.p.type) && isHallT(e.q.type)) add(e, e.p, e.q);
  for (const r of R) {
    if (isHallT(r.type) || r.type === 'void') continue;
    const c = nbs(r).map((x) => Object.assign(x, { pr: doorPref(r.type, x.o.type) })).filter((x) => x.pr > 0).sort((a, b) => a.pr - b.pr || (b.e.b - b.e.a) - (a.e.b - a.e.a));
    for (const x of c) if (add(x.e, r, x.o)) break;
  }
  for (const e of adj) { const ts = [e.p.type, e.q.type]; if ((ts.includes('japanese') && ts.some((t) => LIVING_T.includes(t))) || (ts.includes('deck') && ts.some((t) => LIVING_T.includes(t)))) add(e, e.p, e.q); }
  // 全部の部屋に行けるかチェックして、行けない部屋にはドアを足す
  for (let guard = 0; guard < 40; guard++) {
    const start = R.find((r) => r.type === 'entrance') || R.find((r) => isHallT(r.type)) || R[0]; if (!start) return;
    const seen = new Set([start.id]); const q = [start];
    while (q.length) { const r = q.shift(); for (const x of nbs(r)) if (!seen.has(x.o.id) && linked.has(key(r, x.o))) { seen.add(x.o.id); q.push(x.o); } }
    const bad = R.filter((r) => !seen.has(r.id) && r.type !== 'void'); if (!bad.length) return;
    let best = null;
    for (const e of adj) {
      const inP = seen.has(e.p.id), inQ = seen.has(e.q.id); if (inP === inQ) continue;
      const out = inP ? e.q : e.p, inn = inP ? e.p : e.q; if (out.type === 'void' || inn.type === 'void') continue;
      const pr = doorPref(out.type, inn.type) || 9; if (!best || pr < best.pr) best = { e, out, inn, pr };
    }
    if (!best || !add(best.e, best.out, best.inn)) return;
  }
}
function entranceDoor(fi) {
  const F = plan.floors[fi]; const ent = F.rooms.find((r) => r.type === 'entrance'); if (!ent) return;
  const edges = roomEdges(ent).sort((a, b) => (b.s === 's') - (a.s === 's'));
  for (const e of edges) {
    const mid = (e.a + e.b) / 2; const ox = e.o === 'h' ? mid : e.c - e.inw * 3, oy = e.o === 'h' ? e.c - e.inw * 3 : mid;
    if (roomAt(fi, ox, oy)) continue;
    const w = Math.min(90, e.b - e.a - 20); if (w < 60) continue;
    const pos = e.o === 'h' ? { x: mid, y: e.c } : { x: e.c, y: mid };
    const d = Object.assign({ id: uid(), o: e.o, w, k: 'swing', hinge: 1, side: e.inw > 0 ? 0 : 1, c: '#4f3b2c' }, pos);
    if (e.o === 'v') d.side = e.inw > 0 ? 0 : 1;
    if (!openingConflict(d, fi)) { F.doors.push(d); return; }
  }
}
function exteriorSpans(fi, r, e) {
  const spans = []; let cur = null;
  for (let al = e.a + 5; al <= e.b - 5; al += 10) {
    const ox = e.o === 'h' ? al : e.c - e.inw * 3, oy = e.o === 'h' ? e.c - e.inw * 3 : al;
    const o = roomAt(fi, ox, oy); const ext = !o || ROOM_TYPES[o.type].outdoor;
    if (ext) { if (cur && al - cur.b <= 10.5) cur.b = al; else { cur = { a: al, b: al }; spans.push(cur); } }
  }
  return spans;
}
function genWindows(fi) {
  const F = plan.floors[fi];
  for (const r of F.rooms) {
    const T = ROOM_TYPES[r.type]; if (T.open || ['storage', 'wic', 'garage'].includes(r.type)) continue;
    for (const e of roomEdges(r)) for (const sp of exteriorSpans(fi, r, e)) {
      const L = sp.b - sp.a + 10; if (L < 100) continue;
      let k = 'normal';
      if (['ldk', 'living', 'dining', 'japanese'].includes(r.type) && (e.s === 's' || L > 400)) k = 'tall';
      if (['bath', 'toilet', 'wash'].includes(r.type)) k = 'small';
      if (['hall', 'corridor', 'entrance'].includes(r.type)) { if (chance(0.5)) continue; k = pick(['small', 'high']); }
      let w = WIN_KINDS[k].w; if (k === 'normal') w = L >= 280 ? 165 : L >= 200 ? 120 : 90; if (k === 'tall') w = Math.min(180, L - 50);
      w = Math.min(w, L - 30); if (w < 45) continue;
      const cnt = L >= 520 && k !== 'small' ? 2 : 1;
      for (let i = 0; i < cnt; i++) {
        const al = Math.round(sp.a - 5 + (L * (i + 1)) / (cnt + 1));
        const pos = e.o === 'h' ? { x: al, y: e.c } : { x: e.c, y: al };
        const K = WIN_KINDS[k]; const win = Object.assign({ id: uid(), o: e.o, w, sill: K.sill, h: K.h, k }, pos);
        if (!openingConflict(win, fi)) F.windows.push(win);
      }
    }
  }
}
function centerCands(a, rot) {
  const out = []; const cx = a.x + a.w / 2, cy = a.y + a.h / 2;
  for (let k = 0; k <= 6; k++) for (const [dx, dy] of k === 0 ? [[0, 0]] : [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, -k], [k, -k], [-k, k]]) out.push({ x: cx + dx * 15, y: cy + dy * 15, r: rot });
  return out;
}
function local2w(f, lx, lz) { const t = f.r * Math.PI / 2, c = Math.cos(t), s = Math.sin(t); return { x: f.x + lx * c + lz * s, y: f.y - lx * s + lz * c }; }
function insideInner(fi, room, f) { const R = furnRect(f); return rectInRoom(room, R, WALL_T / 2 - 0.5) && !doorZones(fi, room).some((z) => rectsOverlap(R, z, 1)); }
/* イスや座布団を置く。under（机など）の下にもぐるのはOK、ほかの家具とは重ねない */
function pushIf(fi, room, f, under) {
  if (!insideInner(fi, room, f)) return null;
  const R = furnRect(f);
  if (plan.floors[fi].furn.some((o) => o !== under && FURN[o.t].p === 'floor' && !FURN[o.t].rug && rectsOverlap(R, padRect(o), 0.01))) return null;
  plan.floors[fi].furn.push(f); return f;
}
function diningSet(fi, r, A) {
  const rot = A.w >= A.h ? 0 : 1; const t = tryPlace(fi, r, 'dtable', centerCands(A, rot)); if (!t) return;
  const sp = [[-35, -60, 0], [35, -60, 0], [-35, 60, 2], [35, 60, 2]];
  for (const [lx, lz, rr] of sp) { const p = local2w(t, lx, lz); pushIf(fi, r, mkFurn('dchair', Math.round(p.x), Math.round(p.y), (rr + t.r) % 4, { c: t.c }), t); }
  const pd = mkFurn('pendant', t.x, t.y, 0); plan.floors[fi].furn.push(pd);
}
function livingSet(fi, r, L) {
  const opts = L.h >= L.w ? [['n', 's'], ['w', 'e']] : [['w', 'e'], ['n', 's']];
  for (const [ts, ss] of opts.concat(opts.map(([a, b]) => [b, a]))) {
    const tv = tryPlace(fi, r, 'tv', wallCands(L, 'tv', ts, 'center')); if (!tv) continue;
    const sofa = tryPlace(fi, r, 'sofa3', wallCands(L, 'sofa3', ss, 'center'));
    if (!sofa) { plan.floors[fi].furn.splice(plan.floors[fi].furn.indexOf(tv), 1); continue; }
    const mx = (tv.x + sofa.x) / 2, my = (tv.y + sofa.y) / 2;
    const rugF = mkFurn('rug', Math.round(mx), Math.round(my), sofa.r % 2, { c: pick(['#8b7aa8', '#b8a07a', '#6f8aa0', '#a8766a', '#7f9a7a']) });
    if (furnFits(fi, r, rugF)) plan.floors[fi].furn.unshift(rugF);
    tryPlace(fi, r, 'ltable', centerCands({ x: mx - 20, y: my - 20, w: 40, h: 40 }, sofa.r % 2));
    break;
  }
  tryPlace(fi, r, 'floorlamp', wallCands(L, 'floorlamp', 'any', 'corner'));
  tryPlace(fi, r, 'plant', wallCands(L, 'plant', 'any', 'corner'));
  if (chance(0.4)) tryPlace(fi, r, 'sofa1', wallCands(L, 'sofa1', 'any', 'corner'));
  if (chance(0.25)) tryPlace(fi, r, 'piano', wallCands(L, 'piano', 'any', 'center'));
}
function deskSet(fi, r) {
  const d = tryPlace(fi, r, 'desk', wallCands(r, 'desk', 'any', 'corner')); if (!d) return;
  const c = local2w(d, 0, 50); pushIf(fi, r, mkFurn('ochair', Math.round(c.x), Math.round(c.y), (d.r + 2) % 4), d);
  const pc = local2w(d, -10, -10); plan.floors[fi].furn.push(mkFurn('pc', Math.round(pc.x), Math.round(pc.y), d.r, { e: FURN.desk.h }));
  const lp = local2w(d, 45, -12); plan.floors[fi].furn.push(mkFurn('desklamp', Math.round(lp.x), Math.round(lp.y), d.r, { e: FURN.desk.h }));
}
function placeWallItem(fi, r, t) {
  const D = FURN[t]; const F = plan.floors[fi];
  for (const e of shuffle(roomEdges(r))) for (const k of shuffle([0.3, 0.5, 0.7])) {
    const al = Math.round(e.a + (e.b - e.a) * k);
    if (al - D.w / 2 < e.a + WALL_T / 2 || al + D.w / 2 > e.b - WALL_T / 2) continue; // 角の壁にめり込まないように
    const ox = e.o === 'h' ? al : e.c - e.inw * 3, oy = e.o === 'h' ? e.c - e.inw * 3 : al, ix = e.o === 'h' ? al : e.c + e.inw * 3, iy = e.o === 'h' ? e.c + e.inw * 3 : al;
    if (wallKind(roomAt(fi, ox, oy), roomAt(fi, ix, iy)) !== 'full') continue;
    if (!wallSpotFree(fi, e.o, e.c, al, D.w / 2, D.e, D.e + D.h)) continue;
    const p = wallItemPos(e.o, e.c, al, e.inw, t);
    const blocked = F.furn.some((f) => FURN[f.t].p !== 'wall' && FURN[f.t].p !== 'ceil' && FURN[f.t].h + f.e > D.e - 5 && (Math.hypot(f.x - p.x, f.y - p.y) < (FURN[f.t].w + D.w) / 2 + 10 || rectsOverlap(padRect(f), furnRect(mkFurn(t, p.x, p.y, p.r)), -1)));
    if (blocked) continue;
    const f = mkFurn(t, p.x, p.y, p.r); F.furn.push(f); return f;
  }
  return null;
}
function curtainsFor(fi, r) {
  for (const w of plan.floors[fi].windows) {
    if (w.w < 150) continue; const e = roomEdges(r).find((e) => e.o === w.o && Math.abs(e.c - lineCoord(w)) < 1 && lineAlong(w) > e.a && lineAlong(w) < e.b); if (!e) continue;
    const p = wallItemPos(w.o, e.c, lineAlong(w), e.inw, 'curtain');
    const cur = mkFurn('curtain', p.x, p.y, p.r, { c: pick(['#c9b48f', '#9fb3c8', '#d9d4c7', '#8fa48a', '#c79a8f']) });
    if (clearForCurtain(fi, r, cur, w.o, e.inw)) plan.floors[fi].furn.push(cur);
  }
}
/* カーテンの前の家具を少し手前にずらす。ずらせない時はカーテンを付けない */
function clearForCurtain(fi, room, cur, o, inw) {
  const F = plan.floors[fi], C = padRect(cur), moved = [];
  const hits = F.furn.filter((f) => FURN[f.t].p === 'floor' && !FURN[f.t].rug && rectsOverlap(padRect(f), C, 0.01));
  for (const f of hits) {
    const R = padRect(f), carrying = F.furn.some((q) => FURN[q.t].p === 'surface' && inRect(q.x, q.y, furnRect(f)));
    const d = o === 'h' ? (inw > 0 ? C.y + C.h - R.y : R.y + R.h - C.y) : (inw > 0 ? C.x + C.w - R.x : R.x + R.w - C.x);
    moved.push([f, f.x, f.y]);
    if (o === 'h') f.y += inw * Math.ceil(d); else f.x += inw * Math.ceil(d);
    const onWall = F.furn.some((q) => FURN[q.t].p === 'wall' && f.e + FURN[f.t].h > q.e && f.e < q.e + FURN[q.t].h && rectsOverlap(padRect(f), furnRect(q), -1)); // ずらした先の壁掛けもよける
    if (carrying || onWall || !furnFits(fi, room, f) || rectsOverlap(padRect(f), C, 0.01)) { for (const [m, x, y] of moved) { m.x = x; m.y = y; } return false; }
  }
  return true;
}
function furnish(fi, r, o) {
  const P = (t, side, mode, area) => tryPlace(fi, r, t, wallCands(area || r, t, side, mode));
  if (o.maze) { if (r.type === 'western') { P('piano', 'any', 'center'); P('plant', 'any', 'corner'); } return; }
  switch (r.type) {
    case 'ldk': {
      const horiz = r.w >= r.h, k = 0.5, flip = chance(0.5);
      const A = horiz ? { x: r.x, y: r.y, w: r.w * k, h: r.h } : { x: r.x, y: r.y, w: r.w, h: r.h * k };
      const B = horiz ? { x: r.x + r.w * k, y: r.y, w: r.w * (1 - k), h: r.h } : { x: r.x, y: r.y + r.h * k, w: r.w, h: r.h * (1 - k) };
      const [K, L] = flip ? [B, A] : [A, B];
      if (!P('kitchen', horiz ? ['n', 's'] : ['w', 'e'], 'corner', K)) P('kitchen', 'any', 'corner');
      P('fridge', 'any', 'corner', K); diningSet(fi, r, K); livingSet(fi, r, L);
      placeWallItem(fi, r, 'clock'); if (chance(0.6)) placeWallItem(fi, r, 'painting'); curtainsFor(fi, r); break;
    }
    case 'living': livingSet(fi, r, r); curtainsFor(fi, r); if (chance(0.5)) placeWallItem(fi, r, 'painting'); break;
    case 'dining': if (!P('kitchen', 'any', 'corner')) P('fridge', 'any', 'corner'); P('fridge', 'any', 'corner'); diningSet(fi, r, r); placeWallItem(fi, r, 'clock'); break;
    case 'kitchen': if (!P('kitchen', 'any', 'corner')) { P('fridge', 'any', 'corner'); } else P('fridge', 'any', 'corner'); P('stool', 'any', 'corner'); break;
    case 'japanese': {
      const kt = chance(0.5) ? 'kotatsu' : 'zataku'; const tb = tryPlace(fi, r, kt, centerCands(r, r.w >= r.h ? 0 : 1));
      if (tb) { const D = FURN[kt]; [[0, -(D.d / 2 + 31), 0], [0, D.d / 2 + 31, 2], [-(D.w / 2 + 31), 0, 1], [D.w / 2 + 31, 0, 3]].forEach(([lx, lz, rr]) => { const p = local2w(tb, lx, lz); pushIf(fi, r, mkFurn('zabuton', Math.round(p.x), Math.round(p.y), (rr + tb.r) % 4), tb); }); }
      if (chance(0.5)) P('butsudan', 'any', 'corner'); else P('chest', 'any', 'corner');
      if (chance(0.5)) placeWallItem(fi, r, 'painting'); break;
    }
    case 'bedroom': P(r.w * r.h > 90000 ? 'bed_d' : 'bed_s', 'any', 'center'); P('chest', 'any', 'corner'); P('floorlamp', 'any', 'corner'); if (chance(0.5)) P('wardrobe', 'any', 'corner'); P('plant', 'any', 'corner'); curtainsFor(fi, r); placeWallItem(fi, r, 'clock'); break;
    case 'western': case 'kids': P('bed_s', 'any', 'corner'); deskSet(fi, r); P('bookshelf', 'any', 'corner'); if (chance(0.5)) P('chest', 'any', 'corner'); if (chance(0.4)) placeWallItem(fi, r, 'painting'); break;
    case 'study': deskSet(fi, r); P('bookshelf', 'any', 'corner'); P('bookshelf', 'any', 'corner'); P('sofa1', 'any', 'corner'); P('plant', 'any', 'corner'); placeWallItem(fi, r, 'painting'); break;
    case 'entrance': P('shoebox', 'any', 'corner'); if (r.w * r.h > 40000) P('plant', 'any', 'corner'); break;
    case 'hall': case 'corridor': if (r.w * r.h > 60000 && chance(0.5)) P('plant', 'any', 'corner'); if (chance(0.35)) placeWallItem(fi, r, 'painting'); break;
    case 'bath': P('bathtub', 'any', 'corner'); break;
    case 'wash': P('washstand', 'any', 'center'); P('washer', 'any', 'corner'); break;
    case 'toilet':
      if (o.funny === 'toilets') { for (let k = 0; k < 40; k++) if (!P('toilet', 'any', 'corner')) break; }
      else P('toilet', 'any', 'center');
      break;
    case 'storage': case 'wic': P(r.type === 'wic' ? 'wardrobe' : 'bookshelf', 'any', 'corner'); P('chest', 'any', 'corner'); break;
    case 'balcony': case 'deck': P('plant', 'any', 'corner'); if (r.type === 'deck') P('sofa1', 'any', 'corner'); break;
  }
}
function lightRoom(fi, r, o) {
  const T = ROOM_TYPES[r.type]; if (T.outdoor || r.type === 'void') return;
  const F = plan.floors[fi];
  if (o.maze) { F.furn.push(mkFurn(r.type === 'western' ? 'ceilinglight' : 'downlight', r.x + r.w / 2, r.y + r.h / 2, 0)); return; }
  const lights = [];
  const small = ['bath', 'toilet', 'wash', 'storage', 'wic', 'entrance', 'hall', 'corridor'].includes(r.type);
  if (small) {
    const long = Math.max(r.w, r.h), n = Math.max(1, Math.round(long / 200));
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; lights.push(mkFurn('downlight', Math.round(r.w >= r.h ? r.x + r.w * k : r.x + r.w / 2), Math.round(r.w >= r.h ? r.y + r.h / 2 : r.y + r.h * k), 0)); }
  } else {
    let cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const pd = F.furn.find((f) => f.t === 'pendant' && inRect(f.x, f.y, r));
    if (pd && Math.hypot(pd.x - cx, pd.y - cy) < 120) { if (r.w >= r.h) cx = pd.x < cx ? r.x + r.w * 0.75 : r.x + r.w * 0.25; else cy = pd.y < cy ? r.y + r.h * 0.75 : r.y + r.h * 0.25; }
    // 背の高いキッチンの吊り戸などに重なる時は、少しずらす
    const clear = (x, y) => !F.furn.some((f) => FURN[f.t].p === 'floor' && f.e + FURN[f.t].h > CEIL_H - 13 && rectsOverlap(furnRect(mkFurn('ceilinglight', x, y, 0)), furnRect(f), -2));
    const spot = [[cx, cy], ...centerCands(r, 0).map((c) => [c.x, c.y])].find(([x, y]) => clear(x, y)) || [cx, cy];
    lights.push(mkFurn('ceilinglight', Math.round(spot[0]), Math.round(spot[1]), 0));
  }
  for (const l of lights) { F.furn.push(l); autoSwitch(fi, l); }
  F.furn.filter((f) => f.t === 'pendant' && !f.sw && inRect(f.x, f.y, r)).forEach((p) => autoSwitch(fi, p));
}

/* =========================================================
   3D：テクスチャ・素材・家具モデル（Three.js r128）
   ========================================================= */
const G3 = { tex: {}, mats: new Map(), geos: new Map(), ready: false };
const cm = (v) => v / 100;
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t;
}
function initTextures() {
  if (G3.ready) return; G3.ready = true;
  const R = seeded(12345);
  const noise = (x, w, h, a, b, n) => { for (let i = 0; i < n; i++) { const v = Math.floor(a + R() * (b - a)); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } };
  G3.tex.wood = canvasTex(512, 512, (x, w, h) => {
    const rows = 6, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      let px = -R() * 300;
      while (px < w) {
        const len = 260 + R() * 260, v = Math.floor(205 + R() * 45);
        x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(px, r * ph, len, ph);
        for (let k = 0; k < 14; k++) { const yy = r * ph + R() * ph; x.strokeStyle = `rgba(0,0,0,${0.03 + R() * 0.06})`; x.lineWidth = 1 + R() * 1.5; x.beginPath(); x.moveTo(px, yy); x.bezierCurveTo(px + len * 0.3, yy + (R() - 0.5) * 8, px + len * 0.7, yy + (R() - 0.5) * 8, px + len, yy); x.stroke(); }
        x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px, r * ph, 2, ph); px += len;
      }
      x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, r * ph, w, 2);
    }
  });
  G3.tex.tatami = canvasTex(256, 512, (x, w, h) => {
    x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(0,0,0,${0.04 + R() * 0.05})`; x.fillRect(0, y, w, 1); }
    x.fillStyle = '#4a4a4a'; x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, w, 2);
  });
  G3.tex.tile = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#9c9c9c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = Math.floor(235 + R() * 15); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
    noise(x, w, h, 200, 250, 600);
  });
  G3.tex.stone = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = Math.floor(190 + R() * 50); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
    noise(x, w, h, 140, 240, 3000);
  });
  G3.tex.deck = canvasTex(256, 256, (x, w, h) => {
    for (let r = 0; r < 4; r++) { const v = Math.floor(200 + R() * 40); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, r * 64, w, 60); x.fillStyle = '#333'; x.fillRect(0, r * 64 + 60, w, 4); for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, r * 64 + R() * 60, w, 1); } }
  });
  G3.tex.carpet = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#e0e0e0'; x.fillRect(0, 0, w, h); noise(x, w, h, 180, 255, 4000); });
  G3.tex.fabric = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 2) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, i, w, 1); } for (let i = 0; i < w; i += 2) { x.fillStyle = 'rgba(0,0,0,.035)'; x.fillRect(i, 0, 1, h); } noise(x, w, h, 200, 255, 800); });
  G3.tex.woodF = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { const xx = R() * w; x.strokeStyle = `rgba(0,0,0,${0.03 + R() * 0.07})`; x.lineWidth = 1 + R() * 2; x.beginPath(); x.moveTo(xx, 0); x.bezierCurveTo(xx + (R() - 0.5) * 20, h * 0.3, xx + (R() - 0.5) * 20, h * 0.7, xx + (R() - 0.5) * 10, h); x.stroke(); } });
  G3.tex.grass = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#5f8f45'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const g = Math.floor(110 + R() * 80); x.fillStyle = `rgb(${Math.floor(g * 0.55)},${g},${Math.floor(g * 0.35)})`; x.fillRect(R() * w, R() * h, 1, 2 + R() * 3); } });
  G3.tex.grass.repeat.set(40, 40);
}
function mat(color, o) {
  o = o || {};
  const key = [color, o.map ? o.map.uuid : '', o.r == null ? 0.75 : o.r, o.m || 0, o.e || '', o.ei || 1, o.op == null ? 1 : o.op, o.ds ? 1 : 0, o.basic ? 1 : 0, o.low ? 1 : 0].join('|');
  let m = G3.mats.get(key); if (m) return m;
  if (o.basic) m = new THREE.MeshBasicMaterial({ color: lc(color), map: o.map || null });
  else m = new THREE.MeshStandardMaterial({ color: lc(color), roughness: o.r == null ? 0.75 : o.r, metalness: o.m || 0, map: o.map || null });
  if (o.e) { m.emissive = lc(o.e); m.emissiveIntensity = o.ei || 1; }
  if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.ds) m.side = THREE.DoubleSide;
  if (o.low) m.userData.zfLow = true;
  G3.mats.set(key, m); return m;
}
const lc = (c) => new THREE.Color(c).convertSRGBToLinear();
function ownMat(color, o) { o = o || {}; const m = new THREE.MeshStandardMaterial({ color: lc(color), roughness: o.r == null ? 0.5 : o.r, metalness: o.m || 0 }); m.emissive = lc(o.e || '#000000'); m.emissiveIntensity = o.ei || 1; if (o.op != null) { m.transparent = true; m.opacity = o.op; } if (o.ds) m.side = THREE.DoubleSide; m.userData.own = true; return m; }
const WOOD = (c) => mat(c, { map: G3.tex.woodF, r: 0.6 });
const FAB = (c) => mat(c, { map: G3.tex.fabric, r: 0.95 });
const M_WHITE = () => mat('#f4f4f2', { r: 0.45 });
const M_METAL = () => mat('#b9bec4', { m: 0.75, r: 0.3 });
const M_CHROME = () => mat('#e2e6ea', { m: 0.9, r: 0.15 });
const M_DARK = () => mat('#26282c', { r: 0.45, m: 0.2 });
const M_BLACK = () => mat('#0e0f11', { r: 0.3 });
const M_GLASS = () => mat('#cfe9f7', { op: 0.28, r: 0.05, m: 0.1 });
const M_WATER = () => mat('#6fb6e0', { op: 0.55, r: 0.05, m: 0.1 });
function darker(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k == null ? 0.7 : k); return '#' + c.getHexString(); }

function geoKey(k, mk) { let g = G3.geos.get(k); if (!g) { g = mk(); G3.geos.set(k, g); } return g; }
const gBox = (w, h, d) => geoKey(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(cm(w), cm(h), cm(d)));
const gCyl = (rt, rb, h, s, open) => geoKey(`c${rt}|${rb}|${h}|${s}|${open ? 1 : 0}`, () => new THREE.CylinderGeometry(cm(rt), cm(rb), cm(h), s || 16, 1, !!open));
const gSph = (r, s) => geoKey(`s${r}|${s}`, () => new THREE.SphereGeometry(cm(r), s || 12, Math.max(6, (s || 12) * 0.75 | 0)));
const gTor = (r, t, s) => geoKey(`t${r}|${t}|${s}`, () => new THREE.TorusGeometry(cm(r), cm(t), 8, s || 24));
const gPlane = (w, h) => geoKey(`p${w}|${h}`, () => new THREE.PlaneGeometry(cm(w), cm(h)));
function gRBox(w, h, d, r) {
  return geoKey(`r${w}|${h}|${d}|${r}`, () => {
    r = Math.min(r, w / 2 - 0.2, h / 2 - 0.2, d / 2 - 0.2);
    const W = cm(w) / 2 - cm(r), H = cm(h) / 2 - cm(r), q = Math.min(W, H) * 0.35, s = new THREE.Shape();
    s.moveTo(-W + q, -H); s.lineTo(W - q, -H); s.quadraticCurveTo(W, -H, W, -H + q); s.lineTo(W, H - q); s.quadraticCurveTo(W, H, W - q, H); s.lineTo(-W + q, H); s.quadraticCurveTo(-W, H, -W, H - q); s.lineTo(-W, -H + q); s.quadraticCurveTo(-W, -H, -W + q, -H);
    const dep = Math.max(0.001, cm(d) - 2 * cm(r));
    const g = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelThickness: cm(r), bevelSize: cm(r), bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -dep / 2); g.computeVertexNormals(); return g;
  });
}
/* 浴槽の壁：角丸の四角から内側をくり抜いた筒（底面がy=0） */
function gTubWall(w, h, d, t, r) {
  return geoKey(`tub${w}|${h}|${d}|${t}|${r}`, () => {
    const W = cm(w) / 2, D = cm(d) / 2, R = cm(r), iw = W - cm(t), id = D - cm(t), s = new THREE.Shape();
    s.moveTo(-W + R, -D); s.lineTo(W - R, -D); s.quadraticCurveTo(W, -D, W, -D + R); s.lineTo(W, D - R); s.quadraticCurveTo(W, D, W - R, D); s.lineTo(-W + R, D); s.quadraticCurveTo(-W, D, -W, D - R); s.lineTo(-W, -D + R); s.quadraticCurveTo(-W, -D, -W + R, -D);
    const hole = new THREE.Path(); hole.moveTo(-iw, -id); hole.lineTo(-iw, id); hole.lineTo(iw, id); hole.lineTo(iw, -id); hole.lineTo(-iw, -id); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: cm(h), bevelEnabled: false, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); return g;
  });
}
function addM(g, geo, m, x, y, z) { const me = new THREE.Mesh(geo, m); me.position.set(cm(x), cm(y), cm(z)); g.add(me); return me; }
const B = (g, w, h, d, x, y, z, m) => addM(g, gBox(w, h, d), m, x, y + h / 2, z);
const CY = (g, r, h, x, y, z, m, s, rt) => addM(g, gCyl(rt == null ? r : rt, r, h, s), m, x, y + h / 2, z);
const RB = (g, w, h, d, r, x, y, z, m) => addM(g, gRBox(w, h, d, r), m, x, y + h / 2, z);
const SP = (g, r, x, y, z, m, sx, sy, sz, s) => { const me = addM(g, gSph(r, s), m, x, y, z); me.scale.set(sx || 1, sy || 1, sz || 1); return me; };
function pivot(g, x, y, z) { const p = new THREE.Group(); p.position.set(cm(x), cm(y), cm(z)); g.add(p); return p; }

/* 画面（テレビ・パソコン）用のキャンバス */
function makeScreen(g, w, h, x, y, z, ghost) {
  if (ghost) { const me = addM(g, gPlane(w, h), M_BLACK(), x, y, z); return null; }
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const ctx = c.getContext('2d');
  ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff }); m.userData.own = true;
  const me = new THREE.Mesh(new THREE.PlaneGeometry(cm(w), cm(h)), m); me.position.set(cm(x), cm(y), cm(z)); me.userData.ownGeo = true; g.add(me);
  return { mesh: me, c, ctx, tex, t: 0 };
}

/* ---------- 家具のモデル（正面が+Z、床がy=0、単位cm） ---------- */
const BUILD = {
  dchair(c) {
    const g = new THREE.Group(), W = WOOD(c);
    for (const [x, z] of [[-18, -20], [18, -20], [-18, 20], [18, 20]]) CY(g, 1.8, 43, x, 0, z, W, 10, 1.5);
    RB(g, 44, 4, 46, 1.5, 0, 42, 2, W); RB(g, 38, 3.5, 38, 1.5, 0, 46, 3, FAB('#ece4d6'));
    B(g, 3.2, 42, 3.2, -19, 44, -21.5, W); B(g, 3.2, 42, 3.2, 19, 44, -21.5, W);
    B(g, 40, 11, 2.4, 0, 73, -22, W); B(g, 40, 4, 2, 0, 58, -22, W);
    return g;
  },
  ochair(c) {
    const g = new THREE.Group(), F = FAB(c), D = M_DARK();
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const leg = B(g, 4, 3, 28, Math.sin(a) * 14, 5, Math.cos(a) * 14, D); leg.rotation.y = a; SP(g, 2.5, Math.sin(a) * 28, 2.5, Math.cos(a) * 28, M_BLACK()); }
    CY(g, 2.4, 30, 0, 8, 0, M_CHROME(), 12); B(g, 30, 4, 30, 0, 38, 0, D);
    RB(g, 50, 9, 48, 4, 0, 40, 2, F);
    const bk = RB(g, 46, 52, 8, 4, 0, 52, -24, F); bk.rotation.x = -0.1;
    B(g, 4, 18, 4, -24, 44, -20, D); B(g, 4, 18, 4, -24, 44, -20, D);
    for (const s of [-1, 1]) { B(g, 3, 18, 3, s * 25, 40, -4, D); RB(g, 6, 3, 26, 1.2, s * 25, 58, -2, D); }
    return g;
  },
  stool(c) {
    const g = new THREE.Group(), W = WOOD(c);
    for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) CY(g, 1.7, 62, x, 0, z, W, 8, 1.4);
    const ring = addM(g, gTor(15, 0.8, 24), M_METAL(), 0, 24, 0); ring.rotation.x = Math.PI / 2;
    CY(g, 19, 4, 0, 61, 0, W, 24); CY(g, 17, 2, 0, 64, 0, FAB(darker(c, 0.6)), 24);
    return g;
  },
  sofa1(c) { return sofaBuild(c, 1, 86, 86); },
  sofa3(c) { return sofaBuild(c, 3, 205, 90); },
  zabuton(c) { const g = new THREE.Group(); RB(g, 55, 8, 60, 3.5, 0, 0, 0, FAB(c)); SP(g, 1.5, 0, 8, 0, mat('#d8b04a', { r: 0.4 })); return g; },
  dtable(c) {
    const g = new THREE.Group(), W = WOOD(c);
    RB(g, 140, 3.5, 80, 1, 0, 68.5, 0, W);
    for (const [x, z] of [[-62, -32], [62, -32], [-62, 32], [62, 32]]) B(g, 5, 68.5, 5, x, 0, z, W);
    B(g, 118, 7, 2, 0, 61, -33, W); B(g, 118, 7, 2, 0, 61, 33, W); B(g, 2, 7, 60, -63, 61, 0, W); B(g, 2, 7, 60, 63, 61, 0, W);
    return g;
  },
  ltable(c) {
    const g = new THREE.Group(), W = WOOD(c);
    RB(g, 100, 4, 50, 1.2, 0, 36, 0, W); B(g, 92, 2, 42, 0, 9, 0, W);
    for (const [x, z] of [[-45, -20], [45, -20], [-45, 20], [45, 20]]) B(g, 4, 36, 4, x, 0, z, W);
    B(g, 22, 2.5, 15, 22, 11, 2, mat('#c9563c', { r: 0.6 })); B(g, 20, 2, 14, 22, 13.5, 2, mat('#e8e2d0', { r: 0.7 }));
    return g;
  },
  zataku(c) {
    const g = new THREE.Group(), W = mat(c, { map: G3.tex.woodF, r: 0.25 });
    RB(g, 120, 4, 75, 1.5, 0, 29, 0, W);
    for (const [x, z] of [[-52, -30], [52, -30], [-52, 30], [52, 30]]) B(g, 7, 29, 7, x, 0, z, W);
    B(g, 100, 4, 2, 0, 25, -31, W); B(g, 100, 4, 2, 0, 25, 31, W);
    CY(g, 3.5, 7, 15, 33, 5, mat('#f2efe8', { r: 0.3 }), 14, 4); CY(g, 6, 1, -20, 33, 0, mat('#7a3b2a', { r: 0.4 }), 16);
    return g;
  },
  kotatsu(c) {
    const g = new THREE.Group(), W = WOOD('#a2774f');
    for (const [x, z] of [[-34, -34], [34, -34], [-34, 34], [34, 34]]) B(g, 6, 35.6, 6, x, 0, z, W);
    const futon = ownMat(c, { r: 0.95 }); futon.map = G3.tex.fabric;
    RB(g, 112, 34, 112, 7, 0, 2, 0, futon); RB(g, 86, 3, 86, 1, 0, 37, 0, W);
    const mk = SP(g, 3.5, 20, 42, 10, mat('#f08a24', { r: 0.6 })); SP(g, 3.5, 26, 42, 4, mat('#f08a24', { r: 0.6 })); void mk;
    g.userData.heat = futon; return g;
  },
  desk(c) {
    const g = new THREE.Group(), T = WOOD(c), D = M_DARK();
    RB(g, 120, 3, 60, 0.8, 0, 69, 0, T);
    for (const s of [-1, 1]) { B(g, 4, 69, 4, s * 56, 0, -26, D); B(g, 4, 69, 4, s * 56, 0, 26, D); B(g, 4, 4, 52, s * 56, 6, 0, D); }
    B(g, 108, 18, 2, 0, 50, -27, D);
    B(g, 38, 16, 54, 36, 52, 0, T); B(g, 14, 1.5, 1.5, 36, 59, 27.5, M_CHROME());
    return g;
  },
  tv(c, f, ghost) {
    const g = new THREE.Group(), W = WOOD(c), D = mat(darker(c, 0.75), { map: G3.tex.woodF, r: 0.55 });
    B(g, 150, 34, 40, 0, 5, 0, W); for (const x of [-70, 70]) B(g, 4, 5, 34, x, 0, 0, M_DARK());
    B(g, 70, 15, 1, -36, 12, 20.2, D); B(g, 70, 15, 1, 36, 12, 20.2, D); B(g, 12, 1.2, 1.2, -36, 19, 21, M_CHROME()); B(g, 12, 1.2, 1.2, 36, 19, 21, M_CHROME());
    B(g, 30, 1.5, 20, 0, 39, -4, M_DARK()); B(g, 6, 10, 3, 0, 40, -8, M_DARK());
    B(g, 123.5, 72, 4, 0, 47, -8, M_BLACK());
    const sc = makeScreen(g, 120, 68, 0, 47 + 36, -5.6, ghost);
    B(g, 8, 1, 3, 0, 47.5, -5.6, mat('#666', { r: 0.4 }));
    g.userData.screen = sc; return g;
  },
  pc(c, f, ghost) {
    const g = new THREE.Group(), D = mat(c, { r: 0.4, m: 0.2 });
    B(g, 20, 1, 15, 0, 0, -8, D); B(g, 4, 16, 2.5, 0, 1, -12, D);
    B(g, 55, 33, 2.4, 0, 12, -10, M_BLACK());
    const sc = makeScreen(g, 53, 30, 0, 12 + 16.5, -8.45, ghost);
    B(g, 42, 1.6, 13, 0, 0, 7, mat('#d8dbe0', { r: 0.5 })); B(g, 38, 0.6, 10, 0, 1.6, 7, mat('#3a3d42', { r: 0.6 }));
    RB(g, 6, 3, 10, 1.5, 26, 0, 7, mat('#e8e8e8', { r: 0.4 }));
    g.userData.screen = sc; return g;
  },
  fridge(c) {
    const g = new THREE.Group(), Bd = mat(c, { r: 0.3, m: 0.15 });
    B(g, 65, 180, 62, 0, 2, -3, Bd); B(g, 60, 2, 56, 0, 0, -3, M_DARK());
    const inner = mat('#eef6fb', { e: '#d9eef8', ei: 0.35, r: 0.4 });
    B(g, 59, 102, 0.5, 0, 74, 28.3, inner);
    for (const y of [100, 125, 150]) B(g, 58, 0.8, 2.5, 0, y, 29.5, M_GLASS());
    const R = seeded(hashStr('fridge')); for (let k = 0; k < 9; k++) B(g, 6 + R() * 6, 8 + R() * 12, 2.5, -24 + R() * 48, [76, 101, 126, 151][k % 4], 29.6, mat(pick(['#e0533b', '#f2c94c', '#7ac36a', '#ffffff', '#6aa3e0'])));
    const pv = pivot(g, 32.5, 0, 28); const door = B(pv, 65, 104, 4, -32.5, 72, 2, Bd); void door;
    B(pv, 2, 40, 2.5, -60, 120, 5.2, M_CHROME());
    B(g, 65, 66, 4, 0, 4, 30, Bd); B(g, 40, 2, 2.5, 0, 62, 33, M_CHROME());
    g.userData.tw = [{ o: pv, p: 'ry', a: 0, b: 1.75 }];
    return g;
  },
  washer(c) {
    const g = new THREE.Group(), Bd = mat(c, { r: 0.35 });
    RB(g, 60, 92, 60, 2, 0, 0, 0, Bd); B(g, 60, 12, 55, 0, 92, -2, Bd); B(g, 50, 8, 1, 0, 94, 26, mat('#33373d', { r: 0.3 }));
    CY(g, 1.5, 1, 18, 97, 26.5, mat('#4ec3ff', { e: '#4ec3ff', ei: 0.8 }), 10);
    const ring = addM(g, gTor(20, 2.4, 32), M_CHROME(), 0, 50, 29.6); void ring;
    const drum = new THREE.Mesh(gCyl(18, 18, 2, 18), mat('#7d8790', { m: 0.6, r: 0.35 })); drum.rotation.x = Math.PI / 2; drum.position.set(0, cm(50), cm(29.6)); g.add(drum);
    for (let k = 0; k < 3; k++) { const fin = new THREE.Mesh(gBox(26, 0.3, 3), mat('#c9d3da', { m: 0.5, r: 0.3 })); fin.rotation.y = (k / 3) * Math.PI; fin.position.y = cm(1.1 + k * 0.01); drum.add(fin); }
    const gl = new THREE.Mesh(gCyl(18, 18, 0.6, 24), M_GLASS()); gl.rotation.x = Math.PI / 2; gl.position.set(0, cm(50), cm(31.2)); g.add(gl);
    g.userData.drum = drum; return g;
  },
  kitchen(c) {
    const g = new THREE.Group(), Bd = mat(c, { r: 0.45 }), top = mat('#e9e7e3', { r: 0.25, m: 0.05 }), dk = mat(darker(c, 0.85), { r: 0.45 });
    B(g, 255, 80, 60, 0, 0, 0, Bd); B(g, 255, 8, 56, 0, 0, -2, M_DARK());
    for (let i = 0; i < 5; i++) { const x = -102 + i * 51; B(g, 49, 60, 1, x, 12, 30.3, dk); B(g, 30, 1.5, 1.5, x, 66, 31.2, M_CHROME()); }
    B(g, 255, 4, 65, 0, 80, 0, top);
    B(g, 70, 1, 42, -60, 84, 2, mat('#a9b2ba', { m: 0.85, r: 0.25 })); B(g, 62, 0.5, 34, -60, 84.6, 2, mat('#6d767e', { m: 0.8, r: 0.3 }));
    CY(g, 1.8, 28, -60, 84, -22, M_CHROME(), 10); const sp = B(g, 3, 3, 22, -60, 110, -12, M_CHROME()); void sp;
    const water = CY(g, 0.7, 26, -60, 84, -2, M_WATER(), 8); water.visible = false;
    B(g, 70, 1, 52, 55, 84, 2, mat('#111317', { r: 0.12, m: 0.3 }));
    for (const [x, z] of [[40, -6], [70, -6], [55, 14]]) { const t = addM(g, gTor(8, 0.5, 20), mat('#5a5f66', { r: 0.4 }), x, 85.2, z); t.rotation.x = Math.PI / 2; }
    B(g, 255, 66, 1, 0, 84, -29.5, mat('#f6f4ef', { map: G3.tex.tile, r: 0.4 }));
    B(g, 80, 35, 48, 55, 175, -8, mat('#dfe2e5', { m: 0.4, r: 0.35 })); B(g, 30, 25, 30, 55, 210, -14, mat('#dfe2e5', { m: 0.4, r: 0.35 }));
    for (const x of [-87, -30]) { B(g, 55, 70, 35, x, 160, -12, Bd); B(g, 53, 68, 1, x, 161, 5.6, dk); B(g, 1.5, 12, 1.5, x + 22, 165, 6.5, M_CHROME()); }
    B(g, 32, 70, 35, 111.5, 160, -12, Bd);
    g.userData.water = water; return g;
  },
  washstand(c) {
    const g = new THREE.Group(), Bd = mat(c, { r: 0.4 });
    B(g, 75, 78, 50, 0, 0, -2, Bd); B(g, 35, 66, 1, -18, 6, 23.3, mat(darker(c, 0.9))); B(g, 35, 66, 1, 18, 6, 23.3, mat(darker(c, 0.9)));
    B(g, 75, 4, 55, 0, 78, 0, M_WHITE()); CY(g, 18, 0.6, 0, 82, 4, mat('#e7eef2', { r: 0.2 }), 24);
    CY(g, 1.4, 16, 0, 82, -16, M_CHROME(), 10); B(g, 2.5, 2.5, 10, 0, 96, -11, M_CHROME());
    const water = CY(g, 0.6, 12, 0, 82, -7, M_WATER(), 8); water.visible = false;
    B(g, 75, 85, 14, 0, 100, -20, Bd); B(g, 70, 70, 0.8, 0, 105, -12.6, mat('#c6d2d9', { m: 0.95, r: 0.05 }));
    B(g, 70, 5, 4, 0, 178, -14, mat('#fffbea', { e: '#fff3c8', ei: 0.8 }));
    g.userData.water = water; return g;
  },
  toilet(c) {
    const g = new THREE.Group(), P = mat(c, { r: 0.2 });
    RB(g, 40, 38, 20, 3, 0, 42, -26, P); RB(g, 42, 3, 22, 1.5, 0, 80, -26, P); B(g, 6, 2, 2, 14, 72, -15.5, M_CHROME());
    const ped = CY(g, 12, 30, 0, 0, 0, P, 20, 14); ped.scale.z = 1.4;
    const bowl = CY(g, 19, 12, 0, 30, 4, P, 24, 21); bowl.scale.z = 1.45;
    const seat = addM(g, gTor(15, 3, 24), mat('#fbfbfa', { r: 0.3 }), 0, 43, 6); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.35;
    const water = CY(g, 13, 0.4, 0, 40.5, 6, M_WATER(), 20); water.scale.z = 1.35;
    const lid = CY(g, 18, 1.4, 0, 44.5, -10, mat('#fbfbfa', { r: 0.3 }), 24); lid.scale.z = 1.4; lid.rotation.x = -1.35; lid.position.set(0, cm(62), cm(-13));
    g.userData.swirl = water; return g;
  },
  bathtub(c) {
    const g = new THREE.Group(), P = mat(c, { r: 0.2 });
    addM(g, gTubWall(160, 58, 80, 8, 3), P, 0, 0, 0); // 外側の壁（中は空洞）
    B(g, 144, 13, 64, 0, 0, 0, mat(darker(c, 0.92), { r: 0.25 })); // 底
    // お湯は空の時は底の中に隠しておく
    const water = B(g, 143.6, 1, 63.6, 0, 0, 0, mat('#78c3ea', { op: 0.6, r: 0.05 })); water.position.y = cm(9);
    CY(g, 1.8, 14, 70, 58, -38, M_CHROME(), 10); B(g, 3, 3, 12, 70, 70, -33, M_CHROME());
    B(g, 22, 10, 12, -55, 58, -34, mat('#f7d86a', { r: 0.5 }));
    g.userData.tw = [{ o: water, p: 'py', a: cm(9), b: cm(48) }];
    return g;
  },
  bed_s(c) { return bedBuild(c, 100); },
  bed_d(c) { return bedBuild(c, 145); },
  bookshelf(c, f) {
    const g = new THREE.Group(), W = WOOD(c);
    B(g, 90, 180, 2, 0, 0, -14, W); B(g, 2, 180, 30, -44, 0, 0, W); B(g, 2, 180, 30, 44, 0, 0, W);
    const R = seeded(hashStr(f ? f.id : 'bk'));
    for (let i = 0; i < 6; i++) B(g, 86, 2, 28, 0, i * 35.6, 0, W);
    for (let s = 0; s < 4; s++) { let x = -42; const y = 2 + s * 35.6; while (x < 38) { const bw = 2.5 + R() * 4, bh = 20 + R() * 12; if (x + bw > 42) break; if (R() < 0.1) { x += 6; continue; } B(g, bw, bh, 18 + R() * 6, x + bw / 2, y, 2, mat(['#a33a2e', '#2e5ea3', '#e4c35a', '#3d7a4a', '#ececec', '#4a3b6b', '#c46a2a', '#222'][Math.floor(R() * 8)], { r: 0.8 })); x += bw + 0.3; } }
    return g;
  },
  chest(c) {
    const g = new THREE.Group(), W = WOOD(c), D = WOOD(darker(c, 0.85));
    B(g, 80, 86, 40, 0, 4, -1, W); RB(g, 82, 2, 42, 0.8, 0, 88, 0, W);
    for (const x of [-37, 37]) for (const z of [-17, 17]) B(g, 4, 4, 4, x, 0, z, M_DARK());
    for (let i = 1; i < 4; i++) { B(g, 76, 19, 1.5, 0, 6 + i * 20.5, 19.6, D); B(g, 16, 1.5, 1.5, 0, 15 + i * 20.5, 20.8, M_CHROME()); }
    const dr = new THREE.Group(); g.add(dr); B(dr, 76, 19, 1.5, 0, 6, 19.6, D); B(dr, 16, 1.5, 1.5, 0, 15, 20.8, M_CHROME()); B(dr, 74, 14, 36, 0, 8, 1, W);
    const R = seeded(hashStr(c)); for (let k = 0; k < 5; k++) B(dr, 10, 4, 8, -30 + k * 14, 22, 5 - R() * 8, mat(['#f2f2f2', '#3d5a80', '#e07a5f', '#81b29a', '#f4f1de'][k]));
    g.userData.tw = [{ o: dr, p: 'pz', a: 0, b: cm(32) }];
    return g;
  },
  wardrobe(c) { return cabinetBuild(c, 100, 200, 60, true); },
  shoebox(c) { return cabinetBuild(c, 90, 100, 36, false); },
  floorlamp(c) {
    const g = new THREE.Group(); CY(g, 15, 3, 0, 0, 0, M_DARK(), 24); CY(g, 1.2, 128, 0, 3, 0, M_METAL(), 8);
    const shade = ownMat(c, { r: 0.9, ds: true, e: '#ffcf8a', ei: 0.5 }); addM(g, gCyl(14, 20, 28, 24, true), shade, 0, 145, 0);
    const bulb = ownMat('#fff6e0', { e: '#ffe0a0', ei: 1.2 }); SP(g, 4.5, 0, 142, 0, bulb);
    g.userData.light = { y: 145, col: 0xffcf8a, int: 0.9, dist: 6, mats: [[bulb, 1.2], [shade, 0.5]] }; return g;
  },
  desklamp(c) {
    const g = new THREE.Group(), M = mat(c, { r: 0.4, m: 0.3 });
    CY(g, 7, 2, 0, 0, -4, M, 20); const a1 = B(g, 2, 26, 2, 0, 2, -4, M); a1.rotation.x = 0.35;
    const a2 = B(g, 2, 18, 2, 0, 24, 2, M); a2.position.set(0, cm(33), cm(4)); a2.rotation.x = 1.1;
    addM(g, gCyl(3, 7, 8, 16, true), mat(c, { r: 0.4, m: 0.3, ds: true }), 0, 37, 10).rotation.x = 0.4;
    const bulb = ownMat('#fff6e0', { e: '#ffe6b0', ei: 1.4 }); SP(g, 2.6, 0, 34.5, 11, bulb);
    g.userData.light = { y: 32, z: 11, col: 0xffe2b0, int: 0.55, dist: 3, mats: [[bulb, 1.4]] }; return g;
  },
  ceilinglight() {
    const g = new THREE.Group(); CY(g, 22, 3, 0, 9, 0, M_WHITE(), 28);
    const dome = ownMat('#fbfaf6', { e: '#fff8ea', ei: 0.9, r: 0.3 }); SP(g, 28, 0, 9, 0, dome, 1, 0.3, 1, 28);
    g.userData.light = { y: -20, col: 0xfff4e2, int: 1.15, dist: 9, mats: [[dome, 0.9]] }; return g;
  },
  downlight() {
    const g = new THREE.Group(); const r = addM(g, gTor(6.5, 1, 20), M_WHITE(), 0, 2.5, 0); r.rotation.x = Math.PI / 2;
    const disc = ownMat('#fffdf5', { e: '#fff5dc', ei: 1.2 }); CY(g, 5.5, 0.6, 0, 2.2, 0, disc, 20);
    g.userData.light = { y: -15, col: 0xfff0d6, int: 0.7, dist: 6, mats: [[disc, 1.2]] }; return g;
  },
  pendant(c) {
    const g = new THREE.Group(); CY(g, 5, 2, 0, 68, 0, M_WHITE(), 16); CY(g, 0.35, 40, 0, 28, 0, M_BLACK(), 6);
    addM(g, gCyl(4, 18, 22, 28, true), mat(c, { r: 0.35, m: 0.4, ds: true }), 0, 17, 0);
    const bulb = ownMat('#fff4d8', { e: '#ffd890', ei: 1.4 }); SP(g, 5, 0, 8, 0, bulb);
    g.userData.light = { y: 2, col: 0xffd9a0, int: 0.85, dist: 6, mats: [[bulb, 1.4]] }; return g;
  },
  switch(c) {
    const g = new THREE.Group(); B(g, 7, 12, 1, 0, 0, -0.5, mat(c, { r: 0.4 })); B(g, 3.4, 6.4, 0.8, 0, 2.8, 0.3, mat('#ffffff', { r: 0.3 }));
    const ind = ownMat('#ffb347', { e: '#ff9a1a', ei: 1 }); B(g, 0.8, 0.8, 0.3, 0, 9.3, 0.6, ind);
    g.userData.ind = ind; return g;
  },
  rug(c) {
    const g = new THREE.Group(); B(g, 200, 1, 140, 0, 0, 0, FAB(c)); B(g, 176, 1.1, 116, 0, 0, 0, FAB(darker(c, 1.15)));
    B(g, 150, 1.2, 90, 0, 0, 0, FAB(c)); return g;
  },
  plant(c, f) {
    const g = new THREE.Group(); CY(g, 13, 32, 0, 0, 0, mat('#efece6', { r: 0.6 }), 20, 17); CY(g, 15.5, 2, 0, 31, 0, mat('#efece6', { r: 0.6 }), 20); CY(g, 15, 1, 0, 30.5, 0, mat('#4a3426', { r: 1 }), 20);
    const R = seeded(hashStr(f ? f.id : 'pl'));
    for (let k = 0; k < 4; k++) { const st = CY(g, 0.8, 50 + R() * 30, (R() - 0.5) * 8, 30, (R() - 0.5) * 8, mat('#5a4a2c'), 6); st.rotation.z = (R() - 0.5) * 0.4; st.rotation.x = (R() - 0.5) * 0.4; }
    for (let k = 0; k < 16; k++) { const a = R() * Math.PI * 2, h = 60 + R() * 60, r = 6 + R() * 16; const lf = SP(g, 9, Math.cos(a) * r, h, Math.sin(a) * r, mat(['#3f7a3a', '#4f8f45', '#2f6a35', '#5a9a4a'][k % 4], { r: 0.7 }), 1.6, 0.25, 0.7, 10); lf.rotation.set((R() - 0.5) * 0.8, a, 0.4 + R() * 0.6); }
    return g;
  },
  curtain(c) {
    const g = new THREE.Group(); B(g, 186, 3, 4, 0, 228, 1.6, M_METAL());
    const m = mat(c, { map: G3.tex.fabric, r: 0.95, ds: true }); const tw = [];
    for (const s of [-1, 1]) {
      const pv = pivot(g, s * 92, 0, 4.6); // 窓台が突き抜けないよう手前に
      const geo = geoKey('curt', () => { const gg = new THREE.PlaneGeometry(cm(92), cm(225), 24, 1); const p = gg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / cm(92)) * Math.PI * 12) * 0.035); gg.computeVertexNormals(); return gg; });
      const me = new THREE.Mesh(geo, m); me.position.set(cm(-s * 46), cm(115), 0); pv.add(me);
      tw.push({ o: pv, p: 'sx', a: 1, b: 0.28 });
    }
    g.userData.tw = tw; return g;
  },
  clock(c, f, ghost) {
    const g = new THREE.Group();
    const face = ghost ? M_WHITE() : new THREE.MeshStandardMaterial({ map: clockFaceTex(), roughness: 0.5 });
    const fm = new THREE.Mesh(gCyl(15, 15, 2, 32), face); fm.rotation.x = Math.PI / 2; fm.rotation.y = Math.PI / 2; fm.position.set(0, cm(16), cm(-1)); g.add(fm);
    const rim = addM(g, gTor(15.5, 1.4, 32), mat(c, { r: 0.4, m: 0.3 }), 0, 16, 0.5); void rim;
    const hand = (len, wd, col, z) => { const p = pivot(g, 0, 16, z); const h = new THREE.Mesh(gBox(wd, len, 0.4), mat(col, { r: 0.4 })); h.position.y = cm(len / 2 - 2); p.add(h); return p; };
    g.userData.hands = { h: hand(8, 1.4, '#222', 0.6), m: hand(12, 1, '#222', 0.9), s: hand(13, 0.4, '#d33', 1.2) };
    return g;
  },
  painting(c, f, ghost) {
    const g = new THREE.Group(); const W = WOOD(c);
    B(g, 64, 4, 3, 0, 0, 0, W); B(g, 64, 4, 3, 0, 44, 0, W); B(g, 4, 48, 3, -30, 0, 0, W); B(g, 4, 48, 3, 30, 0, 0, W);
    const art = ghost ? M_WHITE() : new THREE.MeshStandardMaterial({ map: artTex(f ? f.id : 'x'), roughness: 0.8 });
    if (!ghost) art.userData.own = true;
    const pl = new THREE.Mesh(gPlane(56, 40), art); pl.position.set(0, cm(24), cm(0.6)); g.add(pl);
    return g;
  },
  piano(c) {
    const g = new THREE.Group(), P = mat(c, { r: 0.15, m: 0.1 });
    B(g, 150, 125, 36, 0, 0, -13, P); B(g, 150, 4, 30, 0, 70, 15, P); B(g, 4, 72, 26, -73, 0, 14, P); B(g, 4, 72, 26, 73, 0, 14, P);
    B(g, 140, 2.5, 15, 0, 74, 17, mat('#f8f8f4', { r: 0.3 }));
    for (let i = 0; i < 40; i++) { const n = i % 7; if (n === 2 || n === 6) continue; B(g, 1.6, 1.5, 9, -68 + i * 3.45 + 1.7, 76.5, 14, M_BLACK()); }
    B(g, 140, 0.5, 1, 0, 76.5, 24.5, mat('#8a1c1c', { r: 0.8 })); B(g, 60, 20, 1.5, 0, 92, 4, P);
    for (const x of [-60, 60]) CY(g, 2.5, 5, x, 0, 20, M_CHROME(), 10);
    return g;
  },
  butsudan(c) {
    const g = new THREE.Group(), W = mat(c, { r: 0.25, map: G3.tex.woodF }), gold = mat('#d6a93a', { m: 0.8, r: 0.3, e: '#3a2a00', ei: 1 });
    B(g, 60, 20, 48, 0, 0, 0, W); B(g, 60, 4, 48, 0, 121, 0, W); B(g, 3, 101, 48, -28.5, 20, 0, W); B(g, 3, 101, 48, 28.5, 20, 0, W); B(g, 60, 101, 3, 0, 20, -22.5, W);
    B(g, 54, 101, 1, 0, 20, -20.8, gold); B(g, 40, 3, 30, 0, 50, -4, gold); B(g, 30, 3, 20, 0, 80, -10, gold);
    for (const s of [-1, 1]) { const pv = pivot(g, s * 30, 20, 24); B(pv, 28, 99, 2, -s * 14, 0, 0, W).rotation.y = 0; pv.rotation.y = -s * 2.2; }
    CY(g, 5, 2, 0, 20, 14, FAB('#8c2f3a'), 16); const rin = SP(g, 5, 0, 24, 14, gold, 1, 0.7, 1, 16); void rin;
    return g;
  },
};
function sofaBuild(c, n, W, D) {
  const g = new THREE.Group(), F = FAB(c), F2 = FAB(darker(c, 0.88)), L = WOOD('#4a3324'); const aw = 18;
  for (const x of [-(W / 2 - 8), W / 2 - 8]) for (const z of [-(D / 2 - 8), D / 2 - 8]) CY(g, 2, 9, x, 0, z, L, 8, 1.5);
  B(g, W - 0.8, 13.7, D - 0.8, 0, 8.3, 0, F2); // 肘掛け・背もたれと面が重ならないよう少し内側に
  for (const s of [-1, 1]) RB(g, aw, 54, D, 6, s * (W / 2 - aw / 2), 8, 0, F);
  RB(g, W - 2 * aw + 2, 58, 22, 8, 0, 22, -(D / 2 - 11), F);
  const cw = (W - 2 * aw) / n;
  for (let i = 0; i < n; i++) { const x = -W / 2 + aw + cw * (i + 0.5); RB(g, cw - 1.5, 20, D - 26, 7, x, 22, 10, F); const bk = RB(g, cw - 3, 38, 14, 6, x, 40, -(D / 2 - 27), F2); bk.rotation.x = -0.14; }
  if (n === 3) { const cu = RB(g, 38, 38, 12, 6, -W / 2 + aw + 24, 42, -12, FAB(darker(c, 1.25))); cu.rotation.set(-0.3, 0.3, 0.1); }
  return g;
}
function bedBuild(c, W) {
  const g = new THREE.Group(), Fr = WOOD('#7a5a3e');
  for (const x of [-(W / 2 - 5), W / 2 - 5]) for (const z of [-97, 97]) B(g, 6, 12, 6, x, 0, z, Fr);
  B(g, W, 20, 205, 0, 12, 0, Fr); B(g, W, 62, 6, 0, 12, -99.5, Fr); B(g, W - 10, 10, 2, 0, 58, -96.5, WOOD('#8f6b4c'));
  RB(g, W - 6, 22, 196, 5, 0, 30, 2, mat('#f7f6f2', { map: G3.tex.fabric, r: 0.95 }));
  const np = W > 120 ? 2 : 1, pw = (W - 16) / np;
  for (let i = 0; i < np; i++) { const p = RB(g, pw - 6, 13, 34, 6, -W / 2 + 8 + pw * (i + 0.5), 51, -78, mat('#ffffff', { map: G3.tex.fabric, r: 0.95 })); p.rotation.x = -0.18; }
  RB(g, W - 2, 9, 140, 4, 0, 49, 28, FAB(c)); B(g, W + 1, 26, 2, 0, 29, 98.5, FAB(c));
  RB(g, W - 4, 4, 30, 2, 0, 57, -40, FAB(darker(c, 0.9)));
  return g;
}
function cabinetBuild(c, W, H, D, clothes) {
  const g = new THREE.Group(), Bd = WOOD(c), dk = WOOD(darker(c, 0.9));
  B(g, W, H - 6, D - 4, 0, 6, -2, Bd); B(g, W - 4, 6, D - 8, 0, 0, -2, M_DARK());
  const inner = mat(darker(c, 0.65), { r: 0.8 }); B(g, W - 6, H - 12, 0.5, 0, 9, D / 2 - 3.7, inner);
  const R = seeded(hashStr(c + W));
  if (clothes) { B(g, W - 10, 1.5, 1.5, 0, H - 30, D / 2 - 3, M_CHROME()); for (let k = 0; k < 9; k++) B(g, 6, 60 + R() * 40, 2.4, -W / 2 + 10 + k * ((W - 20) / 8), H - 30 - (60 + R() * 40), D / 2 - 2.6, mat(['#3d5a80', '#e07a5f', '#f4f1de', '#81b29a', '#222', '#c9a227', '#6b4e71', '#bbb', '#9b2226'][k], { r: 0.9 })); }
  else { for (let s = 1; s < 4; s++) B(g, W - 6, 1.5, 2.5, 0, 6 + s * (H - 10) / 4, D / 2 - 3, inner); for (let k = 0; k < 6; k++) B(g, 9, 8, 2.3, -W / 2 + 12 + k * 13, 8 + (k % 3) * (H - 10) / 4, D / 2 - 2.6, mat(['#222', '#e8e8e8', '#8a5a32', '#c0392b', '#2e86de', '#555'][k])); }
  const tw = [];
  for (const s of [-1, 1]) {
    const pv = pivot(g, s * W / 2, 6, D / 2 - 2); B(pv, W / 2 - 0.6, H - 8, 2, -s * (W / 4 - 0.3), 0, 1, dk);
    B(pv, 1.5, clothes ? 30 : 14, 2, -s * (W / 2 - 6), (H - 8) / 2 - (clothes ? 15 : 7), 2, M_CHROME());
    tw.push({ o: pv, p: 'ry', a: 0, b: s < 0 ? -1.7 : 1.7 });
  }
  g.userData.tw = tw; return g;
}
function clockFaceTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 128, 128); x.translate(64, 64);
  for (let i = 0; i < 60; i++) { x.save(); x.rotate((i / 60) * Math.PI * 2); x.fillStyle = '#333'; if (i % 5 === 0) x.fillRect(-1.5, -58, 3, 9); else x.fillRect(-0.5, -58, 1, 4); x.restore(); }
  x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#333';
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; x.fillText(String(i), Math.sin(a) * 40, -Math.cos(a) * 40); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function artTex(id) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 116; const x = c.getContext('2d'); const R = seeded(hashStr(id));
  const pal = pick([['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51'], ['#f1faee', '#a8dadc', '#457b9d', '#1d3557', '#e63946'], ['#fefae0', '#dda15e', '#bc6c25', '#606c38', '#283618'], ['#ffcdb2', '#ffb4a2', '#e5989b', '#b5838d', '#6d6875']]);
  x.fillStyle = pal[0]; x.fillRect(0, 0, 160, 116); const kind = Math.floor(R() * 3);
  if (kind === 0) { x.fillStyle = pal[1]; x.fillRect(0, 70, 160, 46); x.fillStyle = pal[4]; x.beginPath(); x.arc(110, 42, 18, 0, 7); x.fill(); x.fillStyle = pal[3]; x.beginPath(); x.moveTo(0, 80); x.lineTo(50, 35); x.lineTo(95, 80); x.fill(); x.fillStyle = pal[2]; x.beginPath(); x.moveTo(60, 82); x.lineTo(100, 50); x.lineTo(160, 85); x.fill(); }
  else if (kind === 1) { for (let k = 0; k < 14; k++) { x.fillStyle = pal[1 + Math.floor(R() * 4)]; x.globalAlpha = 0.85; x.beginPath(); x.arc(R() * 160, R() * 116, 6 + R() * 26, 0, 7); x.fill(); } }
  else { for (let k = 0; k < 9; k++) { x.fillStyle = pal[1 + Math.floor(R() * 4)]; x.fillRect(Math.floor(R() * 4) * 40, Math.floor(R() * 3) * 39, 40 * (1 + Math.floor(R() * 2)), 39); } x.strokeStyle = '#111'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40, 116); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
/* 家具を作る（ghost=設置プレビュー用の半透明） */
function buildFurn(f, ghost) {
  const D = FURN[f.t]; const g = BUILD[f.t](f.c || D.c, f, ghost);
  g.rotation.y = f.r * Math.PI / 2;
  if (ghost) { const gm = ghost === 'bad' ? GHOST_BAD : GHOST_OK; g.traverse((o) => { if (o.isMesh) o.material = gm; }); }
  return g;
}
let GHOST_OK = null, GHOST_BAD = null;
function initGhostMats() { GHOST_OK = new THREE.MeshBasicMaterial({ color: 0x4cd964, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); GHOST_BAD = new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }

/* =========================================================
   3D：家を組み立てる
   ========================================================= */
const W3 = {
  renderer: null, scene: null, cam: null, house: null, active: false, inited: false,
  colliders: [], inter: [], furn: [], doors: [], wins: [], lights: [], pool: [], floorRects: [], stairs: [], ray: [], rayNear: [], anim: [],
  hemi: null, amb: null, sun: null, time: 'day', clock: null, poolT: 0, nearT: 0, last: null,
};
const FLOOR_TEX = { wood: ['wood', 1.2, 1.2], tatami: ['tatami', 0.91, 1.82], tile: ['tile', 0.6, 0.6], stone: ['stone', 1.0, 1.0], deck: ['deck', 1.0, 1.0], carpet: ['carpet', 1.0, 1.0] };

function init3D() {
  if (W3.inited) return; W3.inited = true;
  initTextures(); initGhostMats();
  const low = SET.quality === 'low';
  const r = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.75));
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  $('glWrap').appendChild(r.domElement); W3.renderer = r;
  W3.scene = new THREE.Scene();
  W3.cam = new THREE.PerspectiveCamera(72, 1, 0.08, 200); W3.cam.rotation.order = 'YXZ';
  W3.hemi = new THREE.HemisphereLight(0xddeeff, 0x8a7a60, 0.7); W3.scene.add(W3.hemi);
  W3.amb = new THREE.AmbientLight(0xffffff, 0.22); W3.scene.add(W3.amb);
  W3.sun = new THREE.DirectionalLight(0xfff3e0, 0.75); W3.sun.position.set(30, 50, 20); W3.scene.add(W3.sun);
  for (let i = 0; i < 8; i++) { const p = new THREE.PointLight(0xfff0d8, 0, 8, 2); W3.scene.add(p); W3.pool.push(p); }
  W3.clock = new THREE.Clock();
  window.addEventListener('resize', resize3D);
  bind3DInput();
}
function resize3D() {
  if (!W3.renderer) return; const w = window.innerWidth, h = window.innerHeight;
  W3.renderer.setSize(w, h); W3.cam.aspect = w / h; W3.cam.updateProjectionMatrix();
}
function skyTex(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const TIMES = {
  day: { n: '☀ 昼', sky: ['#5aa9ec', '#d6ecff'], fog: 0xcfe6ff, hemi: 0.72, amb: 0.22, sun: 0.75, sunC: 0xfff3e0, li: 0.8 },
  evening: { n: '🌇 夕方', sky: ['#3b4a7a', '#f6a56b'], fog: 0xe9a57a, hemi: 0.42, amb: 0.16, sun: 0.5, sunC: 0xffa060, li: 1.1 },
  night: { n: '🌙 夜', sky: ['#04060f', '#18213b'], fog: 0x0b1020, hemi: 0.07, amb: 0.05, sun: 0.1, sunC: 0x8fa8ff, li: 1.45 },
};
function applyTime() {
  const T = TIMES[W3.time]; const S = W3.scene;
  if (S.background && S.background.dispose) S.background.dispose();
  S.background = skyTex(T.sky[0], T.sky[1]); S.fog = new THREE.Fog(T.fog, 35, 160);
  W3.hemi.intensity = T.hemi; W3.amb.intensity = T.amb; W3.sun.intensity = T.sun; W3.sun.color.setHex(T.sunC);
  if (W3.time === 'evening') W3.sun.position.set(-40, 12, 25); else W3.sun.position.set(30, 50, 20);
  $('btnTime').textContent = T.n;
  W3.poolT = 0;
}
function disposeHouse() {
  if (!W3.house) return;
  W3.house.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.ownGeo && o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach((m) => { if (m && m.userData && m.userData.own) { if (m.map) m.map.dispose(); m.dispose(); } });
  });
  W3.scene.remove(W3.house); W3.house = null;
}
function floorQuad(x0, z0, x1, z1, y, tx, tz, down) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / tx, -z0 / tz, x1 / tx, -z0 / tz, x1 / tx, -z1 / tz, x0 / tx, -z1 / tz], 2));
  g.setIndex(down ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); return g;
}
function addRay(m, kind, fi, extra) { m.userData.kind = kind; m.userData.fi = fi; if (extra) Object.assign(m.userData, extra); W3.ray.push(m); }
function meshAt(geo, m, x, y, z) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); W3.house.add(me); return me; }
function boxM(x0, y0, z0, x1, y1, z1, m) { const me = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); me.userData.ownGeo = true; me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); W3.house.add(me); return me; }

/* ---------- ちらつき防止：同じ位置で重なる面の「隠れる側」を切り抜く ---------- */
const ZF_GAP = 0.0015; // これより近い同じ向きの面は「重なり」とみなす（m）
function subQuad(a, b) { // [u0,u1,v0,v1] a から b を引く
  const e = 0.0002;
  if (b[0] >= a[1] - e || b[1] <= a[0] + e || b[2] >= a[3] - e || b[3] <= a[2] + e) return [a];
  const out = [];
  if (b[0] > a[0] + e) out.push([a[0], b[0], a[2], a[3]]);
  if (b[1] < a[1] - e) out.push([b[1], a[1], a[2], a[3]]);
  const u0 = Math.max(a[0], b[0]), u1 = Math.min(a[1], b[1]);
  if (b[2] > a[2] + e) out.push([u0, u1, a[2], b[2]]);
  if (b[3] < a[3] - e) out.push([u0, u1, b[3], a[3]]);
  return out;
}
/* root内の動かないパーツ同士を処理。moving=開閉などで動くまとまり（その中だけで処理）、occ=床・天井の面 */
function fixOverlaps(root, moving, occ) {
  root.updateMatrixWorld(true);
  const sets = new Map(); let order = 0;
  const setOf = (k) => { let s = sets.get(k); if (!s) sets.set(k, s = []); return s; };
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'BoxGeometry' || o.userData.zfSkip) return;
    const ms = Array.isArray(o.material) ? o.material : null;
    if (!ms && o.material.transparent) return;
    const el = o.matrixWorld.elements;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) { const v = Math.abs(el[i]); if (v > 0.001 && Math.abs(v - 1) > 0.001) return; } // 斜めのものは対象外
    let key = root; for (let p = o; p && p !== root; p = p.parent) if (moving.has(p)) { key = p; break; }
    const pos = o.geometry.attributes.position, uv = o.geometry.attributes.uv;
    const rec = { o, faces: [], changed: false };
    for (let k = 0; k < 6; k++) {
      const loc = [0, 1, 2, 3].map((i) => new THREE.Vector3().fromBufferAttribute(pos, k * 4 + i));
      const w = loc.map((v) => v.clone().applyMatrix4(o.matrixWorld));
      const n = new THREE.Vector3().subVectors(w[2], w[0]).cross(new THREE.Vector3().subVectors(w[1], w[0])).normalize();
      const ax = Math.abs(n.x) > 0.9 ? 0 : Math.abs(n.y) > 0.9 ? 1 : 2, sg = n.getComponent(ax) > 0 ? 1 : -1, u = (ax + 1) % 3, v = (ax + 2) % 3;
      const us = w.map((q) => q.getComponent(u)), vs = w.map((q) => q.getComponent(v));
      const rect = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
      let pr = o.userData.zp || 0; if (ms && ms[k].userData.zfLow) pr -= 0.5;
      const f = { rec, k, ax, sg, u, v, off: w[0].getComponent(ax), rect, pr, order: order++, loc, uv: [0, 1, 2, 3].map((i) => [uv.getX(k * 4 + i), uv.getY(k * 4 + i)]), w, parts: [rect] };
      rec.faces.push(f); setOf(key).push(f);
    }
  });
  const recs = new Set();
  for (const [key, list] of sets) {
    const all = key === root && occ ? list.concat(occ) : list;
    const planes = new Map();
    for (const f of all) { const k = f.ax * 2 + (f.sg > 0 ? 1 : 0); if (!planes.has(k)) planes.set(k, []); planes.get(k).push(f); }
    for (const P of planes.values()) {
      P.sort((a, b) => a.off - b.off);
      for (let i = 0; i < P.length; i++) {
        const f = P[i]; if (!f.rec) continue; recs.add(f.rec);
        const wins = (g) => g !== f && (!f.rec || g.rec !== f.rec) && (g.pr > f.pr || (g.pr === f.pr && g.order > f.order));
        for (const dir of [-1, 1]) for (let j = i + dir; j >= 0 && j < P.length && Math.abs(P[j].off - f.off) <= ZF_GAP; j += dir) {
          const g = P[j]; if (!wins(g) || !f.parts.length) continue;
          const next = []; for (const r of f.parts) next.push(...subQuad(r, g.rect));
          if (next.length !== 1 || next[0] !== f.parts[0]) f.rec.changed = true;
          f.parts = next;
        }
      }
    }
  }
  for (const rec of recs) if (rec.changed) rebuildBox(rec);
}
/* 切り抜いた結果でメッシュの形を作り直す（模様の位置はそのまま） */
function rebuildBox(rec) {
  const o = rec.o, P = [], N = [], U = [], I = [], g = new THREE.BufferGeometry(), groups = [];
  const nm = new THREE.Vector3();
  for (const f of rec.faces) {
    const [a, b, c] = f.loc, e1 = b.clone().sub(a), e2 = c.clone().sub(a), start = I.length;
    nm.copy(e2).cross(e1).normalize();
    const [wa, wb, wc] = f.w, W1 = wb.clone().sub(wa), W2 = wc.clone().sub(wa);
    for (const r of f.parts) {
      const q = new THREE.Vector3(); q.setComponent(f.ax, f.off); q.setComponent(f.u, r[0]); q.setComponent(f.v, r[2]);
      const q2 = q.clone(); q2.setComponent(f.u, r[1]); q2.setComponent(f.v, r[3]);
      const st = [q, q2].map((p) => { const d = p.clone().sub(wa); return [d.dot(W1) / W1.lengthSq(), d.dot(W2) / W2.lengthSq()]; });
      const s0 = Math.min(st[0][0], st[1][0]), s1 = Math.max(st[0][0], st[1][0]), t0 = Math.min(st[0][1], st[1][1]), t1 = Math.max(st[0][1], st[1][1]);
      const n0 = P.length / 3;
      for (const [s, t] of [[s0, t0], [s1, t0], [s0, t1], [s1, t1]]) {
        P.push(a.x + e1.x * s + e2.x * t, a.y + e1.y * s + e2.y * t, a.z + e1.z * s + e2.z * t); N.push(nm.x, nm.y, nm.z);
        U.push(f.uv[0][0] + (f.uv[1][0] - f.uv[0][0]) * s + (f.uv[2][0] - f.uv[0][0]) * t, f.uv[0][1] + (f.uv[1][1] - f.uv[0][1]) * s + (f.uv[2][1] - f.uv[0][1]) * t);
      }
      I.push(n0, n0 + 2, n0 + 1, n0 + 2, n0 + 3, n0 + 1);
    }
    if (I.length > start) groups.push([start, I.length - start, f.k]);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  if (Array.isArray(o.material)) for (const gr of groups) g.addGroup(gr[0], gr[1], gr[2]);
  if (o.userData.ownGeo) o.geometry.dispose();
  o.geometry = g; o.userData.ownGeo = true;
}
/* 床や天井の面は「必ず手前」として扱う */
function quadFace(m) {
  const p = m.geometry.attributes.position, y = p.getY(0), up = m.geometry.attributes.normal.getY(0) > 0;
  const x0 = p.getX(0), z0 = p.getZ(0), x1 = p.getX(2), z1 = p.getZ(2);
  return { ax: 1, sg: up ? 1 : -1, off: y, rect: [Math.min(z0, z1), Math.max(z0, z1), Math.min(x0, x1), Math.max(x0, x1)], pr: 99, order: 0 };
}
function fixHouseOverlaps() {
  const moving = new Set();
  for (const e of W3.doors.concat(W3.wins)) { for (const t of e.tw) moving.add(t.o); e.g.traverse((o) => { if (o.isMesh) o.userData.zp = 4; }); }
  const furnG = new Set(W3.furn.map((e) => e.g));
  const hidden = []; for (const g of furnG) { hidden.push([g, g.parent]); W3.house.remove(g); } // 家具は別で処理
  fixOverlaps(W3.house, moving, W3.house.children.filter((m) => m.userData.zfQuad).map(quadFace));
  for (const [g, p] of hidden) p.add(g);
  W3.house.updateMatrixWorld(true);
}
function fixFurnOverlaps(g) {
  const moving = new Set();
  for (const t of g.userData.tw || []) moving.add(t.o);
  if (g.userData.hands) for (const k in g.userData.hands) moving.add(g.userData.hands[k]);
  if (g.userData.drum) moving.add(g.userData.drum);
  fixOverlaps(g, moving, null);
}
function build3D() {
  disposeHouse();
  W3.house = new THREE.Group(); W3.scene.add(W3.house);
  for (const k of ['colliders', 'inter', 'furn', 'doors', 'wins', 'lights', 'floorRects', 'stairs', 'ray', 'rayNear', 'anim']) W3[k] = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) { x0 = Math.min(x0, r.x); z0 = Math.min(z0, r.y); x1 = Math.max(x1, r.x + r.w); z1 = Math.max(z1, r.y + r.h); }
  if (!isFinite(x0)) { x0 = z0 = 0; x1 = z1 = 500; }
  const cx = cm((x0 + x1) / 2), cz = cm((z0 + z1) / 2);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#ffffff', { map: G3.tex.grass, r: 1 })); gr.userData.ownGeo = true;
  gr.rotation.x = -Math.PI / 2; gr.position.set(cx, cm(GL) - 0.002, cz); W3.house.add(gr); addRay(gr, 'ground', 0);
  const pathM = mat('#b7b0a3', { map: G3.tex.stone, r: 0.9 });
  const ent = plan.floors[0].rooms.find((r) => r.type === 'entrance');
  if (ent) { const ed = plan.floors[0].doors.find((d) => doorEdge(d, ent) && !roomAt(0, d.o === 'h' ? d.x : d.x + (doorEdge(d, ent).inw > 0 ? -5 : 5), d.o === 'h' ? d.y + (doorEdge(d, ent).inw > 0 ? -5 : 5) : d.y)); if (ed) { const e = doorEdge(ed, ent); const out = -e.inw; const L = 400; if (ed.o === 'h') boxM(cm(ed.x - 70), cm(GL), cm(Math.min(ed.y, ed.y + out * L)), cm(ed.x + 70), cm(GL) + 0.02, cm(Math.max(ed.y, ed.y + out * L)), pathM); else boxM(cm(Math.min(ed.x, ed.x + out * L)), cm(GL), cm(ed.y - 70), cm(Math.max(ed.x, ed.x + out * L)), cm(GL) + 0.02, cm(ed.y + 70), pathM); } }
  const R = seeded(hashStr(String(x0 + x1 + z0 + z1)));
  for (let k = 0; k < 14; k++) {
    const a = R() * Math.PI * 2, rad = Math.max(x1 - x0, z1 - z0) / 200 + 4 + R() * 14;
    const tx = cx + Math.cos(a) * rad, tz = cz + Math.sin(a) * rad;
    if (tx > cm(x0) - 3 && tx < cm(x1) + 3 && tz > cm(z0) - 3 && tz < cm(z1) + 3) continue;
    const h = 2.5 + R() * 3; const tr = new THREE.Mesh(gCyl(12, 16, h * 40, 8), mat('#6b4a2f', { r: 1 })); tr.position.set(tx, cm(GL) + cm(h * 20), tz); W3.house.add(tr);
    for (let j = 0; j < 3; j++) { const lf = new THREE.Mesh(gSph(90 + R() * 50, 10), mat(['#3f7a3a', '#4f8f45', '#2f6a35'][j], { r: 1 })); lf.position.set(tx + (R() - 0.5) * 0.8, cm(GL) + h * 0.45 + 0.6 + j * 0.55, tz + (R() - 0.5) * 0.8); W3.house.add(lf); }
    W3.colliders.push({ x0: tx - 0.2, x1: tx + 0.2, z0: tz - 0.2, z1: tz + 0.2, y0: -1, y1: 9 });
  }
  for (let fi = 0; fi < plan.floorCount; fi++) buildFloor3D(fi);
  fixHouseOverlaps();
  for (const m of W3.ray) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.userData.c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); m.userData.r = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z, 1); }
  for (const l of W3.lights) l.pos = l.e.g.localToWorld(new THREE.Vector3(0, cm(l.data.y), cm(l.data.z || 0)));
  for (const e of W3.furn) if (e.f.t === 'switch') updateSwitchInd(e);
}
function buildFloor3D(fi) {
  const F = plan.floors[fi], base = fi * FH, by = cm(base);
  const slabSide = mat(fi === 0 ? '#bdb7ad' : '#ece8e1', { r: 0.9 });
  // 床
  for (const q of floorRects(fi)) {
    const T = ROOM_TYPES[q.room.type]; const ft = FLOOR_TEX[T.floor] || FLOOR_TEX.wood;
    const ax0 = cm(q.x), az0 = cm(q.y), ax1 = cm(q.x + q.w), az1 = cm(q.y + q.h);
    const th = fi === 0 ? -GL : 25;
    boxM(ax0, by - cm(th), az0, ax1, by - 0.004, az1, slabSide).userData.zp = 1;
    const fm = mat(q.room.fc, { map: G3.tex[ft[0]], r: T.floor === 'tile' ? 0.35 : T.floor === 'wood' ? 0.55 : 0.85 });
    const top = new THREE.Mesh(floorQuad(ax0, az0, ax1, az1, by, ft[1], ft[2]), fm); top.userData.ownGeo = true; top.userData.zfQuad = true; W3.house.add(top);
    addRay(top, 'floor', fi);
    W3.floorRects.push({ x0: ax0, z0: az0, x1: ax1, z1: az1, y: by, fi, snd: T.floor || 'wood' });
  }
  // 天井
  const ceilM = mat('#fbfaf7', { r: 0.95 });
  for (const q of ceilRects(fi)) { const y = cm(base + CEIL_H); const c = new THREE.Mesh(floorQuad(cm(q.x), cm(q.y), cm(q.x + q.w), cm(q.y + q.h), y, 1, 1, true), ceilM); c.userData.ownGeo = true; c.userData.zfQuad = true; W3.house.add(c); addRay(c, 'ceil', fi); }
  // 屋根（上に部屋がないところ）
  const roofM = mat('#5d6268', { r: 0.8 });
  for (const q of roofRects(fi)) boxM(cm(q.x) - 0.04, cm(base + FH) - 0.25, cm(q.y) - 0.04, cm(q.x + q.w) + 0.04, cm(base + FH) + 0.08, cm(q.y + q.h) + 0.04, roofM).userData.zp = 1;
  // 壁
  const extM = mat('#e7e1d6', { r: 0.92 }), topM = mat('#d9d4cc', { r: 0.9, low: true }), railM = mat('#f4f4f2', { r: 0.6 }), bbM = mat('#7a5a3e', { r: 0.6 });
  const { pieces } = computeWalls(fi);
  for (const p of pieces) {
    const t = p.kind === 'rail' ? 8 : WALL_T;
    const sideA = p.A ? mat(p.kind === 'rail' && isOpenT(p.A.type) ? '#f4f4f2' : p.A.wc, { r: 0.92 }) : (p.kind === 'rail' ? railM : extM);
    const sideB = p.B ? mat(p.kind === 'rail' && isOpenT(p.B.type) ? '#f4f4f2' : p.B.wc, { r: 0.92 }) : (p.kind === 'rail' ? railM : extM);
    let geo, mats, x, z, sx, sz;
    if (p.o === 'h') { sx = cm(p.b - p.a); sz = cm(t); x = cm((p.a + p.b) / 2); z = cm(p.c); mats = [topM, topM, topM, topM, sideB, sideA]; }
    else { sx = cm(t); sz = cm(p.b - p.a); x = cm(p.c); z = cm((p.a + p.b) / 2); mats = [sideB, sideA, topM, topM, topM, topM]; }
    geo = new THREE.BoxGeometry(sx, cm(p.y1 - p.y0), sz);
    const me = new THREE.Mesh(geo, mats); me.userData.ownGeo = true; me.userData.zp = 2; me.position.set(x, cm(base + (p.y0 + p.y1) / 2), z); W3.house.add(me);
    addRay(me, 'wall', fi, { piece: p });
    W3.colliders.push({ x0: x - sx / 2, x1: x + sx / 2, z0: z - sz / 2, z1: z + sz / 2, y0: cm(base + p.y0), y1: cm(base + p.y1), wall: true });
    if (p.y0 < 1 && p.kind === 'full') for (const [room, sg] of [[p.A, -1], [p.B, 1]]) {
      if (!room || ROOM_TYPES[room.type].wet || isOpenT(room.type)) continue;
      const off = cm(WALL_T / 2 + 0.6) * sg;
      const bb = p.o === 'h' ? boxM(cm(p.a), by, z + off - 0.006, cm(p.b), by + 0.07, z + off + 0.006, bbM)
        : boxM(x + off - 0.006, by, cm(p.a), x + off + 0.006, by + 0.07, cm(p.b), bbM);
      bb.userData.zp = 3;
    }
  }
  for (const d of F.doors) if (doorOnWall(fi, d)) buildDoor3D(fi, d);
  for (const w of F.windows) if (winOnWall(fi, w)) buildWindow3D(fi, w);
  for (const s of F.stairs) if (fi + 1 < plan.floorCount) buildStairs3D(fi, s);
  if (fi > 0) for (const s of plan.floors[fi - 1].stairs) buildHoleRails(fi, s);
  for (const f of F.furn) addFurn3D(fi, f);
}
function openingBox(fi, it, y0, y1) {
  const T = WALL_T + 4, base = fi * FH;
  if (it.o === 'h') return { x0: cm(it.x - it.w / 2), x1: cm(it.x + it.w / 2), z0: cm(it.y - T / 2), z1: cm(it.y + T / 2), y0: cm(base + y0), y1: cm(base + y1) };
  return { x0: cm(it.x - T / 2), x1: cm(it.x + T / 2), z0: cm(it.y - it.w / 2), z1: cm(it.y + it.w / 2), y0: cm(base + y0), y1: cm(base + y1) };
}
function lineGroup(fi, it) { const g = new THREE.Group(); g.position.set(cm(it.x), cm(fi * FH), cm(it.y)); if (it.o === 'v') g.rotation.y = -Math.PI / 2; W3.house.add(g); return g; }
function buildDoor3D(fi, d) {
  const g = lineGroup(fi, d), w = d.w, H = d.k === 'glass' ? DOOR_H + 10 : DOOR_H;
  const frameM = WOOD(d.k === 'glass' ? '#9aa3ab' : darker(d.c === '#f2eee6' ? '#d9c8ad' : d.c, 0.9));
  const leafM = d.k === 'glass' ? mat('#a9b2ba', { m: 0.6, r: 0.3 }) : mat(d.c, { map: G3.tex.woodF, r: 0.55 });
  const hs = d.hinge ? 1 : -1, ss = d.o === 'h' ? (d.side ? 1 : -1) : (d.side ? -1 : 1);
  if (d.k !== 'open' || w <= 160) {
    B(g, 3, H, WALL_T + 1, -w / 2 + 1.5, 0, 0, frameM); B(g, 3, H, WALL_T + 1, w / 2 - 1.5, 0, 0, frameM); B(g, w, 3, WALL_T + 1, 0, H - 3, 0, frameM);
    for (const s of [-1, 1]) { B(g, 5, H + 5, 1.2, -w / 2 - 1, 0, s * (WALL_T / 2 + 0.6), frameM); B(g, 5, H + 5, 1.2, w / 2 + 1, 0, s * (WALL_T / 2 + 0.6), frameM); B(g, w + 12, 5, 1.2, 0, H, s * (WALL_T / 2 + 0.6), frameM); }
  }
  const e = { kind: 'door', d, fi, g, open: false, tw: [] };
  if (d.k === 'swing') {
    const pv = pivot(g, hs * (w / 2 - 3), 0, 0); const lw = w - 6, lx = -hs * lw / 2;
    B(pv, lw, H - 2, 3.6, lx, 0.5, 0, leafM);
    if (d.c !== '#4f3b2c') for (const s of [-1, 1]) { B(pv, lw - 22, 78, 0.5, lx, 112, s * 2, leafM); B(pv, lw - 22, 78, 0.5, lx, 20, s * 2, leafM); }
    else { B(pv, 6, 120, 0.8, lx - hs * (lw / 2 - 12), 40, 2.2, M_CHROME()); B(pv, 6, 120, 0.8, lx - hs * (lw / 2 - 12), 40, -2.2, M_CHROME()); }
    for (const s of [-1, 1]) { B(pv, 4, 4, 2, -hs * (lw - 7), 96, s * 2.8, M_CHROME()); B(pv, 12, 2, 2, -hs * (lw - 12), 99, s * 4.2, M_CHROME()); }
    e.tw.push({ o: pv, p: 'ry', a: 0, b: (Math.PI / 2) * 0.96 * hs * ss });
  } else if (d.k === 'slide') {
    const pv = pivot(g, 0, 0, ss * (WALL_T / 2 + 2.2)); B(pv, w + 4, H - 1, 3, 0, 0.5, 0, leafM);
    for (const s of [-1, 1]) B(pv, 3, 18, 0.6, -hs * (w / 2 - 6), 90, s * 1.6, M_DARK());
    e.tw.push({ o: pv, p: 'px', a: 0, b: cm(hs * (w - 12)) });
  } else if (d.k === 'slide2' || d.k === 'glass') {
    const lw = w / 2 + 3; const mk = (x, z) => {
      const pv = pivot(g, x, 0, z);
      if (d.k === 'glass') { B(pv, lw, 4, 3, 0, 0, 0, leafM); B(pv, lw, 4, 3, 0, H - 4, 0, leafM); B(pv, 4, H, 3, -lw / 2 + 2, 0, 0, leafM); B(pv, 4, H, 3, lw / 2 - 2, 0, 0, leafM); B(pv, lw - 8, H - 8, 0.6, 0, 4, 0, M_GLASS()); }
      else { B(pv, lw, H - 1, 3, 0, 0.5, 0, leafM); B(pv, lw - 14, H - 30, 0.5, 0, 15, 1.6, mat('#f6f1e4', { r: 0.9 })); B(pv, lw - 14, H - 30, 0.5, 0, 15, -1.6, mat('#f6f1e4', { r: 0.9 })); }
      return pv;
    };
    mk(-w / 4 + 1.5, 2.2); const b = mk(w / 4 - 1.5, -2.2);
    e.tw.push({ o: b, p: 'px', a: cm(w / 4 - 1.5), b: cm(-w / 4 + 3.5) });
  }
  if (d.k !== 'open') { e.col = Object.assign(openingBox(fi, d, 0, H), { door: e }); W3.colliders.push(e.col); }
  e.box = openingBox(fi, d, 0, H); e.reach = 2.1;
  e.label = () => (d.k === 'open' ? null : (e.open ? '閉める' : '開ける') + (d.k === 'swing' ? '（ドア）' : '（戸）'));
  if (d.k !== 'open') W3.inter.push(e);
  W3.doors.push(e); W3.anim.push(e);
}
function buildWindow3D(fi, w) {
  const g = lineGroup(fi, w), fr = mat('#9aa3ab', { m: 0.6, r: 0.3 }), W = w.w, y0 = w.sill, H = w.h;
  B(g, W, 3, 9, 0, y0, 0, fr); B(g, W, 3, 9, 0, y0 + H - 3, 0, fr); B(g, 3, H, 9, -W / 2 + 1.5, y0, 0, fr); B(g, 3, H, 9, W / 2 - 1.5, y0, 0, fr);
  const lw = W / 2 + 2; const mk = (x, z) => { const pv = pivot(g, x, y0 + 3, z); B(pv, lw, 3, 2.5, 0, 0, 0, fr); B(pv, lw, 3, 2.5, 0, H - 9, 0, fr); B(pv, 3, H - 6, 2.5, -lw / 2 + 1.5, 0, 0, fr); B(pv, 3, H - 6, 2.5, lw / 2 - 1.5, 0, 0, fr); B(pv, lw - 5, H - 10, 0.5, 0, 2, 0, M_GLASS()); return pv; };
  mk(-W / 4 + 1, 1.5); const b = mk(W / 4 - 1, -1.5);
  for (const s of [-1, 1]) { const rm = roomAt(fi, w.o === 'h' ? w.x : w.x + s * 10, w.o === 'h' ? w.y + s * 10 : w.y); if (rm && !ROOM_TYPES[rm.type].outdoor && !ROOM_TYPES[rm.type].wet && y0 > 20) { const zs = w.o === 'h' ? s : -s; B(g, W + 6, 2.2, 9, 0, y0 - 2.55, zs * (WALL_T / 2 + 4), WOOD('#c7a57c')); } }
  const e = { kind: 'win', w, fi, g, open: false, walk: w.sill < 30, tw: [{ o: b, p: 'px', a: cm(W / 4 - 1), b: cm(-W / 4 + 3) }] };
  e.col = Object.assign(openingBox(fi, w, w.sill, w.sill + w.h), { win: e }); W3.colliders.push(e.col);
  e.box = openingBox(fi, w, w.sill, w.sill + w.h); e.reach = 2.0;
  e.label = () => (e.open ? '窓を閉める' : '窓を開ける');
  W3.inter.push(e); W3.wins.push(e); W3.anim.push(e);
}
function buildStairs3D(fi, s) {
  const R = stairRect(s), base = fi * FH, n = 15, rise = FH / n;
  const tread = mat('#a87a4f', { map: G3.tex.woodF, r: 0.5 }), riser = mat('#f1ede5', { r: 0.8 });
  const ms = [riser, riser, tread, riser, riser, riser];
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n; let x0, x1, z0, z1;
    if (s.dir === 0) { x0 = R.x; x1 = R.x + R.w; z1 = R.y + R.h - t0 * R.h; z0 = R.y + R.h - t1 * R.h; }
    else if (s.dir === 2) { x0 = R.x; x1 = R.x + R.w; z0 = R.y + t0 * R.h; z1 = R.y + t1 * R.h; }
    else if (s.dir === 1) { z0 = R.y; z1 = R.y + R.h; x0 = R.x + t0 * R.w; x1 = R.x + t1 * R.w; }
    else { z0 = R.y; z1 = R.y + R.h; x1 = R.x + R.w - t0 * R.w; x0 = R.x + R.w - t1 * R.w; }
    const me = new THREE.Mesh(new THREE.BoxGeometry(cm(x1 - x0), cm((i + 1) * rise), cm(z1 - z0)), ms); me.userData.ownGeo = true;
    me.userData.zp = 5; me.position.set(cm((x0 + x1) / 2), cm(base + (i + 1) * rise / 2), cm((z0 + z1) / 2)); W3.house.add(me); addRay(me, 'floor', fi);
  }
  const v = s.dir % 2 === 0, dirv = [[0, -1], [1, 0], [0, 1], [-1, 0]][s.dir];
  const sideOff = v ? [R.x + 3, R.x + R.w - 3] : [R.y + 3, R.y + R.h - 3];
  const startA = v ? (s.dir === 0 ? R.y + R.h : R.y) : (s.dir === 1 ? R.x : R.x + R.w), len = v ? R.h : R.w;
  for (const so of sideOff.slice(0, 1)) {
    const p0 = v ? new THREE.Vector3(cm(so), cm(base + 85), cm(startA)) : new THREE.Vector3(cm(startA), cm(base + 85), cm(so));
    const p1 = p0.clone().add(new THREE.Vector3(cm(dirv[0] * len), cm(FH), cm(dirv[1] * len)));
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, p0.distanceTo(p1), 10), WOOD('#7a5a3e')); rail.userData.ownGeo = true;
    rail.position.copy(p0).add(p1).multiplyScalar(0.5); rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); W3.house.add(rail);
    for (let k = 0; k <= 3; k++) { const t = k / 3; const px = p0.x + (p1.x - p0.x) * t, pz = p0.z + (p1.z - p0.z) * t, py = p0.y + (p1.y - p0.y) * t; const post = new THREE.Mesh(gCyl(1.2, 1.2, 85, 8), M_METAL()); post.position.set(px, py - 0.425, pz); W3.house.add(post); }
  }
  W3.stairs.push({ x0: cm(R.x), x1: cm(R.x + R.w), z0: cm(R.y), z1: cm(R.y + R.h), y0: cm(base), H: cm(FH), st: s, fi });
}
function buildHoleRails(fi, s) {
  const R = stairRect(s), base = fi * FH, m = mat('#f4f4f2', { r: 0.5 }), wd = WOOD('#7a5a3e');
  const edges = [['n', R.x, R.y, R.x + R.w, R.y], ['s', R.x, R.y + R.h, R.x + R.w, R.y + R.h], ['w', R.x, R.y, R.x, R.y + R.h], ['e', R.x + R.w, R.y, R.x + R.w, R.y + R.h]];
  const top = ['n', 'e', 's', 'w'][s.dir];
  for (const [k, ax, ay, bx, by] of edges) {
    if (k === top) continue;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const inner = roomAt(fi, mx + (k === 'w' ? -8 : k === 'e' ? 8 : 0), my + (k === 'n' ? -8 : k === 's' ? 8 : 0)); if (!inner) continue;
    const t = 4, x0 = Math.min(ax, bx) - t / 2, x1 = Math.max(ax, bx) + t / 2, z0 = Math.min(ay, by) - t / 2, z1 = Math.max(ay, by) + t / 2;
    boxM(cm(x0), cm(base + RAIL_H - 5), cm(z0), cm(x1), cm(base + RAIL_H), cm(z1), wd).userData.zp = 2.5;
    const L = Math.max(bx - ax, by - ay), n = Math.max(2, Math.round(L / 12));
    for (let i = 0; i <= n; i++) { const px = ax + (bx - ax) * i / n, py = ay + (by - ay) * i / n; const p = new THREE.Mesh(gBox(2, RAIL_H - 5, 2), m); p.position.set(cm(px), cm(base + (RAIL_H - 5) / 2), cm(py)); W3.house.add(p); }
    W3.colliders.push({ x0: cm(x0), x1: cm(x1), z0: cm(z0), z1: cm(z1), y0: cm(base), y1: cm(base + RAIL_H), wall: true });
  }
}
function addFurn3D(fi, f) {
  const D = FURN[f.t]; if (!D) return null;
  const g = buildFurn(f); const base = fi * FH;
  // ラグ同士が重なる場合は少しずつ浮かせる
  const lift = f.t === 'rug' ? W3.furn.filter((o) => o.fi === fi && o.f.t === 'rug' && rectsOverlap(furnRect(o.f), furnRect(f), 1)).length % 6 : 0;
  g.position.set(cm(f.x), cm(base + f.e) + lift * 0.004, cm(f.y)); W3.house.add(g); fixFurnOverlaps(g); g.updateMatrixWorld(true);
  const e = { kind: 'furn', f, fi, g, ud: g.userData, open: false, tw: g.userData.tw || null, st: {} };
  g.traverse((m) => { if (m.isMesh) { m.userData.fe = e; addRay(m, 'furn', fi); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.userData.c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); m.userData.r = m.geometry.boundingSphere.radius * 1.5; } });
  const R = furnRect(f);
  if (!D.nocol && (D.p === 'floor' || (D.p === 'surface' && f.e <= 0)) && D.h >= 15) {
    e.col = { x0: cm(R.x), x1: cm(R.x + R.w), z0: cm(R.y), z1: cm(R.y + R.h), y0: cm(base + f.e), y1: cm(base + f.e + D.h), furnE: e };
    W3.colliders.push(e.col);
  }
  if (D.act && D.p !== 'ceil') {
    const pad = D.p === 'wall' ? 6 : 2;
    e.box = { x0: cm(R.x - pad), x1: cm(R.x + R.w + pad), z0: cm(R.y - pad), z1: cm(R.y + R.h + pad), y0: cm(base + f.e - (D.p === 'wall' ? 4 : 0)), y1: cm(base + f.e + Math.max(D.h, 25) + (D.p === 'wall' ? 4 : 0)) };
    e.reach = f.t === 'switch' ? 1.7 : ['bed_s', 'bed_d', 'kitchen', 'sofa3', 'bathtub'].includes(f.t) ? 2.6 : 2.2;
    e.label = () => furnLabel(e);
    W3.inter.push(e);
  }
  if (g.userData.light) { const L = { e, data: g.userData.light, on: true, pos: g.localToWorld(new THREE.Vector3(0, cm(g.userData.light.y), cm(g.userData.light.z || 0))) }; e.light = L; W3.lights.push(L); }
  if (e.tw) W3.anim.push(e);
  W3.furn.push(e);
  return e;
}
function removeFurn3D(e) {
  W3.house.remove(e.g); e.removed = true;
  e.g.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (m && m.userData && m.userData.own) m.dispose(); }); if (o.userData.ownGeo) o.geometry.dispose(); } });
  W3.ray = W3.ray.filter((m) => m.userData.fe !== e); W3.rayNear = W3.rayNear.filter((m) => m.userData.fe !== e);
  W3.colliders = W3.colliders.filter((c) => c.furnE !== e); W3.inter = W3.inter.filter((i) => i !== e);
  W3.lights = W3.lights.filter((l) => l.e !== e); W3.anim = W3.anim.filter((a) => a !== e); W3.furn = W3.furn.filter((x) => x !== e);
  loopStop(e.f.id);
}
function furnLabel(e) {
  const t = e.f.t, D = FURN[t], st = e.st;
  switch (D.act) {
    case 'sit': return '座る'; case 'sleep': return '寝る';
    case 'tv': return !st.ch ? 'テレビをつける' : st.ch >= TV_CH.length - 1 ? 'テレビを消す' : 'チャンネルを変える';
    case 'pc': return st.on ? 'パソコンを消す' : 'パソコンをつける';
    case 'open': return e.open ? '閉める' : '開ける';
    case 'washer': return st.on ? '洗濯をとめる' : '洗濯スタート';
    case 'water': return st.on ? '水を止める' : '水を出す';
    case 'flush': return '水を流す'; case 'tub': return e.open ? 'お湯を抜く' : 'お湯をはる';
    case 'light': return e.light && e.light.on ? 'ライトを消す' : 'ライトをつける';
    case 'switch': return switchAnyOn(e) ? '照明を消す' : '照明をつける';
    case 'curtain': return e.open ? 'カーテンを閉める' : 'カーテンを開ける';
    case 'piano': return 'ピアノを弾く'; case 'bell': return 'おりんを鳴らす'; case 'kotatsu': return st.on ? 'こたつを消す' : 'こたつをつける';
  }
  return null;
}
function switchLightsOf(e) { return W3.lights.filter((l) => l.e.f.sw === e.f.id && l.e.fi === e.fi); }
function switchAnyOn(e) { return switchLightsOf(e).some((l) => l.on); }
function setLight(L, on) { L.on = on; for (const [m, ei] of L.data.mats) m.emissiveIntensity = on ? ei : 0; W3.poolT = 0; }
function updateSwitchInd(e) { if (e.ud.ind) e.ud.ind.emissiveIntensity = switchAnyOn(e) ? 0.15 : 1.2; }

/* =========================================================
   3D：歩く・アクション・家具の設置・画面
   ========================================================= */
const PL = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0, mode: 'walk', seat: null, prev: null, run: false, stepAcc: 0, bob: 0, ground: true, fi: 0 };
const INP = { keys: {}, locked: false, touch: false, stick: { id: null, x: 0, y: 0, cx: 0, cy: 0 }, look: { id: null, x: 0, y: 0 } };
const HB = { items: ['hand'].concat(FURN_ORDER), idx: 0, rot: 0, ghost: null, gkey: '', gok: null, place: null, nameT: 0 };
const TV_CH = ['OFF', '風景', 'ニュース', 'ゲーム実況', '砂嵐', 'カラーバー'];
const _ray = new (window.THREE ? THREE.Raycaster : Object)();
const _v0 = window.THREE ? new THREE.Vector2(0, 0) : null;

/* ---------- 地面の高さ・当たり判定 ---------- */
function groundAt(x, z, feet) {
  let best = cm(GL); const lim = feet + cm(STEP_UP);
  for (const r of W3.floorRects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && r.y <= lim && r.y > best) best = r.y;
  for (const s of W3.stairs) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { const h = s.y0 + stairT(s.st, x * 100, z * 100) * s.H; if (h <= lim && h > best) best = h; }
  return best;
}
function stairBlocked(x, z, feet) {
  for (const s of W3.stairs) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { const h = s.y0 + stairT(s.st, x * 100, z * 100) * s.H; if (h > feet + cm(STEP_UP) + 0.02 && h < feet + 3) return true; }
  return false;
}
function collide(px, pz, feet, near) {
  const r = 0.24, lo = feet + 0.12, hi = feet + 1.75; let x = px, z = pz;
  for (let it = 0; it < 3; it++) {
    let moved = false;
    for (const c of near) {
      if (c.y1 < lo || c.y0 > hi) continue;
      if (c.door && c.door.open) continue; if (c.win && c.win.open && c.win.walk) continue;
      const qx = clamp(x, c.x0, c.x1), qz = clamp(z, c.z0, c.z1), dx = x - qx, dz = z - qz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); x = qx + dx / d * r; z = qz + dz / d * r; }
      else { const l = x - c.x0, rr = c.x1 - x, t = z - c.z0, b = c.z1 - z, m = Math.min(l, rr, t, b); if (m === l) x = c.x0 - r; else if (m === rr) x = c.x1 + r; else if (m === t) z = c.z0 - r; else z = c.z1 + r; }
      moved = true;
    }
    if (!moved) break;
  }
  return [x, z];
}
function floorSndAt(x, z, y) {
  for (const r of W3.floorRects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && Math.abs(r.y - y) < 0.05) return r.snd;
  for (const s of W3.stairs) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return 'wood';
  return 'grass';
}
function placePlayer() {
  const L = W3.last;
  if (L) { const g = groundAt(L.x, L.z, L.y + 0.05); if (Math.abs(g - L.y) < 0.1 && W3.floorRects.some((r) => L.x > r.x0 && L.x < r.x1 && L.z > r.z0 && L.z < r.z1)) { Object.assign(PL, { x: L.x, y: g, z: L.z, yaw: L.yaw, pitch: 0, mode: 'walk', vy: 0 }); return; } }
  const F = plan.floors[0]; const rooms = F.rooms.length ? F.rooms : plan.floors.find((f) => f.rooms.length).rooms;
  const ent = rooms.find((r) => r.type === 'entrance') || rooms.find((r) => !isOpenT(r.type)) || rooms[0];
  let cx = 0, cz = 0; for (const r of rooms) { const M = roomMain(r); cx += M.x + M.w / 2; cz += M.y + M.h / 2; } cx /= rooms.length; cz /= rooms.length;
  const efi = plan.floors.findIndex((f) => f.rooms.includes(ent));
  const EM = roomMain(ent); PL.x = cm(EM.x + EM.w / 2); PL.z = cm(EM.y + EM.h / 2); PL.y = groundAt(PL.x, PL.z, cm(Math.max(0, efi) * FH) + 0.05);
  const dx = cm(cx) - PL.x, dz = cm(cz) - PL.z; PL.yaw = Math.atan2(-dx, -dz); PL.pitch = 0; PL.mode = 'walk'; PL.vy = 0;
}

/* ---------- 入力 ---------- */
function bind3DInput() {
  const el = $('glWrap');
  el.addEventListener('pointerdown', (e) => {
    if (!W3.active) return;
    if (e.pointerType === 'mouse') {
      INP.touch = false; updateTouchUI();
      if (document.pointerLockElement !== el) { if (el.requestPointerLock) el.requestPointerLock(); return; }
      if (e.button === 0) { if (HB.idx > 0) placeAction(); else doAction(); } else if (e.button === 2) removeAction();
      return;
    }
    e.preventDefault(); INP.touch = true; updateTouchUI();
    if (INP.look.id == null) { INP.look.id = e.pointerId; INP.look.x = e.clientX; INP.look.y = e.clientY; INP.look.sx = e.clientX; INP.look.sy = e.clientY; INP.look.t = performance.now(); }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== INP.look.id) return;
    const dx = e.clientX - INP.look.x, dy = e.clientY - INP.look.y; INP.look.x = e.clientX; INP.look.y = e.clientY;
    PL.yaw -= dx * 0.0055 * SET.sens; PL.pitch = clamp(PL.pitch - dy * 0.0055 * SET.sens, -1.45, 1.45);
  });
  const endLook = (e) => {
    if (e.pointerId !== INP.look.id) return; INP.look.id = null;
    if (Math.hypot(e.clientX - INP.look.sx, e.clientY - INP.look.sy) < 8 && performance.now() - INP.look.t < 300) { if (HB.idx > 0) placeAction(); else doAction(); }
  };
  el.addEventListener('pointerup', endLook); el.addEventListener('pointercancel', endLook);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => { if (!W3.active) return; e.preventDefault(); hbSelect(HB.idx + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
  document.addEventListener('pointerlockchange', () => { INP.locked = document.pointerLockElement === el; updateTouchUI(); });
  document.addEventListener('mousemove', (e) => { if (!INP.locked || !W3.active) return; PL.yaw -= e.movementX * 0.0022 * SET.sens; PL.pitch = clamp(PL.pitch - e.movementY * 0.0022 * SET.sens, -1.45, 1.45); });
  const st = $('stick');
  st.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); INP.touch = true; try { st.setPointerCapture(e.pointerId); } catch (_) {} const r = st.getBoundingClientRect(); INP.stick.id = e.pointerId; INP.stick.cx = r.left + r.width / 2; INP.stick.cy = r.top + r.height / 2; moveStick(e); });
  st.addEventListener('pointermove', (e) => { if (e.pointerId === INP.stick.id) moveStick(e); });
  const endS = (e) => { if (e.pointerId !== INP.stick.id) return; INP.stick.id = null; INP.stick.x = INP.stick.y = 0; $('stickKnob').style.transform = 'translate(-50%,-50%)'; };
  st.addEventListener('pointerup', endS); st.addEventListener('pointercancel', endS);
  const tb = (id, fn) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audioInit(); fn(b); }); };
  tb('tAction', () => doAction()); tb('tPlace', () => placeAction()); tb('tRemove', () => removeAction());
  tb('tRotate', () => { HB.rot = (HB.rot + 1) % 4; se('ui'); });
  tb('tRun', (b) => { PL.run = !PL.run; b.classList.toggle('on', PL.run); });
  $('hotbar').addEventListener('pointerdown', (e) => { const b = e.target.closest('.hb'); if (!b) return; e.stopPropagation(); hbSelect(Number(b.dataset.i)); });
}
function moveStick(e) {
  let dx = e.clientX - INP.stick.cx, dy = e.clientY - INP.stick.cy; const R = 48, d = Math.hypot(dx, dy);
  if (d > R) { dx = dx / d * R; dy = dy / d * R; }
  INP.stick.x = dx / R; INP.stick.y = dy / R; $('stickKnob').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
function updateTouchUI() {
  $('touchUI').classList.toggle('show', INP.touch);
  $('pcHelp').classList.toggle('show', !INP.touch && W3.active);
  $('clickToStart').classList.toggle('show', W3.active && !INP.touch && !INP.locked);
  $('crosshair').classList.toggle('show', W3.active);
}
function key3D(e) {
  const c = e.code; INP.keys[c] = true;
  if (c === 'Space' || c === 'KeyE') { e.preventDefault(); if (!e.repeat) doAction(); return; }
  if (c === 'Tab' || c === 'KeyM') { e.preventDefault(); exitWalk(); return; }
  if (/^Digit[0-9]$/.test(c)) { const n = Number(c.slice(5)); hbSelect(n === 0 ? 9 : n - 1); return; }
  if (c === 'KeyR') { HB.rot = (HB.rot + 1) % 4; se('ui'); return; }
  if (c === 'KeyF') { placeAction(); return; }
  if (c === 'KeyX' || c === 'Delete') { removeAction(); return; }
  if (c === 'KeyT') { cycleTime(); return; }
  if (c === 'KeyQ') { hbSelect(HB.idx - 1); return; } if (c === 'KeyZ') { hbSelect(HB.idx + 1); return; }
}

/* ---------- ホットバー ---------- */
function renderHotbar() {
  $('hotbar').innerHTML = HB.items.map((k, i) => `<button class="hb${i === HB.idx ? ' on' : ''}" data-i="${i}" title="${k === 'hand' ? '手（アクション）' : FURN[k].n}">${k === 'hand' ? '✋' : FURN[k].i}${i < 10 ? `<em>${(i + 1) % 10}</em>` : ''}</button>`).join('');
  hbSelect(HB.idx, true);
}
function hbSelect(i, silent) {
  const n = HB.items.length; HB.idx = ((i % n) + n) % n;
  const bs = $('hotbar').children; for (let k = 0; k < bs.length; k++) bs[k].classList.toggle('on', k === HB.idx);
  const b = bs[HB.idx]; if (b && b.scrollIntoView) b.scrollIntoView({ inline: 'center', block: 'nearest' });
  const k = HB.items[HB.idx]; $('hbName').textContent = k === 'hand' ? '✋ 手（アクション）' : `${FURN[k].i} ${FURN[k].n}`; $('hbName').classList.add('show'); HB.nameT = 1.6;
  $('tPlace').classList.toggle('dim', HB.idx === 0); $('tRotate').classList.toggle('dim', HB.idx === 0);
  if (!silent) se('ui');
}
function setGhost(P) {
  if (!P) { if (HB.ghost) HB.ghost.visible = false; return; }
  const key = P.f.t + '|' + P.f.r;
  if (key !== HB.gkey) { if (HB.ghost) W3.scene.remove(HB.ghost); HB.ghost = buildFurn(Object.assign({ c: FURN[P.f.t].c, id: 'ghost' }, P.f), P.ok ? 'ok' : 'bad'); HB.gok = P.ok; HB.gkey = key; W3.scene.add(HB.ghost); }
  if (HB.gok !== P.ok) { const m = P.ok ? GHOST_OK : GHOST_BAD; HB.ghost.traverse((o) => { if (o.isMesh) o.material = m; }); HB.gok = P.ok; }
  HB.ghost.visible = true; HB.ghost.position.set(cm(P.f.x), cm(P.fi * FH + P.f.e) + 0.003, cm(P.f.y));
}
function castCenter(far) { _ray.setFromCamera(_v0, W3.cam); _ray.far = far || 6; return _ray.intersectObjects(W3.rayNear, false); }
function rectHits(fi, R, selfE) {
  const pcs = W3.pieces[fi] || [];
  for (const p of pcs) { if (p.y0 > 1) continue; const q = p.o === 'h' ? { x: p.a, y: p.c - WALL_T / 2, w: p.b - p.a, h: WALL_T } : { x: p.c - WALL_T / 2, y: p.a, w: WALL_T, h: p.b - p.a }; if (rectsOverlap(R, q, 1)) return true; }
  for (const e of W3.furn) { if (e === selfE || e.fi !== fi) continue; const D = FURN[e.f.t]; if (D.rug || D.p === 'ceil' || D.p === 'wall' || (D.p === 'surface' && e.f.e > 0)) continue; if (rectsOverlap(R, padRect(e.f), 0.01)) return true; }
  for (const s of W3.stairs) if (s.fi === fi && rectsOverlap(R, stairRect(s.st), 1)) return true;
  return false;
}
function computePlacement() {
  const t = HB.items[HB.idx]; if (t === 'hand' || PL.mode !== 'walk') return null; const D = FURN[t];
  const hits = castCenter(6);
  for (const h of hits) {
    const ud = h.object.userData, k = ud.kind, fi = ud.fi, base = fi * FH;
    const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    if (D.p === 'wall') {
      if (k === 'furn') continue; if (k !== 'wall') return null;
      const pc = ud.piece; if (!pc || pc.kind !== 'full' || Math.abs(n.y) > 0.3) return null;
      const inw = Math.sign(pc.o === 'h' ? n.z : n.x); if (!inw) return null;
      const al = awayFromCorner(fi, pc.o, pc.c, snapV((pc.o === 'h' ? h.point.x : h.point.z) * 100, 5), inw, t);
      const p = wallItemPos(pc.o, pc.c, al, inw, t); const e = clamp(snapV(h.point.y * 100 - base - D.h / 2, 5), 10, CEIL_H - D.h - 2);
      const rm = roomAt(fi, p.x, p.y);
      return { fi, f: { t, x: p.x, y: p.y, r: p.r, e }, ok: !!rm && wallSpotFree(fi, pc.o, pc.c, al, D.w / 2, e, e + D.h) };
    }
    if (D.p === 'ceil') {
      if (k === 'furn') continue; if (k !== 'floor' && k !== 'ceil') return null;
      const x = snapV(h.point.x * 100, 5), y = snapV(h.point.z * 100, 5), rm = roomAt(fi, x, y);
      return { fi, f: { t, x, y, r: 0, e: CEIL_H - D.h }, ok: !!rm && !ROOM_TYPES[rm.type].outdoor && rm.type !== 'void' };
    }
    if (k === 'wall' || k === 'ceil' || k === 'ground') return null;
    if (k === 'furn') {
      if (D.p === 'surface' && n.y > 0.7) { const x = snapV(h.point.x * 100, 2), y = snapV(h.point.z * 100, 2); return { fi, f: { t, x, y, r: HB.rot, e: Math.round(h.point.y * 100 - base) }, ok: true }; }
      continue;
    }
    if (k === 'floor') {
      if (n.y < 0.7) return null;
      const x = snapV(h.point.x * 100, 5), y = snapV(h.point.z * 100, 5), f = { t, x, y, r: HB.rot, e: 0 };
      const rm = roomAt(fi, x, y);
      let ok = Math.abs(h.point.y * 100 - base) < 3 && !!rm && rm.type !== 'void';
      if (ok && !D.rug) ok = !rectHits(fi, padRect(f));
      return { fi, f, ok };
    }
  }
  return null;
}
function placeAction() {
  if (HB.idx === 0) { doAction(); return; }
  const P = HB.place; if (!P) { se('error'); toast('置ける場所に向けてね'); return; }
  if (!P.ok) { se('error'); toast('ここには置けないよ'); return; }
  const F = plan.floors[P.fi]; const f = mkFurn(P.f.t, P.f.x, P.f.y, P.f.r, { e: P.f.e }); F.furn.push(f);
  let swE = null;
  if (FURN[f.t].p === 'ceil') { const sw = autoSwitch(P.fi, f); if (sw) { swE = W3.furn.find((e) => e.f === sw); if (!swE) { swE = addFurn3D(P.fi, sw); toast('照明スイッチも壁にセットしたよ'); } } }
  addFurn3D(P.fi, f); if (swE) updateSwitchInd(swE);
  W3.nearT = 0; se('place'); commit();
}
function removeAction() {
  let e = null;
  for (const h of castCenter(5)) { const k = h.object.userData.kind; if (k === 'furn') { e = h.object.userData.fe; break; } if (k === 'wall' || k === 'floor' || k === 'ceil') break; }
  if (!e && W3.target && W3.target.kind === 'furn') e = W3.target;
  if (!e) { se('error'); toast('撤去したい家具に向けてね'); return; }
  const F = plan.floors[e.fi], i = F.furn.indexOf(e.f); if (i >= 0) F.furn.splice(i, 1);
  if (e.f.t === 'switch') F.furn.forEach((o) => { if (o.sw === e.f.id) delete o.sw; });
  if (PL.mode !== 'walk' && PL.seatE === e) standUp();
  removeFurn3D(e); W3.nearT = 0; se('remove'); commit();
}

/* ---------- アクション ---------- */
function rayBox(o, d, b) {
  let t0 = 0, t1 = 1e9; const ax = ['x', 'y', 'z'], lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
  for (let i = 0; i < 3; i++) { const oo = o[ax[i]], dd = d[ax[i]]; if (Math.abs(dd) < 1e-9) { if (oo < lo[i] || oo > hi[i]) return -1; continue; } let a = (lo[i] - oo) / dd, c = (hi[i] - oo) / dd; if (a > c) { const t = a; a = c; c = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return -1; }
  return t0;
}
const _dir = window.THREE ? new THREE.Vector3() : null;
function findTarget(near) {
  const o = W3.cam.position; W3.cam.getWorldDirection(_dir);
  let best = null, bt = 1e9;
  for (const it of W3.inter) { if (!it.box) continue; const t = rayBox(o, _dir, it.box); if (t < 0 || t > it.reach || t >= bt) continue; best = it; bt = t; }
  if (!best) return null;
  for (const c of near) { if (!c.wall) continue; const t = rayBox(o, _dir, c); if (t >= 0 && t < bt - 0.08) return null; }
  return best;
}
function doAction() {
  audioInit();
  if (PL.mode !== 'walk') { standUp(); return; }
  const t = W3.target; if (!t) return;
  if (t.kind === 'door') { t.open = !t.open; se(t.d.k === 'swing' ? (t.open ? 'doorOpen' : 'doorClose') : 'slide'); return; }
  if (t.kind === 'win') { t.open = !t.open; se('slide'); return; }
  furnAction(t);
}
function furnAction(e) {
  const f = e.f, D = FURN[f.t], st = e.st, ud = e.ud; const wp = e.g.getWorldPosition(new THREE.Vector3()); wp.y += cm(D.h / 2);
  switch (D.act) {
    case 'sit': sitOn(e, false); break;
    case 'sleep': sitOn(e, true); break;
    case 'tv':
      st.ch = ((st.ch || 0) + 1) % TV_CH.length; se('tv'); loopStop(f.id);
      if (st.ch === 4) loopStart(f.id, 'static', wp); if (st.ch === 5) loopStart(f.id, 'beep', wp);
      if (ud.screen) { if (!st.ch) blankScreen(ud.screen); else { ud.screen.st = {}; drawTV(ud.screen, st.ch, 0); } }
      toast(st.ch ? `📺 ${st.ch}ch「${TV_CH[st.ch]}」` : '📺 テレビを消した'); break;
    case 'pc': st.on = !st.on; se('switch'); if (ud.screen) { if (st.on) drawPC(ud.screen, 0); else blankScreen(ud.screen); } break;
    case 'open': e.open = !e.open; se(e.open ? 'open' : 'close'); break;
    case 'washer': st.on = !st.on; if (st.on) { loopStart(f.id, 'washer', wp); toast('🌀 洗濯スタート！'); } else loopStop(f.id); se('switch'); break;
    case 'water': st.on = !st.on; if (ud.water) ud.water.visible = st.on; if (st.on) loopStart(f.id, 'water', wp); else loopStop(f.id); break;
    case 'flush': se('flush'); st.flushT = 2.6; toast('🚽 ジャー！'); break;
    case 'tub': e.open = !e.open; loopStart(f.id, 'fill', wp); st.fillT = 3.2; toast(e.open ? '🛁 お湯はりをはじめます' : '🛁 お湯を抜いています'); break;
    case 'light': if (e.light) { setLight(e.light, !e.light.on); se('switch'); } break;
    case 'switch': { const ls = switchLightsOf(e); if (!ls.length) { toast('つながっている照明がないよ'); se('switch'); break; } const any = ls.some((l) => l.on); ls.forEach((l) => setLight(l, !any)); updateSwitchInd(e); se('switch'); break; }
    case 'curtain': e.open = !e.open; se('slide'); break;
    case 'piano': se('piano'); toast('🎹 ♪♪♪'); break;
    case 'bell': se('bell'); toast('🔔 チーン…'); break;
    case 'kotatsu': st.on = !st.on; if (ud.heat) { ud.heat.emissive.copy(lc('#ff4a10')); ud.heat.emissiveIntensity = st.on ? 0.35 : 0; } se(st.on ? 'kotatsu' : 'switch'); toast(st.on ? '🔥 こたつ、ぬくぬく' : 'こたつを消した'); break;
  }
}
function sitOn(e, lie) {
  const f = e.f, D = FURN[f.t], base = e.fi * FH; let lx = 0, lz = lie ? -62 : 6;
  if (f.t === 'sofa3') { let bd = 1e9; for (const ox of [-56, 0, 56]) { const p = local2w(f, ox, 6); const d = Math.hypot(p.x / 100 - PL.x, p.y / 100 - PL.z); if (d < bd) { bd = d; lx = ox; } } }
  if (f.t === 'bed_d') { const a = local2w(f, -34, lz), b = local2w(f, 34, lz); lx = Math.hypot(a.x / 100 - PL.x, a.y / 100 - PL.z) < Math.hypot(b.x / 100 - PL.x, b.y / 100 - PL.z) ? -34 : 34; }
  const p = local2w(f, lx, lz);
  PL.prev = { x: PL.x, y: PL.y, z: PL.z }; PL.mode = lie ? 'sleep' : 'sit'; PL.seatE = e;
  PL.seat = { x: cm(p.x), z: cm(p.y), eye: cm(base + f.e + D.seat) + (lie ? 0.2 : D.seat < 20 ? 0.76 : 0.8) };
  PL.yaw = f.r * Math.PI / 2 + Math.PI; PL.pitch = lie ? 1.15 : -0.06;
  se('sit'); toast(lie ? '😴 おやすみ…（スペースで起きる）' : 'スペースで立ち上がる');
}
function standUp() { PL.mode = 'walk'; PL.seatE = null; if (PL.prev) { PL.x = PL.prev.x; PL.y = PL.prev.y; PL.z = PL.prev.z; } PL.pitch = 0; se('sit'); }

/* ---------- テレビ・パソコン・時計の画面 ---------- */
function blankScreen(sc) { sc.ctx.fillStyle = '#050608'; sc.ctx.fillRect(0, 0, sc.c.width, sc.c.height); sc.tex.needsUpdate = true; }
function drawTV(sc, ch, t) {
  const x = sc.ctx, w = sc.c.width, h = sc.c.height, S = sc.st || (sc.st = {});
  x.save();
  if (ch === 1) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3d7cc9'); g.addColorStop(0.7, '#ffd6a0'); g.addColorStop(1, '#ffb37a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,240,200,.95)'; x.beginPath(); x.arc(w * 0.72, h * 0.42, 16, 0, 7); x.fill();
    for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(255,255,255,.75)'; const cx = ((k * 90 + t * 12) % (w + 80)) - 40; x.beginPath(); x.ellipse(cx, 20 + k * 9, 24, 7, 0, 0, 7); x.fill(); }
    const L = [['#6c86a8', 0.55, 6, 30], ['#4b6a55', 0.7, 14, 22], ['#2d4a35', 0.85, 30, 16]];
    for (const [c, yb, sp, amp] of L) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 4) { const q = (i + t * sp) * 0.03; x.lineTo(i, h * yb - Math.abs(Math.sin(q) * amp + Math.sin(q * 2.3) * amp * 0.4)); } x.lineTo(w, h); x.fill(); }
  } else if (ch === 2) {
    x.fillStyle = '#163463'; x.fillRect(0, 0, w, h); x.fillStyle = '#21508f'; for (let i = 0; i < 6; i++) x.fillRect(i * 46 + 8, 18, 30, 60);
    x.fillStyle = '#2b2d33'; x.beginPath(); x.arc(w / 2, 62, 16, 0, 7); x.fill(); x.fillStyle = '#1d2c48'; x.fillRect(w / 2 - 26, 78, 52, 40); x.fillStyle = '#f1f1f1'; x.fillRect(w / 2 - 4, 80, 8, 14);
    x.fillStyle = '#d9dde4'; x.fillRect(0, 100, w, 14); x.fillStyle = '#c0392b'; x.fillRect(0, 100, 58, 14);
    x.font = 'bold 10px sans-serif'; x.fillStyle = '#fff'; x.fillText('MADORI NEWS', 4, 111);
    x.fillStyle = '#111'; x.fillRect(0, h - 18, w, 18); x.fillStyle = '#ffe66b'; x.font = '11px sans-serif';
    const msg = '【速報】あなたの家が完成しました ／ 天気：家の中はずっと晴れ ／ 今日のラッキー家具は観葉植物 ／ made by hiro ／ ';
    const tw = x.measureText(msg).width; const off = (t * 40) % tw; x.fillText(msg + msg, -off, h - 5);
    const d = new Date(); x.fillStyle = '#fff'; x.font = 'bold 11px sans-serif'; x.fillText(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, w - 38, 14);
  } else if (ch === 3) {
    if (!S.p) S.p = { bx: w / 2, by: h / 2, vx: 110, vy: 70, a: h / 2, b: h / 2, sa: 0, sb: 0 };
    const P = S.p, dt = Math.min(0.1, t - (S.lt || t)); S.lt = t;
    P.bx += P.vx * dt; P.by += P.vy * dt;
    if (P.by < 6 || P.by > h - 6) P.vy = -P.vy;
    P.a += clamp(P.by - P.a, -90 * dt, 90 * dt); P.b += clamp(P.by - P.b, -80 * dt, 80 * dt);
    if (P.bx < 14) { if (Math.abs(P.by - P.a) < 20) P.vx = Math.abs(P.vx) * 1.03; else { P.sb++; P.bx = w / 2; P.vx = 110; } }
    if (P.bx > w - 14) { if (Math.abs(P.by - P.b) < 20) P.vx = -Math.abs(P.vx) * 1.03; else { P.sa++; P.bx = w / 2; P.vx = -110; } }
    x.fillStyle = '#0b0f1a'; x.fillRect(0, 0, w, h); x.fillStyle = '#334'; for (let y = 0; y < h; y += 10) x.fillRect(w / 2 - 1, y, 2, 6);
    x.fillStyle = '#7CFFB2'; x.fillRect(6, P.a - 16, 5, 32); x.fillStyle = '#FF7CC8'; x.fillRect(w - 11, P.b - 16, 5, 32); x.fillStyle = '#fff'; x.fillRect(P.bx - 3, P.by - 3, 6, 6);
    x.font = 'bold 16px monospace'; x.fillText(String(P.sa), w / 2 - 28, 22); x.fillText(String(P.sb), w / 2 + 18, 22);
    x.font = '9px sans-serif'; x.fillStyle = '#ffd34d'; x.fillText('● LIVE ゲーム実況', 6, h - 6);
  } else if (ch === 4) {
    const id = x.createImageData(w, h), d = id.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } x.putImageData(id, 0, 0);
  } else if (ch === 5) {
    const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    cols.forEach((c, i) => { x.fillStyle = c; x.fillRect((i * w) / 7, 0, w / 7 + 1, h * 0.7); });
    x.fillStyle = '#111'; x.fillRect(0, h * 0.7, w, h * 0.3); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText('しばらくお待ちください', w / 2, h * 0.88);
  }
  x.restore(); sc.tex.needsUpdate = true;
}
function drawPC(sc, t) {
  const x = sc.ctx, w = sc.c.width, h = sc.c.height;
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1e3c72'); g.addColorStop(1, '#6a4c93'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, h - 14, w, 14); x.fillStyle = '#4fc3f7'; x.fillRect(4, h - 11, 9, 9);
  x.fillStyle = '#1b1f27'; x.fillRect(22, 14, w - 44, h - 38); x.fillStyle = '#2c313c'; x.fillRect(22, 14, w - 44, 10);
  x.fillStyle = '#ff5f56'; x.fillRect(26, 17, 4, 4); x.fillStyle = '#ffbd2e'; x.fillRect(33, 17, 4, 4); x.fillStyle = '#27c93f'; x.fillRect(40, 17, 4, 4);
  x.font = '8px monospace'; const lines = ['// MADORI WALK', 'const house = build();', 'house.walk(175 /*cm*/);', 'if (door.open) se("ガチャ");', '', '/* made by hiro */'];
  lines.forEach((l, i) => { x.fillStyle = i === 5 ? '#ffd34d' : i === 0 ? '#7f8c8d' : '#a6e22e'; x.fillText(l, 28, 34 + i * 10); });
  if (Math.floor(t * 2) % 2 === 0) { x.fillStyle = '#fff'; x.fillRect(28 + x.measureText(lines[5]).width + 2, 34 + 5 * 10 - 7, 4, 8); }
  sc.tex.needsUpdate = true;
}

/* ---------- 毎フレームの更新 ---------- */
function update3D(dt) {
  const now = performance.now() / 1000;
  W3.nearT -= dt;
  if (W3.nearT <= 0) {
    W3.nearT = 0.35; const p = W3.cam.position;
    W3.rayNear = W3.ray.filter((m) => m.userData.kind === 'ground' || (m.userData.c && m.userData.c.distanceTo(p) < 7 + m.userData.r));
    W3.colNear = W3.colliders.filter((c) => c.x1 > PL.x - 4 && c.x0 < PL.x + 4 && c.z1 > PL.z - 4 && c.z0 < PL.z + 4);
  }
  const near = W3.colNear || W3.colliders;
  // 移動
  let mv = 0;
  if (PL.mode === 'walk') {
    let f = 0, s = 0; const K = INP.keys;
    if (K.KeyW || K.ArrowUp) f += 1; if (K.KeyS || K.ArrowDown) f -= 1; if (K.KeyD || K.ArrowRight) s += 1; if (K.KeyA || K.ArrowLeft) s -= 1;
    f -= INP.stick.y; s += INP.stick.x;
    const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
    const run = PL.run || K.ShiftLeft || K.ShiftRight; const spd = run ? 3.2 : 1.45;
    const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw), rx = Math.cos(PL.yaw), rz = -Math.sin(PL.yaw);
    const dx = (fx * f + rx * s) * spd * dt, dz = (fz * f + rz * s) * spd * dt;
    const ox = PL.x, oz = PL.z;
    let nx = PL.x + dx; if (stairBlocked(nx, PL.z, PL.y)) nx = PL.x;
    let nz = PL.z + dz; if (stairBlocked(nx, nz, PL.y)) nz = PL.z;
    [PL.x, PL.z] = collide(nx, nz, PL.y, near);
    if (stairBlocked(PL.x, PL.z, PL.y)) { PL.x = ox; PL.z = oz; }
    const g = groundAt(PL.x, PL.z, PL.y);
    if (PL.y > g + 0.001) {
      if (PL.ground && PL.y - g < 0.45) PL.y = g;
      else { PL.vy -= 9.8 * dt; PL.y += PL.vy * dt; if (PL.y <= g) { if (PL.vy < -4) se('doorClose'); PL.y = g; PL.vy = 0; } }
    } else if (PL.y < g) { PL.y = Math.min(g, PL.y + Math.max(0.03, (g - PL.y) * Math.min(1, dt * 14))); PL.vy = 0; }
    PL.ground = PL.y <= g + 0.01;
    mv = Math.hypot(PL.x - ox, PL.z - oz);
    if (PL.ground && mv > 0.0005) { PL.stepAcc += mv; PL.bob += mv * 7.5; if (PL.stepAcc > (run ? 0.85 : 0.62)) { PL.stepAcc = 0; se('step', floorSndAt(PL.x, PL.z, PL.y)); } }
    W3.cam.position.set(PL.x, PL.y + cm(EYE_H) + Math.sin(PL.bob) * 0.022 * clamp(mv / dt / 1.4, 0, 1), PL.z);
  } else {
    W3.cam.position.set(PL.seat.x, PL.seat.eye, PL.seat.z);
  }
  W3.cam.rotation.y = PL.yaw; W3.cam.rotation.x = PL.pitch;
  W3.cam.updateMatrixWorld();
  // 目の前のもの
  W3.target = PL.mode === 'walk' ? findTarget(near) : null;
  const lab = PL.mode !== 'walk' ? (PL.mode === 'sleep' ? '起きる' : '立ち上がる') : W3.target ? W3.target.label() : null;
  $('prompt').textContent = lab ? (INP.touch ? lab : '␣ ' + lab) : ''; $('prompt').classList.toggle('show', !!lab);
  $('tAction').textContent = lab || 'アクション';
  // 設置プレビュー
  HB.place = computePlacement(); setGhost(HB.place);
  if (HB.nameT > 0) { HB.nameT -= dt; if (HB.nameT <= 0) $('hbName').classList.remove('show'); }
  // アニメーション
  const k = Math.min(1, dt * 7);
  for (const e of W3.anim) { if (!e.tw) continue; const sp = e.f && e.f.t === 'bathtub' ? Math.min(1, dt * 0.9) : k; for (const t of e.tw) { if (t.v == null) t.v = t.a; const tg = e.open ? t.b : t.a; if (Math.abs(tg - t.v) < 1e-4) continue; t.v += (tg - t.v) * sp; const o = t.o; if (t.p === 'ry') o.rotation.y = t.v; else if (t.p === 'px') o.position.x = t.v; else if (t.p === 'pz') o.position.z = t.v; else if (t.p === 'py') o.position.y = t.v; else if (t.p === 'sx') o.scale.x = t.v; } }
  const d = new Date();
  for (const e of W3.furn) {
    const ud = e.ud, st = e.st; if (!ud) continue;
    if (ud.hands) { const s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, hr = (d.getHours() % 12) + m / 60; ud.hands.s.rotation.z = -s / 60 * Math.PI * 2; ud.hands.m.rotation.z = -m / 60 * Math.PI * 2; ud.hands.h.rotation.z = -hr / 12 * Math.PI * 2; }
    if (ud.drum && st.on) ud.drum.rotation.y += dt * 11;
    if (ud.swirl && st.flushT > 0) { st.flushT -= dt; ud.swirl.rotation.y += dt * 16; }
    if (st.fillT > 0) { st.fillT -= dt; if (st.fillT <= 0) loopStop(e.f.id); }
    if (ud.screen && (st.ch || st.on)) {
      const dist = Math.hypot(e.g.position.x - PL.x, e.g.position.z - PL.z);
      if (dist < 10) { ud.screen.t += dt; if (ud.screen.t > 0.05) { ud.screen.t = 0; if (st.ch) drawTV(ud.screen, st.ch, now); else if (st.on) drawPC(ud.screen, now); } }
    }
  }
  // 照明（近い順に8灯まで本物の光を当てる）
  W3.poolT -= dt;
  if (W3.poolT <= 0) {
    W3.poolT = 0.25; const T = TIMES[W3.time], p = W3.cam.position;
    const list = W3.lights.filter((l) => l.on && l.pos).map((l) => ({ l, d: l.pos.distanceToSquared(p) })).sort((a, b) => a.d - b.d);
    W3.pool.forEach((pl, i) => { const it = list[i]; if (it && it.d < 400) { pl.position.copy(it.l.pos); pl.color.setHex(it.l.data.col); pl.intensity = it.l.data.int * T.li; pl.distance = it.l.data.dist; } else pl.intensity = 0; });
  }
  loopsUpdate(W3.cam.position.x, W3.cam.position.y, W3.cam.position.z);
  const fi = clamp(Math.floor((PL.mode === 'walk' ? PL.y : PL.seat.eye - 1) / cm(FH) + 0.3), 0, 2);
  if (fi !== PL.fi) { PL.fi = fi; $('floorLabel').textContent = (PL.y < -0.1 && PL.mode === 'walk' ? '屋外' : fi + 1 + 'F'); }
}
function loop3D() {
  if (!W3.active) return;
  requestAnimationFrame(loop3D);
  const dt = Math.min(0.05, W3.clock.getDelta());
  update3D(dt); W3.renderer.render(W3.scene, W3.cam);
}
function cycleTime() { const ks = Object.keys(TIMES); W3.time = ks[(ks.indexOf(W3.time) + 1) % ks.length]; applyTime(); se('tab'); }
function enterWalk() {
  if (!plan.floors.slice(0, plan.floorCount).some((F) => F.rooms.length)) { toast('まずは部屋を作ってね（おまかせボタンもあるよ）', 2600); se('error'); return; }
  if (typeof THREE === 'undefined') { toast('3Dの読み込みに失敗したよ。通信を確認してね', 3000); return; }
  audioInit(); savePlanNow();
  showScreen('walk'); ED.active = false;
  try { init3D(); } catch (e) { console.error(e); toast('3D表示を開始できなかったよ（WebGL非対応かも）', 3000); showScreen('editor'); ED.active = true; return; }
  resize3D(); applyTime();
  W3.pieces = []; build3D(); for (let fi = 0; fi < plan.floorCount; fi++) W3.pieces[fi] = computeWalls(fi).pieces;
  placePlayer(); PL.fi = -1; W3.nearT = 0; W3.colNear = null;
  HB.gkey = ''; if (HB.ghost) { W3.scene.remove(HB.ghost); HB.ghost = null; }
  INP.touch = isTouch() && !window.matchMedia('(pointer:fine)').matches; INP.keys = {};
  W3.active = true; updateTouchUI(); renderHotbar(); setBgm('walk'); W3.clock.getDelta();
  requestAnimationFrame(loop3D);
  toast(INP.touch ? '左スティックで移動、右側ドラッグで見回し' : 'クリックで操作開始（WASDで移動・マウスで見回し）', 2600);
}
function exitWalk() {
  if (!W3.active) return;
  W3.active = false; loopsStopAll();
  if (PL.mode !== 'walk') standUp();
  W3.last = { x: PL.x, y: PL.y, z: PL.z, yaw: PL.yaw };
  if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock();
  showScreen('editor'); ED.active = true; updateTouchUI();
  edResize(); setBgm('edit'); onPlanReplaced(); se('tab');
}

/* =========================================================
   画面切り替え・メニュー・起動
   ========================================================= */
function showScreen(name) { ['title', 'editor', 'walk'].forEach((s) => $(s).classList.toggle('active', s === name)); }
function keyEd(e) {
  if (!ED.active) return;
  if (e.target && e.target.matches && e.target.matches('input,textarea,select')) return;
  if (!$('modal').classList.contains('hidden')) { if (e.code === 'Escape') closeModal(); return; }
  const c = e.code, mod = e.ctrlKey || e.metaKey;
  if (mod && c === 'KeyZ') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (mod && c === 'KeyY') { e.preventDefault(); redo(); return; }
  if (mod) return;
  if (c === 'Delete' || c === 'Backspace') { if (ED.sel) { e.preventDefault(); deleteItem(ED.sel); se('remove'); commit(); ED.dirty = true; } return; }
  if (c === 'Escape') { closeShapeMenu(); ED.shapeArm = false; if (ED.act && ED.act.type === 'extend') { cancelExtend(ED.act); ED.act = null; } ED.sel = null; renderProps(); ED.dirty = true; return; }
  if (c === 'KeyR') { rotateSel(); renderProps(); return; }
  if (c === 'Space') { ED.spaceHeld = true; e.preventDefault(); return; }
  if (c === 'Enter') { enterWalk(); return; }
  const step = e.shiftKey ? 1 : Math.min(SET.snap, 10);
  if (c === 'ArrowLeft') { e.preventDefault(); nudgeSel(-step, 0); return; } if (c === 'ArrowRight') { e.preventDefault(); nudgeSel(step, 0); return; }
  if (c === 'ArrowUp') { e.preventDefault(); nudgeSel(0, -step); return; } if (c === 'ArrowDown') { e.preventDefault(); nudgeSel(0, step); return; }
  if (/^Digit[1-8]$/.test(c)) { setTool(TOOLS[Number(c.slice(5)) - 1][0]); return; }
  if (c === 'Equal' || c === 'NumpadAdd') zoomBy(1.25); if (c === 'Minus' || c === 'NumpadSubtract') zoomBy(0.8);
}
function menuModal() {
  openModal(`<h2>メニュー</h2>${plan.name ? `<p class="mnote">いまの図面：<b>${esc(plan.name)}</b></p>` : ''}
    <div class="mlist">
      <button data-m="new">📄 白紙から作る</button>
      <button data-m="export">💾 図面をファイルに保存（.json）</button>
      <button data-m="import">📂 図面ファイルを読み込む</button>
      <button data-m="rename">✏️ 家の名前を変える</button>
      <button data-m="settings">⚙️ 設定（音・画質など）</button>
      <button data-m="help">❓ 操作説明</button>
    </div>
    <p class="credit">made by <a href="https://github.com/h1ro223" target="_blank" rel="noopener">hiro / ヒロ</a></p>
    <button class="btn wide" data-m="close">閉じる</button>`, (box) => box.onclick = (e) => {
      const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; se('ui');
      if (m === 'close') closeModal();
      else if (m === 'new') confirmModal('白紙から作り直す？（↶で元に戻せるよ）', () => { plan = newPlan(); commit(); ED.fi = 0; ED.sel = null; onPlanReplaced(); fitView(); W3.last = null; });
      else if (m === 'export') exportPlan();
      else if (m === 'import') $('fileIn').click();
      else if (m === 'rename') { const n = prompt('家の名前', plan.name || ''); if (n != null) { plan.name = n.trim().slice(0, 40); commit(); updateAreaInfo(); } closeModal(); }
      else if (m === 'settings') settingsModal();
      else if (m === 'help') helpModal();
    });
}
function confirmModal(msg, ok) {
  openModal(`<h2>確認</h2><p class="mnote">${esc(msg)}</p><div class="mrow"><button class="btn" data-c="no">やめる</button><button class="btn primary" data-c="ok">OK</button></div>`, (box) => box.onclick = (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return; closeModal(); if (b.dataset.c === 'ok') { ok(); se('place'); } else se('ui');
  });
}
function exportPlan() {
  try {
    const blob = new Blob([JSON.stringify(plan, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); const d = new Date();
    a.href = URL.createObjectURL(blob); a.download = `madori_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('図面ファイルを保存したよ');
  } catch (e) { toast('保存できなかったよ'); }
  closeModal();
}
function importPlanFile(file) {
  const rd = new FileReader();
  rd.onload = () => {
    try { const p = sanitizePlan(JSON.parse(String(rd.result))); if (!p) throw 0; plan = p; commit(); ED.fi = 0; ED.sel = null; onPlanReplaced(); fitView(); W3.last = null; toast('図面を読み込んだよ'); se('place'); }
    catch (e) { toast('このファイルは読み込めなかったよ'); se('error'); }
  };
  rd.readAsText(file); closeModal();
}
function settingsModal() {
  openModal(`<h2>設定</h2>
    <div class="srow"><label>BGM</label><button class="tg${SET.bgm ? ' on' : ''}" data-s="bgm">${SET.bgm ? 'ON' : 'OFF'}</button></div>
    <div class="srow"><label>BGMの音量</label><input type="range" min="0" max="1" step="0.05" value="${SET.bgmVol}" data-s="bgmVol"></div>
    <div class="srow"><label>効果音の音量</label><input type="range" min="0" max="1" step="0.05" value="${SET.seVol}" data-s="seVol"></div>
    <div class="srow"><label>視点の感度</label><input type="range" min="0.3" max="2.5" step="0.1" value="${SET.sens}" data-s="sens"></div>
    <div class="srow"><label>3Dの画質</label><select data-s="quality"><option value="high"${SET.quality === 'high' ? ' selected' : ''}>きれい</option><option value="low"${SET.quality === 'low' ? ' selected' : ''}>軽い（スマホ向け）</option></select></div>
    <div class="srow"><label>方眼の線</label><button class="tg${SET.grid ? ' on' : ''}" data-s="grid">${SET.grid ? 'ON' : 'OFF'}</button></div>
    <div class="srow"><label>下の階をうっすら表示</label><button class="tg${SET.ghost ? ' on' : ''}" data-s="ghost">${SET.ghost ? 'ON' : 'OFF'}</button></div>
    <button class="btn wide" data-s="close">閉じる</button>`, (box) => {
    box.onclick = (e) => {
      const b = e.target.closest('button[data-s]'); if (!b) return; const k = b.dataset.s;
      if (k === 'close') { closeModal(); return; }
      SET[k] = !SET[k]; b.classList.toggle('on', SET[k]); b.textContent = SET[k] ? 'ON' : 'OFF';
      saveSettings(); applyVolumes(); ED.dirty = true; se('ui');
    };
    box.oninput = (e) => { const t = e.target; if (t.dataset.s && t.type === 'range') { SET[t.dataset.s] = Number(t.value); saveSettings(); applyVolumes(); } };
    box.onchange = (e) => { const t = e.target; if (t.dataset.s === 'quality') { SET.quality = t.value; saveSettings(); if (W3.renderer) { W3.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, SET.quality === 'low' ? 1 : 1.75)); resize3D(); } } };
  });
}
function helpModal() {
  openModal(`<h2>操作説明</h2>
    <h3>📐 図面</h3>
    <ul><li><b>部屋</b>：種類を選んでドラッグで描く。白い丸で大きさを変える</li><li><b>部屋の形</b>：部屋の線の上を右クリック（スマホは長押し）でメニュー。そのままドラッグすると、外側は広がって内側はへこむ（L字やコの字も作れる）</li><li><b>ドア・窓</b>：部屋のふち（壁）をタップ。ドアは開き戸・引き戸・引き違い・ガラス戸・開口</li>
    <li><b>階段</b>：置いた階の上の階に自動で穴があく（階数は上の「階数」で1〜3階）</li><li><b>家具</b>：タップで置く。天井の照明を置くと、壁にスイッチが自動で付く</li>
    <li>2本指でズーム・移動。PCはホイールでズーム、右ドラッグで移動</li><li>PC：Delete 削除 / R 回転 / Ctrl+Z 元に戻す / 矢印キーで微調整 / Enterで3D</li></ul>
    <h3>🚶 3D（身長175cmの目線）</h3>
    <ul><li>PC：WASD 移動 / マウスで見回し / Shift ダッシュ / スペース アクション</li><li>ホイール・数字キーで家具を選んで、左クリックで設置、右クリックで撤去、Rで回転</li>
    <li>スマホ：左スティックで移動、右側ドラッグで見回し、タップでアクション（家具を持っている時は設置）</li><li>T 昼・夕方・夜を切り替え / M 図面に戻る</li>
    <li>イスやソファで座る、ベッドで寝る、テレビは押すたびにチャンネルが変わる、壁のスイッチで照明ON/OFF</li></ul>
    <p class="credit">made by <a href="https://github.com/h1ro223" target="_blank" rel="noopener">hiro / ヒロ</a></p>
    <button class="btn wide" data-x="1">閉じる</button>`, (box) => box.onclick = (e) => { if (e.target.closest('[data-x]')) closeModal(); });
}
function omakaseModal() {
  openModal(`<h2>🎲 おまかせ生成</h2><p class="mnote">ボタンを押すと、間取りと家具をランダムに作るよ。<br>今の図面は上書きされるけど、↶で戻せるよ。</p>
    <div class="omk">${Object.entries(GEN_CATS).map(([k, n]) => `<button data-g="${k}"><b>${n}</b><small>${{ random: 'どれが出るかお楽しみ', normal: '2LDK〜の定番の間取り・平屋〜3階建て', original: '中庭・町家・吹き抜け・狭小3階など', funny: 'トイレだらけ・迷路・長すぎる廊下…' }[k]}</small></button>`).join('')}</div>
    <button class="btn wide" data-g="close">閉じる</button>`, (box) => box.onclick = (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g; if (g === 'close') { closeModal(); return; }
    const p = genHouse(g); if (!p) { toast('うまく作れなかったよ。もう一回押してみて'); se('error'); return; }
    plan = p; commit(); ED.fi = 0; ED.sel = null; W3.last = null; closeModal(); onPlanReplaced(); fitView(); se('fanfare');
    toast(`「${p.name}」ができたよ！`, 3200);
  });
}
function init() {
  loadSettings();
  const saved = loadPlanSaved();
  if (saved && saved.floors.some((F) => F.rooms.length)) plan = saved;
  else { const p = genHouse('normal'); if (p) plan = p; }
  histReset(); edInit();
  $('btnStart').onclick = () => { audioInit(); showScreen('editor'); ED.active = true; edResize(); fitView(); onPlanReplaced(); setBgm('edit'); se('fanfare'); };
  $('btnMenu').onclick = () => { se('ui'); menuModal(); };
  $('btnUndo').onclick = undo; $('btnRedo').onclick = redo;
  $('btnOmakase').onclick = () => { audioInit(); se('ui'); omakaseModal(); };
  $('btnWalk').onclick = () => enterWalk();
  $('btnBack').onclick = () => exitWalk();
  $('btnTime').onclick = () => cycleTime();
  $('btnWalkMenu').onclick = () => { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); settingsModal(); };
  $('btnWalkHelp').onclick = () => { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); helpModal(); };
  $('floorCount').onchange = (e) => { plan.floorCount = Number(e.target.value); if (ED.fi >= plan.floorCount) ED.fi = plan.floorCount - 1; ED.sel = null; commit(); renderProps(); renderFloorTabs(); se('tab'); };
  $('fileIn').onchange = (e) => { const f = e.target.files && e.target.files[0]; if (f) importPlanFile(f); e.target.value = ''; };
  $('modal').addEventListener('pointerdown', (e) => { if (e.target === $('modal')) closeModal(); });
  document.addEventListener('keydown', (e) => { if (W3.active) { if ($('modal').classList.contains('hidden')) key3D(e); else if (e.code === 'Escape') closeModal(); } else keyEd(e); });
  document.addEventListener('keyup', (e) => { INP.keys[e.code] = false; if (e.code === 'Space') ED.spaceHeld = false; });
  window.addEventListener('blur', () => { INP.keys = {}; });
  // iPhoneの拡大・長押しメニュー対策
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  let lastTouch = 0;
  document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastTouch < 320 && !(e.target.closest && e.target.closest('input,select,textarea'))) e.preventDefault(); lastTouch = n; }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (!AU.ctx) return; if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume(); });
  window.addEventListener('beforeunload', savePlanNow);
  if (typeof THREE === 'undefined') $('threeWarn').classList.add('show');
  showScreen('title');
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
