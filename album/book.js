const oldAlbumPaths={"inlay.webp": "media/beec1f3fcbeaa03e7315b57ba04647d5.webp", "mist.webp": "media/c2066cbbd31c076ec39e5c54199aadd9.webp", "open-sea.webp": "media/8c03e275423982ddd076f7db9aac6a22.webp", "gate.webp": "media/694bcea1bdffbcdd4c201d2037ab4ffb.webp", "courtyard.webp": "media/967943c1e9bfbd2b485df5350441e065.webp"};
// The book and the full-screen viewer share one selection and one image.
const photoAlbum=(()=>{
  const album=$('#album'), sheet=$('#contactSheet'), spread=$('#spread');
  const viewer=$('#enlarge'), shot=$('#shot'), finePhoto=$('#finePhoto');
  const status=$('#albumStatus'), directory=$('#directory'), clock=$('#bookLights');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const single=matchMedia('(max-aspect-ratio: 11/10)');
  const pictures=[
    ...sea.album.map(p=>({...p,roll:p.roll||'coast'})),
    ...content.postcards.filter(p=>p.image).map(p=>({...p,roll:'cards',image:'nowhere/'+p.image}))
  ];
  const years=[...new Set(pictures.map(p=>p.taken?.slice(0,4)).filter(Boolean))].sort();
  const names={life:'实拍',coast:'海岸',cards:'明信片',saved:'收藏'};
  const today=new Date(), seasonDay=[today.getMonth()+1,today.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
  const anniversary=pictures.filter(p=>p.roll==='life'&&p.taken?.slice(5,10)===seasonDay&&Number(p.taken.slice(0,4))<today.getFullYear());
  const savedPage=readStore('albumPage')||{};
  let favorites=readList('favorites').map(src=>oldAlbumPaths[src]||src);
  let volume=savedPage.volume||'life',index=0, opened=false, browsing, fadeTimer,turning;
  function pages(key){
    if(key==='saved')return pictures.filter(p=>favorites.includes(p.image));
    if(key==='undated')return pictures.filter(p=>p.roll==='life'&&!p.taken);
    if(years.includes(key))return pictures.filter(p=>p.taken?.startsWith(key)).sort((a,b)=>a.taken.localeCompare(b.taken));
    return pictures.filter(p=>p.roll===key);
  }
  function selection(){return pages(volume)}
  if(!selection().length) volume=pictures[0].roll;
  index=Math.max(0,selection().findIndex(p=>p.image===savedPage.image));
  // Highlight a memory once a day without disturbing the order of the roll.
  const dateKey=today.getFullYear()+'-'+seasonDay;
  function offerMemory(){
    if(!anniversary.length||readStore('anniversary')?.date===dateKey)return;
    volume='life';index=selection().indexOf(anniversary[0]);
    writeStore('anniversary',{date:dateKey});
  }
  $('#bookName').textContent=profile.title;
  const seal=$('#spread .stamp');
  seal.textContent=profile.signature;seal.hidden=!profile.signature;
  for(const mark of document.querySelectorAll('.seaMark')){
    const svg=$('header svg').cloneNode(true);
    svg.setAttribute('aria-hidden','true');svg.removeAttribute('width');mark.append(svg);
  }
  function button(label,fn){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.onclick=fn;return b;
  }
  function thumbnail(item,lazy){
    const img=new Image();img.alt='';img.decoding='async';
    if(lazy)img.loading='lazy';
    const src=item.image;
    const thumb=globalThis.SEA_THUMBS?.[src];
    if(thumb)img.onerror=()=>{img.onerror=null;img.src=src};
    img.src=thumb||src;
    return img;
  }
  function makeYears(){
    $('#yearTabs').replaceChildren(...years.map(y=>{
      const b=button(y,()=>catalog(y));b.title='查看 '+y+' 年';b.setAttribute('aria-label',b.title);return b;
    }));
  }
  makeYears();
  function catalog(key=volume){
    showClock(false);browsing=key;
    const items=pages(key);
    const nav=([k,name])=>{
      const b=button(name,()=>catalog(k));
      b.setAttribute('aria-pressed',String(k===key));b.dataset.roll=k;return b;
    };
    $('#rollTabs').replaceChildren(...Object.entries(names).filter(([k])=>k==='saved'||pages(k).length).map(nav));
    const yearItems=years.map(y=>[y,y]);
    if(pages('undated').length)yearItems.push(['undated','未注明日期']);
    $('#indexYears').replaceChildren(...yearItems.map(nav));
    sheet.replaceChildren(...items.map((item,i)=>{
      const b=button('',()=>{
        desktopSounds.sea('photo');
        volume=key;index=i;setGrid(false);showPhoto();viewer.focus({preventScroll:true});
      });
      const label=document.createElement('span');label.textContent=item.title;
      b.append(thumbnail(item,true),label);
      if(item.taken){
        const time=document.createElement('time');time.dateTime=item.taken;
        time.textContent=stamp(item.taken);b.append(time);
      }
      b.setAttribute('aria-current',String(item.image===shot.getAttribute('src')));
      return b;
    }));
    if(!items.length){
      const empty=document.createElement('p');
      empty.textContent='还没有收藏。读到喜欢的那张时，点一下书页上的书签。';
      sheet.append(empty);
    }
    setGrid(true);
    (directory.querySelector('[aria-pressed=true]')||$('#overview')).focus({preventScroll:true});
    sheet.scrollTop=0;
  }
  function setGrid(on){
    if(on)stopReel();
    status.textContent='';
    sheet.hidden=directory.hidden=!on;
    spread.hidden=$('#album .controls').hidden=on;
    $('#overview span').textContent=on?'返回':'目录';
    $('#overview').setAttribute('aria-expanded',String(on));
    book.classList.toggle('listing',on);
    book.scrollTop=0;
  }
  $('#overview').onclick=()=>{desktopSounds.sea('page');if(sheet.hidden)catalog();else setGrid(false)};
  function stamp(value){return value?value.slice(0,16).replaceAll('-','.').replace('T','　'):''}
  function strip(list){
    const first=Math.max(0,Math.min(index-1,list.length-3));
    const position=document.activeElement?.closest('#negative button');
    const row=$('#negative');
    row.replaceChildren(...list.slice(first,first+3).map((item,n)=>{
      const at=n+first;
      const b=button('',()=>at===index?zoom(true):showPhoto(at-index));
      b.setAttribute('aria-label',item.title);
      b.setAttribute('aria-current',String(index===at));
      b.append(thumbnail(item,false));return b;
    }));
    if(position)row.querySelector('[aria-current=true]').focus({preventScroll:true});
  }
  function bookmark(){
    const active=favorites.includes(selection()[index].image);
    const b=$('#favorite');
    b.setAttribute('aria-pressed',String(active));
    b.title=active?'取消收藏':'收藏到这台设备';
    b.setAttribute('aria-label',b.title);
  }
  $('#favorite').onclick=()=>{
    const item=selection()[index], src=item.image;
    const next=favorites.includes(src)?favorites.filter(s=>s!==src):[...favorites,src];
    if(!saveList('favorites',next,status))return;
    favorites=next;
    desktopSounds.sea(next.includes(src)?'saved':'select');
    if(volume==='saved'){
      if(!selection().length){volume=item.roll;index=selection().indexOf(item)}
      else index=Math.min(index,selection().length-1);
      showPhoto();
    }else bookmark();
  };
  function turnPage(dir){
    if(reduced.matches||$('main').classList.contains('paused'))return;
    turning?.remove();
    const leaf=document.createElement('div');
    leaf.className='turning '+(dir>0?'forward':'backward');
    leaf.setAttribute('aria-hidden','true');
    $('#desk').after(leaf);turning=leaf;
    const end=single.matches?92:178;
    leaf.style.setProperty('--fold',dir>0?'90deg':'270deg');
    // Curl the free edge while keeping the binding fixed.
    const edge=dir>0?'right':'left';
    const fold=Array.from({length:15},(_,i)=>{
      const t=i/14, bend=Math.sin(Math.PI*t);
      const rim=Array.from({length:13},(_,j)=>{
        const u=j/12, v=bend*(1-Math.cos(u*Math.PI))*1.65;
        return [100*(edge==='right'?u:1-u),v];
      });
      const top=rim.map(([x,v])=>x+'% '+v+'%');
      const bottom=rim.reverse().map(([x,v])=>x+'% '+(100-v*.55)+'%');
      return {clipPath:'polygon('+top.concat(bottom).join(',')+')'};
    });
    leaf.animate(fold,{duration:560,easing:'ease-in-out'});
    const flip=leaf.animate([
      {transform:'perspective(1800px) rotateY(0deg)',opacity:0},
      {opacity:.92,offset:.13},
      {transform:'perspective(1800px) rotateY('+(-dir*end*.46)+'deg)',opacity:.97,offset:.45},
      {transform:'perspective(1800px) rotateY('+(-dir*end)+'deg)',opacity:0}
    ],{duration:560,easing:'cubic-bezier(.28,.4,.23,1)'});
    flip.onfinish=()=>leaf.remove();
    spread.animate([{opacity:.23},{opacity:1}],{duration:365,easing:'ease-out'});
  }
  const reel=$('#showReel');
  let timer=null, remaining=0;
  function stopReel(){
    clearInterval(timer);timer=null;
    reel.setAttribute('aria-pressed','false');reel.title='自动放映';
  }
  reel.onclick=()=>{
    if(timer!==null){stopReel();return}
    showClock(false);
    remaining=selection().length;
    reel.setAttribute('aria-pressed','true');reel.title='停止放映';
    timer=setInterval(()=>{
      if(document.hidden||!shot.complete)return;
      if(--remaining===0){stopReel();return}
      showPhoto(1,true);
    },7000);
  };
  function showPhoto(offset=0,projecting=false){
    if(!projecting)stopReel();
    const list=selection(),zoomed=book.classList.contains('zoomed');
    if(!list.length)return;
    if(offset&&list.length>1){
      desktopSounds.sea(zoomed?'photo':'page');
      if(!zoomed)turnPage(Math.sign(offset));
    }
    index=(index+offset+list.length)%list.length;
    const item=list[index],src=item.image;
    writeStore('albumPage',{image:src,volume});
    bookmark();strip(list);wake();
    status.textContent='';
    if(shot.getAttribute('src')!==src){
      resetLens();
      const variant=globalThis.SEA_VARIANTS?.[src]||(/^nowhere\/assets\/scene\/(field|cloudy|rain)\.webp$/.test(src)?src.replace('.webp','.avif'):'');
      if(variant)finePhoto.srcset=variant;else finePhoto.removeAttribute('srcset');
      shot.onerror=()=>{
        if(finePhoto.hasAttribute('srcset'))finePhoto.removeAttribute('srcset');
        else {viewer.style.removeProperty('--wash');status.textContent='这张照片暂时没有加载出来。'}
      };
      shot.onload=()=>{
        viewer.style.setProperty('--wash','url('+JSON.stringify(shot.currentSrc)+')');
        viewer.style.setProperty('--photoRatio',shot.naturalWidth/shot.naturalHeight);
        if(book.classList.contains('zoomed'))positionPhoto();
      };
      shot.src=src;
    }
    shot.alt=item.title;
    if(zoomed)$('#heading').textContent=item.title;
    $('#photoTitle').textContent=item.title;
    $('#photoTitle').style.setProperty('--letters',Math.max(6,Math.min(12,Array.from(item.title).length)));
    $('#spread figcaption p').textContent=item.text;
    $('#spread figcaption').scrollTop=0;
    $('#shotDate').textContent=(anniversary.includes(item)?'那年今日 · ':'')+stamp(item.taken);
    reel.disabled=list.length<2;
    $('#yearTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',String(item.taken?.startsWith(b.textContent)||false)));
    $('#photoCount').textContent=String(index+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0');
    $('#prev').disabled=$('#next').disabled=list.length<=1;
    syncFooter();
  }
  function syncFooter(){
    const item=selection()[index];
    if(!item)return;
    $('footer .dot').nextSibling.nodeValue=String(index+1).padStart(2,'0')+' ';
    $('footer button').lastChild.nodeValue=' '+item.title+'　＋';
  }
  syncFooter();
  function wake(){
    clearTimeout(fadeTimer);book.classList.remove('quiet');
    if(book.classList.contains('zoomed')&&!reduced.matches)
      fadeTimer=setTimeout(()=>{if(!book.matches(':has(button:focus-visible)'))book.classList.add('quiet')},3000);
  }


const pointers=new Map();
let scale=1, tx=0, ty=0, dragStart, moved=false, lastPhotoTouch=-Infinity;
function positionPhoto(){
  // Bound movement by the fitted photograph, excluding the empty margins.
  const w=viewer.clientWidth,h=viewer.clientHeight;
  const fit=Math.min(w/(shot.naturalWidth||1),h/(shot.naturalHeight||1));
  const bottom=(h+fit*shot.naturalHeight)/2;
  const room=scale===1 && shot.naturalHeight && h-bottom>135;
  viewer.parentElement.classList.toggle('captionRoom',Boolean(room));
  if(room)viewer.parentElement.style.setProperty('--pictureBottom',bottom+'px');
  const bound=(n,size,space)=>Math.sign(n)*Math.min(Math.abs(n),Math.max(0,(size*fit*scale-space)/2));
  tx=bound(tx,shot.naturalWidth,w);
  ty=bound(ty,shot.naturalHeight,h);
  shot.style.transform=scale===1?'':'translate('+tx+'px,'+ty+'px) scale('+scale+')';
  viewer.classList.toggle('panning',scale>1);
  $('#resetPhoto').textContent=Math.round(scale*100)+'%';
  $('#smaller').disabled=scale<=1;
  $('#larger').disabled=scale>=4;
}
function magnify(next,x=0,y=0){
  const factor=Math.min(4,Math.max(1,next))/scale;
  tx=x-(x-tx)*factor;
  ty=y-(y-ty)*factor;
  scale=Math.max(1,Math.min(4,next));
  positionPhoto();
}
function resetLens(){
  pointers.clear();
  tx=ty=0;scale=1;
  viewer.classList.remove('dragging');
  positionPhoto();
}
function zoom(on){
  stopReel();
  book.classList.toggle('zoomed',on);
  wake();
  viewer.setAttribute('aria-label',on?'还原照片':'放大照片');
  if(!$('#album').hidden)$('#heading').textContent=on?shot.alt:'影集';
  resetLens();
  book.scrollTop=0;
  if(on) viewer.focus({preventScroll:true});
}
$('#leaveZoom').onclick=()=>{zoom(false);viewer.focus({preventScroll:true})};
$('#smaller').onclick=()=>magnify(scale/1.5);
$('#larger').onclick=()=>magnify(scale*1.5);
$('#resetPhoto').onclick=resetLens;
window.addEventListener('resize',()=>{if(book.classList.contains('zoomed'))positionPhoto()});
viewer.addEventListener('wheel',e=>{
  if(!book.classList.contains('zoomed')||e.ctrlKey)return;
  e.preventDefault();
  const r=viewer.getBoundingClientRect();
  magnify(scale*Math.exp(-Math.sign(e.deltaY)*.15),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
},{passive:false});
function span(){
  const [a,b]=pointers.values();
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
}
viewer.onpointerdown=e=>{
  if(!book.classList.contains('zoomed')||e.button!==0||pointers.size>=2)return;
  viewer.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,e);
  if(pointers.size===1){dragStart=e;moved=false}
  else moved=true;
  viewer.classList.add('dragging');
};
viewer.onpointermove=e=>{
  const last=pointers.get(e.pointerId);
  if(!last)return;
  const pinch=pointers.size===2?span():null;
  pointers.set(e.pointerId,e);
  if(pinch){
    const now=span(), r=viewer.getBoundingClientRect();
    tx+=now.x-pinch.x;ty+=now.y-pinch.y;
    magnify(scale*now.d/pinch.d,now.x-r.left-r.width/2,now.y-r.top-r.height/2);
  }else if(scale>1){
    tx+=e.clientX-last.clientX;ty+=e.clientY-last.clientY;
    positionPhoto();
  }
  if(dragStart&&Math.hypot(e.clientX-dragStart.clientX,e.clientY-dragStart.clientY)>8)moved=true;
};
viewer.onpointerup=viewer.onpointercancel=viewer.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return;
  if(pointers.size){dragStart=null;return}
  viewer.classList.remove('dragging');
  if(moved||e.type!=='pointerup')lastPhotoTouch=performance.now();
  if(e.type==='pointerup'&&scale===1&&dragStart){
    const dx=e.clientX-dragStart.clientX,dy=e.clientY-dragStart.clientY;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){lastPhotoTouch=performance.now();showPhoto(dx<0?1:-1)}
  }
};
  // The same weights that paint the sky determine the paper's reflected light.
  // Compute the warm pool once at low resolution. The original photos stay untinted.
  const sky=$('#seaLight'), lamp=$('#lamp'), screen=$('#lamplight'), ctx=screen.getContext('2d');
  const {width:w,height:h}=screen;
  const pixels=ctx.createImageData(w,h), tint=pixels.data;
  const maps=Array.from({length:5},()=>new Uint8ClampedArray(w*h*3));
  function mapLighting(){
    const mobile=single.matches;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x/w,v=y/h,i=(y*w+x)*3;
      const dx=(u-(mobile?.415:.065))*(mobile?.68:1.44),dy=v-.10;
      const distance=dx*dx+dy*dy;
      const pool=1/(1+distance*(mobile?2.2:1.38));
      const edge=Math.max(0,Math.min(1,Math.min(u-.025,.95-u,v-.105,.9-v)*32));
      const fill=.36+.64*edge;
      const sun=Math.max(0,1-1.25*Math.hypot(u-.08,v-.22));
      maps[0].set([72+fill*99+pool*119,94+fill*58+pool*79,140+fill*3+pool*8],i);
      maps[4].set([92+fill*77,113+fill*65,150+fill*42],i);
      maps[1].set([225+sun*30,237+sun*16,255-sun*19],i);
      maps[2].set([255,255,255],i);
      maps[3].set([248+sun*18,222+sun*18,202-sun*8],i);
    }
  }
  mapLighting();
  const phases=['night','dawn','day','dusk'];
  let manual=null;
  lamp.onclick=()=>{
    manual=lamp.getAttribute('aria-pressed')!=='true';
    desktopSounds.sea(manual?'lampOn':'lampOff');
    illuminate();
  };
  function illuminate(){
    if(!opened)return;
    const weights=sky.lightMix||phases.map(k=>Number(k===stage.dataset.light));
    const [n,a,d,s]=weights;
    const theme=phases[weights.indexOf(Math.max(...weights))]||'day';
    if(!sky.lightMix&&!weights.some(Boolean))return;
    const brightness=manual===null?Math.min(1,n*1.35):Number(manual);
    const lit=manual===null?n:brightness;
    for(let i=0,j=0;i<tint.length;i+=4,j+=3){
      for(let k=0;k<3;k++)tint[i+k]=maps[0][j+k]*Math.min(n,lit)+maps[4][j+k]*Math.max(0,n-lit)+(maps[1][j+k]*a+maps[2][j+k]*d+maps[3][j+k]*s)*(1-.32*lit)+maps[0][j+k]*.32*Math.max(0,lit-n);
      tint[i+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    lamp.setAttribute('aria-pressed',String(brightness>.45));
    lamp.title=brightness>.45?'关灯':'开灯';
    book.style.setProperty('--glow',brightness);
    book.dataset.phase=theme;
    const picked=previewMinute!==null?theme:light.value;
    for(const b of clock.children)b.setAttribute('aria-pressed',String(b.dataset.sky===picked));
    $('#phaseButton').title='海岸与书桌光线 · '+$('#moment').textContent;
  }
  single.addEventListener('change',()=>{mapLighting();illuminate()});
  sky.addEventListener('paint',illuminate);
  function showClock(on){
    if(on)stopReel();
    clock.hidden=!on;
    $('#phaseButton').setAttribute('aria-expanded',String(on));
  }
  $('#phaseButton').onclick=()=>showClock(clock.hidden);
  for(const b of clock.children)b.onclick=()=>{
    manual=null;showClock(false);
    $('#phaseButton').focus({preventScroll:true});
    // Sample a time on the same ring, without overwriting the visitor's saved preference.
    if(b.dataset.sky==='auto')$('#resetSky').click();
    else{previewMinute=Array.from(buttonsForTime).find(([,name])=>name===b.dataset.sky)[0];lightUp(true)}
    illuminate();
  };
  book.addEventListener('click',e=>{if(!e.target.closest('#bookMenu'))showClock(false)});
  $('#readFull').onclick=()=>zoom(true);
  viewer.onclick=e=>{
    if(e.detail&&performance.now()-lastPhotoTouch<500)return;
    if(scale>1){resetLens();return}
    zoom(!book.classList.contains('zoomed'));
  };
  $('#prev').onclick=()=>showPhoto(-1);
  $('#next').onclick=()=>showPhoto(1);
  let swipe;
  spread.addEventListener('touchstart',e=>{
    swipe=!book.classList.contains('zoomed')&&e.touches.length===1&&!e.target.closest('#negative,#yearTabs,#favorite')?e.touches[0]:null;
  },{passive:true});
  spread.addEventListener('touchcancel',()=>{swipe=null});
  spread.addEventListener('touchend',e=>{
    const start=swipe;swipe=null;
    if(!start||e.touches.length||book.classList.contains('zoomed'))return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy)){
      lastPhotoTouch=performance.now();
      if(e.cancelable)e.preventDefault();
      showPhoto(dx<0?1:-1);
    }
  },{passive:false});
  book.addEventListener('pointermove',()=>{if(opened&&book.classList.contains('zoomed'))wake()});
  book.addEventListener('pointerdown',()=>{if(opened)wake()});
  book.addEventListener('keydown',e=>{
    if(!opened)return;
    wake();
    if(!sheet.hidden||!clock.hidden||e.ctrlKey||e.metaKey||e.altKey)return;
    if(book.classList.contains('zoomed')){
      if(e.key==='+'||e.key==='=')magnify(scale*1.5);
      if(e.key==='-')magnify(scale/1.5);
      if(e.key==='0')resetLens();
    }
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();showPhoto(e.key==='ArrowLeft'?-1:1);
    }
  });
  book.addEventListener('cancel',e=>{
    if(!opened)return;
    if(!clock.hidden){e.preventDefault();showClock(false);$('#phaseButton').focus()}
    else if(book.classList.contains('zoomed')){e.preventDefault();zoom(false)}
    else if(!sheet.hidden){e.preventDefault();setGrid(false);$('#overview').focus()}
  });
  book.addEventListener('close',()=>{
    if(!opened||book.open)return;
    stopReel();manual=null;opened=false;turning?.remove();clearTimeout(fadeTimer);
    book.classList.remove('reading','listing','zoomed','quiet');
    album.hidden=true;showClock(false);setGrid(false);resetLens();
    if(location.hash.startsWith('#album'))history.replaceState(null,'',location.pathname+location.search);
  });
  let targetPhoto;
  function jump(image){targetPhoto=pictures.find(p=>p.image===image)}
  function open(){
    if(targetPhoto){
      volume=targetPhoto.roll;index=selection().indexOf(targetPhoto);targetPhoto=null;
    }else offerMemory();opened=true;book.classList.add('reading');
    setGrid(false);illuminate();showPhoto();
  }
  function route(){
    const hit=location.hash.match(/^#album(?:\/(day|night|dawn|dusk))?$/);
    if(!hit||(book.open&&!opened))return;
    if(hit[1]){
      previewMinute=Array.from(buttonsForTime).find(([,mode])=>mode===hit[1])[0];
      lightUp();
    }
    if(!book.open)openPage($('nav [data-page=album]'),true);
  }
  window.addEventListener('hashchange',route);
  if(location.hash.startsWith('#album'))queueMicrotask(route);
  return {open,jump};
})();
