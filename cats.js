// The four cats are part of the original paintings. Each weather atlas contains
// the cutouts and matching sky underneath; reveal those layers only when needed.
(() => {
  const cats = [
    {id:'orange', label:'橘猫', x:1230, y:128, w:150, h:106, height:.32},
    {id:'tux', label:'云梯上的黑白猫', x:1136, y:232, w:60, h:64, height:.46},
    {id:'white-far', label:'高处的小白猫', x:925, y:243, w:40, h:30, height:.55},
    {id:'white-low', label:'低处的小白猫', x:855, y:391, w:42, h:30, height:.52}
  ];
  const atlases = new Map();
  const modes = new Set(['sunny','cloudy','rain','snow']);
  function getAtlas(mode) {
    if (!atlases.has(mode)) {
      const image = new Image();
      image.src = 'assets/scene/cats-' + mode + '.webp';
      atlases.set(mode, image.decode().then(() => image).catch(() => {
        atlases.delete(mode);
        return null;
      }));
    }
    return atlases.get(mode);
  }

  function region(element, cat) {
    element.style.left = (100 * cat.x / 1672) + '%';
    element.style.top = (100 * cat.y / 941) + '%';
    element.style.width = (100 * cat.w / 1672) + '%';
    element.style.height = (100 * cat.h / 941) + '%';
  }
  function layer(cat, className) {
    const canvas = document.createElement('canvas');
    canvas.width = cat.w; canvas.height = cat.h;
    canvas.className = className;
    canvas.setAttribute('aria-hidden','true');
    return canvas;
  }
  function paint(canvas, image, column, row) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(image,column*192,row*128,w,h,0,0,w,h);
  }
  function install(stage) {
    if (stage.querySelector('.cat-layer')) return;
    const group = document.createElement('div');
    group.className = 'cat-layer';
    stage.append(group);
    const actors = cats.map((cat,column) => {
      const patch = layer(cat,'cat-patch');
      const sprite = layer(cat,'cat-sprite');
      const btn = document.createElement('button');
      btn.type='button'; btn.className='scene-cat'; btn.dataset.cat=cat.id;
      patch.dataset.cat=cat.id;
      btn.setAttribute('aria-label','摸摸'+cat.label);btn.title='摸摸'+cat.label;
      region(btn,cat);region(patch,cat);
      const voice = document.createElement('span');
      voice.className='cat-voice';voice.textContent=cat.id==='orange'?'喵呜':'喵';
      voice.setAttribute('aria-hidden','true');
      btn.append(sprite,voice);group.append(patch,btn);

      let animation, timer;
      function settle() {
        animation?.cancel();animation=null;
        clearTimeout(timer);
        btn.classList.remove('responding');patch.classList.remove('responding');
      }
      btn.onclick = () => {
        settle();
        desktopSounds.meow(cat.id==='tux'?'tuxedo':cat.id);
        btn.classList.add('responding');
        if (group.dataset.ready && document.documentElement.dataset.motion!=='off' &&
            !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          patch.classList.add('responding');
          const jump = Math.max(6, btn.getBoundingClientRect().height*cat.height);
          animation = sprite.animate([
            {transform:'none',offset:0},
            {transform:'scale(1.05,.92)',offset:.13},
            {transform:'translateY(-'+jump+'px) rotate(-3deg)',offset:.47},
            {transform:'scale(1.035,.955)',offset:.84},
            {transform:'none',offset:1}
          ],{duration:470,easing:'ease-in-out'});
        }
        timer=setTimeout(settle,590);
      };
      return {settle, draw(image){paint(patch,image,column,1);paint(sprite,image,column,0)}};
    });
    let requested;
    async function prepare(mode) {
      requested=mode;
      actors.forEach(actor=>actor.settle());
      delete group.dataset.ready;
      const image=await getAtlas(mode);
      if (!image || requested!==mode || !group.isConnected) return;
      actors.forEach(actor=>actor.draw(image));
      group.dataset.ready=mode;
    }
    if(stage.classList.contains('world')) {
      document.addEventListener('nowhere:sky-ready',e=>{if(modes.has(e.detail))prepare(e.detail)});
      prepare(stage.querySelector('.weather-plate.visible')?.dataset.scene||'sunny');
    } else prepare('sunny');
  }
  const world=document.querySelector('.world');
  if (!world.classList.contains('custom-wallpaper')) install(world);
  document.addEventListener('nowhere:wallpaper-ready',e=>{
    if(e.target.matches('.wallpaper-stage'))install(e.target);
  });
})();
