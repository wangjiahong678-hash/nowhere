// Original scores for the Nowhere desktop. Times are written in beats, pitches in MIDI.
(() => {
  const panel = document.querySelector('#player');
  const toggle = document.querySelector('#player-toggle');
  const listen = document.querySelector('#listen');
  const volume = document.querySelector('#volume');
  const title = panel.querySelector('.display span');
  const elapsed = document.querySelector('#elapsed');
  const meter = document.querySelector('.meters');
  const status = document.querySelector('#audio-status');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;

  // Each harmonic has its own loudness and decay, so the piano loses its bright
  // attack early and the celesta keeps a faint, slightly inharmonic after-ring.
  const voices = {
    summer: {attack:.035, partials:[[1,1,1]]},
    keys:   {attack:.028, partials:[[1,1,1],[2,.31,.52],[4.01,.17,.20]]},
    bass:   {attack:.045, partials:[[1,1,1],[2,.22,.45]]},
    pluck:  {attack:.008, partials:[[1,1,1],[2,.48,.48],[3,.26,.31],[5,.12,.18]]},
    glass:  {attack:.012, partials:[[1,1,1],[2.004,.25,.76],[2.76,.13,.31],[4.18,.12,.19]]},
    felt:   {attack:.12, partials:[[1,1,1],[2,.12,.45]]}
  };
  function score(title, secondsPerBeat, beats, echo, write) {
    const events = [];
    write((beat,pitch,length,voice,level,pan=0) => {
      events.push({beat,pitch,length,voice,level,pan});
    });
    events.sort((a,b) => a.beat-b.beat);
    return {title, secondsPerBeat, beats, echo, events};
  }

  const scores = {
    sunny:score('Distant Summer',.62,16,0, note => {
      [62,69,73,76,71,69,66,64,62,66,69,74,73,69,64,61].forEach((pitch,i) =>
        note(i,pitch,2.5,'summer',.11));
    }),
    cloudy:score('低云电台',60/68,32,.08, note => {
      // Open ninths voiced over a descending bass; alternate phrases breathe.
      const chords = [[60,64,67,71],[59,62,66,69],[57,60,64,67],[55,60,62,66],
                      [57,60,64,67],[55,59,62,64],[54,57,62,64],[55,60,62,67]];
      const bass = [48,47,45,43,41,40,38,43];
      const answers = [76,74,71,null,72,71,69,67];
      chords.forEach((chord,bar) => {
        const at = bar*4;
        note(at,bass[bar],4.4,'bass',.15,-.12);
        chord.forEach((pitch,i) => note(at+.10+i*.055,pitch,3.6-i*.13,'keys',.065+i*.008,-.24+i*.14));
        if (answers[bar] !== null) note(at+(bar%2 ? 2.65 : 2.05),answers[bar],2.65,'keys',.087,.18);
      });
    }),
    rain:score('檐下回声',60/89,32,.16, note => {
      // The short repeating pickup alternates sides like rain off a metal sill.
      const shapes = [[57,64,67,71],[55,62,66,69],[53,60,64,67],[52,59,62,67],
                      [53,60,64,69],[55,62,67,71],[52,59,62,68],[52,59,64,68]];
      const roots = [45,43,41,40,41,43,40,40];
      shapes.forEach((chord,bar) => {
        const at = bar*4;
        note(at,roots[bar],2.1,'bass',.18,-.09);
        note(at+2.5,roots[bar]+7,1.25,'bass',.092,-.09);
        const rhythm = bar%2 ? [[.5,1],[1.25,2],[2.5,1],[3.25,3]] : [[.25,0],[1,2],[1.75,1],[2.75,3],[3.5,2]];
        rhythm.forEach(([beat,tone],i) => note(at+beat,chord[tone],.85,'pluck',i===0?.13:.095,i%2?.27:-.24));
        if ([1,3,6].includes(bar)) note(at+1.75,chord[2]+12,1.45,'keys',.057,.14);
      });
    }),
    snow:score('雪地来信',60/58,24,.22, note => {
      // Eight slow bars in three. Phrases answer across the stereo field, with
      // clear rests between the glockenspiel and its occasional lower octave.
      [[0,76],[1.5,81],[3,83],[5,78],[7.5,76],[9,73],[12,78],[13,81],
       [16,85],[18,83],[19.5,78],[22,76]].forEach(([beat,pitch],i) =>
        note(beat,pitch,2.45,'glass',i%3===0?.116:.087,i%2?.32:-.28));
      [[0,52,59],[6,50,57],[12,54,61],[18,47,54]].forEach(([beat,low,high]) => {
        note(beat+.16,low,4.2,'felt',.106,-.08);
        note(beat+1.12,high,3.75,'felt',.063,.13);
      });
    })
  };

  let weather = Object.hasOwn(scores,document.documentElement.dataset.weather)
    ? document.documentElement.dataset.weather : 'sunny';
  let context, master, analyser, transport, interval, sleepTimer;
  let wanted = false, offset = 0, request = 0;
  const bins = new Uint8Array(128);
  for (let i=0;i<8;i++) meter.append(document.createElement('i'));

  function paint() {
    const name = scores[weather].title;
    title.textContent = name;
    listen.textContent = wanted ? 'Ⅱ 暂停' : '▶ 播放';
    listen.setAttribute('aria-label',(wanted ? '暂停' : '播放')+'《'+name+'》');
    listen.setAttribute('aria-pressed',String(wanted));
    toggle.textContent = wanted ? '♫ 播放中' : '♫ 播放器';
    toggle.title = (wanted ? '正在播放' : '天气配乐')+' · '+name;
    panel.classList.toggle('playing',Boolean(transport));
    panel.querySelector('.bar strong').textContent = wanted ? 'Now Playing…' : '桌面音乐';
  }
  function showPlayer(show) {
    panel.hidden = !show;
    toggle.setAttribute('aria-expanded',String(show));
  }
  toggle.onclick = () => showPlayer(panel.hidden);
  document.querySelector('#player-hide').onclick = () => {showPlayer(false);toggle.focus()};
  showPlayer(matchMedia('(min-width:1100px) and (min-height:600px)').matches);

  function createEngine() {
    context = new AudioEngine();
    master = context.createGain();
    master.gain.value = volume.valueAsNumber / 100;
    analyser = context.createAnalyser(); analyser.fftSize = 256;
    master.connect(analyser); analyser.connect(context.destination);
  }

  function tone(track,event,time) {
    const voice = voices[event.voice];
    const duration = event.length * track.piece.secondsPerBeat;
    const hz = 440 * 2 ** ((event.pitch-69)/12);
    const pan = context.createStereoPanner();
    pan.pan.value = event.pan;
    pan.connect(track.input);
    let parts = voice.partials.length;
    for (const [multiple,strength,decay] of voice.partials) {
      const osc = context.createOscillator(), env = context.createGain();
      osc.frequency.value = hz*multiple;
      const end = time+Math.max(voice.attack+.02,duration*decay);
      env.gain.setValueAtTime(.00001,time);
      env.gain.linearRampToValueAtTime(event.level*strength,time+voice.attack);
      env.gain.exponentialRampToValueAtTime(.00001,end);
      osc.connect(env);env.connect(pan);
      osc.onended = () => {osc.disconnect();env.disconnect();if(--parts===0)pan.disconnect()};
      osc.start(time);osc.stop(end+.012);
    }
  }

  function stopTrack(fade) {
    if (!transport) return;
    const track = transport;
    transport = null;
    clearInterval(interval);
    const now = context.currentTime;
    offset = Math.max(0,now-track.origin);
    track.output.gain.cancelScheduledValues(now);
    track.output.gain.setTargetAtTime(0,now,fade/4);
    // Play out the short fade, then isolate any notes already in the lookahead.
    setTimeout(() => {track.input.disconnect();track.output.disconnect();
      for(const node of track.echoNodes)node.disconnect();
    },fade*1000+30);
  }

  function pulse() {
    const track = transport;
    if (!track) return;
    const piece = track.piece, now = context.currentTime, cycle = piece.secondsPerBeat*piece.beats;
    // Schedule in audio time; a late browser timer skips missed music instead of catching up in a burst.
    if (now-track.origin > (track.loop+1)*cycle) {
      track.loop = Math.floor((now-track.origin)/cycle);track.index = 0;
    }
    while (true) {
      const ev = piece.events[track.index];
      const at = track.origin+track.loop*cycle+ev.beat*piece.secondsPerBeat;
      if(at>now+.19)break;
      if(at>=now-.025)tone(track,ev,Math.max(at,now+.002));
      if(++track.index===piece.events.length){track.index=0;track.loop++}
    }
    const seconds = Math.floor(Math.max(0,now-track.origin));
    const clock = String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    if(elapsed.textContent!==clock)elapsed.textContent=clock;
    if(panel.hidden||document.hidden||document.documentElement.dataset.motion==='off')return;
    analyser.getByteFrequencyData(bins);
    const edges = [1,2,3,5,8,12,20,34,65];
    [...meter.children].forEach((bar,i) => {
      let peak = 0;
      for(let b=edges[i];b<edges[i+1];b++)peak=Math.max(peak,bins[b]);
      bar.style.setProperty('--level',String(.14+.86*peak/255));
    });
  }

  function startTrack() {
    const piece = scores[weather];
    const input = context.createGain(),output = context.createGain(),echoNodes = [];
    input.connect(output);output.connect(master);
    const now = context.currentTime;
    output.gain.setValueAtTime(0,now);output.gain.linearRampToValueAtTime(1,now+.22);
    if(piece.echo){
      const delay = context.createDelay(),level = context.createGain();
      delay.delayTime.value = Math.min(.48,piece.secondsPerBeat*(weather==='rain'?.5:.38));
      level.gain.value = piece.echo;
      input.connect(delay);delay.connect(level);level.connect(output);echoNodes.push(delay,level);
    }
    transport={piece,input,output,echoNodes,origin:now+.035-offset,
      loop:Math.floor(offset/(piece.beats*piece.secondsPerBeat)),index:0};
    pulse();interval=setInterval(pulse,85);
  }
  async function sync() {
    const token = ++request;
    clearTimeout(sleepTimer);
    if(!wanted||document.hidden){
      stopTrack(.09);
      if(context) sleepTimer=setTimeout(()=>{if(token===request)context.suspend().catch(()=>{})},140);
      paint();return;
    }
    try {
      if(!context)createEngine();
      if(context.state!=='running')await context.resume();
      if(token!==request)return;
      if(!transport)startTrack();
      status.textContent='';
    } catch {
      if(token!==request)return;
      stopTrack(.08);wanted=false;
      status.textContent='音乐暂时无法播放，请再试一次。';
    }
    paint();
  }
  listen.onclick = () => {wanted=!wanted;sync()};
  if(!AudioEngine){listen.disabled=true;status.textContent='此浏览器暂不支持音乐播放。'}
  try {
    const saved=JSON.parse(localStorage.getItem('wenjuhai.shore'));
    if(Number.isFinite(saved?.level))volume.value=saved.level;
  }catch{}
  volume.oninput=()=>{
    try{
      const key='wenjuhai.shore';
      localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),level:+volume.value}));
    }catch{}
    if(master)master.gain.setTargetAtTime(volume.valueAsNumber/100,context.currentTime,.025)};
  document.addEventListener('nowhere:weather',e=>{
    const next=e.detail?.weather;
    if(!Object.hasOwn(scores,next)||next===weather)return;
    stopTrack(.34);weather=next;offset=0;elapsed.textContent='00:00';
    sync();
  });
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('sea:shutdown',()=>{
    try{if(wanted)sessionStorage.setItem('sea:return','1')}catch{}
    if(master)master.gain.setTargetAtTime(0,context.currentTime,.12);
  });
  try{
    if(sessionStorage.getItem('sea:boot')==='1'&&AudioEngine){
      sessionStorage.removeItem('sea:boot');
      wanted=true;sync();
      const resume=()=>{if(wanted&&context?.state==='suspended')context.resume().catch(()=>{})};
      document.addEventListener('pointerdown',resume,{once:true});
      document.addEventListener('keydown',resume,{once:true});
    }
  }catch{}
  paint();
})();
