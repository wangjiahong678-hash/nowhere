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
    const mix = [0,0,0,0];
    if (modes.includes(mode)) mix[modes.indexOf(mode)] = 1;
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
  function load(i) {
    if (!images.has(i)) {
      const img = new Image();
      img.fetchPriority='high';
      img.src = imagePrefix+modes[i]+'.webp';
      images.set(i,{img, ready:img.decode().catch(error=>{images.delete(i);throw error})});
    }
    return images.get(i).ready;
  }
  function paint(mix) {
    let total = 0;
    mix.forEach((weight,i)=>{
      if (weight<=0) return;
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
    canvas.lightMix=mix;
    canvas.dispatchEvent(new Event('paint'));
  }
  async function change(mix, instant) {
    const id = ++version;
    cancelAnimationFrame(frame);
    if (previous && mix.every((x,i)=>x===previous[i])) return;
    try { await Promise.all(mix.map((x,i)=>x>0 ? load(i) : null)); }
    catch {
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
      const t = Math.min(1,Math.max(0,(now-begin)/1800));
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
    return modes[mix.indexOf(Math.max(...mix))];
  };
})();

