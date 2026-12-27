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
function wireNavigation(){
  for(const button of document.querySelectorAll('[data-page]')){
    if(button!==liner)button.onclick=()=>openPage(button);
  }
}
function openPage(button,silent=false){
    const page=button.dataset.page;
    if(page==='notes'){
      const source=button.closest('#memory')?fragment:null;
      if(book.open)book.close();
      road.open(source);return;
    }
    if(!silent && button!==liner){
      const cue={album:'photo',bottles:'bottle',memory:'moon',radio:'select'}[page]||'page';
      desktopSounds.sea(cue);
    }
    $('#heading').textContent={...titles,notes:'时光轴',album:'影集',about:'关于我',mail:'灯塔信箱'}[page];
    if(page==='mail')renderLetters();
    for(const section of book.querySelectorAll('section')) section.hidden=section.id!==page;
    if(page==='album')photoAlbum.open();
    if(!book.open)book.showModal();
    if(page==='album'){const label=$('#heading');label.tabIndex=-1;label.focus({preventScroll:true})}
    visit(page);
    book.scrollTop=0;
}
$('#close').onclick=()=>book.close();
book.onclick=e=>{if(e.target===book)book.close()};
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
