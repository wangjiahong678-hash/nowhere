const apps = {
  home:['首页','Home','welcome.exe'], about:['关于我','About','about.txt'],
  diary:['记录','Diary','diary.exe'], works:['作品','Works','works.exe'],
  guestbook:['留言板','Guestbook','guestbook.exe'], links:['友情链接','Links','links.url']
};
const extra = {note:'建站手记.txt',door:'System Message',crt:'Nowhere.exe',wallpaper:'wallpaper.png'};
const mobile = matchMedia('(max-width:700px), (max-width:1024px) and (max-height:500px), (max-width:1024px) and (pointer:coarse)');
const desk = document.querySelector('#desk'), menu = document.querySelector('#menu');
const windows = new Map();
const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused = false;
try {motionPaused = localStorage.getItem('nowhere.still') === 'yes'} catch {}
let layer = 1;
function icon(id){return 'assets/Nowhere-icons/'+id+'.png'}
function button(label){const el=document.createElement('button');el.textContent=label;return el}
for(const [id,[name,en]] of Object.entries(apps)){
  const shortcut=button('');shortcut.className='shortcut';shortcut.dataset.open=id;
  shortcut.innerHTML='<img alt="" src="'+icon(id)+'"><span>'+name+'</span><small>'+en+'</small>';
  document.querySelector('#icons').append(shortcut);
  const item=button(name);item.dataset.open=id;menu.append(item);
}
const wall=button('查看完整壁纸');wall.dataset.open='wallpaper';menu.append(wall);
for(const [id,label] of [['crt','草地上的电脑'],['door','推开那扇门 · 换天气或回海边']]){
  const item=button(label);item.dataset.open=id;
  if(!visitorContent.customWallpaper)item.className='compact-scene-link';
  menu.append(item);
}
const sounds=button('');sounds.id='sound-toggle';menu.append(sounds);
desktopSounds.attach(sounds);
const pause = button('');
menu.append(pause);
const homeLink=button('← 回到温橘海');
let powerTimer=null,returning=false;
function resetPower(){
  clearTimeout(powerTimer);
  powerTimer=null;returning=false;
  root.classList.remove('power-off');
}
function leaveDesktop(){
  if(returning)return;
  returning=true;
  clearTimeout(powerTimer);
  powerTimer=setTimeout(resetPower,4000);
  location.assign('../index.html');
}
function powerOff(){
  if(powerTimer!==null){leaveDesktop();return}
  toggleMenu(false);
  document.dispatchEvent(new Event('sea:shutdown'));desktopSounds.play('shutdown',true);
  const still=motionPaused||reducedMotion.matches;
  if(!still)root.classList.add('power-off');
  powerTimer=setTimeout(leaveDesktop,still?210:1260);
}
document.addEventListener('keydown',e=>{
  if(powerTimer===null||returning)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.key==='Escape')resetPower();
  else if(e.key==='Enter'||e.key===' ')leaveDesktop();
},true);
document.addEventListener('click',e=>{
  if(powerTimer===null)return;
  e.preventDefault();e.stopImmediatePropagation();leaveDesktop();
},true);
window.addEventListener('pagehide',resetPower);
window.addEventListener('pageshow',resetPower);
homeLink.onclick=powerOff;

menu.prepend(homeLink);
function syncMotion(){
  const still = motionPaused || reducedMotion.matches;
  root.dataset.motion = still ? 'off' : 'on';
  pause.textContent = reducedMotion.matches ? '动效已随系统关闭' : motionPaused ? '恢复桌面动效' : '暂停桌面动效';
  pause.disabled = reducedMotion.matches;
  if(still) document.querySelectorAll('.window-trace').forEach(el=>el.remove());
}
pause.onclick=()=>{
  motionPaused=!motionPaused;
  try{localStorage.setItem('nowhere.still',motionPaused?'yes':'no')}catch{}
  syncMotion();toggleMenu(false);start.focus();
};
reducedMotion.addEventListener('change',syncMotion);syncMotion();
function syncVisibility(){root.classList.toggle('sleeping',document.hidden)}
document.addEventListener('visibilitychange',syncVisibility);syncVisibility();
const visibleSprites = new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('in-view',entry.isIntersecting);
});
document.querySelectorAll('.cubes img').forEach(sprite=>visibleSprites.observe(sprite));
// Follow the title bar between its desktop and taskbar positions.
function trace(from,to){
  if(root.dataset.motion==='off'||reducedMotion.matches||mobile.matches||!from.width||!to.width)return;
  document.querySelectorAll('.window-trace').forEach(el=>el.remove());
  const frame=document.createElement('div');frame.className='window-trace';frame.setAttribute('aria-hidden','true');
  Object.assign(frame.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px'});
  document.body.append(frame);
  const end='translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scaleX('+to.width/from.width+')';
  const motion=frame.animate([{transform:'none',opacity:.75},{transform:end,opacity:.12}],{duration:230,easing:'cubic-bezier(.2,.72,.2,1)'});
  motion.onfinish=()=>frame.remove();
}
const start=document.querySelector('#start');
function toggleMenu(show){menu.hidden=!show;start.setAttribute('aria-expanded',String(show))}
start.onclick=()=>{desktopSounds.play('select');toggleMenu(menu.hidden)};
document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!start.contains(e.target))toggleMenu(false)});
function raise(id){
  const item=windows.get(id), restored=item.win.hidden;
  item.win.hidden=false;item.win.style.zIndex=++layer;
  root.classList.toggle('reading',mobile.matches);
  desk.querySelector('#icons').inert=mobile.matches;
  desk.querySelector('.world').inert=mobile.matches;
  if(restored)trace(item.tab.getBoundingClientRect(),item.win.getBoundingClientRect());
  for(const [key,value] of windows){value.tab.classList.toggle('active',key===id);value.win.classList.toggle('front',key===id)}
}
function hide(id,remove=false){
  const item=windows.get(id);if(!item)return;
  desktopSounds.play(remove?'close':'minimize');
  if(!remove)trace(item.win.getBoundingClientRect(),item.tab.getBoundingClientRect());
  item.win.hidden=true;item.tab.classList.remove('active');
  if(remove){item.win.remove();item.tab.remove();windows.delete(id)}
  const next=[...windows].filter(([,v])=>!v.win.hidden).sort((a,b)=>Number(b[1].win.style.zIndex)-Number(a[1].win.style.zIndex))[0];
  if(next){raise(next[0]);next[1].win.focus({preventScroll:true})}else document.querySelector('.shortcut[data-open="'+(apps[id]?id:'home')+'"]').focus();
}
function drag(win,bar){
  bar.onpointerdown=e=>{
    if(mobile.matches||e.target.closest('button')||e.button!==0)return;
    const box=win.getBoundingClientRect(), dx=e.clientX-box.left,dy=e.clientY-box.top;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove=ev=>{
      win.style.left=Math.max(0,Math.min(desk.clientWidth-win.offsetWidth,ev.clientX-dx))+'px';
      win.style.top=Math.max(0,Math.min(desk.clientHeight-bar.offsetHeight,ev.clientY-dy))+'px';
    };
    bar.onlostpointercapture=()=>{bar.onpointermove=null};
  };
}
function openWindow(id,source){
  id=visitorContent.resolve(id);
  const composing=id==='guestbook/write';
  if(composing)id='guestbook';
  const page=visitorContent.pages.get(id);
  if(!page&&!Object.hasOwn(apps,id)&&!Object.hasOwn(extra,id))return;
  if(mobile.matches)for(const item of windows.values())item.win.hidden=true;
  if(windows.has(id)){
    const item=windows.get(id);
    if(id==='home')visitorContent.refreshPostcard(item.win);
    raise(id);item.win.focus({preventScroll:true});item.showGuestView?.(composing);return
  }
  const title=page?.title||apps[id]?.[2]||extra[id],symbol=page?.section||(apps[id]?id:'home');
  const win=document.createElement('section');win.className='win';win.dataset.app=id;win.setAttribute('aria-label',title);win.tabIndex=-1;
  const offset=windows.size%5;
  win.style.left=Math.min(Math.max(265,desk.clientWidth*.23)+offset*18,Math.max(0,desk.clientWidth-530))+'px';
  win.style.top=Math.max(0,Math.min(desk.clientHeight*.33+offset*22,desk.clientHeight-340))+'px';
  win.innerHTML='<div class="bar"><img alt="" src="'+icon(symbol)+'"><strong></strong><button class="mobileback">返回</button><button class="min" aria-label="最小化">_</button><button class="close" aria-label="关闭">×</button></div><div class="inside"></div>';
  win.querySelector('.bar strong').textContent=title;
  visitorContent.render(id,win.querySelector('.inside'));
  const tab=button(apps[id]?.[0]||title);document.querySelector('#tasks').append(tab);
  document.querySelector('#windows').append(win);windows.set(id,{win,tab});
  win.onpointerdown=()=>raise(id);win.onfocusin=()=>raise(id);
  tab.onclick=()=>{desktopSounds.play(win.hidden?'restore':'select');raise(id)};
  win.querySelector('.min').onclick=()=>hide(id);win.querySelector('.close').onclick=()=>hide(id,true);
  win.querySelector('.mobileback').onclick=goBack;
  drag(win,win.querySelector('.bar'));raise(id);
  if(id==='home'&&!mobile.matches){
    // Leave a clear path from the icons to the computer on the lawn.
    const icons=document.querySelector('#icons').getBoundingClientRect();
    const limit=desk.clientWidth*.55;
    win.style.left=Math.round(Math.max(icons.right+18,(icons.right+limit-win.offsetWidth)/2))+'px';
    const belowBrand=document.querySelector('header').getBoundingClientRect().bottom+12;
    win.style.top=Math.round(Math.max(belowBrand,(desk.clientHeight-win.offsetHeight)*.47+25))+'px';
  }
  boundWindows();
  if(source&&!mobile.matches)trace(source,win.getBoundingClientRect());
  win.focus({preventScroll:true});
  if(id==='guestbook'){
    const item=windows.get(id);
    item.showGuestView=setupGuestbook(win);
    item.showGuestView(composing);
  }
}
function mobileRoute(){
  const wasReading=root.classList.contains('reading');
  const id=location.hash.slice(1);for(const v of windows.values())v.win.hidden=true;
  root.classList.remove('reading');
  desk.querySelector('#icons').inert=false;
  desk.querySelector('.world').inert=false;
  if(id)openWindow(id);
  else if(wasReading)document.querySelector('.shortcut').focus({preventScroll:true});
}
function goBack(){
  if(history.state?.nowhere){history.back();return}
  const next=location.hash==='#guestbook/write'?'#guestbook':location.href.split('#')[0];
  history.replaceState(null,'',next);mobileRoute();
}
function navigate(id,source){
  id=visitorContent.resolve(id);
  desktopSounds.play(id==='door'?'door':id==='crt'?'power':'open');
  toggleMenu(false);
  if(mobile.matches&&location.hash!=='#'+id)history.pushState({nowhere:true},'','#'+id);
  openWindow(id,source);
}
document.addEventListener('click',e=>{
  const study=e.target.closest('[data-study]');
  if(study){
    desktopSounds.play('photo');
    const wrap=study.closest('.study'),draft=study.dataset.study==='shadow',picture=wrap.querySelector('img');
    picture.src='assets/scene/'+(draft?'shadow':'final')+'-study.webp';picture.alt=draft?'草稿中横跨草地的巨大猫影':'定稿中的草地和漂浮方块';
    wrap.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===study)));return
  }
  const target=e.target.closest('[data-open]');if(target){navigate(target.dataset.open,target.getBoundingClientRect());return}
  const choice=e.target.closest('[data-cross-door],[data-return-coast],[data-close]');
  if(choice){
    if(mobile.matches){history.replaceState(null,'',location.href.split('#')[0]);mobileRoute()}
    else hide('door',true);
    if(choice.hasAttribute('data-return-coast'))powerOff();else if(choice.hasAttribute('data-cross-door'))document.dispatchEvent(new Event('nowhere:cross-door'));
  }
});
window.addEventListener('popstate',()=>{if(mobile.matches)mobileRoute()});
mobile.addEventListener('change',()=>{
  const front=desk.querySelector('.win.front:not([hidden])');
  const id=front?.dataset.app;
  if(mobile.matches){
    const route=id==='guestbook' && location.hash==='#guestbook/write' ? 'guestbook/write' : id;
    history.replaceState(null,'',location.href.split('#')[0]+(route?'#'+route:''));
    mobileRoute();
  }else{
    root.classList.remove('reading');
    desk.querySelector('#icons').inert=false;
    desk.querySelector('.world').inert=false;
    if(id)raise(id);
    boundWindows();
  }
});
function boundWindows(){
  if(mobile.matches)return;
  for(const {win} of windows.values()){
    if(win.hidden)continue;
    win.style.left=Math.max(0,Math.min(win.offsetLeft,desk.clientWidth-win.offsetWidth))+'px';
    win.style.top=Math.max(0,Math.min(win.offsetTop,desk.clientHeight-win.offsetHeight))+'px';
  }
}
window.addEventListener('resize',boundWindows);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!menu.hidden)toggleMenu(false);else if(mobile.matches&&location.hash)goBack();else{const active=[...windows].filter(([,v])=>!v.win.hidden).sort((a,b)=>Number(b[1].win.style.zIndex)-Number(a[1].win.style.zIndex))[0];if(active)hide(active[0],true)}}});
function tick(){document.querySelector('#clock').textContent=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}
tick();setInterval(tick,15000);
if(mobile.matches)mobileRoute();else openWindow('home');
