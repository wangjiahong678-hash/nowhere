// Scene coordinates use the full 1672 × 941 painting, including on portrait screens.
(() => {
  const world = document.querySelector('.world');
  if (!world || world.classList.contains('custom-wallpaper')) return;
  const sceneWidth = 1672;
  const sceneHeight = 941;
  const base = new Image();
  // Share the desktop texture with the animated can. A broken AVIF response
  // also needs a fallback, even if image-set reports format support.
  const standard='assets/scene/field.webp';
  base.onerror=()=>{
    base.onerror=null;
    if(base.src.endsWith('.avif')){
      world.style.backgroundImage='url("'+standard+'")';
      base.src=standard;
    }
  };
  base.src=getComputedStyle(world).backgroundImage.includes('field.avif')?'assets/scene/field.avif':standard;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function place(node, x, y, width, height) {
    Object.assign(node.style, {
      left: x / sceneWidth * 100 + '%',
      top: y / sceneHeight * 100 + '%',
      width: width / sceneWidth * 100 + '%',
      height: height / sceneHeight * 100 + '%'
    });
  }

  function hotspot(label, name) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'ground-prop';
    control.dataset.prop = name;
    control.title = label;
    control.setAttribute('aria-label', label);
    return control;
  }

  // A tight mask picks up the can's actual colour and its snow cap in winter.
  const canOutline = new Path2D();
  canOutline.moveTo(1302,818);
  for (const [x,y] of [[1304,765],[1306,756],[1311,752],[1319,750],[1336,752],
    [1343,757],[1345,763],[1341,820],[1337,825],[1310,823]]) canOutline.lineTo(x,y);
  canOutline.closePath();
  const crop = {x:1284, y:736, width:80, height:97};
  function paintCan(canvas, image, angle) {
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.clearRect(0,0,canvas.width,canvas.height);
    pen.save();
    pen.translate(-crop.x,-crop.y);
    pen.save();
    pen.clip(canOutline);
    // Replace just the resting can with neighbouring grass or snow while it rocks.
    pen.drawImage(image,crop.x+66,crop.y,crop.width,crop.height,crop.x,crop.y,crop.width,crop.height);
    pen.restore();
    pen.translate(1322,822);
    pen.rotate(angle);
    pen.translate(-1322,-822);
    pen.clip(canOutline);
    pen.drawImage(image,crop.x,crop.y,crop.width,crop.height,crop.x,crop.y,crop.width,crop.height);
    pen.restore();
  }

  let cancelWobble = () => {};
  function wobble(button, canvas, image) {
    cancelWobble();
    desktopSounds.play('tin');
    button.classList.add('tapped');
    let frame, timeout;
    function finish() {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      button.classList.remove('tapped');
      canvas.hidden = true;
      cancelWobble = () => {};
    }
    cancelWobble = finish;
    if (reduce.matches || document.documentElement.dataset.motion === 'off' || !image?.naturalWidth) {
      timeout = setTimeout(finish,250);
      return;
    }
    canvas.hidden = false;
    const startTime = performance.now();
    function draw(now) {
      const t = Math.max(0,(now-startTime)/620);
      if (t >= 1 || !button.isConnected) {finish(); return}
      paintCan(canvas,image,.21*Math.sin(t*Math.PI*5)*(1-t)**2);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function addProps(stage, currentImage) {
    const can = hotspot('轻敲饮料罐','can');
    const disk = hotspot('读取草地上的软盘，打开记录','disk');
    disk.dataset.open = 'diary';
    place(can,1323,790,53,80);
    place(disk,794,785,100,52);
    const canvas = document.createElement('canvas');
    canvas.className = 'can-wobble';
    canvas.setAttribute('aria-hidden','true');
    canvas.hidden = true;
    canvas.width = crop.width;
    canvas.height = crop.height;
    place(canvas,crop.x,crop.y,crop.width,crop.height);
    stage.append(disk,canvas,can);
    can.addEventListener('click',()=>wobble(can,canvas,currentImage()));
  }
  addProps(world,()=>world.querySelector('img.weather-plate.visible') || base);
  document.addEventListener('nowhere:weather',()=>cancelWobble());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelWobble()});
  reduce.addEventListener('change',()=>cancelWobble());
  new MutationObserver(()=>cancelWobble()).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});

  // The full wallpaper viewer supplies uncropped touch targets on small screens.
  function prepareWallpaper() {
    const picture = document.querySelector('.win[data-app="wallpaper"] .inside > img.photo');
    if (!picture) return;
    const stage = document.createElement('div');
    stage.className = 'wallpaper-stage';
    picture.replaceWith(stage);
    stage.append(picture);
    addProps(stage,()=>picture);
    stage.dispatchEvent(new CustomEvent('nowhere:wallpaper-ready',{bubbles:true}));
  }
  new MutationObserver(prepareWallpaper).observe(document.getElementById('windows'),{childList:true});
  prepareWallpaper();
})();
