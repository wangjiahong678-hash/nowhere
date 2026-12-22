// Project crossing wave trains onto the visible sea, from the horizon to the rail.
(()=>{
 const water=document.querySelector('#swell'), brush=water.getContext('2d');
 if(!brush)return;
 const scene=document.querySelector('#seaLight'), main=document.querySelector('main');
 const dialog=document.querySelector('dialog'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const small=matchMedia('(max-width:900px)');
 const TAU=2*Math.PI;
 let seed=68;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const marks=[];
 function scatter(n,center,width,depth,light){
   for(let i=0;i<n;i++){
     const y=rand()**1.45*depth;
     const x=center+(rand()+rand()-1)*width*(.42+y);
     if(x<.205||x>.87||x>.742&&y>.08||x>.615&&y>.42||x>.57&&y>.65||x>.49&&x<.585&&y>.46)continue;
     if(light===0&&x>.602&&x<.795)continue;
     marks.push({x:x*1400,y:y*184,p:TAU*rand(),speed:.62+rand()*.65,
       width:(1.5+rand()*7)*(1+y*2.2),height:.45+1.6*y,light});
   }
 }
 scatter(1180,.441,.47,1,0);
 scatter(230,.693,.047,.41,1);
 scatter(190,.405,.041,.86,2);
 scatter(85,.536,.04,.41,3);
 const swells=Array.from({length:56},()=>({x:324+rand()*482,z:rand(),phase:rand()*TAU,span:18+rand()*61}));
 let pulse=.27;
 function crests(time,strength){
   // Project gently sloping, broken crests; their separation grows toward the viewer.
   const input=scene.waveLevel?.()??(.27+.16*Math.sin(time*.87));
   pulse+=(input-pulse)*(input>pulse ? .16 : .045);
   brush.lineCap='round';
   for(const w of swells){
     const d=(w.z+time*.043)%1;
     const y=184*d*d, span=w.span*(.23+d);
     const x=w.x+8*Math.sin(w.phase+time*.61);
     if(x>680&&d>.74)continue;
     const h=(.2+1.6*d)*(.83+.6*pulse);
     const opacity=strength*Math.sin(Math.PI*d)**1.4*(.34+.66*pulse)*(.58+.42*Math.sin(w.phase+time));
     if(opacity<.012)continue;
     for(let j=0;j<2;j++){
       brush.beginPath();
       brush.lineWidth=h*(j? .7:1.9);
       brush.strokeStyle=j?'#cef5ff':'#021526';
       brush.globalAlpha=opacity*(j ? .69 : 1);
       for(let k=0;k<=14;k++){
         const u=k/14;
         const py=y+h*(Math.sin(u*5+w.phase+time*.63)+.32*Math.sin(u*14-time)+1.25*(1-j));
         brush.lineTo(x+u*span,py);
       }
       brush.stroke();
     }
   }
 }
 let frame,prev=0,seconds=0;
 const beam=document.querySelector('.beam');
 function draw(){
   const [night,dawn,day,dusk]=scene.lightMix||[1,0,0,0];
   const phase=(beam.getAnimations?.()[0]?.currentTime??seconds*1000)/14000;
   const sweep=.5-.5*Math.cos(TAU*phase);
   const power=[.24*day+.085*dawn+.13*dusk+.073*night,.68,(.08+.6*sweep**2)*(night+dusk+.3*dawn),.24*(night+dusk)];
   const tint=[day>.38?'#dbffff':'#daeaff','#fff1ab','#ffd797','#ffcb88'];
   brush.clearRect(0,0,1400,184);
   const t=seconds;
   crests(t,.30*day+.11*dawn+.15*dusk+.095*night);
   for(const m of marks){
     const {p,speed,x,y,light}=m;
     const a=Math.sin(p+t*speed*1.9+y*.72+x*.019);
     const b=Math.sin(.61*p-t*1.14+x*.047-y*.38);
     const gloss=Math.max(0,.51*a+.49*b);
     if(gloss<.17)continue;
     const amount=power[light]*gloss*gloss*(.84+.48*pulse);
     if(amount<.016)continue;
     const size=m.width*(.4+.6*gloss);
     const drift=light===2?sweep*6:light===3?-8+13*Math.cos(t*Math.PI/38):0;
     const px=x+drift+Math.sin(t*.82+p)*2.5-size*.5;
     const py=y+Math.sin(p+t*speed)*(.42+.011*y);
     brush.fillStyle=tint[light];
     brush.globalAlpha=amount*.48;
     brush.fillRect(px,py,size,m.height);
     brush.globalAlpha=amount;
     brush.fillRect(px+.18*size,py+.18*m.height,size*.55,m.height*.72);
   }
 }
 function animate(now){
   frame=requestAnimationFrame(animate);
   if(now-prev<(small.matches?53:39))return;
   seconds+=Math.min(now-prev,120)/1000;prev=now;draw();
 }
 function sync(){
   cancelAnimationFrame(frame);
   if(reduced.matches){brush.clearRect(0,0,1400,184);return}
   if(document.hidden||dialog.open||main.classList.contains('paused')||!main.classList.contains('lit'))return;
   prev=performance.now();frame=requestAnimationFrame(animate);
 }
 const observer=new MutationObserver(sync);
 observer.observe(main,{attributes:true,attributeFilter:['class']});
 observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',sync);sync();
})();
