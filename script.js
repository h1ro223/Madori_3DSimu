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
const SET = { bgm: true, bgmVol: 0.5, seVol: 0.8, snap: 45.5, grid: true, ghost: true, sens: 1, quality: 'real', gv: 0 };
function loadSettings() {
  try { const s = JSON.parse(localStorage.getItem(SET_KEY) || '{}'); for (const k in SET) if (k in s && typeof s[k] === typeof SET[k]) SET[k] = s[k]; }
  catch (e) { /* 壊れていたら初期値 */ }
  if (!['real', 'high', 'low'].includes(SET.quality)) SET.quality = 'real';
  if (SET.gv < 2) { if (SET.quality === 'high') SET.quality = 'real'; SET.gv = 2; saveSettings(); } // 前のバージョンの「きれい」は「リアル」に切り替える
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
    const blocked = F.furn.some((f) => FURN[f.t].p !== 'wall' && FURN[f.t].p !== 'ceil' && FURN[f.t].h + f.e > D.e - 10 && (Math.hypot(f.x - p.x, f.y - p.y) < (FURN[f.t].w + D.w) / 2 + 10 || rectsOverlap(padRect(f), furnRect(mkFurn(t, p.x, p.y, p.r)), -1)));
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
const G3 = { tex: {}, texRT: new Map(), mats: new Map(), geos: new Map(), ready: false, texMat: null };
const cm = (v) => v / 100;
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t;
}
/* 模様はGPUで作る（画像ファイルなし）。[番号, 横の長さm, 縦の長さm, 大きさ（1=ふつう, 2=大きめ）] */
const TEXDEF = {
  wood: [0, 1.82, 1.82, 2], tatami: [1, 0.91, 1.82, 1], tile: [2, 0.6, 0.6, 1], stone: [3, 1, 1, 1], deck: [4, 1, 1, 1], carpet: [5, 0.8, 0.8, 1],
  fabric: [6, 0.16, 0.16, 0.5], woodF: [7, 0.6, 1.2, 1], wall: [8, 0.5, 0.5, 1], stucco: [9, 1.2, 1.2, 1], grass: [10, 3, 3, 1], linen: [11, 1.4, 1.4, 1], concrete: [12, 1.6, 1.6, 1], bark: [13, 0.5, 1, 0.5],
};
const TEX_GLSL = `
precision highp float;
varying vec2 vUv; uniform float uKind, uPass, uPx; uniform vec2 uSize;
float H(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float N(vec2 p, vec2 P){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,P),b=mod(i+1.,P); return mix(mix(H(a),H(vec2(b.x,a.y)),f.x),mix(H(vec2(a.x,b.y)),H(b),f.x),f.y); }
float F(vec2 p, vec2 P){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*N(p,P); p=p*2.+0.; P*=2.; a*=.5; } return s/.97; }
const vec2 BIG=vec2(4096.);
/* 木目：L=板の中の位置(m, xが木目の向き)、id=板ごとの番号。戻り値 x=濃さ y=導管 */
vec2 grain(vec2 L, float id, vec2 P){
  vec2 s=vec2(id*37.,id*91.);
  float w=N(vec2(L.x*2.5,L.y*14.)+s,BIG)*1.6+N(vec2(L.x*7.,L.y*40.)+s*1.7,BIG)*.35;
  float c=step(.55,H(vec2(id*13.,5.)));
  float d=mix(L.y*130., length(vec2((L.x-.45)*.16,L.y-.07-.02*H(vec2(id,9.))))*260., c);
  float ring=.5+.5*sin(d+w*4.2); ring=ring*ring*(3.-2.*ring);
  float fine=N(vec2(L.x*9.,L.y*330.)+s,BIG)*.6+N(vec2(L.x*22.,L.y*520.)+s,BIG)*.4;
  float pore=smoothstep(.66,.86,N(vec2(L.x*26.,L.y*430.)+s*2.3,BIG));
  return vec2(ring*.5+fine*.62,pore);
}
void mt(vec2 uv, out vec3 col, out float h, out float ro){
  col=vec3(.9); h=0.; ro=.5; vec2 m=uv*uSize;
  if(uKind<.5){ // フローリング
    float r=floor(uv.y*12.),fy=fract(uv.y*12.); float x=uv.x*2.+H(vec2(r,3.))*2.,k=mod(floor(x),2.),fx=fract(x); float id=H(vec2(r*7.+k+1.,11.));
    vec2 L=vec2(fx*.91,fy*.1517); vec2 g=grain(L,id*17.+1.,BIG); float id2=H(vec2(id*91.,2.));
    float e=min(min(fx,1.-fx)*.91,min(fy,1.-fy)*.1517), gr=smoothstep(.0004,.0022,e);
    float t=mix(.80,1.,id)-.125*g.x-.10*g.y; col=vec3(t)*mix(vec3(1.03,.99,.93),vec3(.98,1.,1.02),id2);
    col*=mix(.34,1.,gr); h=gr*.55-.05*g.y+.03*g.x+.05*id; ro=.46+.10*(g.x-.5)+.2*g.y+(1.-gr)*.4; }
  else if(uKind<1.5){ // 畳
    float hx=min(m.x,.91-m.x),he=1.-smoothstep(.030,.0308,hx); float cx=m.x/.0152, col1=floor(cx),row=m.y/.0052+mod(col1,2.)*.5,k=floor(row);
    float s=H(vec2(col1*0.+k,mod(floor(cx*.5),30.))),bx=fract(cx),by=fract(row); float th=sin(bx*3.1416),st=sin(by*3.1416);
    float big=F(m*vec2(3.3,2.2)*2.,vec2(6.,8.)); float t=.83+.05*s+.06*st+.06*th-.07*big+.05*N(m*vec2(60.,900.),BIG);
    col=vec3(t)*mix(vec3(1.02,1.,.93),vec3(.98,1.01,.95),big); h=(.25*th+.22*st)*(1.-he)+he*.7; ro=.62+.12*s;
    float pt=step(.5,fract(m.y/.03+floor(hx/.0075)*.5))*.35+.2*step(.5,fract(m.y/.002)); vec3 hc=mix(vec3(.17,.20,.15),vec3(.27,.29,.20),pt); col=mix(col,hc,he); ro=mix(ro,.8,he);
    float ey=min(m.y,1.82-m.y); col*=mix(.35,1.,smoothstep(0.,.004,ey))*mix(.4,1.,smoothstep(0.,.003,hx)); h-=(1.-smoothstep(0.,.006,min(ey,hx)))*1.2; }
  else if(uKind<2.5){ // タイル
    vec2 q=uv*2.,i=floor(q),f=fract(q); vec2 e2=min(f,1.-f)*.3; float e=min(e2.x,e2.y); float gr=smoothstep(.0016,.0034,e); float id=H(i+3.);
    float n=F(uv*6.+id*0.,vec2(6.)); col=mix(vec3(.62,.61,.59),vec3(.955+.03*id)-.035*n,gr); h=gr*1.+.10*n*gr+.35*(f.x*(id-.5)+f.y*(H(i+7.)-.5))*gr; ro=mix(.9,.20+.10*n,gr); }
  else if(uKind<3.5){ // 石タイル
    vec2 q=uv*2.,i=floor(q),f=fract(q); vec2 e2=min(f,1.-f)*.5; float e=min(e2.x,e2.y),gr=smoothstep(.002,.0045,e),id=H(i+5.);
    float a=F(uv*5.+0.,vec2(5.)),b=F(uv*32.,vec2(32.)),c=N(uv*260.,vec2(260.)); float t=.80+.10*id+.22*(a-.5)+.16*(b-.5)+.10*(c-.5); t-=.16*smoothstep(.70,.84,b);
    col=mix(vec3(.42),vec3(t)*mix(vec3(1.01,1.,.97),vec3(.98,1.,1.02),a),gr); h=gr*1.1+.35*b+.08*c; ro=mix(.95,.60+.18*b,gr); }
  else if(uKind<4.5){ // デッキ
    float r=floor(uv.y*7.),f=fract(uv.y*7.),e=min(f,1.-f)/7.,gr=smoothstep(.0028,.0052,e),id=H(vec2(r,21.)); vec2 g=grain(vec2(uv.x,f/7.),id*9.+2.,BIG);
    float sm=smoothstep(0.,.02,min(uv.x,1.-uv.x)); g=mix(vec2(.45,0.),g,sm); float rib=.5+.5*sin(f*6.2832*11.);
    col=vec3(mix(.76,.96,id)-.22*g.x-.12*g.y-.07*(1.-rib))*mix(.13,1.,gr); h=gr*3.+rib*.45-.2*g.y; ro=.74+.1*g.x; }
  else if(uKind<5.5){ // カーペット
    vec2 q=uv*150.,i=floor(q); float md=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)),c=mod(i+g,150.); vec2 o=vec2(H(c+1.),H(c+77.)); float d=length(i+g+o-q); if(d<md){md=d;id=H(c+9.);} }
    float b=F(uv*7.,vec2(7.)); float t=.93-.34*md*md+.13*(id-.5)-.12*(b-.5); col=vec3(t)*mix(vec3(1.02,1.,.97),vec3(.98,1.,1.03),id); h=1.7*(1.-md*md)+.5*id+1.2*b; ro=.97; }
  else if(uKind<6.5){ // 布
    vec2 q=uv*64.,i=floor(q),f=fract(q)-.5; float ov=mod(i.x+i.y,2.); float a=cos(f.x*3.1416),b=cos(f.y*3.1416); float wx=N(uv*vec2(8.,64.),vec2(8.,64.)),wy=N(uv*vec2(64.,8.)+9.,vec2(64.,8.));
    float s=mix(b*(.75+.25*cos(f.x*3.1416)),a*(.75+.25*cos(f.y*3.1416)),ov); float v=mix(wx,wy,ov); float n=N(uv*180.,vec2(180.)); float t=.70+.24*s+.12*(v-.5)+.07*(n-.5); col=vec3(t); h=.42*s+.10*v; ro=.95; }
  else if(uKind<7.5){ // 家具の木（縦が木目）
    vec2 L=vec2(uv.y,uv.x); float w=N(vec2(L.x*3.,L.y*6.),vec2(3.,6.))*1.4+N(vec2(L.x*7.,L.y*19.)+3.,vec2(7.,19.))*.4; float d=L.y*4.+abs(sin(L.y*6.2832))*.9+w*.62; float ring=.5+.5*sin(d*6.2832*2.); ring=ring*ring;
    float fine=N(vec2(L.x*14.,L.y*210.),vec2(14.,210.))*.55+N(vec2(L.x*30.,L.y*330.)+5.,vec2(30.,330.))*.45,pore=smoothstep(.68,.88,N(vec2(L.x*44.,L.y*290.)+8.,vec2(44.,290.))); float big=F(uv*vec2(2.,3.),vec2(2.,3.));
    float t=.965-.055*ring-.11*fine-.07*pore-.07*(big-.5); col=vec3(t)*mix(vec3(1.02,1.,.95),vec3(1.,.99,.99),big); h=-.05*pore+.03*fine; ro=.48+.12*fine+.16*pore; }
  else if(uKind<8.5){ // 壁紙
    float a=N(uv*vec2(170.,170.),vec2(170.)),b=N(uv*vec2(90.,240.)+4.,vec2(90.,240.)),c=N(uv*vec2(240.,90.)+8.,vec2(240.,90.)),d=F(uv*14.,vec2(14.)); float s=a*.4+b*.3+c*.3; col=vec3(.975+.03*(s-.5)+.012*(d-.5)); h=.34*s+.10*d; ro=.92; }
  else if(uKind<9.5){ // 外壁（吹き付け）
    float a=F(uv*130.,vec2(130.)),b=N(uv*300.,vec2(300.)),d=F(uv*4.,vec2(4.)); float s=smoothstep(.3,.75,a); col=vec3(.94+.035*(s-.5)-.035*(d-.5)+.02*(b-.5)); h=.75*s+.2*b; ro=.94; }
  else if(uKind<10.5){ // 芝生
    float a=F(uv*9.,vec2(9.)),b=F(uv*48.,vec2(48.)); float bl=0.; for(int k=0;k<3;k++){ float fk=float(k); vec2 q=uv*vec2(230.-40.*fk,90.+30.*fk)+vec2(0.,3.*N(uv*vec2(60.),vec2(60.))); bl=max(bl,N(floor(q*vec2(1.,0.))+vec2(0.,q.y)+fk*0.,vec2(230.-40.*fk,90.+30.*fk))*(.8+.2*fk)); }
    float t=.35+.45*bl+.25*(b-.5); vec3 g1=vec3(.17,.235,.10),g2=vec3(.33,.40,.185),g3=vec3(.44,.42,.25); col=mix(g1,g2,clamp(t,0.,1.)); col=mix(col,g3,smoothstep(.55,.8,a)*.45*bl); col*=.75+.5*a; h=9.*bl+7.*b; ro=.95; }
  else if(uKind<11.5){ // ふとん・シーツ
    float a=0.,am=.5; vec2 q=uv*3.; vec2 P=vec2(3.); for(int i=0;i<4;i++){ float n=N(q+float(i)*0.,P); a+=am*(1.-abs(n*2.-1.)); q*=2.; P*=2.; am*=.5; } float th=N(uv*vec2(420.,420.),vec2(420.)); col=vec3(.965-.05*(.6-a)+.025*(th-.5)); h=9.*a*a+.10*th; ro=.92; }
  else if(uKind<12.5){ // コンクリート
    float a=F(uv*4.,vec2(4.)),b=F(uv*40.,vec2(40.)),p=smoothstep(.86,.93,N(uv*230.,vec2(230.))); col=vec3(.90+.14*(a-.5)+.07*(b-.5)-.10*p); h=.4*b-.7*p; ro=.93; }
  else { // 木の皮
    float w=N(uv*vec2(5.,4.),vec2(5.,4.)); float r=F(vec2(uv.x*16.+w*2.,uv.y*5.),vec2(16.,5.)); float a=abs(r*2.-1.); col=vec3(.55+.55*a)*mix(vec3(1.,.95,.88),vec3(.92,1.,.92),w); h=14.*a; ro=.98; }
}
void main(){
  vec3 c,c2; float h,r;
  if(uPass<.5){ vec3 s=vec3(0.); for(int j=0;j<2;j++)for(int i=0;i<2;i++){ mt(fract(vUv+(vec2(float(i),float(j))-.5)*.5/uPx+1.),c,h,r); s+=c; } gl_FragColor=vec4(clamp(s*.25,0.,1.),1.); }
  else { float d=1./uPx,hx,hy,q; mt(vUv,c,h,r); mt(fract(vUv+vec2(d,0.)),c2,hx,q); mt(fract(vUv+vec2(0.,d)),c2,hy,q); vec2 g=vec2(hx-h,hy-h)*.001/(uSize*d); g=clamp(g,-1.2,1.2); gl_FragColor=vec4(normalize(vec3(-g,1.))*.5+.5,clamp(r,.02,1.)); }
}`;
function initTextures() {
  if (G3.ready) return; G3.ready = true;
  for (const k in TEXDEF) Object.defineProperty(G3.tex, k, { configurable: true, enumerable: true, get: () => makeTex(k) }); // 使う時に初めて作る
}
function makeTex(k) {
  const hit = G3.texRT.get(k); if (hit) return hit.map;
  const [, sx, sy, sz] = TEXDEF[k], base = SET.quality === 'low' ? 512 : isTouch() ? 512 : 1024, px = Math.min(2048, base * sz);
  const mk = () => { const t = new THREE.WebGLRenderTarget(px, px, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, stencilBuffer: false }); t.texture.generateMipmaps = true; t.texture.anisotropy = Math.min(8, W3.renderer.capabilities.getMaxAnisotropy()); t.texture.repeat.set(1 / sx, 1 / sy); return t; };
  const e = { a: mk(), n: W3.real ? mk() : null, px }; e.a.texture.encoding = THREE.sRGBEncoding; e.map = e.a.texture; if (e.n) e.map.nrm = e.n.texture;
  G3.texRT.set(k, e); drawTex(k); return e.map;
}
function drawTex(k) {
  const e = G3.texRT.get(k), D = TEXDEF[k]; if (!G3.texMat) G3.texMat = new THREE.ShaderMaterial({ uniforms: { uKind: { value: 0 }, uPass: { value: 0 }, uPx: { value: 1 }, uSize: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: TEX_GLSL, depthTest: false, depthWrite: false });
  const u = G3.texMat.uniforms; u.uKind.value = D[0]; u.uPx.value = e.px; u.uSize.value.set(D[1], D[2]);
  u.uPass.value = 0; fsq(G3.texMat, e.a); if (e.n) { u.uPass.value = 1; fsq(G3.texMat, e.n); }
}
/* 画面いっぱいの1枚を描く（模様づくり・仕上げの画像処理用） */
const FSQ = { scene: null, cam: null, mesh: null };
function fsq(m, target) {
  if (!FSQ.scene) { FSQ.scene = new THREE.Scene(); FSQ.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); FSQ.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); FSQ.mesh.frustumCulled = false; FSQ.scene.add(FSQ.mesh); }
  const r = W3.renderer, old = r.getRenderTarget(); FSQ.mesh.material = m; r.setRenderTarget(target || null); r.render(FSQ.scene, FSQ.cam); r.setRenderTarget(old);
}
function mat(color, o) {
  o = o || {};
  const key = [color, o.map ? o.map.uuid : '', o.r == null ? 0.75 : o.r, o.m || 0, o.e || '', o.ei || 1, o.op == null ? 1 : o.op, o.ds ? 1 : 0, o.basic ? 1 : 0, o.low ? 1 : 0, o.glass || 0, o.cloth || 0, o.wuv ? 1 : 0, o.nk == null ? '' : o.nk, o.grass ? 1 : 0].join('|');
  let m = G3.mats.get(key); if (m) return m;
  if (o.basic) m = new THREE.MeshBasicMaterial({ color: lc(color), map: o.map || null });
  else m = new THREE.MeshStandardMaterial({ color: lc(color), roughness: o.r == null ? 0.75 : o.r, metalness: o.m || 0, map: o.map || null });
  if (o.e) { m.emissive = lc(o.e); m.emissiveIntensity = o.ei || 1; }
  if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.ds) m.side = THREE.DoubleSide;
  if (o.low) m.userData.zfLow = true;
  if (o.wuv) m.userData.wuv = true; // 模様の位置を家全体でそろえる
  realize(m, o);
  G3.mats.set(key, m); return m;
}
const lc = (c) => new THREE.Color(c).convertSRGBToLinear();
function ownMat(color, o) { o = o || {}; const m = new THREE.MeshStandardMaterial({ color: lc(color), roughness: o.r == null ? 0.5 : o.r, metalness: o.m || 0 }); m.emissive = lc(o.e || '#000000'); m.emissiveIntensity = o.ei || 1; if (o.op != null) { m.transparent = true; m.opacity = o.op; } if (o.ds) m.side = THREE.DoubleSide; m.userData.own = true; return realize(m); }
const WOOD = (c) => mat(c, { map: G3.tex.woodF, r: 0.6 });
const FAB = (c) => mat(c, { map: G3.tex.fabric, r: 0.95 });
const M_WHITE = () => mat('#f4f4f2', { r: 0.45 });
const M_METAL = () => mat('#b9bec4', { m: 0.75, r: 0.3 });
const M_CHROME = () => mat('#e2e6ea', { m: 0.9, r: 0.15 });
const M_DARK = () => mat('#26282c', { r: 0.45, m: 0.2 });
const M_BLACK = () => mat('#0e0f11', { r: 0.3 });
const M_GLASS = () => (W3.real ? mat('#d8ebe6', { op: 0.99, r: 0.03, glass: 0.05 }) : mat('#cfe9f7', { op: 0.28, r: 0.05, m: 0.1 }));
const M_WATER = () => (W3.real ? mat('#7fbcd6', { op: 0.99, r: 0.04, glass: 0.34 }) : mat('#6fb6e0', { op: 0.55, r: 0.05, m: 0.1 }));
function darker(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k == null ? 0.7 : k); return '#' + c.getHexString(); }

function geoKey(k, mk) { let g = G3.geos.get(k); if (!g) { g = mk(); G3.geos.set(k, g); } return g; }
/* 面ごとの模様の位置を実寸(m)でそろえ、木目は長い方向に通す。bev=面の端までの距離（角の丸み用） */
function boxAttr(g, w, h, d) {
  const F = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], L = Math.max(w, h, d), uv = g.attributes.uv, b = new Float32Array(uv.count * 4), o = ((w * 7.3 + h * 3.1 + d * 5.7) % 1 + 1) % 1;
  for (let i = 0; i < uv.count; i++) { const [fw, fh] = F[(i / 4) | 0], x = (uv.getX(i) - 0.5) * fw, y = (uv.getY(i) - 0.5) * fh; b.set([x, y, fw / 2, fh / 2], i * 4); if (fw >= L - 1e-6 && fh < L - 1e-6) uv.setXY(i, y + o * 0.37, x + o); else uv.setXY(i, x + o * 0.37, y + o); }
  g.setAttribute('bev', new THREE.BufferAttribute(b, 4)); return g;
}
const gBox = (w, h, d) => geoKey(`b${w}|${h}|${d}`, () => boxAttr(new THREE.BoxGeometry(cm(w), cm(h), cm(d)), cm(w), cm(h), cm(d)));
const gCyl = (rt, rb, h, s, open) => geoKey(`c${rt}|${rb}|${h}|${s}|${open ? 1 : 0}`, () => { const g = new THREE.CylinderGeometry(cm(rt), cm(rb), cm(h), Math.round((s || 16) * (W3.real ? 1.5 : 1)), 1, !!open), uv = g.attributes.uv, c = cm(Math.max(rt, rb)) * 6.2832; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * c, uv.getY(i) * cm(h)); return g; });
const gSph = (r, s) => geoKey(`s${r}|${s}`, () => new THREE.SphereGeometry(cm(r), s || 12, Math.max(6, (s || 12) * 0.75 | 0)));
const gTor = (r, t, s) => geoKey(`t${r}|${t}|${s}`, () => new THREE.TorusGeometry(cm(r), cm(t), 8, s || 24));
const gPlane = (w, h) => geoKey(`p${w}|${h}`, () => new THREE.PlaneGeometry(cm(w), cm(h)));
/* 角の丸い箱。puff=クッションのようにふくらませる量(cm) */
function gRBox(w, h, d, r, puff) {
  return geoKey(`r${w}|${h}|${d}|${r}|${puff || 0}`, () => {
    r = cm(Math.max(0.05, Math.min(r, w / 2 - 0.2, h / 2 - 0.2, d / 2 - 0.2))); const S = [cm(w) / 2, cm(h) / 2, cm(d) / 2], pf = cm(puff || 0), P = [], N = [], U = [], I = [], sg = 4, L = Math.max(...S), o = (w * 7.3 + h * 3.1 + d * 5.7) % 1;
    const nodes = (H) => { const a = []; for (let k = sg; k > 0; k--) a.push(-(H - r) - r * Math.tan(k / sg * Math.PI / 4)); const n = pf ? 8 : 1; for (let k = 0; k <= n; k++) a.push(-(H - r) + 2 * (H - r) * k / n); for (let k = 1; k <= sg; k++) a.push(H - r + r * Math.tan(k / sg * Math.PI / 4)); return a; };
    for (const [a, b, c, sn] of [[2, 1, 0, 1], [2, 1, 0, -1], [0, 2, 1, 1], [0, 2, 1, -1], [0, 1, 2, 1], [0, 1, 2, -1]]) {
      const us = nodes(S[a]), vs = nodes(S[b]), n0 = P.length / 3; // a,b=面の中の向き c=面の向き
      for (const v of vs) for (const u of us) {
        const p = [0, 0, 0]; p[a] = u; p[b] = v; p[c] = sn * S[c]; const q = p.map((x, k) => clamp(x, -(S[k] - r), S[k] - r)), n = p.map((x, k) => x - q[k]), l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) { n[k] /= l; q[k] += n[k] * r; }
        if (pf) { const ku = u / S[a], kv = v / S[b], fu = Math.max(0, 1 - ku * ku), fv = Math.max(0, 1 - kv * kv), k = pf * Math.min(1, S[a] / S[c]) * Math.min(1, S[b] / S[c]); for (let m = 0; m < 3; m++) q[m] += n[m] * k * fu * fv; n[a] += 2 * ku / S[a] * fv * k; n[b] += 2 * kv / S[b] * fu * k; const m = Math.hypot(...n); for (let t = 0; t < 3; t++) n[t] /= m; }
        P.push(...q); N.push(...n); if (S[a] >= L - 1e-6 && S[b] < L - 1e-6) U.push(v + o * 0.37, u + o); else U.push(u + o * 0.37, v + o);
      }
      const W = us.length, flip = (sn > 0) === (a === 0 && b === 1 ? false : true); for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const k = n0 + j * W + i; if (flip) I.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); else I.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  });
}
/* 葉っぱ1枚（根元が原点、+X向き。真ん中で折れて、先がたれる） */
const gLeaf = (l, w) => geoKey(`leaf${l}|${w}`, () => { const P = [], U = [], I = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n, x = cm(l) * t, h = cm(w) / 2 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8), y = cm(l) * (0.16 * t - 0.42 * t * t); for (const s of [-1, 0, 1]) { P.push(x, y + Math.abs(s) * h * 0.35, s * h); U.push(x, s * h); } } for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; });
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
const RB = (g, w, h, d, r, x, y, z, m, puff) => addM(g, gRBox(w, h, d, r, puff), m, x, y + h / 2, z);
const SP = (g, r, x, y, z, m, sx, sy, sz, s) => { const me = addM(g, gSph(r, s), m, x, y, z); me.scale.set(sx || 1, sy || 1, sz || 1); return me; };
function pivot(g, x, y, z) { const p = new THREE.Group(); p.position.set(cm(x), cm(y), cm(z)); g.add(p); return p; }

/* 画面（テレビ・パソコン）用のキャンバス */
function makeScreen(g, w, h, x, y, z, ghost) {
  if (ghost) { const me = addM(g, gPlane(w, h), M_BLACK(), x, y, z); return null; }
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const ctx = c.getContext('2d');
  ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff }); m.userData.own = true;
  const me = new THREE.Mesh(new THREE.PlaneGeometry(cm(w), cm(h)), m); me.position.set(cm(x), cm(y), cm(z)); me.userData.ownGeo = true; g.add(me);
  if (W3.real) m.color.setScalar(1.9); return { mesh: me, c, ctx, tex, t: 0 };
}

/* ---------- 家具のモデル（正面が+Z、床がy=0、単位cm） ---------- */
const BUILD = {
  dchair(c) {
    const g = new THREE.Group(), W = WOOD(c);
    for (const [x, z] of [[-18, -20], [18, -20], [-18, 20], [18, 20]]) CY(g, 1.8, 43, x, 0, z, W, 10, 1.5);
    RB(g, 44, 4, 46, 1.5, 0, 42, 2, W); RB(g, 38, 3, 38, 1.4, 0, 46, 3, FAB('#ece4d6'), 0.8);
    B(g, 3.2, 42, 3.2, -19, 44, -21.5, W); B(g, 3.2, 42, 3.2, 19, 44, -21.5, W);
    B(g, 40, 11, 2.4, 0, 73, -22, W); B(g, 40, 4, 2, 0, 58, -22, W);
    return g;
  },
  ochair(c) {
    const g = new THREE.Group(), F = FAB(c), D = M_DARK();
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const leg = B(g, 4, 3, 28, Math.sin(a) * 14, 5, Math.cos(a) * 14, D); leg.rotation.y = a; SP(g, 2.5, Math.sin(a) * 28, 2.5, Math.cos(a) * 28, M_BLACK()); }
    CY(g, 2.4, 30, 0, 8, 0, M_CHROME(), 12); B(g, 30, 4, 30, 0, 38, 0, D);
    RB(g, 50, 8, 48, 3.6, 0, 40, 2, F, 1);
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
  zabuton(c) { const g = new THREE.Group(); RB(g, 55, 7, 60, 3.2, 0, 0, 0, FAB(c), 1); SP(g, 1.5, 0, 8, 0, mat('#d8b04a', { r: 0.4 })); return g; },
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
    const futon = ownMat(c, { r: 0.95 }); futon.map = G3.tex.linen; realize(futon);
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
    B(g, 75, 85, 14, 0, 100, -20, Bd); g.userData.mirror = B(g, 70, 70, 0.8, 0, 105, -12.6, mat('#c6d2d9', { m: 0.95, r: 0.05 }));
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
    const water = B(g, 143.6, 1, 63.6, 0, 0, 0, W3.real ? mat('#8fcbdc', { op: 0.99, r: 0.04, glass: 0.42 }) : mat('#78c3ea', { op: 0.6, r: 0.05 })); water.position.y = cm(9);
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
    for (let k = 0; k < 16; k++) { const a = R() * Math.PI * 2, h = 60 + R() * 60, r = 6 + R() * 16; const m = mat(['#3f7a3a', '#4f8f45', '#2f6a35', '#5a9a4a'][k % 4], { r: 0.42, ds: true }), t1 = R(), t2 = R(); for (let j = 0; j < 3; j++) { const q = a + (j - 1) * 1.15 + t1 * 0.4, lf = addM(g, gLeaf(j === 1 ? 24 : 18, j === 1 ? 11 : 8.5), m, Math.cos(a) * r * 0.55, h - 4 + j * 2, Math.sin(a) * r * 0.55); lf.rotation.set((t2 - 0.5) * 0.5, -q, 0.35 + t2 * 0.35); } }
    return g;
  },
  curtain(c) {
    const g = new THREE.Group(); B(g, 186, 3, 4, 0, 228, 1.6, M_METAL());
    const m = mat(c, { map: G3.tex.fabric, r: 0.95, ds: true, cloth: 1 }); const tw = [];
    for (const s of [-1, 1]) {
      const pv = pivot(g, s * 92, 0, 4.6); // 窓台が突き抜けないよう手前に
      const geo = geoKey('curt', () => { const gg = new THREE.PlaneGeometry(cm(92), cm(225), 144, 8); const p = gg.attributes.position, uv = gg.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / cm(92), y = p.getY(i) / cm(225) + 0.5, a = (x + 0.012 * Math.sin(x * 31 + y * 2.2)) * Math.PI * 14, k = 0.62 + 0.38 * (1 - y); p.setZ(i, (Math.sin(a) + 0.18 * Math.sin(a * 2 + 1)) * 0.032 * k); uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 2.25); } gg.computeVertexNormals(); return gg; });
      const me = new THREE.Mesh(geo, m); me.position.set(cm(-s * 46), cm(115), 0); pv.add(me);
      tw.push({ o: pv, p: 'sx', a: 1, b: 0.28 });
    }
    g.userData.tw = tw; return g;
  },
  clock(c, f, ghost) {
    const g = new THREE.Group();
    const face = ghost ? M_WHITE() : realize(new THREE.MeshStandardMaterial({ map: clockFaceTex(), roughness: 0.5 })); if (!ghost) face.userData.own = true;
    const fm = new THREE.Mesh(geoKey('clockface', () => new THREE.CylinderGeometry(cm(15), cm(15), cm(2), 40)), face); fm.rotation.x = Math.PI / 2; fm.rotation.y = Math.PI / 2; fm.position.set(0, cm(16), cm(-1)); g.add(fm);
    const rim = addM(g, gTor(15.5, 1.4, 32), mat(c, { r: 0.4, m: 0.3 }), 0, 16, 0.5); void rim;
    const hand = (len, wd, col, z) => { const p = pivot(g, 0, 16, z); const h = new THREE.Mesh(gBox(wd, len, 0.4), mat(col, { r: 0.4 })); h.position.y = cm(len / 2 - 2); p.add(h); return p; };
    g.userData.hands = { h: hand(8, 1.4, '#222', 0.6), m: hand(12, 1, '#222', 0.9), s: hand(13, 0.4, '#d33', 1.2) };
    return g;
  },
  painting(c, f, ghost) {
    const g = new THREE.Group(); const W = WOOD(c);
    B(g, 64, 4, 3, 0, 0, 0, W); B(g, 64, 4, 3, 0, 44, 0, W); B(g, 4, 48, 3, -30, 0, 0, W); B(g, 4, 48, 3, 30, 0, 0, W);
    const art = ghost ? M_WHITE() : realize(new THREE.MeshStandardMaterial({ map: artTex(f ? f.id : 'x'), roughness: 0.8 }));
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
  for (let i = 0; i < n; i++) { const x = -W / 2 + aw + cw * (i + 0.5); RB(g, cw - 1.5, 18.5, D - 26, 5.5, x, 22, 10, F, 2.2); const bk = RB(g, cw - 3, 37, 12.5, 5, x, 40, -(D / 2 - 27), F2, 1.8); bk.rotation.x = -0.14; }
  if (n === 3) { const cu = RB(g, 37, 37, 6, 2.6, -W / 2 + aw + 24, 42, -12, FAB(darker(c, 1.25)), 4); cu.rotation.set(-0.3, 0.3, 0.1); }
  return g;
}
function bedBuild(c, W) {
  const g = new THREE.Group(), Fr = WOOD('#7a5a3e');
  for (const x of [-(W / 2 - 5), W / 2 - 5]) for (const z of [-97, 97]) B(g, 6, 12, 6, x, 0, z, Fr);
  B(g, W, 20, 205, 0, 12, 0, Fr); B(g, W, 62, 6, 0, 12, -99.5, Fr); B(g, W - 10, 10, 2, 0, 58, -96.5, WOOD('#8f6b4c'));
  RB(g, W - 6, 22, 196, 5, 0, 30, 2, mat('#f7f6f2', { map: G3.tex.linen, r: 0.95, nk: 0.5 }));
  const np = W > 120 ? 2 : 1, pw = (W - 16) / np;
  for (let i = 0; i < np; i++) { const p = RB(g, pw - 7, 7, 33, 3, -W / 2 + 8 + pw * (i + 0.5), 53, -78, mat('#ffffff', { map: G3.tex.linen, r: 0.95 }), 4); p.rotation.x = -0.18; }
  const DV = mat(c, { map: G3.tex.linen, r: 0.95, nk: 1.3 }); RB(g, W - 2, 9, 140, 4, 0, 49, 28, DV); RB(g, W + 1, 27, 3, 1.4, 0, 29, 98, DV);
  RB(g, W - 4, 4, 30, 1.9, 0, 57, -40, mat(darker(c, 0.9), { map: G3.tex.linen, r: 0.95, nk: 1.3 }));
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
   3D：光の計算（リアル画質）
   家の中を細かいマスに分けて、窓から入る光・照明の光が壁や床で跳ね返って
   どこまで届くかを計算し、3Dテクスチャに入れておく
   ========================================================= */
const BK = { ok: false, job: null, mix: 1 };
const RU = { // 全部の素材で共有する値
  uVolA: { value: null }, uVolB: { value: null }, uVolM: { value: null }, uVolL: { value: null },
  uVolBox: { value: null }, uVolN: { value: null }, uEnvPos: { value: null }, uEnvMin: { value: null }, uEnvMax: { value: null }, uEnvK: { value: null },
  uLampA: { value: null }, uLampB: { value: null }, uLampP: { value: null }, uSkyUp: { value: null }, uSkyDn: { value: null }, uSunW: { value: null }, uSunL: { value: null }, uClamp: { value: 24 },
};
const BL = 5, BLY = 0.15, BLD = 0.525; // 1階分の高さの段数・一番下の高さ・間隔(m)
const FHm = 2.7, CHm = 2.4;
/* 照明の光り方：[横, 下, 上, 広がりの始まり, 終わり, 光源の大きさm, 強さ] */
const LAMP_SHAPE = {
  ceilinglight: [0.38, 0.64, 0.03, -0.1, 0.9, 0.34, 2.7], downlight: [0.10, 1.5, 0, 0.42, 0.86, 0.12, 2.5], pendant: [0.10, 1.25, 0.10, 0.30, 0.62, 0.16, 2.2],
  floorlamp: [0.42, 0.75, 0.95, 0.45, 0.8, 0.18, 1.15], desklamp: [0.06, 1.3, 0, 0.35, 0.75, 0.10, 1.0],
};
const lampShape = (L) => LAMP_SHAPE[L.e.f.t] || LAMP_SHAPE.ceilinglight;
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const linCol = (hex, k) => { const c = lc(hex); return [c.r * k, c.g * k, c.b * k]; };
let _hf32 = new Float32Array(1), _hi32 = new Int32Array(_hf32.buffer);
function toHalf(v) { _hf32[0] = v; const x = _hi32[0]; const s = (x >> 16) & 0x8000, e = ((x >> 23) & 0xff) - 112; if (e <= 0) return s; if (e > 30) return s | 0x7bff; return s | (e << 10) | ((x >> 13) & 0x3ff); }
/* 空の明るさ（向きごと） */
function skyRad(T, dy, out) { const h = Math.pow(1 - Math.max(0, dy), 3.2); for (let k = 0; k < 3; k++) out[k] = (T.zen[k] + (T.hor[k] - T.zen[k]) * h) * T.skyK; }

/* 1. マス目と、マスの間の壁・ドア・窓を調べる */
function bakeSetup() {
  const nf = plan.floorCount, touch = isTouch(), xs = [], zs = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  const walls = [];
  for (let fi = 0; fi < nf; fi++) {
    walls.push(computeWalls(fi).pieces);
    for (const p of walls[fi]) (p.o === 'v' ? xs : zs).push(cm(p.c));
    for (const r of plan.floors[fi].rooms) { x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x + r.w); z0 = Math.min(z0, r.y); z1 = Math.max(z1, r.y + r.h); for (const e of roomEdges(r)) (e.o === 'v' ? xs : zs).push(cm(e.c)); }
    for (const s of plan.floors[fi].stairs) { const R = stairRect(s); xs.push(cm(R.x), cm(R.x + R.w)); zs.push(cm(R.y), cm(R.y + R.h)); }
  }
  const mg = 1.5; x0 = cm(x0) - mg; x1 = cm(x1) + mg; z0 = cm(z0) - mg; z1 = cm(z1) + mg;
  const uniq = (a, lo, hi) => { const s = [...new Set(a.map((v) => Math.round(v * 200) / 200))].sort((p, q) => p - q), o = [lo]; for (const v of s) if (v - o[o.length - 1] > 0.14 && hi - v > 0.14) o.push(v); o.push(hi); return o; };
  const ux = uniq(xs, x0, x1), uz = uniq(zs, z0, z1), split = (u, st) => { const o = [u[0]]; for (let i = 1; i < u.length; i++) { const n = Math.max(1, Math.ceil((u[i] - u[i - 1]) / st - 0.05)); for (let k = 1; k <= n; k++) o.push(u[i - 1] + (u[i] - u[i - 1]) * k / n); } return o; };
  let st = touch ? 0.6 : 0.5, X, Z; const cap = touch ? 7000 : 15000;
  do { X = split(ux, st); Z = split(uz, st); st *= 1.15; } while ((X.length - 1) * (Z.length - 1) * nf * BL > cap && st < 20);
  const NX = X.length - 1, NZ = Z.length - 1, NC = NX * NZ, near = (u, v) => { let b = 0, d = 1e9; for (let i = 0; i < u.length; i++) { const q = Math.abs(u[i] - v); if (q < d) { d = q; b = i; } } return b; };
  const pal = [], palK = new Map(), col = (hex, k) => { const q = hex + k; let i = palK.get(q); if (i == null) { i = pal.length / 3; pal.push(...linCol(hex, k)); palK.set(q, i); } return i; };
  const G = { X: Float64Array.from(X), Z: Float64Array.from(Z), NX, NZ, NC, nf, NP: NC * nf * BL, pal, fl: [], wins: [], doors: [], x0, x1, z0, z1 };
  const cGround = col('#6c8748', 0.9), cRoof = col('#5d6268', 1), cCeil = col('#fbfaf7', 0.95), cDoor = col('#cfc4b2', 0.9);
  for (let fi = 0; fi < nf; fi++) {
    const F = plan.floors[fi], fr = floorRects(fi), cr = ceilRects(fi), L = { room: new Array(NC), floor: new Int32Array(NC).fill(-1), ceil: new Uint8Array(NC), EV: new Int32Array((NX + 1) * NZ), EH: new Int32Array(NX * (NZ + 1)), E: [null], reg: new Int32Array(NC) };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i, px = (X[i] + X[i + 1]) * 50, pz = (Z[j] + Z[j + 1]) * 50; L.room[c] = roomAt(fi, px, pz) || null;
      const f = fr.find((q) => px > q.x && px < q.x + q.w && pz > q.y && pz < q.y + q.h); if (f) L.floor[c] = col(f.room.fc, 0.85);
      if (cr.some((q) => px > q.x && px < q.x + q.w && pz > q.y && pz < q.y + q.h)) L.ceil[c] = 1;
    }
    for (const p of walls[fi]) {
      const v = p.o === 'v', g = near(v ? X : Z, cm(p.c)), U = v ? Z : X, n = v ? NZ : NX;
      for (let k = 0; k < n; k++) {
        const m = (U[k] + U[k + 1]) * 50; if (m < p.a || m > p.b) continue; const A = v ? L.EV : L.EH, id = v ? g * NZ + k : g * NX + k; if (A[id]) continue;
        const c = (r) => (r ? col(p.kind === 'rail' && isOpenT(r.type) ? '#f4f4f2' : r.wc, 0.95) : col('#e7e1d6', 0.9));
        A[id] = L.E.length; L.E.push({ H: p.kind === 'rail' ? RAIL_H / 100 : FHm, cA: c(p.A), cB: c(p.B), o: p.o, c: p.c, k, g, ops: [] });
      }
    }
    const put = (it, op) => { const v = it.o === 'v', g = near(v ? X : Z, cm(lineCoord(it))), U = v ? Z : X, n = v ? NZ : NX, A = v ? L.EV : L.EH; for (let k = 0; k < n; k++) { if (U[k + 1] < op.a || U[k] > op.b) continue; const id = A[v ? g * NZ + k : g * NX + k]; if (id) L.E[id].ops.push(op); } };
    for (const w of F.windows) if (winOnWall(fi, w)) { const al = lineAlong(w), op = { a: cm(al - w.w / 2), b: cm(al + w.w / 2), y0: cm(w.sill), y1: cm(w.sill + w.h), win: G.wins.length, door: -1 }; G.wins.push({ fi, it: w, o: w.o, c: cm(lineCoord(w)), op, tr: [0.86, 0.88, 0.87], cur: null }); put(w, op); }
    for (const d of F.doors) if (d.k !== 'open' && doorOnWall(fi, d)) {
      const al = lineAlong(d), H = d.k === 'glass' ? DOOR_H + 10 : DOOR_H, op = { a: cm(al - d.w / 2), b: cm(al + d.w / 2), y0: 0, y1: cm(H), win: -1, door: -1 };
      if (d.k === 'glass') { op.win = G.wins.length; G.wins.push({ fi, it: d, o: d.o, c: cm(lineCoord(d)), op, tr: [0.86, 0.88, 0.87], cur: null }); } else { op.door = G.doors.length; G.doors.push({ fi, it: d, op, e: W3.doors.find((e) => e.d === d) || null, col: col(d.c, 0.9) }); }
      put(d, op);
    }
    G.fl.push(L);
  }
  // 同じ空間（壁で区切られていないところ）に番号をつける
  let rn = 1;
  for (let fi = 0; fi < nf; fi++) { const L = G.fl[fi]; for (let s = 0; s < NC; s++) { if (L.reg[s] || !L.room[s]) continue; const id = rn++, q = [[fi, s]]; L.reg[s] = id;
    while (q.length) { const [f, c] = q.pop(), M = G.fl[f], i = c % NX, j = (c / NX) | 0;
      const go = (f2, c2) => { const Q = G.fl[f2]; if (Q.room[c2] && !Q.reg[c2]) { Q.reg[c2] = id; q.push([f2, c2]); } };
      if (i > 0 && !tall(M, M.EV[i * NZ + j])) go(f, c - 1); if (i < NX - 1 && !tall(M, M.EV[(i + 1) * NZ + j])) go(f, c + 1);
      if (j > 0 && !tall(M, M.EH[j * NX + i])) go(f, c - NX); if (j < NZ - 1 && !tall(M, M.EH[(j + 1) * NX + i])) go(f, c + NX);
      if (f + 1 < nf && G.fl[f + 1].room[c] && G.fl[f + 1].room[c].type === 'void') go(f + 1, c); if (M.room[c].type === 'void' && f > 0) go(f - 1, c); } } }
  G.regN = rn; G.cGround = cGround; G.cRoof = cRoof; G.cCeil = cCeil; G.cDoor = cDoor; G.pal = Float32Array.from(pal);
  for (const w of G.wins) { const L = G.fl[w.fi], v = w.o === 'v', al = (w.op.a + w.op.b) / 2; w.rA = regAt(G, w.fi, v ? w.c - 0.1 : al, v ? al : w.c - 0.1); w.rB = regAt(G, w.fi, v ? w.c + 0.1 : al, v ? al : w.c + 0.1); void L; }
  return G;
}
const tall = (L, id) => id > 0 && L.E[id].H > 2;
function cellIdx(U, n, v) { let a = 0, b = n; if (v <= U[0] || v >= U[n]) return -1; while (b - a > 1) { const m = (a + b) >> 1; if (U[m] <= v) a = m; else b = m; } return a; }
function regAt(G, fi, x, z) { const i = cellIdx(G.X, G.NX, x), j = cellIdx(G.Z, G.NZ, z); return i < 0 || j < 0 || fi < 0 || fi >= G.nf ? 0 : G.fl[fi].reg[j * G.NX + i]; }

/* 2. 光線を1本飛ばす。T.t: 0=空 1=面 2=遠くの地面 */
const TR = { t: 0, p: 0, n: 0, c: 0, x: 0, y: 0, z: 0, win: -1, d1: -1, d2: -1, p1: 0, p2: 0, n1: 0, n2: 0 };
const lvlOf = (h) => { const l = Math.round((h - BLY) / BLD); return l < 0 ? 0 : l > BL - 1 ? BL - 1 : l; };
function trace(G, fi, i, j, ox, oy, oz, dx, dy, dz) {
  const { X, Z, NX, NZ, NC, nf } = G, INF = 1e9; TR.win = TR.d1 = TR.d2 = -1;
  const pid = (y) => ((fi * BL + lvlOf(y - fi * FHm)) * NC) + j * NX + i;
  for (let step = 0; step < 400; step++) {
    const L = G.fl[fi], c = j * NX + i, fy = fi * FHm;
    const tx = dx > 1e-9 ? (X[i + 1] - ox) / dx : dx < -1e-9 ? (X[i] - ox) / dx : INF, tz = dz > 1e-9 ? (Z[j + 1] - oz) / dz : dz < -1e-9 ? (Z[j] - oz) / dz : INF;
    const yb = dy > 0 ? fy + (L.ceil[c] ? CHm : FHm) : fi === 0 && L.floor[c] < 0 ? -0.3 : fy, ty = Math.abs(dy) > 1e-9 ? (yb - oy) / dy : INF;
    if (ty <= tx && ty <= tz) {
      let hit = -1, n = 2;
      if (dy > 0) { n = 3; if (L.ceil[c]) hit = G.cCeil; else if (fi + 1 < nf) { if (G.fl[fi + 1].floor[c] >= 0) hit = G.cCeil; else { fi++; continue; } } else { TR.t = 0; return; } }
      else if (fi === 0) hit = L.floor[c] < 0 ? G.cGround : L.floor[c]; else if (L.floor[c] >= 0) hit = L.floor[c]; else if (G.fl[fi - 1].ceil[c]) hit = G.cRoof; else { fi--; continue; }
      TR.t = 1; TR.n = n; TR.c = hit; TR.x = ox + dx * ty; TR.y = yb; TR.z = oz + dz * ty; TR.p = pid(yb + (n === 2 ? 0.1 : -0.1)); return;
    }
    const v = tx < tz, t = v ? tx : tz, y = oy + dy * t, al = v ? oz + dz * t : ox + dx * t, id = v ? L.EV[(dx > 0 ? i + 1 : i) * NZ + j] : L.EH[(dz > 0 ? j + 1 : j) * NX + i];
    if (id) {
      const e = L.E[id], h = y - fy;
      if (h < e.H) {
        let op = null; for (const o of e.ops) if (al > o.a && al < o.b && h > o.y0 && h < o.y1) { op = o; break; }
        const n = v ? (dx > 0 ? 1 : 0) : dz > 0 ? 5 : 4;
        if (!op) { TR.t = 1; TR.n = n; TR.c = (v ? dx : dz) > 0 ? e.cA : e.cB; TR.x = v ? e.c / 100 - (dx > 0 ? 0.06 : -0.06) : al; TR.y = y; TR.z = v ? al : e.c / 100 - (dz > 0 ? 0.06 : -0.06); TR.p = pid(y); return; }
        if (op.win >= 0) { if (TR.win < 0) TR.win = op.win; } else if (TR.d1 < 0) { TR.d1 = op.door; TR.p1 = pid(y); TR.n1 = n; } else if (TR.d2 < 0) { TR.d2 = op.door; TR.p2 = pid(y); TR.n2 = n; }
      }
    }
    if (v) i += dx > 0 ? 1 : -1; else j += dz > 0 ? 1 : -1;
    if (i < 0 || j < 0 || i >= NX || j >= NZ) { TR.t = dy > 0.02 ? 0 : 2; return; }
  }
  TR.t = 0;
}
/* 3. すべてのマスから光線を飛ばして、当たった場所を覚える */
function* bakeTrace(G) {
  const NR = isTouch() ? 72 : 128, dirs = []; for (let k = 0; k < NR; k++) { const y = 1 - 2 * (k + 0.5) / NR, r = Math.sqrt(1 - y * y), a = k * 2.399963; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  const { X, Z, NX, NC, nf } = G, regW = []; for (let r = 0; r < G.regN; r++) regW.push(r ? G.wins.map((w, k) => k).filter((k) => G.wins[k].rA === r || G.wins[k].rB === r) : []);
  const WS = isTouch() ? [3, 2] : [3, 3]; let cap = 0;
  for (let fi = 0; fi < nf; fi++) for (let c = 0; c < NC; c++) cap += BL * (NR + regW[G.fl[fi].reg[c]].length * WS[0] * WS[1]);
  const R = { n: 0, t: new Uint8Array(cap), p: new Int32Array(cap), nd: new Uint8Array(cap), c: new Uint16Array(cap), w: new Float32Array(cap), d: new Float32Array(cap * 3), x: new Float32Array(cap * 3), win: new Int16Array(cap), d1: new Int16Array(cap), d2: new Int16Array(cap), p1: new Int32Array(cap), p2: new Int32Array(cap), n1: new Uint8Array(cap), n2: new Uint8Array(cap), start: new Int32Array(G.NP + 1) };
  const put = (w, dx, dy, dz) => { const k = R.n++; R.t[k] = TR.t; R.p[k] = TR.p; R.nd[k] = TR.n; R.c[k] = TR.c; R.w[k] = w; const q = k * 3; R.d[q] = dx; R.d[q + 1] = dy; R.d[q + 2] = dz; if (TR.t === 1) { R.x[q] = TR.x; R.x[q + 1] = TR.y; R.x[q + 2] = TR.z; } R.win[k] = TR.win; R.d1[k] = TR.d1; R.d2[k] = TR.d2; R.p1[k] = TR.p1; R.p2[k] = TR.p2; R.n1[k] = TR.n1; R.n2[k] = TR.n2; };
  let id = 0;
  for (let fi = 0; fi < nf; fi++) for (let l = 0; l < BL; l++) for (let c = 0; c < NC; c++, id++) {
    R.start[id] = R.n; const i = c % NX, j = (c / NX) | 0, ox = (X[i] + X[i + 1]) / 2, oz = (Z[j] + Z[j + 1]) / 2, oy = fi * FHm + BLY + BLD * l, rg = G.fl[fi].reg[c], ws = regW[rg], nr = rg ? NR : NR / 2, sk = rg ? 1 : 2;
    for (let k = 0; k < NR; k += sk) { const d = dirs[k]; trace(G, fi, i, j, ox, oy, oz, d[0], d[1], d[2]); if (rg && TR.win >= 0 && (G.wins[TR.win].rA === rg || G.wins[TR.win].rB === rg)) continue; put(1 / nr, d[0], d[1], d[2]); }
    for (const wi of ws) { // 窓は小さいので、窓に向けて別に飛ばす
      const w = G.wins[wi], o = w.op, v = w.o === 'v', wy = w.fi * FHm, wd = o.b - o.a, hh = o.y1 - o.y0, dA = wd * hh / (WS[0] * WS[1]);
      for (let a = 0; a < WS[0]; a++) for (let b = 0; b < WS[1]; b++) {
        const al = o.a + wd * (a + 0.5) / WS[0], y = wy + o.y0 + hh * (b + 0.5) / WS[1]; let dx = (v ? w.c : al) - ox, dy = y - oy, dz = (v ? al : w.c) - oz; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d;
        const cs = Math.abs(v ? dx : dz); if (cs < 0.02) continue; trace(G, fi, i, j, ox, oy, oz, dx, dy, dz); if (TR.win !== wi) continue; put(dA * cs / (Math.max(d2, dA * 0.6) * 12.566), dx, dy, dz);
      }
    }
    if ((id & 63) === 63) yield;
  }
  R.start[G.NP] = R.n; G.R = R;
}
/* 4. 太陽が直接当たっている場所を調べる（時間帯が変わったらやり直し） */
function* bakeSun(G) {
  const R = G.R, S = W3.sunDir, hx = [1, -1, 0, 0, 0, 0], hy = [0, 0, 1, -1, 0, 0], hz = [0, 0, 0, 0, 1, -1]; if (!R.s) { R.s = new Float32Array(R.n); R.sw = new Int16Array(R.n); }
  for (let k = 0; k < R.n; k++) {
    R.s[k] = 0; if (R.t[k] !== 1) continue; const n = R.nd[k], ns = hx[n] * S.x + hy[n] * S.y + hz[n] * S.z; if (ns <= 0.01) continue;
    const q = k * 3, x = R.x[q] + hx[n] * 0.03, y = R.x[q + 1] + hy[n] * 0.03, z = R.x[q + 2] + hz[n] * 0.03, i = cellIdx(G.X, G.NX, x), j = cellIdx(G.Z, G.NZ, z); if (i < 0 || j < 0) continue;
    const fi = Math.max(0, Math.min(G.nf - 1, Math.floor((y + 0.001) / FHm))); trace(G, fi, i, j, x, y, z, S.x, S.y, S.z); if (TR.t === 0 && TR.d1 < 0) { R.s[k] = ns; R.sw[k] = TR.win; }
    if ((k & 2047) === 2047) yield;
  }
}
/* 5. 光を集める（跳ね返りを4回）。照明・ドア・カーテン・時間帯が変わるたびに計算し直す */
function* bakeGather(G) {
  const R = G.R, NP = G.NP, T = TIMES[W3.time], pal = G.pal, A = new Float32Array(NP * 3), D = new Float32Array(NP * 3), E = new Float32Array(NP * 18), sky = [0, 0, 0], ND = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const wt = G.wins.map((w) => { const c = w.cur && !w.cur.open ? w.cur.k : null; return w.tr.map((v, k) => (c ? v * c[k] * 0.42 : v)); }), dOpen = G.doors.map((d) => !!(d.e && d.e.open));
  const sun = T.sunL, gUp = [0, 0, 0]; skyRad(T, 0.45, sky); const gc = G.cGround * 3; for (let k = 0; k < 3; k++) gUp[k] = pal[gc + k] * (sky[k] * 0.9 + sun[k] * Math.max(0, W3.sunDir.y));
  // 照明が当たる強さ
  const lamps = W3.lights.filter((l) => l.on && l.pos).map((l) => { const s = lampShape(l), c = new THREE.Color(l.data.col).convertSRGBToLinear(); return { p: l.pos, s, c: [c.r, c.g, c.b], I: s[6] * T.lamp, D: l.data.dist * 1.25, r: regAt(G, l.e.fi, l.pos.x, l.pos.z) }; }), byR = new Map(); for (const l of lamps) { if (!byR.has(l.r)) byR.set(l.r, []); byR.get(l.r).push(l); }
  const base = new Float32Array(R.n * 3), NC = G.NC;
  for (let k = 0; k < R.n; k++) {
    if (R.t[k] !== 1) continue; const q = k * 3; if (R.s[k] > 0) { const w = R.sw[k], t = w >= 0 ? wt[w] : null; for (let m = 0; m < 3; m++) base[q + m] = sun[m] * R.s[k] * (t ? t[m] : 1); }
    if (byR.size) { const p = R.p[k], fl = (p / (NC * BL)) | 0, ls = byR.get(G.fl[fl].reg[p % NC]); if (ls) { const n = ND[R.nd[k]]; for (const l of ls) { const dx = R.x[q] - l.p.x, dy = R.x[q + 1] - l.p.y, dz = R.x[q + 2] - l.p.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-4, nl = -(dx * n[0] + dy * n[1] + dz * n[2]) / d; if (nl <= 0 || d > l.D) continue; const v = lampFall(l.s, d2, d, l.D, -dy / d) * nl * l.I; for (let m = 0; m < 3; m++) base[q + m] += v * l.c[m]; } } }
    if ((k & 8191) === 8191) yield;
  }
  const dc = (d, p, n, m) => pal[G.doors[d].col * 3 + m] * E[p * 18 + n * 3 + m];
  for (let it = 0; it < 4; it++) {
    for (let p = 0; p < NP; p++) {
      let a0 = 0, a1 = 0, a2 = 0, bx = 0, by = 0, bz = 0;
      for (let k = R.start[p], e = R.start[p + 1]; k < e; k++) {
        const q = k * 3; let r, g, b; const d1 = R.d1[k], d2 = R.d2[k];
        if (d1 >= 0 && !dOpen[d1]) { r = dc(d1, R.p1[k], R.n1[k], 0); g = dc(d1, R.p1[k], R.n1[k], 1); b = dc(d1, R.p1[k], R.n1[k], 2); }
        else if (d2 >= 0 && !dOpen[d2]) { r = dc(d2, R.p2[k], R.n2[k], 0); g = dc(d2, R.p2[k], R.n2[k], 1); b = dc(d2, R.p2[k], R.n2[k], 2); }
        else {
          if (R.t[k] === 0) { skyRad(T, R.d[q + 1], sky); r = sky[0]; g = sky[1]; b = sky[2]; } else if (R.t[k] === 2) { r = gUp[0]; g = gUp[1]; b = gUp[2]; }
          else { const c = R.c[k] * 3, h = R.p[k] * 18 + R.nd[k] * 3; r = pal[c] * (E[h] + base[q]); g = pal[c + 1] * (E[h + 1] + base[q + 1]); b = pal[c + 2] * (E[h + 2] + base[q + 2]); }
          const w = R.win[k]; if (w >= 0) { const t = wt[w]; r *= t[0]; g *= t[1]; b *= t[2]; }
        }
        const w = R.w[k]; r *= w; g *= w; b *= w; a0 += r; a1 += g; a2 += b; const l = r * 0.25 + g * 0.6 + b * 0.15; bx += l * R.d[q]; by += l * R.d[q + 1]; bz += l * R.d[q + 2];
      }
      const o = p * 3; A[o] = a0; A[o + 1] = a1; A[o + 2] = a2; D[o] = bx; D[o + 1] = by; D[o + 2] = bz; if ((p & 255) === 255) yield;
    }
    for (let p = 0; p < NP; p++) { const o = p * 3, L = A[o] * 0.25 + A[o + 1] * 0.6 + A[o + 2] * 0.15 + 1e-7; for (let n = 0; n < 6; n++) { const f = irrF(D[o] / L, D[o + 1] / L, D[o + 2] / L, ND[n]); E[p * 18 + n * 3] = A[o] * f; E[p * 18 + n * 3 + 1] = A[o + 1] * f; E[p * 18 + n * 3 + 2] = A[o + 2] * f; } }
    yield;
  }
  // となり同士を少しならしてムラを取る
  const { NX, NZ, nf } = G, a = new Float32Array(NP * 4), b = new Float32Array(NP * 4), nb = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let fi = 0, p = 0; fi < nf; fi++) { const L = G.fl[fi]; for (let l = 0; l < BL; l++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++, p++) {
    const s = [A[p * 3], A[p * 3 + 1], A[p * 3 + 2], D[p * 3], D[p * 3 + 1], D[p * 3 + 2]].map((v) => v * 2); let w = 2;
    for (let k = 0; k < 4; k++) { const x = i + nb[k][0], y = j + nb[k][1]; if (x < 0 || y < 0 || x >= NX || y >= NZ || G.blk(fi, i, j, k)) continue; const q = (p + nb[k][0] + nb[k][1] * NX) * 3; s[0] += A[q]; s[1] += A[q + 1]; s[2] += A[q + 2]; s[3] += D[q]; s[4] += D[q + 1]; s[5] += D[q + 2]; w++; }
    a[p * 4] = s[0] / w; a[p * 4 + 1] = s[1] / w; a[p * 4 + 2] = s[2] / w; a[p * 4 + 3] = s[4] / w; b[p * 4] = s[3] / w; b[p * 4 + 1] = s[5] / w; b[p * 4 + 2] = 0; b[p * 4 + 3] = 1;
  } void L; yield; }
  G.tA = a; G.tB = b;
}
/* 向きのある光：平均に対する、その向きの明るさの倍率 */
function irrF(x, y, z, n) { const R = Math.min(0.98, Math.hypot(x, y, z)); if (R < 1e-4) return 1; const q = 0.5 * (1 + (x * n[0] + y * n[1] + z * n[2]) / R), p = 1 + 2 * R, a = (1 - R) / (1 + R); return a + (1 - a) * (p + 1) * Math.pow(q, p); }
function lampFall(s, d2, d, D, down) { const w = Math.max(0, 1 - Math.pow(d / D, 4)); return w * w / (d2 + s[5] * s[5]) * (s[0] + s[1] * sstep(s[3], s[4], down) + s[2] * sstep(0.45, 0.8, -down)); }

/* 計算の進行役 */
function bakeInit() {
  const G = bakeSetup(); BK.G = G; const { NX, NZ, NC, nf } = G; W3.sunDir = W3.sunDir || new THREE.Vector3(0.4, 0.7, 0.3).normalize();
  // k: 0=-x 1=+x 2=-z 3=+z のとなりとの間がふさがっているか
  G.blk = (fi, i, j, k) => { const L = G.fl[fi], id = k < 2 ? L.EV[(i + k) * NZ + j] : L.EH[(j + k - 2) * NX + i]; if (!tall(L, id)) return false; const e = L.E[id], U = k < 2 ? G.Z : G.X, m = (U[k < 2 ? j : i] + U[(k < 2 ? j : i) + 1]) / 2; return !e.ops.some((o) => o.door >= 0 && m > o.a - 0.15 && m < o.b + 0.15 && G.doors[o.door].e && G.doors[o.door].e.open); };
  G.wins.forEach((w) => { const al = lineAlong(w.it); w.cur = null; for (const e of W3.furn) { if (e.f.t !== 'curtain' || e.fi !== w.fi) continue; const h = e.f.r % 2 === 0 ? 'h' : 'v'; if (h !== w.o || Math.abs((h === 'h' ? e.f.y : e.f.x) - lineCoord(w.it)) > 25 || Math.abs((h === 'h' ? e.f.x : e.f.y) - al) > 60) continue; const c = lc(e.f.c || FURN.curtain.c); w.cur = { get open() { return e.open || e.removed; }, k: [0.35 + 0.65 * c.r, 0.35 + 0.65 * c.g, 0.35 + 0.65 * c.b] }; } });
  const dep = nf * BL, mk = () => { const t = new THREE.DataTexture3D(new Uint16Array(NC * dep * 4), NX, NZ, dep); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.generateMipmaps = false; return t; };
  bakeFree(); G.ta = mk(); G.tb = mk(); G.cA = new Float32Array(G.NP * 4); G.cB = new Float32Array(G.NP * 4);
  G.mD = new Uint8Array(NX * NZ * nf * 4); G.tm = new THREE.DataTexture(G.mD, NX, NZ * nf, THREE.RGBAFormat); G.tm.minFilter = G.tm.magFilter = THREE.NearestFilter; G.tm.generateMipmaps = false;
  const LN = 1024, ld = new Float32Array(LN * 2 * 4); for (let r = 0; r < 2; r++) { const U = r ? G.Z : G.X, n = r ? NZ : NX; for (let k = 0; k < LN; k++) { const v = U[0] + (U[n] - U[0]) * (k + 0.5) / LN, i = Math.max(0, cellIdx(U, n, v)); ld[(r * LN + k) * 4] = i + (v - U[i]) / (U[i + 1] - U[i]); } }
  const lh = new Uint16Array(ld.length); for (let k = 0; k < ld.length; k += 4) { lh[k] = toHalf(Math.floor(ld[k])); lh[k + 1] = toHalf(ld[k] - Math.floor(ld[k])); lh[k + 2] = toHalf(ld[k]); lh[k + 3] = toHalf(1); }
  G.tl = new THREE.DataTexture(lh, LN, 2, THREE.RGBAFormat, THREE.HalfFloatType); G.tl.minFilter = G.tl.magFilter = THREE.LinearFilter; G.tl.generateMipmaps = false; G.tl.needsUpdate = true;
  RU.uVolA.value = G.ta; RU.uVolB.value = G.tb; RU.uVolM.value = G.tm; RU.uVolL.value = G.tl; RU.uVolBox.value.set(G.X[0], G.Z[0], G.X[NX], G.Z[NZ]); RU.uVolN.value.set(NX, NZ, dep, nf);
  bakeMask(); BK.ok = true;
}
function bakeFree() { const G = BK.old; if (G) for (const t of [G.ta, G.tb, G.tm, G.tl]) if (t) t.dispose(); BK.old = BK.G; }
/* どのとなりマスまで光を混ぜていいか（壁の向こうの光がにじまないように）。上位ビットは空間の番号 */
function bakeMask() {
  const G = BK.G, { NX, NZ, nf } = G; let p = 0;
  for (let fi = 0; fi < nf; fi++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++, p += 4) {
    const rg = G.fl[fi].reg[j * NX + i];
    for (let q = 0; q < 4; q++) { const sx = q & 1, sz = q >> 1, x = i + (sx ? 1 : -1), z = j + (sz ? 1 : -1), ix = x >= 0 && x < NX, iz = z >= 0 && z < NZ, a = ix && !G.blk(fi, i, j, sx), b = iz && !G.blk(fi, i, j, 2 + sz); let d = false; if (ix && iz) d = (a && !G.blk(fi, x, j, 2 + sz)) || (b && !G.blk(fi, i, z, sx)); G.mD[p + q] = (a ? 1 : 0) | (b ? 2 : 0) | (d ? 4 : 0) | (q === 0 ? (rg & 31) << 3 : q === 1 ? ((rg >> 5) & 31) << 3 : 0); }
  }
  G.tm.needsUpdate = true;
}
function bakeUpload(k) {
  const G = BK.G, da = G.ta.image.data, db = G.tb.image.data, n = G.NP * 4; if (k >= 1) { G.cA.set(G.tA); G.cB.set(G.tB); } else for (let i = 0; i < n; i++) { G.cA[i] += (G.tA[i] - G.cA[i]) * k; G.cB[i] += (G.tB[i] - G.cB[i]) * k; }
  for (let i = 0; i < n; i++) { da[i] = toHalf(G.cA[i]); db[i] = toHalf(G.cB[i]); } G.ta.needsUpdate = true; G.tb.needsUpdate = true;
}
/* 最初に全部まとめて計算 */
function bakeAll() { bakeInit(); const G = BK.G; for (const _ of bakeTrace(G)) void _; for (const _ of bakeSun(G)) void _; for (const _ of bakeGather(G)) void _; bakeUpload(1); BK.job = null; BK.mix = 1; }
/* 途中の変化は、少しずつ計算してなめらかに切り替える */
function bakeAgain(sun) { if (!W3.real || !BK.ok) return; const G = BK.G; BK.sunDirty = BK.sunDirty || !!sun; BK.job = (function* () { yield; if (BK.sunDirty) { yield* bakeSun(G); BK.sunDirty = false; } yield* bakeGather(G); })(); }
function bakeTick(dt) {
  if (!BK.ok) return;
  if (BK.job) { const t = performance.now(), lim = isTouch() ? 4 : 5; let r; do r = BK.job.next(); while (!r.done && performance.now() - t < lim); if (r.done) { BK.job = null; BK.mix = 0; } }
  if (BK.mix < 1) { BK.mix = Math.min(1, BK.mix + dt * 3.2); BK.upT = (BK.upT || 0) + dt; if (BK.upT > 0.03 || BK.mix >= 1) { BK.upT = 0; bakeUpload(BK.mix >= 1 ? 1 : 0.24); } if (BK.mix >= 1) W3.envT = 0; }
}
/* ある場所の明るさ（目の慣れ・映り込みの明るさ合わせ用） */
function volAt(x, y, z, out) {
  const G = BK.G; if (!BK.ok || !G.tA) return null; const i = cellIdx(G.X, G.NX, x), j = cellIdx(G.Z, G.NZ, z); if (i < 0 || j < 0) return null; const fi = Math.max(0, Math.min(G.nf - 1, Math.floor(y / FHm + 0.02))), p = ((fi * BL + lvlOf(y - fi * FHm)) * G.NC + j * G.NX + i) * 4; out[0] = G.cA[p]; out[1] = G.cA[p + 1]; out[2] = G.cA[p + 2]; out[3] = G.fl[fi].reg[j * G.NX + i]; return out;
}

/* =========================================================
   3D：素材の描き方（リアル画質）
   Three.jsの標準の素材に、上で計算した光・部屋の映り込み・角の丸み・ガラスなどを足す
   ========================================================= */
const NLAMP = 8, NLAMPSH = 2; // 同時に使う照明の数・そのうち影を落とす数
const RL_VPARS = `
attribute vec4 bev; centroid varying vec3 vRW; varying vec4 vRB;
`;
const RL_VERT = `
{ vec4 rlw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
rlw = instanceMatrix * rlw;
#endif
vRW = (modelMatrix * rlw).xyz; vRB = bev; }
`;
const RL_FPARS = `
centroid varying vec3 vRW; varying vec4 vRB;
uniform highp sampler3D uVolA, uVolB; uniform highp sampler2D uVolL; uniform sampler2D uVolM; uniform vec4 uVolBox, uVolN;
uniform vec3 uEnvPos, uEnvMin, uEnvMax, uSkyUp, uSkyDn, uSunW, uSunL; uniform vec2 uEnvK; uniform float uClamp;
uniform vec4 uLampA[${NLAMP}], uLampB[${NLAMP}], uLampP[${NLAMP}];
vec3 rlAmb, rlBent; float rlReg;
/* その場所に届いている光を読む */
void rlSample(vec3 p, vec3 n){
  vec3 q = p + n * 0.11; vec2 u = clamp((q.xz - uVolBox.xy) / (uVolBox.zw - uVolBox.xy), 0.0005, 0.9995);
  vec4 lx = texture2D(uVolL, vec2(u.x, .25)), lz = texture2D(uVolL, vec2(u.y, .75)); vec2 g = clamp(vec2(lx.x + lx.y, lz.x + lz.y), vec2(0.), uVolN.xy - .001), c = floor(g), f = g - c - .5;
  float fl = clamp(floor(q.y / ${FHm.toFixed(2)} + .012), 0., uVolN.w - 1.), ly = clamp((q.y - fl * ${FHm.toFixed(2)} - ${BLY.toFixed(3)}) / ${BLD.toFixed(3)}, 0., ${(BL - 1).toFixed(1)});
  float w = (fl * ${BL.toFixed(1)} + ly + .5) / uVolN.z; ivec4 m = ivec4(texelFetch(uVolM, ivec2(int(c.x), int(c.y + fl * uVolN.y)), 0) * 255. + .5);
  int sx = f.x > 0. ? 1 : 0, sz = f.y > 0. ? 1 : 0, b = (sx + sz * 2 == 0 ? m.x : sx + sz * 2 == 1 ? m.y : sx + sz * 2 == 2 ? m.z : m.w) & 7; rlReg = float(((m.x >> 3) & 31) + (((m.y >> 3) & 31) << 5));
  vec2 a = abs(f), o = vec2(sx == 1 ? 1. : -1., sz == 1 ? 1. : -1.); vec4 k = vec4((1. - a.x) * (1. - a.y), a.x * (1. - a.y) * float(b & 1), (1. - a.x) * a.y * float((b >> 1) & 1), a.x * a.y * float((b >> 2) & 1)); k /= k.x + k.y + k.z + k.w;
  vec2 s = 1. / uVolN.xy, t = (c + .5) * s; vec3 t0 = vec3(t, w), t1 = vec3(t.x + o.x * s.x, t.y, w), t2 = vec3(t.x, t.y + o.y * s.y, w), t3 = vec3(t + o * s, w);
  vec4 A = texture(uVolA, t0) * k.x + texture(uVolA, t1) * k.y + texture(uVolA, t2) * k.z + texture(uVolA, t3) * k.w; vec4 B = texture(uVolB, t0) * k.x + texture(uVolB, t1) * k.y + texture(uVolB, t2) * k.z + texture(uVolB, t3) * k.w;
  if (rlReg < .5 && uVolN.w > 1.5) { // 外壁：1階と2階の境目で明るさに段差が出ないようにつなぐ
    float nb = floor(q.y / ${FHm.toFixed(2)} + .5), dz = q.y - nb * ${FHm.toFixed(2)}; if (nb > .5 && nb < uVolN.w - .5 && abs(dz) < .7) {
      float fo = fl > nb - .5 ? nb - 1. : nb; ivec4 mo = ivec4(texelFetch(uVolM, ivec2(int(c.x), int(c.y + fo * uVolN.y)), 0) * 255. + .5);
      if ((mo.x >> 3) == 0 && (mo.y >> 3) == 0) { float wo = (fo * ${BL.toFixed(1)} + (fo < nb - .5 ? ${(BL - 1).toFixed(1)} : 0.) + .5) / uVolN.z, z = .5 * (1. - smoothstep(0., .7, abs(dz))); t0.z = t1.z = t2.z = t3.z = wo;
        A = mix(A, texture(uVolA, t0) * k.x + texture(uVolA, t1) * k.y + texture(uVolA, t2) * k.z + texture(uVolA, t3) * k.w, z); B = mix(B, texture(uVolB, t0) * k.x + texture(uVolB, t1) * k.y + texture(uVolB, t2) * k.z + texture(uVolB, t3) * k.w, z); } } }
  rlAmb = A.rgb; rlBent = vec3(B.x, A.a, B.y) / (dot(A.rgb, vec3(.25, .6, .15)) + 1e-5);
  vec2 od = max(uVolBox.xy - p.xz, p.xz - uVolBox.zw); float far = smoothstep(-.6, 1.2, max(od.x, od.y)); // 家から離れた場所は空の光だけ
#ifdef RL_GRASS
  if (rlReg > .5) far = 1.; // 地面は家のきわでも必ず外の光を使う
#endif
  rlAmb = mix(rlAmb, mix(uSkyDn, uSkyUp, .5), far); rlBent = mix(rlBent, vec3(0., .42, 0.), far); if (far > .5) rlReg = 0.; rlAmb += vec3(.0125, .0150, .0205); // 明かりを全部消しても、うっすら見える
}
vec3 rlIrr(vec3 n){ float R = min(length(rlBent), .98); if (R < .001) return rlAmb; float q = .5 * (1. + dot(rlBent, n) / R), p = 1. + 2. * R, a = (1. - R) / (1. + R); return rlAmb * (a + (1. - a) * (p + 1.) * pow(max(q, 0.), p)); }
float rlLamp(int i, vec4 a, vec4 b, vec3 dw, float d){ float w = max(0., 1. - pow(d / b.w, 4.)), dn = -dw.y / d; return w * w / (d * d + b.z * b.z) * (a.y + a.z * smoothstep(b.x, b.y, dn) + a.w * smoothstep(.45, .8, -dn)); }
`;
const RL_BEVEL = `
{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vRB.xy), s1 = dFdy(vRB.xy);
if (vRB.z > .0005) {
  float br = min(.0045, min(vRB.z, vRB.w) * .55), px = length(vec2(length(s0), length(s1))); vec2 e = vRB.zw - abs(vRB.xy); float bw = max(br, px * .9); vec2 k = clamp(1. - e / bw, 0., 1.); roughnessFactor = max(roughnessFactor, .45 * max(k.x, k.y));
  float dt = s0.x * s1.y - s1.x * s0.y; if (abs(dt) > 1e-14 && k.x + k.y > 0.) { float sg = sign(dt); vec3 T = normalize((q0 * s1.y - q1 * s0.y) * sg), Bt = normalize((q1 * s0.x - q0 * s1.x) * sg); normal = normalize(normal + (T * sign(vRB.x) * k.x + Bt * sign(vRB.y) * k.y) * clamp(br / bw, 0., 1.)); }
} }
`;
const RL_NORMAL = `
#ifdef TANGENTSPACE_NORMALMAP
{ vec4 nT = texture2D(normalMap, vUv); vec3 mN = nT.xyz * 2. - 1.; mN.xy *= normalScale; normal = perturbNormal2Arb(-vViewPosition, normal, mN, faceDirection); roughnessFactor = clamp(roughnessFactor * mix(1., nT.a * 2., .75), .05, 1.); }
#endif
#ifdef RL_GRASS
{ float gv = sin(vRW.x * .31 + sin(vRW.z * .23) * 2.) * sin(vRW.z * .27 + sin(vRW.x * .19) * 2.); float g2 = sin(vRW.x * 1.13 + 2.) * sin(vRW.z * 1.31 + sin(vRW.x * .7)); diffuseColor.rgb *= 1. + .16 * gv + .09 * g2; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.05, .8), .5 + .5 * gv); }
#endif
`;
const RL_LIGHTS = `
GeometricContext geometry; geometry.position = -vViewPosition; geometry.normal = normal; geometry.viewDir = normalize(vViewPosition);
#ifdef CLEARCOAT
geometry.clearcoatNormal = clearcoatNormal;
#endif
IncidentLight directLight; vec3 rlN = inverseTransformDirection(geometry.normal, viewMatrix), rlG = inverseTransformDirection(geometryNormal, viewMatrix);
rlSample(vRW, rlG);
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
  PointLight pointLight; vec3 rlD; float rlDd, rlF;
  #if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
  PointLightShadow pointLightShadow;
  #endif
  #pragma unroll_loop_start
  for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
    pointLight = pointLights[ i ]; rlD = vRW - uLampP[ i ].xyz; rlDd = length(rlD) + 1e-4; rlF = 0.;
    if (uLampP[ i ].w > 0. && rlDd < uLampB[ i ].w && dot(rlD, rlG) < .02) {
      rlF = rlLamp(UNROLLED_LOOP_INDEX, uLampA[ i ], uLampB[ i ], rlD, rlDd) * uLampP[ i ].w; float gate = abs(uLampA[ i ].x - rlReg) < .5 ? 1. : 0.;
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
      pointLightShadow = pointLightShadows[ i ]; float shs = pointLightShadow.shadowRadius - 1.;
      if (receiveShadow && shs > 0.) gate = mix(gate, getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, 1.6, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ), shs);
      #endif
      rlF *= gate;
    }
    if (rlF > .0005) { directLight.direction = normalize(pointLight.position - geometry.position); directLight.color = pointLight.color * rlF; directLight.visible = true; RE_Direct( directLight, geometry, material, reflectedLight ); }
  }
  #pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  DirectionalLight directionalLight;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow directionalLightShadow;
  #endif
  #pragma unroll_loop_start
  for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
    directionalLight = directionalLights[ i ]; getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
    #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
    directionalLightShadow = directionalLightShadows[ i ];
    if (receiveShadow && dot(rlG, uSunW) > 0.) directLight.color *= getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
    #endif
    #ifndef RL_GLASS
    RE_Direct( directLight, geometry, material, reflectedLight );
    #endif
  }
  #pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
  vec3 iblIrradiance = vec3( 0.0 ); vec3 irradiance = rlIrr(rlN) * PI;
#endif
#if defined( RE_IndirectSpecular )
  vec3 radiance = vec3( 0.0 ); vec3 clearcoatRadiance = vec3( 0.0 );
#endif
#ifdef RL_CLOTH /* カーテン・電気スタンドのかさ：裏からの光が透ける */
  reflectedLight.directDiffuse += material.diffuseColor * (uSunL * max(0., -dot(rlG, uSunW)) * .10 + mix(uSkyDn, uSkyUp, .55) * .30) * RL_CLOTH;
#endif
#ifdef RL_LEAF
  reflectedLight.directDiffuse += material.diffuseColor * vec3(1.05, 1.15, .5) * uSunL * max(0., -dot(rlN, uSunW)) * .28 * smoothstep(-.6, 1.2, max(max(uVolBox.x - vRW.x, vRW.x - uVolBox.z), max(uVolBox.y - vRW.z, vRW.z - uVolBox.w)));
#endif
`;
const RL_MAPS = `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
{ float rg = material.specularRoughness; vec3 R = reflect(-geometry.viewDir, geometry.normal); R = normalize(mix(R, geometry.normal, rg * rg)); R = inverseTransformDirection(R, viewMatrix); float k = 1.;
  if (all(greaterThan(vRW, uEnvMin - .25)) && all(lessThan(vRW, uEnvMax + .25))) { vec3 iR = 1. / (R + vec3(equal(R, vec3(0.))) * 1e-5), m = max((uEnvMax - vRW) * iR, (uEnvMin - vRW) * iR); float t = max(0., min(min(m.x, m.y), m.z)); R = normalize(vRW + R * t - uEnvPos); }
  else k = clamp(dot(rlAmb, vec3(.25, .6, .15)) / max(uEnvK.x, 1e-4), 0., 3.);
  radiance += textureCubeUV(envMap, vec3(-R.x, R.yz), rg).rgb * uEnvK.y * k; }
#endif
`;
const RL_OUT = `
#ifdef RL_GLASS
{ float nv = abs(dot(normal, geometry.viewDir)), fr = .04 + .96 * pow(1. - nv, 5.); fr = min(1., fr * 1.8); float a = RL_GLASS; vec3 sp = radiance * fr + reflectedLight.directSpecular; outgoingLight = sp + diffuseColor.rgb * rlIrr(rlN) * a; diffuseColor.a = clamp(a + fr * .5, 0., 1.); }
#endif
gl_FragColor = vec4( min(outgoingLight, vec3(uClamp)), diffuseColor.a );
`;
function patchStd(sh) {
  for (const k in RU) sh.uniforms[k] = RU[k];
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RL_VPARS).replace('#include <fog_vertex>', '#include <fog_vertex>\n' + RL_VERT);
  if (this && this.defines && this.defines.RL_GRASS != null) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed *= 1. - smoothstep(8., 15., distance(cameraPosition, instanceMatrix[3].xyz)); // 遠くの細い草はちらつくので消す\n#endif');
  let f = sh.fragmentShader; const R = (a, b) => { if (!f.includes(a)) console.error('shader part missing', a); f = f.replace(a, () => b); };
  R('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + RL_FPARS); R('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + RL_BEVEL); R('#include <normal_fragment_maps>', RL_NORMAL);
  R('#include <lights_fragment_begin>', RL_LIGHTS); R('#include <lights_fragment_maps>', RL_MAPS); R('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', RL_OUT);
  R('#include <premultiplied_alpha_fragment>', '#if defined( PREMULTIPLIED_ALPHA ) && ! defined( RL_GLASS )\ngl_FragColor.rgb *= gl_FragColor.a;\n#endif');
  sh.fragmentShader = f;
}
/* 標準の素材をリアル画質用にする（ほかの画質の時は何もしない） */
function realize(m, o) {
  if (!W3.real || !m.isMeshStandardMaterial) return m; o = o || {};
  m.shadowSide = m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide; // 裏面で影を作ると部屋の角から光がもれる
  m.onBeforeCompile = patchStd; if (m.map && m.map.nrm) { m.normalMap = m.map.nrm; const k = o.nk == null ? 1 : o.nk; m.normalScale = new THREE.Vector2(k, k); }
  if (o.glass) { m.defines.RL_GLASS = o.glass.toFixed(2); m.premultipliedAlpha = true; m.transparent = true; m.depthWrite = false; m.userData.noShadow = true; }
  if (o.cloth) m.defines.RL_CLOTH = o.cloth.toFixed(2); if (o.leaf) m.defines.RL_LEAF = ''; if (o.grass) m.defines.RL_GRASS = '';
  return m;
}

/* =========================================================
   3D：家を組み立てる
   ========================================================= */
const W3 = {
  renderer: null, scene: null, cam: null, house: null, active: false, inited: false,
  colliders: [], inter: [], furn: [], doors: [], wins: [], lights: [], pool: [], floorRects: [], stairs: [], ray: [], rayNear: [], anim: [],
  hemi: null, amb: null, sun: null, time: 'day', clock: null, poolT: 0, nearT: 0, last: null,
  real: false, noReal: false, sky: null, sunDir: null, lampSlot: [], shDirty: false, casters: [], castMesh: [], trees: [], castMat: null, castDirty: false, envT: 1e9, pathBox: null,
};
const FLOOR_TEX = { wood: ['wood', 1, 1], tatami: ['tatami', 1, 1], tile: ['tile', 1, 1], stone: ['stone', 1, 1], deck: ['deck', 1, 1], carpet: ['carpet', 1, 1] };

function init3D() {
  if (W3.inited) return; W3.inited = true;
  const low = SET.quality === 'low';
  const r = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' });
  $('glWrap').appendChild(r.domElement); W3.renderer = r;
  W3.scene = new THREE.Scene();
  W3.cam = new THREE.PerspectiveCamera(72, 1, 0.08, 200); W3.cam.rotation.order = 'YXZ';
  W3.clock = new THREE.Clock(); W3.sunDir = new THREE.Vector3(0.5, 0.6, 0.4).normalize();
  window.addEventListener('resize', resize3D);
  r.domElement.addEventListener('webglcontextrestored', () => { if (W3.inited) setTimeout(() => applyQuality(true), 60); }); // スマホで裏に回した後などに描き直す
  bind3DInput(); setupGfx();
}
/* 画質に合わせて、光・影・素材の準備をする */
function setupGfx() {
  const r = W3.renderer, S = W3.scene, touch = isTouch(); for (const o of [W3.hemi, W3.amb, W3.sun, W3.sun && W3.sun.target, W3.sky, ...W3.pool]) if (o) { if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } S.remove(o); }
  W3.pool = []; W3.sky = null; W3.lampSlot = []; W3.real = false; r.shadowMap.enabled = false; S.onBeforeRender = () => {}; S.environment = null;
  if (SET.quality === 'real' && !W3.noReal && r.capabilities.isWebGL2) { r.toneMapping = THREE.NoToneMapping; r.outputEncoding = THREE.LinearEncoding; if (!PP.ok && !ppInit()) W3.noReal = true; W3.real = PP.ok; }
  r.setPixelRatio(gfxRatio()); r.outputEncoding = W3.real ? THREE.LinearEncoding : THREE.sRGBEncoding; r.toneMapping = W3.real ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  initTextures(); initGhostMats();
  W3.sun = new THREE.DirectionalLight(0xfff3e0, 0.75); S.add(W3.sun, W3.sun.target);
  if (W3.real) {
    const V4 = () => new THREE.Vector4(), V3 = () => new THREE.Vector3(); for (const k of ['uVolBox', 'uVolN']) RU[k].value = V4(); for (const k of ['uEnvPos', 'uEnvMin', 'uEnvMax', 'uSkyUp', 'uSkyDn', 'uSunW', 'uSunL']) RU[k].value = V3(); RU.uEnvK.value = new THREE.Vector2(1, 1); for (const k of ['uLampA', 'uLampB', 'uLampP']) RU[k].value = Array.from({ length: NLAMP }, V4);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; const sh = W3.sun.shadow; W3.sun.castShadow = true; sh.mapSize.set(touch ? 2048 : 4096, touch ? 2048 : 4096); sh.bias = -0.0003; sh.normalBias = 0.018; sh.autoUpdate = false; sh.needsUpdate = true;
    for (let i = 0; i < NLAMP; i++) { const p = new THREE.PointLight(0xffffff, 1, 14, 2); if (i < NLAMPSH) { p.castShadow = true; p.shadow.mapSize.set(touch ? 256 : 512, touch ? 256 : 512); p.shadow.camera.near = 0.08; p.shadow.camera.far = 11; p.shadow.bias = -0.0025; p.shadow.normalBias = 0.02; p.shadow.autoUpdate = false; p.shadow.needsUpdate = true; W3.lampSlot.push({ l: null, k: 0, dirty: true }); } S.add(p); W3.pool.push(p); }
    W3.castMat = [new THREE.MeshBasicMaterial({ shadowSide: THREE.FrontSide }), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })]; for (const l of [W3.sun, ...W3.pool.slice(0, NLAMPSH)]) castHook(l); S.onBeforeRender = () => { for (const m of W3.castMesh) m.visible = false; };
    buildSky(); envInit(); PP.snap = true;
  } else {
    W3.hemi = new THREE.HemisphereLight(0xddeeff, 0x8a7a60, 0.7); S.add(W3.hemi); W3.amb = new THREE.AmbientLight(0xffffff, 0.22); S.add(W3.amb); W3.sun.position.set(30, 50, 20);
    for (let i = 0; i < NLAMP; i++) { const p = new THREE.PointLight(0xfff0d8, 0, 8, 2); S.add(p); W3.pool.push(p); }
  }
}
const gfxRatio = () => Math.min(window.devicePixelRatio || 1, SET.quality === 'low' ? 1 : SET.quality === 'real' ? (isTouch() ? 1.75 : 1.5) : 1.75);
/* 画質を変えた時：素材を全部作り直す */
function applyQuality() {
  if (!W3.renderer) return; const on = W3.active; if (on && PL.mode !== 'walk') standUp();
  if (HB.ghost) { W3.scene.remove(HB.ghost); HB.ghost = null; HB.gkey = ''; } disposeHouse(); BK.ok = false; BK.job = null;
  for (const m of G3.mats.values()) m.dispose(); for (const g of G3.geos.values()) g.dispose(); for (const e of G3.texRT.values()) { e.a.dispose(); if (e.n) e.n.dispose(); } G3.mats.clear(); G3.geos.clear(); G3.texRT.clear(); G3.ready = false; if (G3.leaf) G3.leaf.forEach((m) => m.dispose()); if (G3.blade) G3.blade.dispose(); if (G3.blob) G3.blob.forEach((m) => m.dispose()); G3.leaf = G3.blade = G3.blob = null; MIR.mesh = null;
  ppFree(); PP.scale = 1; setupGfx(); if (on) { resize3D(); load3D(); }
}
function resize3D() {
  if (!W3.renderer) return; const w = window.innerWidth, h = window.innerHeight;
  W3.renderer.setSize(w, h); W3.cam.aspect = w / h; if (W3.real) ppSize(); W3.cam.updateProjectionMatrix();
}
function skyTex(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const TIMES = {
  day: { n: '☀ 昼', sky: ['#5aa9ec', '#d6ecff'], fog: 0xcfe6ff, hemi: 0.72, amb: 0.22, sun: 0.75, sunC: 0xfff3e0, li: 0.8,
    zen: [0.20, 0.42, 0.92], hor: [0.74, 0.88, 1.0], skyK: 1.15, sunL: [3.5, 3.1, 2.55], dir: [0.62, 0.62, 0.48], lamp: 0.75, expo: 0.50, eo: 1.02, expMax: 2.2, cl: [1.15, 1.17, 1.2, 0.85], st: 0 },
  evening: { n: '🌇 夕方', sky: ['#3b4a7a', '#f6a56b'], fog: 0xe9a57a, hemi: 0.42, amb: 0.16, sun: 0.5, sunC: 0xffa060, li: 1.1,
    zen: [0.17, 0.22, 0.44], hor: [0.95, 0.50, 0.27], skyK: 0.62, sunL: [2.7, 1.25, 0.48], dir: [-0.80, 0.27, 0.50], lamp: 0.95, expo: 0.50, eo: 0.50, expMax: 2.2, cl: [0.85, 0.48, 0.36, 0.9], st: 0.25 },
  night: { n: '🌙 夜', sky: ['#04060f', '#18213b'], fog: 0x0b1020, hemi: 0.07, amb: 0.05, sun: 0.1, sunC: 0x8fa8ff, li: 1.45,
    zen: [0.010, 0.016, 0.040], hor: [0.034, 0.045, 0.082], skyK: 0.55, sunL: [0.040, 0.052, 0.085], dir: [0.55, 0.65, 0.35], lamp: 1, expo: 0.46, eo: 0.115, expMax: 3.6, cl: [0.03, 0.036, 0.055, 0.8], st: 1 },
};
function applyTime() {
  const T = TIMES[W3.time]; const S = W3.scene;
  if (S.background && S.background.dispose) S.background.dispose();
  if (W3.real) {
    S.background = null; W3.sunDir.set(...T.dir).normalize(); const u = W3.sky.material.uniforms, up = [0, 0, 0], hz = [0, 0, 0]; skyRad(T, 0.42, up); skyRad(T, 0.03, hz); const g = [0.13, 0.17, 0.065].map((v, k) => v * (up[k] * 0.9 + T.sunL[k] * W3.sunDir.y));
    u.zen.value.set(...T.zen).multiplyScalar(T.skyK); u.hor.value.set(...T.hor).multiplyScalar(T.skyK); u.gnd.value.set(...hz).multiplyScalar(0.8); u.sd.value.copy(W3.sunDir); u.sc.value.set(...T.sunL); u.cl.value.set(...T.cl); u.st.value = T.st;
    S.fog = new THREE.Fog(0, 30, 150); S.fog.color.setRGB(hz[0] * 0.9, hz[1] * 0.9, hz[2] * 0.9); RU.uSkyUp.value.set(...up); RU.uSkyDn.value.set(...g); RU.uSunW.value.copy(W3.sunDir); RU.uSunL.value.set(...T.sunL);
    W3.sun.color.setRGB(...T.sunL); W3.sun.intensity = 1; fitSun(); W3.shDirty = true; $('btnTime').textContent = T.n; W3.envT = 0; bakeAgain(true); return;
  }
  S.background = skyTex(T.sky[0], T.sky[1]); S.fog = new THREE.Fog(T.fog, 35, 160);
  W3.hemi.intensity = T.hemi; W3.amb.intensity = T.amb; W3.sun.intensity = T.sun; W3.sun.color.setHex(T.sunC);
  if (W3.time === 'evening') W3.sun.position.set(-40, 12, 25); else W3.sun.position.set(30, 50, 20);
  $('btnTime').textContent = T.n;
  W3.poolT = 0;
}
/* 太陽の影を作る範囲を、家の大きさに合わせる */
function fitSun() {
  const b = W3.bounds; if (!b || !W3.real) return; const c = new THREE.Vector3((b.x0 + b.x1) / 2, b.y1 / 2, (b.z0 + b.z1) / 2), R = Math.min(32, Math.hypot(b.x1 - b.x0, b.z1 - b.z0, b.y1) / 2 + 2.2), s = W3.sun, k = s.shadow.camera; s.target.position.copy(c); s.position.copy(c).addScaledVector(W3.sunDir, 60); s.target.updateMatrixWorld(); s.updateMatrixWorld(); k.left = k.bottom = -R; k.right = k.top = R; k.near = 60 - R - 14; k.far = 60 + R + 8; k.updateProjectionMatrix();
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
    const pos = o.geometry.attributes.position, uv = o.geometry.attributes.uv, bv = o.geometry.attributes.bev;
    const rec = { o, faces: [], changed: false };
    for (let k = 0; k < 6; k++) {
      const loc = [0, 1, 2, 3].map((i) => new THREE.Vector3().fromBufferAttribute(pos, k * 4 + i));
      const w = loc.map((v) => v.clone().applyMatrix4(o.matrixWorld));
      const n = new THREE.Vector3().subVectors(w[2], w[0]).cross(new THREE.Vector3().subVectors(w[1], w[0])).normalize();
      const ax = Math.abs(n.x) > 0.9 ? 0 : Math.abs(n.y) > 0.9 ? 1 : 2, sg = n.getComponent(ax) > 0 ? 1 : -1, u = (ax + 1) % 3, v = (ax + 2) % 3;
      const us = w.map((q) => q.getComponent(u)), vs = w.map((q) => q.getComponent(v));
      const rect = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
      let pr = o.userData.zp || 0; if (ms && ms[k].userData.zfLow) pr -= 0.5;
      const f = { rec, k, ax, sg, u, v, off: w[0].getComponent(ax), rect, pr, order: order++, loc, uv: [0, 1, 2, 3].map((i) => [uv.getX(k * 4 + i), uv.getY(k * 4 + i)]), bev: bv ? [0, 1, 2].map((i) => [bv.getX(k * 4 + i), bv.getY(k * 4 + i), bv.getZ(k * 4 + i), bv.getW(k * 4 + i)]) : null, w, parts: [rect] };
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
  // ぴったりくっついた箱どうしの、見えない断面を取り除く（継ぎ目に線が出るのを防ぐ）
  for (const [key, list] of sets) {
    const planes = [new Map(), new Map()]; for (const f of key === root && occ ? list.concat(occ) : list) { const k = f.ax + '|' + Math.round(f.off * 1000), m = planes[f.sg > 0 ? 1 : 0]; if (!m.has(k)) m.set(k, []); m.get(k).push(f); }
    for (const s of [0, 1]) for (const [k, P] of planes[s]) { const i = k.indexOf('|') + 1, c = +k.slice(i), Q = [-1, 0, 1].flatMap((d) => planes[1 - s].get(k.slice(0, i) + (c + d)) || []); if (Q.length) for (const f of P) if (f.rec) for (const g of Q) { if (Math.abs(g.off - f.off) > 0.0006 || g.rec === f.rec || !f.parts.length) continue; const next = []; for (const r of f.parts) next.push(...subQuad(r, g.rect)); if (next.length !== 1 || next[0] !== f.parts[0]) { f.rec.changed = true; recs.add(f.rec); } f.parts = next; } }
    // ほかの箱の中に埋まっている部分も、見えないので作らない
    const bx = []; for (const f of list) if (f.k === 0) { const a = [0, 0, 0], b = [0, 0, 0]; for (const q of f.rec.faces) { if (q.sg > 0) b[q.ax] = q.off; else a[q.ax] = q.off; } bx.push({ rec: f.rec, a, b }); }
    for (const f of list) for (const g of bx) { if (g.rec === f.rec || f.off < g.a[f.ax] + ZF_GAP * 1.3 || f.off > g.b[f.ax] - ZF_GAP * 1.3 || !f.parts.length) continue; const R = [g.a[f.u], g.b[f.u], g.a[f.v], g.b[f.v]]; if (R[0] >= f.rect[1] || R[1] <= f.rect[0] || R[2] >= f.rect[3] || R[3] <= f.rect[2]) continue; const next = []; for (const r of f.parts) next.push(...subQuad(r, R)); if (next.length !== 1 || next[0] !== f.parts[0]) { f.rec.changed = true; recs.add(f.rec); } f.parts = next; }
  }
  for (const rec of recs) if (rec.changed) rebuildBox(rec);
}
/* 切り抜いた結果でメッシュの形を作り直す（模様の位置はそのまま） */
function rebuildBox(rec) {
  const o = rec.o, P = [], N = [], U = [], V = [], I = [], g = new THREE.BufferGeometry(), groups = [];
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
        const b = f.bev; if (b) V.push(b[0][0] + (b[1][0] - b[0][0]) * s + (b[2][0] - b[0][0]) * t, b[0][1] + (b[1][1] - b[0][1]) * s + (b[2][1] - b[0][1]) * t, b[0][2], b[0][3]);
      }
      I.push(n0, n0 + 2, n0 + 1, n0 + 2, n0 + 3, n0 + 1);
    }
    if (I.length > start) groups.push([start, I.length - start, f.k]);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (V.length) g.setAttribute('bev', new THREE.Float32BufferAttribute(V, 4)); g.setIndex(I);
  if (Array.isArray(o.material)) for (const gr of groups) g.addGroup(gr[0], gr[1], gr[2]);
  if (o.userData.ownGeo) o.geometry.dispose();
  g.userData.cut = true; o.geometry = g; o.userData.ownGeo = true;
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
  for (const k of ['colliders', 'inter', 'furn', 'doors', 'wins', 'lights', 'floorRects', 'stairs', 'ray', 'rayNear', 'anim', 'casters', 'castMesh', 'trees']) W3[k] = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let fi = 0; fi < plan.floorCount; fi++) for (const r of plan.floors[fi].rooms) { x0 = Math.min(x0, r.x); z0 = Math.min(z0, r.y); x1 = Math.max(x1, r.x + r.w); z1 = Math.max(z1, r.y + r.h); }
  if (!isFinite(x0)) { x0 = z0 = 0; x1 = z1 = 500; }
  const cx = cm((x0 + x1) / 2), cz = cm((z0 + z1) / 2);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat('#ffffff', { map: G3.tex.grass, r: 1, grass: 1, wuv: 1 })); gr.userData.ownGeo = true; gr.userData.noMerge = true; gr.receiveShadow = true; { const uv = gr.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 400, uv.getY(i) * 400); } W3.pathBox = null; W3.bounds = { x0: cm(x0), x1: cm(x1), z0: cm(z0), z1: cm(z1), y1: plan.floorCount * FHm + 0.3 };
  gr.rotation.x = -Math.PI / 2; gr.position.set(cx, cm(GL) - 0.002, cz); W3.house.add(gr); addRay(gr, 'ground', 0);
  const pathM = mat('#b7b0a3', { map: G3.tex.stone, r: 0.9, wuv: 1 });
  const ent = plan.floors[0].rooms.find((r) => r.type === 'entrance');
  if (ent) { const ed = plan.floors[0].doors.find((d) => doorEdge(d, ent) && !roomAt(0, d.o === 'h' ? d.x : d.x + (doorEdge(d, ent).inw > 0 ? -5 : 5), d.o === 'h' ? d.y + (doorEdge(d, ent).inw > 0 ? -5 : 5) : d.y)); if (ed) { const e = doorEdge(ed, ent); const out = -e.inw; const L = 400; const pb = ed.o === 'h' ? boxM(cm(ed.x - 70), cm(GL), cm(Math.min(ed.y, ed.y + out * L)), cm(ed.x + 70), cm(GL) + 0.02, cm(Math.max(ed.y, ed.y + out * L)), pathM) : boxM(cm(Math.min(ed.x, ed.x + out * L)), cm(GL), cm(ed.y - 70), cm(Math.max(ed.x, ed.x + out * L)), cm(GL) + 0.02, cm(ed.y + 70), pathM); const q = pb.geometry.parameters, c = pb.position; W3.pathBox = { x0: c.x - q.width / 2, x1: c.x + q.width / 2, z0: c.z - q.depth / 2, z1: c.z + q.depth / 2 }; } }
  const R = seeded(hashStr(String(x0 + x1 + z0 + z1)));
  for (let k = 0; k < 14; k++) {
    const a = R() * Math.PI * 2, rad = Math.max(x1 - x0, z1 - z0) / 200 + 4 + R() * 14;
    const tx = cx + Math.cos(a) * rad, tz = cz + Math.sin(a) * rad;
    if (tx > cm(x0) - 3 && tx < cm(x1) + 3 && tz > cm(z0) - 3 && tz < cm(z1) + 3) continue;
    const h = 2.5 + R() * 3; if (W3.real) { for (let j = 0; j < 9; j++) R(); addTree(tx, tz, h, k); W3.colliders.push({ x0: tx - 0.2, x1: tx + 0.2, z0: tz - 0.2, z1: tz + 0.2, y0: -1, y1: 9 }); continue; } const tr = new THREE.Mesh(gCyl(12, 16, h * 40, 8), mat('#6b4a2f', { r: 1 })); tr.position.set(tx, cm(GL) + cm(h * 20), tz); W3.house.add(tr);
    for (let j = 0; j < 3; j++) { const lf = new THREE.Mesh(gSph(90 + R() * 50, 10), mat(['#3f7a3a', '#4f8f45', '#2f6a35'][j], { r: 1 })); lf.position.set(tx + (R() - 0.5) * 0.8, cm(GL) + h * 0.45 + 0.6 + j * 0.55, tz + (R() - 0.5) * 0.8); W3.house.add(lf); }
    W3.colliders.push({ x0: tx - 0.2, x1: tx + 0.2, z0: tz - 0.2, z1: tz + 0.2, y0: -1, y1: 9 });
  }
  for (let fi = 0; fi < plan.floorCount; fi++) buildFloor3D(fi);
  fixHouseOverlaps();
  { const mv = new Set(W3.furn.map((e) => e.g)), sub = []; for (const e of W3.doors.concat(W3.wins)) for (const t of e.tw) { mv.add(t.o); sub.push(t.o); } mergeStatic(W3.house, mv, true); sub.forEach((o) => mergeStatic(o, mv)); castOf(W3.house, -1, null); }
  if (W3.real) { addGrass(W3.bounds); fitSun(); W3.shDirty = true; }
  for (const m of W3.ray) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.userData.c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); m.userData.r = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z, 1); }
  for (const l of W3.lights) l.pos = l.e.g.localToWorld(new THREE.Vector3(0, cm(l.data.y), cm(l.data.z || 0)));
  for (const e of W3.furn) if (e.f.t === 'switch') updateSwitchInd(e);
}
function buildFloor3D(fi) {
  const F = plan.floors[fi], base = fi * FH, by = cm(base);
  const slabSide = mat(fi === 0 ? '#bdb7ad' : '#ece8e1', { r: 0.9, map: G3.tex.concrete, wuv: 1 });
  // 床
  for (const q of floorRects(fi)) {
    const T = ROOM_TYPES[q.room.type]; const ft = FLOOR_TEX[T.floor] || FLOOR_TEX.wood;
    const ax0 = cm(q.x), az0 = cm(q.y), ax1 = cm(q.x + q.w), az1 = cm(q.y + q.h);
    const th = fi === 0 ? -GL : 25;
    boxM(ax0, by - cm(th) - (fi === 0 ? 0.04 : 0), az0, ax1, by - 0.004, az1, slabSide).userData.zp = 1;
    const fm = mat(q.room.fc, { map: G3.tex[ft[0]], r: W3.real ? (T.floor === 'tile' ? 0.55 : T.floor === 'wood' ? 0.62 : 0.95) : T.floor === 'tile' ? 0.35 : T.floor === 'wood' ? 0.55 : 0.85 });
    const top = new THREE.Mesh(floorQuad(ax0, az0, ax1, az1, by, ft[1], ft[2]), fm); top.userData.ownGeo = true; top.userData.zfQuad = true; W3.house.add(top);
    addRay(top, 'floor', fi);
    W3.floorRects.push({ x0: ax0, z0: az0, x1: ax1, z1: az1, y: by, fi, snd: T.floor || 'wood' });
  }
  // 天井
  const ceilM = mat('#fbfaf7', { r: 0.95, map: G3.tex.wall, wuv: 1 });
  for (const q of ceilRects(fi)) { const y = cm(base + CEIL_H); const c = new THREE.Mesh(floorQuad(cm(q.x), cm(q.y), cm(q.x + q.w), cm(q.y + q.h), y, 1, 1, true), ceilM); c.userData.ownGeo = true; c.userData.zfQuad = true; W3.house.add(c); addRay(c, 'ceil', fi); }
  // 屋根（上に部屋がないところ）
  const roofM = mat('#5d6268', { r: 0.8, map: G3.tex.concrete, wuv: 1 });
  for (const q of roofRects(fi)) boxM(cm(q.x) - 0.04, cm(base + FH) - 0.25, cm(q.y) - 0.04, cm(q.x + q.w) + 0.04, cm(base + FH) + 0.08, cm(q.y + q.h) + 0.04, roofM).userData.zp = 1;
  // 壁
  const extM = mat('#e7e1d6', { r: 0.92, map: G3.tex.stucco, wuv: 1 }), topM = mat('#d9d4cc', { r: 0.9, low: true }), railM = mat('#f4f4f2', { r: 0.6 }), bbM = mat('#7a5a3e', { r: 0.6, map: G3.tex.woodF });
  const { pieces } = computeWalls(fi);
  for (const p of pieces) {
    const t = p.kind === 'rail' ? 8 : WALL_T;
    const sideA = p.A ? mat(p.kind === 'rail' && isOpenT(p.A.type) ? '#f4f4f2' : p.A.wc, { r: 0.92, map: G3.tex.wall, wuv: 1 }) : (p.kind === 'rail' ? railM : extM);
    const sideB = p.B ? mat(p.kind === 'rail' && isOpenT(p.B.type) ? '#f4f4f2' : p.B.wc, { r: 0.92, map: G3.tex.wall, wuv: 1 }) : (p.kind === 'rail' ? railM : extM);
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
      bb.userData.zp = -0.5; // 端が外壁の面と重なる所は外壁を優先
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
  { const ud = g.userData, mv = new Set(); for (const t of ud.tw || []) mv.add(t.o); if (ud.hands) for (const k in ud.hands) mv.add(ud.hands[k]); for (const k of ['drum', 'water', 'swirl', 'mirror']) if (ud[k]) mv.add(ud[k]); if (ud.screen) mv.add(ud.screen.mesh);
    mergeStatic(g, mv, true); mv.forEach((o) => { if (!o.isMesh) mergeStatic(o, mv, true); else shFlag(o); o.traverse((m) => { if (m.isMesh) shFlag(m); }); }); if (ud.light) g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); contactShadow(fi, f, g); castOf(g, fi, e); }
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
  if (g.userData.light) { const L = { e, data: g.userData.light, on: true, pos: g.localToWorld(new THREE.Vector3(0, cm(g.userData.light.y), cm(g.userData.light.z || 0))) }; e.light = L; W3.lights.push(L); if (W3.real) setLight(L, true); }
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
  if (MIR.mesh && MIR.mesh === e.ud.mirror) MIR.mesh = null; W3.shDirty = true; for (const s of W3.lampSlot) if (s.l && s.l.e === e) { s.l = null; s.k = 0; } W3.casters = W3.casters.filter((c) => c.owner !== e); W3.castDirty = W3.real; if (e.light) bakeAgain();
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
function setLight(L, on) { L.on = on; for (const [m, ei] of L.data.mats) m.emissiveIntensity = on ? (W3.real ? ei * 2.6 : ei) : 0; W3.poolT = 0; clearTimeout(W3.lightT); if (W3.real && BK.ok) W3.lightT = setTimeout(() => bakeAgain(), 0); }
function updateSwitchInd(e) { if (e.ud.ind) e.ud.ind.emissiveIntensity = switchAnyOn(e) ? 0.15 : 1.2; }

/* ---------- 空・木・芝生（リアル画質） ---------- */
function buildSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { zen: { value: new THREE.Vector3() }, hor: { value: new THREE.Vector3() }, gnd: { value: new THREE.Vector3() }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Vector3() }, cl: { value: new THREE.Vector4() }, st: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; varying vec3 d; uniform vec3 zen, hor, gnd, sd, sc; uniform vec4 cl; uniform float st;
float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float N(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(H(i), H(i + vec2(1., 0.)), f.x), mix(H(i + vec2(0., 1.)), H(i + 1.), f.x), f.y); }
float F(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * N(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
void main(){ vec3 r = normalize(d); float y = max(r.y, 0.), h = pow(1. - y, 3.2), s = max(dot(r, sd), 0.); vec3 c = mix(zen, hor, h) + sc * (pow(s, 6.) * .035 + pow(s, 48.) * .10 + pow(s, 900.) * 1.2);
  if (st < .5) c += sc * smoothstep(.99985, .99993, s) * 30.; else { c += vec3(1.1, 1.05, .9) * smoothstep(.99955, .9997, s) * (.75 + .25 * N(r.xy * 90.)); vec3 a = abs(r); vec2 q = (a.x > a.z ? r.zy : r.xy) / max(a.x, a.z) * 150.; if (r.y > .7) q = r.xz / r.y * 150.; vec2 i = floor(q), f = fract(q) - .5; float n = H(i + 7.); c += step(.975, n) * smoothstep(.16, .0, length(f - (vec2(H(i), H(i + 3.)) - .5) * .5)) * (n - .97) * 26. * st * (1. - h); }
  if (r.y > .015) { vec2 q = r.xz / (r.y + .12) * 1.15 + 3.7; float n = F(q), n2 = F(q + sd.xz * .22), k = smoothstep(.50, .78, n) * smoothstep(.015, .16, r.y) * cl.w; vec3 lit = cl.rgb * (1.05 - .75 * smoothstep(.45, .85, n2)) + sc * pow(s, 10.) * .10; c = mix(c, lit, k * .9); }
  c = mix(c, gnd, smoothstep(.0, -.04, r.y)); gl_FragColor = vec4(min(c, vec3(24.)), 1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), m); s.frustumCulled = false; s.renderOrder = -1000; W3.scene.add(s); W3.sky = s;
}
/* 葉っぱのかたまりの絵 */
function leafTex() {
  const R = seeded(77), t = canvasTex(256, 256, (x) => { x.clearRect(0, 0, 256, 256); for (let k = 0; k < 330; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * 114, cx = 128 + Math.cos(a) * r, cy = 128 + Math.sin(a) * r, l = 7 + R() * 6, v = 120 + R() * 120; x.save(); x.translate(cx, cy); x.rotate(a + (R() - 0.5) * 2.4); x.fillStyle = `rgb(${v * 0.92 | 0},${v | 0},${v * 0.72 | 0})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -l * 0.62, l, 0); x.quadraticCurveTo(0, l * 0.62, -l, 0); x.fill(); x.strokeStyle = 'rgba(255,255,230,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l * 0.8, 0); x.stroke(); x.restore(); } });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/* 木：幹と枝＋葉の板を球のように散らす（高さ1mあたりで作って大きさを変えて使う） */
function treeGeo(seed) {
  return geoKey('tree' + seed, () => {
    const R = seeded(900 + seed * 31), P = [], N = [], U = [], C = [], I = [], P2 = [], N2 = [], U2 = [], I2 = [], up = new THREE.Vector3(0, 1, 0), tips = [];
    const limb = (a, b, r0, r1) => { const s = 7, d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), n0 = P2.length / 3; for (let e = 0; e < 2; e++) for (let k = 0; k <= s; k++) { const t = k / s * 6.2832, n = new THREE.Vector3(Math.cos(t), 0, Math.sin(t)).applyQuaternion(q), p = (e ? b : a).clone().addScaledVector(n, e ? r1 : r0); P2.push(p.x, p.y, p.z); N2.push(n.x, n.y, n.z); U2.push(k / s * 0.5, (e ? d.length() : 0)); } for (let k = 0; k < s; k++) I2.push(n0 + k, n0 + s + 1 + k, n0 + k + 1, n0 + k + 1, n0 + s + 1 + k, n0 + s + 2 + k); };
    const v = (x, y, z) => new THREE.Vector3(x, y, z); let p = v(0, -0.02, 0); const top = []; for (let k = 0; k < 4; k++) { const q = v(p.x + (R() - 0.5) * 0.07, [0.30, 0.46, 0.57, 0.67][k], p.z + (R() - 0.5) * 0.07); limb(p, q, 0.030 - k * 0.005, 0.025 - k * 0.005); p = q; top.push(q); }
    for (let k = 0; k < 9; k++) { const a = k * 2.4 + R(), s = top[1 + k % 3], l = 0.17 + R() * 0.12, e = v(s.x + Math.cos(a) * l, s.y + 0.09 + R() * 0.2, s.z + Math.sin(a) * l); limb(s, e, 0.013, 0.004); tips.push(e); } tips.push(v(p.x, p.y + 0.12, p.z), v(p.x + 0.1, p.y + 0.2, p.z), v(p.x - 0.08, p.y + 0.18, p.z + 0.08));
    const cen = v(0, 0.74, 0); for (const t of tips) for (let k = 0; k < 26; k++) { const a = R() * 6.283, y = R() * 2 - 1, r = 0.15 * Math.cbrt(R()), c = v(t.x + Math.cos(a) * Math.sqrt(1 - y * y) * r, t.y + y * r * 0.85, t.z + Math.sin(a) * Math.sqrt(1 - y * y) * r), s = 0.066 + R() * 0.036, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.283, R() * 6.283, R() * 6.283)), n = c.clone().sub(cen).normalize(), n0 = P.length / 3, sh = clamp(0.45 + c.distanceTo(cen) * 1.7 + (c.y - 0.68) * 0.35, 0.35, 1.1); n.y += 0.25; n.normalize(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const w = v(x * s, 0, z * s).applyQuaternion(q).add(c); P.push(w.x, w.y, w.z); N.push(n.x, n.y, n.z); U.push((x + 1) / 2, (z + 1) / 2); C.push(sh, sh, sh); } I.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3); }
    const mk = (p, n, u, i, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); g.computeBoundingSphere(); return g; };
    const g = mk(P, N, U, I, C); g.userData = { trunk: mk(P2, N2, U2, I2) }; return g;
  });
}
function addTree(x, z, h, k) {
  if (!G3.leaf) { const t = leafTex(); G3.leaf = ['#4f7f37', '#6b9440', '#3f7038'].map((c) => { const m = realize(new THREE.MeshStandardMaterial({ color: lc(c), map: t, roughness: 0.75, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), { leaf: 1 }); return m; }); G3.leafD = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide }); }
  const g = treeGeo(k % 3), s = h * 0.95 + 1.0, tr = new THREE.Mesh(g.userData.trunk, mat('#8a6a4c', { map: G3.tex.bark, r: 1 })), lf = new THREE.Mesh(g, G3.leaf[(k * 7) % 3]); for (const o of [tr, lf]) { o.position.set(x, cm(GL), z); o.scale.setScalar(s * (o === tr ? 1 : 1)); o.rotation.y = k * 1.7; o.castShadow = o.receiveShadow = true; o.userData.noMerge = true; W3.house.add(o); W3.trees.push(o); } lf.customDepthMaterial = G3.leafD;
}
function addGrass(b) {
  const touch = isTouch(), n = touch ? 5000 : 15000, R = seeded(4242), g = geoKey('tuft', () => { const P = [], N = [], C = [], I = [], r = seeded(9); for (let k = 0; k < 6; k++) { const a = r() * 6.283, d = r() * 0.05, h = 0.05 + r() * 0.065, w = 0.0045, lx = Math.cos(a) * h * 0.55, lz = Math.sin(a) * h * 0.55, x = Math.cos(a * 3) * d, z = Math.sin(a * 3) * d, px = -Math.sin(a) * w, pz = Math.cos(a) * w, i = P.length / 3; P.push(x - px, 0, z - pz, x + px, 0, z + pz, x + lx * 0.35 - px * 0.8, h * 0.6, z + lz * 0.35 - pz * 0.8, x + lx * 0.35 + px * 0.8, h * 0.6, z + lz * 0.35 + pz * 0.8, x + lx, h, z + lz); for (const s of [0.45, 0.45, 0.85, 0.85, 1.15]) { C.push(s, s, s * 0.9); N.push(0, 1, 0); } I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); q.setIndex(I); return q; });
  if (!G3.blade) G3.blade = realize(new THREE.MeshStandardMaterial({ color: lc('#8a9d57'), roughness: 0.85, side: THREE.DoubleSide, vertexColors: true }), { grass: 1 });
  const im = new THREE.InstancedMesh(g, G3.blade, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), ex = touch ? 5 : 8; let k = 0;
  for (let t = 0; t < n * 3 && k < n; t++) { const x = b.x0 - ex + R() * (b.x1 - b.x0 + ex * 2), z = b.z0 - ex + R() * (b.z1 - b.z0 + ex * 2); if (roomAt(0, x * 100, z * 100) || W3.pathBox && x > W3.pathBox.x0 - 0.06 && x < W3.pathBox.x1 + 0.06 && z > W3.pathBox.z0 - 0.06 && z < W3.pathBox.z1 + 0.06) continue; if (roomAt(0, x * 100 + 9, z * 100) || roomAt(0, x * 100 - 9, z * 100) || roomAt(0, x * 100, z * 100 + 9) || roomAt(0, x * 100, z * 100 - 9)) continue; const v = 0.5 + R() * 0.6; q.setFromAxisAngle(up, R() * 6.283); m.compose(p.set(x, cm(GL) - 0.004, z), q, s.set(v, v, v)); im.setMatrixAt(k++, m); }
  im.count = k; im.frustumCulled = false; im.receiveShadow = true; im.userData.noMerge = true; im.userData.inst = true; W3.house.add(im);
}
/* 家具の足元のやわらかい影 */
function contactShadow(fi, f, g) {
  const D = FURN[f.t]; if (!W3.real || D.p !== 'floor' || D.rug || f.e > 1 || f.t === 'curtain') return; const open = ['dtable', 'ltable', 'zataku', 'desk', 'dchair', 'ochair', 'stool', 'floorlamp'].includes(f.t), W = cm(D.w), H = cm(D.d), b = open ? 0.24 : 0.17, i = Math.min(open ? 0.22 : 0.09, W / 2 - 0.01, H / 2 - 0.01);
  if (!G3.blob) { const t = canvasTex(64, 64, (x) => { const d = x.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let k = 0; k < 64; k++) { const s = (v) => { const q = 1 - Math.abs(v - 31.5) / 31.5; return sstep(0, 1, q); }; const a = s(k) * s(y); d.data[(y * 64 + k) * 4 + 3] = 255 * a; } x.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; G3.blob = [0.62, 0.40].map((o) => { const m = new THREE.MeshBasicMaterial({ color: 0x000000, map: t, transparent: true, opacity: o, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.userData.noShadow = true; return m; }); }
  const rug = plan.floors[fi].furn.some((o) => FURN[o.t].rug && rectsOverlap(furnRect(o), furnRect(f), 1)), xs = [-W / 2 - b, -W / 2 + i, W / 2 - i, W / 2 + b], zs = [-H / 2 - b, -H / 2 + i, H / 2 - i, H / 2 + b], u = [0, 0.5, 0.5, 1], P = [], U = [], N = [], I = []; for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x++) { P.push(xs[x], 0, zs[z]); U.push(u[x], u[z]); N.push(0, 1, 0); } for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) { const a = z * 4 + x; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I);
  const m = new THREE.Mesh(q, G3.blob[open ? 1 : 0]); m.position.y = rug ? 0.0165 : 0.004; m.userData.ownGeo = true; m.userData.noMerge = true; m.renderOrder = -5; g.add(m);
}

/* ---------- 動かないパーツを素材ごとに1つにまとめる（軽くするため） ---------- */
const _v3a = window.THREE ? new THREE.Vector3() : null, _v3b = window.THREE ? new THREE.Vector3() : null, _v3c = window.THREE ? new THREE.Vector3() : null, _m4 = window.THREE ? new THREE.Matrix4() : null, _m3 = window.THREE ? new THREE.Matrix3() : null, _fr = window.THREE ? new THREE.Frustum() : null;
/* となりの面の角が辺の途中に当たる所は、辺をそこで区切る（継ぎ目から光の点がもれるのを防ぐ） */
function fixSeams(gs, boxOnly) {
  const Q = 2e4, L = [new Map(), new Map(), new Map()], q = (v) => Math.round(v * Q), key = (a, b) => a * 4194304 + b;
  for (const g of gs) { const p = g.attributes.position.array, bv = g.attributes.bev.array; for (let i = 0; i < p.length; i += 3) { if (boxOnly && !bv[i / 3 * 4 + 2]) continue; const c = [q(p[i]), q(p[i + 1]), q(p[i + 2])]; for (let k = 0; k < 3; k++) { p[i + k] = c[k] / Q; const K = key(c[(k + 1) % 3], c[(k + 2) % 3]); let s = L[k].get(K); if (!s) L[k].set(K, s = new Set()); s.add(c[k]); } } }
  for (const m of L) for (const [k, s] of m) { if (s.size < 3) m.delete(k); else m.set(k, [...s].sort((a, b) => a - b)); }
  for (const g of gs) {
    const A = ['position', 'normal', 'uv', 'bev'].map((n) => { const a = g.attributes[n]; return { n, sz: a.itemSize, v: Array.from(a.array) }; }), P = A[0].v, BV = A[3].v, ix = g.index.array, I = []; let hit = false;
    const lerp = (a, b, t) => { const n = P.length / 3; for (const o of A) for (let k = 0; k < o.sz; k++) o.v.push(o.v[a * o.sz + k] + (o.v[b * o.sz + k] - o.v[a * o.sz + k]) * t); return n; };
    for (let i = 0; i < ix.length; i += 3) {
      const T = [ix[i], ix[i + 1], ix[i + 2]], poly = []; if (boxOnly && !BV[T[0] * 4 + 2]) { I.push(...T); continue; } for (let e = 0; e < 3; e++) {
        const a = T[e], b = T[(e + 1) % 3]; poly.push(a); const ca = [0, 1, 2].map((k) => q(P[a * 3 + k])), cb = [0, 1, 2].map((k) => q(P[b * 3 + k])), df = [0, 1, 2].filter((k) => ca[k] !== cb[k]); if (df.length !== 1) continue;
        const k = df[0], s = L[k].get(key(ca[(k + 1) % 3], ca[(k + 2) % 3])); if (!s) continue; const lo = Math.min(ca[k], cb[k]), hi = Math.max(ca[k], cb[k]), mid = s.filter((v) => v > lo && v < hi); if (ca[k] > cb[k]) mid.reverse(); for (const v of mid) { const n = lerp(a, b, (v - ca[k]) / (cb[k] - ca[k])); P[n * 3 + k] = v / Q; poly.push(n); }
      }
      if (poly.length === 3) { I.push(...T); continue; } hit = true; const m = lerp(lerp(T[0], T[1], 0.5), T[2], 1 / 3); for (let k = 0; k < poly.length; k++) I.push(poly[k], poly[(k + 1) % poly.length], m);
    }
    if (hit) { for (const o of A) g.setAttribute(o.n, new THREE.Float32BufferAttribute(o.v, o.sz)); g.setIndex(I); }
  }
}
function mergeStatic(root, moving, seams) {
  root.updateMatrixWorld(true); const by = new Map(), gone = [], inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const add = (o, m, s, n) => { let a = by.get(m); if (!a) by.set(m, a = []); a.push([o, s, n]); };
  (function walk(o) { for (const c of o.children) { if (moving.has(c)) continue; walk(c); if (!c.isMesh || c.userData.noMerge || c.isInstancedMesh) continue; const g = c.geometry, cnt = g.index ? g.index.count : g.attributes.position.count; if (Array.isArray(c.material)) { for (const r of g.groups) add(c, c.material[r.materialIndex], r.start, r.count); } else add(c, c.material, 0, cnt); gone.push(c); } })(root);
  const made = []; for (const [m, list] of by) {
    let n = 0; for (const [, , c] of list) n += c; if (!n) continue; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), Bv = new Float32Array(n * 4), map = new Map(), I = []; let k = 0; const wuv = m.userData.wuv;
    for (const [o, s, c] of list) {
      const g = o.geometry, p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, bv = g.attributes.bev, ix = g.index; _m4.multiplyMatrices(inv, o.matrixWorld); _m3.getNormalMatrix(_m4); map.clear();
      for (let i = s; i < s + c; i++) { const v = ix ? ix.getX(i) : i; let q = map.get(v); if (q == null) { q = k++; map.set(v, q); _v3a.fromBufferAttribute(p, v).applyMatrix4(_m4); _v3b.fromBufferAttribute(nn, v).applyMatrix3(_m3).normalize(); P[q * 3] = _v3a.x; P[q * 3 + 1] = _v3a.y; P[q * 3 + 2] = _v3a.z; N[q * 3] = _v3b.x; N[q * 3 + 1] = _v3b.y; N[q * 3 + 2] = _v3b.z;
        if (wuv) { const ay = Math.abs(_v3b.y) > 0.6, ax = Math.abs(_v3b.x) > 0.6; U[q * 2] = ay || !ax ? _v3a.x : _v3a.z; U[q * 2 + 1] = ay ? -_v3a.z : _v3a.y; } else if (uv) { U[q * 2] = uv.getX(v); U[q * 2 + 1] = uv.getY(v); } if (bv && !wuv) { Bv[q * 4] = bv.getX(v); Bv[q * 4 + 1] = bv.getY(v); Bv[q * 4 + 2] = bv.getZ(v); Bv[q * 4 + 3] = bv.getW(v); } } I.push(q); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, k * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.slice(0, k * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U.slice(0, k * 2), 2)); g.setAttribute('bev', new THREE.BufferAttribute(Bv.slice(0, k * 4), 4)); g.setIndex(I);
    const me = new THREE.Mesh(g, m); me.userData.ownGeo = true; me.userData.merged = true; shFlag(me); root.add(me); made.push(g);
  }
  if (seams && (root === W3.house || gone.some((o) => o.geometry.userData.cut))) fixSeams(made, root !== W3.house);
  for (const o of gone) { if (moving.has(root)) o.visible = false; else if (o.parent) o.parent.remove(o); } // 元のパーツは、視線の当たり判定にだけ使う
}
/* 影だけに使う、全部まとめた形（影を作り直す時の描画回数を減らす） */
function castOf(root, fi, owner) {
  if (!W3.real) return; root.updateMatrixWorld(true); const im = _m4.copy(W3.house.matrixWorld).invert().multiply(root.matrixWorld).clone();
  for (const ds of [false, true]) { const P = [], I = []; for (const o of root.children) { if (!o.userData.merged || !o.castShadow || (o.material.side === THREE.DoubleSide) !== ds) continue; const p = o.geometry.attributes.position, ix = o.geometry.index.array, n0 = P.length / 3; for (let i = 0; i < p.count; i++) { _v3a.fromBufferAttribute(p, i).applyMatrix4(im); P.push(_v3a.x, _v3a.y, _v3a.z); } for (let i = 0; i < ix.length; i++) I.push(ix[i] + n0); } if (I.length) W3.casters.push({ fi: owner ? fi + '_' + ((roomAt(fi, owner.f.x, owner.f.y) || {}).id || '') : fi, owner, ds, P: new Float32Array(P), I }); }
  for (const o of root.children) if (o.userData.merged) o.castShadow = false; W3.castDirty = true;
}
function buildCasters() {
  W3.castDirty = false; for (const m of W3.castMesh) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); } W3.castMesh = []; const by = new Map(); for (const c of W3.casters) { const k = c.fi + '|' + c.ds; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
  for (const L of by.values()) { let n = 0, q = 0, a = 0, b = 0; for (const c of L) { n += c.P.length; q += c.I.length; } const P = new Float32Array(n), I = new Uint32Array(q); for (const c of L) { P.set(c.P, a); for (let i = 0; i < c.I.length; i++) I[b + i] = c.I[i] + a / 3; a += c.P.length; b += c.I.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(g, L[0].ds ? W3.castMat[1] : W3.castMat[0]); m.castShadow = true; m.visible = false; m.userData.ownGeo = true; m.userData.noMerge = true; W3.house.add(m); W3.castMesh.push(m); }
}
/* 影を作る瞬間だけ表示する（ふつうの描画には出さない） */
function castHook(light) { const s = light.shadow, f = s.updateMatrices; s.updateMatrices = function (...a) { for (const m of W3.castMesh) m.visible = true; for (const o of W3.trees) o.castShadow = light === W3.sun; return f.apply(this, a); }; }
function shFlag(o) { const m = Array.isArray(o.material) ? o.material[0] : o.material; o.receiveShadow = true; o.castShadow = !(m.transparent || m.userData.noShadow || m.isMeshBasicMaterial || (m.emissive && m.emissiveIntensity > 0 && m.emissive.r + m.emissive.g + m.emissive.b > 0.6)); }

/* =========================================================
   3D：描画の流れと仕上げ（リアル画質）
   明るさの幅を保ったまま描く → すき間の影 → 光のにじみ → 目の慣れ・色の仕上げ
   ========================================================= */
const PP = { ok: false, scale: 1, w: 0, h: 0, exp: 1, expT: 1, ft: 16, slow: 0, fast: 0 };
const PV = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const psm = (u, f, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: PV, fragmentShader: 'precision highp float; varying vec2 v;\n' + f, depthTest: false, depthWrite: false }, o || {}));
function hrt(w, h, o) { return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), Object.assign({ type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false }, o || {})); }
function mainRT(w, h, ms) {
  const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false }, t = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o);
  if (ms) t.samples = 4; t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.depthTexture.format = THREE.DepthFormat; return t;
}
/* この端末で正しく描けるか、小さい絵で確かめる（だめなら別の方法にする） */
function ppTest(ms) {
  const r = W3.renderer; let a, b; const old = r.getRenderTarget();
  try {
    a = mainRT(8, 8, ms); b = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false }); const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(60, 1, 0.5, 4), pm = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5) })); pm.position.z = -2; s.add(pm); c.updateMatrixWorld();
    r.setRenderTarget(a); r.clear(); r.render(s, c); const m = psm({ t: { value: a.texture }, d: { value: a.depthTexture } }, 'uniform sampler2D t, d; void main(){ float z = texture2D(d, v).x; gl_FragColor = vec4(texture2D(t, v).r * .25, 2. / (4. - z * 3.5) * .25, 0., 1.); }');
    fsq(m, b); const px = new Uint8Array(4); r.readRenderTargetPixels(b, 4, 4, 1, 1, px); m.dispose(); pm.geometry.dispose(); pm.material.dispose(); return Math.abs(px[0] - 96) < 6 && Math.abs(px[1] - 127) < 6;
  } catch (e) { return false; } finally { r.setRenderTarget(old); if (a) { a.depthTexture.dispose(); a.dispose(); } if (b) b.dispose(); }
}
const AO_GLSL = `
uniform sampler2D tD; uniform vec4 uP; uniform vec2 uR;
float vz(vec2 u){ return uP.z * uP.w / (uP.w - texture2D(tD, u).x * (uP.w - uP.z)); }
vec3 vp(vec2 u){ float z = vz(u); return vec3((u * 2. - 1.) * uP.xy * z, -z); }
`;
function ppInit() {
  { const g = W3.renderer.getContext(); for (const e of ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_half_float_linear', 'OES_texture_float_linear']) g.getExtension(e); } // iPhoneでは先に有効にしておく
  const touch = isTouch(), T = (o) => { const u = {}; for (const k in o) u[k] = { value: o[k] }; return u; };
  PP.ms = ppTest(true); if (!PP.ms && !ppTest(false)) return false;
  PP.ao = psm(T({ tD: null, uP: new THREE.Vector4(), uR: new THREE.Vector2() }), AO_GLSL + `
void main(){ float z = vz(v); if (z > 45.) { gl_FragColor = vec4(1.); return; } vec3 P = vp(v); vec2 e = 1. / uR;
  vec3 r = vp(v + vec2(e.x, 0.)) - P, l = P - vp(v - vec2(e.x, 0.)), t = vp(v + vec2(0., e.y)) - P, b = P - vp(v - vec2(0., e.y)); vec3 dx = abs(r.z) < abs(l.z) ? r : l, dy = abs(t.z) < abs(b.z) ? t : b; vec3 N = normalize(cross(dx, dy));
  float R = .55, ru = clamp(R / (z * uP.y * 2.), 4. / uR.y, .30), nz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), s = 0.; const float K = ${touch ? '9.' : '14.'};
  for (float i = 0.; i < K; i += 1.) { float a = (i + nz) * 2.39996, q = (i + .3 + nz * .7) / K; q = pow(q, 1.35); vec2 o = vec2(cos(a), sin(a)) * ru * q; o.x *= uR.y / uR.x; vec3 V = vp(v + o) - P; float d = dot(V, V); s += max(0., dot(V, N) - .004 - .0022 * z) / (d + .0035) * max(0., 1. - d / (R * R * 1.6)) * mix(.35, 1., q); }
  float ao = pow(clamp(1. - s * .26 / K * ${touch ? '1.0' : '1.0'} * 1.55, 0., 1.), 1.35), dz = clamp(z / 50., 0., 1.) * 255.; gl_FragColor = vec4(ao, floor(dz) / 255., fract(dz), 1.); }`);
  PP.blur = psm(T({ t: null, d: new THREE.Vector2() }), `uniform sampler2D t; uniform vec2 d; float dz(vec4 c){ return (c.g * 255. + c.b) / 255. * 50.; }
void main(){ vec4 c = texture2D(t, v); float z = dz(c), s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 q = texture2D(t, v + d * float(i)); float k = max(0., 1. - abs(dz(q) - z) / (.05 + z * .025)) * (1. - abs(float(i)) * .16); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.gb, 1.); }`);
  PP.down = psm(T({ t: null, e: new THREE.Vector2(), k: 0 }), `uniform sampler2D t; uniform vec2 e; uniform float k; vec3 S(float x, float y){ return min(texture2D(t, v + e * vec2(x, y)).rgb, vec3(14.)); }
void main(){ vec3 a = S(-1., -1.), b = S(1., -1.), c = S(-1., 1.), d = S(1., 1.), m = S(0., 0.); vec3 o = (a + b + c + d) * .125 + m * .125 + (S(-2., 0.) + S(2., 0.) + S(0., -2.) + S(0., 2.)) * .0625 + (S(-2., -2.) + S(2., -2.) + S(-2., 2.) + S(2., 2.)) * .03125; if (k > 0.) { float l = max(o.r, max(o.g, o.b)); o *= smoothstep(.55 / k, 2.6 / k, l); } gl_FragColor = vec4(o, 1.); }`);
  PP.up = psm(T({ t: null, e: new THREE.Vector2() }), 'uniform sampler2D t; uniform vec2 e; void main(){ vec3 o = texture2D(t, v).rgb * .25; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 q = vec2(cos(a), sin(a)); o += texture2D(t, v + e * q).rgb * .125 + texture2D(t, v + e * vec2(q.x - q.y, q.x + q.y)).rgb * .0625; } gl_FragColor = vec4(o, 1.); }', { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  PP.fin = psm(T({ tC: null, tA: null, tB: null, tD: null, uP: new THREE.Vector4(), uR: new THREE.Vector2(), uA: new THREE.Vector2(), uX: 1, uT: 0, uB: 0.2, uW: new THREE.Vector3(1, 1, 1) }), AO_GLSL + `
uniform sampler2D tC, tA, tB; uniform vec2 uA; uniform vec3 uW; uniform float uX, uT, uB; float dz(vec4 c){ return (c.g * 255. + c.b) / 255. * 50.; }
vec3 aces(vec3 c){ const mat3 A = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777), B = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); c = A * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(B * c, 0., 1.); }
float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){ vec3 c = texture2D(tC, v).rgb; float z = vz(v), s = 0., w = 1e-4; vec2 h = 1. / uA, g = v * uA - .5, f = fract(g), b0 = (floor(g) + .5) * h;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec4 q = texture2D(tA, b0 + vec2(float(i), float(j)) * h); float k = (i == 0 ? 1. - f.x : f.x) * (j == 0 ? 1. - f.y : f.y) / (.02 + abs(dz(q) - z) / (1. + z * .2)); s += q.r * k; w += k; }
  float ao = z > 44. ? 1. : s / w, l = dot(c, vec3(.25, .6, .15)) * uX; ao = mix(ao, 1., smoothstep(1.6, 5., l) * .7); c *= mix(vec3(ao), pow(vec3(max(ao, .001)), vec3(.88, .97, 1.05)), .7);
  c = (c + texture2D(tB, v).rgb * uB) * uX * uW; vec2 q = v - .5; c *= 1. - dot(q, q) * .34; c = aces(c / .6); float y = dot(c, vec3(.2126, .7152, .0722)); c = clamp(mix(vec3(y), c, 1.06), 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (H(gl_FragCoord.xy + uT) + H(gl_FragCoord.xy + uT + 37.) - 1.) * .9 / 255.; gl_FragColor = vec4(c, 1.); }`);
  PP.fxaa = psm(T({ t: null, e: new THREE.Vector2() }), `uniform sampler2D t; uniform vec2 e; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
void main(){ vec3 m = texture2D(t, v).rgb; float a = L(texture2D(t, v + vec2(-1., -1.) * e).rgb), b = L(texture2D(t, v + vec2(1., -1.) * e).rgb), c = L(texture2D(t, v + vec2(-1., 1.) * e).rgb), d = L(texture2D(t, v + vec2(1., 1.) * e).rgb), o = L(m); float mn = min(o, min(min(a, b), min(c, d))), mx = max(o, max(max(a, b), max(c, d)));
  if (mx - mn < max(.03, mx * .1)) { gl_FragColor = vec4(m, 1.); return; } vec2 q = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float r = max((a + b + c + d) * .03125, .0078); q = clamp(q / (min(abs(q.x), abs(q.y)) + r), -8., 8.) * e;
  vec3 A = .5 * (texture2D(t, v - q / 6.).rgb + texture2D(t, v + q / 6.).rgb), B = A * .5 + .25 * (texture2D(t, v - q * .5).rgb + texture2D(t, v + q * .5).rgb); float l = L(B); gl_FragColor = vec4(l < mn || l > mx ? A : B, 1.); }`);
  PP.ok = true; return true;
}
function ppFree() { for (const k of ['main', 'ao1', 'ao2', 'ldr']) if (PP[k]) { if (PP[k].depthTexture) PP[k].depthTexture.dispose(); PP[k].dispose(); PP[k] = null; } if (PP.mip) PP.mip.forEach((m) => m.dispose()); PP.mip = null; }
function ppSize() {
  if (!PP.ok) return; const r = W3.renderer, pr = r.getPixelRatio(), w = Math.max(2, Math.round(window.innerWidth * pr * PP.scale)), h = Math.max(2, Math.round(window.innerHeight * pr * PP.scale)); if (PP.main && PP.w === w && PP.h === h) return;
  ppFree(); PP.w = w; PP.h = h; PP.main = mainRT(w, h, PP.ms); const hw = w >> 1, hh = h >> 1, near = { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; PP.ao1 = hrt(hw, hh, near); PP.ao2 = hrt(hw, hh, near); PP.mip = [];
  for (let i = 1; i <= (isTouch() ? 4 : 5); i++) PP.mip.push(hrt(w >> i, h >> i)); if (!PP.ms) PP.ldr = hrt(w, h, { type: THREE.UnsignedByteType });
}
function ppRender(dt) {
  const r = W3.renderer, c = W3.cam, P = PP; ppSize();
  r.setRenderTarget(P.main); r.clear(); r.render(W3.scene, c); r.setRenderTarget(null);
  const ty = Math.tan(c.fov * Math.PI / 360), pj = [ty * c.aspect, ty, c.near, c.far], D = P.main.depthTexture; let u = P.ao.uniforms;
  u.tD.value = D; u.uP.value.set(...pj); u.uR.value.set(P.ao1.width, P.ao1.height); fsq(P.ao, P.ao1);
  u = P.blur.uniforms; u.t.value = P.ao1.texture; u.d.value.set(1 / P.ao1.width, 0); fsq(P.blur, P.ao2); u.t.value = P.ao2.texture; u.d.value.set(0, 1 / P.ao1.height); fsq(P.blur, P.ao1);
  u = P.down.uniforms; let src = P.main; for (let i = 0; i < P.mip.length; i++) { u.t.value = src.texture; u.e.value.set(1 / src.width, 1 / src.height); u.k.value = i ? 0 : P.exp; fsq(P.down, P.mip[i]); src = P.mip[i]; }
  u = P.up.uniforms; r.autoClear = false; for (let i = P.mip.length - 1; i > 0; i--) { u.t.value = P.mip[i].texture; u.e.value.set(1 / P.mip[i].width, 1 / P.mip[i].height); fsq(P.up, P.mip[i - 1]); } r.autoClear = true;
  // 目の慣れ：いる場所の明るさに合わせてゆっくり変わる
  const T = TIMES[W3.time], v = volAt(c.position.x, c.position.y, c.position.z, PP.tmp || (PP.tmp = [0, 0, 0, 0])); const E = v ? v[0] * 0.25 + v[1] * 0.6 + v[2] * 0.15 : T.eo; P.expT = clamp(T.expo * 0.98 * Math.pow(E + 0.035, -0.72), 0.26, T.expMax); { const w = P.wb || (P.wb = new THREE.Vector3(1, 1, 1)), k = P.snap ? 1 : Math.min(1, dt * 1.6); if (v) { const m = E + 1e-4, f = (a, p) => Math.pow(clamp(m / (a + 1e-4), 0.4, 2.5), p), t = [f(v[0], 0.34), f(v[1], 0.34), f(v[2], 0.34)], s = t[0] * 0.25 + t[1] * 0.6 + t[2] * 0.15; w.x += (t[0] / s - w.x) * k; w.y += (t[1] / s - w.y) * k; w.z += (t[2] / s - w.z) * k; } else { w.x += (1 - w.x) * k; w.y += (1 - w.y) * k; w.z += (1 - w.z) * k; } } P.exp += (P.expT - P.exp) * (P.snap ? 1 : Math.min(1, dt * 1.6)); P.snap = false;
  u = P.fin.uniforms; u.tC.value = P.main.texture; u.tA.value = P.ao1.texture; u.tB.value = P.mip[0].texture; u.tD.value = D; u.uP.value.set(...pj); u.uA.value.set(P.ao1.width, P.ao1.height); u.uX.value = P.exp; u.uT.value = (performance.now() * 0.06) % 97; u.uB.value = 0.10; u.uW.value.copy(P.wb); fsq(P.fin, P.ms ? null : P.ldr);
  if (!P.ms) { P.fxaa.uniforms.t.value = P.ldr.texture; P.fxaa.uniforms.e.value.set(1 / P.w, 1 / P.h); fsq(P.fxaa, null); }
}
/* 重い端末では描く細かさを自動で下げ、余裕があれば戻す */
function ppAuto(ms) {
  if (ms > 200 || PP.noAuto) return; PP.ft += (ms - PP.ft) * 0.06; if (PP.ft > 25) { PP.slow += ms; PP.fast = 0; } else { PP.slow = Math.max(0, PP.slow - ms); PP.fast = PP.ft < 17.6 ? PP.fast + ms : 0; }
  if (PP.slow > 1300 && PP.scale > 0.5) { PP.scale = Math.max(0.5, PP.scale - 0.12); PP.slow = 0; PP.ft = 17; PP.dropAt = performance.now(); } else if (PP.fast > 9000 && PP.scale < 1 && performance.now() - (PP.dropAt || 0) > 25000) { PP.scale = Math.min(1, PP.scale + 0.1); PP.fast = 0; }
}

/* ---------- 部屋の映り込み（いる部屋を6方向に撮って、床や金属に映す） ---------- */
const ENV = { cube: null, cams: [], face: -1, pm: null, rt: null, reg: -1, fade: 0, pos: null };
function envInit() {
  ENV.pm = new THREE.PMREMGenerator(W3.renderer); ENV.pos = new THREE.Vector3(); ENV.cube = new THREE.WebGLCubeRenderTarget(isTouch() ? 96 : 160, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const D = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
  ENV.cams = D.map((d) => { const c = new THREE.PerspectiveCamera(90, 1, 0.1, 200); c.up.set(d[3], d[4], d[5]); c.userData.d = new THREE.Vector3(d[0], d[1], d[2]); return c; }); ENV.reg = -1; ENV.face = -1; ENV.fade = 0;
}
function envFace(i) { const c = ENV.cams[i], r = W3.renderer; c.position.copy(ENV.pos); c.lookAt(_v3a.copy(ENV.pos).add(c.userData.d)); c.updateMatrixWorld(); if (W3.sky) W3.sky.position.copy(ENV.pos); r.setRenderTarget(ENV.cube, i); r.clear(); r.render(W3.scene, c); r.setRenderTarget(null); }
function envFinish() {
  const old = ENV.rt; ENV.rt = ENV.pm.fromCubemap(ENV.cube.texture); W3.scene.environment = ENV.rt.texture; if (old) old.dispose(); const v = volAt(ENV.pos.x, ENV.pos.y, ENV.pos.z, [0, 0, 0, 0]); RU.uEnvK.value.x = v ? v[0] * 0.25 + v[1] * 0.6 + v[2] * 0.15 : 0.7; RU.uEnvPos.value.copy(ENV.pos); RU.uEnvMin.value.copy(ENV.min); RU.uEnvMax.value.copy(ENV.max);
}
/* 撮る位置と部屋の大きさを決める */
function envPlace() {
  const p = W3.cam.position, fi = clamp(Math.floor((p.y - 0.4) / FHm), 0, plan.floorCount - 1), rm = roomAt(fi, p.x * 100, p.z * 100); ENV.min = ENV.min || new THREE.Vector3(); ENV.max = ENV.max || new THREE.Vector3();
  if (!rm || isOpenT(rm.type)) { ENV.pos.set(p.x, p.y + 0.3, p.z); ENV.min.set(0, 0, 0); ENV.max.set(-1, -1, -1); return; }
  const M = roomMain(rm), wt = 0.06; ENV.min.set(cm(M.x) + wt, fi * FHm, cm(M.y) + wt); ENV.max.set(cm(M.x + M.w) - wt, fi * FHm + CHm, cm(M.y + M.h) - wt); ENV.pos.set((ENV.min.x + ENV.max.x) / 2, fi * FHm + 1.35, (ENV.min.z + ENV.max.z) / 2);
}
function envNow() { envPlace(); RU.uEnvK.value.y = 0; for (let i = 0; i < 6; i++) envFace(i); envFinish(); RU.uEnvK.value.y = 1; ENV.reg = envReg(); ENV.fade = 1; ENV.face = -1; W3.envT = 0.6; }
function envReg() { const p = W3.cam.position, fi = clamp(Math.floor((p.y - 0.4) / FHm), 0, plan.floorCount - 1), r = roomAt(fi, p.x * 100, p.z * 100); return r ? r.id : 'out' + Math.round(p.x / 6) + '_' + Math.round(p.z / 6); }
function envTick(dt) {
  const reg = envReg(); W3.envT = W3.envT == null ? 1e9 : W3.envT - dt; if (ENV.face < 0 && !ENV.want && (reg !== ENV.reg || W3.envT <= 0)) { ENV.want = true; ENV.soft = reg === ENV.reg; }
  if (ENV.want && ENV.face < 0) { ENV.want = false; ENV.reg = reg; W3.envT = 1e9; envPlace(); ENV.face = 0; }
  if (ENV.face >= 0 && ENV.face < 6) { const k = RU.uEnvK.value.y; envFace(ENV.face++); RU.uEnvK.value.y = k; } else if (ENV.face === 6) { if (!ENV.soft && ENV.fade > 0) { ENV.fade = Math.max(0, ENV.fade - dt * 7); } else { ENV.face = -1; envFinish(); } } else if (ENV.fade < 1) ENV.fade = Math.min(1, ENV.fade + dt * 4);
  RU.uEnvK.value.y = ENV.fade;
}

/* ---------- 鏡（洗面台） ---------- */
const MIR = { rt: null, cam: null, mat: null, mesh: null };
function mirrorTick() {
  let best = null, bd = 5.5; const p = W3.cam.position; for (const e of W3.furn) { const m = e.ud.mirror; if (!m) continue; const d = m.getWorldPosition(_v3a).distanceTo(p); if (d < bd) { bd = d; best = m; } }
  if (MIR.mesh && MIR.mesh !== best) { MIR.mesh.material = MIR.mesh.userData.std; MIR.mesh = null; } if (!best) return;
  const n = _v3b.set(0, 0, 1).transformDirection(best.matrixWorld), c = best.getWorldPosition(_v3a).clone().addScaledVector(n, 0.0045), dist = n.dot(_v3c.copy(p).sub(c)); W3.cam.updateMatrixWorld(); _fr.setFromProjectionMatrix(_m4.multiplyMatrices(W3.cam.projectionMatrix, W3.cam.matrixWorldInverse)); if (dist < 0.02 || !_fr.intersectsObject(best)) return;
  if (!MIR.rt) { const s = isTouch() ? 384 : 640, o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; MIR.rt = PP.ms ? new THREE.WebGLMultisampleRenderTarget(s, s, o) : new THREE.WebGLRenderTarget(s, s, o); if (PP.ms) MIR.rt.samples = 4; MIR.cam = new THREE.PerspectiveCamera(); MIR.mat = new THREE.ShaderMaterial({ uniforms: { t: { value: MIR.rt.texture }, m: { value: new THREE.Matrix4() } }, vertexShader: 'uniform mat4 m; varying vec4 q; void main(){ vec4 w = modelMatrix * vec4(position, 1.); q = m * w; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform sampler2D t; varying vec4 q; void main(){ gl_FragColor = vec4(texture2DProj(t, q).rgb * vec3(.90, .93, .92), 1.); }' }); }
  const C = MIR.cam, cam = W3.cam; C.position.copy(p).addScaledVector(n, -2 * dist); const f = _v3c.set(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); f.addScaledVector(n, -2 * f.dot(n)); up.addScaledVector(n, -2 * up.dot(n)); C.up.copy(up); C.lookAt(f.add(C.position)); C.near = cam.near; C.far = cam.far; C.updateMatrixWorld(); C.projectionMatrix.copy(cam.projectionMatrix);
  MIR.mat.uniforms.m.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, c).applyMatrix4(C.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = C.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
  if (MIR.mesh !== best) { best.userData.std = best.material; MIR.mesh = best; } best.visible = false; const r = W3.renderer; r.setRenderTarget(MIR.rt); r.clear(); r.render(W3.scene, C); r.setRenderTarget(null); best.visible = true; best.material = MIR.mat;
}

/* ---------- 照明の割り当て（近い2つは影つき。入れ替わる時はなめらかに） ---------- */
function lampTick(dt) {
  const T = TIMES[W3.time], p = W3.cam.position, v = volAt(p.x, p.y, p.z, [0, 0, 0, 0]), rg = v ? v[3] : 0, G = BK.G; for (const l of W3.lights) { const t = l.on ? 1 : 0; l.k = l.k == null ? t : l.k + clamp(t - l.k, -dt * 9, dt * 9); if (l.pos && l.rg == null && G) l.rg = regAt(G, l.e.fi, l.pos.x, l.pos.z); }
  if (W3.castDirty) { buildCasters(); W3.shDirty = true; }
  const list = W3.lights.filter((l) => l.k > 0.001 && l.pos).map((l) => ({ l, d: l.pos.distanceTo(p) * (LAMP_SHAPE[l.e.f.t] === LAMP_SHAPE.downlight ? 1.4 : 1) + (l.rg === rg ? 0 : 4) })).filter((q) => q.d < 24).sort((a, b) => a.d - b.d).map((q) => q.l), S = W3.lampSlot, want = list.slice(0, NLAMPSH);
  for (const s of S) { const keep = s.l && list.indexOf(s.l) >= 0 && list.indexOf(s.l) < NLAMPSH; s.k = clamp(s.k + (keep ? 1 : -1) * dt * 2.2, 0, 1); if (!keep && s.k <= 0) { s.l = want.find((l) => !S.some((o) => o.l === l)) || null; s.dirty = true; } }
  const rest = list.filter((l) => !S.some((s) => s.l === l));
  W3.pool.forEach((pl, i) => { const s = i < NLAMPSH ? S[i] : null, l = s ? s.l : rest[i - NLAMPSH], P = RU.uLampP.value[i]; if (!l) { P.w = 0; return; } const q = lampShape(l); pl.position.copy(l.pos); pl.color.setHex(l.data.col).convertSRGBToLinear(); RU.uLampA.value[i].set(l.rg || 0, q[0], q[1], q[2]); RU.uLampB.value[i].set(q[3], q[4], q[5], l.data.dist * 1.25); P.set(l.pos.x, l.pos.y, l.pos.z, q[6] * T.lamp * l.k); if (s) { pl.shadow.radius = 1 + s.k; if (s.dirty || W3.shDirty) { pl.shadow.needsUpdate = true; s.dirty = false; } } });
  if (W3.shDirty) { W3.sun.shadow.needsUpdate = true; W3.shDirty = false; }
}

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
  W3.nearT = 0; W3.shDirty = true; if (W3.real && W3.furn[W3.furn.length - 1].light) bakeAgain(); se('place'); commit();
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
  if (t.kind === 'door') { t.open = !t.open; se(t.d.k === 'swing' ? (t.open ? 'doorOpen' : 'doorClose') : 'slide'); if (W3.real && BK.ok) { bakeMask(); bakeAgain(); } return; }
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
    case 'curtain': e.open = !e.open; se('slide'); bakeAgain(); break;
    case 'piano': se('piano'); toast('🎹 ♪♪♪'); break;
    case 'bell': se('bell'); toast('🔔 チーン…'); break;
    case 'kotatsu': st.on = !st.on; if (ud.heat) { ud.heat.emissive.copy(lc('#ff4a10')); ud.heat.emissiveIntensity = st.on ? (W3.real ? 0.12 : 0.35) : 0; } se(st.on ? 'kotatsu' : 'switch'); toast(st.on ? '🔥 こたつ、ぬくぬく' : 'こたつを消した'); break;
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
  const k = Math.min(1, dt * 7); let mvd = false;
  for (const e of W3.anim) { if (!e.tw) continue; const sp = e.f && e.f.t === 'bathtub' ? Math.min(1, dt * 0.9) : k; for (const t of e.tw) { if (t.v == null) t.v = t.a; const tg = e.open ? t.b : t.a; if (Math.abs(tg - t.v) < 1e-4) continue; mvd = true; t.v += (tg - t.v) * sp; const o = t.o; if (t.p === 'ry') o.rotation.y = t.v; else if (t.p === 'px') o.position.x = t.v; else if (t.p === 'pz') o.position.z = t.v; else if (t.p === 'py') o.position.y = t.v; else if (t.p === 'sx') o.scale.x = t.v; } }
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
  if (W3.real) { if (mvd) { W3.mvN = (W3.mvN || 0) + 1; if (!isTouch() || W3.mvN % 2 === 0) W3.shDirty = true; } else if (W3.mvN) { W3.mvN = 0; W3.shDirty = true; } bakeTick(dt); lampTick(dt); }
  // 照明（近い順に8灯まで本物の光を当てる）
  W3.poolT -= dt;
  if (W3.poolT <= 0 && !W3.real) {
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
  const raw = W3.clock.getDelta(), dt = Math.min(0.05, raw);
  update3D(dt); if (W3.real) { ppAuto(raw * 1000); envTick(dt); mirrorTick(); W3.sky.position.copy(W3.cam.position); ppRender(dt); } else W3.renderer.render(W3.scene, W3.cam);
}
function cycleTime() { const ks = Object.keys(TIMES); W3.time = ks[(ks.indexOf(W3.time) + 1) % ks.length]; applyTime(); se('tab'); }
function enterWalk() {
  if (!plan.floors.slice(0, plan.floorCount).some((F) => F.rooms.length)) { toast('まずは部屋を作ってね（おまかせボタンもあるよ）', 2600); se('error'); return; }
  if (typeof THREE === 'undefined') { toast('3Dの読み込みに失敗したよ。通信を確認してね', 3000); return; }
  audioInit(); savePlanNow();
  showScreen('walk'); ED.active = false;
  toast('🏠 3Dを準備中…', 9000); clearTimeout(W3.startT); W3.startT = setTimeout(start3D, 40);
}
function start3D() {
  if (!$('walk').classList.contains('active')) return;
  try { init3D(); } catch (e) { W3.inited = false; console.error(e); toast('3D表示を開始できなかったよ（WebGL非対応かも）', 3000); showScreen('editor'); ED.active = true; return; }
  resize3D(); load3D(true);
  HB.gkey = ''; if (HB.ghost) { W3.scene.remove(HB.ghost); HB.ghost = null; }
  INP.touch = isTouch() && !window.matchMedia('(pointer:fine)').matches; INP.keys = {};
  W3.active = true; updateTouchUI(); renderHotbar(); setBgm('walk'); W3.clock.getDelta();
  requestAnimationFrame(loop3D);
  toast(INP.touch ? '左スティックで移動、右側ドラッグで見回し' : 'クリックで操作開始（WASDで移動・マウスで見回し）', 2600);
}
/* 家を組み立てて、光を計算する */
function load3D(place) {
  W3.pieces = []; BK.ok = false; BK.job = null; for (const s of W3.lampSlot) { s.l = null; s.k = 0; } build3D(); for (let fi = 0; fi < plan.floorCount; fi++) W3.pieces[fi] = computeWalls(fi).pieces;
  if (place) placePlayer(); PL.fi = -1; W3.nearT = 0; W3.colNear = null; applyTime();
  if (W3.real) { bakeAll(); W3.cam.position.set(PL.x, PL.y + cm(EYE_H), PL.z); W3.cam.updateMatrixWorld(); for (let i = 0; i < 12; i++) lampTick(0.1); envNow(); PP.snap = true; }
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
    <div class="srow"><label>3Dの画質</label><select data-s="quality"><option value="real"${SET.quality === 'real' ? ' selected' : ''}>リアル</option><option value="high"${SET.quality === 'high' ? ' selected' : ''}>きれい</option><option value="low"${SET.quality === 'low' ? ' selected' : ''}>軽い（スマホ向け）</option></select></div>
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
    box.onchange = (e) => { const t = e.target; if (t.dataset.s === 'quality') { SET.quality = t.value; saveSettings(); toast('画質を切り替え中…', 1500); setTimeout(() => { applyQuality(); if (SET.quality === 'real' && W3.noReal) toast('この端末は「リアル」に対応していないので「きれい」で表示するよ', 3600); }, 60); } };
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
