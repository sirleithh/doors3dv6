// DOORS 3D — Yaratık, oyuncu avatarı ve asansör modelleri.
'use strict';
const Ents = (() => {
const { M, T, bx, cyl, flat, wallQuad, sprite } = Gfx;
const sph = (r, mat) => { const g = new THREE.SphereGeometry(r, 14, 10); g.userData.own = true; return new THREE.Mesh(g, mat); };

function mkEyes() {
  const group = new THREE.Group(), core = sph(.55, M.black); core.scale.set(1, 1.15, 1); group.add(core);
  const halo = sprite(T.glow, 5, 5, 0x7a4bff, .55, THREE.AdditiveBlending); group.add(halo);
  const eyes = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, r = .5 + (i % 3) * .12, e = sprite(T.seekEye, .5 + (i % 4) * .08, .5 + (i % 4) * .08, 0xffffff, 1); e.position.set(Math.cos(a) * r, Math.sin(a * 1.7) * .55, Math.sin(a) * r * .8 + .35);
    e.material.depthWrite = true; group.add(e); eyes.push({ s: e, a, r });
  }
  const big = sprite(T.seekEye, 1.1, 1.1, 0xd6c8ff, 1); big.position.set(0, .05, .8); group.add(big);
  return { group, update(t) { group.position.y += 0; eyes.forEach((e, i) => { e.s.position.y = Math.sin(t * 1.4 + i * 1.3) * .5; const k = 1 + .08 * Math.sin(t * 3 + i); e.s.scale.set(e.s.scale.x * 0 + (.5 + (i % 4) * .08) * k, (.5 + (i % 4) * .08) * k, 1); }); halo.material.opacity = .45 + .15 * Math.sin(t * 2.2); } };
}
function mkRush(kind) {
  const group = new THREE.Group(), cloud = sprite(T.glow, 7.5, 7.5, 0x000000, .9); group.add(cloud);
  const face = sprite(kind === 'ambush' ? T.fAmb : T.fRush, 3.6, 3.6, 0xffffff, 1); face.position.z = .05; group.add(face);
  const extra = [];
  if (kind === 'ambush') for (let i = 0; i < 6; i++) { const f = sprite(T.fAmb, 1, 1, 0xffffff, .9); extra.push(f); group.add(f); }
  return { group, update(t) { face.material.rotation = Math.sin(t * 25) * .05; cloud.material.rotation = t * 2; extra.forEach((f, i) => f.position.set(Math.cos(t * 5 + i * 1.05) * 2.2, Math.sin(t * 4 + i * 1.3) * 1.6, .1)); } };
}
function mkSeek() {
  const group = new THREE.Group(), black = M.black;
  cyl(group, .28, .34, 1.5, black, 0, .5, 0, 10); const head = sph(.34, black); head.position.y = 2.2; head.scale.set(1, 1.2, 1); group.add(head);
  const eye = sprite(T.seekEye, 1.2, 1.2, 0xffffff, 1); eye.position.set(0, 2.25, .3); group.add(eye);
  const arms = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .36, 1.9, 0); bx(a, .12, 1.5, .12, black, 0, -1.5, 0); group.add(a); arms.push(a); }
  const ink = sprite(T.glow, 3.2, 3.2, 0x000000, .9); ink.position.y = .1; group.add(ink);
  return { group, update(t, speed) { arms[0].rotation.x = Math.sin(t * 10) * .6; arms[1].rotation.x = -Math.sin(t * 10) * .6; head.rotation.z = Math.sin(t * 7) * .12; group.position.y = Math.abs(Math.sin(t * 10)) * .08 * (speed ? 1 : 0); } };
}

// ---------- insan modeli (eklemli: kafa, gövde, kol, bacak; yürüme animasyonu) ----------
const _cg = {};
const capG = (r, l) => { const k = r + '|' + l; return _cg[k] || (_cg[k] = new THREE.CapsuleGeometry(r, l, 4, 10)); };
const sphG = (r) => { const k = 's' + r; return _cg[k] || (_cg[k] = new THREE.SphereGeometry(r, 16, 12)); };

// ---------- avatar özelleştirme ----------
const AV = {
  skins: [0xf1d0b5, 0xe0b896, 0xc99a74, 0xa8764f, 0x7a5035, 0x553622], hairC: [0x111111, 0x2a1a10, 0x5a3a1c, 0x8a6a3a, 0xc9a45a, 0xa8321f, 0xb0b0b0, 0x3a5aa0],
  shirts: [0x9a3a3a, 0x3a6a9a, 0x3a8a4a, 0x9a8a3a, 0x6a3a8a, 0xd8d8d8, 0x222222, 0xd87a2a, 0x2a7a7a, 0xb04a7a, 0x5a5a2a, 0x2a3a6a], pants: [0x28324a, 0x222222, 0x4a3a28, 0x3a3a3a, 0x2a4a3a, 0x5a2a2a, 0x6a6a7a, 0x1a1a3a],
  hairN: ['Kel', 'Kısa', 'Uzun', 'Dikenli', 'Afro', 'At kuyruğu', 'Mohawk'], hatN: ['Yok', 'Şapka', 'Silindir', 'Bere', 'Kovboy', 'Taç'], glN: ['Yok', 'Yuvarlak', 'Güneş', 'Kare'], bdN: ['Yok', 'Sakal', 'Bıyık'],
  names: ['Ahmet', 'Elif', 'Mert', 'Zeynep', 'Can', 'Selin', 'Burak', 'Deniz', 'Kaan', 'Ece', 'Emre', 'Ayşe', 'Oğuz', 'Naz', 'Baran', 'Işıl'],
  presets: [
    { sk: 1, hs: 1, hc: 1, sh: 0, pn: 0, hat: 0, gl: 0, bd: 0 }, { sk: 0, hs: 2, hc: 4, sh: 5, pn: 1, hat: 0, gl: 1, bd: 0 }, { sk: 3, hs: 3, hc: 0, sh: 6, pn: 3, hat: 1, gl: 0, bd: 1 }, { sk: 2, hs: 5, hc: 2, sh: 9, pn: 7, hat: 0, gl: 0, bd: 0 },
    { sk: 4, hs: 4, hc: 0, sh: 7, pn: 0, hat: 0, gl: 2, bd: 0 }, { sk: 1, hs: 2, hc: 5, sh: 8, pn: 1, hat: 3, gl: 0, bd: 0 }, { sk: 0, hs: 1, hc: 3, sh: 1, pn: 2, hat: 4, gl: 0, bd: 2 }, { sk: 2, hs: 6, hc: 7, sh: 4, pn: 3, hat: 0, gl: 3, bd: 0 },
    { sk: 5, hs: 1, hc: 0, sh: 3, pn: 5, hat: 2, gl: 0, bd: 1 }, { sk: 3, hs: 5, hc: 1, sh: 11, pn: 1, hat: 0, gl: 1, bd: 0 }, { sk: 1, hs: 0, hc: 1, sh: 2, pn: 4, hat: 1, gl: 2, bd: 1 }, { sk: 0, hs: 3, hc: 6, sh: 10, pn: 6, hat: 0, gl: 0, bd: 2 },
    { sk: 4, hs: 2, hc: 0, sh: 5, pn: 7, hat: 3, gl: 3, bd: 0 }, { sk: 2, hs: 4, hc: 2, sh: 0, pn: 2, hat: 0, gl: 0, bd: 1 }, { sk: 3, hs: 6, hc: 5, sh: 6, pn: 1, hat: 5, gl: 2, bd: 0 }, { sk: 1, hs: 5, hc: 4, sh: 7, pn: 0, hat: 0, gl: 1, bd: 2 }],
  clean(a) { const c = (v, n) => Math.max(0, Math.min(n - 1, v | 0)); a = a || {}; return { sk: c(a.sk, 6), hs: c(a.hs, 7), hc: c(a.hc, 8), sh: c(a.sh, 12), pn: c(a.pn, 8), hat: c(a.hat, 6), gl: c(a.gl, 4), bd: c(a.bd, 3) }; }
};
const _mat = {}; const mat1 = (c, r) => { const k = c + '|' + (r || .85); return _mat[k] || (_mat[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r || .85 })); };
function styleHead(av, head, part, mSkin) {
  const hc = mat1(AV.hairC[av.hc], .9), hs = av.hs, S = (r) => sphG(r);
  const cap = (r, a) => { const h = part(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI * a), hc, 0, .045, -.012, head); h.scale.set(.95, 1.1, 1.04); return h; };
  if (hs === 1) cap(.122, .58);
  else if (hs === 2) { cap(.124, .62); const b = part(capG(.09, .22), hc, 0, -.1, -.07, head); b.scale.set(1.15, 1, .6); }
  else if (hs === 3) { cap(.122, .5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, c = part(new THREE.ConeGeometry(.03, .1, 5), hc, Math.cos(a) * .08, .16 + (i % 2) * .02, Math.sin(a) * .07 - .01, head); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); } }
  else if (hs === 4) { const h = part(S(.17), hc, 0, .08, -.02, head); h.scale.set(1, .95, 1); }
  else if (hs === 5) { cap(.122, .58); part(S(.045), hc, 0, .1, -.13, head); const t = part(capG(.03, .16), hc, 0, -.02, -.15, head); t.rotation.x = .2; }
  else if (hs === 6) { cap(.118, .4); const m = part(new THREE.BoxGeometry(.03, .1, .24), hc, 0, .15, -.02, head); }
  const hat = av.hat;
  if (hat === 1) { const m = mat1(AV.shirts[(av.sh + 3) % 12]); const c = part(new THREE.SphereGeometry(.13, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), m, 0, .07, -.005, head); c.scale.set(1, 1, 1.05); part(new THREE.BoxGeometry(.2, .012, .14), m, 0, .075, .14, head); }
  else if (hat === 2) { const m = mat1(0x151515); part(new THREE.CylinderGeometry(.19, .19, .012, 18), m, 0, .115, 0, head); part(new THREE.CylinderGeometry(.11, .115, .24, 16), m, 0, .24, 0, head); part(new THREE.CylinderGeometry(.117, .117, .04, 16), mat1(0x7a1a1a), 0, .15, 0, head); }
  else if (hat === 3) { const m = mat1(AV.shirts[(av.sh + 5) % 12]); const c = part(new THREE.SphereGeometry(.128, 14, 8, 0, Math.PI * 2, 0, Math.PI * .6), m, 0, .06, 0, head); c.scale.set(1, 1.1, 1.05); part(S(.04), mat1(0xeeeeee), 0, .2, 0, head); }
  else if (hat === 4) { const m = mat1(0x6a4a2a); part(new THREE.CylinderGeometry(.26, .26, .012, 20), m, 0, .12, 0, head).scale.set(1, 1, .85); part(new THREE.CylinderGeometry(.09, .12, .16, 14), m, 0, .2, 0, head); }
  else if (hat === 5) { const m = new THREE.MeshStandardMaterial({ color: 0xe0b030, metalness: .8, roughness: .3 }); part(new THREE.CylinderGeometry(.12, .115, .07, 12), m, 0, .12, 0, head); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; part(new THREE.ConeGeometry(.02, .07, 4), m, Math.cos(a) * .11, .19, Math.sin(a) * .11, head); } }
  const gl = av.gl;
  if (gl) { const m = mat1(gl === 2 ? 0x050505 : 0x222222, .4); [-1, 1].forEach(sd => { if (gl === 1) { const t = part(new THREE.TorusGeometry(.036, .005, 6, 14), m, sd * .042, .05, .118, head); } else { part(new THREE.BoxGeometry(.075, gl === 2 ? .042 : .055, .008), m, sd * .042, .05, .119, head); } part(new THREE.BoxGeometry(.006, .006, .2), m, sd * .11, .05, .02, head); }); part(new THREE.BoxGeometry(.03, .006, .006), m, 0, .055, .119, head); }
  const bd = av.bd;
  if (bd === 1) { const h = part(new THREE.SphereGeometry(.116, 14, 8, 0, Math.PI * 2, Math.PI * .55, Math.PI * .38), hc, 0, .03, .008, head); h.scale.set(.96, 1.12, 1.02); }
  else if (bd === 2) { const m = part(new THREE.BoxGeometry(.07, .014, .02), hc, 0, -.028, .12, head); }
}
function mkBody(o) {
  const sc = o.scale || 1, group = new THREE.Group(), root = new THREE.Group(); group.add(root); root.scale.setScalar(sc);
  const skin = o.skin, shirt = o.shirt, pants = o.pants, M_ = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
  const mSkin = skin instanceof THREE.Material ? skin : M_(skin), mShirt = M_(shirt), mPants = M_(pants), mShoe = M.shoe, mHair = M.hair;
  const part = (g, m, x, y, z, p) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); (p || root).add(q); return q; };
  const al = o.armLen || 1;
  // gövde
  const torso = part(capG(.17, .3), mShirt, 0, 1.17, 0); torso.scale.set(1.2, 1, .72);
  part(capG(.19, .05), mPants, 0, .93, 0).scale.set(1.12, 1, .75);
  part(new THREE.CylinderGeometry(.055, .06, .1, 10), mSkin, 0, 1.55, 0);
  // kafa
  const head = new THREE.Group(); head.position.set(0, 1.64, 0); root.add(head);
  const skull = part(sphG(.115), mSkin, 0, .03, 0, head); skull.scale.set(.92, 1.12, 1);
  if (o.face) { const fm = new THREE.MeshBasicMaterial({ map: o.face, transparent: true }), f = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), fm); f.position.set(0, .03, .116); head.add(f); }
  else {
    part(sphG(.016), M.black, -.04, .05, .105, head); part(sphG(.016), M.black, .04, .05, .105, head);
    part(sphG(.02), mSkin, 0, .005, .12, head).scale.set(.8, 1.1, 1);
    const mouth = part(new THREE.BoxGeometry(.05, .007, .01), M.black, 0, -.05, .108, head);
    [-1, 1].forEach(s => part(sphG(.02), mSkin, s * .108, .02, 0, head).scale.set(.5, 1.1, .7));
  }
  if (o.av) styleHead(o.av, head, part, mSkin);
  else if (!o.bald) { const hair = part(new THREE.SphereGeometry(.122, 16, 10, 0, Math.PI * 2, 0, Math.PI * .58), mHair, 0, .045, -.012, head); hair.scale.set(.95, 1.1, 1.04); }
  // kollar
  const arms = [], legs = [];
  [-1, 1].forEach(s => {
    const sh = new THREE.Group(); sh.position.set(s * .255, 1.4, 0); root.add(sh);
    part(capG(.052, .2 * al), mShirt, 0, -.16 * al, 0, sh);
    const el = new THREE.Group(); el.position.set(0, -.34 * al, 0); sh.add(el);
    part(capG(.046, .2 * al), o.sleeves ? mShirt : mSkin, 0, -.14 * al, 0, el); part(sphG(.052), mSkin, 0, -.32 * al, 0, el);
    arms.push({ sh, el });
    const hp = new THREE.Group(); hp.position.set(s * .1, .9, 0); root.add(hp);
    part(capG(.075, .25), mPants, 0, -.2, 0, hp);
    const kn = new THREE.Group(); kn.position.set(0, -.44, 0); hp.add(kn);
    part(capG(.06, .27), mPants, 0, -.22, 0, kn); part(new THREE.BoxGeometry(.11, .075, .26), mShoe, 0, -.47, .05, kn);
    legs.push({ hp, kn });
  });
  let ph = 0;
  let cr = 0, crT = 0;
  return { group, root, head, arms, legs, setCrouch(k) { crT = k; }, update(speed, dt, lookPitch) {
    cr += (crT - cr) * Math.min(1, dt * 10);
    ph += dt * (2 + speed * 1.7); const a = Math.min(1, speed / 3), sw = Math.sin(ph) * .75 * a;
    legs[0].hp.rotation.x = sw; legs[1].hp.rotation.x = -sw; legs[0].kn.rotation.x = Math.max(0, -Math.sin(ph + .6)) * .9 * a; legs[1].kn.rotation.x = Math.max(0, Math.sin(ph + .6)) * .9 * a;
    arms[0].sh.rotation.x = -sw * .8; arms[1].sh.rotation.x = sw * .8; arms[0].el.rotation.x = -.25 - a * .3; arms[1].el.rotation.x = -.25 - a * .3;
    legs.forEach(l => { l.hp.rotation.x += -1.0 * cr; l.kn.rotation.x += 1.8 * cr; }); arms.forEach(q => { q.sh.rotation.x += -.5 * cr; });
    root.position.y = Math.abs(Math.cos(ph)) * .02 * a * (1 - cr) - .35 * cr; root.rotation.x = .18 * cr; head.rotation.x = -(lookPitch || 0) * .6 - .18 * cr;
  } };
}
function nameSprite(name) {
  const c = Gfx.cv(256, 64), x = c.getContext('2d'); x.font = 'bold 34px Georgia,serif'; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText(name, 130, 44); x.fillStyle = '#fff'; x.fillText(name, 128, 42);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const l = sprite(t, 1.4, .35, 0xffffff, 1); l.position.y = 2.05; l.material.depthTest = false; l.renderOrder = 10; return l;
}
function mkHuman(name, avIn, noName) {
  const av = AV.clean(typeof avIn === 'object' && avIn ? avIn : AV.presets[((avIn | 0) % 16 + 16) % 16]);
  const b = mkBody({ skin: AV.skins[av.sk], shirt: AV.shirts[av.sh], pants: AV.pants[av.pn], sleeves: true, av });
  if (!noName) b.group.add(nameSprite(name));
  let last = { x: 0, z: 0 }, spd = 0;
  const api = { group: b.group, speed: 0, root: b.root, av,
    update(dt, pitch) { const g = b.group, dx = g.position.x - last.x, dz = g.position.z - last.z; last.x = g.position.x; last.z = g.position.z; const v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); spd += (v - spd) * Math.min(1, dt * 8); b.update(Math.min(spd, 6), dt, pitch); },
    setCrouch(k) { b.setCrouch(k ? 1 : 0); },
    setDead(d) { b.root.rotation.x += ((d ? -1.5 : 0) - b.root.rotation.x) * .2; } };
  return api;
}
function mkAvatar(name, color) { return mkHuman(name, color); }

// ---------- Figure (gözsüz, kör; sesle koşar) ----------
function figFace() { const c = Gfx.cv(128, 128), x = c.getContext('2d'); x.clearRect(0, 0, 128, 128); x.fillStyle = 'rgba(30,5,5,.9)'; x.beginPath(); x.ellipse(64, 92, 30, 17, 0, 0, 7); x.fill(); x.fillStyle = '#d9cdb8'; for (let i = 0; i < 9; i++) { x.fillRect(38 + i * 6.5, 78, 3.2, 8); x.fillRect(38 + i * 6.5, 98, 3.2, 8); } x.fillStyle = 'rgba(70,20,15,.55)'; x.beginPath(); x.ellipse(64, 40, 34, 22, 0, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
function mkFigure() {
  const b = mkBody({ scale: 1.38, skin: new THREE.MeshStandardMaterial({ color: 0x8c6f60, roughness: .9 }), shirt: 0x2b0f0f, pants: 0x1a1414, armLen: 1.35, bald: true, face: figFace(), sleeves: false });
  // açık göğüs kafesi
  const ribs = new THREE.Group(); for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.13, .012, 6, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0xcfc3a8, roughness: .8 })); r.position.set(0, 1.28 - i * .06, .06); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 2; ribs.add(r); } b.root.add(ribs);
  const aura = sprite(T.glow, 3.2, 3.2, 0x300000, .5); aura.position.y = 1.4; b.group.add(aura);
  let hunch = 0;
  return { group: b.group, update(dt, speed, run) { b.update(speed * (run ? 1.6 : .7), dt, 0); hunch += ((run ? .5 : .12) - hunch) * Math.min(1, dt * 4); b.root.rotation.x = hunch; b.head.rotation.z = Math.sin(performance.now() / 400) * .18; b.arms.forEach((a, i) => { a.sh.rotation.x += run ? -1.2 : -.15; }); } };
}
// ---------- sahte kapıdan çıkan karanlık yaratık ----------
function mkLurker() {
  const group = new THREE.Group(), blk = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
  const body = new THREE.Mesh(capG(.34, .9), blk); body.position.y = 1.0; body.scale.set(1.1, 1, .9); group.add(body);
  const h = new THREE.Mesh(sphG(.3), blk); h.position.set(0, 1.9, .1); h.scale.set(1.2, 1, 1); group.add(h);
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .42, 1.5, .1); const m = new THREE.Mesh(capG(.07, 1.2), blk); m.position.y = -.65; a.add(m); group.add(a); return a; });
  const face = sprite(T.fRush, 1.5, 1.5, 0xffffff, 1); face.position.set(0, 1.9, .42); group.add(face);
  const ink = sprite(T.glow, 5, 5, 0x000000, .95); ink.position.y = 1.2; group.add(ink);
  return { group, update(t) { arms[0].rotation.x = -1.3 + Math.sin(t * 22) * .25; arms[1].rotation.x = -1.3 - Math.sin(t * 22) * .25; face.material.rotation = Math.sin(t * 30) * .08; } };
}

// ---------- asansör kabini (z: 0 .. 2.7, oda 0'ın arkasında) ----------
function buildElevator() {
  const g = new THREE.Group();
  flat(g, -1.1, 0, 1.1, 2.7, 0, M.marble, 2); flat(g, -1.1, 0, 1.1, 2.7, 2.6, M.metal, 2); bx(g, .9, .03, .9, M.shade, 0, 2.56, 1.4);
  bx(g, .2, 2.72, 2.4, M.woodD, -1.2, 0, 1.5); bx(g, .2, 2.72, 2.4, M.woodD, 1.2, 0, 1.5); bx(g, 2.6, 2.72, .2, M.woodD, 0, 0, 2.8); bx(g, 2.6, .1, 2.9, M.woodD, 0, 2.62, 1.35);
  bx(g, 1.9, .05, .06, M.brass, 0, .95, 2.66);
  const backWall = g.children[g.children.length - 3];

  // ---- ayna (arka duvarda, düzlemsel yansıma): sahte metal panele geri düşer
  const MZ = 2.69, MW = 1.5, MH = 1.7, MY = .62; let mirror = null;
  bx(g, MW + .2, .08, .03, M.brass, 0, MY - .08, MZ - .005); bx(g, MW + .2, .08, .03, M.brass, 0, MY + MH, MZ - .005); [-1, 1].forEach(sd => bx(g, .08, MH, .03, M.brass, sd * (MW / 2 + .06), MY, MZ - .005));
  try {
    const rt = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), vc = new THREE.PerspectiveCamera(), tm = new THREE.Matrix4();
    const mat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: rt.texture }, tm: { value: tm } }, fog: false,
      vertexShader: 'uniform mat4 tm; varying vec4 vUv; void main(){ vUv = tm * vec4(position,1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec4 vUv; void main(){ vec4 c = texture2DProj(tDiffuse, vUv); gl_FragColor = vec4(c.rgb * vec3(.92,.95,1.0), 1.0); #include <encodings_fragment> }' });
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), mat); mm.position.set(0, MY + MH / 2, MZ - .001); mm.rotation.y = Math.PI; g.add(mm);
    const mpos = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3();
    mirror = { mesh: mm, z: MZ, render(rend, scene, cam, self) {
      cam.getWorldPosition(mpos); if (mpos.z > MZ || mpos.z < -.5 || Math.abs(mpos.x) > 1.3) return;       // sadece kabin içindeyken
      cam.getWorldDirection(dir);
      if (dir.z < .05) return;                                                                          // aynaya doğru bakmıyorsa çizme
      vc.position.set(mpos.x, mpos.y, 2 * MZ - mpos.z); tgt.copy(mpos).add(dir); tgt.z = 2 * MZ - tgt.z; up.set(0, 1, 0);
      vc.up.copy(up); vc.fov = cam.fov; vc.aspect = 1; vc.near = .05; vc.far = 60; vc.lookAt(tgt); vc.updateProjectionMatrix(); vc.updateMatrixWorld();
      tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); tm.multiply(vc.projectionMatrix); tm.multiply(vc.matrixWorldInverse); tm.multiply(mm.matrixWorld);
      const vis = mm.visible, bw = backWall.visible; mm.visible = false; backWall.visible = false; if (self) self.group.visible = true;
      const o = rend.getRenderTarget(); rend.setRenderTarget(rt); rend.clear(); rend.render(scene, vc); rend.setRenderTarget(o);
      mm.visible = vis; backWall.visible = bw; if (self) self.group.visible = false;
    } };
  } catch (e) { bx(g, MW, MH, .02, M.metal, 0, MY, MZ - .01); }
  const c = Gfx.cv(128, 64), x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(.4, .2), new THREE.MeshBasicMaterial({ map: tx })); disp.position.set(-1.095, 1.9, 1.1); disp.rotation.y = Math.PI / 2; g.add(disp);
  for (let i = 0; i < 6; i++) { const b = cyl(g, .03, .03, .02, M.brass, -1.09, 1.3 + (i % 3) * .1, .9 + Math.floor(i / 3) * .15, 10); b.rotation.z = Math.PI / 2; }
  const dl = new THREE.Group(), dr = new THREE.Group(); g.add(dl, dr);
  bx(dl, 1.1, 2.5, .06, M.metal, 0, 0, 0); bx(dr, 1.1, 2.5, .06, M.metal, 0, 0, 0); bx(dl, .02, 2.2, .08, M.black, .54, .1, 0); bx(dr, .02, 2.2, .08, M.black, -.54, .1, 0);
  dl.position.set(-.55, 0, .21); dr.position.set(.55, 0, .21);
  function setNumber(txt) { x.fillStyle = '#100800'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ffb040'; x.font = 'bold 44px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 34); tx.needsUpdate = true; }
  setNumber('G');
  let open = 0;
  return { group: g, mirror, light: { x: 0, y: 2.3, z: 1.4, c: 0xffe0b0, i: .9, d: 7 }, setNumber, get open() { return open; }, setOpen(t) { open = Math.max(0, Math.min(1, t)); dl.position.x = -.55 - 1.08 * open; dr.position.x = .55 + 1.08 * open; } };
}
return { AV, mkEyes, mkRush, mkSeek, mkAvatar, mkHuman, mkFigure, mkLurker, buildElevator };
})();
if (typeof window !== 'undefined') window.Ents = Ents;
