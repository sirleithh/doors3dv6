// DOORS 3D — Avatar oluşturucu, yazılı sohbet (mesafeli), sesli sohbet (WebRTC, mesafeye göre ses).
'use strict';
(() => {
const $ = G.$, AV = Ents.AV;
// ---------- avatar ----------
const LS = 'doors3d.av';
function loadAv() { try { const o = JSON.parse(localStorage.getItem(LS) || 'null'); if (o) return AV.clean(o); } catch (e) {} return AV.clean(AV.presets[Math.floor(Math.random() * 16)]); }
G.av = loadAv();
function saveAv() { try { localStorage.setItem(LS, JSON.stringify(G.av)); } catch (e) {} }
const ROWS = [['sk', 'Ten', 6, i => '■', i => '#' + AV.skins[i].toString(16).padStart(6, '0')], ['hs', 'Saç', 7, i => AV.hairN[i]], ['hc', 'Saç rengi', 8, i => '■', i => '#' + AV.hairC[i].toString(16).padStart(6, '0')],
  ['sh', 'Gömlek', 12, i => '■', i => '#' + AV.shirts[i].toString(16).padStart(6, '0')], ['pn', 'Pantolon', 8, i => '■', i => '#' + AV.pants[i].toString(16).padStart(6, '0')],
  ['hat', 'Şapka', 6, i => AV.hatN[i]], ['gl', 'Gözlük', 4, i => AV.glN[i]], ['bd', 'Sakal', 3, i => AV.bdN[i]]];
let prev = null;
function rebuildPrev() {
  if (!prev) return; if (prev.h) prev.scene.remove(prev.h.group); prev.h = Ents.mkHuman('', G.av, true); prev.scene.add(prev.h.group);
}
let cat = null, thumbs = {};
const hex = c => '#' + c.toString(16).padStart(6, '0');
function itemList(k) {
  const R = ROWS.find(r => r[0] === k), n = R[2];
  return Array.from({ length: n }, (_, i) => ({ i, name: R[3](i), col: R[4] ? R[4](i) : null, img: !R[4] }));
}
let headY = null;
function thumbOf(k, i) {
  if (!prev) return null; const key = k + i + '|' + [G.av.sk, G.av.hs, G.av.hc, G.av.hat, G.av.gl, G.av.bd].join();
  if (thumbs[key]) return thumbs[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d'); thumbs[key] = cv;
  try {
    const h = Ents.mkHuman('', Object.assign({}, G.av, { [k]: i }), true); h.group.rotation.y = .25; h.update(0, 0);
    if (headY === null) { const e = Ents.mkHuman('', { sk: 0, hs: 0, hc: 0, sh: 0, pn: 0, hat: 0, gl: 0, bd: 0 }, true), bb = new THREE.Box3().setFromObject(e.group); headY = bb.max.y - .13; }
    const cam = new THREE.PerspectiveCamera(28, 400 / 520, .1, 20); cam.position.set(0, headY + .05, 1.95); cam.lookAt(0, headY + .02, 0);
    prev.scene.remove(prev.h.group); prev.scene.add(h.group); prev.rend.render(prev.scene, cam); x.drawImage(prev.rend.domElement, 0, 60, 400, 400, 0, 0, 96, 96); prev.scene.remove(h.group); prev.scene.add(prev.h.group);
  } catch (e) {}
  return cv;
}
function drawOpts() {
  const box = $('avOpt'); box.innerHTML = '';
  if (!cat) {
    ROWS.slice().sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])).forEach(([k, label, n, nm, col]) => {
      const b = document.createElement('button'); b.className = 'cb'; const l = document.createElement('span'); l.textContent = label; const v = document.createElement('span'); v.className = 'n';
      if (col) { v.textContent = '■'; v.style.color = col(G.av[k]); } else v.textContent = nm(G.av[k]);
      b.append(l, v); b.onclick = () => { cat = k; drawOpts(); }; box.appendChild(b);
    });
    return;
  }
  const R = ROWS.find(r => r[0] === cat), top = document.createElement('div'); top.className = 'ch';
  const back = document.createElement('button'); back.textContent = '◀ Geri'; back.onclick = () => { cat = null; drawOpts(); }; const t = document.createElement('b'); t.textContent = R[1]; top.append(back, t); box.appendChild(top);
  const grid = document.createElement('div'); grid.className = 'cg' + (R[4] ? ' sw' : ''); box.appendChild(grid);
  itemList(cat).forEach(it => {
    const b = document.createElement('button'); b.className = 'ci' + (G.av[cat] === it.i ? ' on' : '');
    if (it.col) { const d = document.createElement('i'); d.style.background = it.col; b.appendChild(d); }
    else { const c = thumbOf(cat, it.i); if (c) { const cc = document.createElement('canvas'); cc.width = cc.height = 96; cc.getContext('2d').drawImage(c, 0, 0); b.appendChild(cc); } const s = document.createElement('small'); s.textContent = it.name; b.appendChild(s); }
    b.onclick = () => { G.av[cat] = it.i; changed(true); }; grid.appendChild(b);
  });
}
const ORDER = ['hs', 'bd', 'hat', 'gl', 'sk', 'hc', 'sh', 'pn'];
function changed(keep) { G.av = AV.clean(G.av); saveAv(); drawOpts(); rebuildPrev(); }
function initAv() {
  if (typeof THREE === 'undefined' || prev) return;
  const cv = $('avCv'); let rend;
  try { rend = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; }
  rend.outputEncoding = THREE.sRGBEncoding; rend.setPixelRatio(1); rend.setSize(400, 520, false);
  Gfx.init(rend);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 400 / 520, .1, 20); cam.position.set(0, 1.12, 3.5); cam.lookAt(0, 1.0, 0);
  scene.add(new THREE.AmbientLight(0xffe8d0, .75)); const k = new THREE.DirectionalLight(0xfff0dd, 1.1); k.position.set(2, 3, 3); scene.add(k); const f = new THREE.DirectionalLight(0x8899ff, .4); f.position.set(-3, 1, -2); scene.add(f);
  prev = { rend, scene, cam, h: null }; rebuildPrev(); drawOpts();
  $('bRnd').onclick = () => { ROWS.forEach(([k, , n]) => G.av[k] = Math.floor(Math.random() * n)); changed(); };
  let t = 0, last = performance.now();
  (function loop(now) { if ($('title').style.display === 'none') { prev.rend.dispose && 0; return; } requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; prev.h.group.rotation.y = Math.sin(t * .8) * .6 + .25; prev.h.update(dt, 0); rend.render(scene, cam); })(last);
}
addEventListener('load', () => setTimeout(initAv, 40));
G.rebuildSelf = () => {
  if (G.selfAv) G.scene.remove(G.selfAv.group); G.selfAv = Ents.mkHuman('', G.av, true); G.selfAv.group.visible = false; G.scene.add(G.selfAv.group);
};

// ---------- yazılı sohbet ----------
const log = $('chat'), inp = $('chatIn'); let chatOpen = false;
G.chatOpen = () => chatOpen;
function addLine(name, text, op) {
  const d = document.createElement('div'); d.className = 'l'; const b = document.createElement('b'); b.textContent = name + ': '; d.appendChild(b); d.appendChild(document.createTextNode(text)); d.style.opacity = op;
  log.appendChild(d); while (log.children.length > 7) log.removeChild(log.firstChild);
  setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 1100); }, 11000);
}
G.openChat = () => {
  if (chatOpen) return; chatOpen = true; G.keys = {}; inp.style.display = 'block'; inp.value = ''; inp.focus();
};
function closeChat(send) {
  if (!chatOpen) return; chatOpen = false; const t = inp.value.trim(); inp.style.display = 'none'; inp.blur();
  if (send && t) { G.send({ t: 'chat', text: t }); }
}
inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { closeChat(true); e.preventDefault(); } else if (e.key === 'Escape') { closeChat(false); } });
G.onChat = m => {
  let d = 0, mine = false;
  if (m.id != null) { const p = G.posOfLobby(m.id); if (p) d = Math.hypot(p.x - G.pl.x, p.z - G.pl.z); }
  else { mine = m.i === G.myIdx(); const p = mine ? null : G.posOfPlayer(m.i); if (p) d = Math.hypot(p.x - G.pl.x, p.z - G.pl.z); if (G.pl.dead) d = 0; }
  const MAXD = 30; if (!mine && d > MAXD) return;
  addLine(m.name, m.text, mine ? 1 : Math.max(.4, 1 - d / MAXD));
};
G.clearChat = () => { log.innerHTML = ''; };

// ---------- sesli sohbet (WebRTC mesh + mesafeli ses) ----------
const V = { on: false, raw: null, src: null, mg: null, dest: null, track: null, ctx: null, out: null, peers: new Map(), idx: -1, names: [] };
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
const vbox = $('voice');
const VS = G.S.voice = Object.assign({ mic: 1, vol: 1, inDev: '', outDev: '', peer: {} }, G.S.voice || {}); VS.peer = VS.peer || {};
function vUI() { vbox.style.display = (V.idx >= 0) ? 'block' : 'none'; vbox.className = V.on ? 'on' : ''; vbox.textContent = V.on ? '🎤 V: mikrofon AÇIK (yakındakiler duyar)' : '🎤 V: mikrofon kapalı'; }
function applySink() { if (V.ctx && V.ctx.setSinkId && VS.outDev) { try { V.ctx.setSinkId(VS.outDev || '').catch(() => {}); } catch (e) {} } }
function ensureCtx() {
  if (!V.ctx) { try { V.ctx = new (window.AudioContext || window.webkitAudioContext)(); V.out = V.ctx.createGain(); V.out.gain.value = VS.vol; V.out.connect(V.ctx.destination); applySink(); } catch (e) {} }
  if (V.ctx && V.ctx.state === 'suspended') V.ctx.resume(); return V.ctx;
}
function mkPeer(i) {
  if (V.peers.has(i)) return V.peers.get(i);
  const pc = new RTCPeerConnection(ICE), P = { pc, i, pann: null, gain: null, el: null, polite: V.idx > i, making: false };
  const tr = pc.addTransceiver('audio', { direction: 'sendrecv' }); P.sender = tr.sender;
  if (V.track) tr.sender.replaceTrack(V.track).catch(() => {});
  pc.onicecandidate = e => { if (e.candidate) G.send({ t: 'rtc', to: i, d: { c: e.candidate } }); };
  pc.onnegotiationneeded = async () => { try { P.making = true; await pc.setLocalDescription(); G.send({ t: 'rtc', to: i, d: { s: pc.localDescription } }); } catch (e) {} finally { P.making = false; } };
  pc.ontrack = e => {
    const ctx = ensureCtx(); if (!ctx) return;
    const el = new Audio(); el.muted = true; el.srcObject = e.streams[0] || new MediaStream([e.track]); P.el = el; try { el.play(); } catch (x) {}
    const src = ctx.createMediaStreamSource(el.srcObject), pn = ctx.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'linear'; pn.refDistance = 1.5; pn.maxDistance = 26; pn.rolloffFactor = 1;
    const g = ctx.createGain(); g.gain.value = 1.6; src.connect(pn); pn.connect(g); g.connect(V.out || ctx.destination); P.pann = pn; P.gain = g;
  };
  V.peers.set(i, P); return P;
}
G.voiceSync = (names, idx) => {
  V.idx = idx; V.names = names; vUI();
  if (typeof RTCPeerConnection === 'undefined') return;
  names.forEach((nm, i) => { if (nm && i !== idx) mkPeer(i); });
  [...V.peers.keys()].forEach(i => { if (!names[i]) { const P = V.peers.get(i); try { P.pc.close(); } catch (e) {} V.peers.delete(i); } });
};
G.onRtc = async m => {
  const P = mkPeer(m.from), d = m.d; if (!P) return;
  try {
    if (d.s) {
      const collide = d.s.type === 'offer' && (P.making || P.pc.signalingState !== 'stable');
      if (collide && !P.polite) return;
      await P.pc.setRemoteDescription(d.s);
      if (d.s.type === 'offer') { await P.pc.setLocalDescription(); G.send({ t: 'rtc', to: m.from, d: { s: P.pc.localDescription } }); }
    } else if (d.c) { try { await P.pc.addIceCandidate(d.c); } catch (e) {} }
  } catch (e) {}
};
G.voiceClose = () => { V.peers.forEach(P => { try { P.pc.close(); } catch (e) {} }); V.peers.clear(); if (V.raw) { V.raw.getTracks().forEach(t => t.stop()); V.raw = null; } if (V.src) { try { V.src.disconnect(); } catch (e) {} V.src = null; } V.on = false; V.idx = -1; vUI(); };
async function openMic() {
  const ctx = ensureCtx(); if (!ctx) throw new Error('ctx');
  const base = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }; let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: VS.inDev ? Object.assign({ deviceId: { exact: VS.inDev } }, base) : base, video: false }); }
  catch (e) { if (!VS.inDev) throw e; VS.inDev = ''; G.saveS(); st = await navigator.mediaDevices.getUserMedia({ audio: base, video: false }); }
  if (V.raw) V.raw.getTracks().forEach(t => t.stop()); if (V.src) { try { V.src.disconnect(); } catch (e) {} }
  V.raw = st; V.src = ctx.createMediaStreamSource(st);
  if (!V.mg) { V.mg = ctx.createGain(); V.dest = ctx.createMediaStreamDestination(); V.mg.connect(V.dest); V.track = V.dest.stream.getAudioTracks()[0]; V.peers.forEach(P => P.sender.replaceTrack(V.track).catch(() => {})); }
  V.src.connect(V.mg); V.mg.gain.value = VS.mic; V.track.enabled = V.on;
}
G.toggleVoice = async () => {
  if (V.idx < 0) return;
  if (V.on) { V.on = false; if (V.track) V.track.enabled = false; vUI(); return; }
  ensureCtx();
  if (!V.raw) { try { await openMic(); } catch (e) { G.msg('Mikrofon açılamadı (izin ver ya da HTTPS kullan)', 3500); return; } fillDevs(); }
  V.on = true; if (V.track) V.track.enabled = true; vUI();
};
G.voiceTick = () => {
  if (!V.ctx || !V.peers.size) return; const L = V.ctx.listener, c = G.cam;
  const x = c.position.x, y = c.position.y, z = c.position.z, yaw = G.yaw, p = G.pitch, fx = -Math.sin(yaw) * Math.cos(p), fy = Math.sin(p), fz = -Math.cos(yaw) * Math.cos(p);
  if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(x, y, z); L.setOrientation(fx, fy, fz, 0, 1, 0); }
  V.peers.forEach((P, i) => {
    if (!P.pann) return; const p = G.posOfPlayer(i); if (!p) return;
    const pn = P.pann; if (pn.positionX) { pn.positionX.value = p.x; pn.positionY.value = p.y + 1.55; pn.positionZ.value = p.z; } else pn.setPosition(p.x, p.y + 1.55, p.z);
    if (P.gain) { const k = VS.peer[V.names[i]]; P.gain.gain.value = (G.pl.dead ? 1.2 : 1.6) * (k == null ? 1 : k); }
  });
};
// ---- ses ayarları (ESC menüsü)
const fillSel = (el, list, cur, defLabel) => { el.innerHTML = ''; const d = document.createElement('option'); d.value = ''; d.textContent = defLabel; el.appendChild(d); list.forEach((x, k) => { const o = document.createElement('option'); o.value = x.deviceId; o.textContent = x.label || (defLabel + ' ' + (k + 1)); el.appendChild(o); }); el.value = list.some(x => x.deviceId === cur) ? cur : ''; };
async function fillDevs() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  try { const l = await navigator.mediaDevices.enumerateDevices(); fillSel($('vIn'), l.filter(d => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications'), VS.inDev, 'Varsayılan mikrofon'); fillSel($('vOut'), l.filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications'), VS.outDev, 'Varsayılan hoparlör'); } catch (e) {}
  $('vOut').disabled = !(window.AudioContext && AudioContext.prototype.setSinkId); $('vOut').title = $('vOut').disabled ? 'Bu tarayıcı çıkış cihazı seçmeyi desteklemiyor (Chrome/Edge kullan)' : '';
}
function drawPeers() {
  const box = $('vPeers'); box.innerHTML = ''; if (V.idx < 0) return;
  V.names.forEach((nm, i) => {
    if (!nm || i === V.idx) return; const k = VS.peer[nm] == null ? 1 : VS.peer[nm];
    const r = document.createElement('div'); r.className = 'row'; const l = document.createElement('span'); l.textContent = '🔊 ' + nm; const s = document.createElement('input'); s.type = 'range'; s.min = 0; s.max = 2; s.step = .05; s.value = k;
    const v = document.createElement('span'); v.className = 'v'; v.textContent = Math.round(k * 100) + '%'; s.oninput = () => { VS.peer[nm] = +s.value; v.textContent = Math.round(s.value * 100) + '%'; G.saveS(); };
    r.append(l, s, v); box.appendChild(r);
  });
}
G.voiceUI = () => {
  const pc = x => Math.round(x * 100) + '%';
  $('vMic').value = VS.mic; $('vMicV').textContent = pc(VS.mic); $('vVol').value = VS.vol; $('vVolV').textContent = pc(VS.vol);
  fillDevs(); drawPeers();
};
$('vMic').oninput = e => { VS.mic = +e.target.value; $('vMicV').textContent = Math.round(VS.mic * 100) + '%'; if (V.mg) V.mg.gain.value = VS.mic; G.saveS(); };
$('vVol').oninput = e => { VS.vol = +e.target.value; $('vVolV').textContent = Math.round(VS.vol * 100) + '%'; if (V.out) V.out.gain.value = VS.vol; G.saveS(); };
$('vIn').onchange = async e => { VS.inDev = e.target.value; G.saveS(); if (V.raw) { try { await openMic(); } catch (x) { G.msg('Mikrofon açılamadı', 2500); } } };
$('vOut').onchange = e => { VS.outDev = e.target.value; G.saveS(); if (V.ctx && V.ctx.setSinkId) { try { V.ctx.setSinkId(VS.outDev || '').catch(() => {}); } catch (x) {} } };
$('vRef').onclick = async () => { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(t => t.stop()); } catch (e) { G.msg('Mikrofon izni verilmedi', 2500); } fillDevs(); };
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => fillDevs());
})();
