// Cozy-game 3D characters built from primitives, with a procedural rig and dance moves.
import * as THREE from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: o.r ?? .62, metalness: 0, ...o.extra});
const geoCache = {};
const G = (k, f) => geoCache[k] || (geoCache[k] = f());
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = false; return m; };

const HEAD_R = .86, HEAD_Y = 2.28;

function onHead(theta, phi, r = HEAD_R) { // theta from +y down, phi around y (0 = +z front)
  return new THREE.Vector3(r * Math.sin(theta) * Math.sin(phi), HEAD_Y + r * Math.cos(theta), r * Math.sin(theta) * Math.cos(phi));
}

function buildHair(head, s, hairMat) {
  const st = s.hair.style;
  // base cap covering the top/back of the head
  const capGeo = new THREE.SphereGeometry(HEAD_R * 1.06, 40, 28, 0, Math.PI * 2, 0, Math.PI * (st === "long" || st === "longcurly" ? .62 : .5));
  const cap = mesh(capGeo, hairMat); cap.position.y = HEAD_Y; cap.rotation.x = -.42; head.add(cap);
  // back of head
  const back = mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 32, 20, Math.PI * 1.08, Math.PI * .84, Math.PI * .3, Math.PI * .42), hairMat);
  back.position.y = HEAD_Y; head.add(back);
  // fringe
  if (s.hair.fringe !== false) {
    const fr = mesh(new THREE.SphereGeometry(.62, 24, 16), hairMat); fr.scale.set(1.25, .42, .62); fr.position.set(s.hair.part ? .12 : 0, HEAD_Y + .62, .5); fr.rotation.z = s.hair.part ? -.22 : 0; head.add(fr);
  }
  if (st === "long" || st === "longwavy") {
    const sheet = mesh(new RoundedBoxGeometry(1.75, 1.5, .5, 4, .24), hairMat); sheet.position.set(0, HEAD_Y - .55, -.42); head.add(sheet);
    for (const sx of [-1, 1]) { const lock = mesh(new THREE.CapsuleGeometry(.26, .95, 8, 16), hairMat); lock.position.set(sx * .8, HEAD_Y - .5, .12); lock.rotation.z = sx * .08; head.add(lock); }
    if (st === "longwavy") for (let i = 0; i < 10; i++) { const b = mesh(G("curlS", () => new THREE.SphereGeometry(.2, 14, 10)), hairMat); b.position.set((i % 5 - 2) * .36, HEAD_Y - 1.15 - (i > 4 ? .12 : 0), -.35 + (i > 4 ? .2 : 0)); head.add(b); }
  }
  if (st === "curly" || st === "longcurly") {
    const n = st === "longcurly" ? 70 : 46;
    for (let i = 0; i < n; i++) {
      const th = Math.acos(1 - (i / n) * (st === "longcurly" ? 1.55 : 1.05)), ph = i * 2.399;
      if (Math.cos(ph) > .55 && th > .95) continue; // keep the face clear
      const p = onHead(th, ph, HEAD_R * 1.06); const b = mesh(G("curl", () => new THREE.SphereGeometry(.26, 14, 10)), hairMat); b.position.copy(p); head.add(b);
    }
  }
  if (st === "spiky") for (let i = 0; i < 16; i++) {
    const th = .25 + (i % 4) * .2, ph = i * 1.1; const p = onHead(th, ph, HEAD_R * 1.02);
    const c = mesh(G("spike", () => new THREE.ConeGeometry(.17, .5, 10)), hairMat); c.position.copy(p); c.lookAt(p.clone().multiplyScalar(2).setY(p.y * 2 - HEAD_Y)); c.rotateX(Math.PI / 2); head.add(c);
  }
  if (st === "quiff") { const q = mesh(new THREE.SphereGeometry(.55, 24, 16), hairMat); q.scale.set(1.3, .6, .9); q.position.set(.1, HEAD_Y + .78, .32); q.rotation.x = -.4; head.add(q); }
  if (st === "messy") for (let i = 0; i < 12; i++) { const p = onHead(.2 + (i % 3) * .22, i * .9, HEAD_R * 1.05); const b = mesh(G("mess", () => new THREE.SphereGeometry(.3, 14, 10)), hairMat); b.scale.set(1, .7, 1); b.position.copy(p); head.add(b); }
}

export function makeCharacter(s) {
  const skin = M(s.skin || "#f6cdb0", {r: .7});
  const hairMat = M(s.hair.color, {r: .55});
  const top = M(s.top.color, {r: .78});
  const root = new THREE.Group(); root.name = "root";
  const hips = new THREE.Group(); hips.position.y = .78; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const head = new THREE.Group(); head.position.y = 0; torso.add(head);
  // torso
  const body = mesh(new THREE.CapsuleGeometry(.44, .34, 10, 20), top); body.scale.set(1.08, 1, .82); body.position.y = .42; torso.add(body);
  if (s.top.shirt) { const sh = mesh(new RoundedBoxGeometry(.34, .5, .1, 3, .05), M(s.top.shirt, {r: .7})); sh.position.set(0, .52, .34); sh.rotation.x = .08; torso.add(sh); }
  if (s.top.tie) { const tie = mesh(new RoundedBoxGeometry(.11, .42, .05, 2, .02), M(s.top.tie, {r: .5})); tie.position.set(0, .45, .4); tie.rotation.x = .1; torso.add(tie);
    const knot = mesh(new THREE.SphereGeometry(.06, 10, 8), M(s.top.tie, {r: .5})); knot.position.set(0, .7, .39); torso.add(knot); }
  if (s.top.type === "sweater") { const col = mesh(new THREE.TorusGeometry(.2, .06, 10, 24), M(s.top.collar || "#fff")); col.rotation.x = Math.PI / 2 - .2; col.position.set(0, .82, .06); torso.add(col); }
  // head
  const hg = new THREE.Group(); hg.position.y = .9; // pivot at neck
  head.add(hg);
  const headInner = new THREE.Group(); headInner.position.y = .8 - HEAD_Y; hg.add(headInner); // head centre ~0.8 above the neck
  const skull = mesh(G("skull", () => new THREE.SphereGeometry(HEAD_R, 48, 36)), skin); skull.scale.set(1.04, .97, .97); skull.position.y = HEAD_Y; headInner.add(skull);
  for (const sx of [-1, 1]) { const ear = mesh(G("ear", () => new THREE.SphereGeometry(.17, 16, 12)), skin); ear.scale.set(.7, 1, .8); ear.position.set(sx * .88, HEAD_Y - .02, 0); headInner.add(ear); }
  const eyeMat = M("#1b1310", {r: .15}), white = M("#ffffff", {r: .2});
  for (const sx of [-1, 1]) {
    const e = mesh(G("eye", () => new THREE.SphereGeometry(.13, 20, 14)), eyeMat, false); e.scale.set(.95, 1.25, .45); e.position.set(sx * .3, HEAD_Y - .02, .8); headInner.add(e);
    const hl = mesh(G("hl", () => new THREE.SphereGeometry(.04, 10, 8)), white, false); hl.position.set(sx * .3 + .045, HEAD_Y + .07, .86); headInner.add(hl);
    const blush = mesh(G("blush", () => new THREE.CircleGeometry(.13, 24)), new THREE.MeshBasicMaterial({color: "#ff8f8f", transparent: true, opacity: .45, depthWrite: false}), false);
    const p = onHead(1.75, sx * .62, HEAD_R + .005); blush.position.copy(p); blush.lookAt(p.clone().sub(new THREE.Vector3(0, HEAD_Y, 0)).multiplyScalar(3).add(new THREE.Vector3(0, HEAD_Y, 0))); headInner.add(blush);
  }
  const nose = mesh(G("nose", () => new THREE.ConeGeometry(.075, .13, 12)), M(s.nose || "#f39a6b", {r: .5}), false); nose.rotation.x = Math.PI / 2; nose.position.set(0, HEAD_Y - .17, .86); headInner.add(nose);
  const mouth = mesh(G("mouth", () => new THREE.TorusGeometry(.1, .02, 8, 20, Math.PI)), M("#5a2a1c"), false); mouth.rotation.z = Math.PI; mouth.position.set(0, HEAD_Y - .3, .82); headInner.add(mouth);
  buildHair(headInner, s, hairMat);
  if (s.beard) {
    const bm = s.beardColor ? M(s.beardColor, {r: .6}) : hairMat;
    if (s.beard === "full" || s.beard === "goatee") { const bd = mesh(new THREE.SphereGeometry(HEAD_R * 1.03, 32, 18, Math.PI / 2 - Math.PI * (s.beard === "full" ? .45 : .2), Math.PI * (s.beard === "full" ? .9 : .4), Math.PI * .64, Math.PI * .34), bm); bd.position.y = HEAD_Y; headInner.add(bd);
      mouth.position.z = .9; }
    if (s.beard === "full" || s.beard === "mustache" || s.beard === "goatee") { const mu = mesh(new THREE.CapsuleGeometry(.06, .22, 6, 12), bm); mu.rotation.z = Math.PI / 2; mu.position.set(0, HEAD_Y - .24, .86); headInner.add(mu); }
  }
  if (s.glasses) {
    const gm = M(s.glasses.color || "#c9a86a", {r: .3, extra: {metalness: .5}});
    const ringGeo = s.glasses.shape === "square" ? new THREE.TorusGeometry(.2, .03, 8, 4) : new THREE.TorusGeometry(.19, .022, 10, 28);
    for (const sx of [-1, 1]) { const r = mesh(ringGeo, gm, false); r.position.set(sx * .3, HEAD_Y - .02, .9); if (s.glasses.shape === "square") r.rotation.z = Math.PI / 4; headInner.add(r);
      const arm = mesh(new THREE.CylinderGeometry(.018, .018, .7, 6), gm, false); arm.rotation.x = Math.PI / 2; arm.position.set(sx * .5, HEAD_Y, .55); headInner.add(arm); }
    const br = mesh(new THREE.CylinderGeometry(.018, .018, .2, 6), gm, false); br.rotation.z = Math.PI / 2; br.position.set(0, HEAD_Y + .02, .9); headInner.add(br);
  }
  if (s.hat === "cap") { const hm = M(s.hatColor || "#202024"); const c = mesh(new THREE.SphereGeometry(HEAD_R * 1.1, 32, 18, 0, Math.PI * 2, 0, Math.PI * .45), hm); c.position.y = HEAD_Y + .02; headInner.add(c);
    const brim = mesh(new THREE.CylinderGeometry(.62, .62, .06, 28, 1, false, -Math.PI / 2, Math.PI), hm); brim.position.set(0, HEAD_Y + .38, .62); brim.scale.set(1, 1, .9); headInner.add(brim); }
  const santa = new THREE.Group(); santa.visible = !!s.santa; headInner.add(santa);
  { const red = M("#d4232f", {r: .7}), fur = M("#ffffff", {r: .95});
    const cone = mesh(new THREE.ConeGeometry(.82, 1.25, 32), red); cone.position.set(0, HEAD_Y + 1.05, -.12); cone.rotation.set(-.35, 0, .12); santa.add(cone);
    const rim = mesh(new THREE.TorusGeometry(.86, .16, 14, 36), fur); rim.rotation.x = Math.PI / 2 - .25; rim.position.set(0, HEAD_Y + .52, 0); santa.add(rim);
    const pom = mesh(new THREE.SphereGeometry(.2, 16, 12), fur); pom.position.set(.32, HEAD_Y + 1.58, -.55); santa.add(pom); }
  // arms
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * .5, .68, 0); torso.add(sh);
    const a = mesh(G("arm", () => new THREE.CapsuleGeometry(.13, .38, 8, 14)), top); a.position.y = -.28; sh.add(a);
    const h = mesh(G("hand", () => new THREE.SphereGeometry(.16, 16, 12)), skin); h.position.y = -.58; sh.add(h);
    sh.rotation.z = sx * .32; arms.push(sh);
  }
  // legs
  const legs = []; const pm = M(s.pants || "#2a2a30", {r: .8}), shoe = M(s.shoes || "#3a2618", {r: .5});
  for (const sx of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(sx * .22, .02, 0); hips.add(lg);
    const l = mesh(G("leg", () => new THREE.CapsuleGeometry(.17, .3, 8, 14)), pm); l.position.y = -.33; lg.add(l);
    const sho = mesh(G("shoe", () => new RoundedBoxGeometry(.32, .2, .46, 3, .09)), shoe); sho.position.set(0, -.68, .06); lg.add(sho);
    legs.push(lg);
  }
  root.userData = {hips, torso, head: hg, arms, legs, santa, move: s.move || "idle", phase: Math.random() * 10, hop: 0};
  root.traverse(o => { if (o.isMesh) o.userData.char = root; });
  return root;
}

const lerp = (a, b, k) => a + (b - a) * k;
// Procedural moves. t in seconds; beat length ~0.4545s (132 bpm)
const BEAT = .4545;
export function animate(ch, t, look = null) {
  const u = ch.userData, b = (t + u.phase) / BEAT * Math.PI, s = Math.sin(b), c = Math.cos(b);
  const [aL, aR] = u.arms, [lL, lR] = u.legs;
  let hy = 0, hr = 0, ty = 0, tz = 0, nod = 0, turn = 0;
  let L = {x: 0, z: -.32}, R = {x: 0, z: .32}, KL = 0, KR = 0, spin = 0;
  switch (u.move) {
    case "idle": { const br = Math.sin(t * 1.6 + u.phase); hy = br * .02; L.z = -.3 - br * .03; R.z = .3 + br * .03; nod = Math.sin(t * .9 + u.phase) * .05; break; }
    case "wave": { R = {x: 0, z: 2.7 + Math.sin(t * 7) * .35}; L.z = -.3; hy = Math.abs(Math.sin(t * 3.5)) * .05; nod = .05; turn = Math.sin(t * 1.2) * .1; break; }
    case "type": { L = {x: -1.25 + Math.sin(t * 14) * .08, z: -.12}; R = {x: -1.25 + Math.sin(t * 14 + 2) * .08, z: .12}; nod = .12 + Math.sin(t * 2) * .03; ty = .05; break; }
    case "music": { nod = Math.abs(s) * .22 - .05; hr = Math.sin(b / 2) * .08; hy = Math.abs(s) * .04; L.z = -.35 + Math.sin(b / 2) * .1; R = {x: 0, z: 2.3 + Math.sin(b) * .2}; break; }
    case "bounce": { hy = Math.abs(s) * .32; L = {x: 0, z: -1.2 - s * .9}; R = {x: 0, z: 1.2 - s * .9}; KL = KR = Math.abs(c) * .3; nod = s * .1; break; }
    case "armsup": { hy = Math.abs(s) * .2; L = {x: 0, z: -2.7 - Math.sin(b * .5) * .3}; R = {x: 0, z: 2.7 - Math.sin(b * .5) * .3}; hr = Math.sin(b * .5) * .18; tz = Math.sin(b * .5) * .1; break; }
    case "disco": { const side = Math.sin(b * .25) > 0 ? 1 : -1; hr = Math.sin(b * .5) * .2; if (side > 0) { R = {x: 0, z: 2.5}; L = {x: 0, z: -.2}; } else { L = {x: 0, z: -2.5}; R = {x: 0, z: .2}; } hy = Math.abs(s) * .12; tz = side * .12; turn = side * .3; break; }
    case "robot": { const q = Math.floor(b / Math.PI) % 4; const P = [[1.4, -.2, .3], [-.2, 1.4, -.3], [1.4, 1.4, 0], [.2, .2, .4]][q]; L = {x: -.2, z: -P[0]}; R = {x: -.2, z: P[1]}; turn = P[2]; hy = q % 2 ? .05 : 0; break; }
    case "spin": { spin = t * 3 + u.phase; L.z = -1.5; R.z = 1.5; hy = .12 + Math.abs(s) * .1; break; }
    case "clap": { const k = (Math.sin(b) + 1) / 2; L = {x: -2.4, z: -.2 - k * .5}; R = {x: -2.4, z: .2 + k * .5}; hy = Math.abs(s) * .18; nod = -.1; break; }
    case "ymca": { const q = Math.floor(b / Math.PI / 2) % 4; const P = [[-2.5, 2.5], [-2.9, 2.9], [-1.6, 1.0], [-2.3, 2.3]][q]; L = {x: q === 2 ? -.6 : 0, z: P[0]}; R = {x: q === 2 ? -.6 : 0, z: P[1]}; hy = Math.abs(s) * .15; break; }
    case "sway": { hr = Math.sin(b * .5) * .14; tz = Math.sin(b * .5) * .1; L = {x: 0, z: -.6 - Math.sin(b * .5) * .5}; R = {x: 0, z: .6 - Math.sin(b * .5) * .5}; hy = Math.abs(s) * .08; nod = Math.sin(b) * .06; break; }
  }
  // hop impulse (click)
  if (u.hop > 0) { u.hop = Math.max(0, u.hop - .016); const k = Math.sin(u.hop / .9 * Math.PI); hy += k * .9; spin += (1 - u.hop / .9) * Math.PI * 2 * (u.hop > 0 ? 1 : 0); L.z = lerp(L.z, -2.6, k); R.z = lerp(R.z, 2.6, k); }
  const S = .18; // smoothing
  u.hips.position.y = lerp(u.hips.position.y, .78 + hy, .5);
  u.hips.rotation.z = lerp(u.hips.rotation.z, tz, S);
  u.hips.rotation.y = spin ? spin : lerp(u.hips.rotation.y, turn, S);
  u.torso.rotation.x = lerp(u.torso.rotation.x, ty, S);
  aL.rotation.z = lerp(aL.rotation.z, L.z, S); aL.rotation.x = lerp(aL.rotation.x, L.x, S);
  aR.rotation.z = lerp(aR.rotation.z, R.z, S); aR.rotation.x = lerp(aR.rotation.x, R.x, S);
  lL.rotation.x = lerp(lL.rotation.x, -KL, S); lR.rotation.x = lerp(lR.rotation.x, -KR, S);
  let ly = hr, lx = nod;
  if (look) { ly += look.x * .5; lx += look.y * .25; }
  u.head.rotation.y = lerp(u.head.rotation.y, ly, .12); u.head.rotation.x = lerp(u.head.rotation.x, lx, .12); u.head.rotation.z = lerp(u.head.rotation.z, hr * .6, .12);
}

// Scene helper: a transparent canvas with soft studio light and a shadow-catching floor.
export function makeStage(canvas, {dark = false, fov = 30} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.1 : 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xffffff, dark ? 0x30285a : 0xd9d2c8, dark ? 1.4 : 1.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e6, dark ? 1.6 : 2.2); key.position.set(4, 9, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -14; key.shadow.camera.right = 14; key.shadow.camera.top = 10; key.shadow.camera.bottom = -6; key.shadow.radius = 6; key.shadow.bias = -.0005; scene.add(key);
  const fill = new THREE.DirectionalLight(dark ? 0x8a7bff : 0xdfe8ff, dark ? 1.2 : .7); fill.position.set(-6, 3, -2); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({opacity: dark ? .45 : .16})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(fov, 1, .1, 200);
  return {renderer, scene, cam, key};
}

// Simple 3D props in the same toy style
export function prop(kind, color = "#c8a27a") {
  const g = new THREE.Group(), wood = M(color, {r: .6});
  if (kind === "desk") {
    const top = mesh(new RoundedBoxGeometry(2.2, .16, 1.1, 3, .06), wood); top.position.y = 1.32; g.add(top);
    for (const x of [-.95, .95]) for (const z of [-.42, .42]) { const l = mesh(new RoundedBoxGeometry(.12, 1.25, .12, 2, .04), wood); l.position.set(x, .64, z); g.add(l); }
  }
  if (kind === "laptop") {
    const dark = M("#c9ccd2", {r: .35}); const base = mesh(new RoundedBoxGeometry(.9, .05, .6, 2, .02), dark); g.add(base);
    const scr = mesh(new RoundedBoxGeometry(.9, .6, .04, 2, .02), dark); scr.position.set(0, .3, -.28); scr.rotation.x = -.2; g.add(scr);
    const glow = mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshBasicMaterial({color: "#9fd0ff"})); glow.position.set(0, .3, -.255); glow.rotation.x = -.2; glow.rotation.y = Math.PI; g.add(glow);
  }
  if (kind === "mug") { const m = mesh(new THREE.CylinderGeometry(.13, .12, .26, 20), M(color, {r: .4})); m.position.y = .13; g.add(m); const h = mesh(new THREE.TorusGeometry(.08, .025, 8, 16), M(color, {r: .4})); h.position.set(.15, .14, 0); g.add(h); }
  if (kind === "gift") { const bx = mesh(new RoundedBoxGeometry(.6, .5, .6, 3, .05), M(color, {r: .55})); bx.position.y = .25; g.add(bx); const rb = M("#ffd25a", {r: .3}); const r1 = mesh(new THREE.BoxGeometry(.62, .52, .1), rb); r1.position.y = .25; g.add(r1); const r2 = mesh(new THREE.BoxGeometry(.1, .52, .62), rb); r2.position.y = .25; g.add(r2); }
  if (kind === "tree") {
    const green = M("#2f9a5e", {r: .6}); [[1.5, 1.4, .9], [1.15, 1.2, 1.8], [.8, 1, 2.6]].forEach(([r, h, y]) => { const c = mesh(new THREE.ConeGeometry(r, h, 28), green); c.position.y = y; g.add(c); });
    const trunk = mesh(new THREE.CylinderGeometry(.22, .26, .5, 14), M("#7a4a2a")); trunk.position.y = .25; g.add(trunk);
    const star = mesh(new THREE.OctahedronGeometry(.28), M("#ffd25a", {r: .25, extra: {emissive: "#ffb300", emissiveIntensity: .6}})); star.position.y = 3.25; g.add(star);
    const cols = ["#e0243a", "#ffd25a", "#6fb6ff", "#ff8ad8"];
    for (let i = 0; i < 26; i++) { const y = .7 + (i / 26) * 2.2, r = 1.45 * (1 - (y - .4) / 3.1) + .05, a = i * 2.4; const o = mesh(G("orn", () => new THREE.SphereGeometry(.11, 12, 10)), M(cols[i % 4], {r: .2, extra: {emissive: cols[i % 4], emissiveIntensity: .35}})); o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.add(o); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
