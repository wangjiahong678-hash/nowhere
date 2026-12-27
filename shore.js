// The clock selects music, while the light mix controls the soundscape. No sound or audio context before a gesture.
(()=>{
  const lightCanvas=$('#seaLight'), prefs=readStore('shore')||{};
  const names=['月落以前','薄雾初开','向风而行','温橘海'];
  const descriptions=['星光压低了琴声，虫鸣从浪与浪之间钻出来。','第一声鸟鸣落在琴键上，潮水也醒了。','海鸥从风里掠过去，琴声落在浪尖上。','一声汽笛，把傍晚拉得很长。'];
  const level=$('#scoreLevel'), air=$('#coastLevel');
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  let live=!!AudioEngine && (prefs.live??!hasUserRadioState);
  let ctx, score, coast, timer, started=false;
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

  // Decode on demand like the field recordings, including offline file previews.
  const themes=['Moonset-Full','First-Mist','Following-Wind','WenJuHai','Hour25'].map(name=>({name}));
  let filter,wet,turnTimer,hour=false,restoreSongs=false,shipAt=0;
  const effects=$('#effectLevel'),hourButton=$('#hourListen');
  const phases=['night','dawn','day','dusk'];
  let current=null,settle;
  function targetTrack(){return themes[hour?4:Math.max(0,shown)]}
  function release(track,delay){
    clearTimeout(track.release);
    track.release=setTimeout(()=>{
      if(track===current||!track.source)return;
      if(track.running)track.source.stop();
      track.source.disconnect();track.bus.disconnect();
      track.source=null;track.bus=null;track.running=false;
    },delay);
  }
  function loadTheme(track){
    if(track.source||track.loading||track.failed)return;
    track.loading=true;
    const script=document.createElement('script');
    const fail=()=>{
      script.remove();track.loading=false;track.failed=true;
      $('#mixHint').textContent='主题曲未能加载，重新开启听海可重试。';
    };
    script.onerror=fail;
    script.onload=async()=>{
      try{
        const bytes=Uint8Array.from(atob(script.dataset.clip),c=>c.charCodeAt(0));
        script.remove();
        const buffer=await ctx.decodeAudioData(bytes.buffer);
        const source=ctx.createBufferSource();
        source.buffer=buffer;source.loop=true;
        track.bus=gain(0,filter);source.connect(track.bus);
        track.source=source;track.loading=false;
        release(track,8000);
        if(track===targetTrack())blend();
      }catch{fail()}
    };
    script.src='ost-'+track.name+'.js?v=1';
    document.head.append(script);
  }
  // Interpolate power from the actual current levels so a second turn can
  // reverse an unfinished fade without restarting either recording.
  function blend(){
    if(!ctx||!live||!started||document.hidden||!+level.value)return;
    const target=targetTrack();
    if(current===target)return;
    if(!target.source){loadTheme(target);return}
    const now=ctx.currentTime;
    const seconds=!current?2.4:hour||current===themes[4]?3:2.6;
    const start=now+(!current && !hour ? .7 : 0);
    if(!target.running){
      target.source.start(start);
      target.running=true;
    }
    current=target;
    for(const track of themes){
      if(!track.running)continue;
      clearTimeout(track.release);
      const param=track.bus.gain,base=param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(base,now);
      param.setValueAtTime(base,start);
      for(let i=1;i<=40;i++){
        const u=i/40,progress=u*u*(3-2*u);
        const power=base*base*(1-progress)+(track===target?progress:0);
        param.linearRampToValueAtTime(Math.sqrt(power),start+seconds*u);
      }
      if(track!==target)release(track,seconds*1000+450);
    }
  }
  function phaseChanged(){
    if(hour)return;
    const index=phases.indexOf(stage.dataset.light);
    if(index<0||index===shown)return;
    shown=index;
    $('#phaseName').textContent=['深夜','清晨','白昼','黄昏'][index]+'  ·  随光而变';
    $('#radio').dataset.sky=phases[index];
    $('#airTitle').textContent=names[index];
    $('#airDesc').textContent=descriptions[index];
    if(live)music.title='随昼夜 · '+names[index];
    clearTimeout(settle);
    settle=setTimeout(blend,220);
  }
  new MutationObserver(phaseChanged).observe(stage,{attributes:true,attributeFilter:['data-light']});
  phaseChanged();
  function init(){
    if(ctx||!AudioEngine)return;
    ctx=new AudioEngine();
    score=gain(0,ctx.destination);coast=gain(0,ctx.destination);
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000;
    filter.Q.value=-3;filter.connect(score);
    const echo=ctx.createDelay(1);echo.delayTime.value=.31;
    wet=gain(0,score);filter.connect(echo);echo.connect(wet);echo.connect(gain(.26,echo));
    shipAt=ctx.currentTime+28;
    updateSky();
  }
  document.addEventListener('sea:turn',e=>{
    if(!ctx||!started||!live)return;
    const depth=e.detail;
    filter.frequency.setTargetAtTime(16000*Math.pow(.055,depth),ctx.currentTime,.12);
    fade(wet,.35*depth,.15);
    if(depth>.6&&+level.value&&!themes[4].source)loadTheme(themes[4]);
    clearTimeout(turnTimer);
    turnTimer=setTimeout(()=>{
      filter.frequency.setTargetAtTime(20000,ctx.currentTime,.55);
      fade(wet,0,.48);
    },550);
  });
  function schedule(){
    if(hour)return;
    seabird();
    if(live&&mix[3]>.5&&ctx.currentTime>shipAt){
      shipAt=ctx.currentTime+60+Math.random()*30;
      callShip();
    }
  }
  function updateSky(){
    mix=lightCanvas.lightMix||mix;
    if(!ctx)return;

    fieldMix();
  }
  lightCanvas.addEventListener('paint',updateSky);
  document.addEventListener('coastseason',updateSky);
  function save(){writeStore('shore',{live,level:+level.value,air:+air.value,effects:+effects.value})}
  let readingIsland=false, onRoad=false;
  document.addEventListener('timeline:active',event=>{onRoad=event.detail;volumes()});
  document.addEventListener('island:play',()=>{readingIsland=true;volumes()});
  document.addEventListener('island:stop',()=>{readingIsland=false;volumes()});
  function volumes(){
    const m=+level.value/100*(readingIsland ? .32 : 1),a=onRoad?0:+air.value/100*(readingIsland ? .14 : 1);
    tide.volume=m;tide.muted=!m;horn.volume=+effects.value/100*.34;horn.muted=!+effects.value||hour||onRoad;
    document.dispatchEvent(new CustomEvent('sea:levels',{detail:{effects:+effects.value/100,air:+air.value/100}}));
    for(const s of [level,air,effects]){s.nextElementSibling.textContent=s.value+'%';s.style.setProperty('--fill',s.value+'%')}
    if(ctx){fieldMix();fade(score,live?m:0,live ? .28 : .055);fade(coast,a*(hour ? .18 : 1),.64);blend()}
  }
  function sync(){
    const active=live?started:listening;
    $('#songDetails').hidden=live;$('#livePanel').hidden=!live;$('#songsPanel').hidden=live;
    $('#liveMode').setAttribute('aria-pressed',String(live));
    $('#songsMode').setAttribute('aria-pressed',String(!live));
    $('#radio').classList.toggle('playing',active);
    $('#airPlay').textContent=started?'暂停':'开始听海';
    music.setAttribute('aria-pressed',String(active));
    $('#music b').textContent=active?'静音':'听海';
    if(live)music.title='随昼夜 · '+names[shown];
    hourButton.textContent=active?'Ⅱ 暂停':'♫ 听海';
    hourButton.setAttribute('aria-pressed',String(active));
    clearInterval(timer);
    if(!active||document.hidden){
      if(ctx && ctx.state!=='closed')ctx.suspend().catch(()=>{});
      horn.pause();return;
    }
    for(const [k,v] of clips)if(v.failed)clips.delete(k);
    for(const track of themes)track.failed=false;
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
    displaySong();sync();if(!hour)save();
    if(!live&&songs.length&&!tide.readyState)tide.preload='metadata';
    if(playing)music.click();
  }
  $('#liveMode').disabled=!AudioEngine;
  $('#liveMode').onclick=()=>switchMode(true);
  $('#songsMode').onclick=()=>switchMode(false);
  hourButton.onclick=()=>music.click();
  document.addEventListener('sea:hour',e=>{
    clearTimeout(settle);hour=e.detail;hourButton.hidden=!hour;
    if(hour){
      restoreSongs=!!AudioEngine&&!live;
      if(restoreSongs)switchMode(true);
    }else if(restoreSongs){restoreSongs=false;switchMode(false)}
    volumes();sync();
  });
  document.addEventListener('sea:boot',()=>{
    try{sessionStorage.setItem('sea:boot',(live?started:listening)?'1':'0')}catch{}
    if(ctx){fade(score,0,.14);fade(coast,0,.19)}
    if(listening){
      const start=performance.now(),initial=tide.volume;
      function lower(){
        const progress=Math.min(1,(performance.now()-start)/530);
        tide.volume=initial*(1-progress);
        if(progress<1)requestAnimationFrame(lower);
        else tide.pause();
      }
      lower();
    }
  });
  if(Number.isFinite(prefs.effects))effects.value=prefs.effects;
  if(Number.isFinite(prefs.level))level.value=prefs.level;
  if(Number.isFinite(prefs.air))air.value=prefs.air;
  for(const s of [level,air,effects])s.oninput=()=>{volumes();save()};
  effects.onchange=()=>desktopSounds.sea('saved');
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{started=false;sync()});
  window.addEventListener('pageshow',sync);
  // A direct listening link is a one-time action, not a startup preference.
  const url=new URL(location.href);
  const radioLink=url.searchParams.get('radio')==='songs';
  const openRadio=radioLink && performance.getEntriesByType('navigation')[0]?.type!=='reload';
  if(radioLink){
    url.searchParams.delete('radio');
    try{history.replaceState(history.state,'',url.href)}catch{}
  }
  if(openRadio)live=false;
  updateSky();volumes();sync();
  if(openRadio)openPage($('#station'),true);
  try{
    if(sessionStorage.getItem('sea:return')==='1'){
      sessionStorage.removeItem('sea:return');
      music.click();
      const resume=()=>{if(started&&ctx?.state==='suspended')ctx.resume().catch(()=>{})};
      document.addEventListener('pointerdown',resume,{once:true});
      document.addEventListener('keydown',resume,{once:true});
    }
  }catch{}
})();

