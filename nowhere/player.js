// Nowhere weather soundtrack. Playback is independent of the effects mixer.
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

  // On-demand local scripts also work when the downloaded site is opened offline.
  const scores = {
    sunny: {file:'Nowhere-Summer', title:'未结束的暑假', gain:1},
    cloudy:{file:'Cloudy', title:'无人经过的下午', gain:1.06},
    rain:  {file:'Rain', title:'雨停之前别走', gain:1.06},
    snow:  {file:'Snow', title:'世界静音以后', gain:1.48}
  };
  const playing = new Map(), loading = new Map();
  let weather = Object.hasOwn(scores,document.documentElement.dataset.weather)
    ? document.documentElement.dataset.weather : 'sunny';
  let context, master, analyser, transport, interval, sleepTimer, switchTimer;
  let wanted=false, request=0, closing=false;
  const bins = new Uint8Array(128);
  for (let i=0;i<8;i++) meter.append(document.createElement('i'));

  function paint() {
    const name = scores[wanted&&transport?transport.key:weather].title;
    title.textContent = name;
    listen.textContent = wanted ? 'Ⅱ 暂停' : '▶ 播放';
    listen.setAttribute('aria-label',(wanted ? '暂停' : '播放')+'《'+name+'》');
    listen.setAttribute('aria-pressed',String(wanted));
    toggle.textContent = wanted ? '♫ 播放中' : '♫ 播放器';
    toggle.title = (wanted ? '正在播放' : '天气配乐')+' · '+name;
    panel.classList.toggle('playing',Boolean(wanted&&transport&&!document.hidden));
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
    master.gain.value = 0;
    analyser = context.createAnalyser(); analyser.fftSize = 256;
    master.connect(analyser); analyser.connect(context.destination);
  }

  function loadTrack(key){
    if(playing.has(key))return Promise.resolve(playing.get(key).source.buffer);
    if(loading.has(key))return loading.get(key);
    const ready=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='ost-'+scores[key].file+'.js?v=1';
      script.onerror=()=>{script.remove();reject(new Error('track unavailable'))};
      script.onload=async()=>{
        script.remove();
        try{
          const data=Uint8Array.from(atob(script.dataset.clip),c=>c.charCodeAt(0));
          resolve(await context.decodeAudioData(data.buffer));
        }catch(err){reject(err)}
      };
      document.head.append(script);
    }).finally(()=>loading.delete(key));
    loading.set(key,ready);
    return ready;
  }

  function startTrack(key,buffer){
    const now=context.currentTime;
    let track=playing.get(key);
    if(!track){
      const source=context.createBufferSource(),bus=context.createGain();
      source.buffer=buffer;
      source.loop=true;
      bus.gain.value=0;
      source.connect(bus).connect(master);
      source.start(now);
      track={key,source,bus,origin:now};
      playing.set(key,track);
    }
    if(track!==transport){
      const seconds=transport?2.6:1.1;
      transport=track;
      // Crossfade from the actual gain, even if another transition is underway.
      for(const item of playing.values()){
        const param=item.bus.gain, from=param.value;
        const to=item===track?scores[key].gain:0;
        param.cancelScheduledValues(now);
        param.setValueAtTime(from,now);
        for(let i=1;i<=40;i++){
          const u=i/40, f=u*u*(3-2*u);
          param.linearRampToValueAtTime(Math.sqrt(from*from*(1-f)+to*to*f),now+seconds*u);
        }
        item.releaseAt=item===track?Infinity:now+seconds+.04;
      }
    }
    clearInterval(interval);
    interval=setInterval(pulse,90);
    pulse();
  }
  function pulse(){
    if(!transport)return;
    const now=context.currentTime;
    for(const [key,item] of playing){
      if(now<item.releaseAt)continue;
      item.source.stop();item.source.disconnect();item.bus.disconnect();
      playing.delete(key);
    }
    const seconds=Math.floor(Math.max(0,now-transport.origin)%transport.source.buffer.duration);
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

  async function sync(){
    const token=++request;
    clearTimeout(sleepTimer);
    clearTimeout(switchTimer);
    paint();
    if(!wanted||document.hidden||closing){
      clearInterval(interval);
      status.textContent='';
      if(context){
        master.gain.setTargetAtTime(0,context.currentTime,.023);
        sleepTimer=setTimeout(()=>{
          if(token===request)context.suspend().catch(()=>{});
        },140);
      }
      return;
    }
    try{
      if(!context)createEngine();
      if(context.state!=='running')await context.resume();
      if(token!==request)return;
      master.gain.setTargetAtTime(volume.valueAsNumber/100,context.currentTime,.07);
      const key=weather;
      status.textContent=playing.has(key)?'':'正在加载《'+scores[key].title+'》…';
      const buffer=await loadTrack(key);
      if(token!==request)return;
      startTrack(key,buffer);
      status.textContent='';
    }catch{
      if(token!==request)return;
      status.textContent='暂时无法加载，点播放重试。';
      if(!transport){wanted=false;context?.suspend().catch(()=>{})}
      else status.textContent='新曲加载失败，继续播放上一首。';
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
    weather=next;
    request++;
    clearTimeout(switchTimer);
    if(!wanted||document.hidden){
      elapsed.textContent='00:00';
      sync();return;
    }
    switchTimer=setTimeout(sync,180);
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{closing=true;sync()});
  window.addEventListener('pageshow',e=>{if(e.persisted){closing=false;sync()}});
  document.addEventListener('sea:shutdown',()=>{
    try{if(wanted)sessionStorage.setItem('sea:return','1')}catch{}
    closing=true;request++;clearTimeout(switchTimer);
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
