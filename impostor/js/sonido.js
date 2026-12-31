/* Sonidos hechos con WebAudio y vibración. */
let ac = null, sal, mudo = false; try { mudo = localStorage.getItem('im-mudo') === '1'; } catch (_) { }
export const estaMudo = () => mudo; export const silenciar = v => { mudo = v; try { localStorage.setItem('im-mudo', v ? '1' : '0'); } catch (_) { } };
export function despertar() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); sal = ac.createGain(); sal.gain.value = .5; sal.connect(ac.destination); } if (ac.state !== 'running') ac.resume().catch(() => { }); }
function t(f, d, en = 0, tipo = 'triangle', v = .4, f2 = f) { const x = ac.currentTime + en, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, x); o.frequency.exponentialRampToValueAtTime(f2, x + d); g.gain.setValueAtTime(v, x); g.gain.exponentialRampToValueAtTime(.001, x + d); o.connect(g).connect(sal); o.start(x); o.stop(x + d); }
const S = {
  toque() { t(500, .06); }, reparto() { [330, 440, 554].forEach((f, i) => t(f, .14, i * .08)); }, turno() { t(660, .12); t(880, .22, .12); }, voto() { t(220, .3, 0, 'sawtooth', .2); t(233, .5, .3, 'sawtooth', .2); },
  tambor() { for (let i = 0; i < 16; i++) t(110 + i * 4, .09, i * .13, 'square', .12 + i * .015, 60); }, bien() { [523, 659, 784, 1047].forEach((f, i) => t(f, .2, i * .1)); }, mal() { [392, 349, 311, 233].forEach((f, i) => t(f, .3, i * .18, 'sawtooth', .2)); }, tic() { t(1200, .03, 0, 'square', .15); }
};
export const sonar = k => { if (ac && ac.state === 'running' && !mudo) try { S[k](); } catch (_) { } };
export const vibrar = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) { } };
