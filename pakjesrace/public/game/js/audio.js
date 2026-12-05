/* Pakjesavond Pandemonium - procedural music, SFX and Dutch text-to-speech */
(function () {
  const PG = window.PG;
  let ctx = null, master = null, musicBus = null, sfxBus = null, voiceBus = null, noiseBuf = null;
  const A = (PG.audio = { vol: { music: 0.5, sfx: 0.7, voice: 1 }, mute: { music: false, sfx: false, voice: false }, muted: false, track: null });

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  A.init = function () {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = A.muted ? 0 : 1;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.connect(master);
    voiceBus = ctx.createGain();
    voiceBus.connect(master);
    applyBuses();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(scheduler, 50);
  };
  // Three independent channels (music / sfx / voice), each with a volume and its own mute.
  function applyBuses() {
    if (musicBus) musicBus.gain.value = A.mute.music ? 0 : A.vol.music * 0.5;
    if (sfxBus) sfxBus.gain.value = A.mute.sfx ? 0 : A.vol.sfx;
    if (voiceBus) voiceBus.gain.value = A.mute.voice ? 0 : A.vol.voice;
  }
  A.setMusicVol = (v) => { A.vol.music = v; applyBuses(); };
  A.setSfxVol = (v) => { A.vol.sfx = v; applyBuses(); };
  A.setVoiceVol = (v) => { A.vol.voice = v; applyBuses(); };
  A.setMute = (ch, on) => { A.mute[ch] = !!on; applyBuses(); if (ch === "voice" && on) { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} } };
  // Play an authored voice clip (wav/mp3 bytes from the server TTS proxy) through the voice bus.
  A.playVoiceBytes = function (bytes) {
    return new Promise((resolve) => {
      if (!ctx || A.muted || A.mute.voice) return resolve(false);
      try {
        ctx.decodeAudioData(bytes.slice(0), (buf) => {
          const src = ctx.createBufferSource(); src.buffer = buf; src.connect(voiceBus);
          src.onended = () => resolve(true); src.start();
        }, () => resolve(false));
      } catch (e) { resolve(false); }
    });
  };
  A.toggleMute = () => { A.muted = !A.muted; if (master) master.gain.value = A.muted ? 0 : 1; if (A.muted && window.speechSynthesis) speechSynthesis.cancel(); return A.muted; };

  // The shared-TV race uses the user's Suno track through the same music bus.
  // Keep the procedural score for the solo game and as a fallback if playback fails.
  let raceAudio = null, raceAudioFailed = false, raceAudioPending = false;
  A.playRaceMusic = function (fallbackMood) {
    if (!ctx) return;
    if (raceAudioFailed) { A.playMusic(fallbackMood || "hub"); return; }
    try {
      if (!raceAudio) {
        raceAudio = new Audio("/game/pakjesrace-suno.m4a");
        raceAudio.loop = true;
        raceAudio.preload = "auto";
        ctx.createMediaElementSource(raceAudio).connect(musicBus);
        raceAudio.addEventListener("error", () => { raceAudioFailed = true; raceAudioPending = false; A.playMusic(fallbackMood || "hub"); });
      }
      if (raceAudio.paused && !raceAudioPending) {
        raceAudioPending = true;
        const result = raceAudio.play();
        Promise.resolve(result).then(() => {
          raceAudioPending = false;
          if (cur) A.stopMusic();
          A.track = "suno-race";
        }).catch((err) => {
          raceAudioPending = false;
          // A later user gesture may unblock autoplay; permanent decoding errors use the synth.
          if (!err || err.name !== "NotAllowedError") raceAudioFailed = true;
          A.playMusic(fallbackMood || "hub");
        });
      }
    } catch (err) { raceAudioFailed = true; A.playMusic(fallbackMood || "hub"); }
  };

  // ---------- synth primitives ----------
  function tone(bus, type, f, t, dur, vol, o) {
    o = o || {};
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    const g = ctx.createGain();
    const a = o.a || 0.006;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    if (o.sus) g.gain.setValueAtTime(vol, t + dur * o.sus);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (o.vib) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 5.5; lg.gain.value = o.vib;
      l.connect(lg); lg.connect(osc.detune); l.start(t); l.stop(t + dur + 0.05);
    }
    if (o.lp) {
      const f2 = ctx.createBiquadFilter();
      f2.type = "lowpass"; f2.frequency.value = o.lp;
      osc.connect(f2); f2.connect(g);
    } else osc.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  function noise(bus, t, dur, vol, ftype, f, slideTo) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter();
    fl.type = ftype || "bandpass";
    fl.frequency.setValueAtTime(f || 1000, t);
    if (slideTo) fl.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }
  const kick = (b, t, v) => tone(b, "sine", 150, t, 0.16, v, { slide: 45 });
  const snare = (b, t, v) => { noise(b, t, 0.12, v, "bandpass", 1800); tone(b, "triangle", 210, t, 0.08, v * 0.6, { slide: 120 }); };
  const hat = (b, t, v) => noise(b, t, 0.04, v, "highpass", 7000);
  const bell = (b, f, t, v) => { tone(b, "sine", f, t, 1.4, v); tone(b, "sine", f * 2.76, t, 0.5, v * 0.4); tone(b, "sine", f * 5.4, t, 0.2, v * 0.15); };
  function accordion(b, f, t, dur, v) {
    tone(b, "sawtooth", f, t, dur, v, { detune: -7, lp: 2400, a: 0.02, sus: 0.8, vib: 8 });
    tone(b, "sawtooth", f, t, dur, v, { detune: 7, lp: 2400, a: 0.02, sus: 0.8, vib: 8 });
    tone(b, "square", f * 2, t, dur, v * 0.25, { lp: 3000, a: 0.02, sus: 0.7 });
  }

  // ---------- tracks (draaiorgel / accordion style) ----------
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const TRACKS = {
    // gezellige straatorgel-wals (waltz)
    hub: {
      bpm: 138, beats: 3, sub: 2, root: 57, scale: MAJ, bass: "waltz", drums: "waltz", bells: true,
      chords: [[0, "M"], [7, "M"], [0, "M"], [5, "M"], [0, "M"], [7, "M"], [7, "M"], [0, "M"]],
      melody: [[4, -2, 7, -2, 4, 2], [1, -2, 3, -2, 4, 1], [2, -2, 4, -2, 7, -2], [8, -2, 7, 5, 3, -2], [4, -2, 2, -2, 0, 2], [4, -2, 6, -2, 4, 1], [1, 3, 4, 6, 4, 3], [0, -2, -2, 2, 0, -1]],
    },
    // fietsende polka
    battle: {
      bpm: 172, beats: 2, sub: 2, root: 62, scale: MAJ, bass: "polka", drums: "polka",
      chords: [[0, "M"], [0, "M"], [7, "M"], [7, "M"], [0, "M"], [5, "M"], [7, "M"], [0, "M"]],
      melody: [[4, 2, 4, 7], [4, 2, 0, 2], [6, 4, 1, 4], [4, 6, 4, 1], [4, 2, 4, 7], [5, 3, 5, 7], [6, 4, 1, 3], [0, 2, 4, -2]],
    },
    // dreigende bossmuziek
    boss: {
      bpm: 154, beats: 4, sub: 2, root: 57, scale: MIN, bass: "drive", drums: "drive",
      chords: [[0, "m"], [0, "m"], [8, "M"], [10, "M"], [0, "m"], [5, "m"], [7, "M"], [0, "m"]],
      melody: [[7, -2, 9, 7, 11, -2, 9, 7], [7, -2, 9, 11, 14, -2, 11, 9], [12, -2, 14, 12, 9, -2, 7, 9], [11, -2, 9, 11, 7, -2, 4, 7], [7, -2, 9, 7, 11, -2, 9, 7], [10, -2, 12, 10, 7, -2, 5, 7], [11, 9, 11, 14, 11, 9, 7, 11], [7, -2, -2, -2, 4, -2, 0, -1]],
    },
    // sabotage mood: sneaky minor drive, plays while pranks are flying
    sabotage: {
      bpm: 158, beats: 4, sub: 2, root: 52, scale: MIN, bass: "drive", drums: "drive",
      chords: [[0, "m"], [5, "m"], [0, "m"], [7, "M"], [0, "m"], [8, "M"], [7, "M"], [0, "m"]],
      melody: [[0, -2, 0, -2, 2, -2, 0, -2], [3, -2, 3, 2, 0, -2, -2, -2], [0, -2, 0, -2, 2, 3, 2, 0], [4, -2, 2, -2, 0, -2, -2, -2], [0, 2, 3, 2, 0, -2, 4, -2], [5, -2, 4, 3, 2, -2, 0, -2], [4, 4, 3, -2, 2, 2, 0, -2], [0, -2, -2, -2, -2, -2, -2, -2]],
    },
    // finale: bright, fast party polka for the last stretch
    finale: {
      bpm: 188, beats: 4, sub: 2, root: 57, scale: MAJ, bass: "drive", drums: "party", bells: true,
      chords: [[0, "M"], [5, "M"], [7, "M"], [0, "M"], [0, "M"], [5, "M"], [7, "M"], [0, "M"]],
      melody: [[4, 4, 5, 7, 7, 5, 4, 2], [0, 2, 4, -2, 4, 2, 0, -2], [5, 5, 7, 9, 9, 7, 5, 4], [2, 4, 5, -2, 7, -2, -2, -2], [4, 4, 5, 7, 7, 5, 4, 2], [0, 2, 4, 5, 7, 9, 11, 14], [12, 11, 9, 7, 5, 4, 2, 0], [0, -2, 4, -2, 7, -2, 0, -2]],
    },
    // feestelijke pakjesjacht
    party: {
      bpm: 168, beats: 4, sub: 2, root: 55, scale: MAJ, bass: "drive", drums: "party",
      chords: [[0, "M"], [7, "M"], [9, "m"], [5, "M"], [0, "M"], [7, "M"], [5, "M"], [7, "M"]],
      melody: [[4, -2, 4, 5, 4, -2, 2, 0], [6, -2, 6, 7, 6, -2, 4, 1], [7, -2, 7, 9, 7, -2, 5, 2], [5, -2, 5, 7, 5, -2, 3, 0], [4, -2, 4, 5, 4, -2, 7, 9], [6, -2, 4, 6, 8, -2, 6, 4], [5, 7, 8, 7, 5, 3, 5, 7], [6, -2, 4, 1, 4, -2, -2, -1]],
    },
  };

  let cur = null, step = 0, nextT = 0, trackGain = null;

  function deg(trk, d) {
    const n = trk.scale.length;
    return trk.root + trk.scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
  }

  function scheduleStep(trk, s, t) {
    const spb = trk.beats * trk.sub;
    const sb = s % spb;
    const bar = Math.floor(s / spb) % trk.chords.length;
    const [cr, ct] = trk.chords[bar];
    const stepDur = 60 / trk.bpm / trk.sub;
    const bus = trackGain;
    const third = ct === "M" ? 4 : 3;
    // melody
    const mel = trk.melody[bar];
    const v = mel[sb];
    if (v !== undefined && v >= 0) {
      let len = 1;
      while (mel[sb + len] === -2) len++;
      accordion(bus, mtof(deg(trk, v) + 12), t, len * stepDur * 0.95, 0.11);
      if (trk.bells && sb === 0) bell(bus, mtof(deg(trk, v) + 24), t, 0.05);
    }
    const rootN = trk.root + cr;
    const stab = (vol) => [0, third, 7].forEach((i) => tone(bus, "sawtooth", mtof(rootN + 12 + i), t, stepDur * 0.7, vol, { lp: 1400, a: 0.004 }));
    const bassN = (n, d) => tone(bus, "triangle", mtof(n), t, stepDur * d, 0.22, { a: 0.008 });
    if (trk.bass === "waltz") {
      if (sb === 0) bassN(rootN - 12, 1.8);
      if (sb === 2 || sb === 4) stab(0.035);
      if (trk.bells && (sb === 1 || sb === 3 || sb === 5)) bell(bus, mtof(rootN + 24 + [0, third, 7][(sb - 1) / 2]), t, 0.022);
    } else if (trk.bass === "polka") {
      if (sb === 0) bassN(rootN - 12, 1.4);
      if (sb === 2) bassN(rootN - 5, 1.4);
      if (sb === 1 || sb === 3) stab(0.04);
    } else {
      if (sb % 2 === 0) bassN(rootN - 12, 1.2);
      if (trk.drums === "party" ? sb % 4 === 3 : sb === 3 || sb === 7) stab(0.035);
    }
    // drums
    const d = trk.drums;
    if (d === "waltz") { if (sb === 0) kick(bus, t, 0.22); if (sb === 2 || sb === 4) hat(bus, t, 0.05); }
    else if (d === "polka") { if (sb % 2 === 0) kick(bus, t, 0.24); else snare(bus, t, 0.08); hat(bus, t + stepDur / 2, 0.03); }
    else if (d === "drive") { if (sb === 0 || sb === 4) kick(bus, t, 0.3); if (sb === 2 || sb === 6) snare(bus, t, 0.14); if (sb % 2 === 1) hat(bus, t, 0.04); }
    else if (d === "party") { if (sb % 2 === 0) kick(bus, t, 0.26); if (sb === 2 || sb === 6) snare(bus, t, 0.13); hat(bus, t, 0.035); }
  }

  function scheduler() {
    if (!ctx || !cur || ctx.state !== "running") return;
    const trk = TRACKS[cur];
    const stepDur = 60 / trk.bpm / trk.sub;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.25) {
      scheduleStep(trk, step, nextT);
      nextT += stepDur;
      step++;
    }
  }

  A.playMusic = function (name) {
    if (!ctx || !TRACKS[name] || cur === name) return;
    if (trackGain) {
      const old = trackGain;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 900);
    }
    trackGain = ctx.createGain();
    trackGain.gain.value = 1;
    trackGain.connect(musicBus);
    cur = name; step = 0; nextT = ctx.currentTime + 0.1;
    A.track = name;
  };
  A.stopMusic = function () {
    if (trackGain && ctx) trackGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    cur = null; A.track = null;
  };
  A.pause = () => { if (ctx && ctx.state === "running") ctx.suspend(); };
  A.resume = () => { if (ctx && ctx.state === "suspended") ctx.resume(); };

  // ---------- SFX ----------
  const S = {
    jump: (t, b) => tone(b, "sine", 280, t, 0.16, 0.25, { slide: 620 }),
    djump: (t, b) => tone(b, "sine", 420, t, 0.14, 0.22, { slide: 900 }),
    swing: (t, b) => noise(b, t, 0.12, 0.25, "bandpass", 900, 2600),
    hit: (t, b) => { noise(b, t, 0.1, 0.4, "bandpass", 700); tone(b, "square", 220, t, 0.1, 0.2, { slide: 90 }); },
    hurt: (t, b) => { tone(b, "sawtooth", 300, t, 0.25, 0.3, { slide: 80, lp: 1500 }); noise(b, t, 0.1, 0.25, "lowpass", 900); },
    coin: (t, b) => { tone(b, "square", 988, t, 0.07, 0.14); tone(b, "square", 1319, t + 0.07, 0.18, 0.14); },
    gift: (t, b) => { [660, 880, 1100, 1320].forEach((f, i) => tone(b, "triangle", f, t + i * 0.05, 0.2, 0.2)); },
    gold: (t, b) => { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(b, "triangle", f, t + i * 0.06, 0.28, 0.22)); },
    card: (t, b) => { [523, 659, 784, 1047].forEach((f, i) => tone(b, "sine", f, t + i * 0.07, 0.3, 0.22)); noise(b, t, 0.3, 0.06, "highpass", 6000); },
    bell: (t, b) => { bell(b, 2093, t, 0.3); bell(b, 2637, t + 0.16, 0.3); },
    cast: (t, b) => tone(b, "sawtooth", 200, t, 0.3, 0.2, { slide: 800, lp: 2500 }),
    heal: (t, b) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(b, "sine", f, t + i * 0.06, 0.3, 0.2)),
    stomp: (t, b) => { tone(b, "sine", 140, t, 0.35, 0.5, { slide: 35 }); noise(b, t, 0.3, 0.35, "lowpass", 600); },
    herring: (t, b) => { noise(b, t, 0.2, 0.2, "bandpass", 500, 1800); tone(b, "square", 130, t, 0.2, 0.15, { slide: 260 }); },
    ult: (t, b) => { tone(b, "sawtooth", 100, t, 0.8, 0.35, { slide: 1200, lp: 3000 }); tone(b, "square", 150, t, 0.8, 0.2, { slide: 1800 }); noise(b, t, 0.8, 0.2, "bandpass", 400, 4000); },
    splash: (t, b) => { noise(b, t, 0.5, 0.45, "bandpass", 2500, 300); tone(b, "sine", 400, t, 0.2, 0.2, { slide: 100 }); },
    punish: (t, b) => [392, 370, 349, 330].forEach((f, i) => tone(b, "sawtooth", f, t + i * 0.22, i === 3 ? 0.7 : 0.22, 0.22, { lp: 1200, vib: i === 3 ? 30 : 0 })),
    tick: (t, b) => tone(b, "square", 1500, t, 0.03, 0.2),
    boom: (t, b) => { noise(b, t, 0.7, 0.7, "lowpass", 1200, 80); tone(b, "sine", 120, t, 0.5, 0.6, { slide: 30 }); },
    level: (t, b) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(b, "square", f, t + i * 0.08, 0.2, 0.15, { lp: 3000 })),
    fanfare: (t, b) => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(b, "sawtooth", f, t + i * 0.12, 0.3, 0.17, { lp: 2500 })),
    lose: (t, b) => [330, 311, 294, 277].forEach((f, i) => tone(b, "triangle", f, t + i * 0.25, 0.4, 0.25)),
    boss: (t, b) => { tone(b, "sawtooth", 70, t, 1.2, 0.4, { slide: 40, lp: 600 }); noise(b, t, 1, 0.2, "lowpass", 400); },
    ui: (t, b) => tone(b, "square", 700, t, 0.05, 0.1),
    count: (t, b) => tone(b, "square", 880, t, 0.12, 0.2),
    go: (t, b) => tone(b, "square", 1320, t, 0.4, 0.22),
  };
  const lastSfx = {};
  A.sfx = function (name, vol) {
    if (!ctx || A.muted || A.mute.sfx || !S[name]) return;
    const now = ctx.currentTime;
    if (lastSfx[name] && now - lastSfx[name] < 0.04) return;
    lastSfx[name] = now;
    if (vol && vol < 1) {
      const g = ctx.createGain(); g.gain.value = vol; g.connect(sfxBus);
      S[name](now, g);
    } else S[name](now, sfxBus);
  };

  // ---------- Dutch text-to-speech ----------
  const T = (PG.tts = { enabled: true, voice: null, hasDutch: false, lastAmbient: 0, curPri: -1, endAt: 0, voices: [] });
  function pickVoice() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices() || [];
    T.voices = vs;
    const nl = vs.filter((v) => /^nl([-_]|$)/i.test(v.lang));
    T.voice = nl.find((v) => /nl[-_]NL/i.test(v.lang)) || nl[0] || null;
    T.hasDutch = !!T.voice;
  }
  if (window.speechSynthesis) {
    pickVoice();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", pickVoice);
  }
  // pri: 0 ambient (may be skipped), 1 normal, 2 important (interrupts)
  T.speak = function (text, who, pri) {
    if (!T.enabled || A.muted || A.mute.voice || !window.speechSynthesis) return false;
    pri = pri === undefined ? 1 : pri;
    const now = performance.now();
    const busy = now < T.endAt;
    if (pri === 0 && (busy || now - T.lastAmbient < 4500)) return false;
    if (busy && pri < T.curPri) return false;
    if (pri === 0) T.lastAmbient = now;
    try {
      if (busy) speechSynthesis.cancel();
      const clean = String(text).replace(/[!?]{2,}/g, "!").replace(/IK BEN/g, "Ik ben").replace(/KONING/g, "koning").replace(/GRACHT/g, "gracht");
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "nl-NL";
      if (T.voice) u.voice = T.voice;
      const vp = PG.VOICES[who] || PG.VOICES.hero;
      u.pitch = vp.pitch;
      u.rate = vp.rate;
      u.volume = Math.max(0, Math.min(1, A.vol.voice));
      speechSynthesis.speak(u);
      T.curPri = pri;
      T.endAt = now + 600 + clean.length * 75 / vp.rate;
      u.onend = () => { T.endAt = 0; T.curPri = -1; };
      return true;
    } catch (e) {
      return false;
    }
  };
  T.stop = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} T.endAt = 0; };

  // pick a phrase for a category respecting the spice setting; show caption + speak + log to Woordenboek
  PG.say = function (cat, who, opts) {
    opts = opts || {};
    const list = PG.PHRASES[cat];
    if (!list) return null;
    const spicy = PG.settings && PG.settings.spicy;
    const pool = list.filter((p) => spicy || !p[2]);
    const p = PG.pick(pool.length ? pool : list);
    return PG.sayPhrase(p, who, opts);
  };
  PG.sayPhrase = function (p, who, opts) {
    opts = opts || {};
    const nm = opts.name || "";
    const nl = p[0].replace("{name}", nm), en = p[1].replace("{name}", nm);
    if (PG.save && PG.save.codex && !opts.noCodex && !p[0].includes("{name}")) {
      if (!PG.save.codex[nl]) { PG.save.codex[nl] = { en, spicy: !!p[2] }; if (PG.ui && PG.ui.toast) PG.ui.toast("Woordenboek: " + nl); }
    }
    const spoken = T.speak(nl, who, opts.pri === undefined ? 1 : opts.pri);
    if (!opts.silent && PG.ui && PG.ui.caption && (spoken || opts.force || opts.pri !== 0)) PG.ui.caption(nl, en, who, opts.big);
    return { nl, en, spoken };
  };
})();
