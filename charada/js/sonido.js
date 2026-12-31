/* Quien juega no ve la pantalla: cada cosa que pasa tiene su propio sonido. */
let ac = null, sal; const iguales = f => [f, f];
export function despertar() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); sal = ac.createGain(); sal.gain.value = .7; sal.connect(ac.destination); } if (ac.state !== 'running') ac.resume().catch(() => { }); }
function t([f, g], d, en = 0, tipo = 'triangle', v = .5) { const x = ac.currentTime + en, o = ac.createOscillator(), a = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, x); o.frequency.exponentialRampToValueAtTime(g, x + d); a.gain.setValueAtTime(v, x); a.gain.exponentialRampToValueAtTime(.001, x + d); o.connect(a).connect(sal); o.start(x); o.stop(x + d); }
const S = { si() { t(iguales(660), .1); t(iguales(990), .24, .09); }, no() { t([330, 180], .3, 0, 'sawtooth', .3); }, cuenta() { t(iguales(520), .12); }, ya() { t(iguales(1040), .4); }, tic() { t(iguales(1400), .04, 0, 'square', .25); }, fin() { for (let i = 0; i < 3; i++) t([240, 200], .28, i * .33, 'sawtooth', .4); } };
export const sonar = k => { if (ac && ac.state === 'running') try { S[k](); } catch (_) { } };
export const vibrar = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) { } };
