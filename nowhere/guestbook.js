function setupGuestbook(win) {
  const form = win.querySelector('form');
  const send = form.querySelector('[type=submit]');
  const feedback = form.querySelector('[role=status]');
  const wallState = win.querySelector('.wall-state');
  const list = win.querySelector('.guest-entries');
  const refresh = win.querySelector('[data-refresh-wall]');
  const wall = win.querySelector('.guest-wall'), writer = win.querySelector('.guest-write');
  const compose = win.querySelector('[data-write-guest]');
  const url = new URL('api/guestbook', document.baseURI);
  let online = false, sending = false, lastAttempt;
  function showView(writing) {
    writing = writing && !compose.hidden;
    if (wall.hidden === writing) return;
    wall.hidden = writing;
    writer.hidden = !writing;
    win.querySelector('.inside').scrollTop = 0;
    const focusTarget = writing ? writer.querySelector('h2') : (compose.hidden || compose.disabled ? wall.querySelector('h2') : compose);
    focusTarget.focus({preventScroll:true});
    boundWindows();
    if (!writing && !compose.hidden && !refresh.disabled) loadWall();
  }
  win.querySelector('[data-return-wall]').onclick = () => {
    if (mobile.matches && location.hash === '#guestbook/write') goBack();
    else openWindow('guestbook');
  };

  function showEntries(rows) {
    list.replaceChildren();
    for (const row of rows) {
      const entry = document.createElement('li');
      const name = document.createElement('strong');
      const date = document.createElement('time');
      const body = document.createElement('p');
      name.textContent = row.name;
      date.dateTime = row.createdAt;
      date.textContent = new Date(row.createdAt).toLocaleDateString('zh-CN');
      body.textContent = row.text;
      entry.append(name, date, body);
      list.append(entry);
    }
    wallState.textContent = rows.length ? '' : '还没有公开的留言。';
  }
  function readOnly() {
    showEntries(globalThis.NOWHERE_GUESTBOOK || []);
    online = false;
    compose.hidden = true;
    refresh.hidden = true;
    win.querySelector('[data-static-wall]').hidden = false;
    showView(false);
  }
  async function loadWall() {
    if (location.protocol === 'file:' || document.documentElement.hasAttribute('data-static')) { readOnly(); return; }
    refresh.disabled = true;
    try {
      const result = await fetch(url, {cache:'no-store'});
      if ([404,405].includes(result.status) || (result.ok && !result.headers.get('Content-Type')?.includes('application/json'))) {
        readOnly(); return;
      }
      if (!result.ok) throw Error();
      const {entries} = await result.json();
      if (!Array.isArray(entries)) throw Error();
      showEntries(entries);
      online = true;
    } catch {
      wallState.textContent = '留言服务暂时连不上，点击「刷新留言」重试。';
      if (!online) showView(false);
    } finally {
      refresh.disabled = false;
      send.disabled = !online || sending;
      compose.disabled = !online;
      boundWindows();
    }
  }
  refresh.onclick = loadWall;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!online || sending) return;
    const {nickname, message} = form.elements;
    const name = nickname.value.trim(), text = message.value.trim();
    if (!name || !text) {
      feedback.textContent = '请填写昵称和留言。';
      (name ? message : nickname).focus();
      return;
    }
    if (!lastAttempt || lastAttempt.name !== name || lastAttempt.text !== text) {
      lastAttempt = {name, text, requestId:crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('')};
    }
    sending = true;
    send.disabled = nickname.readOnly = message.readOnly = true;
    feedback.textContent = '正在提交…';
    try {
      const result = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(lastAttempt)});
      const reply = await result.json();
      if (result.status !== 202 || reply.status !== 'received') throw Error(reply.error || '提交结果未确认，可以重试。');
      lastAttempt = null;
      form.reset();
      feedback.textContent = '已送交站主审核。通过后会显示在「公开留言」。';
      desktopSounds.play('saved');
    } catch (error) {
      feedback.textContent = error instanceof TypeError || error instanceof SyntaxError ? '未能确认收件，内容已保留，可以重试。' : error.message;
    } finally {
      sending = false;
      nickname.readOnly = message.readOnly = false;
      send.disabled = !online;
    }
  });
  loadWall();
  return showView;
}
