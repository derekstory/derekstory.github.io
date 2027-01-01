// Yoribane • music transport and interactive sword foley
(() => {
  'use strict';
  // The four starting warriors share tempos. Sora has faster charts.
  const tracks = [
    { id: 'maple', bpm: 96 },
    { id: 'bamboo', bpm: 108 },
    { id: 'lantern', bpm: 120 },
    { id: 'frost', bpm: 132 },
    { id: 'battle', bpm: 140 },
    { id: 'throne', bpm: 152 }
  ];
  const campaigns = [
    tracks,
    ...['yuki', 'daigo', 'aya'].map(hero =>
      tracks.map(({ bpm }, level) => ({ id: hero + (level + 1), bpm }))
    ),
    [156, 162, 168, 174, 180, 188].map((bpm, level) => ({ id: 'sora' + (level + 1), bpm }))
  ];
  const base = window.embeddedArt ? null : document.currentScript?.src || location.href;
  const requests = new Map();
  const mix = { music: .72, sfx: .85, muted: false };
  const clips = new Map();
  const recent = new Map();
  let ctx, master, music, effects, wind, current, pending;
  let scene = 'menu', track = tracks[0], prepared = null;
  let epoch = 0, parked = 0, latency = 0, audioClock = false;
  let lastTick = 0, lastAdvance = 0, fading = false;
  let checkBus;
  const outputDelay=()=>Math.min(.24, (ctx.outputLatency || 0) + (ctx.baseLatency || 0) + .006);
  function fadeStage(seconds) {
    // Leave the transport running until the last frame of the exit shot.
    fading = true;
    if (current && ctx) {
      const vol = current.volume.gain;
      const start = ctx.currentTime;
      const level = vol.value;
      vol.cancelScheduledValues(start);
      vol.setValueAtTime(level, start);
      vol.linearRampToValueAtTime(0, start + seconds);
    }
  }

  // Use the hardware clock for both combat and music. The wall clock keeps
  // the game playable on browsers where audio isn't available or permitted.
  function now() {
    return audioClock ? ctx.currentTime : performance.now() / 1000;
  }
  function seconds() {
    return scene === 'battle' ? Math.max(parked, now() - epoch) : parked;
  }
  function beat() {
    return seconds() * track.bpm / 60;
  }
  function syncClock() {
    // Some drivers report "running" while the device is still opening.
    // Stay on wall time until samples are flowing, then join at that beat.
    const wall = performance.now();
    if (ctx.currentTime !== lastTick) {
      lastTick = ctx.currentTime;
      lastAdvance = wall;
    }
    const running = ctx.state === 'running' && lastTick > 0 && wall - lastAdvance < 140;
    if (running === audioClock) return;
    const elapsed = seconds();
    audioClock = running;
    // Account for hardware buffering and the compressor's 6 ms lookahead.
    latency = running ? outputDelay() : 0;
    epoch = now() - elapsed;
    if (running) {
      playMusic(true);
      if (pending && wall - pending.time < 300) play(pending.name, pending.variant);
      pending = null;
    }
  }
  function changeScene(next, level, hero) {
    if (scene === next && (next !== 'battle' || level === undefined)) return;
    fading = false;
    if (next === 'pause') parked = seconds();
    if (next === 'battle') {
      if (scene !== 'pause' || level !== undefined) {
        parked = 0;
        prepare(level, hero);
        track = prepared;
      }
      epoch = now() + latency - parked;
    }
    const restart = next === 'battle' && scene === next;
    if (scene === 'ascension') {
      const fanfare = clips.get('ascension');
      if (fanfare) fanfare.buffer = null;
    }
    scene = next;
    if (next === 'ascension') {
      requestClip('ascension');
      const fanfare = clips.get('ascension');
      if (ctx && fanfare) decode(fanfare);
    }
    playMusic(restart);
  }

  function gain(output, value = 1) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }
  function ramp(node, value, time = .025) {
    node.gain.setTargetAtTime(value, ctx.currentTime, time);
  }
  function applyMix() {
    if (!ctx) return;
    ramp(master, mix.muted || document.hidden ? 0 : .92);
    ramp(music, checkBus ? 0 : mix.music);
    ramp(effects, mix.sfx);
  }
  function set(options) {
    for (const key of ['music', 'sfx']) {
      if (Number.isFinite(options[key])) mix[key] = Math.max(0, Math.min(1, options[key]));
    }
    if ('muted' in options) mix.muted = !!options.muted;
    applyMix();
  }

  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ctx = new Audio({ latencyHint: 'interactive' });
      } catch { return; }
      const limiter = ctx.createDynamicsCompressor();
      Object.entries({ threshold: -7, knee: 6, ratio: 9, attack: .003, release: .14 })
        .forEach(([key, value]) => { limiter[key].value = value; });
      limiter.connect(ctx.destination);
      master = gain(limiter, 0);
      music = gain(master, mix.music);
      effects = gain(master, mix.sfx);
      wind = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = wind.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      ctx.onstatechange = syncClock;
      syncClock();
      setInterval(syncClock, 60);
      applyMix();
      clips.forEach(decode);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  // MP3s arrive via classic scripts so the game works from file:// without
  // a server, CORS permissions, networking, or a persistent audio element.
  function requestClip(id) {
    if (window.embeddedArt || clips.has(id) || requests.has(id)) return;
    const script = document.createElement('script');
    script.src = new URL('assets/audio/' + id + '.js', base).href;
    requests.set(id, new Promise(resolve => {
      script.onload = script.onerror = () => {
        requests.delete(id);
        resolve(clips.get(id));
      };
    }));
    document.head.appendChild(script);
  }
  function load(id, duration, base64) {
    const clip = { id, duration, base64 };
    clips.set(id, clip);
    if (ctx) decode(clip);
  }
  // Keep the menu and steel plus one chapter in decoded memory. The
  // smaller compressed sources stay available to restart or revisit a stage.
  async function prepare(level, hero = 0) {
    const campaign = campaigns[hero] || tracks;
    const next = campaign[level] || campaign[0];
    if (next !== prepared) {
      const old = clips.get(prepared?.id);
      if (old) old.buffer = null;
      prepared = next;
    }
    requestClip(next.id);
    // The map prefetches; battle entry waits on the same transfer and decode.
    if (!ctx || mix.muted || !mix.music) return true;
    const clip = clips.get(next.id) || await requests.get(next.id);
    if (!clip) return false;
    await decode(clip);
    return !!clip.buffer;
  }
  function wanted(clip) {
    return clip.id === 'menu' || clip.id === 'steel' || clip.id === prepared?.id ||
      (scene === 'ascension' && clip.id === 'ascension');
  }
  function decode(clip) {
    if (clip.buffer || !wanted(clip)) return;
    return clip.decoding ??= decodeClip(clip).finally(() => { clip.decoding = null; });
  }
  async function decodeClip(clip) {
    try {
      const binary = atob(clip.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
      const buffer = await ctx.decodeAudioData(bytes.buffer);
      if (!wanted(clip)) return;
      clip.buffer = buffer;
      if (!clip.duration) return;
      // Each loop has 250 ms of matching material on both sides. Crossfade
      // the decoded boundary to smooth over codec padding and resampling.
      const frames = Math.round(clip.duration * buffer.sampleRate);
      const first = Math.round((buffer.length - frames) / 2);
      const blend = clip.id === 'ascension' ? 0 : Math.round(.025 * buffer.sampleRate);
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const data = buffer.getChannelData(c);
        for (let j = 1; j <= blend; j++) {
          const p = first + frames - j;
          data[p] += (data[first - j] - data[p]) * (1 - j / blend);
        }
      }
      clip.first = first / buffer.sampleRate;
      clip.span = frames / buffer.sampleRate;
      playMusic();
    } catch {
      console.warn('Could not decode audio clip', clip.id);
    }
  }
  function playMusic(realign = false) {
    if (!audioClock) return;
    const fanfare = scene === 'ascension';
    const id = scene === 'pause' ? null : scene === 'battle' ? track.id : fanfare ? 'ascension' : 'menu';
    const level = fading ? 0 : scene === 'story' ? .26 : scene === 'over' ? .36 : fanfare ? .68 : id === 'menu' ? .72 : .52;
    if (current) {
      if (current.id === id && (!realign || fanfare)) {
        ramp(current.volume, level, .2);
        return;
      }
      const fade = scene === 'pause' || realign ? .012 : fanfare ? .036 : .11;
      ramp(current.volume, 0, fade);
      current.node.stop(ctx.currentTime + fade * 6);
      current = null;
    }
    const clip = clips.get(id);
    if (!clip?.buffer) return;
    const node = ctx.createBufferSource();
    node.buffer = clip.buffer;
    node.loop = !fanfare;
    node.loopStart = clip.first;
    node.loopEnd = clip.first + clip.span;
    node.playbackRate.value = clip.span / clip.duration;
    const volume = gain(music, 0);
    node.connect(volume);
    node.onended = () => volume.disconnect();
    const offset = scene === 'battle' ? Math.max(0, now() + latency - epoch) % clip.duration : 0;
    node.start(ctx.currentTime, clip.first + offset * node.playbackRate.value);
    ramp(volume, level, scene === 'battle' || fanfare ? .006 : scene === 'story' ? .85 : .23);
    current = { id, node, volume };
  }

  // Shared steel recording. Times are in seconds, with pre-roll for each attack.
  const slices = {
    draw: [.276, .77], light: [2.176, .47], cut: [4.012, .39],
    clang: [6.022, .69], crush: [8.012, 1.97]
  };
  function sample(name, rate, level, delay = 0) {
    const buffer = clips.get('steel')?.buffer;
    if (!buffer) return;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = rate;
    node.connect(gain(effects, level));
    node.start(ctx.currentTime + delay, ...slices[name]);
  }
  function shape(output, level, at, duration, attack) {
    const volume = gain(output, 0);
    const v = volume.gain;
    v.setValueAtTime(0, at);
    v.linearRampToValueAtTime(level, at + attack);
    v.exponentialRampToValueAtTime(.0001, at + duration);
    return volume;
  }
  // Schedule every test bell on the audio clock. Animation frame delays
  // must not move the sound that the player is trying to measure.
  function startCheck({count,period}) {
    if (!ctx || mix.muted) return null;
    stopCheck();
    checkBus=gain(master,.58);
    applyMix();
    latency=outputDelay();
    const start=ctx.currentTime+.65;
    for(let i=0;i<count;i++){
      const at=start+i*period/1000;
      for(const [hz,level,length] of [[830,.46,.17],[1710,.17,.08]]){
        const note=ctx.createOscillator();
        note.frequency.value=hz;
        note.connect(shape(checkBus,level,at,length,.002));
        note.start(at);
        note.stop(at+length+.01);
      }
    }
    return ()=>1000*(ctx.currentTime-start-latency);
  }
  function stopCheck(){
    if(!checkBus)return;
    checkBus.disconnect();
    checkBus=null;
    applyMix();
  }
  function tone(hz, end, duration, level, delay = 0, type = 'sine') {
    const at = ctx.currentTime + delay;
    const node = ctx.createOscillator();
    node.type = type;
    node.frequency.setValueAtTime(hz, at);
    node.frequency.exponentialRampToValueAtTime(end, at + duration * .65);
    node.connect(shape(effects, level, at, duration, .003));
    node.start(at);
    node.stop(at + duration);
  }
  function sweep(hz, end, duration, level, delay = 0, attack = .02, pan = 0) {
    const at = ctx.currentTime + delay;
    const node = ctx.createBufferSource();
    node.buffer = wind;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = .8;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(end, at + duration * .64);
    node.connect(filter);
    let output = effects;
    if (pan && ctx.createStereoPanner) {
      output = ctx.createStereoPanner();
      output.pan.setValueAtTime(-pan, at);
      output.pan.linearRampToValueAtTime(pan, at + duration * .56);
      output.connect(effects);
    }
    filter.connect(shape(output, level, at, duration, Math.min(attack, duration * .6)));
    node.start(at, Math.random() * .4, duration);
  }
  function ring(hz, length, level, delay = 0) {
    // Slightly inharmonic partials give a struck-metal resonance.
    tone(hz, hz * .998, length, level, delay);
    tone(hz * 2.71, hz * 2.706, length * .65, level * .43, delay);
    tone(hz * 4.08, hz * 4.086, length * .37, level * .24, delay);
  }
  function impact(force = 1, delay = 0) {
    tone(145, 42, .3, .38 * force, delay);
    sweep(1600, 240, .19, .44 * force, delay, .004);
  }
  function play(name, variant = 0) {
    if (!ctx || mix.muted || !mix.sfx || document.hidden) return;
    if (!audioClock) {
      pending = { name, variant, time: performance.now() };
      return;
    }
    const t = ctx.currentTime;
    const interval = { hover: .065, step: .095, hit: .042, kill: .075, warning: .11 }[name] || .025;
    if (t - (recent.get(name) ?? -1) < interval) return;
    recent.set(name, t);
    const v = Math.abs(Math.floor(Number(variant) || 0)) % 4;
    const pitch = .945 + Math.random() * .11;
    const side = v % 2 ? .7 : -.7;
    switch (name) {
      case 'hover':
        tone(540, 340, .053, .09, 0, 'triangle');
        sweep(2900, 990, .08, .075, 0, .003);
        break;
      case 'select':
        ring(926, .45, .095);
        tone(215, 98, .14, .22);
        sweep(3000, 6800, .16, .08, 0, .004);
        break;
      case 'back':
        tone(460, 190, .13, .16, 0, 'triangle');
        sweep(1700, 680, .14, .1);
        break;
      case 'start':
        sample('draw', .9, .86);
        sweep(330, 4800, .53, .21, 0, .19);
        ring(1350, .94, .11, .25);
        impact(.9, .25);
        break;
      case 'step':
        sweep(710 * pitch, 160, .108, .17, 0, .01, side * .24);
        tone(105 * pitch, 55, .135, .084);
        break;
      case 'jump':
        // Push off the road, followed by cloth and wind lifting overhead.
        tone(125, 65, .11, .19);
        sweep(260, 3300, .26, .38, 0, .045, side * .4);
        sweep(970, 4900, .31, .23, .064, .071, -side * .5);
        break;
      case 'slide':
        // A close skid on the paving stones under a passing blade.
        sweep(3900, 240, .56, .42, 0, .035, side);
        sweep(650, 92, .43, .32, .02, .07);
        sample('light', 1.3, .39, .09);
        break;
      case 'burst':
        sample('draw', 1.52, .65);
        sweep(140, 6300, .26, .53, 0, .081, -side);
        break;
      case 'shatter':
        impact(1.18);
        sample('crush', 1.39, .64);
        for (let i = 0; i < 6; i++) {
          ring(1230 + Math.random() * 2300, .32, .041, i * .026);
        }
        break;
      case 'quick':
        sample('light', 1.58, .6);
        sweep(590, 4700, .117, .55, 0, .016, side);
        ring(1630, .16, .13);
        break;
      case 'twin':
        sample('clang', 1.31, .48);
        ring(2130, .37, .115);
        break;
      case 'kick':
        sweep(730, 93, .255, .66, 0, .063, -side);
        impact(.85,.085);
        break;
      case 'thrust':
        sample('light', 1.24, .48);
        sweep(4700, 230, .27, .47, .01, .024, -side);
        break;
      case 'land':
        tone(139 * pitch, 49, .23, .25);
        sweep(970, 160, .17, .29, 0, .005, side * .3);
        sweep(2800, 480, .12, .15, .046, .004, -side * .25);
        break;
      case 'slash':
        sample(v % 2 ? 'cut' : 'light', pitch * (.98 + .065 * v), .64);
        sweep(670, 5500, .215, .54, 0, .047, side);
        sweep(1850, 210, .25, .29, .033, .03, side);
        break;
      case 'heavy':
        sample('cut', .76 * pitch, .96);
        sweep(2300, 95, .38, .63, 0, .065, side);
        tone(240, 45, .3, .28, .042, 'triangle');
        break;
      case 'hit':
        sample('crush', 1.21 * pitch, .48);
        impact(.62);
        ring(980 * pitch, .2, .085);
        break;
      case 'kill':
        sample('clang', .72 * pitch, .53);
        sweep(3100, 490, .23, .27, 0, .006);
        tone(95, 36, .43, .24);
        break;
      case 'dash':
        sweep(390, 3600, .29, .48, 0, .082, side);
        sweep(1420, 150, .41, .41, .045, .037, side);
        break;
      case 'parry':
        sample('clang', 1.06 * pitch, .94);
        ring(1333 * pitch, .84, .16);
        ring(1985 * pitch, .49, .09, .03);
        impact(.64);
        break;
      case 'hurt':
        sample('crush', .66, .9);
        sweep(550, 150, .52, .44, .03, .02);
        tone(150, 33, .5, .37, 0, 'triangle');
        break;
      case 'power':
        sweep(520, 5000, .56, .23, 0, .2);
        ring(1110, .91, .13);
        ring(2220, .77, .082, .116);
        break;
      case 'ultimate':
        sample('draw', 1.4, .97);
        sweep(180, 4600, .62, .39, 0, .32);
        ring(760, 1.2, .13);
        for (let i = 0; i < 4; i++) {
          sweep(3800, 215, .23, .56, .24 + i * .087, .018, i % 2 ? .8 : -.8);
        }
        sample('crush', .79, .83, .54);
        ring(1580, 1.22, .095, .55);
        impact(1.38, .54);
        break;
      case 'spark':
        ring(1340 + 170 * variant, .21, .026 + .007 * variant);
        break;
      case 'ignite':
        // A short blade draw and bronze resonance leave the next beat clear.
        sample('draw', 1.42, variant===1?.72:.42);
        sweep(220, 3650, .46, .34, 0, .065, side);
        ring(variant === 2 ? 1160 : 805, 1.05, .125);
        impact(variant===1?.86:.58);
        if(variant%5===0)ring(204,1.52,.19,.07);
        break;
      case 'saved':
      case 'clear':
        // One deep bronze bell with a long, slightly detuned tail.
        ring(name === 'saved' ? 315 : 210, 3.5, .27);
        ring(name === 'saved' ? 317 : 212, 3.8, .18);
        sweep(3600, 460, 1.37, .21, 0, .037);
        break;
      case 'boss':
        sample('crush', .52, .68);
        sweep(130, 380, 1.43, .54, 0, .42);
        tone(104, 45, 1.62, .36, 0, 'triangle');
        tone(108, 47, 1.5, .25, 0, 'triangle');
        break;
      case 'warning':
        ring(760, .19, .14);
        tone(1240, 660, .09, .09);
        break;
      case 'drop': {
        // Two contacts with the ground, one timbre per keepsake.
        const bounce = variant % 2, strength = bounce ? .41 : 1;
        switch (Math.floor(variant / 2)) {
          case 1: // Seashell and pearl
            tone(480, 1050, .14, .14 * strength);
            sweep(1300, 4100, .32, .2 * strength);
            ring(1290, 1.4, .115 * strength, .04);
            break;
          case 2: // Clockwork sparrow
            sample('clang', 1.48, .36 * strength);
            ring(667, 1.2, .12 * strength);
            tone(120, 45, .23, .26 * strength);
            break;
          case 3: // Paper crane and silk
            sweep(4200, 650, .23, .36 * strength, 0, .008, .2);
            sweep(1800, 4800, .19, .16 * strength, .065);
            ring(1120, 1.9, .068 * strength);
            break;
          default:
            ring(bounce ? 925 : 901, bounce ? 1.06 : 2.35, bounce ? .068 : .168);
            ring(bounce ? 1492 : 1471, 1.9, bounce ? .036 : .089);
            tone(116, 59, .13, bounce ? .095 : .25);
        }
        break;
      }
      case 'over':
        sweep(3700, 98, 1.27, .52, 0, .008, .54);
        tone(86, 36, 1.21, .39, .21);
        tone(74, 33, 1.53, .24, .58);
        sample('clang', .48, .59);
        ring(294, 1.85, .21);
        sweep(840, 96, 1.42, .29, .04, .09);
        tone(85, 36, 1.24, .26);
        break;
    }
  }

  window.Sound = { unlock, set, fadeStage, scene: changeScene, beat, get bpm() {return track.bpm}, play, load, prepare, startCheck, stopCheck };
  document.addEventListener('visibilitychange', applyMix);
  requestClip('steel');
  requestClip('menu');
})();
