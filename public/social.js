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
function drawOpts() {
  const box = $('avOpt'); box.innerHTML = '';
  ROWS.forEach(([k, label, n, nm, col]) => {
    const r = document.createElement('div'); r.className = 'r'; const l = document.createElement('span'); l.textContent = label; const a = document.createElement('button'); a.textContent = '◀'; const b = document.createElement('button'); b.textContent = '▶';
    const v = document.createElement('span'); v.className = 'n'; v.textContent = nm(G.av[k]); if (col) v.style.color = col(G.av[k]);
    a.onclick = () => { G.av[k] = (G.av[k] + n - 1) % n; changed(); }; b.onclick = () => { G.av[k] = (G.av[k] + 1) % n; changed(); };
    r.append(l, a, v, b); box.appendChild(r);
  });
}
function changed() { G.av = AV.clean(G.av); saveAv(); drawOpts(); rebuildPrev(); }
function initAv() {
  if (typeof THREE === 'undefined' || prev) return;
  const cv = $('avCv'); let rend;
  try { rend = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; }
  rend.outputEncoding = THREE.sRGBEncoding; rend.setPixelRatio(1); rend.setSize(400, 520, false);
  Gfx.init(rend);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 400 / 520, .1, 20); cam.position.set(0, 1.12, 3.5); cam.lookAt(0, 1.0, 0);
  scene.add(new THREE.AmbientLight(0xffe8d0, .75)); const k = new THREE.DirectionalLight(0xfff0dd, 1.1); k.position.set(2, 3, 3); scene.add(k); const f = new THREE.DirectionalLight(0x8899ff, .4); f.position.set(-3, 1, -2); scene.add(f);
  prev = { rend, scene, cam, h: null }; rebuildPrev(); drawOpts();
  const pre = $('avPre'); pre.innerHTML = '';
  for (let i = 0; i < 16; i++) { const b = document.createElement('button'); b.textContent = i + 1; b.onclick = () => { G.av = AV.clean(AV.presets[i]); changed(); }; pre.appendChild(b); }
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
const V = { on: false, stream: null, ctx: null, peers: new Map(), idx: -1, names: [] };
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
const vbox = $('voice');
function vUI() { vbox.style.display = (V.idx >= 0) ? 'block' : 'none'; vbox.className = V.on ? 'on' : ''; vbox.textContent = V.on ? '🎤 V: mikrofon AÇIK (yakındakiler duyar)' : '🎤 V: mikrofon kapalı'; }
function ensureCtx() { if (!V.ctx) { try { V.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (V.ctx && V.ctx.state === 'suspended') V.ctx.resume(); return V.ctx; }
function mkPeer(i) {
  if (V.peers.has(i)) return V.peers.get(i);
  const pc = new RTCPeerConnection(ICE), P = { pc, i, pann: null, gain: null, el: null, polite: V.idx > i, making: false };
  const tr = pc.addTransceiver('audio', { direction: 'sendrecv' }); P.sender = tr.sender;
  if (V.stream) tr.sender.replaceTrack(V.stream.getAudioTracks()[0]).catch(() => {});
  pc.onicecandidate = e => { if (e.candidate) G.send({ t: 'rtc', to: i, d: { c: e.candidate } }); };
  pc.onnegotiationneeded = async () => { try { P.making = true; await pc.setLocalDescription(); G.send({ t: 'rtc', to: i, d: { s: pc.localDescription } }); } catch (e) {} finally { P.making = false; } };
  pc.ontrack = e => {
    const ctx = ensureCtx(); if (!ctx) return;
    const el = new Audio(); el.muted = true; el.srcObject = e.streams[0] || new MediaStream([e.track]); P.el = el; try { el.play(); } catch (x) {}
    const src = ctx.createMediaStreamSource(el.srcObject), pn = ctx.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'linear'; pn.refDistance = 1.5; pn.maxDistance = 26; pn.rolloffFactor = 1;
    const g = ctx.createGain(); g.gain.value = 1.6; src.connect(pn); pn.connect(g); g.connect(ctx.destination); P.pann = pn; P.gain = g;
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
G.voiceClose = () => { V.peers.forEach(P => { try { P.pc.close(); } catch (e) {} }); V.peers.clear(); if (V.stream) { V.stream.getTracks().forEach(t => t.stop()); V.stream = null; } V.on = false; V.idx = -1; vUI(); };
G.toggleVoice = async () => {
  if (V.idx < 0) return;
  if (V.on) { V.on = false; if (V.stream) V.stream.getAudioTracks().forEach(t => t.enabled = false); vUI(); return; }
  ensureCtx();
  if (!V.stream) {
    try { V.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (e) { G.msg('Mikrofon açılamadı (izin ver ya da HTTPS kullan)', 3500); return; }
    const t = V.stream.getAudioTracks()[0]; V.peers.forEach(P => P.sender.replaceTrack(t).catch(() => {}));
  }
  V.stream.getAudioTracks().forEach(t => t.enabled = true); V.on = true; vUI();
};
G.voiceTick = () => {
  if (!V.ctx || !V.peers.size) return; const L = V.ctx.listener, c = G.cam;
  const x = c.position.x, y = c.position.y, z = c.position.z, yaw = G.yaw, p = G.pitch, fx = -Math.sin(yaw) * Math.cos(p), fy = Math.sin(p), fz = -Math.cos(yaw) * Math.cos(p);
  if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(x, y, z); L.setOrientation(fx, fy, fz, 0, 1, 0); }
  V.peers.forEach((P, i) => {
    if (!P.pann) return; const p = G.posOfPlayer(i); if (!p) return;
    const pn = P.pann; if (pn.positionX) { pn.positionX.value = p.x; pn.positionY.value = p.y + 1.55; pn.positionZ.value = p.z; } else pn.setPosition(p.x, p.y + 1.55, p.z);
    if (P.gain) P.gain.gain.value = G.pl.dead ? 1.2 : 1.6;
  });
};
})();
