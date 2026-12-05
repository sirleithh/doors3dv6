// DOORS 3D — Oda inşa edici. Plan (saf veri) -> THREE sahnesi.
// Duvarlar tek düzlem (DoubleSide) + kalın kutu çerçeveler: eş-düzlemli yüzey / dışarıda kalan boşluk / ışınlanma duvarı YOK.
'use strict';
const World = (() => {
const { M, T, bx, cyl, wallQuad, flat, sprite, FACE } = Gfx, P = Plan, H = P.H, DW = P.DW, DH = P.DH;
const pad = n => String(n).padStart(3, '0');
const sphere = (parent, r, mat, x, y, z) => { const g = new THREE.SphereGeometry(r, 12, 10); g.userData.own = true; const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); parent.add(m); return m; };
const WALLI = { lounge: 0, bedroom: 1, dining: 2, study: 3, storage: 3, hall: 0, hotel: 3, library: 3 };

// ---------- mobilyalar (yerel çerçeve: genişlik x, derinlik z, ön = +z) ----------
function mkProp(pr) {
  const g = new THREE.Group(), w = pr.w, d = pr.d, fab = M.fabric[Math.floor((pr.seed || 0) * 4) % 4];
  g.position.set(pr.x, 0, pr.z); g.rotation.y = (pr.face ? FACE[pr.face] : 0) + (pr.rot || 0);
  switch (pr.k) {
    case 'crate': { const s = .92; bx(g, s, s, s, M.woodD, 0, 0, 0); bx(g, s * .62, s * .62, s * .62, M.wood, .08, s, -.05); bx(g, s + .04, .06, .12, M.wood, 0, .2, s / 2 - .02); bx(g, s + .04, .06, .12, M.wood, 0, .68, s / 2 - .02); break; }
    case 'shelf': {
      bx(g, w, 1.9, .04, M.woodD, 0, 0, -d / 2 + .02); bx(g, .05, 1.9, d, M.wood, -(w / 2 - .025), 0, 0); bx(g, .05, 1.9, d, M.wood, w / 2 - .025, 0, 0);
      bx(g, w - .12, 1.8, d - .12, M.books, 0, .06, -.03);
      for (let i = 0; i < 5; i++) bx(g, w - .04, .045, d - .03, M.wood, 0, .02 + i * .46, -.005 + 0);
      bx(g, w + .04, .05, d + .04, M.wood, 0, 1.9, 0); break; }
    case 'bigshelf': {
      const long = Math.max(w, d), segs = Math.ceil(long / 1.5), sl = long / segs;
      for (let i = 0; i < segs; i++) { const c = -long / 2 + sl * (i + .5); if (w > d) bx(g, sl - .01, 2.9, d, M.books, c, 0, 0); else bx(g, w, 2.9, sl - .01, M.books, 0, 0, c); }
      if (w > d) bx(g, w + .06, .08, d + .06, M.woodD, 0, 2.9, 0); else bx(g, w + .06, .08, d + .06, M.woodD, 0, 2.9, 0);
      break; }
    case 'bed': {
      bx(g, w, .34, d, M.woodD, 0, 0, 0); bx(g, w - .1, .22, d - .1, M.fabric[3], 0, .34, .02); bx(g, w - .08, .05, d * .62, fab, 0, .56, d * .17);
      bx(g, .7, .14, .42, M.ceil, -.45, .56, -d / 2 + .4); bx(g, .7, .14, .42, M.ceil, .45, .56, -d / 2 + .4); bx(g, w, .95, .08, M.wood, 0, 0, -d / 2 + .04 - .02); break; }
    case 'armchair': case 'sofa': {
      bx(g, w, .38, d, fab, 0, .12, 0); bx(g, w, .6, .22, fab, 0, .4, -d / 2 + .11 + .005); bx(g, .16, .3, d - .1, fab, -w / 2 + .08 - .01, .38, .02); bx(g, .16, .3, d - .1, fab, w / 2 - .08 + .01, .38, .02);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(q => bx(g, .06, .14, .06, M.woodD, q[0] * (w / 2 - .08), 0, q[1] * (d / 2 - .08))); break; }
    case 'lamp': { cyl(g, .16, .18, .03, M.brass, 0, 0, 0); cyl(g, .018, .018, 1.4, M.brass, 0, .03, 0, 8); const s = cyl(g, .17, .27, .3, M.shade, 0, 1.28, 0, 14); break; }
    case 'plant': { plantModel(g, pr.seed || .5, pr.big ? 1.25 : 1); break; }
    case 'tree': { treeModel(g, pr.seed || .5); break; }
    case 'bench': { bx(g, w, .06, d, M.wood, 0, .45, 0); bx(g, w, .38, .05, M.wood, 0, .5, -d / 2 + .04).rotation.x = -.15; [-1, 1].forEach(q => { bx(g, .06, .45, d - .06, M.iron, q * (w / 2 - .06), 0, 0); }); break; }
    case 'dtable': case 'table': {
      bx(g, w, .07, d, M.wood, 0, .74, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(q => bx(g, .09, .74, .09, M.woodD, q[0] * (w / 2 - .12), 0, q[1] * (d / 2 - .12)));
      if (pr.k === 'dtable') { bx(g, w * .7, .01, .5, M.ceil, 0, .815, 0); cyl(g, .035, .035, .26, M.brass, -.3, .81, 0, 8); cyl(g, .035, .035, .26, M.brass, .3, .81, 0, 8); [-.9, .9].forEach(x => { bx(g, .5, .45, .5, M.fabric[1], x, 0, d / 2 + .1); }); }
      else { bx(g, .3, .16, .22, M.books, .1, .81, 0); }
      break; }
    case 'desk': { bx(g, w, 1.0, d - .3, M.woodD, 0, 0, -.1); bx(g, w + .1, .07, d, M.wood, 0, 1.0, 0); cyl(g, .07, .09, .06, M.brass, -.8, 1.07, .1, 12); bx(g, .35, .24, .25, M.metal, .9, 1.07, 0); break; }
    case 'rug': { bx(g, w, .025, d, M.rug[Math.floor((pr.seed || 0) * 3) % 3], 0, 0, 0); break; }
  }
  return g;
}
function mkCloset() {
  const g = new THREE.Group(), t = .04;
  bx(g, 1.2, 2.3, t, M.woodD, 0, 0, -.45 + t / 2); bx(g, t, 2.3, .9, M.wood, -.58, 0, 0); bx(g, t, 2.3, .9, M.wood, .58, 0, 0);
  bx(g, 1.14, .05, .9, M.wood, 0, 2.25, 0); bx(g, 1.14, .04, .86, M.inside, 0, .02, 0);
  bx(g, 1.2, 1.38, t, M.wood, 0, .02, .45 - t / 2); bx(g, 1.2, .6, t, M.wood, 0, 1.7, .45 - t / 2);
  [-.29, .29].forEach(x => { bx(g, .5, 1.0, t + .02, M.woodD, x, .2, .45 - t / 2); bx(g, .5, .34, t + .02, M.woodD, x, 1.82, .45 - t / 2); });
  bx(g, 1.26, .08, .96, M.wood, 0, 2.3, 0); bx(g, .04, .14, .06, M.brass, -.05, .95, .47); bx(g, .04, .14, .06, M.brass, .05, .95, .47);
  return g;
}
function mkDresser(loot) {
  const g = new THREE.Group(), d = new THREE.Group(); bx(g, 1.1, .8, .5, M.wood, 0, 0, 0); bx(g, 1.16, .05, .56, M.woodD, 0, .8, 0);
  [0, 1, 2].forEach(i => { const f = i === 2 ? d : g; bx(f, 1.0, .21, .5 + .03, M.woodD, 0, .06 + i * .24, 0); bx(f, .22, .03, .06, M.brass, 0, .15 + i * .24, .28); });
  g.add(d); g.userData.drawer = d; return g;
}
function mkBreaker() {
  const g = new THREE.Group(); bx(g, .6, .85, .14, M.metal, 0, 0, 0); bx(g, .5, .75, .03, M.iron, 0, .05, .08);
  const lever = new THREE.Group(); lever.position.set(0, .45, .12); cyl(lever, .025, .025, .32, M.brass, 0, 0, 0, 8); sphere(lever, .05, M.black, 0, .34, 0); g.add(lever);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); lamp.position.set(.2, .68, .1); g.add(lamp); g.userData = { lever, lamp };
  return g;
}


// ---------- gerçekçi saksı bitkisi ----------
let _pot = null;
function plantModel(g, seed, k) {
  if (!_pot) { const pts = [[0, 0], [.11, 0], [.15, .02], [.2, .12], [.235, .36], [.25, .385], [.25, .42], [.225, .42], [.215, .395], [.2, .38]].map(q => new THREE.Vector2(q[0], q[1])); _pot = new THREE.LatheGeometry(pts, 20); }
  const pot = new THREE.Mesh(_pot, M.pot); pot.scale.setScalar(k); g.add(pot);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(.2 * k, 16), M.soil); soil.rotation.x = -Math.PI / 2; soil.position.y = .365 * k; g.add(soil);
  let sd = Math.floor(seed * 9973) + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + r() * .5, tilt = .25 + r() * .5, h = (.55 + r() * .55) * k, y = .37 * k;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.006 * k, .01 * k, h, 5), M.leaf); stem.geometry.translate(0, h / 2, 0);
    const pivot = new THREE.Group(); pivot.position.set(Math.cos(a) * .03 * k, y, Math.sin(a) * .03 * k); pivot.rotation.set(0, -a, 0); pivot.rotateZ(-tilt * .5); pivot.add(stem);
    const sz = (.42 + r() * .26) * k, cg = new THREE.PlaneGeometry(sz, sz); cg.translate(0, sz / 2, 0);
    const card = new THREE.Mesh(cg, M.leaf); card.position.y = h * .9; card.rotation.set(0, r() * 3, .15); pivot.add(card);
    const card2 = new THREE.Mesh(cg, M.leaf); card2.position.y = h * .9; card2.rotation.set(0, r() * 3 + 1.5, -.2); pivot.add(card2);
    g.add(pivot);
  }
}
function treeModel(g, seed) {
  let sd = Math.floor(seed * 9973) + 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const th = 3.2 + r() * 1.2, tr = new THREE.Mesh(new THREE.CylinderGeometry(.14, .26, th, 8), M.bark); tr.position.y = th / 2; g.add(tr);
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = r() * 1.0, rad = 1.0 + r() * .9, sp = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), M.foliage); sp.position.set(Math.cos(a) * d, th + .4 + r() * 1.6, Math.sin(a) * d); sp.scale.y = .8; g.add(sp); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(), br = new THREE.Mesh(new THREE.CylinderGeometry(.04, .08, 1.4, 5), M.bark); br.position.set(Math.cos(a) * .5, th - .2, Math.sin(a) * .5); br.rotation.z = Math.cos(a) * .9; br.rotation.x = -Math.sin(a) * .9; g.add(br); }
}
// ---------- pencere: çerçeve, cam, yağmur, gece manzarası, perde ----------
const _cur = {};
function curtainGeo(w, len) { const k = w.toFixed(2) + '|' + len.toFixed(2); if (_cur[k]) return _cur[k]; const g = new THREE.PlaneGeometry(w, len, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + w / 2) / w * Math.PI * 5) * .045); g.computeVertexNormals(); return (_cur[k] = g); }
function mkWindow(q, W, idx) {
  const g = new THREE.Group(), w = q.w, h = q.h, side = q.side;
  g.position.set(side * W / 2, q.y + .25, q.z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const bar = .07, dep = .22;
  bx(g, w + bar * 2, bar, dep, M.woodD, 0, h / 2, 0); bx(g, w + bar * 2, bar, dep, M.woodD, 0, -h / 2 - bar, 0);
  bx(g, bar, h, dep, M.woodD, -w / 2 - bar / 2, -h / 2, 0); bx(g, bar, h, dep, M.woodD, w / 2 + bar / 2, -h / 2, 0);
  bx(g, w + .3, .05, .32, M.wood, 0, -h / 2 - bar - .05, .1);                       // denizlik
  bx(g, .035, h, .05, M.woodD, 0, -h / 2, -.03); bx(g, w, .035, .05, M.woodD, 0, -.02, -.03);       // çıta
  const night = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.2, h + 1.2), M.night); night.position.z = -.5; g.add(night);
  const rain = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.rainWin); rain.position.z = -.09; g.add(rain);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass); gl.position.z = -.06; g.add(gl);
  const cm = M.curtain[idx % 4], len = h + .55;
  cyl(g, .018, .018, w + .95, M.brass, 0, h / 2 + .22, .17, 8).rotation.z = Math.PI / 2;
  [-1, 1].forEach(s => { const c = new THREE.Mesh(curtainGeo(.62, len), cm); c.position.set(s * (w / 2 + .1), h / 2 + .2 - len / 2, .2); g.add(c); });
  return g;
}
// duvarı açıklıklarla böl (a,b = duvar boyunca uzaklık)
function wallOpen(g, x0, z0, x1, z1, mat, ops, H_) {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, P = t => [x0 + ux * t, z0 + uz * t], Q = (a, b, y0, y1) => { if (b - a < 1e-4 || y1 - y0 < 1e-4) return; const A = P(a), B = P(b); wallQuad(g, A[0], A[1], B[0], B[1], y0, y1, mat, 3, H, a); };
  ops = ops.slice().sort((p, q) => p.a - q.a); let c = 0;
  ops.forEach(o => { Q(c, o.a, 0, H_); Q(o.a, o.b, 0, o.y0); Q(o.a, o.b, o.y1, H_); c = o.b; }); Q(c, L, 0, H_);
}

// ---------- kapı (yerel çerçeve: +z odanın içine bakar; F=uzak duvar, L/R=yan duvar) ----------
function mkDoor(p, parent, d, idx) {
  const wall = d.wall || 'F', iron = d.real && p.ev === 'iron', cellar = d.kind === 'cellar', t = .34, W = p.W, zf = p.zF;
  const grp = new THREE.Group(), wx = wall === 'F' ? d.x : wall === 'L' ? -W / 2 : W / 2, wz = wall === 'F' ? zf : d.z;
  grp.position.set(wx, 0, wz); grp.rotation.y = wall === 'F' ? 0 : wall === 'L' ? Math.PI / 2 : -Math.PI / 2; parent.add(grp);
  const nin = wall === 'F' ? [0, 1] : wall === 'L' ? [1, 0] : [-1, 0];
  const d0 = -DW / 2;
  bx(grp, .16, DH + .16, t, M.woodD, d0 - .04, 0, 0); bx(grp, .16, DH + .16, t, M.woodD, DW / 2 + .04, 0, 0); bx(grp, DW + .36, .16, t, M.woodD, 0, DH, 0);
  const hinge = new THREE.Group(); hinge.position.set(d0 + .042, 0, 0); grp.add(hinge);
  const pw = DW - .084 - .004, ph = DH - .04, mat = iron ? M.iron : cellar ? M.woodD : M.door;
  bx(hinge, pw, ph, .09, mat, pw / 2, .02, 0);
  let lamp = null, lockPos = null;
  if (iron) {
    bx(hinge, pw - .2, .09, .12, M.black, pw / 2, 1.2, 0); bx(hinge, .12, ph - .3, .12, M.black, pw * .28, .18, 0);
    lamp = new THREE.Mesh(new THREE.BoxGeometry(.14, .14, .14), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); lamp.position.set(pw - .22, 1.9, .09); hinge.add(lamp);
    bx(hinge, .3, .3, .1, M.black, pw - .22, 1.83, .045);
  } else {
    [1.55, .55].forEach((y, i) => { bx(hinge, pw - .34, i ? .8 : .85, .115, M.woodD, pw / 2, i ? .22 : 1.2, 0); });
    [.045, -.045].forEach(zz => { sphere(hinge, .04, M.brass, pw - .14, 1.0, zz * 1.2); });
    if (p.ev === 'lock' && !cellar) {      // kilit: TÜM kapılarda (gerçek + sahte)
      bx(hinge, .13, .27, .13, M.brass, pw - .2, 1.22, 0); const kh = new THREE.Mesh(new THREE.CircleGeometry(.018, 10), new THREE.MeshBasicMaterial({ color: 0x050302 })); kh.position.set(pw - .2, 1.26, .066); hinge.add(kh); const kh2 = kh.clone(); kh2.position.z = -.066; kh2.rotation.y = Math.PI; hinge.add(kh2);
      lockPos = new THREE.Vector3(pw - .2, 1.26, .07);
    }
    if (p.ev === 'library') bx(hinge, .12, .2, .12, M.brass, pw - .2, 1.2, 0);
  }
  let back = null, plMat = null;
  if (!d.real && !cellar) { back = new THREE.Mesh(new THREE.PlaneGeometry(DW - .08, DH), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide })); back.position.set(0, DH / 2, -.12); back.visible = false; grp.add(back); }
  if (!d.hotel && d.num != null) {       // numara kapının ÜZERİNDE (kanadın yüzünde, kanatla birlikte döner)
    plMat = new THREE.MeshStandardMaterial({ map: Gfx.doorNumTex(pad(d.num)), emissive: 0xffffff, emissiveMap: Gfx.doorNumTex(pad(d.num)), emissiveIntensity: .3, roughness: .45, metalness: .3 });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.66, .33), plMat); plaque.position.set(pw / 2, 2.29, .0605); hinge.add(plaque);
  }
  if (cellar) { const sm = new THREE.MeshStandardMaterial({ map: Gfx.doorNumTex('MAHZEN'), roughness: .5, metalness: .3 }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(.7, .35), sm); pl.position.set(pw / 2, 2.2, .0605); hinge.add(pl); }
  return { hinge, lamp, open: false, ang: 0, real: !!d.real, idx, x: d.x, wx, wz, nin, wall, back, plMat, grp, lockPos, cellar };
}
function rugPlane(g, r, mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), mat); m.rotation.x = -Math.PI / 2; m.position.set(r.x, .012, r.z); m.renderOrder = 1; g.add(m); return m; }
function sconceModel(g, l) {
  const o = new THREE.Group(), sn = l.sn; o.position.set(l.x - sn[0] * .2, l.y, l.z - sn[1] * .2); o.rotation.y = Math.atan2(sn[0], sn[1]); g.add(o);
  bx(o, .12, .32, .035, M.brass, 0, -.16, .02); cyl(o, .018, .018, .22, M.brass, 0, -.02, .12, 8).rotation.x = Math.PI / 2; o.children[o.children.length - 1].position.set(0, 0, .12);
  const sh = cyl(o, .15, .07, .2, M.shade, 0, -.06, .22, 14); sphere(o, .045, M.bulb, 0, -.02, .22); const cap = cyl(o, .02, .07, .03, M.brass, 0, .14, .22, 10);
}

// ---------- ana inşa ----------
function build(n, mode) {
  const p = mode === 'hotel' ? P.hotel() : P.room(n), g = new THREE.Group(), W = p.W, zN = p.zN, zF = p.zF, bW = p.bW;
  const R = { n, plan: p, group: g, solids: p.solids.map(s => Object.assign({ off: false }, s)), inter: p.inter.map(i => Object.assign({}, i)), lights: p.lights.map(l => Object.assign({ base: l.i }, l)), time: 0, anim: [], props: {}, doors: [], fakes: [] };
  const wm = M.wall[WALLI[p.theme] != null ? WALLI[p.theme] : 0], grid = !!p.walls;
  const floorM = p.kind === 'hotel' ? M.marble : M.floor;
  flat(g, -W / 2, zF, W / 2, zN, 0, floorM, 2);
  p.rugs.forEach((r, i) => rugPlane(g, r, M.rugs[(n + i) % 4]));
  if (p.cellar) {
    const c = p.cellar, cy = c.y, sh = c.shaft, s = sh.s, zd = sh.zd, xw = sh.xw, X = u => s * (W / 2 + u), UA = sh.UA, UL = sh.UL, zB = sh.zB, fx0 = c.fx0, fx1 = c.fx1, ST = M.wallStone;
    // mahzen: zemin + çevre duvarlar
    flat(g, fx0, zF, fx1, zN, cy, M.stoneF, 2.5);
    [[fx0, zN, fx0, zF], [fx1, zF, fx1, zN], [fx0, zF, fx1, zF], [fx1, zN, fx0, zN]].forEach(q => wallQuad(g, q[0], q[1], q[2], q[3], cy, 0, ST, 2.5, 2.5));
    // oda dışında kalan mahzen şeritlerinin tavanı (odanın zemini tavan olur)
    const ex0 = s > 0 ? W / 2 : fx0, ex1 = s > 0 ? fx1 : -W / 2;
    flat(g, ex0, zd + 1.2, ex1, zN, 0, M.ceil, 2); flat(g, ex0, zF, ex1, zB, 0, M.ceil, 2);
    flat(g, Math.min(X(UL), X(UL + .3)), zB, Math.max(X(UL), X(UL + .3)), zd + 1.2, 0, M.ceil, 2); flat(g, Math.min(xw, X(UA - .3)), zB, Math.max(xw, X(UA - .3)), zd - 1.2, 0, M.ceil, 2);
    // L merdiven kuyusu: duvarlar
    wallQuad(g, xw, zd + .9, X(UL), zd + .9, cy, H, ST, 2.5, 2.5); wallQuad(g, X(UL), zd + .9, X(UL), zB, cy, H, ST, 2.5, 2.5);
    wallQuad(g, xw, zd - .9, X(UA), zd - .9, cy, H, ST, 2.5, 2.5); wallQuad(g, X(UA), zd - .9, X(UA), zB, cy, H, ST, 2.5, 2.5);
    wallQuad(g, xw, zd - .9, xw, zd + .9, cy, 0, ST, 2.5, 2.5);
    wallQuad(g, X(UA), zd - .9, X(UA), zd + .9, 1.0, 2.7, ST, 2.5, 2.5);
    // tavanlar: A koşusu yüksek, sahanlık + B koşusu alçak
    flat(g, Math.min(xw, X(UA)), zd - .9, Math.max(xw, X(UA)), zd + .9, 2.7, M.ceil, 2); flat(g, Math.min(X(UA), X(UL)), zB, Math.max(X(UA), X(UL)), zd + .9, 1.0, M.ceil, 2);
    // basamaklar
    const NA = 7, rA = UA / NA, NB = 9, rB = 4.5 / NB;
    for (let i = 0; i < NA; i++) { const top = -.2 * (i + .5); bx(g, rA - .004, top - cy, 1.8 - .02, M.wood, X(rA * (i + .5)), cy, zd, 0); }
    bx(g, UL - UA, -1.4 - cy, 1.8, M.wood, X((UA + UL) / 2), cy, zd);
    for (let i = 0; i < NB; i++) { const top = -1.4 - 1.8 / NB * (i + .5); bx(g, UL - UA - .02, top - cy, rB - .004, M.wood, X((UA + UL) / 2), cy, zd - .9 - rB * (i + .5)); }
  }
  flat(g, -bW / 2, zF, bW / 2, zN, H, M.ceil, 2);
  // yan duvarlar (pencere açıklıklı); ızgara odalarda yan duvarı ızgara çizer
  if (!grid) {
    const wl = (p.windows || []).filter(q => q.side < 0).map(q => ({ a: zN - q.z - q.w / 2, b: zN - q.z + q.w / 2, y0: q.y + .25 - q.h / 2, y1: q.y + .25 + q.h / 2 }))
      .concat(p.doors.filter(d => d.wall === 'L').map(d => ({ a: zN - d.z - DW / 2, b: zN - d.z + DW / 2, y0: 0, y1: DH })));
    const wr = (p.windows || []).filter(q => q.side > 0).map(q => ({ a: q.z - zF - q.w / 2, b: q.z - zF + q.w / 2, y0: q.y + .25 - q.h / 2, y1: q.y + .25 + q.h / 2 }))
      .concat(p.doors.filter(d => d.wall === 'R').map(d => ({ a: d.z - zF - DW / 2, b: d.z - zF + DW / 2, y0: 0, y1: DH })));
    wallOpen(g, -W / 2, zN, -W / 2, zF, wm, wl, H); wallOpen(g, W / 2, zF, W / 2, zN, wm, wr, H);
    (p.windows || []).forEach((q, i) => g.add(mkWindow(q, W, n + i)));
  }
  // uzak duvar: her kapı için açıklık
  const ds = p.doors;
  wallOpen(g, -bW / 2, zF, bW / 2, zF, wm, ds.filter(d => d.wall === 'F').map(d => ({ a: d.x - DW / 2 + bW / 2, b: d.x + DW / 2 + bW / 2, y0: 0, y1: DH })), H);
  if (n === 0) {
    wallQuad(g, -W / 2, zN, -1.1, zN, 0, H, wm); wallQuad(g, 1.1, zN, W / 2, zN, 0, H, wm); wallQuad(g, -1.1, zN, 1.1, zN, 2.55, H, wm);
    bx(g, .18, 2.7, .34, M.brass, -1.15, 0, zN); bx(g, .18, 2.7, .34, M.brass, 1.15, 0, zN); bx(g, 2.5, .18, .34, M.brass, 0, 2.55, zN);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(.6, .22), new THREE.MeshStandardMaterial({ map: Gfx.plateTex('◂ ▸'), emissive: 0x554422, roughness: .5 })); disp.position.set(0, 2.9, zN - .19); disp.rotation.y = Math.PI; g.add(disp);
  }
  ds.forEach((d, i) => { const m = mkDoor(p, g, d, i); R.doors.push(m); if (d.real) R.door = m; else if (d.kind === 'cellar') R.cellarDoor = m; else R.fakes.push(m); });
  R.blankPlaques = () => { R.doors.forEach(d => { if (d.plMat && !d.cellar) { d.plMat.map = d.plMat.emissiveMap = Gfx.plateTex(''); d.plMat.needsUpdate = true; } }); };
  if (!grid) for (const sx of [-1, 1]) { bx(g, .1, .16, zN - zF - .04, M.woodD, sx * (W / 2 - .06), H - .16, (zN + zF) / 2); }
  p.props.forEach(pr => g.add(mkProp(pr)));
  p.closets.forEach(c => { const m = mkCloset(); m.position.set(c.x, 0, c.z); m.rotation.y = FACE[c.face]; g.add(m); R.props[c.id] = m; });
  p.drawers.forEach(d => { const m = mkDresser(d.loot); m.position.set(d.x, 0, d.z); m.rotation.y = FACE[d.face]; g.add(m); R.props[d.id] = m; });
  p.paintings.forEach(q => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshStandardMaterial({ map: Gfx.paintingTex(q.seed), roughness: .8 }));
    m.position.set(q.side * (W / 2 - .06), q.y, q.z); m.rotation.y = -q.side * Math.PI / 2; g.add(m);
    bx(g, .05, q.h + .12, q.w + .12, M.brass, q.side * (W / 2 - .03), q.y - q.h / 2 - .06, q.z);
  });
  p.lights.forEach(l => {
    if (l.sn) sconceModel(g, l);
    else if (l.out) { cyl(g, .05, .07, l.y - .3, M.iron, l.x, 0, l.z, 8); sphere(g, .16, M.bulb, l.x, l.y, l.z); cyl(g, .22, .1, .08, M.iron, l.x, l.y + .17, l.z, 10); }
    else if (l.cellar) { cyl(g, .01, .01, .4, M.black, l.x, l.y, l.z, 5); sphere(g, .07, M.bulb, l.x, l.y, l.z); }
    else if (l.y > H - 1.3) { cyl(g, .015, .015, .5, M.brass, l.x, l.y + .1, l.z, 6); cyl(g, .3, .12, .1, M.brass, l.x, l.y, l.z, 14); sphere(g, .09, M.bulb, l.x, l.y - .02, l.z); }
  });
  if (p.cellar) {
    const c = p.cellar, cy = c.y, b = c.breaker, ch = -cy - .05;
    const br = mkBreaker(); br.position.set(b.x, cy + 1.05, zF + .08); g.add(br); R.breaker = br.userData;
    for (let i = 0; i < 5; i++) cyl(g, .12, .12, c.fx1 - c.fx0 - .06, M.metal, (c.fx0 + c.fx1) / 2, cy + 2.5 + i * .01, zF + 2 + i * 5, 8).rotation.z = Math.PI / 2;
    p.solids.filter(s => s.lvl === 1 && s.vis).forEach(s => {
      const w = s.x1 - s.x0 - .04, d = s.z1 - s.z0 - .04, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      if (s.vis === 'crate') { bx(g, w, 1.05, d, M.wood, cx, cy, cz); bx(g, w + .06, .08, d + .06, M.woodD, cx, cy + 1.0, cz); }
      else bx(g, w, ch, d, M.stone, cx, cy, cz);
    });
    R.ironLamp = R.door.lamp;
  }
  if (grid) buildGrid(g, p, R);
  if (p.kind === 'library') buildLibrary(g, p, R);
  if (p.kind === 'hotel') buildHotel(g, p, R);
  if (p.eyes) { R.eyes = Ents.mkEyes(); R.eyes.group.position.set(p.eyes.x, p.eyes.y, p.eyes.z); g.add(R.eyes.group); }
  return R;
}
function buildGrid(g, p, R) {
  const wm = M.wall[p.kind === 'seek' ? 3 : (WALLI[p.theme] || 0)];
  p.walls.forEach(w => wallQuad(g, w.x0, w.z0, w.x1, w.z1, 0, H, wm));
  if (p.kind === 'seek') {
    const sm = new THREE.MeshBasicMaterial({ map: Gfx.labelTex('✕', '#ff3322', '#220000', 128, 128, 'bold 110px Arial') });
    p.stubs.forEach(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), sm); m.position.set(s.x + s.dir * 3.0, 1.6, s.z); m.rotation.y = -s.dir * Math.PI / 2; g.add(m); });
  }
}
function buildLibrary(g, p, R) {
  const bm = new THREE.MeshStandardMaterial({ color: 0x3a2a60, emissive: 0xffe08a, emissiveIntensity: .9 });
  p.books.forEach(b => {
    const ex = b.face === '+x' || b.face === '-x', sgn = (b.face === '+z' || b.face === '+x') ? 1 : -1, m = bx(g, ex ? .24 : .07, .34, ex ? .07 : .24, bm, b.x, b.y - .17, b.z); R.props[b.id] = m;
    const s = sprite(Gfx.T.glow, .9, .9, 0xffe08a, .6, THREE.AdditiveBlending); s.position.set(b.x + (ex ? sgn * .25 : 0), b.y, b.z + (ex ? 0 : sgn * .25)); g.add(s); m.userData.glow = s;
  });
  const pos = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ map: Gfx.posterTex(p.lib), roughness: .8 })); pos.position.set(p.W / 2 - .05, 1.6, p.poster.z); pos.rotation.y = -Math.PI / 2; g.add(pos);
  bx(g, .24, .34, .08, M.metal, p.doorX + 1.5, 1.1, p.zF + .08); bx(g, .18, .1, .01, new THREE.MeshBasicMaterial({ color: 0x66ff88 }), p.doorX + 1.5, 1.3, p.zF + .13);
}
function buildHotel(g, p, R) {
  const sign = (txt, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: Gfx.signTex(txt, w, h), emissive: 0xffffff, emissiveMap: Gfx.signTex(txt, w, h), emissiveIntensity: .22, roughness: .5 })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  sign('RESEPSİYON', 2.4, .5, -6.9, 2.5, -7.4, Math.PI / 2);
  sign('HOTEL', 2.5, .36, -1.65, 2.95, p.zF + .2, 0); sign('GÖL & BAHÇE ›', 2.2, .36, 1.65, 2.95, p.zF + .2, 0);
  for (const x of [-3.2, 3.2]) { bx(g, .5, H, .5, M.woodD, x, 0, -9); bx(g, .62, .15, .62, M.brass, x, 0, -9); bx(g, .62, .15, .62, M.brass, x, H - .45, -9); }
  // ---- bina cephesi (dıştan): tuğla, 3 kat, ışıklı pencereler, çatı
  const o = p.out, zT = o.zT, zFa = zT - .2, BX = 7.3, FH = 3 * H;
  const brickRun = (x0, z0, x1, z1, y0, y1, mat) => wallQuad(g, x0, z0, x1, z1, y0, y1, mat, 6, 3.2, 0);
  { const L = BX * 2, op = [{ a: BX - DW / 2, b: BX + DW / 2, y0: 0, y1: DH }]; wallOpen(g, -BX, zFa, BX, zFa, M.brickP, op, H); }
  brickRun(-BX, zFa, BX, zFa, H, 2 * H, M.brickA); brickRun(-BX, zFa, BX, zFa, 2 * H, 3 * H, M.brickB);
  brickRun(-BX, 0, -BX, zFa, 0, H, M.brickP); brickRun(-BX, 0, -BX, zFa, H, 2 * H, M.brickB); brickRun(-BX, 0, -BX, zFa, 2 * H, 3 * H, M.brickA);
  brickRun(BX, zFa, BX, 0, 0, H, M.brickP); brickRun(BX, zFa, BX, 0, H, 2 * H, M.brickA); brickRun(BX, zFa, BX, 0, 2 * H, 3 * H, M.brickB);
  bx(g, BX * 2 + .8, .3, -zFa + .8, M.stone, 0, FH, zFa / 2); bx(g, BX * 2 + 1.1, .18, -zFa + 1.1, M.woodD, 0, FH + .3, zFa / 2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(BX * 2 + .6, 1.4, -zFa + .6), M.iron); roof.position.set(0, FH + .48 + .7, zFa / 2); g.add(roof);
  bx(g, 1.0, 2.2, 1.0, M.stone, 4, FH + .5, zFa / 2 + 2);
  [-1, 1].forEach(sx => { bx(g, .5, .2, .5, M.stone, sx * (BX + .1), H - .1, zFa); });
  // giriş saçağı + dış tabela + fenerler
  bx(g, 3.6, .14, 1.5, M.woodD, 0, DH + .5, zFa - .75); [-1.7, 1.7].forEach(sx => bx(g, .12, DH + .5, .12, M.woodD, sx, 0, zFa - 1.45));
  sign('HOTEL', 2.4, .5, 0, DH + .9, zFa - .02, Math.PI);
  [-1.3, 1.3].forEach(sx => { sphere(g, .12, M.bulb, sx, 2.3, zFa - .3); bx(g, .06, .3, .06, M.iron, sx, 2.35, zFa - .08); });
  [-4.2, 4.2].forEach(sx => bx(g, .5, .2, .5, M.stone, sx, 0, zFa - .3));
  // ---- zemin: teras, çim, patika, kıyı
  flat(g, -70, o.zLake, 70, 40, -.1, M.grass, 3); wallQuad(g, -70, o.zLake, 70, o.zLake, -.55, -.1, M.wallStone, 2.5, 2.5);
  flat(g, o.x0, zT - 8, o.x1, zT, 0, M.wet, 2); flat(g, o.x0, o.zLake, o.x1, zT - 8, 0, M.grass, 3);
  flat(g, -1.4, o.zLake, 1.4, zT - 8, .012, M.stoneF, 2);
  [[-1, 1]].forEach(() => { for (let z = zT - 9; z > o.zLake + 1; z -= 3.2) [-1.38, 1.38].forEach(sx => bx(g, .12, .12, .12, M.stone, sx, .012, z)); });
  wallQuad(g, o.x0, o.zLake, o.x1, o.zLake, -.55, 0, M.wallStone, 2.5, 2.5);
  // ---- göl: iki katman dalga + ay/ışık yansıması, karşı kıyı ve tepeler
  M.water.map.wrapS = M.water.map.wrapT = THREE.RepeatWrapping; M.water.map.repeat.set(220, 220);
  const wat = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), M.water); wat.rotation.x = -Math.PI / 2; wat.position.set(0, -.55, o.zLake - 1200); g.add(wat); R.water = wat;
  const rip = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshBasicMaterial({ map: Gfx.T.water, transparent: true, opacity: .16, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })); rip.rotation.x = -Math.PI / 2; rip.position.set(0, -.53, o.zLake - 1200); rip.material.map = Gfx.T.water.clone(); rip.material.map.needsUpdate = true; rip.material.map.repeat.set(85, 85); g.add(rip); R.water2 = rip;
  const glint = (x, z, w, h, c, op) => { const sp = sprite(Gfx.T.glow, w, h, c, op, THREE.AdditiveBlending); sp.position.set(x, -.5, z); g.add(sp); return sp; };
  glint(-30, o.zLake - 85, 8, 90, 0xbcd0ff, .35); glint(-30, o.zLake - 85, 2.5, 90, 0xe8f0ff, .35);
  // iskele
  bx(g, o.pier * 2, .1, 17, M.wood, 0, -.02, o.zLake - 7.5);
  for (let z = o.zLake - 1; z > o.zLake - 16; z -= 3) [-1, 1].forEach(sx => { cyl(g, .07, .07, 1.5, M.woodD, sx * (o.pier - .08), -.9, z, 8); bx(g, .05, .05, 3, M.woodD, sx * (o.pier - .08), .9, z - 1.5); });
  [[-1, 5], [1, 11]].forEach(q => glint(q[0] * 1.1, o.zLake - q[1] - 3, 2.2, 7, 0xffd8a0, .35));
  // çit
  for (const sx of [-1, 1]) for (let z = zT - 1; z > o.zLake; z -= 2.5) { bx(g, .08, 1.0, .08, M.iron, sx * 15.9, 0, z); }
  for (const sx of [-1, 1]) { bx(g, .05, .05, zT - o.zLake, M.iron, sx * 15.9, .9, (zT + o.zLake) / 2); }
  // kayalar
  [[-12, -42, .8], [10, -41, .6], [-7, -43, .5], [14, -36, .9]].forEach(q => { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(q[2], 0), M.stone); r.position.set(q[0], q[2] * .3, q[1]); r.scale.y = .6; r.rotation.y = q[0]; g.add(r); });
  // ---- gökyüzü kubbesi, bulutlar, ay, uzak kıyı tepeleri
  const dome = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), M.sky); dome.position.set(0, -20, o.zLake - 60); dome.renderOrder = -10; g.add(dome); R.sky = dome;
  [0, 1, 2].forEach(i => { const t = Gfx.T.hill[i].clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3 + i, 1); const m = new THREE.Mesh(new THREE.CylinderGeometry(430 + i * 25, 430 + i * 25, 150 + i * 20, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, side: THREE.BackSide, color: [0x1a2838, 0x101c2c, 0x0a121e][i], depthWrite: false })); m.position.set(0, 18 + i * 4, o.zLake - 60); m.renderOrder = -8 + i; g.add(m); });
  const moon = sprite(Gfx.T.glow, 40, 40, 0xd8e4ff, .8, THREE.AdditiveBlending); moon.material.fog = false; moon.position.set(-50, 90, o.zLake - 260); g.add(moon);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xf2f6ff, fog: false })); disc.position.set(-50, 90, o.zLake - 259); disc.lookAt(0, 1.6, zT); g.add(disc);
  R.outdoor = true;
}

// ---------- yer yüksekliği (merdiven rampası) ----------
function groundAt(R, x, z, lvl) {
  const p = R.plan; if (!p.cellar) return 0;
  for (const s of p.cellar.stairs) {
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) {
      const t = s.ax === 'x' ? (x - s.from) / (s.to - s.from) : (z - s.from) / (s.to - s.from);
      return s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, t));
    }
  }
  return lvl === 1 ? p.cellar.y : 0;
}
function dispose(R) { R.group.traverse(o => { if (o.geometry && o.geometry.userData && o.geometry.userData.own) o.geometry.dispose(); }); }
return { build, groundAt, dispose, pad };
})();
if (typeof window !== 'undefined') window.World = World;
