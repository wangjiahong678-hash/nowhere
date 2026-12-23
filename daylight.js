// Local civil time. Hold each scene at its best light, easing through the intervals.
const harborLight = (() => {
  const canvas = document.querySelector('#seaLight');
  const ctx = canvas.getContext('2d');
  const root = document.querySelector('main');
  const modes = ['night','dawn','day','dusk'];
  const windows = [[220,340],[385,575],[950,1125],[1150,1300]];
  const images = new Map();
  const compact=matchMedia('(max-width: 900px)').matches || navigator.connection?.saveData;
  const imagePrefix=compact?'small-':'sky-';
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
  let island;
  function load(i) {
    if(i===4 && island!==root.dataset.island){
      island=root.dataset.island;
      images.delete(4);
    }
    if (!images.has(i)) {
      const img = new Image();
      img.fetchPriority='high';
      img.src = i===4?"isle-"+(root.dataset.island||0)+".webp":imagePrefix+modes[i]+'.webp';
      images.set(i,{img, ready:img.decode().catch(error=>{if(images.get(i)?.img===img)images.delete(i);throw error})});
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

