// Desktop cues and weather use their own mixer. The music player's controls are independent.
const desktopSounds = (() => {
  const cues = {
    open: [440, 590], close: [390, 278], minimize: [494, 330], restore: [330, 494],
    select: [420], tin: [1080, 1667, 2471], power: [220, 440, 660], door: [330, 311], saved: [520, 660, 784],
    sunny: [660, 830], cloudy: [440, 392], rain: [710, 580], snow: [880, 990]
  };
  const weatherMix = {
    cloudy: {kind: 'lowpass', hz: 480, gain: .06},
    rain: {kind: 'bandpass', hz: 1800, gain: .07},
    snow: {kind: 'lowpass', hz: 750, gain: .025}
  };
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let enabled = false, ready = false, muted = false;
  let audio, master, noise, ambient, control;
  let weather = 'sunny';
  try {
    const saved = localStorage.getItem('nowhere.sound.v1');
    enabled = Boolean(AudioEngine) && saved === 'on';
    muted = saved === 'off';
  } catch {}

  function paint() {
    control.disabled = !AudioEngine;
    control.setAttribute('aria-pressed', String(enabled));
    control.textContent = !AudioEngine ? '浏览器不支持音效' : enabled ? '音效：开' : muted ? '音效：关' : '音效：猫叫与开关机';
    control.title = enabled ? '点击关闭猫叫、窗口提示音与天气环境声' : '点击开启全部音效';
  }
  function stopWeather() {
    if (!ambient) return;
    const {source, gain} = ambient;
    ambient = null;
    gain.gain.setTargetAtTime(.00001, audio.currentTime, .045);
    source.stop(audio.currentTime + .24);
  }
  function syncWeather() {
    if (!audio || !ready) return;
    if (ambient?.weather === weather && enabled && !document.hidden) return;
    stopWeather();
    const mix = weatherMix[weather];
    if (!mix || !enabled || document.hidden) return;
    if (!noise) {
      noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i=0; i<samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
    filter.type = mix.kind; filter.frequency.value = mix.hz;
    filter.Q.value = .65;
    gain.gain.setValueAtTime(.00001, audio.currentTime);
    gain.gain.setTargetAtTime(mix.gain, audio.currentTime, .24);
    source.buffer = noise; source.loop = true;
    source.connect(filter); filter.connect(gain); gain.connect(master);
    source.onended = () => {source.disconnect(); filter.disconnect(); gain.disconnect()};
    source.start(); ambient = {weather, source, gain};
  }
  async function unlock(catOnly = false) {
    if ((!catOnly && !enabled) || muted || !AudioEngine || document.hidden) return false;
    if (!audio) {
      audio = new AudioEngine();
      master = audio.createGain(); master.gain.value = .65; master.connect(audio.destination);
    }
    if (audio.state !== 'running') await audio.resume();
    ready = audio.state === 'running';
    if ((!catOnly && !enabled) || muted || document.hidden || !ready) return false;
    syncWeather();
    return true;
  }

  // A rising nasal onset opens into a falling "ow". The three cats have different
  // registers, durations and vocal tract sizes, while sharing the same instrument.
  const catVoices = {
    duskCat:{pitch:389,length:.79,size:.94,gain:.23,curve:[[0,.76],[.10,.88],[.27,1.25],[.39,1.29],[.56,1.21],[.76,.94],[1,.66]]},
    cloudCat:{pitch:584,length:.47,size:1.16,gain:.18,curve:[[0,.89],[.12,1.15],[.4,1.27],[.6,1.18],[.85,1.04],[1,.94]]},
    orange: {pitch:435, length:.70, size:1, gain:.30},
    tuxedo: {pitch:515, length:.52, size:1.14, gain:.26},
    white:  {pitch:615, length:.43, size:1.23, gain:.20}
  };
  let activeCat;
  function stopCat() {
    if (!activeCat) return;
    const {osc, envelope} = activeCat;
    activeCat = null;
    const now = audio.currentTime;
    if (envelope.gain.cancelAndHoldAtTime) envelope.gain.cancelAndHoldAtTime(now);
    else envelope.gain.cancelScheduledValues(now);
    envelope.gain.setTargetAtTime(.0001, now, .008);
    osc.stop(now + .045);
  }
  async function meow(variant) {
    try {
      if (!await unlock(true)) return;
      stopCat();
      const voice = Object.hasOwn(catVoices,variant) ? catVoices[variant] : catVoices.white;
      const t = audio.currentTime, end = t + voice.length;
      const osc = audio.createOscillator(), envelope = audio.createGain();
      osc.type = 'sawtooth';
      function glide(param, scale, points) {
        param.setValueAtTime(points[0][1] * scale, t);
        for (const [beat, value] of points.slice(1)) {
          param.exponentialRampToValueAtTime(value * scale, t + beat * voice.length);
        }
      }
      if(voice.curve){
        const levels=new Float32Array([0,1,.56,.29,.19,.11,.06,.04,.022,.013]);
        osc.setPeriodicWave(audio.createPeriodicWave(new Float32Array(levels.length),levels));
        const vibrato=audio.createOscillator(),depth=audio.createGain();
        depth.gain.value=5;vibrato.frequency.value=8.3;
        vibrato.connect(depth).connect(osc.detune);vibrato.start(t);vibrato.stop(end+.02);
      }
      glide(osc.frequency,voice.pitch*(voice.curve?.length ? .96+.08*Math.random() : 1),voice.curve || [[0,.84],[.13,1.12],[.30,1.38],[.46,1.33],[.69,1.08],[1,.75]]);
      glide(envelope.gain,voice.gain,[[0,.001],[.06,.45],[.16,.94],[.44,1],[.73,.65],[.90,.23],[1,.001]]);
      const formants = [];
      function vowelBand(q, level, curve) {
        const filter = audio.createBiquadFilter(), levelNode = audio.createGain();
        filter.type = 'bandpass'; filter.Q.value = q;
        levelNode.gain.value = level;
        glide(filter.frequency,voice.size,curve);
        osc.connect(filter); filter.connect(levelNode); levelNode.connect(envelope);
        formants.push(filter,levelNode);
      }
      vowelBand(1.5,1,[[0,455],[.21,590],[.49,925],[.77,630],[1,395]]);
      vowelBand(3,.65,[[0,2200],[.19,2580],[.52,1710],[.80,1160],[1,900]]);
      vowelBand(4,.26,[[0,3100],[.38,3350],[1,2430]]);
      envelope.connect(master);
      activeCat = {osc,envelope};
      osc.onended = () => {
        if (activeCat?.osc === osc) activeCat = null;
        osc.disconnect(); envelope.disconnect(); formants.forEach(node => node.disconnect());
      };
      osc.start(t); osc.stop(end+.015);
    } catch { /* Cat animations remain available when audio is unavailable. */ }
  }
  async function play(name, powerCue=false) {
    if ((!enabled && !powerCue) || !cues[name]) return;
    try {
      if (!await unlock(powerCue)) return;
      const t = audio.currentTime;
      cues[name].forEach((frequency, i) => {
        const osc = audio.createOscillator(), gain = audio.createGain();
        const metal = name === 'tin';
        const begin = t + i * (metal ? .002 : .054);
        osc.type = 'sine'; osc.frequency.value = frequency;
        gain.gain.setValueAtTime(.0001, begin);
        gain.gain.linearRampToValueAtTime(metal ? .06/(i+1) : .056, begin + (metal ? .003 : .009));
        gain.gain.exponentialRampToValueAtTime(.0001, begin + .112);
        osc.connect(gain); gain.connect(master);
        osc.onended = () => {osc.disconnect(); gain.disconnect()};
        osc.start(begin); osc.stop(begin + .12);
      });
    } catch { /* Leave all visual controls usable if audio is unavailable. */ }
  }
  function attach(btn) {
    control = btn; paint();
    btn.onclick = () => {
      enabled = !enabled;
      muted = !enabled;
      try { localStorage.setItem('nowhere.sound.v1', enabled ? 'on' : 'off'); } catch {}
      paint();
      if (enabled) play('saved');
      else if (audio) {
        stopCat();
        stopWeather();
        audio.suspend().catch(()=>{});
      }
    };
    const activate = event => {
      if (event.isTrusted && enabled && !ready && event.target !== control) unlock().catch(()=>{});
    };
    document.addEventListener('click', activate, {capture:true});
    document.addEventListener('keydown', activate, {capture:true});
  }
  document.addEventListener('nowhere:weather', event => {
    weather = event.detail?.weather || 'sunny';
    if(event.detail?.userInitiated) play(weather);
    syncWeather();
  });
  document.addEventListener('visibilitychange', syncWeather);
  window.addEventListener('pagehide', stopWeather);
  window.addEventListener('pageshow', syncWeather);
  return {attach, play, meow};
})();
