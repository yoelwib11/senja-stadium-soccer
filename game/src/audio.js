// Tiny WebAudio sound effects, synthesised with oscillators — no sound files, no
// network. The context is created lazily on the first user gesture (or first game event
// after one), so a silent screenshot run never touches audio at all.

let context = null;

export function ensureAudio() {
  try {
    if (!context) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gainValue, when = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + dur + 0.02);
  } catch {
    // Audio is garnish: a failure must never break the game.
  }
}

/** A short thump when a foot meets the ball. */
export function playKick() { tone(180, 0.09, 'sine', 0.25); tone(90, 0.12, 'triangle', 0.2); }

/** A rising cheer arpeggio when the ball crosses the line. */
export function playGoal() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.18, i * 0.09));
  tone(131, 0.5, 'sawtooth', 0.08, 0);
}

/** Two blasts: the full-time whistle. */
export function playWhistle() { tone(2200, 0.28, 'square', 0.07); tone(2200, 0.5, 'square', 0.07, 0.38); }

/** One short blast: kickoff after a goal. */
export function playKickoff() { tone(2200, 0.16, 'square', 0.06); }
