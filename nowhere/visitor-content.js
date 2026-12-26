// Use the same content snapshot over HTTP and when index.html is opened directly.
const visitorContent = (() => {
  const data = globalThis.NOWHERE_CONTENT || {};
  const site = data.site || {};
  const diary = new Map();
  const works = new Map();
  const about = new Map();
  const pages = new Map();
  let lastOwnerArticle;
  let postmark = '晴天';
  document.addEventListener('nowhere:weather', event => {
    postmark = event.detail.label;
    const stamp = document.querySelector('.win[data-app=home] [data-card-weather]');
    if (stamp) stamp.textContent = postmark;
  });
  const defaultNote = {
    id: 'first-note', title: '会飞的猫留下了', date: '2026-12-01',
    text: '今天决定把草地上的巨大猫影撤掉。会飞的猫留下了。'
  };
  function str(value) { return typeof value === 'string' ? value : ''; }
  function imagePath(value) {
    const path = str(value);
    if (!/^(assets|uploads)\/(?:[\w-]+\/)*[\w.-]+\.(png|jpe?g|webp|gif)$/i.test(path)) return '';
    return path;
  }
  function indexRows(rows, table, section) {
    for (const row of rows) {
      if (!row || !str(row.id) || !str(row.title) || table.has(row.id)) continue;
      const route = section === 'diary' && row.id === 'first-note' ? 'note' :
        section + '/' + encodeURIComponent(row.id);
      const page = {title: row.title, row, section, route};
      table.set(row.id, page);
      pages.set(route, page);
    }
  }
  indexRows(Array.isArray(data.diary) ? data.diary : [defaultNote], diary, 'diary');
  indexRows(Array.isArray(data.works) ? data.works : [], works, 'works');
  indexRows(Array.isArray(data.aboutEntries) ? data.aboutEntries : [], about, 'about');
  const featured = diary.get('first-note') || diary.values().next().value;
  const siteTitle = str(site.title).trim() || 'Nowhere.net';
  const wallpaper = imagePath(site.wallpaper);
  const customWallpaper = wallpaper && wallpaper !== 'assets/landscape.webp' && wallpaper !== 'assets/scene/field.webp';
  document.title = siteTitle + ' · 个人桌面';
  document.querySelector('header h1').textContent = siteTitle;
  if (customWallpaper) {
    const scene = document.querySelector('.world');
    scene.classList.add('custom-wallpaper');
    scene.style.backgroundImage = 'url("' + wallpaper + '")';
  }

  function el(tag, text) {
    const node = document.createElement(tag);
    node.textContent = str(text);
    return node;
  }
  function openButton(text, route) {
    const btn = el('button', text);
    btn.dataset.open = route;
    return btn;
  }
  function picture(url, title) {
    const img = el('img');
    img.src = url;
    img.alt = title;
    img.className = 'photo';
    img.addEventListener('load', () => window.dispatchEvent(new Event('resize')), {once:true});
    return img;
  }
  function detail(content, page) {
    const {row, section} = page;
    const image = imagePath(row.image);
    const body = el('p', row.text);
    body.className = 'authored';
    if (section === 'about') content.append(el('small', ['关于我', str(row.date)].filter(Boolean).join(' · ')));
    else if (str(row.date)) content.append(el('small', row.date));
    content.append(el('h2', row.title), body);
    if (image) content.append(picture(image, row.title));
    if (section === 'diary' && row.id === 'first-note') {
      content.append(document.querySelector('#note').content.querySelector('.study').cloneNode(true));
    }
    const back = {works:'回到作品', diary:'回到记录', about:'回到关于我'};
    content.append(openButton(back[section], section));
  }
  function linkedEntries(content, table, section) {
    const listing = el('div');
    listing.className = 'content-items';
    if (section === 'diary') content.append(el('h2', '记录'));
    else if (section === 'about') {
      content.append(el('h2', '我的几件小事'));
      const intro = str(site.about).trim() || str(site.welcomeText).trim();
      if (intro) content.append(el('p',intro));
      if (!table.size) {
        content.append(el('p', '这里还没有个人记录。'));
        return;
      }
    }
    else {
      const path = el('div', siteTitle + ' / 作品');
      path.className = 'path';
      content.append(path);
    }
    for (const page of table.values()) {
      const btn = openButton('', page.route);
      btn.className = 'entry';
      if (section === 'works' && imagePath(page.row.image)) {
        const img = picture(imagePath(page.row.image), '');
        img.loading = 'lazy';
        btn.append(img);
      }
      if (str(page.row.date)) btn.append(el('small', page.row.date));
      btn.append(el('b', page.title));
      listing.append(btn);
    }
    if (!table.size) listing.classList.add('blank');
    content.append(listing);
    const count = el('div', table.size + (section === 'works' ? ' 个项目' : ' 篇记录'));
    count.className = 'status';
    content.append(count);
  }
  function linkList(content) {
    const listing = el('ul');
    listing.className = 'friend-list';
    for (const item of Array.isArray(data.links) ? data.links : []) {
      if (!item || !str(item.title) || !/^https?:\/\//i.test(str(item.url))) continue;
      let url;
      try { url = new URL(item.url); } catch { continue; }
      const link = el('a', item.title);
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const li = el('li');
      li.append(link);
      if (str(item.text)) li.append(el('p', item.text));
      listing.append(li);
    }
    if (listing.children.length) {
      content.querySelector('p').replaceWith(listing);
      content.querySelector('.status').textContent = listing.children.length + ' 个链接';
    }
  }
  let previousLine;
  let cardPosition;
  function refreshPostcard(content) {
    const currentSeason = seasonCards.current();
    const seasons = Object.keys(seasonCards.names);
    const start = seasons.indexOf(currentSeason);
    const deck = seasons.slice(start).concat(seasons.slice(0,start)).flatMap(season => {
      const saved = (data.postcards || []).filter(card => card.season === season);
      return saved.length ? saved : [seasonCards.card([],season)];
    });
    // A new season or a newly edited deck starts with the current season again.
    const version = JSON.stringify([currentSeason,deck.map(card => [card.season,card.id || ''])]);
    if (!cardPosition) {
      try { cardPosition = JSON.parse(sessionStorage.getItem('nowhere.postcard.position')); } catch {}
    }
    const last = cardPosition;
    const index = last?.version === version && Number.isInteger(last.index) && last.index >= 0
      ? (last.index + 1) % deck.length : 0;
    cardPosition = {version,index};
    try { sessionStorage.setItem('nowhere.postcard.position',JSON.stringify(cardPosition)); } catch {}
    const design = deck[index];
    const season = design.season;
    const fallback = seasonCards.card([], season);
    const photo = content.querySelector('.mail-photo img');
    const src = imagePath(design.image) || fallback.image;
    const fine = content.querySelector('.mail-photo source');
    if (/^assets\/scene\/(field|cloudy|rain)\.webp$/.test(src)) fine.srcset = src.replace('.webp','.avif');
    else fine.removeAttribute('srcset');
    photo.onerror = () => {photo.onerror=null;fine.removeAttribute('srcset')};
    photo.src = src;
    photo.alt = seasonCards.names[season] + '明信片 · ' + design.title;
    content.querySelector('[data-postcard-name]').textContent = design.title || seasonCards.names[season]+'明信片';
    content.querySelector('[data-card-season]').textContent = design.title;
    const lines = seasonCards.lines(str(design.text).trim() || fallback.text);
    const pool = lines.length > 1 ? lines.filter(line => line !== previousLine) : lines;
    previousLine = pool[Math.floor(Math.random()*pool.length)];
    content.querySelector('[data-card-bio]').textContent = previousLine;
  }
  function setupPostcard(content) {
    const card = content.querySelector('.mail-card');
    const front = card.querySelector('[data-card-front]');
    const back = card.querySelector('[data-card-back]');
    const bio = card.querySelector('[data-card-bio]');
    const control = card.querySelector('[data-card-flip]');
    const controlLabel = control.querySelector('[data-card-flip-label]') || control;
    const frontAction = controlLabel.textContent.trim();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let turning = false;

    card.querySelector('[data-card-title]').textContent = str(site.welcomeTitle).trim() || '欢迎来到 Nowhere';
    card.querySelector('[data-card-weather]').textContent = postmark;
    refreshPostcard(content);
    card.querySelector('[data-card-signature]').textContent = str(site.signature).trim() || 'Nowhere 站长';
    const intro = content.querySelector('.home-intro');
    const introText = str(site.about).trim() || str(site.welcomeText).trim();
    intro.hidden = !introText;
    intro.querySelector('p').textContent = introText;
    back.id = 'home-postcard-back';
    control.setAttribute('aria-controls', back.id);
    control.setAttribute('aria-expanded', 'false');

    function tilt(face, from, to, duration, easing) {
      if (reduce.matches || document.documentElement.dataset.motion === 'off' || !face.animate) return;
      const pose = angle => ({transform:'perspective(1000px) rotateY(' + angle + 'deg)'});
      return face.animate([pose(from), pose(to)], {duration, easing}).finished;
    }
    card.addEventListener('click', async event => {
      if (turning) return;
      if (event.target.closest('[data-card-next]')) {
        desktopSounds.play('page');
        refreshPostcard(content);
        return;
      }
      if (!control.contains(event.target) && (bio.contains(event.target) || !window.getSelection()?.isCollapsed)) return;
      desktopSounds.play('page');
      const toBack = back.hidden;
      const current = toBack ? front : back, next = toBack ? back : front;
      const direction = toBack ? 1 : -1;
      turning = true;
      try {
        await tilt(current, 0, -88 * direction, 125, 'ease-in');
        current.hidden = true;
        next.hidden = false;
        controlLabel.textContent = toBack ? '翻回正面' : frontAction;
        control.setAttribute('aria-expanded', String(toBack));
        content.scrollTop = 0;
        if (card.isConnected) {
          boundWindows();
          await tilt(next, 88 * direction, 0, 170, 'ease-out');
        }
      } finally { turning = false; }
    });
  }
  function render(id, content) {
    const page = pages.get(id);
    if (page) { detail(content, page); return; }
    if (id === 'diary' || id === 'works' || id === 'about') {
      linkedEntries(content, {diary, works, about}[id], id);
      return;
    }
    const template = document.getElementById(id);
    if (!(template instanceof HTMLTemplateElement)) return;
    content.append(template.content.cloneNode(true));
    switch (id) {
      case 'home':
        setupPostcard(content);
        break;
      case 'links': linkList(content); break;
      case 'wallpaper':
        if (customWallpaper) {
          const img = content.querySelector('img');
          img.src = wallpaper; img.alt = siteTitle + ' 桌面壁纸';
        }
        break;
      case 'crt':
        content.querySelector('.mini strong').textContent = siteTitle;
        if (customWallpaper) content.querySelector('.mini').style.backgroundImage = 'url("' + wallpaper + '")';
        break;
    }
  }
  function resolve(id) {
    if (id === 'random-about') {
      if (!about.size) return 'about';
      const articles = [...about.values()].filter(page => about.size === 1 || page.route !== lastOwnerArticle);
      lastOwnerArticle = articles[Math.floor(Math.random() * articles.length)].route;
      return lastOwnerArticle;
    }
    if (id === 'note' && !pages.has(id)) return featured?.route || 'diary';
    return id;
  }
  return {pages, render, resolve, customWallpaper, refreshPostcard};
})();
