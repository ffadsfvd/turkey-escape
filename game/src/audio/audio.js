// All sound is made in code with the Web Audio API: short synthesized effects (gobbles, flaps,
// footsteps, the farmer's shout, the knife whoosh and thud, the oven roar, hits, the caught sting,
// the escape fanfare and UI clicks) and a looping autumn music bed. Nothing is loaded over the
// network. The context is created on the first user gesture, as browsers require.

export function createAudio(settings) {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let noiseBuffer = null;
  let muted = settings?.muted ?? false;
  let volume = settings?.volume ?? 0.7;
  let musicTimer = null;
  let roar = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.32;
    musicGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 1;
    sfxGain.connect(master);
    const frames = ctx.sampleRate * 1.2;
    noiseBuffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) data[index] = Math.random() * 2 - 1;
    return ctx;
  }

  function resume() {
    ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, time, duration, type, gainValue, destination) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(gainValue, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(destination ?? sfxGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
    return osc;
  }

  function noise(time, duration, gainValue, filterType, filterFreq) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    source.start(time);
    source.stop(time + duration + 0.02);
  }

  const sfx = {
    gobble() {
      const t = ctx.currentTime;
      for (let index = 0; index < 4; index += 1) {
        const at = t + index * 0.08;
        const base = 420 - index * 40 + Math.random() * 30;
        tone(base, at, 0.09, 'sawtooth', 0.14);
        tone(base * 1.5, at, 0.07, 'square', 0.05);
      }
    },
    flap() {
      const t = ctx.currentTime;
      noise(t, 0.12, 0.25, 'bandpass', 900);
      noise(t + 0.13, 0.1, 0.18, 'bandpass', 700);
    },
    step() {
      const t = ctx.currentTime;
      noise(t, 0.06, 0.12, 'lowpass', 300);
      tone(90, t, 0.05, 'sine', 0.08);
    },
    dodge() {
      const t = ctx.currentTime;
      noise(t, 0.2, 0.22, 'highpass', 1200);
      tone(600, t, 0.18, 'sine', 0.06);
    },
    pickup() {
      const t = ctx.currentTime;
      tone(660, t, 0.1, 'triangle', 0.16);
      tone(990, t + 0.08, 0.12, 'triangle', 0.14);
    },
    powerup() {
      const t = ctx.currentTime;
      [523, 784, 1047, 1319].forEach((freq, index) => tone(freq, t + index * 0.06, 0.24, 'triangle', 0.17));
      noise(t, 0.28, 0.07, 'highpass', 3200);
    },
    hide() {
      const t = ctx.currentTime;
      tone(300, t, 0.14, 'sine', 0.1);
      noise(t, 0.18, 0.1, 'lowpass', 500);
    },
    throwCorn() {
      const t = ctx.currentTime;
      noise(t, 0.18, 0.14, 'bandpass', 1400);
      tone(520, t, 0.14, 'triangle', 0.08);
    },
    shout() {
      const t = ctx.currentTime;
      tone(180, t, 0.28, 'sawtooth', 0.2);
      tone(220, t + 0.02, 0.26, 'square', 0.12);
      tone(140, t + 0.14, 0.22, 'sawtooth', 0.14);
    },
    bark() {
      const t = ctx.currentTime;
      tone(300, t, 0.1, 'square', 0.18);
      tone(240, t + 0.11, 0.12, 'square', 0.15);
    },
    whistle() {
      const t = ctx.currentTime;
      const osc = tone(1600, t, 0.18, 'sine', 0.12);
      osc.frequency.exponentialRampToValueAtTime(2400, t + 0.16);
      const osc2 = tone(2000, t + 0.2, 0.2, 'sine', 0.12);
      osc2.frequency.exponentialRampToValueAtTime(2800, t + 0.36);
    },
    alert() {
      const t = ctx.currentTime;
      tone(880, t, 0.1, 'square', 0.14);
      tone(1320, t + 0.09, 0.14, 'square', 0.14);
    },
    question() {
      const t = ctx.currentTime;
      tone(520, t, 0.1, 'triangle', 0.1);
      tone(700, t + 0.1, 0.12, 'triangle', 0.1);
    },
    knifeWhoosh() {
      const t = ctx.currentTime;
      noise(t, 0.3, 0.3, 'bandpass', 2600);
      const osc = tone(1800, t, 0.28, 'sawtooth', 0.08);
      osc.frequency.exponentialRampToValueAtTime(600, t + 0.28);
    },
    knifeThud() {
      const t = ctx.currentTime;
      noise(t, 0.14, 0.4, 'lowpass', 400);
      tone(120, t, 0.16, 'square', 0.22);
    },
    hit() {
      const t = ctx.currentTime;
      noise(t, 0.18, 0.4, 'lowpass', 800);
      const osc = tone(300, t, 0.22, 'square', 0.22);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.22);
    },
    slip() {
      const t = ctx.currentTime;
      const osc = tone(800, t, 0.4, 'sine', 0.14);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.4);
      noise(t + 0.3, 0.2, 0.3, 'lowpass', 300);
    },
    closeCall() {
      const t = ctx.currentTime;
      tone(1200, t, 0.08, 'triangle', 0.12);
      tone(1600, t + 0.06, 0.1, 'triangle', 0.1);
    },
    caught() {
      const t = ctx.currentTime;
      for (let index = 0; index < 4; index += 1) {
        const at = t + index * 0.16;
        tone(330 - index * 60, at, 0.3, 'sawtooth', 0.18);
      }
      sfx.gobble();
    },
    escaped() {
      const t = ctx.currentTime;
      [523, 659, 784, 1047].forEach((freq, index) => {
        tone(freq, t + index * 0.12, 0.4, 'triangle', 0.2, musicGain);
        tone(freq / 2, t + index * 0.12, 0.4, 'sine', 0.1);
      });
    },
    star() {
      const t = ctx.currentTime;
      [784, 988, 1319].forEach((freq, index) => tone(freq, t + index * 0.1, 0.25, 'triangle', 0.16));
    },
    uiClick() {
      const t = ctx.currentTime;
      tone(440, t, 0.05, 'square', 0.08);
    },
    uiMove() {
      const t = ctx.currentTime;
      tone(620, t, 0.04, 'triangle', 0.05);
    },
  };

  /** A steady oven roar that fades in on a blast and out after. */
  function ovenRoar(on) {
    if (!ctx) return;
    if (on && !roar) {
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.12);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      source.start();
      roar = { source, gain };
    } else if (!on && roar) {
      const { source, gain } = roar;
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      source.stop(ctx.currentTime + 0.3);
      roar = null;
    }
  }

  // A short autumn loop: a warm chord pad with a gentle banjo-ish pluck pattern, scheduled bar by bar.
  const SCALE = [0, 2, 4, 7, 9]; // major pentatonic, rooted on A2
  function scheduleBar(startTime, barIndex) {
    const root = 110;
    const chordRoots = [0, -2, 3, -4];
    const semitone = chordRoots[barIndex % chordRoots.length];
    const chordFreq = root * Math.pow(2, semitone / 12);
    [0, 4, 7].forEach((interval) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = chordFreq * Math.pow(2, interval / 12);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.05, startTime + 0.4);
      gain.gain.linearRampToValueAtTime(0.0001, startTime + 1.9);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(startTime);
      osc.stop(startTime + 2);
    });
    for (let beat = 0; beat < 4; beat += 1) {
      const at = startTime + beat * 0.5;
      const degree = SCALE[(barIndex * 3 + beat * 2) % SCALE.length];
      const freq = chordFreq * 2 * Math.pow(2, degree / 12);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.09, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(at);
      osc.stop(at + 0.5);
    }
  }

  let musicBar = 0;
  let nextBarTime = 0;
  function startMusic() {
    if (!ensure() || musicTimer) return;
    nextBarTime = ctx.currentTime + 0.1;
    musicBar = 0;
    const tick = () => {
      while (nextBarTime < ctx.currentTime + 1.5) {
        scheduleBar(nextBarTime, musicBar);
        musicBar += 1;
        nextBarTime += 2;
      }
    };
    tick();
    musicTimer = setInterval(tick, 500);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function apply() {
    if (master) master.gain.value = muted ? 0 : volume;
  }

  return {
    resume,
    ovenRoar,
    startMusic,
    stopMusic,
    /** Plays a named effect if the context is up; a no-op before the first gesture. */
    play(name) {
      if (!ctx || !sfx[name]) return;
      try { sfx[name](); } catch { /* audio under load: drop the sound */ }
    },
    setVolume(value) { volume = Math.max(0, Math.min(1, value)); apply(); },
    getVolume: () => volume,
    setMuted(value) { muted = Boolean(value); apply(); },
    isMuted: () => muted,
    get ready() { return Boolean(ctx); },
  };
}
