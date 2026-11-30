// Opening: a 1980s 16 mm "carrier air wing" style edit. Warm faded film, grain, gate weave, soft vignette window,
// hard cuts on the beat, strobe cuts, white flash, picture-in-picture splits and punchy italic captions.
// Timeline is in "edit seconds" at 136 BPM; main.js maps the music clock onto it so cuts land on the beat.
// All shots, models and caption wording are original to this game.
import * as THREE from 'three';
import { buildHornet } from './jet.js?v=20261130c';
import { buildBlackHawk, SCALE as HELI_SCALE } from './heli.js?v=20261130c';
import { makeSky } from './sky.js?v=20261130c';
import * as T from './textures.js?v=20261130c';
import { Water } from 'three/addons/objects/Water.js';

const V3 = THREE.Vector3; const std = (o) => new THREE.MeshStandardMaterial(o);
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, t) => a + (b - a) * t;
export const EDIT_BPM = 136;
export const EDIT_LEN = 63;

function person(color, { helmet = color, suit = '#3d4148', head = true } = {}) {
  const g = new THREE.Group();
  const jersey = std({ color, roughness: 0.8 }), pants = std({ color: suit, roughness: 0.9 }), skin = std({ color: '#c99a78', roughness: 0.8 });
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.7, 4, 8), pants); legL.position.set(-0.12, 0.47, 0); legL.geometry.translate(0, -0.0, 0);
  const legR = legL.clone(); legR.position.x = 0.12;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 4, 10), jersey); torso.position.y = 1.18;
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin); hd.position.y = 1.62;
  const cran = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), std({ color: helmet, roughness: 0.5 })); cran.position.y = 1.64;
  const arm = (s) => { const p = new THREE.Group(); p.position.set(s * 0.27, 1.42, 0); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 6), jersey); a.position.y = -0.3; p.add(a); const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), std({ color: '#e8e2cf' })); h.position.y = -0.6; p.add(h); g.add(p); return p; };
  g.add(legL, legR, torso); if (head) g.add(hd, cran);
  const L = arm(-1), R = arm(1);
  g.userData = { L, R, legL, legR };
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// flight helmet with dark visor and oxygen mask (for cockpit close-ups)
function helmet() {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), std({ color: '#e9e6dc', roughness: 0.35 })); g.add(shell);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.163, 20, 10, -1.1, 2.2, 1.0, 0.7), std({ color: '#2a1c0c', roughness: 0.05, metalness: 0.9 })); visor.rotation.y = Math.PI; g.add(visor);
  const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.12, 12).rotateX(Math.PI / 2), std({ color: '#4a4f52', roughness: 0.6 })); mask.position.set(0, -0.08, -0.12); g.add(mask);
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), std({ color: '#2b2e30' })); hose.position.set(0.06, -0.2, -0.08); hose.rotation.z = 0.5; g.add(hose);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 30, Math.PI), std({ color: '#c8342a' })); stripe.rotation.y = Math.PI / 2; g.add(stripe);
  return g;
}
function pilotInto(jet) { // seated pilot inside the canopy
  const p = new THREE.Group(); const h = helmet(); h.position.set(0, 1.1, -5.35); p.add(h);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.35, 4, 10), std({ color: '#55583f', roughness: 0.9 })); body.position.set(0, 0.78, -5.25); p.add(body);
  jet.add(p); jet.traverse((o) => { if (o.material && o.material.transparent && o.material.opacity > 0.7 && o.material.metalness > 0.5) { o.material = o.material.clone(); o.material.opacity = 0.32; } });
  jet.userData.helmet = h; return h;
}
function radarTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const tex = new THREE.CanvasTexture(c);
  tex.userData.draw = (t) => {
    const g = c.getContext('2d'); g.fillStyle = '#0b0f06'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#c9b23a'; g.lineWidth = 2; for (const r of [30, 60, 90, 118]) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(128, 8); g.lineTo(128, 248); g.moveTo(8, 128); g.lineTo(248, 128); g.stroke();
    const a = t * 2.4; const grd = g.createConicGradient(a - 0.6, 128, 128); grd.addColorStop(0, 'rgba(230,210,80,0)'); grd.addColorStop(0.1, 'rgba(230,210,80,0.55)'); grd.addColorStop(0.101, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe36a'; for (const [x, y] of [[160, 80], [92, 170], [180, 150]]) { g.fillRect(x, y, 5, 5); }
    tex.needsUpdate = true;
  };
  return tex;
}

// ---------------------------------------------------------------- film look
const FILM_FRAG = `
uniform sampler2D tDiffuse; uniform float time, flash, fade, weave; uniform vec2 res; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  uv += vec2(sin(time*7.1)*0.0012, sin(time*5.3+1.)*0.0018) * weave;            // gate weave
  vec2 px = 1.0 / res;
  vec3 c = texture2D(tDiffuse, uv).rgb * 0.4;                                       // soft 16 mm optics
  c += texture2D(tDiffuse, uv + vec2(px.x*1.5, 0.)).rgb * 0.15; c += texture2D(tDiffuse, uv - vec2(px.x*1.5, 0.)).rgb * 0.15;
  c += texture2D(tDiffuse, uv + vec2(0., px.y*1.5)).rgb * 0.15; c += texture2D(tDiffuse, uv - vec2(0., px.y*1.5)).rgb * 0.15;
  c.r = mix(c.r, texture2D(tDiffuse, uv + vec2(px.x*2.,0.)).r, 0.5);              // a touch of fringing
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 0.85);                                                         // faded colour
  c *= vec3(1.07, 1.0, 0.88);                                                        // warm stock
  c = (c - 0.5) * 1.12 + 0.5; c = max(c, 0.0);                                       // contrasty print
  c = c * 0.95 + vec3(0.025, 0.02, 0.015);                                           // slightly lifted blacks
  // rounded, soft-edged projector window
  vec2 q = abs(vUv - 0.5) * 2.0; q.x *= 1.0; vec2 d = max(q - vec2(0.82, 0.74), 0.0);
  float win = 1.0 - smoothstep(0.0, 0.22, length(d) - 0.0);
  float vig = smoothstep(1.35, 0.35, length((vUv - 0.5) * vec2(1.25, 1.45)));
  c *= mix(0.25, 1.0, vig) * win;
  c += (h(vUv * res + fract(time) * 91.0) - 0.5) * 0.07 * (0.25 + 0.75 * smoothstep(0.0, 0.25, l)); // grain (quieter in the blacks)
  c *= 0.97 + 0.03 * sin(time * 50.0);                                               // flicker
  c = mix(c, vec3(1.0, 0.97, 0.9), flash);
  c *= fade;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Intro {
  constructor(renderer, opts = {}) {
    this.renderer = renderer; this.t = 0; this.r = 0; this.done = false; this.capEl = opts.capEl; this.songName = opts.songName || '';
    const scene = this.scene = new THREE.Scene();
    this.cams = [0, 1, 2].map(() => new THREE.PerspectiveCamera(40, 1, 0.05, 8000));
    this.camera = this.cams[0];
    const sunDir = this.sunDir = new V3(0.45, 0.42, -1).normalize();
    const sky = makeSky({ sunDir, zenith: '#2a5ea8', horizon: '#e9c9a0', horizonAway: '#8fb0cf', sunColor: '#ffe0aa', cloudLit: '#ffffff', cloudDark: '#9a98a2', groundCol: '#2a2a30', sunSize: 0.03, sunGlow: 1.1, cover: 0.3 });
    sky.scale.setScalar(5); scene.add(sky); this.sky = sky;
    scene.fog = new THREE.FogExp2('#c9b9a4', 0.00028);
    scene.add(new THREE.HemisphereLight('#a9c2ea', '#6a5a4a', 1.0));
    const sun = this.sun = new THREE.DirectionalLight('#ffe2b8', 3.4); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 800 }); sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target);
    const water = this.water = new Water(new THREE.PlaneGeometry(14000, 14000), { textureWidth: 512, textureHeight: 512, waterNormals: T.waterNormalTex(), sunDirection: sunDir, sunColor: 0xffd0a0, waterColor: 0x1c3e4e, distortionScale: 3.6, fog: true });
    water.rotation.x = -Math.PI / 2; water.position.y = -20; water.material.uniforms.size.value = 4; scene.add(water);
    // full-size deck slice + hull, island, cat track
    const c = document.createElement('canvas'); c.width = 512; c.height = 2048; const x = c.getContext('2d');
    x.fillStyle = '#56595d'; x.fillRect(0, 0, 512, 2048);
    for (let i = 0; i < 30000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.08})`; x.fillRect(Math.random() * 512, Math.random() * 2048, 3, 2); }
    x.fillStyle = '#8f8f8c'; x.fillRect(250, 0, 12, 2048); x.fillStyle = '#e6d34c'; x.fillRect(150, 0, 5, 2048); x.fillRect(357, 0, 5, 2048);
    x.fillStyle = '#ece6cf'; for (let y = 40; y < 2048; y += 90) x.fillRect(64, y, 6, 50);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(76, 370).rotateX(-Math.PI / 2), std({ map: T.toTex(c), roughness: 0.85 })); deck.position.set(0, 0, -30); deck.receiveShadow = true; scene.add(deck);
    const hullM = std({ color: '#5a6168', roughness: 0.8 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(76, 20, 370), hullM); hull.position.set(0, -10.05, -30); hull.receiveShadow = true; scene.add(hull);
    const island = this.island = new THREE.Group(); island.position.set(30, 0, 40);
    for (const [w, h, d, y] of [[12, 14, 30, 7], [10, 6, 20, 17], [8, 3, 16, 21.5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hullM); b.position.y = y; b.castShadow = true; island.add(b); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 18), hullM); mast.position.y = 32; island.add(mast);
    const num = document.createElement('canvas'); num.width = 256; num.height = 128; const ng = num.getContext('2d'); ng.fillStyle = '#e8e4d6'; ng.font = 'bold 110px Arial'; ng.textAlign = 'center'; ng.fillText('73', 128, 105);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), std({ map: T.toTex(num), transparent: true })); nm.position.set(-6.05, 17, 0); nm.rotation.y = -Math.PI / 2; island.add(nm);
    scene.add(island);
    this.smoke = [];
    // jets: one on the catapult (with pilot), parked rows, a taxiing one, and a four-ship in the sky
    const glow = this.glow = T.glowTex();
    this.cat = buildHornet({ modex: '214', paint: '#8b9198' }); this.cat.position.set(0, 2.35, 18); scene.add(this.cat); this.catHelmet = pilotInto(this.cat);
    const parked = [[-24, 70, 2.6, '106'], [-24, 84, 2.6, '111'], [-25, 98, 2.6, '200'], [-25, 112, 2.6, '201'], [22, 110, -2.3, '305'], [22, 124, -2.3, '307']];
    this.parked = parked.map(([px, pz, ry, n]) => { const j = buildHornet({ modex: n }); j.position.set(px, 2.35, pz); j.rotation.y = ry; scene.add(j); return j; });
    pilotInto(this.parked[0]);
    this.sky4 = ['100', '101', '102', '103'].map((n, i) => { const j = buildHornet({ modex: n, paint: '#9aa1a8' }); scene.add(j); j.userData.h = pilotInto(j); return j; });
    this.solo = buildHornet({ modex: '210' }); scene.add(this.solo);
    // the Black Hawk from the convoy sim, at full size: plane guard off the side, then a low pass over the deck
    this.heli = buildBlackHawk({ tailNumber: '55' }); this.heli.scale.setScalar(1 / HELI_SCALE); scene.add(this.heli);
    // people: deck crew, yellow-shirt director, three aviators walking, a pilot giving a thumbs-up
    const C = this.crew = {};
    const put = (k, col, p, ry = 0, o) => { const m = person(col, o); m.position.copy(p); m.rotation.y = ry; scene.add(m); C[k] = m; return m; };
    put('yellow', '#e8d232', new V3(4, 0, 6), Math.PI);
    put('green1', '#2f9a4c', new V3(-3.5, 0, 10), 0.4); put('green2', '#2f9a4c', new V3(4.5, 0, 14), -0.6);
    put('white', '#ececec', new V3(-6, 0, 16), 0.8); put('red', '#c8342a', new V3(-18, 0, 60), 1.2); put('brown', '#7b5534', new V3(-20, 0, 78), 2.2);
    this.walk = [0, 1, 2, 3, 4].map((i) => put('w' + i, ['#e8d232', '#2f9a4c', '#7b5534', '#ececec', '#2f9a4c'][i], new V3(-8 + i * 1.6, 0, 40 + (i % 2) * 2), 0));
    this.aviators = [0, 1, 2].map((i) => put('a' + i, '#6b6a4a', new V3(-30 + i * 1.1, 0, 120 + (i % 2) * 0.8), 0, { suit: '#6b6a4a', helmet: '#e9e6dc' }));
    this.thumb = put('thumb', '#6b6a4a', new V3(-21, 0, 72.5), -0.9, { suit: '#6b6a4a', helmet: '#6b4a30' });
    // radar scope in its own little scene
    this.radarScene = new THREE.Scene(); this.radar = radarTex();
    this.radarScene.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ map: this.radar })));
    this.radarCam = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 10); this.radarCam.position.z = 5;
    // render target + film pass
    this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
    this.film = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: this.rt.texture }, time: { value: 0 }, flash: { value: 0 }, fade: { value: 1 }, weave: { value: 1 }, res: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FILM_FRAG, depthTest: false, depthWrite: false });
    this.fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.film); this.fsq.frustumCulled = false;
    this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsq); this.fsCam = new THREE.Camera();
    this.edl = buildEDL(this);
    this.caps = buildCaptions(this.songName);
    this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 1.5); this.rt.setSize(Math.floor(w * d), Math.floor(h * d)); this.film.uniforms.res.value.set(w * d, h * d); this.aspect = w / h; }
  // r = edit time (seconds of the reference cut)
  update(dt, r) {
    this.t += dt; this.r = r ?? this.r + dt; const t = this.t, R = this.r;
    this.water.material.uniforms.time.value = t * 0.5; this.sky.userData.uniforms.time.value = t;
    // crew life
    for (const [i, m] of this.walk.entries()) { m.position.z = 48 - ((t * 1.25 + i * 3) % 16); const s = Math.sin(t * 6 + i); m.userData.legL.rotation.x = s * 0.5; m.userData.legR.rotation.x = -s * 0.5; m.userData.L.rotation.x = -s * 0.4; m.userData.R.rotation.x = s * 0.4; }
    for (const [i, m] of this.aviators.entries()) { m.position.z = 128 - ((t * 1.3) % 14) + (i % 2) * 0.8; const s = Math.sin(t * 6.3 + i * 2); m.userData.legL.rotation.x = s * 0.45; m.userData.legR.rotation.x = -s * 0.45; m.userData.L.rotation.x = -s * 0.3; m.userData.R.rotation.z = 0.3; }
    const Y = this.crew.yellow.userData; const up = R > 24 && R < 29 ? 1 : 0;
    Y.L.rotation.z = up ? -2.9 + Math.sin(t * 4) * 0.15 : -0.6 + Math.sin(t * 3) * 0.6; Y.R.rotation.z = up ? 2.9 - Math.sin(t * 4) * 0.15 : 0.6 + Math.sin(t * 3 + 1) * 0.6;
    for (const k of ['green1', 'white']) this.crew[k].userData.R.rotation.z = R > 9 && R < 20 ? 2.4 : 0.2;
    this.thumb.userData.R.rotation.z = 2.5 + Math.sin(t * 2) * 0.05;
    // catapult jet: taxis onto the shuttle (10-14 s), runs up, launches at 20.3 s
    let z = 18, v = 0;
    if (R > 10.4) z = lerp(18, 0, ease(Math.min(1, (R - 10.4) / 3.4)));
    if (R > 20.3) { const s = R - 20.3; v = Math.min(80, 45 * s); z = -0.5 * 45 * Math.min(s, 1.78) ** 2 - (s > 1.78 ? 80 * (s - 1.78) : 0); }
    this.cat.position.set(0, 2.35 + (z < -170 ? (-170 - z) * 0.12 : 0), z); this.cat.rotation.x = z < -170 ? Math.min(0.2, (-170 - z) * 0.004) : 0;
    this.cat.userData.animate(dt, { thr: R > 18 ? 1 : 0.4, ab: R > 18 && R < 26, gearDown: z > -200 });
    // sky four-ship: a wide left-hand orbit 160 m up, 1.5 km out
    const a = t * 0.045 + 1.2, cx = -600, cz = -1200, rad = 900;
    this.sky4.forEach((j, i) => {
      const off = [[0, 0, 0], [14, -1, 12], [28, -2, 24], [-14, -1, 12]][i];
      const p = new V3(cx + Math.cos(a) * rad, 160, cz + Math.sin(a) * rad); const f = new V3(-Math.sin(a), 0, Math.cos(a)); const rgt = new V3().crossVectors(f, new V3(0, 1, 0));
      j.position.copy(p).addScaledVector(rgt, off[0]).addScaledVector(f, -off[2]).add(new V3(0, off[1], 0));
      j.lookAt(j.position.clone().sub(f)); j.rotateZ(-0.35); j.updateMatrixWorld(true); j.userData.animate(dt, { thr: 0.8, gearDown: false });
    });
    // solo jet: pulls up into a vertical climb ahead of the ship
    const sp = (t * 70) % 1400; this.solo.position.set(-80, 40 + Math.max(0, sp - 400) * 0.9, -300 - Math.min(sp, 400)); this.solo.rotation.set(sp > 400 ? Math.min(1.4, (sp - 400) * 0.01) : 0, 0, 0); this.solo.userData.animate(dt, { thr: 1, ab: true, gearDown: false });
    // helicopter (plane guard) hovering off the side
    if (R > 21.6 && R < 24.6) { // low pass across the bow, nose down a touch, banking out
      const k = (R - 21.6) / 3; this.heli.position.set(-70 + k * 150, 9 + k * 3, -95 + k * 10); this.heli.rotation.set(0.12, -Math.PI / 2 + 0.1, -0.08 - k * 0.15);
    } else { this.heli.position.set(-120 + Math.sin(t * 0.2) * 4, 18 + Math.sin(t * 0.7), -40); this.heli.rotation.set(0.03, 0.6, Math.sin(t * 0.5) * 0.03); }
    this.heli.userData.animate(dt, 1);
    // island funnel haze
    if (Math.random() < dt * 6) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: '#6a645c', transparent: true, depthWrite: false, opacity: 0.4, fog: true })); s.position.set(30, 35, 40); s.scale.setScalar(4); this.scene.add(s); this.smoke.push({ s, a: 0 }); }
    for (let i = this.smoke.length - 1; i >= 0; i--) { const p = this.smoke[i]; p.a += dt; p.s.position.x -= dt * 3; p.s.position.y += dt * 2; p.s.position.z += dt * 4; p.s.scale.setScalar(4 + p.a * 4); p.s.material.opacity = 0.4 * Math.max(0, 1 - p.a / 6); if (p.a > 6) { this.scene.remove(p.s); this.smoke.splice(i, 1); } }
    this.radar.userData.draw(t);
    // which shot
    let i = 0; while (i < this.edl.length - 1 && this.edl[i + 1].t <= R) i++;
    const sh = this.shot = this.edl[i]; const next = this.edl[i + 1]; const d = (next ? next.t : sh.t + 3) - sh.t; this.k = Math.min(1, Math.max(0, (R - sh.t) / d));
    // captions
    this.drawCaps(R);
    if (R > EDIT_LEN) this.done = true;
  }
  setCam(cam, s, k, aspect) {
    const P = (a, b) => (typeof a === 'function' ? a(this).clone() : new V3(...a)).lerp(typeof b === 'function' ? b(this).clone() : new V3(...b), ease(k));
    cam.position.copy(P(s.from, s.to ?? s.from)); cam.lookAt(P(s.look, s.lookTo ?? s.look));
    cam.fov = s.fov || 40; cam.aspect = aspect; cam.near = s.near || 0.05; cam.updateProjectionMatrix();
    if (s.roll) cam.rotateZ(s.roll);
    cam.position.x += Math.sin(this.t * 1.7) * 0.015; cam.position.y += Math.sin(this.t * 2.3) * 0.012; // handheld
  }
  render() {
    const rd = this.renderer, sh = this.shot, R = this.r; if (!sh) return;
    const W = this.rt.width, H = this.rt.height;
    rd.setRenderTarget(this.rt); rd.setScissorTest(false); rd.setClearColor(0x000000, 1); rd.clear();
    let wins = sh.wins;
    if (sh.strobe) { const n = Math.floor((R - sh.t) / sh.strobe); wins = [sh.wins[n % sh.wins.length]]; }
    wins.forEach((w, i) => {
      // windows go on the render target itself (the shadow pass resets the renderer's own viewport)
      const [x, y, ww, hh] = w.r || [0, 0, 1, 1];
      this.rt.viewport.set(x * W, y * H, ww * W, hh * H); this.rt.scissor.set(x * W, y * H, ww * W, hh * H); this.rt.scissorTest = true; rd.setRenderTarget(this.rt);
      const asp = (ww * W) / (hh * H);
      if (w.radar) { rd.render(this.radarScene, this.radarCam); return; }
      const cam = this.cams[i]; this.setCam(cam, w, sh.strobe ? 0.5 : this.k, asp);
      this.sun.target.position.copy(cam.position).addScaledVector(cam.getWorldDirection(new V3()), 30).setY(0);
      this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 300);
      rd.render(this.scene, cam);
    });
    this.rt.viewport.set(0, 0, W, H); this.rt.scissor.set(0, 0, W, H); this.rt.scissorTest = false;
    rd.setScissorTest(false); rd.setRenderTarget(null); rd.setViewport(0, 0, innerWidth, innerHeight);
    const u = this.film.uniforms; u.time.value = this.t;
    let fl = 0; for (const f of FLASHES) { if (R >= f[0] && R < f[0] + f[1]) fl = Math.max(fl, 1 - (R - f[0]) / f[1]); }
    if (sh.strobe) { const ph = ((R - sh.t) / sh.strobe) % 1; fl = Math.max(fl, ph < 0.18 ? 0.55 * (1 - ph / 0.18) : 0); }
    u.flash.value = fl; u.fade.value = Math.min(1, R / 0.25) * (R > EDIT_LEN - 1.2 ? Math.max(0, (EDIT_LEN - R) / 1.2) : 1);
    rd.toneMappingExposure = 1.2; rd.render(this.fsScene, this.fsCam);
  }
  drawCaps(R) {
    if (!this.capEl) return;
    const on = this.caps.filter((c) => R >= c.t0 && R < c.t1).map((c) => c.id).join(',');
    if (on === this._capsOn) return; this._capsOn = on;
    this.capEl.innerHTML = this.caps.filter((c) => R >= c.t0 && R < c.t1).map((c) => `<div class="fc ${c.cls}">${c.html}</div>`).join('');
  }
  dispose() { this.scene.traverse((o) => { o.geometry?.dispose?.(); }); this.rt.dispose(); this.film.dispose(); if (this.capEl) this.capEl.innerHTML = ''; }
}

const FLASHES = [[20.3, 0.9], [17.55, 0.12], [59.3, 0.5]];

// ---------------------------------------------------------------- the edit (edit seconds)
function buildEDL(I) {
  const catP = (dx, dy, dz) => () => I.cat.position.clone().add(new V3(dx, dy, dz));
  const sky = (n, dx, dy, dz) => () => I.sky4[n].localToWorld(new V3(dx, dy, dz));
  const helm = (j) => () => j.userData.h.getWorldPosition(new V3());
  const crew = (k, dy = 1.4) => () => I.crew[k].position.clone().add(new V3(0, dy, 0));
  const soloP = () => I.solo.position.clone();
  const S = (t, wins, extra = {}) => ({ t, wins: Array.isArray(wins) ? wins : [wins], ...extra });
  const full = (o) => o;
  return [
    // golden silhouettes: crew walking toward the jets, sun behind
    S(0, full({ from: [-6, 1.0, 64], to: [-6, 1.05, 61], look: [-3, 1.7, 30], lookTo: [-3, 1.7, 28], fov: 34 })),
    S(1.5, full({ from: [-1.5, 1.6, -4], to: [-1.0, 1.6, -3.2], look: crew('yellow', 1.3), fov: 34 })),                    // director, jet behind
    S(3.0, full({ from: catP(1.4, 1.35, -5.2), to: catP(1.25, 1.3, -5.0), look: catP(0, 1.1, -5.35), fov: 32 })),         // pilot in the cockpit
    S(3.9, full({ from: catP(5.5, 0.9, -1), to: catP(5.2, 1.0, -3), look: catP(0, 0.6, -3.5), fov: 36 })),               // fuselage side, roundel
    S(5.1, full({ from: catP(0, 1.45, -4.2), to: catP(0, 1.42, -4.4), look: catP(0, 0.9, -30), fov: 46 })),              // over the pilot's shoulder, out over the nose
    S(6.6, full({ from: [-37.5, 0.8, -40], to: [-37.6, 0.6, -46], look: [-42, -20, -70], fov: 50, roll: 0.05 })),          // over the deck edge, sea far below
    S(7.7, [full({ from: [-60, 4, 20], look: () => I.heli.position, fov: 22 }), full({ from: catP(0, 1.45, -4.2), look: catP(-2, 0.4, -40), fov: 46 })], { strobe: 0.3 }),
    S(10.4, full({ from: [3, 0.45, -6], to: [2.6, 0.5, -5], look: catP(0, 0.8, -1), fov: 38 })),                          // low on the deck as the jet rolls onto the shuttle
    S(14.0, full({ from: [-10, 1.6, 0], to: [-10, 1.7, -2], look: soloP, fov: 26 })),                                     // a jet climbing into the blue
    S(17.6, [full({ from: [8, 1.6, -2], look: crew('yellow', 1.5), fov: 32 }), full({ from: [-4, 1.2, -22], look: catP(0, 1.4, 0), fov: 40 })], { strobe: 0.27 }),
    S(20.3, full({ from: catP(0, 2.2, -10), to: catP(0, 2.2, -10), look: catP(0, 1.6, -60), fov: 62 })),                  // riding the nose down the catapult
    S(21.2, full({ from: [6, 0.4, -120], to: [6, 0.4, -120], look: catP(0, 1, -4), fov: 46 })),                           // launch roars past low
    S(22.5, full({ from: [-8, 1.4, -70], to: [-8, 1.4, -71], look: () => I.heli.position, fov: 44 })),                     // the Black Hawk roars across the bow
    S(23.5, full({ from: [-10, 1.6, 10], to: [-9, 1.6, 8], look: [30, 26, 40], fov: 36 })),                                // island and its haze
    S(24.3, full({ from: [6, 1.3, 1.2], to: [5.2, 1.3, 1.6], look: crew('yellow', 1.5), lookTo: crew('yellow', 1.6), fov: 34 })), // director, arms up
    S(28.3, full({ from: [-18, 2.6, 64], to: [-17, 2.4, 68], look: [-25, 1.8, 90], fov: 38 })),                           // parked row
    S(29.6, full({ from: () => I.parked[0].localToWorld(new V3(0.75, 1.2, -6.0)), look: () => I.parked[0].localToWorld(new V3(0, 1.1, -5.35)), fov: 34, r: [0.06, 0.12, 0.34, 0.34] })),
    S(30.1, full({ from: [-10, 1.6, 0], look: () => I.sky4[0].position, fov: 18, r: [0.56, 0.18, 0.3, 0.36] })),
    S(31.0, full({ from: [-40, 5, -150], look: () => I.sky4[0].position, fov: 30, r: [0.16, 0.4, 0.52, 0.36] })),
    S(31.9, full({ from: sky(0, 6, 22, 30), look: sky(0, 0, 0, 0), fov: 44 })),                                          // banking, seen from above
    S(33.6, full({ from: sky(1, 0.5, 1.15, -4.7), to: sky(1, 0.45, 1.15, -4.9), look: sky(0, 0, 0.5, 0), fov: 40 })),       // helmet in the foreground, lead off the wing
    S(35.5, [full({ from: sky(2, -1.5, 1.6, -3), look: sky(2, 0, 1.0, -5.3), fov: 34, r: [0.05, 0.5, 0.4, 0.42] }), full({ from: sky(0, -12, 1, 2), look: sky(0, 0, 0, 0), fov: 30, r: [0.55, 0.08, 0.4, 0.42] })]),
    S(37.2, [full({ from: sky(3, 14, 3, 6), look: sky(3, 0, 0, 0), fov: 34, r: [0.04, 0.55, 0.42, 0.4] }), { radar: true, r: [0.55, 0.32, 0.36, 0.56] }, full({ from: sky(1, 0.5, 1.15, -4.7), look: sky(1, 0, 1.1, -5.35), fov: 40, r: [0.08, 0.05, 0.36, 0.44] })]),
    S(38.6, full({ from: [-29, 1.5, 104], to: [-29, 1.5, 107], look: () => I.aviators[1].position.clone().add(new V3(0, 1.4, 0)), fov: 34 })), // aviators walking out
    S(42.3, full({ from: [-17.5, 1.1, 69], to: [-18, 1.0, 70], look: () => I.thumb.position.clone().add(new V3(0, 1.6, 0)), fov: 36 })),          // thumbs-up by the jet
    S(45.5, full({ from: sky(3, -30, -8, -40), look: sky(1, 0, 0, 0), fov: 38 })),                                       // four-ship passes
    S(47.2, full({ from: [-24, 0.7, 54], to: [-24, 0.7, 56], look: [-24, 2.2, 70], fov: 38 })),                           // tailpipes, low
    S(49.2, [full({ from: () => I.parked[2].localToWorld(new V3(3, 1.2, -9)), look: () => I.parked[2].localToWorld(new V3(0, 0.8, -6)), fov: 32, r: [0.04, 0.1, 0.44, 0.8] }), full({ from: [-10, 1.6, 0], look: soloP, fov: 22, r: [0.52, 0.1, 0.44, 0.8] })]),
    S(50.8, [full({ from: [-26, 1.8, 90], look: [-24, 2.4, 70], fov: 34, r: [0.03, 0.08, 0.42, 0.84] }), full({ from: [-12, 1.7, 46], look: [-6, 1.6, 40], fov: 36, r: [0.5, 0.08, 0.47, 0.84] })]),
    S(52.7, full({ from: sky(1, 0.35, 1.0, -5.75), to: sky(1, 0.3, 0.98, -5.8), look: sky(1, 0, 1.15, -5.2), fov: 38 })),  // helmet close, looking up
    S(54.4, full({ from: [20, 1.4, 100], to: [19, 1.4, 104], look: [23, 3, 124], fov: 36 })),                              // tails in the sun
    S(56.3, full({ from: sky(3, 2, 1.4, 10), look: sky(0, 0, 0, -20), fov: 46 })),                                       // from a wingman's seat
    S(57.8, full({ from: sky(2, 8, 2, -18), look: sky(1, 0, 0, 0), fov: 40 })),
    S(59.3, full({ from: [-6, 1.0, 64], to: [-6, 1.0, 62], look: [-3, 1.7, 30], fov: 34 })),                             // back to the silhouettes
  ];
}
// original captions in the style of a 16 mm unit film; song credit comes from the player's own file
function buildCaptions(song) {
  const esc = (s) => String(s).replace(/[<>&"]/g, '');
  let n = 0; const C = (t0, t1, cls, html) => ({ id: n++, t0, t1, cls, html });
  const credit = song ? `<span>NOW PLAYING</span><b>“${esc(song).toUpperCase()}”</b><span>PLAYED FROM YOUR DEVICE</span><span>ALL RIGHTS TO ITS OWNERS</span>` : '<span>ORIGINAL SCORE</span><b>“HORNETS RUN”</b><span>TOPRC SOUND DEPT.</span>';
  return [
    C(1.5, 7.7, 'title', '<i>TOPRC // MODEL FLEET</i><b>CARRIER AIR WING</b><s>RC CARRIER (CV-73) — 1:14.6</s>'),
    C(1.5, 6.6, 'credit', credit),
    C(7.1, 10.4, 'lowleft', '<em>CV-73 //</em> FLOATING AIRFIELD'),
    C(14.0, 17.6, 'topleft white', 'MACH 0.1<br>STILL NO SPEED LIMIT.'),
    C(20.5, 23.5, 'topleft', 'FULL THROTTLE.<br>ZERO BRAKES.'),
    C(29.6, 30.1, 'pip', 'PILOT?'), C(29.85, 30.1, 'pip2', 'DIALED IN.'),
    C(30.1, 31.0, 'right', 'SKY?'), C(31.9, 33.6, 'right', 'TAKEN.'),
    C(32.6, 35.5, 'water', 'BY TOPRC'),
    C(33.6, 35.5, 'lowleft2', 'ALL CGI.<br>STILL GOES HARD.'),
    C(39.0, 42.3, 'lyric', 'WALK IT OUT<br>LIKE YOU OWN THE DECK'),
    C(42.6, 45.5, 'lyric', 'ONE THUMB<br>MEANS GO'),
    C(45.6, 47.2, 'lyric', 'CHECK SIX'),
    C(47.3, 49.2, 'lyric', 'BURNERS<br>ON'),
    C(49.3, 50.8, 'lyric', 'HOLD THE BOX'),
    C(50.9, 52.7, 'lyric', 'WHEELS UP<br>EYES OUT'),
    C(52.8, 59.3, 'credit', credit),
    C(53.0, 56.3, 'top', 'NO RADIO CALLS'),
    C(56.4, 59.3, 'top', 'JUST STICKS'),
    C(59.6, EDIT_LEN, 'end', '<small>TOPRC</small><b>HORNETS RUN</b><em>an RC jet simulator</em>'),
  ];
}
