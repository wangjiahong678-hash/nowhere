const titles={guide:'探索海岸',notes:'时光轴',map:'足迹地图',radio:'私人电台',memory:'记忆碎片',bottles:'漂流瓶',mail:'灯塔信箱',album:'摄影影集',about:'关于我'};
function el(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function action(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b}
for(const [page,spot] of Object.entries({memory:'花枝',map:'游轮',bottles:'海面',mail:'灯塔',album:'夕阳',radio:'音符',notes:'往事',about:'站主'})){
  const b=el('button',titles[page]);b.prepend(el('small',spot));b.dataset.page=page;$('#paths').append(b);
}
const memories=[...sea.memories.slice().reverse().map(e=>[e.date,e.title,e.text,e.image]),
 ...content.diary.map(e=>[e.date||'未注明',e.title,e.text,e.image?'nowhere/'+e.image:''])
];
const yearOf=m=>m[0].split('-')[0];
function timeline(year){
  $('#events').replaceChildren();
  for(const m of memories.filter(m=>year==='全部'||yearOf(m)===year).reverse()){
    const item=el('article','');
    if(m[3]){const img=el("img","");img.src=m[3];img.alt=m[1];img.loading="lazy";img.decoding="async";item.append(img)}
    item.append(el('time',m[0]),el('h3',m[1]),el('p',m[2]));
    $('#events').append(item);
  }
  for(const b of $('#years').children)b.setAttribute('aria-pressed',b.textContent===year);
}
for(const year of new Set(['全部',...memories.map(yearOf)]))$('#years').append(action(year,()=>timeline(year)));
timeline('全部');
function pick(arr,last){
  const pool=arr.filter(x=>x!==last);
  return pool.length?pool[Math.floor(Math.random()*pool.length)]:arr[0];
}
let fragment;
function remember(){
  fragment=pick(memories,fragment);
  $('#memory h3').textContent=fragment[1];
  $('#memory p').textContent=fragment[2];
  $('#memory .print').style.backgroundPosition=fragment[0]==='童年'?'right 67%':fragment[0]==='2025-04-04'?'right top':'center 70%';
  const print=$('#memory .print');
  print.style.backgroundImage=fragment[3]?'url("'+fragment[3]+'")':'';
  print.style.backgroundSize=fragment[3]?'cover':'';
  timeline(yearOf(fragment));
}
$('#again').onclick=remember;
const light=$('#light');
light.value=readList('light')[0]||'auto';
function lightUp(){
 const now=new Date(),h=now.getHours();
 const phase=light.value==='auto'?(h<5||h>=20?'night':h<8?'dawn':h<17?'day':'dusk'):light.value;
 stage.dataset.light=phase;
 $('#clock').textContent=now.toTimeString().slice(0,5)+'  ·  '+({night:'深夜',day:'白昼',dawn:'清晨',dusk:'黄昏'})[phase]+'　点击场景里的物件，或从这里出发。';
}
light.onchange=()=>{lightUp();saveList('light',[light.value],$('#clock'));lightUp()};
lightUp();setInterval(lightUp,30000);
const places=sea.places;
const chart=$('#chart'),pinForm=$('#pinForm');
let position;
function mark(x,y,name,kind){
 const node=action('',e=>{e.stopPropagation();$('#place').textContent=kind+' · '+name});
 node.className='pin';node.title=name;node.setAttribute('aria-label',name);node.dataset.kind=kind;
 node.style.left=x+'%';node.style.top=y+'%';chart.append(node);
 return node;
}
function pins(){
 chart.querySelectorAll('button').forEach(b=>b.remove());$('#pins').replaceChildren();
 for(const p of places)mark(p.x,p.y,p.title,p.kind);
 for(const item of readList('pins')){
   const node=mark(item.x,item.y,item.name,item.kind);
   const row=el('div','');row.className='tools';
   row.append(action(item.kind+' · '+item.name,()=>{node.focus();node.click()}),action('移除',()=>{
     if(saveList('pins',readList('pins').filter(m=>m.id!==item.id),$('#place'))){position=null;pins()}
   }));
   $('#pins').append(row);
 }
 $('#place').textContent=places.length?places[0].kind+' · '+places[0].title:'选择一个地点';
}
pins();
chart.onclick=e=>{
 const r=chart.getBoundingClientRect();
 position=[Math.min(96,Math.max(4,100*(e.clientX-r.left)/r.width)),Math.min(94,Math.max(6,100*(e.clientY-r.top)/r.height))];
 chart.querySelector('.draft')?.remove();
 mark(...position,'新位置','选中').classList.add('draft');
 $('#place').textContent='已选位置，给它起个名字。';
};
pinForm.onsubmit=e=>{
 e.preventDefault();
 const name=pinForm.querySelector('input').value.trim();
 if(!position||!name){$('#place').textContent='请在图上点选位置并填写地名。';return}
 const entry={name,kind:pinForm.querySelector('select').value,id:Date.now(),x:position[0],y:position[1]};
 if(saveList('pins',[entry,...readList('pins')],$('#place'))){pinForm.reset();position=null;pins();$('#place').textContent=entry.kind+' · '+name}
};
const RADIO_KEY='radio';
const RADIO_SAVE_INTERVAL=1500;
const songs=(Array.isArray(sea?.songs)?sea.songs:[])
  .filter(i=>i&&typeof i.audio==='string'&&i.audio.trim())
  .map(i=>[i.audio,i.title||'未命名曲目',i.text||'']);
let track=0, pendingTime=null, savedDuration=null, mutedPref=false;
let radioError=false, lastSavedAt=0, lastSavedKey='', hasUserRadioState=false;
function normalizeAudio(path){
  return typeof path==='string'?path.trim().replace(/^(?:\.\/)+/,''):'';
}
function findSongIndex(audioPath){
  if(typeof audioPath!=='string'||!audioPath.trim())return -1;
  const exact=songs.findIndex(([src])=>src===audioPath);
  if(exact>=0)return exact;
  const target=normalizeAudio(audioPath);
  return songs.findIndex(([src])=>normalizeAudio(src)===target);
}
function sanitizeTime(value){
  const n=Number(value);
  return Number.isFinite(n)&&n>0?n:0;
}
function positiveDuration(value){
  const n=Number(value);
  return Number.isFinite(n)&&n>0?n:null;
}
function clampTrackTime(time,duration){
  const t=sanitizeTime(time);
  const d=positiveDuration(duration);
  if(d!==null&&(d<=1||t>=d-.5))return 0;
  return t;
}
function formatTime(seconds){
  const t=Math.floor(sanitizeTime(seconds));
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
}
function currentDuration(){
  return positiveDuration(tide.duration)??savedDuration??96;
}
function effectiveTime(){
  return pendingTime!==null?pendingTime:sanitizeTime(tide.currentTime);
}
function updateTimeUI(seconds=effectiveTime()){
  const safe=sanitizeTime(seconds);
  const maxVal=Math.max(1,Math.ceil(Math.max(currentDuration(),safe)));
  $('#seek').max=String(maxVal);
  $('#seek').value=String(Math.floor(Math.min(safe,maxVal)));
  $('#elapsed').textContent=formatTime(safe);
}
function setRadioDisabled(disabled){
  $('#seek').disabled=disabled;
  $('#listen').disabled=disabled;
  $('#backSong').disabled=disabled;
  $('#nextSong').disabled=disabled;
}
function displaySong(){
  if(!songs.length){
    setRadioDisabled(true);
    $('#song').textContent='暂无曲目';
    $('#story').textContent='曲目列表为空。';
    $('#listen').textContent='播放';
    $('#radio').classList.remove('playing');
    music.title='暂无曲目';
    return;
  }
  setRadioDisabled(false);
  $('#song').textContent=songs[track][1];
  if(!radioError)$('#story').textContent=songs[track][2];
  $('#listen').textContent=listening?'暂停':'播放';
  $('#radio').classList.toggle('playing',listening);
  if(!playBlocked)music.title='正在选听 · '+songs[track][1];
}
function persistRadio(force=false,mutedOverride){
  if(!songs.length)return;
  if(typeof mutedOverride==='boolean')mutedPref=mutedOverride;
  if(!force&&!hasUserRadioState)return;
  const time=Math.round(effectiveTime()*10)/10;
  const dur=positiveDuration(tide.duration)??savedDuration;
  const payload={audio:songs[track][0],time,muted:mutedPref};
  if(dur!==null)payload.duration=Math.round(dur*10)/10;
  const key=payload.audio+'|'+payload.time+'|'+payload.muted+'|'+(payload.duration??'');
  const now=Date.now();
  if(!force&&key===lastSavedKey)return;
  if(!force&&now-lastSavedAt<RADIO_SAVE_INTERVAL)return;
  if(writeStore(RADIO_KEY,payload)){
    lastSavedAt=now;
    lastSavedKey=key;
  }
}
function applyPendingSeek(){
  if(pendingTime===null||!songs.length||tide.readyState<1)return false;
  const dur=positiveDuration(tide.duration);
  const rawPending=pendingTime;
  const target=clampTrackTime(rawPending,dur);
  const changed=(dur!==null&&savedDuration!==dur)||Math.abs(target-rawPending)>.05;
  if(dur!==null)savedDuration=dur;
  try{
    tide.currentTime=target;
  }catch{
    return false;
  }
  // Safari may ignore currentTime assignment when readyState is only HAVE_METADATA (1).
  if(target>1&&sanitizeTime(tide.currentTime)<.5&&tide.readyState<2){
    pendingTime=target;
    return false;
  }
  pendingTime=null;
  updateTimeUI(tide.currentTime);
  if(listening)scheduleCall(12,tide.currentTime);
  if(changed)persistRadio(true);
  return true;
}
function restoreRadio(){
  if(!songs.length){
    tide.removeAttribute('src');
    soundState(false);
    displaySong();
    updateTimeUI(0);
    return;
  }
  const saved=readStore(RADIO_KEY);
  const matched=saved?findSongIndex(saved.audio):-1;
  if(saved&&matched>=0){
    track=matched;
    savedDuration=positiveDuration(saved.duration);
    const restored=clampTrackTime(saved.time,savedDuration);
    pendingTime=restored>0?restored:null;
    mutedPref=Boolean(saved.muted);
    hasUserRadioState=true;
  }else{
    track=0;
    pendingTime=null;
    savedDuration=null;
    mutedPref=false;
    hasUserRadioState=false;
    if(saved)removeStore(RADIO_KEY);
  }
  if(tide.getAttribute('src')!==songs[track][0])tide.src=songs[track][0];
  displaySong();
  updateTimeUI();
}
function changeSong(step){
  if(!songs.length)return;
  const wasListening=listening;
  track=(track+step+songs.length)%songs.length;
  pendingTime=null;
  savedDuration=null;
  radioError=false;
  playBlocked=false;
  hasUserRadioState=true;
  if(tide.getAttribute('src')!==songs[track][0]){
    tide.src=songs[track][0];
  }else if(tide.readyState>=1){
    try{tide.currentTime=0}catch{}
  }
  if(wasListening){
    soundState(true);
    scheduleCall(12,0);
    playSea();
  }else if(!$('#radio').hidden&&!tide.readyState){
    tide.preload='metadata';
  }
  displaySong();
  updateTimeUI(0);
  persistRadio(true,!wasListening);
}
$('#listen').onclick=()=>{if(songs.length)music.click()};
$('#backSong').onclick=()=>changeSong(-1);
$('#nextSong').onclick=()=>changeSong(1);
$('#seek').oninput=e=>{
  if(!songs.length)return;
  const raw=sanitizeTime(e.target.value);
  const dur=positiveDuration(tide.duration);
  const target=dur!==null?Math.min(raw,Math.max(0,dur-.25)):raw;
  hasUserRadioState=true;
  if(tide.readyState>=1){
    pendingTime=null;
    try{tide.currentTime=target}catch{pendingTime=target}
    if(listening)scheduleCall(12,target);
  }else{
    pendingTime=target;
  }
  updateTimeUI(target);
  persistRadio(true);
};
tide.addEventListener('loadedmetadata',()=>{
  const dur=positiveDuration(tide.duration);
  if(dur!==null)savedDuration=dur;
  if(pendingTime!==null)applyPendingSeek();
  updateTimeUI();
});
tide.addEventListener('loadeddata',()=>{if(pendingTime!==null)applyPendingSeek()});
tide.addEventListener('canplay',()=>{if(pendingTime!==null)applyPendingSeek()});
tide.addEventListener('timeupdate',()=>{
  if(pendingTime!==null&&!applyPendingSeek())return;
  updateTimeUI(tide.currentTime);
  if(listening&&!tide.paused){
    hasUserRadioState=true;
    persistRadio(false,false);
  }
});
tide.addEventListener('playing',()=>{
  radioError=false;
  playBlocked=false;
  hasUserRadioState=true;
  if(pendingTime!==null)applyPendingSeek();
  displaySong();
  persistRadio(true,false);
});
tide.addEventListener('pause',()=>{
  if(hasUserRadioState||effectiveTime()>0)persistRadio(true);
  displaySong();
});
tide.addEventListener('seeked',()=>{
  if(pendingTime===null){
    updateTimeUI(tide.currentTime);
    if(hasUserRadioState||effectiveTime()>0)persistRadio(true);
  }
});
tide.addEventListener('error',()=>{
  radioError=true;
  soundState(false);
  displaySong();
  $('#story').textContent='无法播放，请试试下一首。';
});
onSoundState=()=>displaySong();
onPreparePlay=()=>{if(pendingTime!==null)applyPendingSeek()};
onPersistAudio=(force,mutedOverride)=>{
  if(hasUserRadioState||listening||effectiveTime()>0||track>0){
    hasUserRadioState=true;
    persistRadio(force,mutedOverride);
  }
};
getAudioTime=effectiveTime;
hasPendingSeek=()=>pendingTime!==null;
restoreRadio();

const seeds=sea.seeds.map(i=>({text:i.text,source:'海岸来信'}));
let shared=false, remote=[], bottle, busy=false;
function fish(){
 const pool=shared?remote:[...window.SEA_BOTTLES,...readList('bottles')];
 const all=[...seeds,...pool]; bottle=pick(all.filter(item=>item.text!==bottle?.text))||all[0];
 $('#paper').textContent=bottle.text;
 $('#origin').textContent=bottle.source||(shared?'匿名访客':'本机投放');
 $('#removeBottle').hidden=shared||!!bottle.source;
}
async function shore(){
 const send=$('#throw [type=submit]');
 send.disabled=true;
 $('#mode').textContent='正在查看海面…';
 shared=false;
 if(location.protocol!=='file:'&&!document.documentElement.hasAttribute('data-static')){
  try{
   const response=await fetch('api/bottles',{cache:'no-store',signal:AbortSignal.timeout(4000)});
   const data=await response.json();
   if(response.ok&&Array.isArray(data.bottles)){remote=data.bottles;shared=true}
  }catch{}
 }
 send.textContent=shared?'投入海里':'仅存到本机';
 $('#mode').textContent=shared?'匿名投递，站主审核后才会被其他人捞到。请勿填写私人信息。':'本机模式 · 可以捞到站内公开内容和本机投放的瓶子，新投递只保存在此浏览器。';
 send.disabled=false;fish();
}
$('#fish').onclick=fish;
$('#removeBottle').onclick=()=>{
 if(!shared&&saveList('bottles',readList('bottles').filter(b=>b.id!==bottle.id),$('#sent')))fish();
};
$('#throw').onsubmit=async e=>{
 e.preventDefault();
 const field=$('#throw textarea'),text=field.value.trim(),status=$('#sent');
 if(!text||busy)return;
 const online=shared;
 busy=true;
 try{
  if(online){
   const res=await fetch('api/bottles',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});
   if(!res.ok||!(await res.json()).pending)throw Error();
  }else if(!saveList('bottles',[{text,id:Date.now()},...readList('bottles')],status))return;
  status.textContent=online?'已投递，等待站主审核。':'已放入本机的海里。';
  field.value='';
 }catch{status.textContent='投递失败，文字已保留，请稍后再试。'}finally{busy=false}
};
function visit(page){
 if(page==='memory')remember();
 if(page==='bottles'){$('#sent').textContent='';shore()}
 if(page==='radio'){if(songs.length&&!tide.readyState)tide.preload='metadata';displaySong();updateTimeUI()}
 if(page==='guide')lightUp();
}
wireNavigation();
