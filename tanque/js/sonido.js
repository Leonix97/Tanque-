/* Sonidos hechos con WebAudio: no hay archivos que descargar. */
let ac = null, salida, ruido, motor = null, mudo = false;
try { mudo = localStorage.getItem('et-mudo') === '1'; } catch (_) { }
export const estaMudo = () => mudo;
export function silenciar(v) { mudo = v; try { localStorage.setItem('et-mudo', v ? '1' : '0'); } catch (_) { } if (salida) salida.gain.value = v ? 0 : .7; }
export function despertar() { // los navegadores exigen un toque antes de sonar
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); salida = ac.createGain(); salida.gain.value = mudo ? 0 : .7; salida.connect(ac.destination);
    ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => { });
}
function tono(f1, f2, dur, vol, tipo = 'square', en = 0) {
  const t = ac.currentTime + en, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(salida); o.start(t); o.stop(t + dur);
}
function golpe(corte, dur, vol, en = 0) {
  const t = ac.currentTime + en, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido;
  f.type = 'lowpass'; f.frequency.setValueAtTime(corte, t); f.frequency.exponentialRampToValueAtTime(60, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(salida); s.start(t); s.stop(t + dur);
}
const S = {
  tiro() { golpe(2600, .45, .9); tono(150, 38, .35, .7, 'sine'); },
  tiroLejos() { golpe(500, .4, .35); },
  boom() { golpe(1300, .6, .8); tono(90, 28, .5, .6, 'sine'); },
  impacto() { golpe(3500, .3, .9); tono(420, 60, .3, .4, 'sawtooth'); },
  muerto() { golpe(1800, 1.6, 1); golpe(700, 1.4, .8, .25); tono(110, 22, 1.5, .8, 'sine'); },
  choque() { golpe(700, .16, .5); tono(120, 60, .12, .4); },
  rebote() { tono(700, 1500, .09, .3, 'triangle'); tono(1300, 500, .12, .25, 'triangle', .08); },
  clic() { tono(1800, 900, .04, .4); tono(300, 200, .07, .3, 'square', .06); },
  clanc() { golpe(4200, .07, .5); tono(520, 260, .1, .3, 'triangle'); },
  listo() { tono(520, 520, .08, .35); tono(784, 784, .16, .35, 'square', .09); },
  calor() { for (let i = 0; i < 3; i++) tono(880, 440, .16, .3, 'sawtooth', i * .18); },
  frio() { golpe(5000, .5, .3); tono(400, 800, .15, .3, 'triangle', .1); },
  roto() { tono(300, 90, .4, .45, 'sawtooth'); golpe(2400, .25, .5); },
  arreglado() { tono(440, 440, .07, .3); tono(660, 660, .07, .3, 'square', .08); tono(880, 880, .12, .3, 'square', .16); },
  falla() { tono(170, 110, .32, .5, 'sawtooth'); },
  mareo() { tono(300, 900, .25, .3, 'sine'); tono(900, 250, .35, .3, 'sine', .25); },
  turbo() { tono(110, 700, .6, .4, 'sawtooth'); },
  caja() { [523, 659, 784].forEach((f, i) => tono(f, f, .09, .3, 'square', i * .07)); },
  ping() { tono(1250, 1180, .22, .3, 'sine'); },
  ruido() { tono(210, 190, .12, .3, 'triangle'); tono(210, 190, .12, .3, 'triangle', .18); },
  subita() { for (let i = 0; i < 4; i++) tono(i % 2 ? 620 : 930, i % 2 ? 620 : 930, .2, .35, 'square', i * .22); },
  orden() { [392, 392, 523].forEach((f, i) => tono(f, f, i === 2 ? .3 : .1, .3, 'sawtooth', i * .13)); },
  cuenta() { tono(440, 440, .1, .3); }, ya() { tono(880, 880, .4, .4); }, llave() { tono(900, 700, .04, .3, 'triangle'); golpe(3500, .04, .35); }
};
export function sonar(k) { if (ac && ac.state === 'running' && !mudo && S[k]) try { S[k](); } catch (_) { } }
export function ronronear(f) { // motor del piloto: 0 apaga, 1 a fondo
  if (!ac || ac.state !== 'running') return;
  if (!motor) { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createBiquadFilter(); o.type = 'sawtooth'; p.type = 'lowpass'; p.frequency.value = 260; g.gain.value = 0; o.connect(p).connect(g).connect(salida); o.start(); motor = { o, g }; }
  motor.o.frequency.setTargetAtTime(38 + f * 42, ac.currentTime, .1); motor.g.gain.setTargetAtTime(f < 0 ? 0 : .05 + f * .13, ac.currentTime, .1);
}
export const vibrar = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) { } };
export function hablar(t) { // la pantalla lee en voz alta las órdenes del General
  if (mudo || !window.speechSynthesis) return;
  try { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-PE'; u.rate = 1.05; u.pitch = .6; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (_) { }
}
