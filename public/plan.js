// DOORS 3D — Oda planlayıcı (SAF VERİ: THREE yok, Node'da test edilebilir).
// Odalar -z yönünde art arda dizilir; bir odanın uzak duvarı sonrakinin yakın duvarıdır (ışınlanma yok).
// Koordinatlar: x yanlara, z ileri = azalan. Dikdörtgenler {x0,x1,z0,z1} (z0<z1). lvl: 0 üst, 1 mahzen, 2 ikisi.
(function (root) {
'use strict';
const H = 3.2, DW = 1.8, DH = 2.6, PR = 0.36, LAST = 50, SEEKS = [15, 30, 42], CELLAR_Y = -3.2, SLOTS = [-3, 0, 3];
const THEMES = ['lounge', 'bedroom', 'dining', 'study', 'storage', 'hall'];
const SYM = ['☾', '☀', '★', '♣', '♥', '♦', '♠', '✿'];

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let SEED = 1, hall = [], wind = [], kinds = [], evs = [], dims = [], zN = [], cache = {};
const rngFor = (n, salt) => mulberry32((SEED ^ Math.imul(n + 1, 0x9E3779B1) ^ Math.imul((salt || 0) + 7, 0x85EBCA6B)) >>> 0);
const rc = (x, z, hw, hd) => ({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
const hit = (a, b, m) => { m = m || 0; return !(a.x1 + m <= b.x0 || b.x1 + m <= a.x0 || a.z1 + m <= b.z0 || b.z1 + m <= a.z0); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function setSeed(s) {
  SEED = (s >>> 0) || 1; cache = {}; kinds = []; evs = []; dims = []; zN = [0];
  const R = mulberry32(SEED ^ 0xABCDEF);
  for (let n = 0; n <= LAST; n++) kinds[n] = n === 0 ? 'start' : n === LAST ? 'library' : SEEKS.includes(n) ? 'seek' : 'normal';
  const free = m => m >= 1 && m < LAST && kinds[m] === 'normal' && !evs[m];
  function place(kind, first, step) {
    for (let b = first; b < LAST; b += step) {
      const hi = Math.min(b + step - 1, LAST - 1), span = hi - b + 1, o = Math.floor(R() * span);
      for (let k = 0; k < span; k++) { const m = b + (o + k) % span; if (free(m)) { evs[m] = kind; break; } }
    }
  }
  place('iron', 3, 8);       // mahzen + şalter + demir kapı
  place('eyes', 5, 9);       // Eyes
  place('ambush', 12, 10);   // Ambush
  place('lock', 2, 6);       // anahtarlı kapı
  place('rush', 3, 7);       // Rush: ~7 odada bir
  // koridor (otel katı): 2 adet, birbirinden uzak
  hall = [];
  { const cand = []; for (let m = 6; m <= 46; m++) if (kinds[m] === 'normal' && evs[m] !== 'iron' && evs[m] !== 'eyes') cand.push(m);
    const h1 = cand[Math.floor(R() * cand.length)]; hall[h1] = true;
    const c2 = cand.filter(m => Math.abs(m - h1) >= 12); if (c2.length) hall[c2[Math.floor(R() * c2.length)]] = true; }
  wind = [];
  for (let n = 0; n <= LAST; n++) wind[n] = kinds[n] === 'normal' && evs[n] !== 'iron' && !hall[n] && n >= 2 && rngFor(n, 3)() < 0.3;
  for (let n = 0; n <= LAST; n++) {
    const r = rngFor(n, 1), k = kinds[n], e = evs[n] || '';
    let W, D;
    if (k === 'start') { W = 12; D = 16; }
    else if (k === 'library') { W = 40; D = 55; }
    else if (k === 'seek') { W = 26; D = 46; }
    else if (hall[n]) { W = 30; D = 64; }
    else if (wind[n]) { W = 26; D = 40; }
    else if (e === 'iron') { W = 16; D = 28; }
    else { W = 12 + 2 * Math.floor(r() * 3); D = 18 + Math.floor(r() * 9); }
    dims[n] = { W, D, doorX: 0 };
    zN[n + 1] = zN[n] - D;
  }
  for (let n = 0; n <= LAST; n++) {
    const r = rngFor(n, 2), nw = dims[n + 1] ? dims[n + 1].W : dims[n].W, lim = Math.max(1, Math.min(dims[n].W, nw) / 2 - 2.6);
    dims[n].doorX = kinds[n] === 'library' ? -3 : kinds[n] === 'seek' ? Math.round((r() * 2 - 1) * lim) : SLOTS[Math.floor(r() * 3)];
  }
}
const zNear = n => zN[n], zFar = n => zN[n + 1];
const kindOf = n => kinds[n], evOf = n => evs[n] || '';
const dimOf = n => dims[n];
const entX = n => n === 0 ? 0 : dims[n - 1].doorX;

// ---------- erişilebilirlik (BFS) ----------
function reach(p, lvl, sx, sz, targets, bounds) {
  const g = 0.3, x0 = bounds.x0, z0 = bounds.z0, nx = Math.ceil((bounds.x1 - x0) / g), nz = Math.ceil((bounds.z1 - z0) / g);
  const sol = p.solids.filter(s => (s.lvl === 2 || s.lvl === lvl) && !s.dyn);
  const blocked = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + (i + .5) * g, z = z0 + (j + .5) * g; let b = 0;
    for (const s of sol) { const dx = Math.max(s.x0 - x, 0, x - s.x1), dz = Math.max(s.z0 - z, 0, z - s.z1); if (dx * dx + dz * dz < PR * PR) { b = 1; break; } }
    blocked[i * nz + j] = b;
  }
  const si = clamp(Math.floor((sx - x0) / g), 0, nx - 1), sj = clamp(Math.floor((sz - z0) / g), 0, nz - 1);
  const seen = new Uint8Array(nx * nz), q = [si * nz + sj]; seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], i = (c / nz) | 0, j = c % nz;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue; const id = ni * nz + nj; if (seen[id] || blocked[id]) continue; seen[id] = 1; q.push(id); }
  }
  return targets.every(t => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!seen[i * nz + j]) continue; const x = x0 + (i + .5) * g, z = z0 + (j + .5) * g;
      if ((x - t.x) ** 2 + (z - t.z) ** 2 <= (t.r || 1.3) ** 2) return true;
    } return false;
  });
}

// ---------- ortak: duvarlar + kapı ----------
const doorIdOf = (p, d) => d.real ? 'door' : d.kind === 'cellar' ? 'cdoor' : 'fake' + p.doors.indexOf(d);
function frame(p) {
  const { W, zN: a, zF: b } = p, t = 0.3, mw = p.bW / 2;
  // yan duvarlar: kapı boşlukları (sahte kapılar / mahzen kapısı)
  [['L', -W / 2 - t, -W / 2, -1], ['R', W / 2, W / 2 + t, 1]].forEach(([w, x0, x1, sd]) => {
    const lv = p.annexSide === sd ? 0 : 2, ds = p.doors.filter(d => d.wall === w).sort((q, r) => r.z - q.z); let cur = a;
    ds.forEach(d => { const z1 = d.z + DW / 2, z0 = d.z - DW / 2; if (cur > z1) p.solids.push({ x0, x1, z0: z1, z1: cur, lvl: lv }); p.solids.push({ x0, x1, z0, z1, lvl: lv, id: doorIdOf(p, d), dyn: true }); cur = z0; });
    if (cur > b) p.solids.push({ x0, x1, z0: b, z1: cur, lvl: lv });
  });
  // uzak duvar
  let prev = -mw - t;
  p.doors.filter(d => d.wall === 'F').sort((q, r) => q.x - r.x).forEach(d => {
    const d0 = d.x - DW / 2, d1 = d.x + DW / 2;
    p.solids.push({ x0: prev, x1: d0, z0: b - t, z1: b, lvl: 2 }, { x0: d0, x1: d1, z0: b - t, z1: b, lvl: 2, id: doorIdOf(p, d), dyn: true });
    prev = d1;
  });
  p.solids.push({ x0: prev, x1: mw + t, z0: b - t, z1: b, lvl: 2 });
  if (p.n === 0) {      // asansör girişi (yakın duvar)
    const e0 = -1.1, e1 = 1.1;
    p.solids.push({ x0: -W / 2 - t, x1: e0, z0: a, z1: a + t, lvl: 2 }, { x0: e1, x1: W / 2 + t, z0: a, z1: a + t, lvl: 2 }, { x0: e0, x1: e1, z0: a, z1: a + t, lvl: 2, id: 'elev', dyn: true });
    p.solids.push({ x0: -1.3, x1: -1.1, z0: a, z1: a + 2.7, lvl: 2 }, { x0: 1.1, x1: 1.3, z0: a, z1: a + 2.7, lvl: 2 }, { x0: -1.3, x1: 1.3, z0: a + 2.7, z1: a + 2.9, lvl: 2 });
  }
}
// duvar lambası (sconce): yön sn=[nx,nz] odanın içine bakar
const sconce = (x, z, sn, o) => Object.assign({ x, y: 2.35, z, sn, c: 0xffd9a8, i: 1, d: 14 }, o || {});

// ---------- kapılar: gerçek kapı uzak duvarda; sahte kapılar (seyrek) yan duvarlarda, yan yana DEĞİL ----------
function makeDoors(n, doorX, R, W, D, a, b, fakes) {
  const Dn = n + 1, ds = [{ x: doorX, z: b, wall: 'F', real: true, num: Dn }];
  if (fakes) {
    const pool = [Dn - 2, Dn - 1, Dn + 1, Dn + 2].filter(v => v >= 1 && v !== Dn).sort(() => R() - .5), cnt = 1 + (R() < .45 ? 1 : 0), sides = R() < .5 ? ['L', 'R'] : ['R', 'L'];
    for (let i = 0; i < cnt; i++) ds.push({ x: sides[i] === 'L' ? -W / 2 : W / 2, z: b + 5 + R() * (D - 10), wall: sides[i], real: false, num: pool.pop() || Dn + 3 });
  }
  return ds;
}
function genNormal(n, salt) {
  const k = kinds[n], e = evs[n] || '', { W, D, doorX } = dims[n], a = zN[n], b = zN[n + 1];
  const R = rngFor(n, 10 + salt);
  const p = { n, kind: k, ev: e, theme: k === 'start' ? 'hall' : THEMES[Math.floor(R() * THEMES.length)], W, D, zN: a, zF: b, doorX, entX: entX(n), bW: Math.max(W, dims[n + 1] ? dims[n + 1].W : W), solids: [], closets: [], drawers: [], props: [], lights: [], inter: [], paintings: [], windows: [], rugs: [], ok: true };
  p.dark = e === 'eyes' || (k === 'normal' && n > 3 && R() < 0.16 && e !== 'iron');
  p.spawn = { x: p.entX, z: a - 1.3 };
  p.doors = makeDoors(n, doorX, R, W, D, a, b, k === 'normal' && e !== 'iron' && n >= 2 && R() < .34);
  let annex = null;
  if (e === 'iron') {   // mahzen: yan duvardaki kapıdan inilen ayrı merdiven boşluğu
    const s = R() < .5 ? -1 : 1, zd = b + 9.5 + R() * (D - 14);
    annex = { s, zd }; p.annexSide = s; p.doors.push({ x: s * W / 2, z: zd, wall: s < 0 ? 'L' : 'R', real: false, kind: 'cellar', num: null });
  }
  frame(p);
  const zm = a - D * (0.4 + R() * 0.2), lane = [
    rc(p.entX, (a + zm) / 2, 1.4, (a - zm) / 2), rc((p.entX + doorX) / 2, zm, Math.abs(p.entX - doorX) / 2 + 1.4, 1.4), rc(doorX, (zm + b) / 2, 1.4, (zm - b) / 2)];
  const occ = [], inRoom = r => r.x0 >= -W / 2 - 0.001 && r.x1 <= W / 2 + 0.001 && r.z0 >= b - 0.001 && r.z1 <= a + 0.001;
  p.doors.forEach(d => { if (d.wall === 'L') occ.push(rc(-W / 2 + 1.1, d.z, 1.1, 1.5)); else if (d.wall === 'R') occ.push(rc(W / 2 - 1.1, d.z, 1.1, 1.5)); });
  const okSolid = (r, m) => inRoom(r) && !lane.some(l => hit(r, l)) && !occ.some(o => hit(r, o, m == null ? 0.12 : m));
  const okKeep = r => inRoom(r) && !occ.some(o => hit(r, o));
  const wallRect = (wall, w, d, t) => wall === 'L' ? { r: rc(-W / 2 + d / 2 + .07, t, d / 2, w / 2), face: '+x', kr: rc(-W / 2 + d + 0.55, t, 0.55, w / 2) }
    : wall === 'R' ? { r: rc(W / 2 - d / 2 - .07, t, d / 2, w / 2), face: '-x', kr: rc(W / 2 - d - 0.55, t, 0.55, w / 2) }
    : wall === 'N' ? { r: rc(t, a - d / 2 - .07, w / 2, d / 2), face: '-z', kr: rc(t, a - d - 0.55, w / 2, 0.55) }
    : { r: rc(t, b + d / 2 + .07, w / 2, d / 2), face: '+z', kr: rc(t, b + d + 0.55, w / 2, 0.55) };
  function onWall(walls, w, d, solid) {
    for (let i = 0; i < 60; i++) {
      const wall = walls[Math.floor(R() * walls.length)], side = wall === 'L' || wall === 'R';
      const t = side ? b + 1.2 + R() * (D - 2.4) : -W / 2 + 1.2 + R() * (W - 2.4), o = wallRect(wall, w, d, t);
      if (okSolid(o.r) && okKeep(o.kr)) { occ.push(o.r, o.kr); if (solid) p.solids.push(Object.assign({ lvl: 0 }, o.r)); return Object.assign(o, { x: (o.r.x0 + o.r.x1) / 2, z: (o.r.z0 + o.r.z1) / 2, wall }); }
    } return null;
  }
  function free(w, d, solid) {
    for (let i = 0; i < 40; i++) {
      const x = -W / 2 + 1 + w / 2 + R() * (W - 2 - w), z = b + 1 + d / 2 + R() * (D - 2 - d), r = rc(x, z, w / 2, d / 2);
      if (okSolid(r, 0.5)) { occ.push(r); if (solid) p.solids.push(Object.assign({ lvl: 0 }, r)); return { x, z, r }; }
    } return null;
  }
  // dolaplar (saklanma): artık çok daha fazla
  const nCl = e === 'rush' || e === 'ambush' ? 6 : e === 'eyes' ? 3 : 4;
  for (let i = 0; i < nCl; i++) { const o = onWall(['L', 'R', 'L', 'R', 'F', 'N'], 1.2, 0.9, true); if (o) p.closets.push({ id: 'c' + p.closets.length, x: o.x, z: o.z, face: o.face, w: 1.2, d: 0.9 }); }
  if (p.closets.length < (k === 'start' ? 0 : 3)) p.ok = false;
  const nDr = e === 'lock' ? 3 : 1 + Math.floor(R() * 2); let keyPut = false;
  for (let i = 0; i < nDr; i++) {
    const o = onWall(['L', 'R', 'F', 'N'], 1.1, 0.5, true); if (!o) continue;
    let loot = ''; if (e === 'lock' && !keyPut && (i === nDr - 1 || R() < .5)) { loot = 'key'; keyPut = true; } else if (R() < 0.045) loot = 'bandage';
    p.drawers.push({ id: 'd' + p.drawers.length, x: o.x, z: o.z, face: o.face, loot });
  }
  if (e === 'lock' && !keyPut) p.ok = false;
  const th = p.theme, want = th === 'storage' ? ['crate', 'crate', 'crate', 'shelf'] : th === 'bedroom' ? ['bed', 'armchair', 'lamp', 'plant'] : th === 'dining' ? ['dtable', 'lamp', 'plant', 'shelf'] : th === 'study' ? ['shelf', 'shelf', 'table', 'armchair', 'lamp'] : th === 'lounge' ? ['sofa', 'table', 'armchair', 'lamp', 'plant'] : ['plant', 'table', 'lamp', 'armchair'];
  if (k === 'start') want.length = 0;
  for (const kind of want) {
    const sz = { crate: [1, 1], shelf: [2, .45], bed: [2, 1.5], armchair: [.9, .9], lamp: [.4, .4], plant: [.55, .55], dtable: [2.2, 1.1], table: [1.5, .8], sofa: [2, .9] }[kind];
    const wallKind = kind === 'shelf' || kind === 'bed' || kind === 'sofa';
    const o = wallKind ? onWall(['L', 'R', 'F'], sz[0], sz[1], true) : free(sz[0], sz[1], true);
    if (!o) continue;
    const pr = { k: kind, x: o.x, z: o.z, w: sz[0], d: sz[1], face: o.face || '+z', rot: o.face ? 0 : (R() < .5 ? 0 : Math.PI / 2), seed: R() };
    p.props.push(pr);
    if (kind === 'lamp' && !(p.dark && R() < .6)) p.lights.push({ x: o.x, y: 1.55, z: o.z, c: 0xffd29a, i: p.dark ? .5 : .75, d: 10 });
  }
  if (k !== 'start') p.rugs.push({ x: 0, z: (a + b) / 2, w: W - 4.5, d: D - 7 }); else p.rugs.push({ x: 0, z: (a + b) / 2, w: 5, d: D - 5 });
  const busy = (side, z, hw) => p.closets.concat(p.drawers).some(q => (side < 0 ? q.x < -W / 2 + 1.2 : q.x > W / 2 - 1.2) && Math.abs(q.z - z) < hw + .9)
    || p.solids.some(q => q.lvl === 0 && !q.dyn && (side < 0 ? (q.x0 < -W / 2 + .8 && q.x1 > -W / 2) : (q.x1 > W / 2 - .8 && q.x0 < W / 2)) && z > q.z0 - hw && z < q.z1 + hw)
    || p.doors.some(d => d.wall === (side < 0 ? 'L' : 'R') && Math.abs(d.z - z) < hw + 1.3);
  const taken = (side, z, hw) => p.windows.concat(p.paintings).some(q => q.side === side && Math.abs(q.z - z) < hw + q.w / 2 + .9);
  const nW = k === 'start' ? 1 : 1 + Math.floor(R() * 3), nP = 1 + Math.floor(R() * 2);
  for (let i = 0; i < 60 && (p.windows.length < nW || p.paintings.length < nP); i++) {
    const side = R() < .5 ? -1 : 1, z = b + 1.6 + R() * (D - 3.2), isW = p.windows.length < nW, w = isW ? 1.5 : .9 + R() * .5;
    if (busy(side, z, w / 2) || taken(side, z, w / 2)) continue;
    (isW ? p.windows : p.paintings).push({ side, z, y: isW ? 1.6 : 1.7, w, h: isW ? 1.55 : .7 + R() * .4, seed: R() });
  }
  // duvar lambaları (tavan lambası yok)
  const nL = Math.max(2, Math.round(D / 6.5)); let li = 0;
  for (let z = a - 3.2; z > b + 1.8 && li < 7; z -= (D - 5) / nL) {
    const side = li % 2 ? -1 : 1; li++;
    if (busy(side, z, .45) || taken(side, z, .45) || (p.dark && li > 2)) continue;
    p.lights.push(sconce(side * (W / 2 - .2), z, [-side, 0], { i: p.dark ? .45 : 1.0, d: p.dark ? 9 : 14 }));
  }
  if (e === 'eyes') { p.eyes = { x: clamp((R() - .5) * (W - 4), -W / 2 + 2, W / 2 - 2), y: 1.9, z: b + D * (0.25 + R() * 0.2) }; p.lights.push({ x: p.eyes.x, y: 1.9, z: p.eyes.z, c: 0x8a6bff, i: .9, d: 11 }); }
  // ---- mahzen: yan duvardaki kapıdan düz yürüyüp inilen L biçimli merdiven + büyük karanlık mahzen
  if (annex) {
    const s = annex.s, zd = annex.zd, xw = s * W / 2, X = u => s * (W / 2 + u), UA = 3.85, UL = 5.65, T = .3, zB = zd - .9 - 4.5, cy = CELLAR_Y;
    const rcx = (xa, xb, za, zb2) => ({ x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb2), z1: Math.max(za, zb2) });
    const fx0 = s > 0 ? -W / 2 : X(UL + T), fx1 = s > 0 ? X(UL + T) : W / 2, CW = fx1 - fx0;
    p.cellar = { y: cy, fx0, fx1, shaft: { s, zd, xw, UA, UL, zB }, stairs: [
      Object.assign(rcx(X(0), X(UA), zd - .9, zd + .9), { ax: 'x', from: X(0), to: X(UA), y0: 0, y1: -1.4 }),
      Object.assign(rcx(X(UA), X(UL), zd - .9, zd + .9), { ax: 'x', from: X(UA), to: X(UL), y0: -1.4, y1: -1.4 }),
      Object.assign(rcx(X(UA), X(UL), zB, zd - .9), { ax: 'z', from: zd - .9, to: zB, y0: -1.4, y1: cy })] };
    // merdiven kuyusu duvarları (iki katta da geçerli)
    [rcx(xw, X(UL + T), zd + .9, zd + .9 + T), rcx(X(UL), X(UL + T), zB, zd + .9 + T), rcx(xw, X(UA), zd - .9 - T, zd - .9), rcx(X(UA - T), X(UA), zB, zd - .9)].forEach(r => p.solids.push(Object.assign({ lvl: 2 }, r)));
    p.solids.push(Object.assign({ lvl: 1 }, rcx(xw - .06, xw + .06, zd - 1.2, zd + 1.2)));
    // mahzen çevresi (alt kat)
    p.solids.push({ x0: fx0 - .3, x1: fx1 + .3, z0: a, z1: a + .3, lvl: 1 }, { x0: fx0 - .3, x1: fx1 + .3, z0: b - .3, z1: b, lvl: 1 }, { x0: fx0 - .3, x1: fx0, z0: b, z1: a, lvl: 1 }, { x0: fx1, x1: fx1 + .3, z0: b, z1: a, lvl: 1 });
    const exitR = rcx(X(UA) - s * 1.6, X(UL + T) + s * 1.6, zB - 3.2, zd + 1.4);
    const rows = 5, gapW = 5;
    for (let i = 0; i < rows; i++) {
      const z = b + D * (i + 1) / (rows + 1) + (R() - .5) * 1.4, fromLeft = (i + (R() < .3 ? 1 : 0)) % 2 === 0, len = CW - gapW - R() * 2.5;
      const r = { x0: fromLeft ? fx0 : fx1 - len, x1: fromLeft ? fx0 + len : fx1, z0: z - .15, z1: z + .15, lvl: 1, vis: 'wall' };
      if (!hit(r, exitR, 0)) p.solids.push(r);
    }
    for (let i = 0; i < 10; i++) { const r = rc(fx0 + 2 + R() * (CW - 4), b + 2 + R() * (D - 4), .45, .45); if (!p.solids.some(q => q.lvl === 1 && hit(r, q, 1.4)) && !hit(r, exitR, 0) && !(r.x0 < xw + 2.2 && r.x1 > xw - 2.2)) p.solids.push(Object.assign({ lvl: 1, vis: i < 5 ? 'pillar' : 'crate' }, r)); }
    const bxx = s > 0 ? fx0 + 3 : fx1 - 3; p.cellar.breaker = { x: bxx, z: b + .4, y: cy + 1.4 };
    p.cellar.lights = [{ x: X(UA + .9), y: cy + 2.3, z: zB - 1.5, c: 0xffa060, i: .5, d: 8, fl: 1 }, { x: (fx0 + fx1) / 2, y: cy + 2.5, z: b + D * .5, c: 0xff9a50, i: .38, d: 9, fl: 1 }, { x: bxx, y: cy + 2.4, z: b + 3, c: 0xff7a40, i: .5, d: 8, fl: 1 }, { x: (fx0 + fx1) / 2 + s * 2, y: cy + 2.5, z: b + D * .8, c: 0xff8a50, i: .3, d: 8, fl: 1 }];
    p.cellar.lights.forEach(l => p.lights.push(Object.assign({ cellar: 1 }, l)));
    p.lights.push({ x: X(UA + .9), y: 2.2, z: zd, c: 0xffc080, i: .55, d: 6, annex: 1 });
    p.inter.push({ id: 'breaker', kind: 'breaker', x: bxx, y: cy + 1.4, z: b + .5, r: 1.8 });
    p.ok = p.ok && reach(p, 1, X(4.75), zB - .8, [{ x: bxx, z: b + .5, r: 1.8 }], { x0: fx0, x1: fx1, z0: b, z1: a }) && reach(p, 0, p.entX, a - 1.3, [{ x: xw - s * 1.4, z: zd, r: 1.4 }], { x0: -W / 2, x1: W / 2, z0: b, z1: a });
  }
  p.closets.forEach(c => p.inter.push({ id: c.id, kind: 'closet', x: c.x, z: c.z, y: 1.1, r: 1.9 }));
  p.drawers.forEach(d => p.inter.push({ id: d.id, kind: 'drawer', x: d.x, z: d.z, y: .7, r: 1.7, loot: d.loot }));
  p.inter.push({ id: 'door', kind: 'door', x: doorX, z: b, y: 1.2, r: 2.1, iron: e === 'iron', locked: e === 'lock' });
  const T = [{ x: doorX, z: b + .6, r: 1 }]; p.closets.forEach(c => T.push({ x: c.x, z: c.z, r: 2.2 })); p.drawers.forEach(d => T.push({ x: d.x, z: d.z, r: 1.9 }));
  p.doors.filter(d => d.wall !== 'F').forEach(d => T.push({ x: d.x + (d.wall === 'L' ? 1 : -1), z: d.z, r: 1.2 }));
  if (!reach(p, 0, p.entX, a - 1.3, T, { x0: -W / 2, x1: W / 2, z0: b, z1: a })) p.ok = false;
  return p;
}

// ---------- ızgara tabanlı koridorlar (Seek ve kıvrımlı odalar) ----------
function carve(grid, W, D, u0, v0, u1, v1, hw) { const ua = Math.min(u0, u1) - hw, ub = Math.max(u0, u1) + hw, va = Math.min(v0, v1) - hw, vb = Math.max(v0, v1) + hw; for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) { const cu = c + .5, cv = r + .5; if (cu >= ua && cu <= ub && cv >= va && cv <= vb) grid[r * W + c] = 1; } }
function gridWalls(p) {
  const W = p.gridW, D = p.gridD, a = p.zN, grid = p.grid, cell = (c, r) => (c < 0 || r < 0 || c >= W || r >= D) ? 0 : grid[r * W + c];
  const wx = u => -W / 2 + u, wz = v => a - v, runs = [];
  for (let r = 1; r < D; r++) { let st = -1, kind = 0;
    for (let c = 0; c <= W; c++) { const up = c < W ? cell(c, r - 1) : 0, dn = c < W ? cell(c, r) : 0, e = (c < W && up !== dn) ? (up ? 1 : 2) : 0;
      if (e && e === kind) continue; if (st >= 0 && kind) runs.push({ h: 1, r, c0: st, c1: c, side: kind }); if (e) { st = c; kind = e; } else { st = -1; kind = 0; } } }
  for (let c = 0; c <= W; c++) { let st = -1, kind = 0;
    for (let r = 0; r <= D; r++) { const lf = r < D ? cell(c - 1, r) : 0, rt = r < D ? cell(c, r) : 0, e = (r < D && lf !== rt) ? (lf ? 1 : 2) : 0;
      if (e && e === kind) continue; if (st >= 0 && kind) runs.push({ h: 0, c, r0: st, r1: r, side: kind }); if (e) { st = r; kind = e; } else { st = -1; kind = 0; } } }
  // nz / nx: koridor (açık) tarafın yönü
  p.walls = runs.map(q => q.h ? { x0: wx(q.c0), x1: wx(q.c1), z0: wz(q.r), z1: wz(q.r), nz: q.side === 1 ? 1 : -1 } : { x0: wx(q.c), x1: wx(q.c), z0: wz(q.r1), z1: wz(q.r0), nx: q.side === 1 ? -1 : 1 });
  p.walls.forEach(w => {
    if (w.nz != null) { const z = w.z0; p.solids.push(w.nz > 0 ? { x0: w.x0, x1: w.x1, z0: z - .3, z1: z, lvl: 2 } : { x0: w.x0, x1: w.x1, z0: z, z1: z + .3, lvl: 2 }); }
    else { const x = w.x0; p.solids.push(w.nx < 0 ? { x0: x, x1: x + .3, z0: w.z0, z1: w.z1, lvl: 2 } : { x0: x - .3, x1: x, z0: w.z0, z1: w.z1, lvl: 2 }); }
  });
}
function mkPath(p, pts, ue) {
  const W = p.W, a = p.zN, b = p.zF, wx = u => -W / 2 + u, wz = v => a - v;
  p.path = [{ x: wx(pts[0][0]), z: a + 14 }].concat(pts.map(q => ({ x: wx(q[0]), z: wz(q[1]) })), [{ x: wx(ue), z: b - 1.5 }]);
  let acc = 0; p.path.forEach((q, i) => { if (i) acc += Math.hypot(q.x - p.path[i - 1].x, q.z - p.path[i - 1].z); q.s = acc; }); p.pathLen = acc;
}
function genSeek(n, salt) {
  const { W, D, doorX } = dims[n], a = zN[n], b = zN[n + 1], R = rngFor(n, 20 + salt);
  const p = { n, kind: 'seek', ev: 'seek', theme: 'hall', W, D, zN: a, zF: b, doorX, entX: entX(n), bW: Math.max(W, dims[n + 1].W), solids: [], closets: [], drawers: [], props: [], lights: [], inter: [], paintings: [], windows: [], rugs: [], dark: true, ok: true };
  p.spawn = { x: p.entX, z: a - 1.3 }; p.doors = [{ x: doorX, z: b, wall: 'F', real: true, num: n + 1 }];
  frame(p);
  const us = p.entX + W / 2, ue = doorX + W / 2, f = [7, 8, 7, 7], pts = [[us, 0]], stubs = [];
  let u = us, v = 0;
  for (let k = 0; k < 4; k++) {
    v += f[k]; pts.push([u, v]);
    let nu; if (k === 3) nu = ue; else { for (let t = 0; t < 40; t++) { nu = 4 + Math.floor(R() * (W - 8)); if (Math.abs(nu - u) >= 8) break; } }
    if (Math.abs(nu - u) < 6) { p.ok = false; nu = clamp(u + (u > W / 2 ? -9 : 9), 4, W - 4); }
    pts.push([nu, v]);
    const dir = Math.sign(nu - u) || 1;
    if (k < 3) { const end = nu + dir * 6; if (end > 3 && end < W - 3) stubs.push({ u: nu, v, dir, end }); }
    u = nu;
  }
  pts.push([ue, D]);
  if (!stubs.length) p.ok = false;
  const grid = new Uint8Array(W * D);
  for (let i = 0; i + 1 < pts.length; i++) carve(grid, W, D, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2);
  const kills = []; stubs.forEach(s => { carve(grid, W, D, s.u, s.v, s.end, s.v, 2); const ka = s.dir > 0 ? s.u + 4.6 : s.end - 2, kb = s.dir > 0 ? s.end + 2 : s.u - 4.6; kills.push({ x0: -W / 2 + ka, x1: -W / 2 + kb, z0: a - (s.v + 2), z1: a - (s.v - 2) }); });
  p.grid = grid; p.gridW = W; p.gridD = D; p.kills = kills; gridWalls(p); mkPath(p, pts, ue);
  for (let s = 6; s < p.pathLen - 14; s += 7) { const q = pathAt(p, s + 14); p.lights.push({ x: q.x, y: H - .5, z: q.z, c: 0xffd9a0, i: .7, d: 11, fl: 1 }); }
  stubs.forEach(s => p.lights.push({ x: -W / 2 + s.u + s.dir * 3, y: H - .6, z: a - s.v, c: 0xff2a1a, i: .5, d: 7 }));
  p.stubs = stubs.map(s => ({ x: -W / 2 + s.u + s.dir * 4, z: a - s.v, dir: s.dir }));
  p.inter.push({ id: 'door', kind: 'door', x: doorX, z: b, y: 1.2, r: 2.1 });
  return p;
}
function genWinding(n, salt) {
  const { W, D, doorX } = dims[n], a = zN[n], b = zN[n + 1], R = rngFor(n, 40 + salt), e = evs[n] || '';
  const p = { n, kind: 'normal', ev: e, theme: 'hall', W, D, zN: a, zF: b, doorX, entX: entX(n), bW: Math.max(W, dims[n + 1] ? dims[n + 1].W : W), solids: [], closets: [], drawers: [], props: [], lights: [], inter: [], paintings: [], windows: [], ok: true, winding: true };
  p.dark = e === 'eyes' || R() < .2; p.spawn = { x: p.entX, z: a - 1.3 }; p.doors = makeDoors(n, doorX, R, W, D, a, b, false); p.rugs = [];
  frame(p);
  const us = p.entX + W / 2, pts = [[us, 0]]; let u = us, v = 0;
  for (let k = 0; k < 3; k++) { v += 7; pts.push([u, v]); let nu = u; for (let t = 0; t < 40; t++) { nu = 4 + Math.floor(R() * (W - 8)); if (Math.abs(nu - u) >= 7) break; } if (Math.abs(nu - u) < 7) p.ok = false; pts.push([nu, v]); u = nu; }
  pts.push([u, D - 7], [W / 2, D - 7], [W / 2, D]);
  const grid = new Uint8Array(W * D);
  for (let i = 0; i + 1 < pts.length; i++) carve(grid, W, D, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2);
  for (let r = D - 6; r < D; r++) for (let c = 7; c < 19; c++) grid[r * W + c] = 1;
  p.grid = grid; p.gridW = W; p.gridD = D; gridWalls(p); mkPath(p, pts, W / 2);
  const carvedAt = (x, z) => { const c = Math.floor(x + W / 2), r = Math.floor(a - z); return c >= 0 && r >= 0 && c < W && r < D && grid[r * W + c]; };
  const rectCarved = r => [[r.x0 + .05, r.z0 + .05], [r.x1 - .05, r.z0 + .05], [r.x0 + .05, r.z1 - .05], [r.x1 - .05, r.z1 - .05], [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]].every(q => carvedAt(q[0], q[1]));
  const occ = [rc(p.entX, a - 1, 1.4, 1.4)]; p.doors.forEach(d => occ.push(rc(d.x, b + 1, 1.4, 1.3)));
  function onRun(w, d) {
    for (let i = 0; i < 120; i++) {
      const q = p.walls[Math.floor(R() * p.walls.length)], horiz = q.z0 === q.z1; let rect, keep, face;
      if (horiz) { const L = Math.abs(q.x1 - q.x0); if (L < w + .6) continue; const t = Math.min(q.x0, q.x1) + w / 2 + .3 + R() * (L - w - .6), z = q.z0;
        if (q.nz > 0) { face = '+z'; rect = { x0: t - w / 2, x1: t + w / 2, z0: z, z1: z + d }; keep = { x0: rect.x0, x1: rect.x1, z0: rect.z1, z1: rect.z1 + .9 }; }
        else { face = '-z'; rect = { x0: t - w / 2, x1: t + w / 2, z0: z - d, z1: z }; keep = { x0: rect.x0, x1: rect.x1, z0: rect.z0 - .9, z1: rect.z0 }; } }
      else { const L = Math.abs(q.z1 - q.z0); if (L < w + .6) continue; const t = Math.min(q.z0, q.z1) + w / 2 + .3 + R() * (L - w - .6), x = q.x0;
        if (q.nx > 0) { face = '+x'; rect = { x0: x, x1: x + d, z0: t - w / 2, z1: t + w / 2 }; keep = { x0: rect.x1, x1: rect.x1 + .9, z0: rect.z0, z1: rect.z1 }; }
        else { face = '-x'; rect = { x0: x - d, x1: x, z0: t - w / 2, z1: t + w / 2 }; keep = { x0: rect.x0 - .9, x1: rect.x0, z0: rect.z0, z1: rect.z1 }; } }
      if (rectCarved(rect) && rectCarved(keep) && !occ.some(o => hit(rect, o, .12) || hit(keep, o, 0))) { occ.push(rect, keep); p.solids.push(Object.assign({ lvl: 0 }, rect)); return { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2, face }; }
    } return null;
  }
  const nCl = e === 'rush' || e === 'ambush' ? 3 : 2;
  for (let i = 0; i < nCl; i++) { const o = onRun(1.2, .9); if (o) p.closets.push({ id: 'c' + p.closets.length, x: o.x, z: o.z, face: o.face, w: 1.2, d: .9 }); }
  if (!p.closets.length) p.ok = false;
  const nDr = e === 'lock' ? 3 : 1 + Math.floor(R() * 2); let keyPut = false;
  for (let i = 0; i < nDr; i++) { const o = onRun(1.1, .5); if (!o) continue; let loot = ''; if (e === 'lock' && !keyPut && (i === nDr - 1 || R() < .5)) { loot = 'key'; keyPut = true; } else if (R() < .045) loot = 'bandage'; p.drawers.push({ id: 'd' + p.drawers.length, x: o.x, z: o.z, face: o.face, loot }); }
  if (e === 'lock' && !keyPut) p.ok = false;
  [[-5.3, b + .8], [5.3, b + .8]].forEach(q => { p.props.push({ k: 'plant', x: q[0], z: q[1], w: .6, d: .6, face: '+z', rot: 0, seed: R() }); p.solids.push(Object.assign({ lvl: 0 }, rc(q[0], q[1], .3, .3))); });
  for (let s = 5; s < p.pathLen - 12; s += 8) { const q = pathAt(p, s + 14); p.lights.push({ x: q.x, y: H - .6, z: q.z, c: 0xffe0b0, i: p.dark ? .5 : .95, d: 13 }); }
  p.lights.push({ x: 0, y: H - .6, z: b + 3, c: 0xffe0b0, i: p.dark ? .5 : 1, d: 14 });
  if (e === 'eyes') { const q = pathAt(p, p.pathLen * .55); p.eyes = { x: q.x, y: 1.9, z: q.z }; p.lights.push({ x: q.x, y: 1.9, z: q.z, c: 0x8a6bff, i: .9, d: 11 }); }
  p.closets.forEach(c => p.inter.push({ id: c.id, kind: 'closet', x: c.x, z: c.z, y: 1.1, r: 1.9 }));
  p.drawers.forEach(d => p.inter.push({ id: d.id, kind: 'drawer', x: d.x, z: d.z, y: .7, r: 1.7, loot: d.loot }));
  p.inter.push({ id: 'door', kind: 'door', x: doorX, z: b, y: 1.2, r: 2.1, locked: e === 'lock' });
  const T = [{ x: doorX, z: b + .6, r: 1 }]; p.closets.forEach(c => T.push({ x: c.x, z: c.z, r: 2.2 })); p.drawers.forEach(d => T.push({ x: d.x, z: d.z, r: 1.9 }));
  if (!reach(p, 0, p.entX, a - 1.3, T, { x0: -W / 2, x1: W / 2, z0: b, z1: a })) p.ok = false;
  return p;
}
function pathAt(p, s) { const P = p.path; s = clamp(s, 0, p.pathLen); for (let i = 1; i < P.length; i++) if (s <= P[i].s) { const t = (s - P[i - 1].s) / Math.max(1e-6, P[i].s - P[i - 1].s); return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, z: P[i - 1].z + (P[i].z - P[i - 1].z) * t, i }; } const q = P[P.length - 1]; return { x: q.x, z: q.z, i: P.length - 1 }; }
function project(p, x, z) {
  const P = p.path; let best = { s: 0, d: 1e9 };
  for (let i = 1; i < P.length; i++) {
    const ax = P[i - 1].x, az = P[i - 1].z, bx = P[i].x, bz = P[i].z, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { s: P[i - 1].s + Math.sqrt(L2) * t, d };
  }
  return best;
}

// ---------- Kütüphane (oda 50): büyük, raflı labirent + Figure ağı ----------
function genLibrary(n, salt) {
  const { W, D } = dims[n], a = zN[n], b = zN[n + 1], R = rngFor(n, 30 + salt), dX = dims[n].doorX;
  const p = { n, kind: 'library', ev: 'library', theme: 'library', W, D, zN: a, zF: b, doorX: dX, entX: entX(n), bW: W, solids: [], closets: [], drawers: [], props: [], lights: [], inter: [], paintings: [], windows: [], rugs: [], dark: false, ok: true };
  p.spawn = { x: p.entX, z: a - 1.3 }; p.doors = [{ x: dX, z: b, wall: 'F', real: true, num: 51 }];
  frame(p); const frameN = p.solids.length;
  // Doors wiki kütüphane haritasının birebir kopyası (px -> metre)
  const X = my => (my - 278) * .105, Z = mx => a - (mx - 138) * .105;
  const bx2 = (mx0, mx1, my0, my1) => ({ x0: X(my0), x1: X(my1), z0: Z(mx1), z1: Z(mx0) });
  const SH = [[148, 160, 330, 466], [212, 224, 330, 438], [262, 274, 325, 405], [207, 222, 110, 208], [258, 275, 112, 206], [144, 152, 92, 172],
    [285, 440, 330, 346], [330, 398, 452, 462], [320, 390, 384, 400], [498, 510, 114, 165], [558, 622, 175, 189], [584, 593, 104, 160], [485, 497, 232, 292], [560, 655, 316, 330], [588, 599, 380, 440]].map(q => bx2(...q));
  const TB = [[333, 410, 113, 130], [335, 358, 160, 210], [392, 415, 163, 208], [366, 383, 208, 220]].map(q => bx2(...q));
  SH.forEach(r => { p.solids.push(Object.assign({ lvl: 0 }, r)); p.props.push({ k: 'bigshelf', x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0 }); });
  TB.forEach((r, i) => { p.solids.push(Object.assign({ lvl: 0 }, r)); p.props.push({ k: i === 0 ? 'desk' : 'dtable', x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0, face: '+z', rot: 0, seed: .3 }); });
  p.rugs.push({ x: 0, z: (a + b) / 2, w: W - 8, d: D - 10 });
  // kod kitapları: 8 aday noktadan 5'i
  const SPOTS = [[225, 160], [582, 122], [568, 188], [358, 327], [160, 405], [272, 401], [363, 453], [590, 418]];
  const digs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => R() - .5).slice(0, 8), pool = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => R() - .5), bookSyms = pool.slice(0, 5);
  p.lib = { symbols: SYM, digits: digs, bookSyms, code: bookSyms.map(s => digs[s]).join('') };
  const pick = SPOTS.map((q, i) => i).sort(() => R() - .5).slice(0, 5); p.books = [];
  pick.forEach((si, o) => {
    const sx = X(SPOTS[si][1]), sz = Z(SPOTS[si][0]); let best = null, bd = 1e9;
    SH.forEach(r => { const d = Math.hypot(Math.max(r.x0 - sx, 0, sx - r.x1), Math.max(r.z0 - sz, 0, sz - r.z1)); if (d < bd) { bd = d; best = r; } });
    const r = best, zc = (r.z0 + r.z1) / 2, xc = (r.x0 + r.x1) / 2, xl = (r.x1 - r.x0) >= (r.z1 - r.z0);
    let face, x, z;
    if (xl) { const f = sz >= zc ? 1 : -1; face = f > 0 ? '+z' : '-z'; x = clamp(sx, r.x0 + .5, r.x1 - .5); z = zc + f * ((r.z1 - r.z0) / 2 + .02); }
    else { const f = sx >= xc ? 1 : -1; face = f > 0 ? '+x' : '-x'; z = clamp(sz, r.z0 + .5, r.z1 - .5); x = xc + f * ((r.x1 - r.x0) / 2 + .02); }
    const nx = face === '+x' ? 1 : face === '-x' ? -1 : 0, nz = face === '+z' ? 1 : face === '-z' ? -1 : 0;
    p.books.push({ id: 'b' + o, order: o, sym: bookSyms[o], x, z, face, y: 1.3 + R() * .5 });
    p.inter.push({ id: 'b' + o, kind: 'book', x: x + nx * 1.1, z: z + nz * 1.1, y: 1.4, r: 1.9, order: o });
  });
  // dolaplar: duvarlar boyunca
  const walls = [];
  for (let z = a - 4; z > b + 4; z -= 3.2) { walls.push({ x: -W / 2 + .52, z, face: '+x' }, { x: W / 2 - .52, z, face: '-x' }); }
  for (let x = -W / 2 + 4; x < W / 2 - 3; x += 3.5) { walls.push({ x, z: b + .52, face: '+z' }); walls.push({ x, z: a - .52, face: '-z' }); }
  walls.sort(() => R() - .5);
  const allSol = () => p.solids.slice(frameN).filter(q => q.lvl !== 1 && !q.dyn);
  for (const w of walls) {
    if (p.closets.length >= 9) break;
    const ex = w.face === '+x' || w.face === '-x', r = ex ? rc(w.x, w.z, .45, .6) : rc(w.x, w.z, .6, .45);
    if (w.z > a - 3 || w.z < b + 3.5 || Math.abs(w.x - dX) < 3 && w.z < b + 5 || hit(r, rc(W / 2 - 1.2, a - 3, 1.3, 1.6)) || hit(r, rc(p.entX, a - 1, 2, 2))) continue;
    if (allSol().some(q => hit(r, q, .9))) continue;
    p.closets.push({ id: 'c' + p.closets.length, x: w.x, z: w.z, face: w.face, w: 1.2, d: .9, rect: r }); p.solids.push(Object.assign({ lvl: 0 }, r));
  }
  if (p.closets.length < 5) p.ok = false;
  p.closets.forEach(c => { delete c.rect; p.inter.push({ id: c.id, kind: 'closet', x: c.x, z: c.z, y: 1.1, r: 1.9 }); });
  p.poster = { x: W / 2, z: a - 3, wall: 'R' };
  p.inter.push({ id: 'poster', kind: 'poster', x: W / 2 - 1.2, z: a - 3, y: 1.6, r: 2.4 });
  p.inter.push({ id: 'door', kind: 'door', x: dX, z: b, y: 1.2, r: 2.4, keypad: true });
  for (let z = a - 7; z > b + 4; z -= 11) [-W / 2 + .3, W / 2 - .3].forEach((x, i) => p.lights.push(sconce(x, z, [i ? -1 : 1, 0], { i: .9, d: 14 })));
  for (let z = a - 12; z > b + 6; z -= 14) [-9, 3, 12].forEach(x => p.lights.push({ x, y: H - .7, z, c: 0xffd9a0, i: .75, d: 14 }));
  // Figure gezinti ağı
  const fr = (x, z) => { for (const s of p.solids) { if (s.lvl === 1 || s.dyn) continue; const dx = Math.max(s.x0 - x, 0, x - s.x1), dz = Math.max(s.z0 - z, 0, z - s.z1); if (dx * dx + dz * dz < .81) return false; } return true; };
  const pts = [], idx = {}, S = 2;
  for (let x = -W / 2 + 2; x <= W / 2 - 2 + .01; x += S) for (let z = a - 2; z >= b + 2 - .01; z -= S) if (fr(x, z)) { idx[x + ',' + z] = pts.length; pts.push({ x, z }); }
  const adj = pts.map(() => []);
  pts.forEach((q, i) => [[S, 0], [0, -S]].forEach(([dx, dz]) => { const j = idx[(q.x + dx) + ',' + (q.z + dz)]; if (j != null && fr(q.x + dx / 2, q.z + dz / 2)) { adj[i].push(j); adj[j].push(i); } }));
  p.nav = { pts, adj }; const fx = X(372), fz = Z(247); let bi = 0, bd = 1e9; pts.forEach((q, i) => { const d = Math.hypot(q.x - fx, q.z - fz); if (d < bd) { bd = d; bi = i; } }); p.figure = { x: pts[bi].x, z: pts[bi].z };
  const T = p.inter.filter(i => i.kind !== 'door').map(i => ({ x: i.x, z: i.z, r: i.r })); T.push({ x: dX, z: b + .8, r: 1.2 });
  p.ok = p.ok && pts.length > 80 && reach(p, 0, p.entX, a - 1.3, T, { x0: -W / 2, x1: W / 2, z0: b, z1: a });
  return p;
}

// ---------- koridor (otel katı): ortada uzun koridor, iki yanda yatak odaları ----------
function genHall(n, salt) {
  const { W, D, doorX } = dims[n], a = zN[n], b = zN[n + 1], R = rngFor(n, 50 + salt), e = evs[n] || '';
  const p = { n, kind: 'normal', ev: e, theme: 'hall', W, D, zN: a, zF: b, doorX, entX: entX(n), bW: Math.max(W, dims[n + 1] ? dims[n + 1].W : W), solids: [], closets: [], drawers: [], props: [], lights: [], inter: [], paintings: [], windows: [], rugs: [], ok: true, winding: true, hall: true };
  p.dark = e === 'eyes' ? true : R() < .12; p.spawn = { x: p.entX, z: a - 1.3 };
  p.doors = [{ x: doorX, z: b, wall: 'F', real: true, num: n + 1 }]; frame(p);
  const grid = new Uint8Array(W * D), set = (c0, c1, r0, r1) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) grid[r * W + c] = 1; };
  set(0, W - 1, 0, 3); set(0, W - 1, D - 4, D - 1); set(11, 18, 0, D - 1);
  const rooms = [];
  for (let k = 0; k < 7; k++) { const r0 = 4 + k * 8; set(2, 9, r0, r0 + 5); set(20, 27, r0, r0 + 5); set(10, 10, r0 + 2, r0 + 3); set(19, 19, r0 + 2, r0 + 3); rooms.push(r0); }
  p.grid = grid; p.gridW = W; p.gridD = D; gridWalls(p);
  p.path = [{ x: p.entX, z: a + 14, s: 0 }, { x: p.entX, z: a - 2, s: 16 }, { x: doorX, z: a - D + 2, s: 16 + D - 4 }, { x: doorX, z: b - 1.5, s: 16 + D - 2.5 }]; p.pathLen = p.path[3].s;
  const wx = c => -W / 2 + c, wz = r => a - r, occ = [];
  const sol = (r) => { p.solids.push(Object.assign({ lvl: 0 }, r)); occ.push(r); };
  let keyPut = false; const nBed = 14, keyAt = e === 'lock' ? Math.floor(R() * nBed) : -1; let bi = 0;
  rooms.forEach(r0 => [-1, 1].forEach(sd => {
    const xo = sd < 0 ? wx(2) : wx(28), xi = sd < 0 ? wx(10) : wx(20), zN0 = wz(r0), zS0 = wz(r0 + 6), fo = sd < 0 ? '+x' : '-x', fi = sd < 0 ? '-x' : '+x';
    // yatak (baş ucu dış duvara)
    const bxx = xo + sd * -1 * 1.1 - sd * 0 + (sd < 0 ? .07 : -.07), bz = zN0 - 1.3;
    p.props.push({ k: 'bed', x: sd < 0 ? xo + 1.12 : xo - 1.12, z: bz, w: 1.6, d: 2.1, face: fo, seed: R() }); sol(rc(sd < 0 ? xo + 1.12 : xo - 1.12, bz, 1.05, .8));
    // komodin lambası
    p.props.push({ k: 'lamp', x: sd < 0 ? xo + .4 : xo - .4, z: bz + 1.3, w: .4, d: .4, face: '+z', rot: 0, seed: .5 }); sol(rc(sd < 0 ? xo + .4 : xo - .4, bz + 1.3, .2, .2));
    p.lights.push({ x: sd < 0 ? xo + .5 : xo - .5, y: 1.5, z: bz + 1.3, c: 0xffcf90, i: p.dark ? .45 : .7, d: 8 });
    // çekmeceli komod (kuzey duvarı), dolap (güney duvarı)
    const dx = (xo + xi) / 2 + sd * .6, dr = rc(dx, zN0 - .25 - .07, .55, .25); sol(dr);
    let loot = ''; if (bi === keyAt) { loot = 'key'; keyPut = true; } else if (R() < .05) loot = 'bandage';
    p.drawers.push({ id: 'd' + p.drawers.length, x: dx, z: (dr.z0 + dr.z1) / 2, face: '-z', loot }); bi++;
    if (R() < .8) { const cx = (xo + xi) / 2 - sd * .4, cr = rc(cx, zS0 + .45 + .07, .6, .45); sol(cr); p.closets.push({ id: 'c' + p.closets.length, x: cx, z: (cr.z0 + cr.z1) / 2, face: '+z', w: 1.2, d: .9 }); }
    p.rugs.push({ x: (xo + xi) / 2, z: (zN0 + zS0) / 2, w: 4.2, d: 3.2 });
    if (R() < .5) { p.props.push({ k: 'armchair', x: sd < 0 ? xi - .9 : xi + .9, z: zS0 + 1, w: .9, d: .9, face: fo, seed: R() }); sol(rc(sd < 0 ? xi - .9 : xi + .9, zS0 + 1, .45, .45)); }
    if (R() < .6) p.paintings.push({ side: sd, z: zN0 - 3, y: 1.8, w: 1.0, h: .7, seed: R(), hall: 1 });
  }));
  if (e === 'lock' && !keyPut) p.ok = false;
  // koridor: halı yolluk, bitkiler, duvar lambaları
  p.rugs.push({ x: 0, z: (a + b) / 2, w: 3, d: D - 8 });
  for (let r = 4; r < D - 6; r += 8) [-1, 1].forEach(sd => { p.lights.push(sconce(sd * 3.8, wz(r + 6.6), [-sd, 0], { i: p.dark ? .5 : 1, d: p.dark ? 9 : 12 })); });
  [[-3.2, 5], [3.2, 5], [-3.2, D - 5], [3.2, D - 5]].forEach(q => { p.props.push({ k: 'plant', x: q[0], z: wz(q[1]), w: .55, d: .55, face: '+z', rot: 0, seed: R() }); sol(rc(q[0], wz(q[1]), .3, .3)); });
  p.props.push({ k: 'table', x: 3.4, z: wz(D / 2), w: .5, d: 1.2, face: '+z', rot: Math.PI / 2, seed: .2 }); 
  p.closets.forEach(c => p.inter.push({ id: c.id, kind: 'closet', x: c.x, z: c.z, y: 1.1, r: 1.9 }));
  p.drawers.forEach(d => p.inter.push({ id: d.id, kind: 'drawer', x: d.x, z: d.z, y: .7, r: 1.7, loot: d.loot }));
  p.inter.push({ id: 'door', kind: 'door', x: doorX, z: b, y: 1.2, r: 2.1, locked: e === 'lock' });
  if (e === 'eyes') { p.eyes = { x: 0, y: 1.9, z: a - D * .5 }; p.lights.push({ x: 0, y: 1.9, z: p.eyes.z, c: 0x8a6bff, i: .9, d: 11 }); }
  const T = [{ x: doorX, z: b + .6, r: 1 }]; p.closets.forEach(c => T.push({ x: c.x, z: c.z, r: 2.2 })); p.drawers.forEach(d => T.push({ x: d.x, z: d.z, r: 1.9 }));
  p.ok = p.ok && reach(p, 0, p.entX, a - 1.3, T, { x0: -W / 2, x1: W / 2, z0: b, z1: a });
  return p;
}

function room(n) {
  if (cache[n]) return cache[n];
  const k = kinds[n]; let p = null;
  for (let s = 0; s < 150; s++) { p = k === 'seek' ? genSeek(n, s) : k === 'library' ? genLibrary(n, s) : hall[n] ? genHall(n, s) : wind[n] && s < 100 ? genWinding(n, s) : genNormal(n, s); if (p.ok) break; }
  p.final = p.ok; return (cache[n] = p);
}

// ---------- otel lobisi (menü modu; oda 0'ın yerine) ----------
function hotel() {
  const W = 14, D = 18, a = 0, b = -D, p = { n: 0, kind: 'hotel', ev: '', theme: 'hotel', W, D, zN: a, zF: b, doorX: 0, entX: 0, bW: W, solids: [], closets: [], drawers: [], props: [], lights: [], inter: [], paintings: [], windows: [], rugs: [], dark: false, ok: true };
  p.spawn = { x: 0, z: b + 3.2 }; p.doors = [{ x: 0, z: b, wall: 'F', real: true, num: 0, hotel: true }];
  frame(p);
  // dış mekân: teras, çim, göl, iskele
  p.out = { x0: -16, x1: 16, zT: b, zLake: -44, zEnd: -61, pier: 1.3 };
  p.solids.push({ x0: -17, x1: -16, z0: -62, z1: b - .3, lvl: 2 }, { x0: 16, x1: 17, z0: -62, z1: b - .3, lvl: 2 }, { x0: -17, x1: 17, z0: -62, z1: -61, lvl: 2 }, { x0: -16, x1: -1.3, z0: -61, z1: -44, lvl: 2 }, { x0: 1.3, x1: 16, z0: -61, z1: -44, lvl: 2 }, { x0: -1.3, x1: 1.3, z0: -62, z1: -59.7, lvl: 2 });
  [[-9, -27], [9, -30], [-12, -36], [11, -22], [-6, -40], [13, -40], [-14, -6], [15, -9], [-18, -20], [19, -26], [-22, -34], [24, -14], [-11, 6], [12, 7], [-28, -8], [30, -30]].forEach(q => { p.props.push({ k: 'tree', x: q[0], z: q[1], w: 1, d: 1, face: '+z', rot: 0, seed: (q[0] * 7 + q[1]) % 1 }); p.solids.push(Object.assign({ lvl: 2 }, rc(q[0], q[1], .35, .35))); });
  [[-4, -22], [4, -22], [-4, -34], [4, -34], [-1.1, -47], [1.1, -53], [-5, -20], [5, -20]].forEach(q => p.lights.push({ x: q[0], y: 3.4, z: q[1], c: 0xffd8a0, i: .8, d: 12, out: 1 }));
  p.props.push({ k: 'bench', x: -6, z: -30, w: 1.8, d: .6, face: '+z', rot: 0, seed: .3 }); p.solids.push(Object.assign({ lvl: 2 }, rc(-6, -30, .9, .3)));
  const S = (r, face) => { p.solids.push(Object.assign({ lvl: 0 }, r)); };
  const add = (k, x, z, w, d, rot, solid) => { p.props.push({ k, x, z, w, d, rot: rot || 0, face: '+z', seed: .5 }); if (solid) S(rc(x, z, rot ? d / 2 : w / 2, rot ? w / 2 : d / 2)); };
  add('desk', -4.2, -6.2, 3.6, 1.1, 0, true);
  add('sofa', 4.6, -6, 2.2, .95, Math.PI / 2, true); add('sofa', 4.6, -9.4, 2.2, .95, Math.PI / 2, true); add('table', 3.3, -7.7, .9, .9, 0, true);
  [[-6.2, -1.2], [6.2, -1.2], [-6.2, -16.8], [6.2, -16.8]].forEach(q => add('plant', q[0], q[1], .6, .6, 0, true));
  add('rug', 0, -9, 5, 7, 0, false);
  add('armchair', -5.3, -11.5, .95, .95, 0, true);
  p.lights.push({ x: 0, y: H - .6, z: -4, c: 0xffe3b5, i: 1.3, d: 20 }, { x: 0, y: H - .6, z: -12.5, c: 0xffe3b5, i: 1.2, d: 20 }, { x: -4.2, y: 1.7, z: -6.2, c: 0xffcf90, i: .6, d: 9 });
  p.paintings.push({ side: -1, z: -4.5, y: 1.8, w: 1.4, h: 1, seed: .2 }, { side: 1, z: -3.5, y: 1.8, w: 1.2, h: .9, seed: .7 }, { side: -1, z: -13, y: 1.8, w: 1.2, h: .9, seed: .4 });
  p.inter.push({ id: 'elev', kind: 'elev', x: 0, z: -1.1, y: 1.2, r: 3.2 }, { id: 'door', kind: 'door', x: 0, z: b, y: 1.2, r: 2.1, hotel: true });
  return p;
}

const api = { H, DW, DH, PR, LAST, SEEKS, CELLAR_Y, SYM, mulberry32, setSeed, zNear, zFar, kindOf, evOf, dimOf, entX, room, hotel, SLOTS, pathAt, project, reach };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
