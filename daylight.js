// Local civil time. Hold each scene at its best light, easing through the intervals.
const harborLight = (() => {
  const canvas = document.querySelector('#seaLight');
  const ctx = canvas.getContext('2d');
  const root = document.querySelector('main');
  const modes = ['night','dawn','day','dusk'];
  const windows = [[220,340],[385,575],[950,1125],[1150,1300]];
  const images = new Map();
  // Portrait shows a crop of a much wider painting. Count the full surface in
  // physical pixels, not the phone's CSS width. Never downgrade a decoded sky.
  function useSmallSky(){
    const connection=navigator.connection;
    if(connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType))return true;
    const rect=canvas.getBoundingClientRect();
    return Math.max(rect.width,rect.height*1672/941)*(window.devicePixelRatio||1)<=1120;
  }
  let compact=useSmallSky();
  let version = 0, frame, previous = null;
  function weights(now, mode) {
    const minutes = now.getHours()*60 + now.getMinutes() + now.getSeconds()/60;
    const mix = [0,0,0,0,0];
    if(mode==="hour")mix[4]=1;
    else if (modes.includes(mode)) mix[modes.indexOf(mode)] = 1;
    else {
      const i = windows.findIndex(([,end]) => minutes < end);
      if (i < 0) mix[0] = 1;
      else {
        const [start,end] = windows[i];
        const t = Math.max(0,(minutes-start)/(end-start));
        const u = t*t*(3-2*t);
        mix[i] = 1-u;
        mix[(i+1)%4] = u;
      }
    }
    return mix;
  }
  async function decodeSky(entry,i,small){
    const img=new Image();
    img.fetchPriority='high';
    const fallback='sky-'+modes[i]+'.webp';
    img.src=i===4?'isle-'+(root.dataset.island||0)+'.webp':
      small?'small-'+modes[i]+'.webp':'sky-'+modes[i]+'.avif';
    try {await img.decode()}
    catch(error){
      if(i===4)throw error;
      img.src=fallback;
      await img.decode();
    }
    entry.img=img;
    entry.small=small;
  }
  let island;
  function load(i) {
    if(i===4 && island!==root.dataset.island){
      island=root.dataset.island;
      images.delete(4);
    }
    if (!images.has(i)) {
      const entry={};
      images.set(i,entry);
      entry.ready=decodeSky(entry,i,compact && i!==4).catch(error=>{
        if(images.get(i)===entry)images.delete(i);
        throw error;
      });
    }
    return images.get(i).ready;
  }
  // Golden light blooms from the sun. The broad, translucent edge is
  // independent of the rectangular pane and retraces its path on exit.
  let veil,brush;
  function crossing(img,u){
    if(!veil){
      veil=document.createElement('canvas');
      veil.width=canvas.width;veil.height=canvas.height;
      brush=veil.getContext('2d');
    }
    const w=canvas.width,h=canvas.height;
    const x=w*.692,y=h*.58, radius=w*(.11+1.18*u);
    const warmth=Math.sin(Math.PI*u);
    brush.globalCompositeOperation='copy';
    brush.drawImage(img,0,0,w,h);
    brush.globalCompositeOperation='destination-in';
    const mist=brush.createRadialGradient(x,y,0,x,y,radius);
    mist.addColorStop(0,'black');mist.addColorStop(.23,'#000f');
    mist.addColorStop(.46,'#000e');mist.addColorStop(.68,'#0008');
    mist.addColorStop(.88,'#0001');mist.addColorStop(1,'transparent');
    brush.fillStyle=mist;brush.fillRect(0,0,w,h);
    ctx.save();
    ctx.globalAlpha=Math.min(1,u*6);ctx.drawImage(veil,0,0);
    ctx.globalAlpha=u*u;ctx.drawImage(img,0,0,w,h);
    ctx.globalCompositeOperation='screen';
    const bloom=ctx.createRadialGradient(x,y,0,x,y,radius*1.28);
    bloom.addColorStop(0,'#ffdc83');bloom.addColorStop(.22,'#ffad55c9');
    bloom.addColorStop(.53,'#ff824c96');bloom.addColorStop(1,'#ff733000');
    ctx.globalAlpha=.68*warmth;ctx.fillStyle=bloom;ctx.fillRect(0,0,w,h);
    ctx.restore();
  }
  // Extend the sky above the portrait crop. Blend colour stops using the
  // same five weights as the painting, including the return from 25:00.
  const skyStops={
    skyTop:[[4,12,26],[43,66,98],[8,49,98],[21,31,62],[167,76,61]],
    skyMid:[[9,22,41],[91,115,146],[22,83,150],[49,58,101],[230,129,82]],
    skyLow:[[3,13,27],[153,175,201],[13,122,213],[90,82,125],[255,176,91]]
  };
  function paint(mix) {
    let total = 0;
    mix.forEach((weight,i)=>{
      if (weight<=0) return;
      if(i===4 && weight<1){crossing(images.get(i).img,weight);return}
      total += weight;
      ctx.globalAlpha = weight/total;
      ctx.drawImage(images.get(i).img,0,0,canvas.width,canvas.height);
    });
    ctx.globalAlpha = 1;
    const daylight = mix[1]*.85+mix[2];
    root.style.setProperty('--sunlight',daylight);
    for(const [key,stops] of Object.entries(skyStops)){
      const rgb=[0,1,2].map(c=>Math.round(mix.reduce((sum,t,i)=>sum+t*stops[i][c],0)));
      root.style.setProperty('--'+key,'rgb('+rgb.join(',')+')');
    }
    root.style.setProperty('--beam',1-mix[2]*.95-mix[1]*.48);
    root.classList.remove('fallback');
    root.classList.add('lit');
    previous = mix;
    root.style.setProperty('--midnight',mix[0]);
    root.style.setProperty('--golden',mix[4]);
    canvas.lightMix=[mix[0],mix[1],mix[2],mix[3]+mix[4]];
    canvas.dispatchEvent(new Event('paint'));
  }
  async function change(mix, instant) {
    const id = ++version;
    cancelAnimationFrame(frame);
    if (previous && mix.every((x,i)=>x===previous[i])) return;
    try { await Promise.all(mix.map((x,i)=>x>0 ? load(i) : null)); }
    catch {
      if(version===id && mix[4]){change([0,0,0,1,0],instant);return;}
      if (!previous && version===id) root.classList.add('fallback');
      return;
    }
    if (version!==id) return;
    const start = previous;
    if (instant || !start || mix.every((x,i)=>Math.abs(x-start[i]) < .01) || matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('paused')) {
      paint(mix);
      return;
    }
    const begin = performance.now();
    function blend(now) {
      const t = Math.min(1,Math.max(0,(now-begin)/(mix[4]!==start[4]?3000:1800)));
      const u = t*t*(3-2*t);
      paint(t===1 ? mix : mix.map((x,i)=>start[i]*(1-u)+x*u));
      if (t<1) frame=requestAnimationFrame(blend);
    }
    frame=requestAnimationFrame(blend);
  }
  // On rotation, keep the old artwork visible while replacing just the
  // small textures. Never restart a transition or change the time setting.
  async function upgradeSky(){
    if(!compact||useSmallSky())return;
    compact=false;
    for(const [i,entry] of images){
      if(i===4)continue;
      try{
        await entry.ready;
        if(!entry.small)continue;
        await decodeSky(entry,i,false);
        if(previous?.[i])paint(previous);
      }catch{/* Keep the already decoded small plate on a network failure. */}
    }
  }
  window.addEventListener('resize',upgradeSky);
  navigator.connection?.addEventListener?.('change',upgradeSky);
  // Start the visible scenes before the album, sound and other interactions initialize.
  let saved;
  try { saved=JSON.parse(localStorage.getItem('wenjuhai.light'))?.[0]; } catch {}
  change(weights(new Date(),saved),true);
  return (now,mode,instant=false)=>{
    const mix = weights(now,mode);
    change(mix,instant);
    if(mode==="hour")return "dusk";
    return modes[mix.indexOf(Math.max(...mix))];
  };
})();

