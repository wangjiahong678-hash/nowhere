// Wind travels down the lace. Pin the top seam and taper displacement before the rail.
(()=>{
  const panel=document.querySelector('#curtain');
  const ctx=panel.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const plate=new Image();
  let frame=0, elapsed=0, previous=0;
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-previous<1000/30)return;
    elapsed+=Math.min(65,now-previous)/1000;
    previous=now;
    const w=panel.width,h=panel.height;
    for(let y=0;y<h;y+=2){
      const v=y/h;
      const phase=elapsed*.89-v*4.2;
      const gust=.52+.33*Math.sin(phase)+.15*Math.sin(phase*1.93+v);
      const hem=Math.max(0,Math.min(1,(v-.8)/.2));
      const lift=v*v*(1-hem*hem*(3-2*hem));
      const dx=w*.069*lift*gust;
      // Stretch each row from the fixed left edge without exposing the original hem.
      ctx.drawImage(plate,0,y,w,2,0,y,w+dx,2);
      ctx.fillStyle='rgba(255,220,191,'+(.032*lift*gust)+')';
      ctx.fillRect(0,y,w,2);
    }
  }
  const dialog=document.querySelector('dialog');
  function sync(){
    cancelAnimationFrame(frame);
    if(reduced.matches)ctx.clearRect(0,0,panel.width,panel.height);
    if(!panel.offsetWidth||dialog.open||document.hidden||reduced.matches||
       document.querySelector('main').classList.contains('paused'))return;
    if(!plate.src)plate.src='harbor.webp';
    if(!plate.naturalWidth)return;
    previous=performance.now();
    frame=requestAnimationFrame(draw);
  }
  plate.onload=()=>{
    panel.width=Math.round(plate.naturalWidth*.26);
    panel.height=plate.naturalHeight;
    sync();
  };
  new MutationObserver(sync).observe(document.querySelector('main'),{attributes:true,attributeFilter:['class']});
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  sync();
})();
