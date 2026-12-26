// An offline, visitor-controlled weather layer for the desktop scene.
(() => {
  const root = document.documentElement;
  const desktop = document.querySelector('#desk');
  const world = desktop.querySelector('.world');
  const startMenu = document.querySelector('#menu');
  const modes = new Map([
    ['sunny', '晴天'],
    ['cloudy', '阴天'],
    ['rain', '雨天'],
    ['snow', '雪天']
  ]);
  const storageKey = 'nowhere.weather.v1';
  const selectors = [];
  const passageStatus = document.createElement('span');
  passageStatus.className = 'door-weather-status';
  passageStatus.setAttribute('role', 'status');
  desktop.append(passageStatus);
  let passageMotion = null;
  let weatherRevision = 0;
  let weather = 'sunny';
  try {
    const saved = localStorage.getItem(storageKey);
    if (modes.has(saved)) weather = saved;
  } catch {}

  function selector(label, placement) {
    const field = document.createElement('label');
    field.className = 'weather-control ' + placement;
    const caption = document.createElement('span');
    caption.textContent = label;
    const select = document.createElement('select');
    select.setAttribute('aria-label', label);
    select.title = '切换桌面天气';
    for (const [value, name] of modes) select.add(new Option(name, value));
    select.value = weather;
    select.addEventListener('change', () => setWeather(select.value, true));
    field.append(caption, select);
    selectors.push(select);
    return field;
  }
  document.querySelector('#player-toggle').before(selector('天气', 'weather-tray'));
  startMenu.append(selector('桌面天气', 'weather-menu'));

  // Load a weather painting on first use. Keep the last scene until the new one decodes.
  const plates = new Map();
  async function showScene(mode) {
    if (world.classList.contains('custom-wallpaper')) return;
    if (mode !== 'sunny' && !plates.has(mode)) {
      const plate = new Image();
      plate.alt = '';
      plate.className = 'weather-plate';
      plate.dataset.scene = mode;
      const path = 'assets/scene/' + mode;
      plate.src = path + (mode === 'cloudy' || mode === 'rain' ? '.avif' : '.webp');
      plate.ready = plate.decode().catch(async error => {
        if (!plate.src.endsWith('.avif')) throw error;
        plate.src = path + '.webp';
        await plate.decode();
      });
      plates.set(mode, plate);
      world.prepend(plate);
    }
    const plate = plates.get(mode);
    if (plate) {
      try { await plate.ready } catch {
        if(plates.get(mode)===plate){plate.remove();plates.delete(mode)}
        return;
      }
    }
    if (weather !== mode) return;
    for (const layer of plates.values()) layer.classList.toggle('visible', layer === plate);
    document.dispatchEvent(new CustomEvent('nowhere:sky-ready',{detail:mode}));
  }

  // Draw in viewport pixels. The panorama can be much wider than a phone screen.
  const canvas = document.createElement('canvas');
  canvas.className = 'weather-particles';
  canvas.setAttribute('aria-hidden', 'true');
  world.after(canvas);
  const pen = canvas.getContext('2d');
  let width = 0, height = 0, particles = [], frame = 0, lastPaint = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Coordinates in the rain panorama. Each small cluster lies inside a painted puddle.
  const pools = [[.111,.780,.037],[.160,.836,.026],[.038,.913,.018],
                 [.535,.944,.026],[.922,.939,.022],[.855,.755,.016]];
  let rings = [], panorama;

  function sizeParticles() {
    width = desktop.clientWidth;
    height = desktop.clientHeight;
    if (weather !== 'rain' && weather !== 'snow') {
      particles = [];
      canvas.width = canvas.height = 1;
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (pen) pen.setTransform(ratio,0,0,ratio,0,0);
    const isRain = weather === 'rain';
    panorama = world.getBoundingClientRect();
    rings = isRain && !world.classList.contains('custom-wallpaper')
      ? pools.flatMap(([x,y,spread]) => Array.from({length:3}, () => ({
          x, y, spread, offset:Math.random()-.5, life:Math.random(), speed:.48 + Math.random()*.48
        }))) : [];
    const count = Math.min(isRain ? 220 : 125, Math.ceil(width * height / (isRain ? 5400 : 10000)));
    particles = Array.from({length:count}, () => ({
      x: Math.random() * (width + 32) - 16,
      y: Math.random() * (height + 24) - 12,
      depth: Math.random(), phase: Math.random() * Math.PI * 2
    }));
  }

  function drawRipples(dt) {
    for (const ring of rings) {
      ring.life += dt * ring.speed;
      if (ring.life >= 1) {
        ring.life %= 1;
        ring.offset = Math.random()-.5;
      }
      const x = panorama.left + (ring.x + ring.offset * ring.spread) * panorama.width;
      const y = panorama.top + (ring.y + ring.offset * .008) * panorama.height;
      const radius = (1 + ring.life * 12) * panorama.width / 1672;
      pen.strokeStyle = 'rgba(174,211,233,' + (.32*Math.sin(ring.life*Math.PI)) + ')';
      pen.lineWidth = .8;
      pen.beginPath(); pen.ellipse(x,y,radius,radius*.20,0,0,Math.PI*2); pen.stroke();
    }
  }

  function paint(dt) {
    pen.clearRect(0,0,width,height);
    const rain = weather === 'rain';
    if (rain) drawRipples(dt);
    for (const p of particles) {
      if (rain) {
        const length = 4 + 12*p.depth*p.depth;
        p.x -= dt*(88 + p.depth*94);
        p.y += dt*(430 + p.depth*490);
        pen.beginPath();
        pen.moveTo(p.x,p.y);
        pen.lineTo(p.x-length*.20,p.y+length);
        pen.lineWidth = .7 + .65*p.depth;
        pen.strokeStyle = 'rgba(212,231,244,' + (.14+.42*p.depth*p.depth) + ')';
        pen.stroke();
      } else {
        p.phase += dt*(.44+p.depth*.6);
        p.x += dt*(7+11*p.depth+Math.sin(p.phase)*18);
        p.y += dt*(15+p.depth*53);
        pen.fillStyle = 'rgba(250,253,255,' + (.43+.49*p.depth) + ')';
        // Angular flakes suit the original low-poly scene.
        const size = 1 + 3*p.depth*p.depth;
        pen.fillRect(Math.round(p.x),Math.round(p.y),size,size);
      }
      if (p.y > height+12) {p.y = -20; p.x = Math.random()*width}
      if (p.x < -12) p.x = width+10;
      if (p.x > width+12) p.x = -10;
    }
  }

  function animate(now) {
    const elapsed = now-lastPaint;
    if (elapsed >= 1000/30) {
      paint(Math.min(elapsed/1000,.075));
      lastPaint = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function syncMotion() {
    if (passageMotion && (reduced.matches || root.dataset.motion === 'off' || document.hidden)) passageMotion.finish();
    cancelAnimationFrame(frame);
    const falling = weather === 'rain' || weather === 'snow';
    canvas.hidden = !falling;
    if (!falling || !pen || document.hidden || root.classList.contains('reading')) return;
    paint(0);
    if (reduced.matches || root.dataset.motion === 'off') return;
    lastPaint = performance.now();
    frame = requestAnimationFrame(animate);
  }
  function setWeather(next, remember) {
    if (!modes.has(next)) return;
    weatherRevision++;
    weather = next;
    root.dataset.weather = next;
    for (const input of selectors) input.value = next;
    showScene(next);
    if (remember) {
      try {localStorage.setItem(storageKey, next)} catch {}
    }
    sizeParticles();
    syncMotion();
    document.dispatchEvent(new CustomEvent('nowhere:weather', {detail:{weather:next,label:modes.get(next),userInitiated:remember}}));
  }
  document.addEventListener('nowhere:cross-door', async () => {
    if (passageMotion) return;
    const choices = [...modes.keys()].filter(mode => mode !== weather);
    const next = choices[Math.floor(Math.random() * choices.length)];
    const revision = weatherRevision;
    const canAnimate = () => !document.hidden && !reduced.matches && root.dataset.motion !== 'off';
    let panel;
    try {
      if (canAnimate()) {
        panel = document.createElement('div');
        panel.className = 'door-passage';
        panel.setAttribute('aria-hidden','true');
        desktop.append(panel);
        passageMotion = panel.animate([{opacity:0},{opacity:1}],{duration:170,easing:'ease-in'});
        await passageMotion.finished;
      }
      // A manual change in the tray while crossing takes precedence.
      if (weatherRevision === revision) {
        setWeather(next, true);
        passageStatus.textContent = '门外是' + modes.get(next) + '。';
      }
      if (panel && canAnimate()) {
        passageMotion = panel.animate([
          {transform:'perspective(110vw) rotateY(0)',opacity:1},
          {transform:'perspective(110vw) rotateY(-89deg)',opacity:0}
        ],{duration:530,easing:'cubic-bezier(.36,.04,.21,1)'});
        await passageMotion.finished;
      }
    } finally {
      panel?.remove();
      passageMotion = null;
    }
  });
  reduced.addEventListener('change',syncMotion);
  document.addEventListener('visibilitychange',syncMotion);
  new MutationObserver(syncMotion).observe(root,{attributes:true,attributeFilter:['data-motion','class']});
  new ResizeObserver(() => {sizeParticles(); syncMotion()}).observe(desktop);
  window.addEventListener('storage', e => {
    if (e.key === storageKey) setWeather(e.newValue || 'sunny', false);
  });
  setWeather(weather, false);
})();
