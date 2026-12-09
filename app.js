'use strict';
/* Modestry On — 패브릭 리뷰
   원단 사진 → 스와치 카드 / 숄·바왈 제품 컷 / 패턴 착용 컷을 브라우저에서 바로 만듭니다. */

const SIZE = { shawl: [70, 180], bawal: [120, 120] };   // cm
const FACE_CM = 14;                                      // 착용 템플릿의 얼굴 개구부 폭 환산값
const CATS = { jacquard: '자카드', stripe: '스트라이프', design: '패턴 제작' };
const ADDABLE = { jacquard: 1, stripe: 1 };
const TW = 800, TH = 1000;                               // 착용 템플릿 크기

const icons = {
  download: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/></svg>',
  zoom: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4.5 4.5M7.7 10.5h5.6m-2.8-2.8v5.6"/></svg>',
  close: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>'
};
const el = q => document.querySelector(q);
const all = q => [...document.querySelectorAll(q)];
all('[data-icon]').forEach(e => { e.innerHTML = icons[e.dataset.icon]; });

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const loadImage = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(Error('image')); i.src = src; });
const toBlob = c => new Promise(res => c.toBlob(res, 'image/png'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const pad = n => String(n).padStart(2, '0');

/* ---------- 저장소 (이 브라우저) ---------- */
const DB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open('modestryon-fabric', 1); r.onupgradeneeded = () => r.result.createObjectStore('fabrics', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async run(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction('fabrics', mode); const rq = fn(tx.objectStore('fabrics')); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); }); },
  all() { return this.run('readonly', s => s.getAll()).catch(() => []); },
  put(f) { return this.run('readwrite', s => s.put(f)); },
  del(id) { return this.run('readwrite', s => s.delete(id)); }
};

/* ---------- 원단 텍스처 준비 ---------- */
// 사진의 조명 얼룩을 고르게 펴고, 이어 붙여도 경계가 안 보이는 타일을 만듭니다.
function flatten(id, w, h, stripe) {
  const d = id.data, n = w * h, lum = new Float32Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) { lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; mean += lum[i]; }
  mean /= n;
  let low;
  if (stripe) {            // 줄무늬 자체는 건드리지 않도록 평면 기울기만 제거
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxl = 0, syl = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / w - .5, Y = y / h - .5, l = lum[y * w + x] - mean; sx += X; sy += Y; sxx += X * X; syy += Y * Y; sxl += X * l; syl += Y * l; }
    const b = sxl / sxx, c = syl / syy;
    low = (x, y) => mean + b * (x / w - .5) + c * (y / h - .5);
  } else {                 // 자카드: 큰 덩어리 밝기 차이를 5×5 격자로 추정
    const G = 5, g = new Float32Array(G * G), cnt = new Float32Array(G * G);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = Math.min(G - 1, y * G / h | 0) * G + Math.min(G - 1, x * G / w | 0); g[k] += lum[y * w + x]; cnt[k]++; }
    for (let k = 0; k < G * G; k++) g[k] /= cnt[k];
    low = (x, y) => { const fx = Math.max(0, Math.min(G - 1, x * G / w - .5)), fy = Math.max(0, Math.min(G - 1, y * G / h - .5)); const x0 = fx | 0, y0 = fy | 0, x1 = Math.min(G - 1, x0 + 1), y1 = Math.min(G - 1, y0 + 1), tx = fx - x0, ty = fy - y0; return (g[y0 * G + x0] * (1 - tx) + g[y0 * G + x1] * tx) * (1 - ty) + (g[y1 * G + x0] * (1 - tx) + g[y1 * G + x1] * tx) * ty; };
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, r = Math.max(.75, Math.min(1.35, mean / Math.max(1, low(x, y))));
    d[i] = Math.min(255, d[i] * r); d[i + 1] = Math.min(255, d[i + 1] * r); d[i + 2] = Math.min(255, d[i + 2] * r);
    lum[y * w + x] *= r;
  }
  return lum;
}
// 줄무늬 반복 주기를 찾아 정수 배로 잘라 가로로 그대로 이어지게 합니다.
function stripePeriod(lum, w, h) {
  const p = new Float32Array(w); let m = 0;
  for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y < h; y++) s += lum[y * w + x]; p[x] = s / h; m += p[x]; }
  m /= w; for (let x = 0; x < w; x++) p[x] -= m;
  const lo = Math.max(8, w * .05 | 0), hi = w * .62 | 0, corr = new Float32Array(hi + 1); let cmax = -1;
  for (let lag = lo; lag <= hi; lag++) { let a = 0, b = 0, c = 0; for (let x = 0; x + lag < w; x++) { a += p[x] * p[x + lag]; b += p[x] * p[x]; c += p[x + lag] * p[x + lag]; } corr[lag] = a / Math.sqrt(b * c + 1e-6); if (corr[lag] > cmax) cmax = corr[lag]; }
  if (cmax < .55) return 0;
  for (let lag = lo + 1; lag < hi; lag++) if (corr[lag] >= .92 * cmax && corr[lag] >= corr[lag - 1] && corr[lag] >= corr[lag + 1]) {
    const y0 = corr[lag - 1], y1 = corr[lag], y2 = corr[lag + 1], den = y0 - 2 * y1 + y2;
    return lag + (den ? .5 * (y0 - y2) / den : 0);
  }
  return 0;
}
async function prepare(f) {
  if (f.category === 'design') {
    [f.artB, f.artS] = await Promise.all([loadImage(f.art.bawal), loadImage(f.art.shawl)]); f.img = f.artB;
    const c = mk(8, 8), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(f.artB, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    f.avg = `rgb(${r / 64 | 0},${g / 64 | 0},${b / 64 | 0})`; f.scaled = new Map(); f.out = {}; return f;
  }
  const img = await loadImage(f.src);
  const w = Math.min(512, img.naturalWidth), h = Math.max(8, Math.round(w * img.naturalHeight / img.naturalWidth));
  const c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), stripe = f.category === 'stripe';
  const lum = flatten(id, w, h, stripe);
  x.putImageData(id, 0, 0);
  let r = 0, g = 0, b = 0; for (let i = 0; i < id.data.length; i += 4) { r += id.data[i]; g += id.data[i + 1]; b += id.data[i + 2]; }
  const n = w * h; f.avg = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`;
  f.img = img;
  const B = 6, period = stripe ? stripePeriod(lum, w, h) : 0, k = period ? Math.floor((w - B) / period) : 0;
  let tile;
  if (k >= 1) {            // 줄무늬: 가로는 주기 반복, 세로는 거울 반복
    const cw = Math.round(k * period), d = id.data;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < B; xx++) { const t = xx / B, a = (y * w + xx) * 4, s = (y * w + cw + xx) * 4; for (let ch = 0; ch < 3; ch++) d[a + ch] = d[s + ch] * (1 - t) + d[a + ch] * t; }
    x.putImageData(id, 0, 0);
    tile = mk(cw, h * 2); const t = tile.getContext('2d');
    t.drawImage(c, 0, 0, cw, h, 0, 0, cw, h); t.save(); t.translate(0, 2 * h); t.scale(1, -1); t.drawImage(c, 0, 0, cw, h, 0, 0, cw, h); t.restore();
    f.tileCm = f.photoCm * cw / w;
  } else {                 // 자카드 등: 가장자리를 겹쳐 섞어 자연스럽게 이어지는 타일
    const bx = Math.round(w * .22), by = Math.round(h * .22), pw = w - bx, ph = h - by, d = id.data, hb = new Float32Array(pw * h * 3);
    for (let y = 0; y < h; y++) for (let xx = 0; xx < pw; xx++) { const t = xx < bx ? xx / bx : 1, a = (y * w + xx) * 4, s = (y * w + xx + pw) * 4, o = (y * pw + xx) * 3; for (let ch = 0; ch < 3; ch++) hb[o + ch] = t === 1 ? d[a + ch] : d[a + ch] * t + d[s + ch] * (1 - t); }
    tile = mk(pw, ph); const t2 = tile.getContext('2d'), od = t2.createImageData(pw, ph);
    for (let y = 0; y < ph; y++) for (let xx = 0; xx < pw; xx++) { const t = y < by ? y / by : 1, a = (y * pw + xx) * 3, s = ((y + ph) * pw + xx) * 3, o = (y * pw + xx) * 4; for (let ch = 0; ch < 3; ch++) od.data[o + ch] = t === 1 ? hb[a + ch] : hb[a + ch] * t + hb[s + ch] * (1 - t); od.data[o + 3] = 255; }
    t2.putImageData(od, 0, 0);
    f.tileCm = f.photoCm * pw / w;
  }
  f.tile = tile; f.scaled = new Map(); f.out = {};
  return f;
}
// 타일을 원하는 px/cm 로 줄입니다 (절반씩 단계적으로 줄여 무늬가 깨지지 않게).
function scaledTile(f, pxPerCm) {
  const tw = Math.max(2, Math.round(f.tileCm * pxPerCm));
  if (f.scaled.has(tw)) return f.scaled.get(tw);
  let src = f.tile; const th = Math.max(2, Math.round(tw * f.tile.height / f.tile.width));
  while (src.width / 2 > tw) { const n = mk(Math.ceil(src.width / 2), Math.ceil(src.height / 2)); const nx = n.getContext('2d'); nx.imageSmoothingQuality = 'high'; nx.drawImage(src, 0, 0, n.width, n.height); src = n; }
  const c = mk(tw, th), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, tw, th);
  f.scaled.set(tw, c); return c;
}

/* ---------- 스와치 카드 ---------- */
function specLine(f) { if (f.category === 'design') return '바왈 120 × 120 · 숄 70 × 180 cm'; return [f.width, f.comp, f.price ? '₩ ' + f.price : ''].filter(Boolean).join('   '); }
function drawSwatch(f, img, crop) {
  const c = mk(768, 1024), x = c.getContext('2d');
  x.fillStyle = '#e9e5e0'; x.fillRect(0, 0, 768, 1024);
  const cx = 84, cy = 212, cw = 600, ch = 600, head = 150;
  x.save(); x.shadowColor = 'rgba(60,50,40,.28)'; x.shadowBlur = 16; x.shadowOffsetY = 5; x.fillStyle = '#fff'; x.fillRect(cx, cy, cw, ch); x.restore();
  // 원단 (핑킹 가위 모양 가장자리)
  const fx = cx + 24, fy = cy + head - 6, fw = cw - 48, fh = ch - head - 16, t = 23;
  const nV = Math.round(fh / (t * 2)), sv = fh / nV, nH = Math.round((fw - t) / (t * 2)), sh = (fw - t) / nH;
  x.save(); x.beginPath(); x.moveTo(fx + t / 2, fy);
  for (let i = 0; i < nV; i++) { x.lineTo(fx, fy + sv * (i + .5)); x.lineTo(fx + t / 2, fy + sv * (i + 1)); }
  for (let i = 0; i < nH; i++) { x.lineTo(fx + t / 2 + sh * (i + .5), fy + fh + t / 2); x.lineTo(fx + t / 2 + sh * (i + 1), fy + fh); }
  for (let i = nV - 1; i >= 0; i--) { x.lineTo(fx + fw, fy + sv * (i + .5)); x.lineTo(fx + fw - t / 2, fy + sv * i); }
  x.closePath(); x.clip();
  const s = crop || { x: 0, y: 0, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  const dh = fh + t / 2, k = Math.max(fw / s.w, dh / s.h), sw = fw / k, shh = dh / k;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, s.x + (s.w - sw) / 2, s.y + (s.h - shh) / 2, sw, shh, fx, fy, fw, dh);
  x.restore();
  // 라벨
  x.save(); x.shadowColor = 'rgba(40,35,30,.3)'; x.shadowBlur = 9; x.shadowOffsetY = 3; x.fillStyle = '#fff'; x.fillRect(cx, cy, cw, head); x.restore();
  x.fillStyle = '#161616'; x.textBaseline = 'alphabetic';
  x.font = '700 20px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; x.fillText(f.title || f.label || '', cx + 40, cy + 64);
  x.font = '300 19px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; x.fillText(f.sub || '', cx + 40, cy + 94);
  x.textAlign = 'right';
  let fs = 38; const comp = (f.company || '').toUpperCase();
  do { x.font = `500 ${fs}px "Playfair Display","Noto Sans KR",serif`; fs -= 2; } while (x.measureText(comp).width > 330 && fs > 18);
  x.fillText(comp, cx + cw - 44, cy + 70);
  x.font = '400 18px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; x.fillText(specLine(f), cx + cw - 44, cy + 107);
  return c;
}

// 패턴 제작용 디자인 시안 카드: 바왈(정사각)과 숄(직사각) 원본을 나란히 보여 줍니다.
function drawDesignSheet(f) {
  const c = mk(768, 1024), x = c.getContext('2d');
  x.fillStyle = '#e9e5e0'; x.fillRect(0, 0, 768, 1024);
  const cx = 64, cy = 150, cw = 640, ch = 724, head = 130;
  x.save(); x.shadowColor = 'rgba(60,50,40,.28)'; x.shadowBlur = 16; x.shadowOffsetY = 5; x.fillStyle = '#fff'; x.fillRect(cx, cy, cw, ch); x.restore();
  x.fillStyle = '#161616'; x.textBaseline = 'alphabetic';
  x.font = '700 20px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; x.fillText(f.title || f.label, cx + 36, cy + 58);
  x.font = '300 19px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; x.fillText(f.sub || 'PATTERN DESIGN', cx + 36, cy + 88);
  x.textAlign = 'right'; x.font = '500 32px "Playfair Display","Noto Sans KR",serif'; x.fillText((f.company || '').toUpperCase(), cx + cw - 36, cy + 62);
  x.font = '400 16px "Noto Sans KR","Apple SD Gothic Neo",sans-serif'; x.fillText('BAWAL 120 × 120 cm   SHAWL 70 × 180 cm', cx + cw - 36, cy + 92);
  x.imageSmoothingQuality = 'high'; const top = cy + head + 10, sh = 540, sw = sh * 70 / 180, bw = 340, gap = 30, x0 = cx + (cw - bw - gap - sw) / 2;
  x.save(); x.shadowColor = 'rgba(40,35,30,.25)'; x.shadowBlur = 10; x.shadowOffsetY = 3;
  x.drawImage(f.artB, x0, top + (sh - bw) / 2, bw, bw); x.drawImage(f.artS, x0 + bw + gap, top, sw, sh); x.restore();
  return c;
}

/* ---------- 제품 컷 (펼친 숄·바왈) ---------- */
// 생성형으로 만든 무지 원단 플랫레이 사진(한 장으로 이어진 원단)의 음영·그림자 위에 무늬를 실제 크기 비율로 입힙니다.
const FLAT = { shawl: { W: 1350, H: 1800, w: 614, h: 1580 }, bawal: { W: 1500, H: 1500, w: 1180, h: 1180 } };
const flatTpls = new Map();
function loadFlatTpl(material, kind) {
  const key = material + '-' + kind;
  if (!flatTpls.has(key)) flatTpls.set(key, (async () => {
    const S = FLAT[kind], [bg, la] = await Promise.all([loadImage('assets/flat/' + key + '-bg.jpg'), loadImage('assets/flat/' + key + '.png')]);
    const c = mk(S.W, S.H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(la, 0, 0, S.W, S.H);
    const px = x.getImageData(0, 0, S.W, S.H).data, n = S.W * S.H, shade = new Float32Array(n), alpha = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) { shade[i] = px[i * 4] / 128; alpha[i] = px[i * 4 + 3]; }
    return { bg, shade, alpha };
  })());
  return flatTpls.get(key);
}
async function drawFlat(f, kind) {
  const S = FLAT[kind], t = await loadFlatTpl(f.category === 'stripe' ? 'cotton' : 'satin', kind);
  const c = mk(S.W, S.H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.bg, 0, 0, S.W, S.H);
  const ppc = S.w / SIZE[kind][0], x0 = Math.round((S.W - S.w) / 2), y0 = Math.round((S.H - S.h) / 2);
  const p = mk(S.W, S.H), pxn = p.getContext('2d', { willReadFrequently: true });
  if (f.category === 'design') { const art = kind === 'shawl' ? f.artS : f.artB; pxn.imageSmoothingQuality = 'high'; pxn.fillStyle = f.avg; pxn.fillRect(0, 0, S.W, S.H); pxn.drawImage(art, x0 - 4, y0 - 4, S.w + 8, S.h + 8); }
  else { const tile = scaledTile(f, ppc); pxn.translate(x0, y0); pxn.fillStyle = pxn.createPattern(tile, 'repeat'); pxn.fillRect(-x0, -y0, S.W, S.H); }
  const tex = pxn.getImageData(0, 0, S.W, S.H).data, id = x.getImageData(0, 0, S.W, S.H), o = id.data, lift = f.category === 'stripe' ? .55 : .8;
  for (let i = 0, n = S.W * S.H; i < n; i++) {
    const a = t.alpha[i]; if (!a) continue;
    const s = t.shade[i], k = a / 255, dark = s < 1 ? s : 1, up = s > 1 ? (s - 1) * lift : 0;
    for (let ch = 0; ch < 3; ch++) { let col = tex[i * 4 + ch] * dark; col += (255 - col) * up; o[i * 4 + ch] = o[i * 4 + ch] * (1 - k) + col * k; }
  }
  x.putImageData(id, 0, 0); return c;
}

/* ---------- 착용 템플릿 ---------- */
const templates = new Map();
async function loadTemplate(d) {
  if (templates.has(d.id)) return templates.get(d.id);
  const p = (async () => {
    const img = await loadImage('assets/templates/' + d.id + '.png');
    const c = mk(TW, TH), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, TW, TH);
    const px = x.getImageData(0, 0, TW, TH).data, n = TW * TH, L = new Float32Array(n), A = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) { L[i] = px[i * 4]; A[i] = px[i * 4 + 3]; }
    // 주름 굴곡에 따라 무늬가 살짝 밀리도록 (작은 흐림 − 큰 흐림)
    const blur = k => { const s = mk(Math.ceil(TW / k), Math.ceil(TH / k)), sx = s.getContext('2d'); sx.fillStyle = `rgb(${d.Lref},${d.Lref},${d.Lref})`; sx.fillRect(0, 0, s.width, s.height); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, s.width, s.height); const b = mk(TW, TH), bx = b.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingQuality = 'high'; bx.drawImage(s, 0, 0, TW, TH); return bx.getImageData(0, 0, TW, TH).data; };
    const s1 = blur(14), s2 = blur(48), D = new Float32Array(n);
    for (let i = 0; i < n; i++) D[i] = (s1[i * 4] - s2[i * 4]) / 255;
    // 디자인(프레임형) 배치를 위한 형태 정보: 가장 아래 끝점, 아래쪽 폭과 중심
    let top = TH, bot = 0; const rw = new Int32Array(TH), rc = new Float32Array(TH);
    for (let y = 0; y < TH; y++) { let c = 0, sx = 0; for (let x2 = 0; x2 < TW; x2++) if (A[y * TW + x2] > 128) { c++; sx += x2; } rw[y] = c; rc[y] = c ? sx / c : 0; if (c) { if (y < top) top = y; bot = y; } }
    let tipY = bot; while (tipY > top && rw[tipY] < 3) tipY--;
    const y0 = Math.round(bot - (bot - top) * .6), ws = []; let cs = 0, cn = 0;
    for (let y = y0; y <= bot; y++) if (rw[y]) { ws.push(rw[y]); cs += rc[y] * rw[y]; cn += rw[y]; }
    ws.sort((a, b) => a - b);
    return { L, A, D, geo: { tipX: rc[tipY], tipY, lowW: ws[Math.floor(ws.length * .95)] || 200, lowCx: cn ? cs / cn : TW / 2, bot } };
  })();
  templates.set(d.id, p); return p;
}
async function drawPlain(d) {
  const t = await loadTemplate(d), c = mk(TW, TH), x = c.getContext('2d'), id = x.createImageData(TW, TH), o = id.data;
  for (let i = 0; i < TW * TH; i++) { const l = t.L[i] / 155; o[i * 4] = Math.min(255, 165 * l); o[i * 4 + 1] = Math.min(255, 152 * l); o[i * 4 + 2] = Math.min(255, 146 * l); o[i * 4 + 3] = t.A[i]; }
  x.putImageData(id, 0, 0); return c;
}
async function drawWear(f, d) {
  const t = await loadTemplate(d), ppc = d.holeW / FACE_CM, tile = scaledTile(f, ppc), tw = tile.width, th = tile.height;
  const src = tile.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, tw, th).data;
  const c = mk(TW, TH), x = c.getContext('2d'), id = x.createImageData(TW, TH), o = id.data;
  const amp = ppc * 1.5, ox = tw * 64 - d.cx + tw / 2, oy = th * 64 - d.cy;
  for (let y = 0; y < TH; y++) for (let xx = 0; xx < TW; xx++) {
    const i = y * TW + xx, a = t.A[i]; if (!a) continue;
    const u = xx + ox + t.D[i] * amp, v = y + oy + t.D[i] * amp * .35;
    const u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0;
    const xa = u0 % tw, xb = (u0 + 1) % tw, ya = v0 % th, yb = (v0 + 1) % th;
    const p00 = (ya * tw + xa) * 4, p10 = (ya * tw + xb) * 4, p01 = (yb * tw + xa) * 4, p11 = (yb * tw + xb) * 4;
    const s = t.L[i] / d.Lref, dark = s < 1 ? Math.pow(s, 1.15) : 1, lift = s > 1 ? (s - 1) * .8 : 0;
    for (let ch = 0; ch < 3; ch++) {
      let col = (src[p00 + ch] * (1 - fu) + src[p10 + ch] * fu) * (1 - fv) + (src[p01 + ch] * (1 - fu) + src[p11 + ch] * fu) * fv;
      col *= dark; col += (255 - col) * lift; o[i * 4 + ch] = col;
    }
    o[i * 4 + 3] = a;
  }
  x.putImageData(id, 0, 0); return c;
}

// 패턴 제작 디자인을 착용 형태(물성)에 입힙니다. 바왈은 대각선으로 접은 삼각 끝에 디자인 모서리를 맞추고,
// 숄은 늘어진 끝단에 디자인 아랫변을 맞춥니다. 디자인 밖으로 벗어나는 부분은 중앙 무늬가 이어지게 합니다.
const artData = new Map();
function artPixels(img) { if (!artData.has(img)) { const c = mk(img.naturalWidth, img.naturalHeight), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); artData.set(img, { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }); } return artData.get(img); }
const reflect = (v, a, b) => { const w = b - a; let t = (v - a) % (2 * w); if (t < 0) t += 2 * w; return a + (t > w ? 2 * w - t : t); };
async function drawWearDesign(f, d) {
  const t = await loadTemplate(d), g = t.geo, bawal = d.kind === 'B', art = artPixels(bawal ? f.artB : f.artS), [cmW, cmH] = bawal ? SIZE.bawal : SIZE.shawl;
  const ppc = bawal ? d.holeW / FACE_CM : Math.min(d.holeW / FACE_CM, g.lowW * 1.12 / cmW), amp = (d.holeW / FACE_CM) * 1.2;
  const c = mk(TW, TH), x = c.getContext('2d'), id = x.createImageData(TW, TH), o = id.data, R = Math.SQRT1_2;
  const cu0 = cmW * (bawal ? .27 : .31), cu1 = cmW - cu0, cv0 = cmH * (bawal ? .27 : .16), cv1 = cmH - cv0, sx = art.w / cmW, sy = art.h / cmH;
  for (let y = 0; y < TH; y++) for (let xx = 0; xx < TW; xx++) {
    const i = y * TW + xx, a = t.A[i]; if (!a) continue;
    const px = xx + t.D[i] * amp, py = y + t.D[i] * amp * .35; let u, v;
    if (bawal) { const dx = (px - g.tipX) / ppc, dy = (g.tipY - py) / ppc; u = (dy + dx) * R; v = (dy - dx) * R; }
    else { u = (px - g.lowCx) / ppc + cmW / 2; v = cmH - (g.bot - py) / ppc; }
    if (bawal) { if (u > cmW || v > cmH) { u = reflect(u, cu0, cu1); v = reflect(v, cv0, cv1); } else { u = Math.max(0, u); v = Math.max(0, v); } }
    else if (v < 0) { u = reflect(u, cu0, cu1); v = reflect(v, cv0, cv1); } else { u = Math.min(cmW, Math.max(0, u)); v = Math.min(cmH, v); }
    const ax = Math.min(art.w - 1.001, Math.max(0, u * sx)), ay = Math.min(art.h - 1.001, Math.max(0, (bawal ? cmH - v : v) * sy));
    const x0 = ax | 0, y0 = ay | 0, fu = ax - x0, fv = ay - y0, p00 = (y0 * art.w + x0) * 4, p10 = p00 + 4, p01 = p00 + art.w * 4, p11 = p01 + 4;
    const s = t.L[i] / d.Lref, dark = s < 1 ? Math.pow(s, 1.15) : 1, lift = s > 1 ? (s - 1) * .8 : 0;
    for (let ch = 0; ch < 3; ch++) { let col = (art.d[p00 + ch] * (1 - fu) + art.d[p10 + ch] * fu) * (1 - fv) + (art.d[p01 + ch] * (1 - fu) + art.d[p11 + ch] * fu) * fv; col *= dark; col += (255 - col) * lift; o[i * 4 + ch] = col; }
    o[i * 4 + 3] = a;
  }
  x.putImageData(id, 0, 0); return c;
}

/* ---------- 상태 ---------- */
const drapes = [...DRAPES.S.map(d => ({ ...d, kind: 'S' })), ...DRAPES.B.map(d => ({ ...d, kind: 'B' }))];
let fabrics = [], filter = 'all', current = null, plainAssets = [];
const visibleFabrics = () => fabrics.filter(f => filter === 'all' || f.category === filter);
const slugOf = f => f.slug || (f.label || 'Fabric').trim().replace(/[\\/:*?"<>|\s]+/g, '-');
async function asset(canvas, a) { const blob = await toBlob(canvas); return { ...a, blob, url: URL.createObjectURL(blob) }; }

async function buildSwatch(f) {
  await prepare(f);
  f.out.swatch = await asset(f.category === 'design' ? drawDesignSheet(f) : drawSwatch(f, f.img), { name: f.label, label: f.category === 'design' ? '디자인 시안' : '스와치', filename: 'ModestryOn-' + f.no + '-' + slugOf(f) + '-Swatch.png' });
  return f;
}
async function buildFlats(f) {
  const base = 'ModestryOn-' + f.no + '-' + slugOf(f);
  f.out.flat = [
    await asset(await drawFlat(f, 'shawl'), { name: f.label, label: '숄', measurement: SIZE.shawl.join(' × ') + ' cm', filename: base + '-Shawl-Flat.png' }),
    await asset(await drawFlat(f, 'bawal'), { name: f.label, label: '바왈', measurement: SIZE.bawal.join(' × ') + ' cm', filename: base + '-Bawal-Flat.png' })
  ];
  return f;
}
async function buildFabric(f) { await buildSwatch(f); await buildFlats(f); return f; }
const wearCount = f => drapes.length + (f.category === 'design' ? (f.wear || []).length : 0);
async function wearSet(f) {
  if (!f.out.wear) f.out.wear = (async () => { const r = []; for (const d of drapes) { r.push(await asset(await (f.category === 'design' ? drawWearDesign(f, d) : drawWear(f, d)), { name: d.name, label: d.id, swatch: f.label, kind: d.kind, transparent: true, filename: 'ModestryOn-' + f.no + '-' + slugOf(f) + '-' + d.id + '.png' })); await new Promise(r2 => setTimeout(r2, 0)); }
    for (const w of (f.category === 'design' ? f.wear || [] : [])) { const blob = await (await fetch(w.src)).blob(); r.push({ name: w.name, label: w.id, swatch: f.label, kind: 'M', cover: true, blob, url: URL.createObjectURL(blob), filename: 'ModestryOn-' + f.no + '-' + slugOf(f) + '-Model-' + w.id + '.jpg' }); }
    return r; })();
  return f.out.wear;
}

/* ---------- 화면 ---------- */
function figure(a, list) {
  const d = document.createElement('figure'); d.className = 'asset';
  d.innerHTML = '<button class="asset-open' + (a.transparent ? ' transparent' : '') + (a.cover ? ' cover' : '') + '" aria-label="' + esc(a.name + ' ' + a.label) + ' 확대"><img src="' + a.url + '" alt="' + esc(a.name + ', ' + a.label) + '" decoding="async"><span class="loupe">' + icons.zoom + '</span></button><figcaption class="caption"><span class="caption-text">' + esc(a.display || a.label) + (a.transparent || a.cover ? '<small>' + esc(a.name) + '</small>' : '') + (a.measurement ? '<small>' + a.measurement + '</small>' : '') + (a.caption || '') + '</span><a class="icon-button" href="' + a.url + '" download="' + esc(a.filename) + '" aria-label="' + esc(a.name + ' ' + a.label) + ' PNG 다운로드">' + icons.download + '</a></figcaption>';
  d.querySelector('button').addEventListener('click', () => openViewer(a, list()));
  return d;
}
function renderCounts() {
  const n = fabrics.length, m = { fabrics: n, flat: n * 2, patterns: fabrics.reduce((a, f) => a + wearCount(f), 0) };
  all('[data-count]').forEach(e => { e.textContent = m[e.dataset.count]; });
}
function renderFilters() {
  const count = k => fabrics.filter(f => k === 'all' || f.category === k).length;
  all('[data-filters]').forEach(box => {
    box.replaceChildren(...[['all', '전체'], ...Object.entries(CATS)].map(([k, label]) => { const b = document.createElement('button'); b.textContent = label + ' ' + count(k); b.setAttribute('aria-pressed', String(filter === k)); b.onclick = () => { filter = k; renderAll(); }; return b; }));
  });
}
function renderSwatches() {
  const list = () => visibleFabrics().map(f => f.out.swatch);
  el('#swatch-items').replaceChildren(...visibleFabrics().map(f => figure({ ...f.out.swatch, display: f.no + ' · ' + f.label, caption: '<small>' + esc([f.company, specLine(f)].filter(Boolean).join(' · ')) + '</small>' }, list)));
}
function renderFlat() {
  const ready = () => visibleFabrics().filter(f => f.out.flat), list = () => ready().flatMap(f => f.out.flat);
  el('#flat-items').replaceChildren(...ready().map(f => { const e = document.createElement('article'); e.className = 'pair'; e.innerHTML = '<h3><strong>' + f.no + '</strong>' + esc(f.label) + ' <span class="badge">' + CATS[f.category] + '</span></h3><div class="pair-grid"></div>'; for (const a of f.out.flat) e.lastChild.append(figure(a, list)); return e; }));
}
async function renderPlain() {
  if (!plainAssets.length) for (const d of drapes) plainAssets.push(await asset(await drawPlain(d), { name: d.name, label: d.id, kind: d.kind, transparent: true, filename: 'ModestryOn-' + d.id + '-Front.png' }));
  const holder = el('#draft-items'); holder.replaceChildren();
  for (const [key, label] of [['S', '숄'], ['B', '바왈']]) { const t = document.createElement('section'); t.className = 'draft-group'; t.innerHTML = '<h3>' + label + '</h3><div class="draft-grid"></div>'; for (const a of plainAssets.filter(a => a.kind === key)) t.lastChild.append(figure(a, () => plainAssets)); holder.append(t); }
}
let paintToken = 0;
async function renderPatterns() {
  const vis = visibleFabrics(); if (!vis.includes(current)) current = vis[0] || null;
  el('#pattern-filters').replaceChildren(...vis.map(f => { const b = document.createElement('button'); b.setAttribute('aria-pressed', String(f === current)); b.setAttribute('aria-label', f.no + ' ' + f.label); const sw = document.createElement('span'); sw.className = 'swatch-dot'; sw.style.setProperty('--sample', 'url(' + f.out.swatchDot + ')'); b.append(sw, f.no); b.onclick = () => { current = f; renderPatterns(); }; return b; }));
  const holder = el('#pattern-items'), token = ++paintToken; holder.replaceChildren(); if (!current) return;
  const h = document.createElement('h3'); h.className = 'selected-swatch'; h.textContent = current.no + ' · ' + current.label + ' — 만드는 중…'; holder.append(h);
  const f = current, set = await wearSet(f); if (token !== paintToken) return;
  h.textContent = f.no + ' · ' + f.label;
  if (!set.length) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = '착용 컷을 준비 중이에요.'; holder.append(p); }
  for (const [key, label] of [['S', '숄'], ['B', '바왈'], ['M', '모델 컷 (생성형)']]) { const sec = document.createElement('section'); sec.className = 'draft-group'; sec.innerHTML = '<h4>' + label + '</h4><div class="draft-grid"></div>'; const part = set.filter(a => a.kind === key); if (!part.length) continue; for (const a of part) sec.lastChild.append(figure(a, () => set)); holder.append(sec); }
}
function renderMine() {
  const mine = fabrics.filter(f => !f.seed); el('#mine').hidden = !mine.length;
  el('#mine-list').replaceChildren(...mine.map(f => { const li = document.createElement('li'); li.innerHTML = '<span>' + f.no + ' · ' + esc(f.label) + '</span><button type="button">삭제</button>'; li.querySelector('button').onclick = async e => { const b = e.currentTarget; if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = '한 번 더 눌러 삭제'; setTimeout(() => { delete b.dataset.armed; b.textContent = '삭제'; }, 3000); return; } await DB.del(f.id); fabrics = fabrics.filter(x => x !== f); renumber(); renderAll(); toast('원단을 삭제했습니다.'); }; return li; }));
}
function renumber() { fabrics.forEach((f, i) => { f.no = pad(i + 1); }); }
function renderAll() { renderCounts(); renderFilters(); renderSwatches(); renderFlat(); renderPatterns(); renderMine(); }

/* ---------- 확대 보기 ---------- */
const viewer = el('#viewer'); let visible = [], idx = 0, lastFocus;
function openViewer(a, list) { visible = list; idx = Math.max(0, visible.findIndex(v => v.url === a.url)); lastFocus = document.activeElement; renderViewer(); viewer.showModal(); el('#close').focus(); }
function renderViewer() { const a = visible[idx]; el('#viewer-title').textContent = a.transparent || a.cover ? (a.swatch ? a.swatch + ' / ' : '') + a.label + ' / ' + a.name : a.name + ' / ' + a.label; el('#viewer-count').textContent = (idx + 1) + ' / ' + visible.length; const img = el('#viewer-image'); img.src = a.url; img.alt = a.name + ', ' + a.label; el('#viewer-stage').classList.toggle('transparent', !!a.transparent); el('#viewer-download').href = a.url; el('#viewer-download').download = a.filename; el('#prev').disabled = !idx; el('#next').disabled = idx === visible.length - 1; }
function step(n) { if (idx + n >= 0 && idx + n < visible.length) { idx += n; renderViewer(); } }
el('#prev').onclick = () => step(-1); el('#next').onclick = () => step(1); el('#close').onclick = () => viewer.close();
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); }); viewer.addEventListener('close', () => lastFocus?.focus());
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } });
for (const a of all('.nav a')) a.onclick = () => all('.nav a').forEach(x => x === a ? x.setAttribute('aria-current', 'location') : x.removeAttribute('aria-current'));

/* ---------- ZIP 묶음 다운로드 ---------- */
const table = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let t = 0; t < 8; t++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[i] = c >>> 0; }
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
const enc = new TextEncoder();
function zipArchive(items) {
  const bodies = [], central = []; let offset = 0, centralLen = 0;
  for (const { name, buf } of items) {
    const n = enc.encode(name), crc = crc32(buf), s = buf.length;
    const b = new Uint8Array(30 + n.length), v = new DataView(b.buffer); v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x800, true); v.setUint32(14, crc, true); v.setUint32(18, s, true); v.setUint32(22, s, true); v.setUint16(26, n.length, true); b.set(n, 30);
    const q = new Uint8Array(46 + n.length), cv = new DataView(q.buffer); cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x800, true); cv.setUint32(16, crc, true); cv.setUint32(20, s, true); cv.setUint32(24, s, true); cv.setUint16(28, n.length, true); cv.setUint32(42, offset, true); q.set(n, 46);
    bodies.push(b, buf); central.push(q); offset += b.length + s; centralLen += q.length;
  }
  const end = new Uint8Array(22), ev = new DataView(end.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, items.length, true); ev.setUint16(10, items.length, true); ev.setUint32(12, centralLen, true); ev.setUint32(16, offset, true);
  return new Blob([...bodies, ...central, end], { type: 'application/zip' });
}
function save(blob, name) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
let timer; function toast(msg) { const t = el('.toast'); clearTimeout(timer); t.hidden = false; t.textContent = msg; timer = setTimeout(() => { t.hidden = true; }, 3600); }
for (const button of all('.zip')) button.onclick = async () => {
  const kind = button.dataset.zip, before = button.innerHTML; button.disabled = true; button.textContent = '파일 준비 중…';
  try {
    const set = kind === 'swatch' ? visibleFabrics().map(f => f.out.swatch) : kind === 'flat' ? visibleFabrics().filter(f => f.out.flat).flatMap(f => f.out.flat) : kind === 'plain' ? plainAssets : current ? await wearSet(current) : [];
    if (!set.length) return;
    const items = []; for (const a of set) items.push({ name: a.filename, buf: new Uint8Array(await a.blob.arrayBuffer()) });
    const name = kind === 'swatch' ? 'ModestryOn-Swatch-PNG.zip' : kind === 'flat' ? 'ModestryOn-Flat-PNG.zip' : kind === 'plain' ? 'ModestryOn-Front-10-PNG.zip' : 'ModestryOn-' + current.no + '-' + slugOf(current) + '-PNG.zip';
    save(zipArchive(items), name); toast('ZIP 파일을 준비했습니다.');
  } catch { toast('묶음 다운로드에 실패했습니다. 각 이미지 아래에서 개별 PNG를 받을 수 있어요.'); }
  finally { button.innerHTML = before; button.disabled = false; }
};

/* ---------- 원단 추가 ---------- */
const form = el('#add-form'), cropCanvas = el('#crop'); let upImg = null, crop = null, drag = null, previewTimer;
const field = id => el('#f-' + id).value.trim();
function draft() { const category = el('#f-category').value, label = field('label'); return { category, label: label || '새 원단', title: field('title') || label || '새 원단', sub: field('sub') || (category === 'stripe' ? 'STRIPE' : 'JACQUARD'), company: field('company'), width: field('width'), comp: field('comp'), price: field('price'), photoCm: Math.max(1, parseFloat(el('#f-cm').value) || 5) }; }
function paintCrop() {
  if (!upImg) return; const x = cropCanvas.getContext('2d'), W = cropCanvas.width, H = cropCanvas.height;
  x.drawImage(upImg, 0, 0, W, H); x.fillStyle = 'rgba(20,24,20,.55)'; x.beginPath(); x.rect(0, 0, W, H); x.rect(crop.x * W, crop.y * H, crop.w * W, crop.h * H); x.fill('evenodd');
  x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(crop.x * W, crop.y * H, crop.w * W, crop.h * H);
}
function cropPx() { const w = upImg.naturalWidth, h = upImg.naturalHeight; return { x: crop.x * w, y: crop.y * h, w: crop.w * w, h: crop.h * h }; }
function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(async () => { if (!upImg) return; const blob = await toBlob(drawSwatch(draft(), upImg, cropPx())); const img = el('#preview-img'); if (img.dataset.url) URL.revokeObjectURL(img.dataset.url); img.dataset.url = img.src = URL.createObjectURL(blob); }, 120); }
async function setFile(file) {
  if (!file || !file.type.startsWith('image/')) return toast('이미지 파일을 선택해 주세요.');
  const url = URL.createObjectURL(file);
  try { upImg = await loadImage(url); } catch { return toast('이 사진을 열 수 없습니다. JPG나 PNG로 다시 시도해 주세요.'); }
  const W = Math.min(640, upImg.naturalWidth); cropCanvas.width = W; cropCanvas.height = Math.round(W * upImg.naturalHeight / upImg.naturalWidth);
  crop = { x: .06, y: .06, w: .88, h: .88 }; cropCanvas.hidden = false; el('#drop-text').hidden = true; el('#crop-hint').hidden = false; el('#f-submit').disabled = false;
  paintCrop(); schedulePreview();
}
el('#f-file').onchange = e => setFile(e.target.files[0]);
const drop = el('#drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); }); drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); setFile(e.dataTransfer.files[0]); });
const pos = e => { const r = cropCanvas.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
cropCanvas.addEventListener('click', e => e.preventDefault());
cropCanvas.addEventListener('pointerdown', e => { e.preventDefault(); cropCanvas.setPointerCapture(e.pointerId); drag = pos(e); });
cropCanvas.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pos(e); if (Math.abs(x - drag[0]) < .04 || Math.abs(y - drag[1]) < .04) return; crop = { x: Math.min(x, drag[0]), y: Math.min(y, drag[1]), w: Math.abs(x - drag[0]), h: Math.abs(y - drag[1]) }; paintCrop(); });
cropCanvas.addEventListener('pointerup', () => { if (drag) { drag = null; schedulePreview(); } });
form.addEventListener('input', schedulePreview);
form.addEventListener('submit', async e => {
  e.preventDefault(); if (!upImg) return;
  const btn = el('#f-submit'); btn.disabled = true; btn.textContent = '만드는 중…';
  try {
    const p = cropPx(), w = Math.min(720, Math.round(p.w)), c = mk(w, Math.round(w * p.h / p.w)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(upImg, p.x, p.y, p.w, p.h, 0, 0, c.width, c.height);
    const rec = { ...draft(), id: 'user-' + Date.now(), src: c.toDataURL('image/jpeg', .9), created: Date.now() };
    await DB.put(rec).catch(() => toast('브라우저 저장에 실패했습니다. 이번 화면에서만 유지됩니다.'));
    const f = { ...rec }; fabrics.push(f); renumber(); await buildFabric(f); await dot(f);
    filter = 'all'; current = f; renderAll();
    form.reset(); upImg = null; cropCanvas.hidden = true; el('#drop-text').hidden = false; el('#crop-hint').hidden = true; el('#preview-img').removeAttribute('src');
    toast('‘' + f.label + '’ 원단을 추가했습니다.'); el('#patterns').scrollIntoView();
  } catch (err) { console.error(err); toast('원단을 만드는 중 문제가 생겼습니다. 다른 사진으로 다시 시도해 주세요.'); btn.disabled = false; }
  finally { btn.textContent = '원단 추가'; }
});
el('#f-export').onclick = async () => { const mine = await DB.all(); if (!mine.length) return toast('내보낼 원단이 없습니다.'); save(new Blob([JSON.stringify({ type: 'modestryon-fabrics', version: 1, fabrics: mine })], { type: 'application/json' }), 'ModestryOn-My-Fabrics.json'); };
el('#f-import').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const data = JSON.parse(await file.text()); if (data.type !== 'modestryon-fabrics' || !Array.isArray(data.fabrics)) throw Error('format');
    let n = 0; for (const r of data.fabrics) { if (!r.id || !/^data:image\//.test(r.src || '') || !ADDABLE[r.category] || fabrics.some(f => f.id === r.id)) continue; const rec = { id: String(r.id), category: r.category, label: String(r.label || '원단'), title: String(r.title || ''), sub: String(r.sub || ''), company: String(r.company || ''), width: String(r.width || ''), comp: String(r.comp || ''), price: String(r.price || ''), photoCm: Math.max(1, +r.photoCm || 5), src: r.src, created: +r.created || Date.now() }; await DB.put(rec); const f = { ...rec }; fabrics.push(f); renumber(); await buildFabric(f); await dot(f); n++; }
    renderAll(); toast(n ? '원단 ' + n + '종을 불러왔습니다.' : '새로 불러올 원단이 없습니다.');
  } catch { toast('불러올 수 없는 파일입니다.'); }
};
async function dot(f) { const c = mk(28, 28), x = c.getContext('2d'); if (f.category === 'design') { x.drawImage(f.artB, f.artB.naturalWidth * .22, f.artB.naturalHeight * .22, f.artB.naturalWidth * .2, f.artB.naturalHeight * .2, 0, 0, 28, 28); f.out.swatchDot = c.toDataURL('image/png'); return; } const t = scaledTile(f, 28 / (f.photoCm * .5)); x.fillStyle = x.createPattern(t, 'repeat'); x.fillRect(0, 0, 28, 28); f.out.swatchDot = c.toDataURL('image/png'); }

/* ---------- 시작 ---------- */
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('500 36px "Playfair Display"', 'DREAM TEX'), document.fonts.load('700 20px "Noto Sans KR"', '란느'), document.fonts.load('300 19px "Noto Sans KR"', 'NEW'), document.fonts.load('400 18px "Noto Sans KR"', '₩ 8,800')]), new Promise(r => setTimeout(r, 2500))]); } catch { }
  const mine = (await DB.all()).sort((a, b) => (a.created || 0) - (b.created || 0));
  fabrics = [...SEED_FABRICS.map(f => ({ ...f, seed: true })), ...(window.SEED_DESIGNS || []).map(f => ({ ...f, seed: true })), ...mine.map(f => ({ ...f }))]; renumber();
  renderCounts(); renderPlain();
  for (const q of ['#swatch-items', '#flat-items']) el(q).innerHTML = '<p class="hint">이미지를 만드는 중이에요…</p>';
  const ok = [];
  for (const f of fabrics) { try { await buildSwatch(f); await dot(f); ok.push(f); } catch (e) { console.error('fabric failed', f.label, e); } }
  fabrics = ok; renumber(); current = fabrics[0] || null; renderAll();
  el('#flat-items').innerHTML = '<p class="hint">제품 컷을 만드는 중이에요…</p>';
  for (const f of [...fabrics]) { try { await buildFlats(f); renderFlat(); } catch (e) { console.error('flat failed', f.label, e); } await new Promise(r => setTimeout(r, 0)); }
})();
