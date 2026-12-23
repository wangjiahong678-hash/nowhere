(()=>{
 const main=$('main'),canvas=$('#seasonAir'),g=canvas.getContext('2d');
 const options=[...document.querySelectorAll('.seasons button')],names=options.map(el=>el.dataset.season);
 const words=['春 · 窗外落着小雨，花瓣飘进了海里。','夏 · 白天看燕子，夜里等一盏一盏的萤火。','秋 · 风把一枚银杏叶夹进了信里。','冬 · 第一场雪，落到海上就不见了。'];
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
 $('#phantom').onclick=()=>note('PASSAGE   /   025','一张没有日期的船票','乘客一人，随行黑猫一只。\n\n船长说，海上的钟每天都慢一点。\n沿着那条像 ∞ 的航线，朝同一个方向绕三圈，你就能把攒下来的时间领走。');
 $('#crtNote').onclick=()=>note('INBOX   /   00:30','你那边天亮了吗？','我把那天的黄昏留在了桌面上。\n\n要是屏幕又闪了，就轻轻拍两下机箱，别把猫吵醒。\n\n还有，记得开窗。今天海风很好。');
 const boat=$('#skyShip'),moon=$('#skyLetter'),plate=$('#seaLight');
 const coastItems=[...$('.stage').querySelectorAll('.hotspot,.liner,#phantom,#crtNote')];

 const cat25=$('#witness'),whisper=$('#whisper');
 const white=$('#cloudCat');
 let speech,reply,touches=0;
 function callCat(isWhite){
   clearTimeout(reply);
   desktopSounds.meow(isWhite?'cloudCat':'duskCat');
   if(++touches%3===1)reply=setTimeout(()=>{
     if(aboard&&!document.hidden&&!book.open)desktopSounds.meow(isWhite?'duskCat':'cloudCat');
   },isWhite?680:1050);
 }
 // Each exchange can start with either cat. The other cat supplies the second line.
 const exchanges={
   black:[
     ['你那边，现在几点了？','别问啦，鱼都还没吃晚饭呢。'],
     ['你不在的时候，太阳也没有落下。','我拿胡须量过了，没动。'],
     ['你看，海面上少了一个倒影。','啊，你坐得太远了。往前挪挪？'],
     ['你把这扇窗关上，海还在吗？','在呀。上次我还掉下去了。'],
     ['我知道你又把时间拨回去了。','怪不得刚才那阵风又吹了一遍。'],
     ['其实，我也能看见你。','它刚才还以为你是只大猫。'],
     ['你读到这里，已经绕了三圈。','我追自己的尾巴也能绕三圈。'],
     ['你那边的夏天，也有蝉吗？','这儿的蝉只在午睡时唱歌。'],
     ['你把声音关小一点试试。','它想听听你那边的海。'],
     ['别急着关掉这个窗口。','等那滴水落进海里再走吧。'],
     ['听说你那边有明天。','那明天的太阳，还是这一颗吗？'],
     ['屏幕上那根毛，是我蹭的。','才怪。你的毛哪有这么长。']
   ],
   white:[
     ['岛上那棵松树，今天长高了一点。','你昨天也这么说。'],
     ['那座城里的人，怎么晾衣服呀？','夹紧一点。'],
     ['海里那只白猫，一直学我。','你先别动，看它怎么办。'],
     ['你坐这儿吧，桌子还热着。','小心键盘。上次它踩出了三个夏天。'],
     ['我捡到一小块夕阳。','它说的是键盘底下那片橘子皮。'],
     ['等风小一点，我想跳到那座岛上。','先从桌子跳到椅子上试试。'],
     ['你闻到了吗？是晒过的窗帘。','这件事，屏幕暂时还做不到。'],
     ['那三只鸟是不是认错路了？','它们在等最后一个人放学。'],
     ['月亮白天也上班，辛苦啦。','它说今天算加班。'],
     ['灯塔刚才朝我眨眼了。','你也眨一下。礼貌点。'],
     ['我的尾巴碰着你了吗？','它给你留了半张桌子。'],
     ['我只在这一个小时里醒着。','它睡着的时候，我替它看海。']
   ],
   flightBlack:[
     ['你刚刚把船从海里拎起来了。','再高点，它就能靠岸啦。'],
     ['你那边的船，也这么走吗？','走水路会弄湿脚呀。'],
     ['船票背面写着，终点是昨天。','那我得去拿落在昨天的小鱼干。']
   ],
   flightWhite:[
     ['船开去给岛上的树送雨了。','它顺路还捎了一封信。'],
     ['你看，海里那艘也在往下开！','它们约好在另一边碰头。'],
     ['坐到最上面，能摸到月亮吗？','够不到。你得站起来。']
   ],
   moonBlack:[
     ['那封信里没写收件人。','可你一来，月亮就亮了。'],
     ['你读信的时候，我听见了翻页声。','那是我踩到了树叶。']
   ],
   moonWhite:[
     ['月亮里有信？我一直以为是蛋黄。','所以我才不让它舔。'],
     ['回信要贴几颗星星？','一颗就够。寄得很近。']
   ],
   dockBlack:[['船回来了。你呢？','来了呀，就坐在我们旁边。']],
   dockWhite:[['嘘，船刚刚睡着。','你小声点，别再把它点醒了。']]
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
 const privateLines=[
   '她不知道外面还有二十四个小时。',
   '对她来说，我们从来没有分开过。',
   '你离开以后，我就得回去看那片海了。',
   '别告诉她，好吗？',
   '谢谢你，又转了三圈。'
 ];
 const together=[
   ['你压到我尾巴了。','哦。','……没让你坐那么远。'],
   ['你喜欢太阳还是月亮？','旁边这个。','我问的是天上的！','哦，那月亮。'],
   ['我们以后住在那座岛上好不好？','好。','你都没想！','你又不是第一次问。'],
   ['为什么这里一直是黄昏呀？','因为有人舍不得太阳落下。'],
   ['你一个人的时候都在做什么？','看海。','不会无聊吗？','习惯了。'],
   ['我们昨天也坐在这里吗？','嗯。','那明天呢？','也会的。']
 ];
 const greetings=[
   ['你在屏幕那边，对吧？','你在跟谁说话呀？','一个很远的朋友。'],
   ['上一次来的，也是你吧？','是上次那个朋友吗？','嗯，他又给我们带来了一小时。'],
   ['又是你。这次准备待多久？','我给你留的位置还在。','她每天都给你留着。']
 ];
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
   clearTimeout(speech);clearTimeout(reply);pending=null;whisper.textContent='';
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
   shore:[
     ['回去吧。','我再陪她坐一会儿。'],
     ['等一下。','……算了，路上小心。'],
     ['你那边要是天黑了，','记得开灯。'],
     ['下回不用敲门。','转三圈，我就知道是你。'],
     ['你先走。','我想看看你那边的天色。'],
     ['别担心。','这片海我认得路。'],
     ['刚才那阵风，','替我带到你那边去吧。'],
     ['趁她还在看海，','咱们悄悄说声再见。'],
     ['今天就到这里吧。','剩下的，留给下次见面。'],
     ['我数到三，你就走。','一，二……二。']
   ],
   nap:[
     ['轻一点。','她刚睡着。'],
     ['她说梦里有座岛。','让她多待会儿吧。'],
     ['这次换我守着她。','你也早点休息。'],
     ['她要是问你去哪儿了，','我就说，你去寄信了。']
   ],
   flight:[
     ['船还在天上呢。','没事，我等它靠岸。'],
     ['你先走吧。','我们坐下一班。'],
     ['要是窗外有汽笛声，','记得抬头看一眼。']
   ],
   letter:[
     ['信读完了？','回信不急，月亮认得你。'],
     ['替我保管那封信。','别让海风吹跑了。'],
     ['信封背面还有点空。','我留给你写明天。']
   ],
   lean:[
     ['她靠得这么近，','我就不起身送你了。'],
     ['嘘，别告诉她。','其实是我先挪过来的。'],
     ['我的尾巴又被压住了。','……也挺好。']
   ]
 };
 let readMoon=false;
 const log=readList('catFarewells');
 function lastWords(){
   const scene=dozing?'nap':flying?'flight':readMoon?'letter':main.classList.contains('catLean')?'lean':'shore';
   // Alternate special lines with ordinary ones to keep repeated visits varied.
   const key=scene!=='shore'&&log.at(-1)?.key===scene?'shore':scene;
   const pool=endings[key],seen=log.filter(row=>row?.key===key).slice(1-pool.length);
   const options=pool.filter(([first])=>!seen.some(row=>row.first===first));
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
 boat.onclick=()=>{quiet();scheduleRest();altitude(!flying);occasion=flying?'flight':'dock'};
 moon.onclick=()=>{quiet();readMoon=true;occasion='moon';note('25:00   /   月光来信','给还没走的你','时间走到了尽头。\n可你似乎还不想回去。\n\n那就再待一会儿吧。');
 };
 function voyage(){
   const active=extra&&plate.lightMix&&main.style.getPropertyValue('--golden')==='1';
   if(aboard===active)return;
   aboard=active;
   main.classList.toggle('aboard',active);
   boat.hidden=moon.hidden=white.hidden=cat25.hidden=$('#boatMirror').hidden=!active;
   if(active){
     readMoon=false;visits++;remember();greeted=false;flightTurn=false;romance=true;occasion='';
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
   if(visits&&taps===1&&Math.random()<.25)$('#meow').textContent='今天……还转吗？';
   if(taps>=4)$('#meow').textContent=taps>=6?'……罐头呢？':'摸够了没？';
 });
 // Roll once on entry, even when the clock updates every frame.
 const nightEvents=[
   {button:$('#phantom'),until:180,chance:0.30,inside:false},
   {button:$('#crtNote'),until:60,chance:0.40,inside:false}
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
   travel+=e.detail;
   if(Math.abs(travel)>=4316){
     travel=0;extra=true;box=null;
     main.dataset.island=String(Math.floor(Math.random()*4));
     main.classList.add('extra-hour');main.classList.remove('leaving');coastItems.forEach(el=>el.inert=true);lightUp();$('#returnHour').hidden=false;
     $('#returnHour').focus({preventScroll:true});sync();
   }
 });
 for(const b of document.querySelectorAll('[data-at],#resetSky,#light'))b.addEventListener('click',()=>travel=0);
 function normal(){
   if(!extra)return;
   clearTimeout(departure);clearTimeout(bye);leaving=false;
   for(const el of [boat,moon,white,cat25])el.inert=false;
   extra=false;main.classList.remove('extra-hour');coastItems.forEach(el=>el.inert=false);voyage();if(+main.style.getPropertyValue('--golden')>0)main.classList.add('leaving');lightUp(true);$('#returnHour').hidden=true;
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
   desktopSounds.play('power',true);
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





