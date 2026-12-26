(()=>{
 const main=$('main'),canvas=$('#seasonAir'),g=canvas.getContext('2d');
 const options=[...document.querySelectorAll('.seasons button')],names=options.map(el=>el.dataset.season);
 const words=['春 · 雨落得轻，几瓣花先到了海上。','夏 · 燕子收了翅，草间的小灯一盏盏亮了。','秋 · 拆开信，掉出一枚扇形的黄昏。','冬 · 初雪落到海上，连脚印也没留下。'];
 const toggle=$('#seasonToggle');
 let enabled=readList('seasonEffects')[0]===true;
 toggle.onclick=()=>{
   enabled=!enabled;
   saveList('seasonEffects',[enabled],$('#seasonSave'));
   apply();
 };
 let pref=readList('season')[0],season,frame,last=0,t=0,w,h,extra=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const calendar=()=>names[Math.floor((new Date().getMonth()+10)%12/3)];
 function apply(){
   season=names.includes(pref)?pref:calendar();
   if(enabled)main.dataset.season=season;
   else delete main.dataset.season;
   toggle.setAttribute('aria-checked',String(enabled));
   $('#seasonState').textContent=enabled?'开':'关';
   $('#seasonSettings').hidden=!enabled;
   options.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.season===season)));
   $('#seasonLine').textContent=words[names.indexOf(season)];
   $('#calendar').setAttribute('aria-pressed',String(!names.includes(pref)));
   document.dispatchEvent(new Event('coastseason'));
   sync();
 }
 function select(value){
   pref=value;apply();
   saveList('season',[value],$('#seasonLine'));
   $('#seasonLine').textContent=words[names.indexOf(season)];
 }
 options.forEach(b=>b.onclick=()=>select(b.dataset.season));
 $('#calendar').onclick=()=>select('auto');
 setInterval(()=>{if(!names.includes(pref)&&calendar()!==season)apply()},60000);
 let seed=7545;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const points=Array.from({length:244},()=>({x:rand(),y:rand(),s:rand(),p:rand()*6.283}));
 const TAU=2*Math.PI, sin=Math.sin,cos=Math.cos,fract=x=>x-Math.floor(x);
 const dot=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
 const leaf=new Path2D('M0 4 Q-4 -1 -9 0 Q-9 -6 -2 -7 L0 -3 1 -7 Q8 -7 9 0 Q3 -1 0 4');
 const petal=new Path2D('M0 6 Q-8 0 -2 -5 L0 -3 2 -5 Q7 1 0 6');
 const halo=document.createElement('canvas');halo.width=halo.height=80;
 const pen=halo.getContext('2d'),light=pen.createRadialGradient(40,40,0,40,40,40);
 light.addColorStop(0,'#fff8b0');light.addColorStop(.14,'#efff82a0');light.addColorStop(1,'#c4ff5100');pen.fillStyle=light;pen.fillRect(0,0,80,80);
 function foliage(autumn,day,night){
   const n=autumn?20:24;
   for(const {x,y,s,p} of points.slice(0,n)){
     const age=fract(y+t*(.039+.03*s));
     const px=w*(.53+x*.52-age*(.33+s*.14))+sin(t*.84+p)*24;
     const py=h*(age*.96+.02)+sin(t+p)*8;
     const sc=(.45+s*.72)*Math.min(1,w/670+.35);
     g.save();g.translate(px,py);g.rotate(sin(p+t*1.53)*1.25+age*3.5);
     g.scale(sc*(.3+.7*Math.abs(cos(p+t*1.47))),sc);
     g.globalAlpha=(.68+.24*day-.21*night)*Math.min(1,age*10,(1-age)*8);
     g.fillStyle=autumn?(s>.56?'#f9b441':s>.25?'#d77725':'#ffe195'):(s>.6?'#fff2eb':s>.25?'#f5b4bb':'#ef706f');
     g.fill(autumn?leaf:petal);
     if(autumn){
       g.strokeStyle='#985118';g.lineWidth=.6;g.beginPath();g.moveTo(0,9);g.lineTo(0,3);g.lineTo(5,-4);g.moveTo(0,3);g.lineTo(-5,-4);g.stroke();
     }
     g.restore();
   }
 }
 function air(){
   const [night,dawn,day,dusk]=$('#seaLight').lightMix||[1,0,0,0];
   g.clearRect(0,0,w,h);
   if(extra){afterHours();return;}
   if(!enabled)return;
   g.save();
   if(season==='spring'){
     g.strokeStyle='#deedff';g.lineWidth=.75;g.beginPath();
     for(const {x,y,s} of points.slice(0,138)){
       const a=fract(y+t*(.52+s*.21)),xx=fract(x-.082*t-s*.15)*w;
       g.moveTo(xx,a*h);g.lineTo(xx-1.8,a*h+6+s*8);
     }
     g.globalAlpha=.14+.12*dawn;g.stroke();foliage(false,day,night);
   }else if(season==='autumn'){
     foliage(true,day,night);
   }else if(season==='winter'){
     for(const {x,y,s,p} of points.slice(0,w<600?133:235)){
       const a=fract(y+t*(.028+s*s*.075));
       const xx=fract(x-t*(.008+s*.011)+sin(t*.68+p)*.016)*w;
       const size=.6+2.65*s*s*s;
       g.globalAlpha=(.35+.59*s)*Math.min(1,a*12,(1-a)*9);
       g.fillStyle='#f5fbff';dot(xx,a*h,size);
       if(s>.92){g.globalAlpha=.12;dot(xx,a*h,size*1.6)}
     }
   }else{
     for(let i=0;i<5;i++){
       const x=w*(.315+fract(.33+t*.018+i*.041)*.29);
       const y=h*(.27+.06*sin(i*7.9+t*.43)+i*.011);
       const flap=sin(6*t+i*3.4)*.6+.4;
       g.save();g.translate(x,y);const size=(.6+i*.12)*Math.min(1,w/700+.33);g.scale(size,size);
       g.fillStyle='#122137';g.globalAlpha=(1-night)*.78;g.beginPath();
       g.moveTo(-10,-6*flap);g.quadraticCurveTo(-3,-3*flap,0,0);
       g.quadraticCurveTo(4,-4*flap,9,-4*flap);
       g.quadraticCurveTo(4,-1*flap,0,2);g.lineTo(-4,5);g.lineTo(-2,1);g.closePath();g.fill();g.restore();
     }
     for(const {x,y,s,p} of points.slice(0,37)){
       const xx=w*(.04+x*.9)+sin(p+t*.55)*13,yy=h*(.58+y*.36)+sin(p+t*.78)*10;
       const glow=(night+.77*dusk+.08*dawn)*(.06+.94*Math.pow(.5+.5*sin(p+t*(1+s)),3));
       g.globalAlpha=glow;const r=7+s*12;g.drawImage(halo,xx-r,yy-r,2*r,2*r);
       g.fillStyle='#fffab0';dot(xx,yy,.65+s);
     }
   }
   g.restore();

 }
 const orbit=$('#orbit');
 let box;
 // One half-turn per circuit swaps the two edges. Paint the far crossing first.
 function strand(a,v=0){
   const dx=cos(a),dy=.64*cos(2*a),length=Math.hypot(dx,dy);
   const twist=cos(.5*a+Math.PI/4),offset=9*v*twist/length;
   return [100*sin(a)-dy*offset,32*sin(2*a)+dx*offset];
 }
 function trace(start,end,v,other){
   const p=new Path2D(),n=160;
   for(let i=0;i<=n;i++)p.lineTo(...strand(start+(end-start)*i/n,v));
   if(other!==undefined){
     for(let i=n;i>=0;i--)p.lineTo(...strand(start+(end-start)*i/n,other));
     p.closePath();
   }
   return p;
 }
 const ribbons=[Math.PI/2,Math.PI*1.5].map(a=>{
   const arc=(v,k)=>trace(a-.002,a+Math.PI+.002,v,k);
   return {a,body:arc(-1,1),shade:arc(-1,-.32),silk:arc(.2,.68),
     threads:[-1,-.72,-.26,.28,.62,1].map(v=>arc(v)),filament:arc(1.55)};
 });
 function flare(x,y,r){
   g.save();g.translate(x,y);g.scale(r,r);g.fillStyle='#fffde2';
   g.beginPath();g.moveTo(0,-1);
   for(let i=0;i<4;i++){
     g.quadraticCurveTo(.06,-.06,1,0);g.rotate(Math.PI/2);
   }
   g.fill();g.restore();
 }
 function afterHours(){
   if(!box||!box.width)box=orbit.getBoundingClientRect();
   g.save();
   g.translate(box.left+box.width/2,box.top+box.height/2);
   const scale=box.width/232;
   g.scale(scale,scale);
   const spectrum=g.createLinearGradient(-111,0,111,0);
   const drift=.045*sin(t*.57);
   ['#673da3','#739dff','#59efe1','#4385dc','#b17ae8','#fb79b2','#ff814f','#ffda68','#fb766e'].forEach((color,i)=>{
     spectrum.addColorStop(i/8+drift*sin(i*Math.PI/8),color);
   });
   for(const {x,y,s,p} of points.slice(0,84)){
     const [u,v]=strand(TAU*x);
     g.globalAlpha=.5+.42*sin(p+1.6*t);
     g.fillStyle=x>.5?'#d6fdff':'#fff1be';
     dot(u+cos(p)*15*s,v+(y-.5)*32,.25+s*.54);
   }
   for(const [index,ribbon] of ribbons.entries()){
     const {a,body,shade,silk,threads,filament}=ribbon;
     g.globalAlpha=1;
     g.fillStyle=spectrum;g.fill(body);
     g.shadowBlur=g.shadowOffsetY=0;
     if(!index){const shadeUnder=g.createRadialGradient(0,0,4,0,0,44);shadeUnder.addColorStop(0,'#431b6fbd');shadeUnder.addColorStop(1,'#431b6f00');g.fillStyle=shadeUnder;g.fill(body)}
     g.fillStyle='#41155051';g.fill(shade);
     g.fillStyle='#fffbea48';g.fill(silk);
     g.strokeStyle='#fff4c9';
     threads.forEach((path,i)=>{
       const edge=i===0||i===5;
       g.lineWidth=edge?.94:.49;g.globalAlpha=edge?.94:.59;g.stroke(path);
     });
     g.lineWidth=.64;g.globalAlpha=.68;g.stroke(filament);
     const head=(t*.43+1.04)%TAU;
     for(let k=0;k<32;k++){
       const angle=(head-k*.012+TAU)%TAU;
       const rear=angle>=Math.PI/2&&angle<Math.PI*1.5;
       if(rear!==(index===0))continue;
       const [u,v]=strand(angle,.58*cos(angle/2));
       g.globalAlpha=(1-k/32)**2;g.fillStyle='#fffde4';dot(u,v,1.48-k*.035);
       if(!k){g.shadowColor='#fffac8';g.shadowBlur=7;flare(u,v,7);g.shadowBlur=0}
     }
     g.globalAlpha=.96;flare(...strand(a+.75,-1),4.4+sin(t*2+index));
   }
   g.restore();
 }
 new ResizeObserver(()=>{box=null;if(extra)sync()}).observe(orbit);
 function animate(now){
   frame=requestAnimationFrame(animate);
   if(now-last<(w<640?39:32))return;
   t+=Math.min(.09,(now-last)/1000);last=now;air();
 }
 function sync(){
   cancelAnimationFrame(frame);
   if(!enabled&&!extra){g.clearRect(0,0,w,h);return;}
   if(document.hidden||book.open)return;
   air();
   if(main.classList.contains('paused')||reduced.matches)return;
   last=performance.now();frame=requestAnimationFrame(animate);
 }
 function size(){
   const dpr=Math.min(1.5,devicePixelRatio);
   box=null;w=main.clientWidth;h=main.clientHeight;
   canvas.width=w*dpr;canvas.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);
   sync();
 }
 const observer=new MutationObserver(sync);
 observer.observe(book,{attributes:true,attributeFilter:['open']});
 observer.observe(main,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(size).observe(main);
 reduced.addEventListener('change',sync);
 document.addEventListener('visibilitychange',sync);
 function note(code,title,text){
   for(const section of book.querySelectorAll('section'))section.hidden=section.id!=='signal';
   $('#heading').textContent='海上来信';
   $('#signalCode').textContent=code;
   $('#signalTitle').textContent=title;
   $('#signalText').textContent=text;
   book.showModal();book.scrollTop=0;
 }
 const leaves=sea.leaves;
 const tags=['天台','球场','草地','车站','夜航','收件箱','月光'];
 const found=[...new Set(readList('leaves').filter(i=>Number.isInteger(i)&&i>=0&&i<leaves.length))];
 let previousLeaf=found.at(-1);
 let recalled=false;
 function chooseIsland(){
   const weights=leaves.slice(0,4).map(row=>Number(row.chance));
   let roll=Math.random()*weights.reduce((a,b)=>a+b,0);
   return weights.findIndex(weight=>(roll-=weight)<0);
 }
 const island=$('#island'),shelf=$('#shelf'),pages=$('#savedLeaves'),sound=$('#islandSound');
 const scenes=['天台蝉鸣','放学校铃','木门与风','远去的列车'];
 const print=$('#leafPrint'),gain=$('#leafVolume'),player=$('#leafPlayer');
 const previous=$('#leafPrev'),forward=$('#leafNext');
 let playing=null,current=-1,order=[],shelfTop=0;
 const savedVolume=readList('leafVolume')[0];
 gain.value=Number.isFinite(savedVolume)?savedVolume:$('#coastLevel').value;
 function drawGain(){gain.style.setProperty('--fill',gain.value+'%');gain.setAttribute('aria-valuetext',gain.value+'%')}
 drawGain();
 function fadeClip(clip,to,ms,done){
   cancelAnimationFrame(clip.ramp);
   const start=performance.now(),from=clip.volume;
   function frame(now){
     const t=Math.min(1,Math.max(0,(now-start)/ms));
     clip.volume=from+(to-from)*t*t*(3-2*t);
     if(t<1)clip.ramp=requestAnimationFrame(frame);
     else done?.();
   }
   clip.ramp=requestAnimationFrame(frame);
 }
 function stopLeaf(immediate=false){
   const clip=playing;playing=null;
   if(clip){
     const halt=()=>{clip.pause();clip.removeAttribute('src');clip.load()};
     if(immediate||document.hidden||clip.paused){cancelAnimationFrame(clip.ramp);halt()}
     else fadeClip(clip,0,280,halt);
     document.dispatchEvent(new Event('island:stop'));
   }
   sound.setAttribute('aria-pressed','false');
   $('#soundAction').textContent='听听这里';
   
 }
 gain.oninput=()=>{
   drawGain();
   if(playing)fadeClip(playing,+gain.value/100,65);
   if(+gain.value===0)stopLeaf(true);
   else if(!playing)$('#soundAction').textContent='听听这里';
 };
 gain.onchange=()=>{try{localStorage.setItem('wenjuhai.leafVolume',JSON.stringify([+gain.value]))}catch{}};
 sound.onclick=async()=>{
   if(playing){stopLeaf();return}
   if(+gain.value===0){$('#soundAction').textContent='请调高音量';gain.focus();return}
   const clip=new Audio('island'+current+'.mp3?v=folio2');
   clip.loop=true;clip.volume=0;playing=clip;
   sound.setAttribute('aria-pressed','true');
   $('#soundAction').textContent='加载中';
   const fail=()=>{if(playing===clip){stopLeaf(true);$('#soundAction').textContent='重新播放'}};
   clip.onerror=fail;
   try{
     await clip.play();
     if(playing!==clip){clip.pause();return}
     document.dispatchEvent(new Event('island:play'));
     $('#soundAction').textContent='停止';
     fadeClip(clip,+gain.value/100,900);
   }catch{fail()}
 };
 book.addEventListener('close',()=>{stopLeaf();current=-1;shelfTop=0});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLeaf(true)});
 window.addEventListener('pagehide',()=>stopLeaf(true));
 function picture(el,i){
   el.style.backgroundImage='url('+(i<4?'isle-'+i+'.webp':'sky-night.webp')+')';
   el.dataset.view=i<4?'island':['ship','mail','moon'][i-4];
 }
 function contents(){
   stopLeaf();
   for(const section of book.querySelectorAll('section'))section.hidden=section!==pages;
   $('#heading').textContent='记忆册';
   const list=$('#leafList');list.replaceChildren();
   if(current<0)order=found.slice().reverse();
   for(const i of order){
     const b=document.createElement('button'),thumb=document.createElement('span'),title=document.createElement('strong');
     const sample=document.createElement('span'),copy=document.createElement('span'),tag=document.createElement('small');
     thumb.className='leafThumb';thumb.style.backgroundPosition='center '+(100*i/6)+'%';copy.className='leafCopy';
     tag.textContent=tags[i]+'　·　'+(i<4?'岛上手记':'海上来信');
     title.textContent=leaves[i].title;
     sample.textContent=leaves[i].text.split('\n')[0];
     copy.append(tag,title,sample);b.append(thumb,copy);
     b.onclick=()=>{shelfTop=book.scrollTop;readLeaf(i,true)};
     list.append(b);
   }
   book.scrollTop=shelfTop;
   const target=list.children[Math.max(0,order.indexOf(current))];
   target?.focus({preventScroll:true});
   if(target && current>=0)target.scrollIntoView({block:'nearest'});
 }
 $('#toShelf').onclick=shelf.onclick=contents;
 shelf.hidden=!found.length;
 function readLeaf(i,browsing=false){
   stopLeaf();
   desktopSounds.sea(browsing?'page':i===6?'moon':i===4?'sail':'page');
   const row=leaves[i];current=i;
   if(found.includes(i))found.splice(found.indexOf(i),1);
   found.push(i);shelf.hidden=false;
   if(!browsing)order=found.slice().reverse();
   const saved=saveList('leaves',found,$('#leafSave'));
   if(!saved)$('#leafSave').textContent='这次只能留在当前页面，刷新后可能会丢失。';
   player.hidden=i>=4;sound.hidden=i>=4;
   $('#soundName').textContent=scenes[i]||'';
   picture(print,i);
   const idx=order.indexOf(i);
   previous.disabled=idx<=0;forward.disabled=idx>=order.length-1;
   $('#leafNav').hidden=order.length<2;
   $('#leafNumber').textContent=String(idx+1).padStart(2,'0')+' / '+String(order.length).padStart(2,'0');
   note(tags[i]+'　 /　'+(i<4||i===6?'25:00':i===4?'夜航船票':'未署名的信'),row.title,row.text);
   $('#heading').textContent=i<4?'岛上手记':'海上来信';
   $('#signalTitle').focus({preventScroll:true});
 }
 function turn(delta){
   const next=order[order.indexOf(current)+delta];
   if(next!==undefined)readLeaf(next,true);
 }
 previous.onclick=()=>turn(-1);forward.onclick=()=>turn(1);
 book.addEventListener('keydown',e=>{
   if($('#signal').hidden||e.target===gain||e.altKey||e.metaKey||e.ctrlKey)return;
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
 });


 island.onclick=()=>{quiet();readLeaf(Number(main.dataset.island))};
 $('#phantom').onclick=()=>readLeaf(4);
 $('#crtNote').onclick=()=>readLeaf(5);

 const boat=$('#skyShip'),moon=$('#skyLetter'),plate=$('#seaLight');
 const coastItems=[...$('.stage').querySelectorAll('.hotspot,.liner,#phantom,#crtNote')];

 const cat25=$('#witness'),whisper=$('#whisper');
 const white=$('#cloudCat');
 let speech,reply,touches=0,exchangeId=0;
 async function callCat(isWhite){
   clearTimeout(reply);
   const id=++exchangeId, answer=++touches%3===1;
   const duration=await desktopSounds.meow(isWhite?'cloudCat':'duskCat');
   if(!answer||!duration||id!==exchangeId)return;
   reply=setTimeout(()=>{
     if(aboard&&!document.hidden&&!book.open)desktopSounds.meow(isWhite?'duskCat':'cloudCat');
   },duration*1000+190);
 }
 // Each exchange can start with either cat. The other cat supplies the second line.
 const exchanges={
   black:sea.dialogues.slice(0,12).map(row=>row.text.split('\n')),
   white:sea.dialogues.slice(12,24).map(row=>row.text.split('\n')),
   flightBlack:sea.dialogues.slice(24,27).map(row=>row.text.split('\n')),
   flightWhite:sea.dialogues.slice(27,30).map(row=>row.text.split('\n')),
   moonBlack:sea.dialogues.slice(30,32).map(row=>row.text.split('\n')),
   moonWhite:sea.dialogues.slice(32,34).map(row=>row.text.split('\n')),
   dockBlack:sea.dialogues.slice(34,35).map(row=>row.text.split('\n')),
   dockWhite:sea.dialogues.slice(35,36).map(row=>row.text.split('\n'))
 };
 const decks=new Map();
 function drawExchange(key){
   const pool=exchanges[key];
   if(!decks.has(key))decks.set(key,{cards:[],last:null});
   const deck=decks.get(key);
   if(!deck.cards.length){
     deck.cards=pool.slice();
     for(let i=deck.cards.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1));
       [deck.cards[i],deck.cards[j]]=[deck.cards[j],deck.cards[i]];
     }
     const end=deck.cards.length-1;
     if(end&&deck.cards[end]===deck.last)[deck.cards[end],deck.cards[0]]=[deck.cards[0],deck.cards[end]];
   }
   return deck.last=deck.cards.pop();
 }
 // The white cat never hears the lines addressed to the visitor.
 const privateLines=sea.dialogues.slice(36,41).map(row=>row.text);
 const together=sea.dialogues.slice(41,47).map(row=>row.text.split('\n'));
 const greetings=sea.dialogues.slice(47,50).map(row=>row.text.split('\n'));
 const memory=readList('catStory');
 const count=i=>Number.isSafeInteger(memory[i])&&memory[i]>=0?memory[i]:0;
 let visits=count(0),pairIndex=count(1),secret=count(2);
 function remember(){
   try{localStorage.setItem('wenjuhai.catStory',JSON.stringify([visits,pairIndex,secret]))}catch{}
 }
 let pending=null,occasion='',greeted=false,flightTurn=false,romance=true;
 let pets=0,lastPet=-Infinity,leaving=false,departure,bye,dozing=false;
 const stillness=[];
 function quiet(){
   exchangeId++;clearTimeout(speech);clearTimeout(reply);pending=null;whisper.textContent='';
 }
 function watch(on){
   main.classList.toggle('watching',on);
   cat25.setAttribute('aria-pressed',String(on));
   cat25.title=on?'听它说话':'轻轻叫它一声';
   cat25.setAttribute('aria-label',on?'听黑猫说话':'请黑猫回头');
 }
 function say(who,line,delay=0){
   clearTimeout(speech);whisper.textContent='';
   const show=()=>{
     whisper.dataset.voice=who;whisper.textContent=line;
     speech=setTimeout(()=>whisper.textContent='',Math.max(4200,line.length*280));
   };
   if(delay&&!reduced.matches)speech=setTimeout(show,delay);else show();
 }
 function pose(name){
   dozing=name==='nap';
   main.classList.toggle('catNap',dozing);
   main.classList.toggle('catLean',name==='lean');
   white.title=dozing?'轻轻叫醒白猫':'和白猫打招呼';
   white.setAttribute('aria-label',white.title);
 }
 function stopIdle(){while(stillness.length)clearTimeout(stillness.pop())}
 function scheduleRest(){
   stopIdle();
   if(!aboard||leaving||book.open||document.hidden||dozing||main.classList.contains('paused'))return;
   const later=(ms,fn)=>stillness.push(setTimeout(fn,ms));
   later(15000,()=>{watch(false);pose('lean')});
   later(30000,()=>{watch(true);say('Black','还在吗？')});
   later(34000,()=>say('White','他睡着了吗？'));
   later(38000,()=>{watch(false);say('Black','嘘，让他睡会儿吧。')});
   later(50000,()=>{quiet();watch(false);pose('nap')});
 }
 document.addEventListener('visibilitychange',scheduleRest);
 new MutationObserver(scheduleRest).observe(book,{attributes:true,attributeFilter:['open']});
 let paused=main.classList.contains('paused');
 new MutationObserver(()=>{
   const now=main.classList.contains('paused');
   if(paused!==now){paused=now;scheduleRest()}
 }).observe(main,{attributes:true,attributeFilter:['class']});
 function speak(isWhite){
   if(!aboard||leaving)return;
   const now=performance.now(),next=pending;
   quiet();
   if(dozing){
     if(isWhite){
       pose('lean');watch(false);say('White','唔……我刚才梦见我们住到岛上了。');
       callCat(true);scheduleRest();
     }else{
       watch(true);say('Black',privateLines[secret++%privateLines.length],300);remember();
     }
     return;
   }
   scheduleRest();
   const who=isWhite?'White':'Black';
   pets=isWhite?(now-lastPet<2400?pets+1:1):0;lastPet=now;
   if(pets>=3&&!occasion){
     pets=0;watch(true);desktopSounds.meow('duskCat');
     say('Black','差不多得了。',260);
     pending={who:'Black',rest:['你也想被摸摸呀？','……没有。'],until:now+12000};
     return;
   }
   const turns=!isWhite&&!main.classList.contains('watching');
   callCat(isWhite);
   let lines;
   if(next&&next.who!==who&&now<next.until){
     lines=next.rest;
   }else if(occasion){
     lines=drawExchange(occasion+who);flightTurn=occasion==='flight';occasion='';
   }else if(!recalled && previousLeaf!==undefined && visits>1){
     const row=leaves[previousLeaf];
     lines=isWhite?[row.white,row.black]:[row.black,row.white];
     recalled=true;
   }else if(!isWhite&&!greeted){
     lines=greetings[Math.min(visits-1,2)];greeted=true;
   }else if(flying&&!flightTurn){
     lines=drawExchange('flight'+who);flightTurn=true;
   }else if(isWhite&&romance){
     lines=together[pairIndex++%together.length];remember();
     romance=false;pose('lean');watch(false);
   }else{
     lines=drawExchange(who.toLowerCase());flightTurn=false;
     if(isWhite)romance=true;
   }
   if(!isWhite)watch(true);
   if(lines.length>1)pending={who,rest:lines.slice(1),until:now+12000};
   say(who,lines[0],turns?440:0);
 }
 white.onclick=()=>speak(true);
 cat25.onclick=()=>speak(false);
 // Keep a separate, browser-local rotation for each way of saying goodbye.
 const endings={
   shore:sea.dialogues.slice(50,60).map(row=>row.text.split('\n')),
   nap:sea.dialogues.slice(60,64).map(row=>row.text.split('\n')),
   flight:sea.dialogues.slice(64,67).map(row=>row.text.split('\n')),
   letter:sea.dialogues.slice(67,70).map(row=>row.text.split('\n')),
   lean:sea.dialogues.slice(70,73).map(row=>row.text.split('\n'))
 };
 let readMoon=false;
 const log=readList('catFarewells');
 function lastWords(){
   const scene=dozing?'nap':flying?'flight':readMoon?'letter':main.classList.contains('catLean')?'lean':'shore';
   // Alternate special lines with ordinary ones to keep repeated visits varied.
   const key=scene!=='shore'&&log.at(-1)?.key===scene?'shore':scene;
   const pool=endings[key],seen=log.filter(row=>row?.key===key).slice(1-pool.length);
   let options=pool.filter(([first])=>!seen.some(row=>row.first===first));
   if(!options.length)options=pool;
   const pair=options[Math.floor(Math.random()*options.length)];
   log.push({key,first:pair[0]});
   if(log.length>45)log.shift();
   try{localStorage.setItem('wenjuhai.catFarewells',JSON.stringify(log))}catch{}
   return pair;
 }
 function farewell(){
   if(!aboard||leaving||paused){normal();return}
   leaving=true;stopIdle();quiet();watch(true);
   for(const el of [boat,moon,white,cat25])el.inert=true;
   const [first,second]=lastWords();
   const beat=Math.max(1300,first.length*155);
   say('Black',first);
   bye=setTimeout(()=>say('Black',second),beat);
   departure=setTimeout(normal,beat+Math.max(1800,second.length*165));
 }
 let flying=false,aboard=false;
 function altitude(up){
   flying=up;
   boat.setAttribute('aria-pressed',String(up));
   boat.title=up?'让游轮落回海面':'让游轮升空';
   boat.setAttribute('aria-label',boat.title);
   boat.querySelector('span').textContent=up?'降落':'起飞';
 }
 boat.onclick=()=>{desktopSounds.sea('sail');quiet();scheduleRest();altitude(!flying);occasion=flying?'flight':'dock'};
 moon.onclick=()=>{quiet();readMoon=true;occasion='moon';readLeaf(6);
 };
 function voyage(){
   const active=extra&&plate.lightMix&&main.style.getPropertyValue('--golden')==='1';
   if(aboard===active)return;
   aboard=active;
   main.classList.toggle('aboard',active);
   island.hidden=boat.hidden=moon.hidden=white.hidden=cat25.hidden=$('#boatMirror').hidden=!active;
   if(active){
     previousLeaf=found.at(-1);recalled=false;readMoon=false;visits++;remember();greeted=false;flightTurn=false;romance=true;occasion='';
     pets=0;pose('sit');scheduleRest();
   }else{
     stopIdle();quiet();watch(false);pose('sit');touches=0;
   }
   if(!active){altitude(false);return}
 }
 plate.addEventListener('paint',()=>{
   voyage();
   if(main.style.getPropertyValue('--golden')==='0')main.classList.remove('leaving');
 });
 let taps=0,when=-Infinity,travel=0;
 $('.cat').addEventListener('click',()=>{
   const now=performance.now();taps=now-when<1800?taps+1:1;when=now;
   if(visits&&taps===1&&Math.random()<.25)$('#meow').textContent='今天的三圈，还算数吗？';
   if(taps>=4)$('#meow').textContent=taps>=6?'……罐头呢？':'摸够了没？';
 });
 // Roll once on entry, even when the clock updates every frame.
 const nightEvents=[
   {button:$('#phantom'),until:180,chance:Number(leaves[4].chance)/100,inside:false},
   {button:$('#crtNote'),until:60,chance:Number(leaves[5].chance)/100,inside:false}
 ];
 function signals(){
   const m=Number($('#skyRing').getAttribute('aria-valuenow')??-1);
   for(const event of nightEvents){
     const inside=m>=0 && m<event.until;
     if(!inside)event.button.hidden=true;
     else if(!event.inside)event.button.hidden=Math.random()>=event.chance;
     event.inside=inside;
   }
   if(reduced.matches||main.classList.contains('paused'))air();
 }
 new MutationObserver(signals).observe($('#skyRing'),{attributes:true,attributeFilter:['aria-valuenow']});
 $('#skyRing').addEventListener('ringstep',e=>{
   if(extra)return;
   const segment=Math.floor(Math.abs(travel)/720);
   travel+=e.detail;
   if(Math.abs(travel)<4316 && Math.floor(Math.abs(travel)/720)>segment)desktopSounds.sea('turn');
   document.dispatchEvent(new CustomEvent('sea:turn',{detail:Math.min(1,Math.abs(travel)/4316)}));
   if(Math.abs(travel)>=4316){
     desktopSounds.sea('arrive');
     travel=0;extra=true;box=null;
     document.dispatchEvent(new CustomEvent('sea:hour',{detail:true}));
     main.dataset.island=String(chooseIsland());
     island.setAttribute('aria-label','读一读 · '+leaves[main.dataset.island].title);
     main.classList.add('extra-hour');main.classList.remove('leaving');coastItems.forEach(el=>el.inert=true);lightUp();$('#returnHour').hidden=false;
     $('#returnHour').focus({preventScroll:true});sync();
   }
 });
 for(const b of document.querySelectorAll('[data-at],#resetSky,#light'))b.addEventListener('click',()=>travel=0);
 function normal(){
   if(!extra)return;
   clearTimeout(departure);clearTimeout(bye);leaving=false;
   for(const el of [boat,moon,white,cat25])el.inert=false;
   desktopSounds.sea('depart');
   extra=false;document.dispatchEvent(new CustomEvent('sea:hour',{detail:false}));main.classList.remove('extra-hour');coastItems.forEach(el=>el.inert=false);voyage();if(+main.style.getPropertyValue('--golden')>0)main.classList.add('leaving');lightUp(true);$('#returnHour').hidden=true;
   $('#skyRing').focus({preventScroll:true});sync();
 }
 $('#returnHour').onclick=farewell;
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!book.open)normal()});
 // Make the glass itself the origin of the transition. Preserve normal link
 // behavior for new tabs, downloads, reduced motion and paused animation.
 let boot=null;
 function resetBoot(){
   if(!boot)return;
   clearTimeout(boot.timer);
   boot.layer?.remove();
   boot=null;
 }
 function finishBoot(){
   if(!boot||boot.done)return;
   boot.done=true;
   clearTimeout(boot.timer);
   boot.timer=setTimeout(resetBoot,3500);
   location.assign(boot.url);
 }
 function turnOn(e){
   const link=e.currentTarget;
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||
     link.hasAttribute('download')||link.target&&link.target!=='_self')return;
   e.preventDefault();
   if(boot){finishBoot();return}
   document.dispatchEvent(new Event('sea:boot'));desktopSounds.play('power',true);
   if(reduced.matches||paused){
     boot={url:link.href,timer:setTimeout(finishBoot,260)};
     return;
   }
   if(book.open)book.close();
   const bounds=$('.stage').getBoundingClientRect();
   const layer=document.createElement('div');
   layer.id='crtBoot';layer.setAttribute('role','status');layer.setAttribute('aria-label','旧电脑正在启动');
   layer.innerHTML='<div class="crtGlass"><div class="crtSignal"><span>Nowhere<span class="crtCursor">_</span></span></div></div>';
   // Screen corners on the 1672 × 941 plate, normalized for mobile cropping.
   const glass=layer.firstElementChild;
   const sx=bounds.width*.069/innerWidth,sy=bounds.height*.104/innerHeight;
   const x=bounds.left+bounds.width*.804-innerWidth/2;
   const y=bounds.top+bounds.height*.738-innerHeight/2;
   glass.style.setProperty('--origin','translate('+x+'px,'+y+'px) scale('+sx+','+sy+') skewX(-6deg) rotate(2deg)');
   document.body.append(layer);
   boot={layer,url:link.href,timer:setTimeout(finishBoot,1590)};
   layer.onclick=finishBoot;
 }
 for(const link of document.querySelectorAll('a[href="nowhere/index.html"]'))link.addEventListener('click',turnOn);
 document.addEventListener('keydown',e=>{
   if(!boot)return;
   if(e.key==='Escape'){e.preventDefault();resetBoot()}
   else if(e.key==='Enter'||e.key===' '){e.preventDefault();finishBoot()}
 });
 window.addEventListener('pagehide',resetBoot);
 window.addEventListener('pageshow',resetBoot);

 size();apply();signals();
})();





