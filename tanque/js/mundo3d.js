/* El campo de batalla en 3D. Un solo motor gráfico que se presta a cada pantalla: periscopio, mira, binoculares o arena. */
import * as T from '../lib/three.js';
import { B, EQUIPOS } from './config.js';
import { ANCHO, ALTO } from './mapas.js';
import { MUNDO } from './motor.js';
import * as M from './modelos.js';

const C = B.casilla, { W, H } = MUNDO, BRUMA = '#cdbf9c';
const AMPLIO = Math.hypot(W, H) * .56; // radio de sombra para ver la arena entera
const SOL = new T.Vector3(-.62, .56, -.55).normalize(); // sol bajo de la tarde: sombras largas
let uno = null;
export function mundo() { return uno || (uno = new Mundo()); }

class Mundo {
  constructor() {
    this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); const r = this.r; this.cv = r.domElement;
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.18; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false;
    this.cv.addEventListener('webglcontextrestored', () => { r.shadowMap.needsUpdate = true; });
    this.k = Math.min(1.6, devicePixelRatio || 1); this.lento = 0; this.w = this.h = 1;
    const s = this.s = new T.Scene(); s.fog = new T.Fog(BRUMA, 60, 420);
    s.add(new T.HemisphereLight('#bfd3ea', '#b39a6c', 2.05)); const sol = this.sol = new T.DirectionalLight('#ffe3b4', 4.1); sol.castShadow = true;
    Object.assign(sol.shadow.camera, { near: 10, far: 2600 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; s.add(sol, sol.target); this.luz(W / 2, H / 2, AMPLIO);
    this.cielo = new T.Mesh(new T.SphereGeometry(3000, 32, 20), new T.MeshBasicMaterial({ map: M.tex.cielo(), side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })); this.cielo.renderOrder = -3;
    const ct = M.tex.cerros(); this.cerros = new T.Mesh(new T.CylinderGeometry(2600, 2600, 520, 48, 1, true), new T.MeshBasicMaterial({ map: ct, side: T.BackSide, transparent: true, fog: false, depthWrite: false, toneMapped: false })); this.cerros.renderOrder = -2; s.add(this.cielo, this.cerros);
    const ts = M.tex.suelo(), suelo = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ map: ts, bumpMap: ts, bumpScale: 2, shininess: 2, specular: '#111' })); suelo.position.set(W / 2, 0, H / 2); suelo.receiveShadow = true; s.add(suelo);
    const fuera = new T.Mesh(new T.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#a8936a' })); fuera.position.set(W / 2, -1, H / 2); s.add(fuera);
    this.talud(ts);
    const tc = M.tex.concreto(), tb = M.tex.ladrillo(), tl = M.tex.lodo();
    this.m = { con: new T.MeshPhongMaterial({ vertexColors: true, map: tc, bumpMap: tc, bumpScale: 3, shininess: 6, specular: '#222' }), lad: new T.MeshPhongMaterial({ vertexColors: true, map: tb, bumpMap: tb, bumpScale: 3, shininess: 3, specular: '#111' }), lod: new T.MeshPhongMaterial({ map: tl, bumpMap: tl, bumpScale: 5, shininess: 40, specular: '#3a372f', transparent: true, opacity: .93 }), hoja: new T.MeshBasicMaterial({ map: M.tex.follaje(), color: '#c4c4b4', alphaTest: .4, side: T.DoubleSide }), pasto: new T.MeshBasicMaterial({ map: M.tex.pasto(), color: '#cfc8b8', alphaTest: .35, side: T.DoubleSide }), tan: new T.MeshPhongMaterial({ map: M.tex.pintura(), vertexColors: true, shininess: 14, specular: '#333' }), que: new T.MeshPhongMaterial({ color: '#241f1a', shininess: 4 }) };
    this.sombraT = M.tex.sombra(); this.tHumo = M.tex.humo(); this.tFuego = M.tex.fuego();
    this.tan = EQUIPOS.map((_, eq) => { const t = M.tanque(eq, this.m.tan), so = new T.Mesh(new T.PlaneGeometry(50, 46).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.sombraT, transparent: true, depthWrite: false })); so.position.set(-1, .3, 0); so.renderOrder = -.9; so.material.opacity = .7; t.g.add(so); t.g.visible = false; s.add(t.g); t.x = null; return t; });
    this.res = new T.Group(); this.res.visible = false; s.add(this.res);
    this.balas = new Map(); this.cajas = new Map(); this.chis = Array.from({ length: 110 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: this.tHumo, transparent: true, depthWrite: false })); p.visible = false; s.add(p); return p; }); this.nCh = 0;
    this.cam = new T.PerspectiveCamera(50, 1, .6, 9000); this.filas = ''; this.ronda = -1; this.v3 = new T.Vector3(); this.fuegos = [];
  }
  /* El sol sigue a quien mira: toda la nitidez de la sombra se gasta en lo que tiene cerca. */
  luz(x, z, r) {
    const s = this.sol, c = s.shadow.camera, d = SOL, R = this.v3b || (this.v3b = new T.Vector3()), U = this.v3c || (this.v3c = new T.Vector3()), F = this.v3d || (this.v3d = new T.Vector3()), paso = 2 * r / 2048;
    if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); s.shadow.normalBias = r > 400 ? .8 : .35; s.shadow.radius = r > 400 ? 1.6 : 2.6; }
    F.set(x, 0, z); R.set(0, 1, 0).cross(d).normalize(); U.copy(d).cross(R).normalize(); const a = F.dot(R), b = F.dot(U); F.addScaledVector(R, Math.round(a / paso) * paso - a).addScaledVector(U, Math.round(b / paso) * paso - b); // se mueve a saltos de un punto para que el borde no tiemble
    s.target.position.copy(F); s.position.copy(F).addScaledVector(d, 1200);
  }
  /* oscuridad de contacto: donde el suelo se junta con un muro o un arbusto llega menos luz del cielo */
  contacto(filas) {
    const c = this.cAO || (this.cAO = document.createElement('canvas')), k = 1; c.width = W * k; c.height = H * k; const x = c.getContext('2d'), L = 4000; x.shadowOffsetX = L;
    for (const [q, b, o] of [['#', 30, .95], ['#', 9, .8], ['b', 24, .85], ['b', 8, .7], ['v', 20, .8]]) { x.shadowBlur = b; x.shadowColor = `rgba(18,13,8,${o})`; for (let i = 0; i < filas.length; i++) if (filas[i] === q) x.fillRect((i % ANCHO) * C - L, (i / ANCHO | 0) * C, C, C); }
    if (!this.ao) { const t = this.tAO = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; this.ao = new T.Mesh(new T.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); this.ao.position.set(W / 2, .14, H / 2); this.ao.renderOrder = -1; this.s.add(this.ao); } else this.tAO.needsUpdate = true;
  }
  talud(ts) { // terraplén que cierra el campo
    const mat = new T.MeshLambertMaterial({ map: ts, color: '#e8dcc0' });
    const lado = (largo, x, z, ry) => { const pos = [], uv = [], N = Math.round(largo / 20); for (let i = 0; i < N; i++) for (const [a, h, b, h2] of [[0, 0, 26, 1], [26, 1, 48, .9], [48, .9, 110, 0]]) { const e = j => 21 + 4 * Math.sin(j * .31 + x) + 2.5 * Math.sin(j * .83 + z), x0 = -largo / 2 + largo * i / N, x1 = -largo / 2 + largo * (i + 1) / N; const q = [[x0, h * e(i), a], [x0, h2 * e(i), b], [x1, h2 * e(i + 1), b], [x0, h * e(i), a], [x1, h2 * e(i + 1), b], [x1, h * e(i + 1), a]]; for (const v of q) { pos.push(...v); uv.push(v[0] / 1440, (v[2] + v[1]) / 880); } }
      const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); b.computeVertexNormals(); const m = new T.Mesh(b, mat); m.position.set(x, 0, z); m.rotation.y = ry; m.receiveShadow = true; this.s.add(m); };
    mat.side = T.DoubleSide; lado(W + 220, W / 2, H, 0); lado(W + 220, W / 2, 0, Math.PI); lado(H + 220, W, H / 2, Math.PI / 2); lado(H + 220, 0, H / 2, -Math.PI / 2);
  }

  /* ── pantalla que lo usa ── */
  montar(caja) {
    caja.prepend(this.cv); this.soltar(); const medir = () => { const q = caja.getBoundingClientRect(); this.w = Math.max(1, q.width); this.h = Math.max(1, q.height); this.r.setPixelRatio(this.k); this.r.setSize(this.w, this.h, false); };
    this.medir = medir; this.ob = new ResizeObserver(medir); this.ob.observe(caja); medir(); for (const p of this.chis) p.visible = false; for (const t of this.tan) { t.x = null; t.g.visible = false; }
  }
  soltar() { if (this.ob) this.ob.disconnect(); this.ob = null; }

  /* ── terreno: se arma una vez por mapa y se rehace si se rompe un muro ── */
  mapa(filas, ronda) {
    if (ronda !== this.ronda) { this.ronda = ronda; this.original = filas; this.res.visible = false; this.res.clear(); this.fuegos = []; for (const p of this.chis) p.visible = false; }
    if (filas === this.filas || !filas) return;
    const antes = this.filas; this.filas = filas; if (this.terr) { this.s.remove(this.terr); this.terr.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const g = this.terr = new T.Group(); M.sembrar(77); const con = [], lad = [], lod = [], hojas = [], pasto = [], cas = [], ob = new T.Object3D(), o = this.original || filas;
    const uvCaja = (b, h) => { const u = b.attributes.uv; for (let i = 0; i < 16; i++) u.setY(i, u.getY(i) * h); return b; };
    for (let cy = 0; cy < ALTO; cy++) for (let cx = 0; cx < ANCHO; cx++) {
      const i = cy * ANCHO + cx, c = filas[i], x = (cx + .5) * C, z = (cy + .5) * C, r = M.az();
      if (c === '#') con.push([uvCaja(new T.BoxGeometry(C, 21, C), .55), '#fff', x, 10.5, z], [new T.BoxGeometry(C + 1.5, 1.6, C + 1.5), '#d8d6cc', x, 21.4, z]);
      else if (c === 'b') { lad.push([uvCaja(new T.BoxGeometry(C, 17, C), .5), '#fff', x, 8.5, z]); for (let k = 0; k < 5; k++) lad.push([new T.BoxGeometry(M.az(5, 12), M.az(1.5, 5), 5), '#e8d8cc', x + M.az(-14, 14), 18, z + (k % 2 ? 17 : -17)]); }
      else if (c === 'l') { const q = new T.PlaneGeometry(C + 8, C + 8, 1, 1).rotateX(-Math.PI / 2); lod.push([q, '#fff', x, .25 + (i % 3) * .05, z]); }
      else if (c === 'v') for (let k = 0; k < 14; k++) { ob.position.set(x + M.az(-15, 15), M.az(6, 14), z + M.az(-15, 15)); ob.rotation.set(k % 3 ? M.az(-.35, .35) : M.az(-1.4, -.9), M.az(3.1), 0); const e = M.az(16, 26); ob.scale.set(e, e * M.az(.8, 1.05), 1); ob.updateMatrix(); hojas.push(ob.matrix.clone()); }
      if (c === '.' && r < .5) for (let k = 0; k < 4; k++) { const px = x + M.az(-18, 18), pz = z + M.az(-18, 18), e = M.az(2.2, 5); for (const ry of [0, 1.57]) { ob.position.set(px, e / 2 - .2, pz); ob.rotation.set(0, ry + r * 3, 0); ob.scale.set(e, e, 1); ob.updateMatrix(); pasto.push(ob.matrix.clone()); } }
      if (o[i] === 'b' && c === '.') { for (let k = 0; k < 16; k++) cas.push([new T.BoxGeometry(M.az(2, 7), M.az(1.5, 4), M.az(2, 5)).rotateY(M.az(3)).rotateZ(M.az(-.5, .5)), ['#8f4c36', '#a35a40', '#8c7e6b'][k % 3], x + M.az(-17, 17), M.az(.4, 2.2), z + M.az(-17, 17)]); if (antes && antes[i] === 'b') this.humareda(x, 8, z, 9, 26, '#a8907a', 1100); }
    }
    const add = (l, m, som, su = 0) => { if (!l.length) return; const q = new T.Mesh(M.fundir(l, su), m); if (m === this.m.lod) q.renderOrder = -1.5; q.castShadow = som; q.receiveShadow = true; g.add(q); };
    add(con, this.m.con, true, 16); add(lad, this.m.lad, true, 14); this.contacto(filas); add(lod, this.m.lod, false); add(cas, this.m.tan, true);
    const inst = (l, m, som) => { if (!l.length) return; const q = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, l.length); l.forEach((a, i) => q.setMatrixAt(i, a)); q.castShadow = som; q.receiveShadow = true; q.frustumCulled = false; g.add(q); };
    inst(hojas, this.m.hoja, true); inst(pasto, this.m.pasto, false); this.s.add(g); this.r.shadowMap.needsUpdate = true;
  }

  /* ── humo, fuego y polvo ── */
  chispa(x, y, z, { r0, r1, d, color = '#fff', al = .8, vx = 0, vy = 0, vz = 0, fuego = false, en = 0 }) {
    const p = this.chis[this.nCh++ % this.chis.length], m = p.material; p.d = { t: -en, d, r0, r1, al, vx, vy, vz }; p.position.set(x, y, z); m.map = fuego ? this.tFuego : this.tHumo; m.blending = fuego ? T.AdditiveBlending : T.NormalBlending; m.color.set(color); m.rotation = Math.random() * 6; m.opacity = 0; m.needsUpdate = true; p.visible = true; p.scale.setScalar(r0);
  }
  humareda(x, y, z, n, r, color, d) { for (let i = 0; i < n; i++) this.chispa(x + (Math.random() - .5) * r, y + Math.random() * r * .4, z + (Math.random() - .5) * r, { r0: r * .5, r1: r * 1.8, d: d * (.6 + Math.random() * .7), color, al: .75, vx: (Math.random() - .5) * 14, vy: 6 + Math.random() * 12, vz: (Math.random() - .5) * 14 }); }
  estallido(x, z, r, y = 9) { this.chispa(x, y, z, { r0: r * .7, r1: r * 2.3, d: 260, fuego: true, al: 1 }); for (let i = 0; i < 4; i++) this.chispa(x + (Math.random() - .5) * r * .8, y + Math.random() * r * .5, z + (Math.random() - .5) * r * .8, { r0: r * .4, r1: r * 1.3, d: 420, fuego: true, al: .9, vy: 16 }); this.humareda(x, y, z, 6, r * .8, '#4a4239', 1500); }
  fogonazo(x, z, a, y = 15) { const c = Math.cos(a), s = Math.sin(a); this.chispa(x + c * 12, y, z + s * 12, { r0: 9, r1: 20, d: 130, fuego: true, al: 1 }); for (let i = 0; i < 5; i++) this.chispa(x + c * (10 + i * 5), y, z + s * (10 + i * 5), { r0: 5, r1: 20, d: 700 + i * 90, color: '#d6cdbb', al: .6, vx: c * 26, vy: 4, vz: s * 26 }); }
  evento(v) {
    if (v.x === undefined) return;
    if (v.k === 'tiro') this.fogonazo(v.x, v.y, v.a); else if (v.k === 'boom') v.r > 30 ? this.estallido(v.x, v.y, v.r * .5) : (this.estallido(v.x, v.y, 7), this.humareda(v.x, 8, v.y, 3, 10, '#b5a78c', 700));
    else if (v.k === 'impacto') this.estallido(v.x, v.y, 9, 12); else if (v.k === 'rebote') this.humareda(v.x, 9, v.y, 2, 7, '#e8dcc0', 400);
    else if (v.k === 'muerto') { this.estallido(v.x, v.y, 34); this.fuegos.push({ x: v.x, z: v.y, n: 0 }); const t = this.tan[v.eq]; const q = t.g.clone(true); q.traverse(o => { if (o.isMesh && o.material === this.m.tan) o.material = this.m.que; }); q.visible = true; q.position.set(v.x, -1, v.y); this.res.add(q); this.res.visible = true; }
  }

  /* p = foto interpolada (yo, en, ba, ca). op.propio: qué partes del tanque propio se ven desde ese puesto */
  escena(p, dt, { propio = null, escala = 1, bruma = [60, 420], foco = null } = {}) {
    if (foco) this.luz(...foco); else this.luz(W / 2, H / 2, AMPLIO);
    this.nS = (this.nS || 0) + 1; if (this.lento < .024 || this.nS % 3 === 0) this.r.shadowMap.needsUpdate = true; // en celulares lentos la sombra se refresca menos
    this.s.fog.near = bruma[0]; this.s.fog.far = bruma[1]; const l = propio === 'piloto' ? [p.yo, ...p.en] : p.en, vistos = new Set();
    for (const [eq, x, y, a, to] of l) {
      const t = this.tan[eq]; vistos.add(eq); if (t.x !== null) { const v = (x - t.x) * Math.cos(a) + (y - t.y) * Math.sin(a); for (const r of t.ruedas) r.rotation.z -= v / 2.7; t.av = (t.av || 0) + Math.abs(v); if (t.av > 9 && !(propio === 'piloto' && eq === p.yo[0])) { t.av = 0; for (const s of [-1, 1]) this.chispa(x - Math.cos(a) * 17 - Math.sin(a) * 13 * s, 3, y - Math.sin(a) * 17 + Math.cos(a) * 13 * s, { r0: 6, r1: 20, d: 900, color: '#c2ab80', al: .45, vy: 6 }); } }
      t.x = x; t.y = y; t.g.position.set(x, 0, y); t.g.rotation.y = -a; t.torre.rotation.y = -to; t.g.scale.setScalar(escala); t.ban.rotation.y = Math.sin(performance.now() / 260) * .35;
      const yo = propio === 'piloto' && eq === p.yo[0]; t.cuerpo.visible = t.mante.visible = t.ant.visible = t.ban.visible = !yo;
    }
    this.tan.forEach((t, i) => { t.g.visible = vistos.has(i); if (!t.g.visible) t.x = null; });
    const viv = new Set(); for (const [id, x, y, a, tipo] of p.ba) {
      viv.add(id); let b = this.balas.get(id); if (!b) { b = tipo === 'pollo' ? M.pollo(this.m.tan) : M.proyectil(this.m.tan); b.pollo = tipo === 'pollo'; if (tipo === 'gorda') b.scale.setScalar(1.7); this.balas.set(id, b); this.s.add(b); for (const [, ex, ey] of p.en) if (Math.hypot(ex - x, ey - y) < 60) this.fogonazo(ex + Math.cos(a) * 24, ey + Math.sin(a) * 24, a); }
      b.position.set(x, 14, y); b.rotation.set(0, -a, 0); if (b.pollo) { b.rotation.z = performance.now() / 70; } else if (Math.random() < .7) this.chispa(x, 14, y, { r0: 3, r1: 6, d: 240, color: '#fff2d0', al: .5 });
    }
    for (const [id, b] of this.balas) if (!viv.has(id)) { this.s.remove(b); b.geometry.dispose(); this.balas.delete(id); }
    const vc = new Set(); for (const [x, y, c] of p.ca) { const k = x + ',' + y + c; vc.add(k); if (!this.cajas.has(k)) { const g = M.cajon(c, this.m.tan); g.position.set(x, 0, y); this.s.add(g); this.cajas.set(k, g); } this.cajas.get(k).scale.setScalar(escala); this.cajas.get(k).children[1].rotation.y = Math.sin(performance.now() / 300) * .4; }
    for (const [k, g] of this.cajas) if (!vc.has(k)) { this.s.remove(g); g.children.forEach(m => m.geometry.dispose()); this.cajas.delete(k); }
    for (const f of this.fuegos) if ((f.n += dt) > .13) { f.n = 0; this.chispa(f.x + (Math.random() - .5) * 14, 14, f.z + (Math.random() - .5) * 14, { r0: 8, r1: 16, d: 420, fuego: true, vy: 22 }); this.chispa(f.x, 24, f.z, { r0: 12, r1: 52, d: 2600, color: '#2c2723', al: .7, vy: 26, vx: 7 }); }
    for (const q of this.chis) if (q.visible) { const d = q.d; d.t += dt * 1000; const f = d.t / d.d; if (f >= 1) { q.visible = false; continue; } if (f < 0) continue; q.scale.setScalar(d.r0 + (d.r1 - d.r0) * Math.sqrt(f)); q.material.opacity = d.al * (1 - f) ** 1.3; q.position.x += d.vx * dt; q.position.y += d.vy * dt; q.position.z += d.vz * dt; }
    /* si el celular va lento, baja la resolución por su cuenta */
    this.lento = this.lento * .97 + dt * .03; if (this.lento > .03 && this.k > .75 && performance.now() - (this.uAj || 0) > 2500) { this.uAj = performance.now(); this.k = Math.max(.75, this.k * .8); this.lento = .016; this.medir(); }
    this.r.setScissorTest(false); this.r.setViewport(0, 0, this.w, this.h); this.r.setClearColor('#000', 1); this.r.clear();
  }
  /* rect en px desde arriba-izquierda; h = campo horizontal en radianes */
  ver({ x, y, alto, a, inc = 0, h, rueda = 0 }, [rx, ry, rw, rh]) {
    const c = this.cam; c.aspect = rw / rh; c.fov = 2 * Math.atan(Math.tan(h / 2) / c.aspect) * 180 / Math.PI; c.near = .6; c.updateProjectionMatrix(); c.position.set(x, alto, y); c.up.set(0, 1, 0); c.lookAt(x + Math.cos(a), alto + Math.tan(inc), y + Math.sin(a)); if (rueda) c.rotateZ(rueda);
    this.pintar(rx, ry, rw, rh);
  }
  verArena() { // cámara alta e inclinada que siempre encuadra todo el campo
    const c = this.cam, f = this.w + 'x' + this.h; c.aspect = this.w / this.h; c.fov = 32; c.near = 20;
    if (this.enc !== f) { this.enc = f; const inc = 1.02; let a = 300, b = 9000; for (let i = 0; i < 22; i++) { const d = (a + b) / 2; let ok = true; c.position.set(W / 2, Math.sin(inc) * d, H / 2 + Math.cos(inc) * d); c.lookAt(W / 2, 0, H / 2 + 12); c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const [x, z] of [[-14, -14], [W + 14, -14], [-14, H + 14], [W + 14, H + 14]]) { const v = this.v3.set(x, 0, z).project(c); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) ok = false; } if (ok) b = d; else a = d; } this.dis = b; }
    const inc = 1.02; c.position.set(W / 2, Math.sin(inc) * this.dis, H / 2 + Math.cos(inc) * this.dis); c.up.set(0, 1, 0); c.lookAt(W / 2, 0, H / 2 + 12); c.updateProjectionMatrix(); this.pintar(0, 0, this.w, this.h);
  }
  pintar(x, y, w, h) { this.cielo.position.copy(this.cam.position); this.cerros.position.set(this.cam.position.x, 150, this.cam.position.z); const r = this.r; r.setScissorTest(true); r.setViewport(x, this.h - y - h, w, h); r.setScissor(x, this.h - y - h, w, h); r.render(this.s, this.cam); }
  proyectar(x, y, alto = 0) { const v = this.v3.set(x, alto, y).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
}
