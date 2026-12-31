/* Conexión entre celulares (WebRTC, directa por la misma red Wi-Fi).
 - Con internet: un solo QR sirve para todos; PeerJS solo presenta a los celulares.
 - Sin internet: el QR lleva la oferta y el invitado responde con otro QR que el anfitrión escanea. */
let PRE = 'junta-'; // cada juego pone el suyo con juego(), para que sus salas no se crucen
const juego = n => { PRE = n + '-lx97-'; };
const BASE = location.href.split('#')[0];
const OPC = window.PEER_OPC || {}; // solo para pruebas
const ALFA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const clave = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => ALFA[x % ALFA.length]).join('');

/* Enlace: envoltura común con latido para notar caídas */
function enlace(enviar, cerrarCrudo, canal) {
  let vivo = true, visto = Date.now();
  const e = {
    alMensaje: null, alCerrar: null,
    lleno() { const c = canal(); return !!c && c.bufferedAmount > 6000; },
    enviar(o) { if (vivo) try { enviar(o); } catch (_) { } },
    cerrar() { if (!vivo) return; vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', ver); try { cerrarCrudo(); } catch (_) { } if (e.alCerrar) e.alCerrar(); },
    recibir(o) { visto = Date.now(); if (vivo && o && typeof o === 'object' && o.t !== 'k' && e.alMensaje) e.alMensaje(o); }
  };
  const ver = () => { visto = Date.now(); };
  document.addEventListener('visibilitychange', ver);
  const t = setInterval(() => { if (Date.now() - visto > 5000) e.cerrar(); else e.enviar({ t: 'k' }); }, 1000);
  return e;
}
function dePeer(c) {
  const e = enlace(o => c.send(o), () => c.close(), () => c.dataChannel);
  c.on('data', e.recibir); c.on('close', e.cerrar); c.on('error', () => { });
  return e;
}
function deCanal(pc, dc) {
  const e = enlace(o => dc.send(JSON.stringify(o)), () => pc.close(), () => dc);
  dc.onmessage = m => { try { e.recibir(JSON.parse(m.data)); } catch (_) { } };
  dc.onclose = e.cerrar;
  return e;
}

/* ── Sin internet: descripción WebRTC compacta para que quepa en un QR ── */
const reunir = pc => new Promise(ok => {
  if (pc.iceGatheringState === 'complete') return ok();
  pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); setTimeout(ok, 2500);
});
function comprimir(tipo, id, sdp) {
  const de = r => (sdp.match(r) || [])[1];
  const huella = btoa(String.fromCharCode(...de(/a=fingerprint:sha-256 (\S+)/i).split(':').map(h => parseInt(h, 16)))).replace(/=/g, '');
  let c = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(m => m[1] + ',' + m[2]);
  const v4 = c.filter(x => !x.includes(':')); c = [...new Set(v4.length ? v4 : c)].slice(0, 3);
  return [tipo, id, de(/a=ice-ufrag:(\S+)/), de(/a=ice-pwd:(\S+)/), huella, ...c].join('!');
}
function expandir(txt) {
  const [tipo, , u, p, h, ...c] = txt.split('!');
  const huella = Array.from(atob(h), x => x.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':');
  return {
    type: tipo === 'o' ? 'offer' : 'answer',
    sdp: ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
      ...c.map((x, i) => { const [ip, pt] = x.split(','); return `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${ip} ${pt} typ host`; }),
      'a=ice-ufrag:' + u, 'a=ice-pwd:' + p, 'a=fingerprint:sha-256 ' + huella, 'a=setup:' + (tipo === 'o' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n')
  };
}
const LOCAL = /^[oa]!\w+!\S+!\S+!\S+!\S+/;

function anfitrion(cod, { alEnlace, alQR }) {
  const h = { modo: null, cod }; let peer, pend = null, fin = false, intentos = 0, t;
  async function oferta() {
    if (fin) return;
    // con la cámara permitida el navegador entrega la dirección Wi-Fi real
    let cam; try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch (_) { }
    const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('c'), id = clave(4);
    await pc.setLocalDescription(await pc.createOffer()); await reunir(pc);
    if (cam) cam.getTracks().forEach(x => x.stop());
    if (fin) return pc.close();
    dc.onopen = () => { if (!fin) alEnlace(deCanal(pc, dc)); };
    pend = { id, pc }; alQR(BASE + '#' + comprimir('o', id, pc.localDescription.sdp), 'local');
  }
  const local = () => { if (h.modo || fin) return; clearTimeout(t); h.modo = 'local'; if (peer) peer.destroy(); oferta(); };
  function abrir() {
    if (fin || h.modo) return;
    peer = new Peer(PRE + cod.toLowerCase(), OPC);
    peer.on('open', () => { if (fin) return; clearTimeout(t); if (!h.modo) { h.modo = 'linea'; alQR(BASE + '#' + cod, 'linea'); } });
    peer.on('connection', c => c.once('open', () => { if (fin) c.close(); else alEnlace(dePeer(c)); }));
    peer.on('disconnected', () => { if (h.modo === 'linea') setTimeout(() => { if (!fin && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 3000); });
    peer.on('error', e => {
      if (fin || h.modo) return;
      if (e.type === 'unavailable-id' && intentos++ < 6) { peer.destroy(); setTimeout(abrir, 1500); } else local();
    });
  }
  if (navigator.onLine === false) local(); else { t = setTimeout(local, 9000); abrir(); }
  h.aceptar = async txt => { // respuesta escaneada de un invitado
    if (!pend || txt.split('!')[1] !== pend.id) return false;
    const { pc } = pend; pend = null;
    try { await pc.setRemoteDescription(expandir(txt)); } catch (_) { oferta(); return false; }
    oferta(); return true;
  };
  h.cerrar = () => { fin = true; clearTimeout(t); if (pend) pend.pc.close(); if (peer) setTimeout(() => peer.destroy(), 300); };
  return h;
}

/* invitado: devuelve { cerrar }. alRespuesta recibe el texto del QR que debe mostrar (modo local) */
function entrar(txt, { alEnlace, alError, alRespuesta }) {
  let fin = false, peer, pc;
  const r = { cerrar() { fin = true; if (peer) setTimeout(() => peer.destroy(), 300); else if (pc) setTimeout(() => pc.close(), 300); } };
  const falla = m => { if (!fin) { r.cerrar(); alError(m); } };
  if (LOCAL.test(txt)) {
    r.listo = (async () => {
      try {
        pc = new RTCPeerConnection({ iceServers: [] });
        pc.ondatachannel = ev => { const dc = ev.channel, ok = () => { if (!fin) alEnlace(deCanal(pc, dc)); }; dc.readyState === 'open' ? ok() : dc.onopen = ok; };
        await pc.setRemoteDescription(expandir(txt)); await pc.setLocalDescription(await pc.createAnswer()); await reunir(pc);
        if (!fin) alRespuesta(comprimir('a', txt.split('!')[1], pc.localDescription.sdp));
      } catch (_) { falla('No se pudo conectar'); }
    })();
    return r;
  }
  peer = new Peer(undefined, OPC);
  const t = setTimeout(() => falla('No se pudo conectar'), 9000);
  peer.on('open', () => {
    if (r.c) return;
    const c = r.c = peer.connect(PRE + txt.toLowerCase(), { reliable: true, serialization: 'json' });
    c.once('open', () => { clearTimeout(t); if (!fin) alEnlace(dePeer(c)); });
  });
  peer.on('error', e => { clearTimeout(t); if (!r.c || !r.c.open) falla(e.type === 'peer-unavailable' ? 'Esa sala ya no existe' : 'No se pudo conectar'); });
  return r;
}

// saca de un QR leído lo que nos interesa
function leer(txt) {
  const s = String(txt).split('#').pop().trim();
  if (LOCAL.test(s)) return { tipo: s[0] === 'o' ? 'oferta' : 'respuesta', txt: s };
  return /^[A-Z2-9]{6}$/i.test(s) ? { tipo: 'sala', txt: s.toUpperCase() } : null;
}

function dibujarQR(el, txt) {
  const q = qrcode(0, 'L'); q.addData(txt); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  el.innerHTML = `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Código QR de la sala"><path d="${d}"/></svg>`;
  el.dataset.txt = txt;
}

/* cámara: alLeer(texto) devuelve true (o promesa de true) si sirvió */
async function escanear(video, alLeer) {
  const cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
  let fin = false; const parar = () => { fin = true; cam.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  video.srcObject = cam; video.play().catch(() => { });
  let det = null; try { if (window.BarcodeDetector && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code'] }); } catch (_) { }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  (async function ciclo() {
    if (fin) return;
    if (video.videoWidth) {
      let txt = null;
      try { if (det) { const r = await det.detect(video); if (r[0]) txt = r[0].rawValue; } } catch (_) { det = null; }
      if (!txt && !det) {
        const k = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight)); cv.width = video.videoWidth * k; cv.height = video.videoHeight * k;
        cx.drawImage(video, 0, 0, cv.width, cv.height); const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
        if (r) txt = r.data;
      }
      if (txt && !fin && await alLeer(txt)) return parar();
    }
    setTimeout(ciclo, 120);
  })();
  return parar;
}

/* par de enlaces dentro del mismo celular: el anfitrión también juega como un cliente más */
function lazo() {
  const par = [0, 1].map(() => ({ alMensaje: null, alCerrar: null, lleno: () => false, cerrar() { } }));
  par.forEach((e, i) => { e.enviar = o => queueMicrotask(() => par[1 - i].alMensaje && par[1 - i].alMensaje(o)); });
  return par;
}

export { anfitrion, entrar, leer, dibujarQR, escanear, clave, lazo, juego };
