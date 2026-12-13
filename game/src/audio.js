// Tiny WebAudio blips, generated in code: no audio files, nothing fetched.

let ctx = null;
export function blip(kind) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const notes = { select: [660, 0.05], move: [440, 0.06], hit: [180, 0.12], miss: [300, 0.08], heal: [880, 0.14], turn: [520, 0.1], win: [784, 0.25], lose: [196, 0.3] };
    const [freq, dur] = notes[kind] || notes.select;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = kind === 'hit' ? 'square' : 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch (e) { /* sound is decoration; never break a turn for it */ }
}
