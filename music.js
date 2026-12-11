// A quiet music-box arrangement of the public-domain Jingle Bells melody.
const melody = [
  64, 64, 64, 0, 64, 64, 64, 0, 64, 67, 60, 62, 64, 0, 0, 0,
  65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64, 62, 0, 67, 0,
  64, 64, 64, 0, 64, 64, 64, 0, 64, 67, 60, 62, 64, 0, 0, 0,
  65, 65, 65, 65, 65, 64, 64, 64, 67, 67, 65, 62, 60, 0, 0, 0
];
const chords = [48, 48, 48, 48, 53, 48, 55, 55, 48, 48, 48, 48, 53, 48, 55, 48];

export function createMusic() {
  let context;
  let output;
  let timer;
  let position = 0;
  let nextTime = 0;
  let wanted = false;
  let revision = 0;
  const notes = new Set();
  let currentMeow;

  function ring(note, time, volume, duration, type = 'sine') {
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.type = type;
    tone.frequency.value = 440 * 2 ** ((note - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    tone.connect(envelope).connect(output);
    notes.add(tone);
    tone.onended = () => {
      tone.disconnect();
      envelope.disconnect();
      notes.delete(tone);
    };
    tone.start(time);
    tone.stop(time + duration);
  }

  function schedule() {
    if (nextTime < context.currentTime) nextTime = context.currentTime + 0.025;
    while (nextTime < context.currentTime + 0.16) {
      const note = melody[position];
      if (note) {
        ring(note, nextTime, 0.085, 0.68, 'triangle');
        ring(note + 12, nextTime, 0.022, 0.26);
      }
      if (position % 4 === 0) {
        const bass = chords[position / 4];
        ring(bass, nextTime, 0.05, 1.25);
        ring(bass + 7, nextTime + 0.12, 0.026, 0.9);
      }
      position = (position + 1) % melody.length;
      nextTime += 0.32;
    }
  }

  function stop(reset = false) {
    wanted = false;
    revision++;
    clearInterval(timer);
    timer = undefined;
    for (const tone of notes) tone.stop();
    if (reset) position = 0;
  }

  async function start() {
    if (wanted && (timer || context?.state === 'running')) return;
    wanted = true;
    const request = ++revision;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) throw new Error('Web Audio unavailable');
        context = new Audio();
        output = context.createGain();
        output.gain.value = 0.52;
        output.connect(context.destination);
        context.addEventListener('statechange', () => {
          if (timer && context.state !== 'running') stop();
        });
      }
      await context.resume();
      if (request !== revision) return;
      if (context.state !== 'running') throw new Error('Audio unavailable');
      nextTime = context.currentTime + 0.04;
      schedule();
      timer = setInterval(schedule, 45);
    } catch {
      if (request !== revision) return;
      stop();
    }
  }

  async function meow(cat) {
    try {
      await start();
      if (context?.state !== 'running') return;
      if (currentMeow) currentMeow.stop();
      const now = context.currentTime;
      const voice = context.createOscillator();
      const envelope = context.createGain();
      const pitch = [440, 485, 407, 460, 386, 540][cat] || 440;
      voice.type = 'sawtooth';
      voice.frequency.setValueCurveAtTime([pitch * .81, pitch * 1.19, pitch, pitch * .59], now, .39);
      envelope.gain.setValueCurveAtTime([0, .18, .26, .18, .085, 0], now, .42);
      for (const [before, after, level] of [[980, 575, .95], [2200, 1050, .53]]) {
        const resonator = context.createBiquadFilter();
        const formant = context.createGain();
        resonator.type = 'bandpass';
        resonator.Q.value = 2.6;
        resonator.frequency.setValueAtTime(before, now);
        resonator.frequency.exponentialRampToValueAtTime(after, now + .39);
        formant.gain.value = level;
        voice.connect(resonator).connect(formant).connect(envelope);
      }
      envelope.connect(output);
      currentMeow = voice;
      voice.onended = () => {
        voice.disconnect();
        envelope.disconnect();
        if (currentMeow === voice) currentMeow = undefined;
      };
      voice.start(now);
      voice.stop(now + .43);
    } catch { /* The bubble remains usable when sound is unavailable. */ }
  }

  return { start, meow };
}
