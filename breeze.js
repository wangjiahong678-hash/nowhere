// Wind travels down the lace. Pin the top seam and taper displacement before the rail.
(()=>{
  const panel=document.querySelector('#curtain');
  const ctx=panel.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const plate=document.querySelector('#seaLight');
  const sea=document.querySelector('#sailing');
  const ship=sea.getContext('2d');
  const main=document.querySelector('main');
  panel.width=Math.round(plate.width*.26);
  panel.height=plate.height;
  // Move the vessel and its reflection together. Only stretch the water beside it.
  function sail(){
    if(main.style.getPropertyValue('--golden')==='1'){
      // Continue the sunset behind the airborne ship using the adjacent sky.
      ship.clearRect(0,0,sea.width,sea.height);
      return;
    }
    const offset=15*Math.cos(elapsed*Math.PI/38)-10;
    const x=736,y=508,h=sea.height;
    ship.clearRect(0,0,sea.width,sea.height);
    ship.drawImage(plate,x,y,73,h,0,0,73+offset,h);
    ship.drawImage(plate,x+73,y,167,h,73+offset,0,167,h);
    ship.drawImage(plate,x+240,y,32,h,240+offset,0,32-offset,h);
  }
  let frame=0, elapsed=0, previous=0;
  let curtainVisible;
  function draw(now,force=false){
    frame=requestAnimationFrame(draw);
    if(!force&&now-previous<(curtainVisible?32:62))return;
    if(!dialog.open&&!main.classList.contains("paused")&&!document.hidden)elapsed+=Math.min(65,now-previous)/1000;
    previous=now;
    sail();
    if(!curtainVisible)return;
    const w=panel.width,h=panel.height;
    ctx.clearRect(0,0,w,h);
    for(let y=0;y<h;y+=2){
      const v=y/h;
      const phase=elapsed*.89-v*4.2;
      const gust=.52+.33*Math.sin(phase)+.15*Math.sin(phase*1.93+v);
      const hem=Math.max(0,Math.min(1,(v-.8)/.2));
      const lift=v*v*(1-hem*hem*(3-2*hem));
      const dx=w*.069*lift*gust;
      // Stretch each row from the fixed left edge without exposing the original hem.
      // Limit the displacement to the lace, reaching zero before open water.
      const end=Math.round(w*(v<.53 ? .84-.65*v : .5+.41*Math.min(1,(v-.53)/.34)));
      const shift=Math.min(dx,(w-end)*.35);
      ctx.drawImage(plate,0,y,end,2,0,y,end+shift,2);
      ctx.drawImage(plate,end,y,w-end,2,end+shift,y,w-end-shift,2);
    }
  }
  const dialog=document.querySelector('dialog');
  function sync(){
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,panel.width,panel.height);
    ship.clearRect(0,0,sea.width,sea.height);
    if(reduced.matches){if(main.style.getPropertyValue('--golden')==='1')sail();return;}if(!main.classList.contains('lit'))return;
    curtainVisible=panel.offsetWidth>0;
    previous=performance.now();
    draw(previous+65);
    if(dialog.open||document.hidden||main.classList.contains('paused'))cancelAnimationFrame(frame);
  }
  plate.addEventListener('paint',()=>{
    if(reduced.matches||dialog.open||main.classList.contains("paused"))sync();
    else if(!reduced.matches){cancelAnimationFrame(frame);draw(performance.now(),true);}
  });
  new MutationObserver(sync).observe(document.querySelector('main'),{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  sync();
})();

