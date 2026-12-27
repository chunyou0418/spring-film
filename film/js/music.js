/**
 * 原创春日轻配乐。全部用振荡器现场生成，不使用现成歌曲。
 */

export function createSpringScore() {
  let ctx = null;
  let dest = null;
  let master = null;
  let speaker = null;
  let sfxBus = null;
  let reverb = null;
  let noise = null;
  let muted = false;
  let playing = false;
  let timer = 0;
  let step = 0;

  const melody = [72, 76, 79, 76, 74, 71, 72, 67, 69, 72, 76, 74, 72, 69, 67, 64];
  const bass = [48, 48, 53, 53, 55, 55, 50, 50];

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function ensure() {
    if (ctx) return;
    ctx = new AudioContext();
    dest = ctx.createMediaStreamDestination();
    master = ctx.createGain();
    master.gain.value = 0.0001;
    speaker = ctx.createGain();
    speaker.gain.value = muted ? 0 : 1;
    master.connect(speaker);
    speaker.connect(ctx.destination);
    master.connect(dest);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(speaker);
    sfxBus.connect(dest);
    reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.6);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    reverb.buffer = impulse;
    const revGain = ctx.createGain();
    revGain.gain.value = 0.5;
    reverb.connect(revGain);
    revGain.connect(sfxBus);
  }

  function out(node, dry, wet) {
    const d = ctx.createGain();
    d.gain.value = dry;
    node.connect(d);
    d.connect(sfxBus);
    const w = ctx.createGain();
    w.gain.value = wet;
    node.connect(w);
    w.connect(reverb);
  }

  function shimmer({ freq, start, dur, type = "sine", gain = 0.1, attack = 0.01, glideTo = null, wet = 0.6 }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    out(g, 0.8, wet);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function glassBell(freq, start, dur, gain) {
    [1, 2, 2.76, 3.98, 5.4].forEach((p, i) => {
      shimmer({ freq: freq * p, start, dur: dur * (1 - i * 0.12), gain: gain * [1, 0.45, 0.28, 0.16, 0.08][i], attack: 0.004, wet: 0.8 });
    });
  }

  function sweep(start, dur, from, to, gain, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(from, start);
    f.frequency.exponentialRampToValueAtTime(to, start + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f);
    f.connect(g);
    out(g, 0.7, 0.6);
    src.start(start);
    src.stop(start + dur + 0.05);
  }

  function noiseBuffer() {
    if (noise) return noise;
    const len = Math.floor(ctx.sampleRate * 0.8);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return noise;
  }

  function hiss(start, dur, type, f0, f1, q, peak, attack) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f0, start);
    filter.frequency.exponentialRampToValueAtTime(f1, start + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxBus);
    src.start(start, Math.random() * 0.3);
    src.stop(start + dur + 0.05);
  }

  function bell(start, freq, dur, peak) {
    for (const [mult, amp] of [[1, 1], [2, 0.28], [3, 0.08]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak * amp, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur / mult);
      osc.connect(gain);
      gain.connect(sfxBus);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    }
  }

  function thump(start, f0, f1, dur, peak) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(f1, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(sfxBus);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function tone(freq, start, dur, type, gainValue) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.frequency.value = type === "sine" ? 1400 : 2200;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function tick() {
    if (!playing || !ctx) return;
    const now = ctx.currentTime + 0.02;
    const note = melody[step % melody.length];
    tone(midi(note), now, 0.42, "triangle", 0.09);
    if (step % 2 === 0) tone(midi(note + 12), now, 0.18, "sine", 0.03);
    if (step % 4 === 0) tone(midi(bass[(step / 4) % bass.length]), now, 1.1, "sine", 0.07);
    step += 1;
    timer = window.setTimeout(tick, 380);
  }

  return {
    async unlock() {
      ensure();
      if (ctx.state === "suspended") await ctx.resume();
    },
    async start() {
      await this.unlock();
      if (playing) return;
      playing = true;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.22, ctx.currentTime, 0.4);
      tick();
    },
    stop() {
      playing = false;
      window.clearTimeout(timer);
      if (master && ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
    },
    stream() {
      ensure();
      return dest.stream;
    },
    sfx(name, n) {
      if (!ctx || ctx.state !== "running") return;
      const t = ctx.currentTime + 0.01;
      if (name === "count") {
        // 倒数 3、2、1 一声比一声高
        glassBell({ 3: 880, 2: 987.77, 1: 1174.66 }[n] || 880, t, 0.7, 0.06);
        return;
      }
      if (name === "flip") {
        hiss(t, 0.42, "bandpass", 2600, 900, 0.8, 0.55, 0.05);
        hiss(t + 0.04, 0.22, "highpass", 6000, 3500, 0.6, 0.16, 0.02);
        hiss(t + 0.68, 0.12, "lowpass", 2200, 500, 0.7, 0.5, 0.006);
        thump(t + 0.68, 140, 70, 0.1, 0.12);
      }
      if (name === "chime") {
        bell(t, 659.25, 1.4, 0.32);
        bell(t + 0.42, 523.25, 1.8, 0.32);
      }
      if (name === "train") {
        for (let i = 0; i < 8; i += 1) {
          hiss(t + i * 0.26, 0.07, "lowpass", 900, 300, 0.8, 0.22, 0.004);
          hiss(t + i * 0.26 + 0.1, 0.06, "lowpass", 800, 280, 0.8, 0.16, 0.004);
        }
      }
      if (name === "spark") {
        glassBell(1567.98, t, 1.8, 0.07);
        glassBell(2093, t + 0.09, 2.0, 0.05);
        [1046.5, 1318.51, 1567.98, 2093, 2637.02, 3135.96].forEach((f, i) => {
          shimmer({ freq: f, start: t + 0.03 + i * 0.045, dur: 1.3, type: "triangle", gain: 0.028, attack: 0.004, wet: 0.85 });
        });
        sweep(t + 0.05, 1.1, 400, 5200, 0.03, 0.8);
      }
      if (name === "firework") {
        sweep(t, 0.45, 220, 4200, 0.14, 1.4);
        shimmer({ freq: 280, glideTo: 1800, start: t, dur: 0.45, gain: 0.04, attack: 0.15, wet: 0.5 });
        shimmer({ freq: 420, glideTo: 2600, start: t + 0.03, dur: 0.42, type: "triangle", gain: 0.015, attack: 0.12, wet: 0.6 });
        const pop = t + 0.42;
        [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2349.32].forEach((f, i) => {
          shimmer({ freq: f, start: pop + i * 0.055, dur: 1.6, type: "triangle", gain: 0.045, attack: 0.005, wet: 0.75 });
          shimmer({ freq: f * 2, start: pop + i * 0.055, dur: 0.9, gain: 0.016, attack: 0.005, wet: 0.8 });
        });
        [0, 0.12, 0.45, 0.55, 0.85, 1.7, 1.85, 2.4, 2.55].forEach((d, bi) => {
          sweep(pop + d, 0.7, 6000, 900, 0.045, 0.6);
          [1046.5, 1318.51, 1567.98, 2093, 2637.02].forEach((f, i) => glassBell(f * (bi % 2 ? 1.122 : 1), pop + d + i * 0.025, 2.4, 0.022));
        });
        for (let i = 0; i < 18; i += 1) glassBell(2200 + Math.random() * 3000, pop + 0.2 + Math.random() * 3, 0.8, 0.01);
      }
      if (name === "stamp") {
        thump(t, 120, 55, 0.24, 0.42);
        hiss(t, 0.08, "lowpass", 1400, 350, 0.7, 0.3, 0.004);
        hiss(t + 0.02, 0.05, "bandpass", 3200, 2000, 1.2, 0.05, 0.004);
      }
    },
    setMuted(value) {
      muted = value;
      if (speaker && ctx) speaker.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
    },
    isMuted() {
      return muted;
    },
  };
}
