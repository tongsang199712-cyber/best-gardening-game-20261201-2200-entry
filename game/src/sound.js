// Tiny synthesized sound effects (WebAudio, no files): a soft plip for a
// seed, a pour for the can, a pop for a harvest and a chime for a sale. The
// context is created lazily on the first user gesture, as browsers require.

export function createSound() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.08, when = 0, slide = 0) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    plant() { tone(320, 0.09, 'triangle', 0.07, 0, -120); },
    water() { tone(680, 0.16, 'sine', 0.05, 0, -260); tone(520, 0.14, 'sine', 0.04, 0.05, -180); },
    harvest() { tone(520, 0.08, 'square', 0.045); tone(780, 0.1, 'square', 0.045, 0.07); },
    buy() { tone(880, 0.07, 'triangle', 0.06); },
    sell() { tone(660, 0.09, 'triangle', 0.06); tone(990, 0.12, 'triangle', 0.06, 0.08); },
    day() { tone(440, 0.1, 'sine', 0.05); tone(587, 0.14, 'sine', 0.05, 0.09); },
    deny() { tone(180, 0.12, 'sawtooth', 0.035); },
  };
}
