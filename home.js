const $ = selector => document.querySelector(selector);
const book = $('dialog');
const content = window.NOWHERE_CONTENT;
const sea=window.SEA_DATA;
const profile=sea.site;
document.title=profile.title+' · 私人影集';
$('h1').firstChild.nodeValue=profile.title;
$('.stamp').textContent=profile.signature;
$('.stamp').hidden=!profile.signature;
if(profile.title.length>3)$('h1').style.fontSize='min('+((matchMedia('(max-aspect-ratio:6/5)').matches?72:22)/profile.title.length)+'vw,'+(280/profile.title.length)+'px,'+(30/profile.title.length)+'svh)';
$('.intro p').textContent=profile.intro;
$('.intro p').style.whiteSpace='pre-line';
$('#about h3').textContent='你好，我是'+profile.title+'。';
document.querySelectorAll('#about p').forEach(p=>p.remove());
for(const line of profile.about.split('\n')){
  const node=document.createElement('p');
  node.textContent=line;
  $('#about a').before(node);
}
$('#radio a').hidden=!profile.link;
$('#radio a').href=profile.link;
$('#radio a').textContent='站外选曲 · '+profile.pick+' ↗';
$('footer button').lastChild.nodeValue=' '+(sea.album?.[0]?.title||'海上黄昏')+'　＋';
const photos = [
  ...(sea.album?.length?sea.album:[{image:'harbor.webp',title:'海上黄昏',text:''}]).map(i=>[i.image,i.title,i.text]),
  ...content.postcards.filter(card=>card.image).map(card=>['nowhere/'+card.image,card.title,card.text])
];
function readList(key){
  try{
    const data=JSON.parse(localStorage.getItem('wenjuhai.'+key));
    if(Array.isArray(data))return data;
  }catch{}
  return [];
}
function saveList(key,list,status){
  try{
    localStorage.setItem('wenjuhai.'+key,JSON.stringify(list));
    status.textContent='';
    return true;
  }catch{
    status.textContent='无法保存，请检查浏览器的本地存储权限和剩余空间。';
    return false;
  }
}
function readStore(key){
  try{
    const data=JSON.parse(localStorage.getItem('wenjuhai.'+key));
    if(data&&typeof data==='object'&&!Array.isArray(data))return data;
  }catch{}
  return null;
}
function writeStore(key,value){
  try{
    localStorage.setItem('wenjuhai.'+key,JSON.stringify(value));
    return true;
  }catch{
    return false;
  }
}
function removeStore(key){
  try{
    localStorage.removeItem('wenjuhai.'+key);
  }catch{}
}
const oldAlbumPaths={"inlay.webp": "media/beec1f3fcbeaa03e7315b57ba04647d5.webp", "mist.webp": "media/c2066cbbd31c076ec39e5c54199aadd9.webp", "open-sea.webp": "media/8c03e275423982ddd076f7db9aac6a22.webp", "gate.webp": "media/694bcea1bdffbcdd4c201d2037ab4ffb.webp", "courtyard.webp": "media/967943c1e9bfbd2b485df5350441e065.webp"};
let index=0, favorites=readList('favorites').map(src=>oldAlbumPaths[src]||src), filtered=false;
function selection(){return filtered?photos.filter(([src])=>favorites.includes(src)):photos}
const sheet=$('#contactSheet');
function setGrid(open){
  sheet.hidden=!open;
  $('#overview').setAttribute('aria-expanded',String(open));
  $('#overview').textContent=open?'返回单张':'▦　全部照片';
  $('#album figure').hidden=open;
  $('#album .controls').hidden=open;
  $('#favorite').hidden=open;
  if(open) renderGrid();
  book.scrollTop=0;
}
function renderGrid(){
  const tiles=selection().map(([src,title],i)=>{
    const tile=document.createElement('button');
    const img=new Image();
    img.alt='';img.loading='lazy';img.decoding='async';
    const thumb=globalThis.SEA_THUMBS?.[src];
    if(thumb)img.onerror=()=>{img.onerror=null;img.src=src};
    img.src=thumb||src;
    tile.append(img,document.createTextNode(title));
    tile.setAttribute('aria-current',String(i===index));
    tile.onclick=()=>{desktopSounds.sea('photo');index=i;setGrid(false);showPhoto();$('#enlarge').focus({preventScroll:true})};
    return tile;
  });
  sheet.replaceChildren(...tiles);
}
function zoom(on){
  book.classList.toggle('zoomed',on);
  $('#enlarge').setAttribute('aria-label',on?'还原照片':'放大照片');
  book.scrollTop=0;
}
$('#overview').onclick=()=>setGrid(sheet.hidden);
let lastPhotoTouch=-Infinity;
$('#enlarge').onclick=e=>{
  // Touch is handled on release. Ignore its synthetic click, keeping keyboard activation.
  if(e.detail && performance.now()-lastPhotoTouch<550)return;
  zoom(!book.classList.contains('zoomed'));
};
book.oncancel=e=>{
  if(book.classList.contains('zoomed')){e.preventDefault();zoom(false)}
  else if(!sheet.hidden){e.preventDefault();setGrid(false)}
};
book.onclose=()=>{zoom(false);setGrid(false)};
function showPhoto(offset=0){
  if(offset)desktopSounds.sea('photo');
  const list=selection();
  index=(index+offset+list.length)%list.length;
  const [src,title,caption]=list[index];
  const saved=favorites.includes(src);
  $('#favorite').textContent=saved?'♥ 已收藏':'♡ 收藏';
  $('#favorite').setAttribute('aria-pressed',saved);
  $('#filter').textContent=filtered?'查看全部':'只看收藏';
  $('#filter').setAttribute('aria-pressed',filtered);
  $('#albumStatus').textContent='';
  if(!sheet.hidden) renderGrid();
  $('#shot').src=src;
  $('#shot').alt=title;
  $('figcaption h3').textContent=title;
  $('figcaption p').textContent=caption;
  $('#photoCount').textContent=String(index+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0');
}
$('#favorite').onclick=()=>{
  const src=selection()[index][0];
  const next=favorites.includes(src)?favorites.filter(s=>s!==src):[...favorites,src];
  if(!saveList('favorites',next,$('#albumStatus')))return;
  desktopSounds.sea(next.includes(src)?'saved':'select');
  favorites=next;
  if(!selection().length){filtered=false;index=photos.findIndex(p=>p[0]===src)}
  showPhoto();
};
$('#filter').onclick=()=>{
  const current=selection()[index];
  filtered=!filtered;
  if(!selection().length){
    filtered=false;
    $('#albumStatus').textContent='还没有收藏，点一下 ♡ 就能留下喜欢的照片。';
    return;
  }
  index=Math.max(0,selection().indexOf(current));
  showPhoto();
};
function wireNavigation(){
  for(const button of document.querySelectorAll('[data-page]')){
    if(button!==liner)button.onclick=()=>openPage(button);
  }
}
function openPage(button,silent=false){
    const page=button.dataset.page;
    if(!silent && button!==liner){
      const cue={album:'photo',bottles:'bottle',memory:'moon',radio:'select'}[page]||'page';
      desktopSounds.sea(cue);
    }
    $('#heading').textContent={...titles,notes:'时光轴',album:'影集',about:'关于我',mail:'灯塔信箱'}[page];
    if(page==='mail')renderLetters();
    for(const section of book.querySelectorAll('section')) section.hidden=section.id!==page;
    if(page==='album'){
      if(button.closest('footer') || button.classList.contains('gate')){index=0;filtered=false}
      showPhoto();
    }
    if(!book.open)book.showModal();
    visit(page);
    book.scrollTop=0;
}
$('#prev').onclick=()=>showPhoto(-1);
$('#next').onclick=()=>showPhoto(1);
$('#close').onclick=()=>book.close();
book.onclick=e=>{if(e.target===book)book.close()};
book.onkeydown=e=>{
  if($('#album').hidden||!sheet.hidden) return;
  if(e.key==='ArrowLeft') showPhoto(-1);
  if(e.key==='ArrowRight') showPhoto(1);
};
let swipe,dragged;
const shot=$('#shot');
shot.ontouchstart=e=>{
  dragged=false;
  swipe=e.touches.length===1?e.touches[0]:null;
};
shot.ontouchmove=e=>{
  if(!swipe||e.touches.length!==1){swipe=null;return}
  const t=e.touches[0];
  if(Math.hypot(t.clientX-swipe.clientX,t.clientY-swipe.clientY)>9)dragged=true;
};
shot.ontouchcancel=()=>{swipe=null};
shot.ontouchend=e=>{
  const from=swipe;
  swipe=null;
  if(!from || e.touches.length) return;
  const to=e.changedTouches[0], dx=to.clientX-from.clientX, dy=to.clientY-from.clientY;
  lastPhotoTouch=performance.now();
  if(e.cancelable)e.preventDefault();
  if(!dragged && Math.hypot(dx,dy)<=9){
    zoom(!book.classList.contains('zoomed'));
    return;
  }
  if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5){
    showPhoto(dx<0?1:-1);
  }
};
let timer;
$('.cat').onclick=()=>{
  clearTimeout(timer);
  $('#meow').textContent=['喵？','看海呢。','草地那边，屏幕还亮着。','花枝上挂着一小段从前。','听，汽笛把海叫醒了。'][Math.floor(Math.random()*5)];
  timer=setTimeout(()=>$('#meow').textContent='',2100);
  desktopSounds.meow('duskCat');
};

const stage = $('.stage'), motion = $('#motion');
motion.onclick=()=>{
  const paused=$('main').classList.toggle('paused');
  motion.setAttribute('aria-pressed',String(!paused));
  motion.title=paused?'继续动画':'暂停动画';
  motion.textContent=paused?'▶':'Ⅱ';
};
const music=$('#music'), tide=$('#tide'), horn=$('#horn'), liner=$('.liner');
const initialSong=Array.isArray(sea?.songs)?sea.songs.find(i=>i&&typeof i.audio==='string'&&i.audio.trim()):null;
function songUrl(src){
  return /^(tide|lantern)\.mp3$/.test(src)?src+'?v=radio7':src;
}
if(initialSong)tide.src=songUrl(initialSong.audio);
tide.volume=.48;
horn.volume=.21;
let listening=false, nextCall=12, playBlocked=false;
let onSoundState=null, onPreparePlay=null, onPersistAudio=null;
let getAudioTime=()=>tide.currentTime||0, hasPendingSeek=()=>false;
function audioDuration(){
  return Number.isFinite(tide.duration)&&tide.duration>0?tide.duration:96;
}
function scheduleCall(delay=12, base=getAudioTime()){
  nextCall=(base+delay)%audioDuration();
}
function soundState(active){
  listening=active;
  if(active)playBlocked=false;
  music.setAttribute('aria-pressed',String(active));
  $('#music b').textContent=active?'静音':'听海';
  if(!active){tide.pause();horn.pause()}
  if(onSoundState)onSoundState(active);
}
function playSea(){
  if(!tide.getAttribute('src')){soundState(false);return}
  if(onPreparePlay)onPreparePlay();
  const attempt=tide.play();
  if(attempt&&typeof attempt.catch==='function'){
    attempt.catch(error=>{
      if(error?.name!=='AbortError'&&listening){
        playBlocked=true;
        soundState(false);
        music.title='音乐未能播放，点击重试';
      }
    });
  }
}
function callShip(){
  if(document.hidden||!horn.paused||horn.muted)return;
  horn.currentTime=0;
  const attempt=horn.play();
  if(attempt&&typeof attempt.catch==='function')attempt.catch(()=>{});
  scheduleCall(54+Math.random()*22,tide.currentTime||0);
}
music.onclick=()=>{
  if(!tide.getAttribute('src'))return;
  if(listening){
    if(onPersistAudio)onPersistAudio(true,true);
    soundState(false);
  }else{
    soundState(true);
    scheduleCall(12);
    playSea();
  }
};
// Wait out a second tap so opening the chart does not sound the horn.
let hornTimer=0;
function cancelHorn(){
  clearTimeout(hornTimer);hornTimer=0;
}
function openChart(){
  cancelHorn();
  openPage(liner);
}
liner.addEventListener('click',event=>{
  if(event.detail===0||hornTimer){openChart();return}
  hornTimer=setTimeout(()=>{
    hornTimer=0;
    if(!book.open&&!liner.inert&&!document.hidden)callShip();
  },350);
});
liner.addEventListener('dblclick',event=>{
  event.preventDefault();
  if(!book.open)openChart();
});
document.addEventListener('visibilitychange',cancelHorn);

horn.onplaying=()=>liner.classList.add('calling');
horn.onpause=()=>liner.classList.remove('calling');
tide.ontimeupdate=()=>{
  if(listening&&!tide.paused&&!hasPendingSeek()&&Math.abs(tide.currentTime-nextCall)<.6) callShip();
};
function quiet(){tide.pause();horn.pause()}
function handlePageHide(){
  if(onPersistAudio)onPersistAudio(true);
  soundState(false);
}
function handlePageShow(event){
  if(event?.persisted)soundState(false);
}
function syncSea(){
  if(document.hidden){
    if(onPersistAudio)onPersistAudio(true);
    quiet();
  }else if(listening&&tide.paused){
    playSea();
  }
}
window.addEventListener('pagehide',handlePageHide);
window.addEventListener('pageshow',handlePageShow);
document.addEventListener('visibilitychange',syncSea);

const unlockDate=$('#letter input'), message=$('#letter textarea'), notice=$('#notice');
function day(offset=0){
  const d=new Date();
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function renderLetters(){
  unlockDate.min=day();
  if(!unlockDate.value)unlockDate.value=day(30);
  const letters=readList('letters');
  $('#letters').replaceChildren();
  for(const letter of letters){
    const row=document.createElement('article');
    const tools=document.createElement('div');
    tools.className='tools';
    const open=document.createElement('button'), remove=document.createElement('button');
    const locked=letter.date>day();
    open.textContent=letter.date+(locked?' · 等待拆信':' · 拆信');
    open.disabled=locked;
    remove.textContent='删除';
    const body=document.createElement('p');
    body.hidden=true;
    open.onclick=()=>{
      if(letter.date>day())return;
      body.textContent=letter.text;
      body.hidden=!body.hidden;
      open.textContent=letter.date+(body.hidden?' · 拆信':' · 收起');
    };
    remove.onclick=()=>{
      if(!confirm('确定删除这封信吗？删除后无法恢复。'))return;
      if(saveList('letters',readList('letters').filter(item=>item.id!==letter.id),notice))renderLetters();
    };
    tools.append(open,remove);
    row.append(tools,body);
    $('#letters').append(row);
  }
}
$('#letter').onsubmit=e=>{
  e.preventDefault();
  const text=message.value.trim();
  if(!text){notice.textContent='先写几句话吧。';return}
  if(unlockDate.value<day()){unlockDate.min=day();notice.textContent='请重新选择拆信日。';return}
  const letter={id:Date.now(),date:unlockDate.value,text};
  if(!saveList('letters',[letter,...readList('letters')],notice))return;
  e.target.reset();
  renderLetters();
  notice.textContent='信已封存，'+letter.date+' 可以拆开。';
};
