const road=(()=>{
 const root=$('#road'),view=$('#roadView'),overlay=$('#roadOverlay'),station=$('#roadStation'),index=$('#roadIndex');
 const stages={
   home:['老小区','听木门与风','island2.mp3',0],
   school:['上学的路','听校铃','island1.mp3',1],
   summer:['放暑假了','听蝉鸣','island0.mp3',2],
   spring:['春天来信','听鸟鸣','timeline/birds.mp3',3],
   party:['迎新晚会','听秋虫','timeline/insects.mp3',4]
 };
 const roll=sea.memories.slice().reverse().sort((a,b)=>{
   if(a.date==='童年'&&b.date==='童年')return (stages[a.scene]?.[3]??5)-(stages[b.scene]?.[3]??5);
   if(a.date==='童年'||b.date==='童年')return a.date==='童年'?-1:1;
   return a.date.localeCompare(b.date);
 });
 const journal=memories.slice(sea.memories.length).map(([date,title,text,image])=>({date,title,text,image}));
 const audio=$('#roadAudio'),listen=$('#listenRoad'),stops=$('#stops'),list=$('#roadList');
 let pos=Math.max(0,roll.findIndex(m=>m.scene==='summer')),token=0,prior,playing=false;
 const names=roll.map(m=>m.scene==='spring'&&m.title==='同我啜泣，同我共鸣'?'春天来信':m.title);
 $('#roadBrand').textContent=sea.site.title;
 for(const height of [3,7,14,10,5,16,21,11,6,13,17,10,7,4,7,10,6,3,6,3,2]){
   const bar=el('i','');bar.style.height=height*4+'%';bar.style.animationDelay=-height*.086+'s';listen.querySelector('span').append(bar);
 }
 const motionOK=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!$('main').classList.contains('paused');
 const street=$('#streets');
 const air=el('div','');air.id='roadAir';air.setAttribute('aria-hidden','true');street.after(air);
 const rand=(i,k)=>Math.abs(Math.sin(i*87.73+k*78.89));
 function atmosphere(scene){
   air.replaceChildren();root.dataset.scene=scene||'plain';
   if(!motionOK()||!scene){root.dataset.scene='plain';return}
   const night=scene==='party',spring=scene==='spring';
   if(!night){
     const canopy=el('div','');canopy.className='canopy';
     for(let i=0;i<32;i++){
       const leaf=el('i','');
       leaf.style.cssText='left:'+rand(i,1)*85+'%;top:'+rand(i,2)*65+'%;--tilt:'+(rand(i,3)*110-55)+'deg;animation-delay:-'+rand(i,4)*8+'s';
       canopy.append(leaf)
     }
     air.append(canopy);
   }
   const count=night?3:spring?9:4;
   for(let i=0;i<count;i++){
     const bit=el('i','');const time=spring?13+i*.65:night?4+i*.9:20+i*3;
     bit.style.cssText='left:'+(night?72+i*5:19+rand(i,6)*76)+'%;animation-duration:'+time+'s;animation-delay:-'+rand(i,8)*time+'s;--size:'+(5+rand(i,7)*6)+'px;--lean:'+(i*14-24)+'deg';
     air.append(bit)
   }
 }
 function expose(){
   if(!motionOK())return;
   air.animate([{opacity:.08},{opacity:1}],{duration:1000});
   const film=el('div','');film.className='lightLeak';air.after(film);
   film.animate([{opacity:0},{opacity:.32,offset:.27},{opacity:0}],{duration:790}).onfinish=()=>film.remove()
 }
 const secondary=audio.cloneNode();secondary.removeAttribute('id');root.append(secondary);
 let active=audio,serial=0,soundPath='',resume=false;
 const fades=new Map();
 function fade(node,to,ms){
   cancelAnimationFrame(fades.get(node));
   const from=node.volume,at=performance.now();
   function tick(now){
     const u=Math.min(1,Math.max(0,(now-at)/ms));
     node.volume=from+(to-from)*(.5-.5*Math.cos(Math.PI*u));
     if(u<1)fades.set(node,requestAnimationFrame(tick));
     else{fades.delete(node);if(!to)node.pause()}
   }
   tick(at);
 }
 function pause(hard=false){
   playing=false;serial++;listen.setAttribute('aria-pressed','false');
   for(const node of [audio,secondary]){
     if(hard){cancelAnimationFrame(fades.get(node));fades.delete(node);node.pause();node.volume=0}
     else fade(node,0,370)
   }
 }
 async function play(){
   const volume=Math.min(1,+$('#coastLevel').value/65);
   if(!volume){pause();listen.querySelector('b').textContent='请先在电台调高环境音量';return}
   const id=++serial;
   playing=true;listen.setAttribute('aria-pressed','true');
   const previous=active;
   if(previous.getAttribute('src')!==soundPath){
     active=previous===audio?secondary:audio;
     cancelAnimationFrame(fades.get(active));active.volume=0;active.src=soundPath;
   }
   const incoming=active;
   try{
     await incoming.play();
     if(id!==serial)return;
     if(previous!==incoming)fade(previous,0,1000);
     fade(incoming,volume,950);
   }catch(e){if(id===serial){pause();listen.querySelector('b').textContent='播放失败，点此重试'}}
 }
 listen.onclick=()=>{resume=false;if(playing)pause();else play()};
 document.addEventListener('visibilitychange',()=>{
   if(!root.open)return;
   if(document.hidden){resume=playing;pause(true)}else if(resume){resume=false;play()}
 });
 const hush=$('#roadQuiet');
 function immersive(on){
   root.classList.toggle('immersive',on);
   hush.setAttribute('aria-pressed',String(on));
   for(const item of view.children)item.inert=on;
   if(on){root.focus({preventScroll:true})}
 }
 hush.onclick=()=>immersive(true);
 view.addEventListener('click',e=>{
   if(e.target===view||e.target.id==='chapter')immersive(!root.classList.contains('immersive'))
 });
 root.addEventListener('click',e=>{if(e.target===root&&root.classList.contains('immersive'))immersive(false)});
 const strip=$('#stops');
 let drag=null,blockClick=false;
 strip.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   blockClick=false;
   drag={start:e.clientX,x:e.clientX,v:0,t:e.timeStamp,id:e.pointerId,held:false};
 };
 strip.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!e.buttons){release(e);return}
   const delta=e.clientX-drag.start;
   if(!drag.held&&Math.abs(delta)<6)return;
   if(!drag.held){strip.setPointerCapture(e.pointerId);drag.held=true;strip.classList.add('pulling')}
   const dt=Math.max(1,e.timeStamp-drag.t);
   drag.v=.45*drag.v+.55*(e.clientX-drag.x)/dt;drag.x=e.clientX;drag.t=e.timeStamp;
   strip.style.setProperty('--pull',Math.max(-140,Math.min(140,delta*.48))+'px');
 };
 function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   const d=drag;drag=null;
   strip.classList.remove('pulling');requestAnimationFrame(()=>{if(!drag)strip.style.removeProperty('--pull')});
   if(!d.held||e.type!=='pointerup')return;
   blockClick=true;setTimeout(()=>blockClick=false,300);
   const travel=e.clientX-d.start+(e.timeStamp-d.t<95&&motionOK()?Math.max(-2,Math.min(2,d.v))*108:0);
   const step=strip.clientWidth/strip.children.length;
   const skip=Math.sign(travel)*Math.min(3,Math.floor(Math.abs(travel)/step+.73));
   if(skip)select(Math.min(roll.length-1,Math.max(0,pos-skip)));
 }
 strip.onpointerup=strip.onpointercancel=strip.onlostpointercapture=release;
 strip.addEventListener('click',e=>{if(blockClick&&e.detail){e.preventDefault();e.stopPropagation()}},true);
 function flyLetter(){
   if(!motionOK())return;
   const anchor=$('.kraft'),rect=anchor.getBoundingClientRect(),panel=$('#roadPaper');
   const clone=anchor.cloneNode(true);clone.classList.add('travelMail');
   const flap=el('b','');clone.append(flap);overlay.append(clone);
   flap.animate([{transform:'rotateX(0)'},{transform:'rotateX(178deg)'}],{delay:145,duration:270,easing:'ease-in-out',fill:'forwards'});
   const w=Math.min(innerWidth*.53,235),h=w*.64;
   const x=rect.left+rect.width/2-innerWidth/2,y=rect.top+rect.height/2-innerHeight/2;
   clone.style.width=w+'px';clone.style.height=h+'px';
   clone.animate([
     {transform:'translate('+x+'px,'+y+'px) scale('+rect.width/w+') rotate(-10deg)'},
     {transform:'translateY(8%) rotate(-3deg)',offset:.41},
     {transform:'translateY(20%)',offset:.68,opacity:1},
     {transform:'translateY(82%)',opacity:0}
   ],{duration:800,easing:'ease-in-out'}).onfinish=()=>clone.remove();
   clone.querySelector('i').animate([{transform:'translateY(0)'},{transform:'translateY(-96%)'}],{duration:310,delay:310,fill:'forwards'});
   panel.animate([{opacity:0,transform:'translateY(4vh) scale(.32)',clipPath:'inset(0 0 72%)'},
     {opacity:1,offset:.54,clipPath:'inset(0 0 14%)'},{opacity:1,transform:'none',clipPath:'inset(0)'}],
     {delay:495,duration:500,fill:'backwards',easing:'ease-out'});
 }
 function linkMemory(m,source){
   const links=$('#roadLinks');links.replaceChildren();
   const picture=sea.album.find(p=>p.image===source);
   if(picture)links.append(action('在影集中查看 ↗',()=>{
     photoAlbum.jump(picture.image);
     openPage($('nav [data-page=album]'));
   }));
   if(!roll.includes(m))return;
   const tune=['home','party'].includes(m.scene)?'lantern.mp3':'tide.mp3';
   const i=songs.findIndex(s=>s[0]===tune);
   if(i>=0)links.append(action('♫  听《'+songs[i][1]+'》',()=>{
     pause();openPage($('#station'),true);$('#songsMode').click();songRows[i].click()
   }));
 }

 const backdrop=m=>m.scene?'timeline/'+m.scene+'.webp':m.image||'timeline/summer.webp';
 function drawStops(){
   const size=Math.min(roll.length,matchMedia('(max-width:620px)').matches?3:5);
   const first=Math.max(0,Math.min(pos-Math.floor(size/2),roll.length-size));
   const focus=stops.contains(document.activeElement);
   const nodes=names.slice(first,first+size).map((name,n)=>{
     const i=first+n,b=action('',()=>select(i));b.append(el('span',name));
     const era=roll[i].date.split('-')[0];
     if(!n||roll[i-1].date.split('-')[0]!==era)b.dataset.era=era;
     b.title=roll[i].title;b.setAttribute('aria-current',String(i===pos));return b;
   });
   const pull=parseFloat(stops.style.getPropertyValue('--pull'))||0;
   stops.replaceChildren(...nodes);
   if(motionOK()&&pull)for(const b of nodes)b.animate([{transform:'translateX('+pull+'px)'},{transform:'none'}],{duration:400,easing:'cubic-bezier(.16,.8,.27,1)'});
   if(focus)nodes[pos-first].focus({preventScroll:true});
   $('#roadNext').disabled=$('#roadBack').disabled=roll.length<2;
 }
 function select(i){
   pos=(i+roll.length)%roll.length;
   const m=roll[pos],info=stages[m.scene]||['','听鸟鸣','timeline/birds.mp3'];
   const id=++token,img=new Image(),street=$('#streets');
   img.alt='';img.decoding='async';street.setAttribute('aria-busy','true');
   img.onerror=()=>{img.onerror=null;img.src='timeline/summer.webp'};
   img.onload=()=>{
     if(id!==token)return;
     street.setAttribute('aria-busy','false');
     const old=street.lastElementChild;
     atmosphere(m.scene);if(old&&old.src!==img.src)expose();
     if(old)old.getAnimations().forEach(a=>a.cancel());
     street.replaceChildren(...(old?[old]:[]),img);
     if(old&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!$('main').classList.contains('paused')){
       img.animate([{opacity:0},{opacity:1}],{duration:650,easing:'ease-out'}).onfinish=()=>old.remove();
     }else old?.remove();
   };
   img.src=backdrop(m);
   $('#chapterDate').textContent=m.date.replaceAll('-','.');
   $('#chapterTitle').textContent=m.title;
   $('#chapterTitle').classList.toggle('many',m.title.length>6);
   $('#chapterText').textContent=m.scene==='summer'&&m.text==='老商街挨着小吃街，再往记忆里走几步，是那个平平无奇的广场。暑假好像就从那里开始。'?'街上静悄悄的。\n只有蝉还醒着。':m.text;
   $('#chapter').scrollTop=0;
   $('.kraft i').style.backgroundImage='url("'+backdrop(m)+'")';
   listen.querySelector('b').textContent=info[1];
   if(soundPath!==info[2]){soundPath=info[2];if(playing)play()}
   drawStops();
 }
 $('#roadNext').onclick=()=>select(pos+1);
 $('#roadBack').onclick=()=>select(pos-1);
 function show(panel){
   if(overlay.hidden)prior=document.activeElement;
   overlay.hidden=false;view.inert=true;
   station.hidden=panel!==station;index.hidden=panel!==index;
   list.setAttribute('aria-expanded',String(panel===index));
   $('#roadPaper').scrollTop=0;$('#roadFold').focus({preventScroll:true});
 }
 function fold(){
   overlay.querySelector('.travelMail')?.remove();
   $('#roadPaper').getAnimations().forEach(a=>a.cancel());
   $('#roadFold').onclick=fold;
   view.inert=false;overlay.hidden=true;list.setAttribute('aria-expanded','false');
   if(root.open)prior?.focus({preventScroll:true});
 }
 function letter(m){
   station.querySelector('time').textContent=m.date;
   station.querySelector('h3').textContent=m.title;
   station.querySelector('p').textContent=m.text;
   const photos=$('#enclosures');photos.replaceChildren();
   const related=sea.album.filter(p=>(p.taken&&p.taken.slice(0,10)===m.date)||(m.scene==='spring'&&['春天留了一格','粉色的来信','一位小客人','借一点春色','近处的白','枝头小雪'].includes(p.title)));
   const sources=[...new Set([m.image,...related.map(p=>p.image)].filter(Boolean))];
   linkMemory(m,sources[0]);
   if(sources.length){
     const img=new Image();img.alt=m.title;img.src=sources[0];photos.append(img);
     if(sources.length>1){
       let j=0;
       const counter=el('span','1 / '+sources.length);
       function turn(dir){j=(j+dir+sources.length)%sources.length;img.src=sources[j];linkMemory(m,sources[j]);counter.textContent=(j+1)+' / '+sources.length}
       photos.append(action('←',()=>turn(-1)),counter,action('→',()=>turn(1)));
     }
   }
   show(station);if(roll.includes(m))flyLetter();desktopSounds.sea('page');
 }
 $('#unseal').onclick=()=>letter(roll[pos]);
 function directory(year='全部'){
   const all=roll.concat(journal),years=$('#roadYears'),entries=$('#entries');
   const group=m=>m.date.split('-')[0];
   years.replaceChildren(...Array.from(new Set(['全部',...all.map(group)]),key=>{
     const b=action(key,()=>directory(key));b.setAttribute('aria-pressed',String(key===year));return b;
   }));
   entries.replaceChildren();
   for(const m of all){
     if(year!=='全部'&&group(m)!==year)continue;
     const i=roll.indexOf(m),b=action(m.title,()=>{
       if(i<0){letter(m);$('#roadFold').onclick=()=>{$('#roadFold').onclick=fold;directory(year)}}
       else{fold();select(i)}
     });
     b.prepend(el('time',m.date+(i<0?' · Nowhere':'')));entries.append(b);
   }
   show(index);
 }
 list.onclick=()=>directory();
 $('#roadFold').onclick=fold;
 overlay.onclick=e=>{if(e.target===overlay)fold()};
 $('#roadExit').onclick=()=>root.close();
 root.addEventListener('cancel',e=>{if(root.classList.contains('immersive')){e.preventDefault();immersive(false)}else if(!overlay.hidden){e.preventDefault();fold()}});
 root.onkeydown=e=>{
   if(e.code==='KeyF'&&overlay.hidden&&!e.ctrlKey&&!e.altKey&&!e.metaKey){immersive(!root.classList.contains('immersive'));return}
   if(e.altKey||e.ctrlKey||e.metaKey||!overlay.hidden)return;
   if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();select(pos+(e.key==='ArrowRight'?1:-1))}
 };
 let start;
 view.addEventListener('touchstart',e=>{start=!e.target.closest('#trail')&&e.touches.length===1?e.touches[0]:null},{passive:true});
 view.addEventListener('touchend',e=>{
   if(!start)return;
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;start=null;
   if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6){if(e.cancelable)e.preventDefault();select(pos+(dx<0?1:-1))}
 },{passive:false});
 matchMedia('(max-width:620px)').addEventListener('change',drawStops);
 const soundMode=detail=>document.dispatchEvent(new CustomEvent('timeline:active',{detail}));
 root.onclose=()=>{
   air.replaceChildren();
   resume=false;pause(true);immersive(false);fold();soundMode(false);
   if(location.hash==='#timeline')history.replaceState(null,'',location.pathname+location.search);
 };
 const reducedQuery=matchMedia('(prefers-reduced-motion: reduce)');
 reducedQuery.addEventListener('change',()=>{if(root.open)atmosphere(roll[pos].scene)});
 function open(source){
   if(root.open)return;
   if(!roll.length)return;
   root.showModal();soundMode(true);
   const i=source?roll.findIndex(m=>m.title===source[1]&&m.date===source[0]):-1;
   select(i<0?pos:i);
   if(source&&i<0)directory();
 }
 const route=()=>{if(location.hash==='#timeline')open()};
 window.addEventListener('hashchange',route);route();
 return {open};
})();
