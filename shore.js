// The clock changes the mix, never the playhead. No sound or audio context before a gesture.
(()=>{
  const lightCanvas=$('#seaLight'), prefs=readStore('shore')||{};
  const names=['月落以前','薄雾初开','向风而行','晚霞来信'];
  const descriptions=['星光下的长音、细浪和远处的虫鸣','轻琴、早起的鸟和潮水','拨弦、海风和远处的海鸥','慢下来的琴声与远航的汽笛'];
  const level=$('#scoreLevel'), air=$('#coastLevel');
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  let live=!!AudioEngine && (prefs.live??!hasUserRadioState);
  let ctx, score, coast, layers, timer, next, tick=0, started=false;
  let mix=lightCanvas.lightMix||[1,0,0,0], shown=-1;
  const gain=(n,out)=>{
    const g=ctx.createGain();g.gain.value=n;g.connect(out);return g;
  };
  function fade(node,value,t=.34){
    node.gain.setTargetAtTime(value,ctx.currentTime,t);
  }
  // Each locally bundled recording is decoded on its first use, including file: previews.
  const clips=new Map();
  let gullAt=0;
  function requestClip(key){
    if(clips.has(key))return;
    const entry={bus:gain(0,coast)};
    clips.set(key,entry);
    const script=document.createElement('script');
    const failed=()=>{
      script.remove();
      entry.bus.disconnect();
      entry.failed=true;
      $('#mixHint').textContent='部分实录未加载，重新开启听海可重试。';
    };
    script.src='field-'+key+'.js';
    script.onerror=failed;
    script.onload=async()=>{
      try {
        const bytes=Uint8Array.from(atob(script.dataset.clip),c=>c.charCodeAt(0));
        script.remove();
        entry.buffer=await ctx.decodeAudioData(bytes.buffer);
        if(key==='gull'){gullAt=ctx.currentTime+1.4;return}
        const loop=ctx.createBufferSource();
        loop.buffer=entry.buffer;loop.loop=true;
        // Exclude MP3 encoder padding at both ends of the crossfaded loop.
        loop.loopStart=1105/32000;
        loop.loopEnd=Math.min(entry.buffer.duration,loop.loopStart+({waves:54,birds:36,crickets:29})[key]);
        if(key==='waves'){
          const meter=ctx.createAnalyser();
          meter.fftSize=2048;
          const points=new Float32Array(meter.fftSize);
          loop.connect(meter);
          lightCanvas.waveLevel=()=>{
            if(ctx.state!=='running'||!+air.value||!(live?started:listening))return .27;
            meter.getFloatTimeDomainData(points);
            let sum=0;
            for(const x of points)sum+=x*x;
            return Math.min(1,Math.sqrt(sum/points.length)*10);
          };
        }
        loop.connect(entry.bus);loop.start(0,loop.loopStart);
      }catch{failed()}
    };
    document.head.append(script);
  }
  function fieldMix(){
    const [night,dawn,day,dusk]=mix;
    const enabled=(live?started:listening)&&!document.hidden&&+air.value>0;
    const season=document.querySelector('main').dataset.season;
    const [bird,chirp,surf]=({spring:[1.1,.65,.95],summer:[.95,1.2,1],autumn:[.55,.45,1.04],winter:[.22,0,1.1]})[season]||[1,1,1];
    const levels={waves:surf*(.72+.29*day+.12*dusk),birds:bird*1.05*dawn,crickets:chirp*.12*night,gull:.21*day};
    for(const [key,value] of Object.entries(levels)){
      if(enabled && value>.008)requestClip(key);
      const clip=clips.get(key);
      if(clip && !clip.failed)fade(clip.bus,value,.7);
    }
  }
  function seabird(){
    const gull=clips.get('gull');
    if(!gull?.buffer || mix[2]<.38 || +air.value===0 || ctx.currentTime<gullAt)return;
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner?.();
    source.buffer=gull.buffer;
    source.playbackRate.value=.94+Math.random()*.10;
    if(pan){
      pan.pan.setValueAtTime(-.4,ctx.currentTime);
      pan.pan.linearRampToValueAtTime(.36,ctx.currentTime+4.5);
      source.connect(pan).connect(gull.bus);
    }else source.connect(gull.bus);
    source.start();
    gullAt=ctx.currentTime+32+Math.random()*44;
  }

  function init(){
    if(ctx||!AudioEngine)return;
    ctx=new AudioEngine();
    score=gain(0,ctx.destination);coast=gain(0,ctx.destination);
    layers=mix.map(x=>gain(x,score));
    const echo=ctx.createDelay(1);echo.delayTime.value=.375;
    score.connect(echo);echo.connect(gain(.16,ctx.destination));echo.connect(gain(.2,echo));
    next=ctx.currentTime+.07;
    updateSky();
  }
  function tone(out,at,hz,length,peak,attack,endHz=hz){
    const osc=ctx.createOscillator(), env=gain(0,out);
    osc.frequency.setValueAtTime(hz,at);
    if(endHz!==hz)osc.frequency.exponentialRampToValueAtTime(endHz,at+length*.8);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(peak,at+attack);
    env.gain.exponentialRampToValueAtTime(.00001,at+length);
    osc.connect(env);osc.start(at);osc.stop(at+length+.02);
    osc.onended=()=>{osc.disconnect();env.disconnect()};
  }
  const harmony=[[38,57,62,66,69,76],[35,54,62,66,71,74],[31,55,59,62,69,71],[33,52,59,62,69,73],
                 [30,54,57,61,69,76],[31,50,59,62,67,74],[28,55,59,62,66,71],[33,52,57,62,64,71]];
  const tune=[4,5,3,4,2,3,4,2,3,5,4,3,2,4,3,1];
  function phrase(n,at){
    const k=n%8,bar=Math.floor(n/8), chord=harmony[bar%8];
    function note(i,index,offset,duration,vol,attack){
      const f=440*2**((chord[index]-69)/12);
      tone(layers[i],at+offset,f,duration,vol,attack);
      if(i!==0)tone(layers[i],at+offset,f*2.001,duration*.58,vol*.21,attack*.55);
      if(i===2)tone(layers[i],at+offset,f*3.003,.38,vol*.12,.006);
    }
    if(live){
      if(k===0)for(let i=0;i<4;i++)note(i,0,0,6.8,.084,.16);
      if(k===0||k===4){
        note(0,k?3:2,0,7.2,.067,1.24);
        note(1,tune[(bar*2+(k?1:0))%16],.04,4.4,.09,.018);
        note(3,k?2:1,0,5.3,.1,.028);
      }
      if(k===2||k===5)note(1,k===2?2:1,0,3.2,.045,.02);
      if(k===1||k===5)note(3,tune[(bar*2+(k===1?0:1))%16],.08,5,.089,.035);
      if(k===3&&bar%2===0)note(0,4,0,5.6,.039,.12);
      if(k!==6&&k!==7)note(2,[1,2,3,4,2,3][k],k%2?.046:0,2.6,.086,.009);
    }
    if(live && mix[3]>.5 && n%88===21 && +air.value>0)callShip();
  }
  function schedule(){seabird();
    if(next<ctx.currentTime)next=ctx.currentTime+.03;
    while(next<ctx.currentTime+.18){phrase(tick++,next);next+=.75}
  }
  function updateSky(){
    mix=lightCanvas.lightMix||mix;
    const index=mix.indexOf(Math.max(...mix));
    if(index!==shown){
      shown=index;$('#airTitle').textContent=names[index];$('#airDesc').textContent=descriptions[index];
      if(live)music.title='随昼夜 · '+names[index];
    }
    if(!ctx)return;
    layers.forEach((bus,i)=>fade(bus,mix[i],.55));
    fieldMix();
  }
  lightCanvas.addEventListener('paint',updateSky);
  document.addEventListener('coastseason',updateSky);
  function save(){writeStore('shore',{live,level:+level.value,air:+air.value})}
  function volumes(){
    const m=+level.value/100,a=+air.value/100;
    tide.volume=m;tide.muted=!m;horn.volume=a*.55;horn.muted=!a;
    for(const s of [level,air])s.nextElementSibling.textContent=s.value+'%';
    if(ctx){fieldMix();fade(score,live?m:0,.05);fade(coast,a,.08)}
  }
  function sync(){
    const active=live?started:listening;
    $('#livePanel').hidden=!live;$('#songsPanel').hidden=live;
    $('#liveMode').setAttribute('aria-pressed',String(live));
    $('#songsMode').setAttribute('aria-pressed',String(!live));
    $('#radio').classList.toggle('playing',active);
    $('#airPlay').textContent=started?'暂停':'开始听海';
    music.setAttribute('aria-pressed',String(active));
    $('#music b').textContent=active?'静音':'听海';
    if(live)music.title='随昼夜 · '+names[shown];
    clearInterval(timer);
    if(!active||document.hidden){
      if(ctx && ctx.state!=='closed')ctx.suspend().catch(()=>{});
      horn.pause();return;
    }
    for(const [k,v] of clips)if(v.failed)clips.delete(k);
    init();volumes();
    if(ctx){
      ctx.resume().catch(()=>{$('#mixHint').textContent='浏览器暂停了声音，请重新点播放。'});
      schedule();timer=setInterval(schedule,130);
    }
  }
  // A queued audio pause event can arrive after the live channel has reopened.
  const songDisplay=displaySong;
  displaySong=()=>{if(!live)songDisplay()};
  const toggleSong=music.onclick;
  music.onclick=()=>{
    if(live){started=!started;sync()}
    else toggleSong();
  };
  $('#airPlay').onclick=()=>music.click();
  const radioState=onSoundState;
  onSoundState=active=>{radioState(active);sync()};
  function switchMode(useLive){
    if(live===useLive)return;
    const playing=live?started:listening;
    if(listening)toggleSong();
    started=false;live=useLive;
    displaySong();sync();save();
    if(playing)music.click();
  }
  $('#liveMode').disabled=!AudioEngine;
  $('#liveMode').onclick=()=>switchMode(true);
  $('#songsMode').onclick=()=>switchMode(false);
  if(Number.isFinite(prefs.level))level.value=prefs.level;
  if(Number.isFinite(prefs.air))air.value=prefs.air;
  for(const s of [level,air])s.oninput=()=>{volumes();save()};
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{started=false;sync()});
  window.addEventListener('pageshow',sync);
  updateSky();volumes();sync();
})();

