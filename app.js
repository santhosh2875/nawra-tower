// Nawra Tower. Every picture is a "scene" with a camera (transform only). Addresses: #/  #/floor/18  #/penthouse  #/arrival, + /room-id
(() => {
  const D = window.NAWRA, HAVE = window.HAVE || {}, [W, H] = D.size;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, body = document.body, world = $('#world');
  const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const TOP = D.groups.find(g => g.key === 'high').from, LOW = D.groups.find(g => g.key === 'low').to;
  const taken = n => D.reserved.includes(n);
  const gardenOf = n => D.tower.gardens.find(g => n >= g.floors[0] && n <= g.floors[1]);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const recN = +new URLSearchParams(location.search).get('rec'), REC = recN ? { n: recN, ms: 1100, frames: {}, keep: [] } : null;

  /* ---------- scenes ---------- */
  const scenes = {}, SKY = 110, SIDE = 600, BASE = 1470, EXT = 430, HOME = [1341, 0];
  // the tower picture has 110 px more sky and 600 px more scenery on each side than the others, so that in any window
  // the whole building fits, from the crown down to the fountain (BASE)
  const cover = () => Math.max(innerWidth / W, innerHeight / H);
  // floor pictures have 430 px of soft dark surroundings above and below, so a squarish window shows the whole floor instead of its middle
  const squarish = () => innerWidth > 720 && innerWidth / innerHeight < 1.35;
  const fitScale = s => s && s.foot && squarish() ? Math.max(innerHeight / (H + 2 * EXT), Math.min(cover(), innerWidth / (W * .88))) : !s || !s.side ? cover() : Math.max(Math.min(innerWidth / W, innerHeight / (BASE + SKY)), innerHeight / (H + SKY), innerWidth / (W + 2 * SIDE));
  const src = name => 'assets/img/' + name + (fitScale() * W * Math.min(devicePixelRatio || 1, 2) > 1750 ? '' : '-s') + '.webp';
  function scene(key, image, night) {
    const root = el('div', 'scene'), cam = el('div', 'cam'), pins = el('div', 'cam pins'); root.append(cam, el('div', 'shade'), pins); world.append(root);
    return scenes[key] = { key, root, cam, pins, sky: key === 'home' ? SKY : D.plans[key] ? EXT : 0, foot: D.plans[key] ? EXT : 0, side: key === 'home' ? SIDE : 0, image, night, at: { x: W / 2, y: H / 2, k: 1 } };
  }
  const addImg = (s, name, cls) => {
    const i = new Image(); i.alt = ''; i.className = cls || ''; i.draggable = false; i.src = src(name);
    s.cam.prepend(i); if (cls === 'night') s.cam.children[0].after(s.cam.querySelector('img:not(.night)') || i);
    return i.decode().catch(() => {}).then(() => i);
  };
  function load(s) {
    if (s.ready) return s.ready;
    return s.ready = addImg(s, s.image).then(day => s.night ? addImg(s, s.night, 'night').then(n => { s.cam.prepend(day); day.after(n); s.nightImg = n; paintHour(); }) : 0);
  }
  // put picture point (x, y) in the middle of the window at zoom k, without ever showing the picture's edge
  function look(s, x, y, k, ms = 0, ease = 'cubic-bezier(.45,0,.2,1)') {
    const f = fitScale(s) * k, w = (W + 2 * s.side) * f, h = (H + s.sky + s.foot) * f; if (s.foot) y = H / 2;
    const tx = clamp(innerWidth / 2 - (x + s.side) * f, innerWidth - w, 0), ty = clamp(innerHeight / 2 - (y + s.sky) * f, innerHeight - h, 0);
    s.at = { x: (innerWidth / 2 - tx) / f - s.side, y: (innerHeight / 2 - ty) / f - s.sky, k };
    for (const c of [s.cam, s.pins]) { c.style.transition = ms && !calm ? `transform ${ms}ms ${ease}` : 'none'; c.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${k})`; }
    if (!ms) void s.cam.offsetWidth;
  }
  function size(s) {
    const f = fitScale(s); for (const c of [s.cam, s.pins]) { c.style.width = (W + 2 * s.side) * f + 'px'; c.style.height = (H + s.sky + s.foot) * f + 'px'; }
    s.root.classList.toggle('can-pan', s.key !== 'home' && W * f > innerWidth + 40);
    look(s, s.at.x, s.at.y, s.at.k);
  }

  scene('home', 'hero').at = { x: HOME[0], y: HOME[1], k: 1 };
  for (const k in D.plans) scene(k, D.plans[k].image, k === 'penthouse' && !HAVE.penthouseNight ? null : D.plans[k].night);
  scene('arrival', 'arrival');

  /* ---------- floors that light up on the tower ---------- */
  const T = D.tower, floors = {};
  const band = (x0, x1, y0, y1) => {   // rounded corners: seen from the ground, the ends of the high floors droop a little
    const c = 46, a = (900 - y0) * .026, b = (900 - y1) * .026;
    return `M${x0} ${y0 + a}Q${x0 + 6} ${y0} ${x0 + c} ${y0}H${x1 - c}Q${x1 - 6} ${y0} ${x1} ${y0 + a}V${y1 + b}Q${x1 - 6} ${y1} ${x1 - c} ${y1}H${x0 + c}Q${x0 + 6} ${y1} ${x0} ${y1 + b}Z`;
  };
  const pair = b => `<path d="${band(...T.left, b[0], b[1])}"/><path d="${band(...T.right, b[2], b[3])}"/>`;
  T.bands.forEach((b, i) => floors[TOP - i] = { shape: pair(b), y: (b[0] + b[3]) / 2 });
  floors.penthouse = { shape: pair(T.penthouse), y: 150 };
  floors.arrival = { shape: `<path d="M${T.lobby[0]} ${T.lobby[1] + 40}L1005 ${T.lobby[1]}H1677L${T.lobby[2]} ${T.lobby[1] + 40}V${T.lobby[3]}H${T.lobby[0]}Z"/>`, y: 1290 };
  scenes.home.cam.insertAdjacentHTML('beforeend', `<svg class="hit" viewBox="${-SIDE} ${-SKY} ${W + 2 * SIDE} ${H + SKY}" aria-hidden="true">` +
    Object.entries(floors).map(([k, f]) => `<g data-floor="${k}"${taken(+k) ? ' class="is-taken"' : ''}>${f.shape}</g>`).join('') + '</svg>');
  const hrefOf = k => isNaN(k) ? '#/' + k : '#/floor/' + k;
  const floorTip = k => {
    if (k === 'penthouse') return ['Penthouse', D.plans.penthouse.facts];
    if (k === 'arrival') return ['Lobby and arrival', 'Fountain drive, lobby, fairway'];
    const g = gardenOf(+k); return ['Floor ' + k, D.plans.residence.facts + (g ? '<br>' + g.name : ''), taken(+k) ? 'Reserved, open to look' : 'Available'];
  };
  let hot = null;
  function heat(k) {
    if (hot === k) return; hot = k;
    $$('[data-floor]').forEach(e => e.classList.toggle('is-hot', e.dataset.floor === String(k)));
  }

  /* ---------- the small card by the pointer ---------- */
  const tip = $('#tip');
  function showTip(html, x, y, gap = 24) {
    if (tip.dataset.k !== html) { tip.innerHTML = html; tip.dataset.k = html; }
    const r = tip.getBoundingClientRect(); let l = x + gap, t = y - r.height / 2;
    if (l + r.width > innerWidth - 12) l = x - r.width - gap;
    tip.style.transform = `translate(${l}px,${clamp(t, 84, innerHeight - r.height - 12)}px)`; tip.classList.add('is-on');
  }
  const hideTip = () => tip.classList.remove('is-on');
  scenes.home.root.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || turning) return;
    const g = e.target.closest('g[data-floor]');
    if (!g || busy) { heat(null); return hideTip(); }
    heat(g.dataset.floor); const [a, b, c] = floorTip(g.dataset.floor);
    showTip(`<div><b>${a}</b><p>${b}</p><em>${c || 'Click to open'}</em></div>`, e.clientX, e.clientY);
  });
  scenes.home.root.addEventListener('pointerleave', () => { heat(null); hideTip(); });
  scenes.home.root.addEventListener('click', e => { const g = e.target.closest('g[data-floor]'); if (g && !busy && !turning && !tbDragged) location.hash = hrefOf(g.dataset.floor); });

  /* ---------- numbered dots ---------- */
  function pin(s, n, at, name, onclick, tipHtml) {
    const b = el('button', 'pin', `<b>${n}</b><span>${name}</span>`); b.type = 'button'; b.setAttribute('aria-label', name);
    b.style.left = at[0] / W * 100 + '%'; b.style.top = (at[1] + s.sky) / (H + s.sky + s.foot) * 100 + '%'; b.onclick = () => { if (!s.dragged) onclick(); };
    if (tipHtml) {
      const on = () => { const r = b.getBoundingClientRect(); showTip(tipHtml, r.x + 22, r.y + 22, 62); };
      b.onpointerenter = e => e.pointerType !== 'touch' && on(); b.onpointerleave = b.onblur = hideTip; b.onfocus = () => b.matches(':focus-visible') && on();
    }
    s.pins.append(b); return b;
  }
  for (const k in D.plans) D.plans[k].rooms.forEach((r, i) => pin(scenes[k], i + 1, r.at, r.name, () => location.hash = base(route) + '/' + r.id,
    `<img src="assets/img/thumb-${r.id}.webp" alt=""><div><b>${r.name}</b><p>${r.line}</p><em>Click to look around</em></div>`));

  /* ---------- arrival ---------- */
  let spot = null;
  function goSpot(i) {
    spot = spot === i ? null : i; const s = scenes.arrival, p = D.arrival.spots[spot];
    s.pins.classList.toggle('is-away', !!p); if (p) look(s, ...p.look, 1300); else look(s, W / 2, H / 2, 1, 1100);
    $$('.card').forEach((c, n) => { c.classList.toggle('is-on', n === spot); c.setAttribute('aria-pressed', n === spot); }); spotPins.forEach((c, n) => { c.classList.toggle('is-on', n === spot); });
  }
  const spotPins = D.arrival.spots.map((p, i) => {
    const c = el('button', 'card', `<img src="assets/img/thumb-${p.id}.webp" alt="" loading="lazy"><b>${p.name}</b><span>${p.line}</span>`); c.type = 'button'; c.onclick = () => goSpot(i); $('#cards').append(c);
    return pin(scenes.arrival, i + 1, p.at, p.name, () => goSpot(i));
  });

  /* ---------- drag to look across a picture that is wider than the window ---------- */
  Object.values(scenes).forEach(s => {
    let from = null;
    s.root.addEventListener('pointerdown', e => { s.dragged = false; if (s.root.classList.contains('can-pan') || s.at.k > 1) from = { x: e.clientX, y: e.clientY, at: { ...s.at } }; });
    addEventListener('pointermove', e => {
      if (!from || s.key === 'home') return; const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!s.dragged && Math.hypot(dx, dy) < 6) return;
      s.dragged = true; s.root.classList.add('is-dragging'); hideTip(); const f = fitScale(s) * s.at.k; look(s, from.at.x - dx / f, from.at.y - dy / f, s.at.k);
    });
    const up = () => { from = null; s.root.classList.remove('is-dragging'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });

  /* ---------- day to night ---------- */
  const hour = $('#hour'), out = $('#hour-out');
  function paintHour() {
    const t = hour.value / 1000, o = t * t * (3 - 2 * t);
    for (const k in scenes) if (scenes[k].nightImg) scenes[k].nightImg.style.opacity = o;
    const m = 18 * 60 + 15 + Math.round(t * 150 / 5) * 5; out.textContent = (Math.floor(m / 60) - 12) + ':' + String(m % 60).padStart(2, '0') + ' PM';
    out.style.left = `calc(${t * 100}% + ${10 - t * 20}px)`; hour.setAttribute('aria-valuetext', out.textContent);
  }
  hour.addEventListener('input', paintHour);

  /* ---------- floor list ---------- */
  const list = $('#picker-list'), pbtn = $('.picker-btn');
  list.innerHTML = D.groups.map(g => {
    if (!g.from) return `<button type="button" class="wide" data-floor="${g.key}">${g.name}<span>${g.range}</span></button>`;
    let b = ''; for (let n = g.from; n >= g.to; n--) b += `<button type="button" data-floor="${n}"${taken(n) ? ' class="is-taken"' : ''} aria-label="Floor ${n}${taken(n) ? ', reserved' : ''}">${n}</button>`;
    return `<section><h3>${g.name}<span>${g.range}</span></h3><div class="grid">${b}</div></section>`;
  }).join('') + '<small>Crossed out floors are reserved.</small>';
  const openList = on => { list.hidden = !on; pbtn.setAttribute('aria-expanded', on); if (!on) heat(null); };
  pbtn.onclick = () => openList(list.hidden);
  list.onclick = e => { const b = e.target.closest('[data-floor]'); if (b) { openList(false); location.hash = hrefOf(b.dataset.floor); } };
  list.onpointerover = e => { const b = e.target.closest('[data-floor]'); if (route.view === 'home') heat(b ? b.dataset.floor : null); };
  addEventListener('pointerdown', e => { if (!list.hidden && !e.target.closest('.picker, [data-choose]')) openList(false); });
  $('[data-choose]').onclick = () => { openList(true); (list.querySelector('.is-on') || list.querySelector('button')).focus({ preventScroll: true }); };
  $$('[data-step]').forEach(b => b.onclick = () => { location.hash = '#/floor/' + clamp(route.floor + +b.dataset.step, LOW, TOP); });

  /* ---------- moving between screens ---------- */
  let route = { view: 'home' }, on = null, busy = false, nav = 0, turning = false;
  const base = r => r.view === 'floor' ? '#/floor/' + r.floor : r.view === 'home' ? '#/' : '#/' + r.view;
  function parse() {
    const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/');
    if (a === 'floor' && +b >= LOW && +b <= TOP) return { view: 'floor', floor: Math.round(+b), scene: 'residence', room: c };
    if (a === 'penthouse') return { view: a, scene: a, room: b };
    if (a === 'arrival') return { view: a, scene: a };
    return { view: 'home', scene: 'home' };
  }
  const show = s => { for (const k in scenes) scenes[k].root.classList.toggle('is-on', scenes[k] === s); on = s; };
  function words() {
    body.dataset.view = route.view; body.classList.toggle('has-night', !!(scenes[route.scene] && scenes[route.scene].night));
    const plan = D.plans[route.scene];
    if (plan) {
      const g = route.floor && gardenOf(route.floor);
      $('#floor-name').textContent = route.floor ? 'Floor ' + route.floor : 'Penthouse';
      $('#floor-facts').textContent = plan.facts + (g ? ' · ' + g.name.toLowerCase() : '') + (route.floor && taken(route.floor) ? ' · reserved' : '');
      $('#rooms').innerHTML = plan.rooms.map(r => `<a class="glass" href="${base(route)}/${r.id}">${r.name}</a>`).join('');
      $('[data-step="1"]').disabled = route.floor >= TOP; $('[data-step="-1"]').disabled = route.floor <= LOW;
    }
    $('#picker-now').textContent = route.floor || ({ penthouse: '23–24', arrival: 'G–2' })[route.view] || '';
    $$('#picker-list [data-floor]').forEach(b => b.classList.toggle('is-on', b.dataset.floor === String(route.floor || route.view)));
    const tab = route.view === 'floor' ? 'home' : route.view;
    $$('.tabs a').forEach(a => { const yes = a.dataset.tab === tab; a.classList.toggle('is-on', yes); if (yes) { a.setAttribute('aria-current', 'page'); const i = $('.tabs i'); i.style.width = a.offsetWidth + 'px'; i.style.transform = `translateX(${a.offsetLeft - 1}px)`; } else a.removeAttribute('aria-current'); });
  }
  // fetch the fly-in clips quietly once the home picture is up, so a click starts at once
  const clipReady = {}, clipUrl = name => 'assets/video/' + name + '.mp4';
  async function getClip(name) { if (clipReady[name] === undefined) { clipReady[name] = ''; try { clipReady[name] = URL.createObjectURL(await (await fetch(clipUrl(name))).blob()); } catch (e) { /* it streams on click instead */ } } }
  const saving = () => calm || REC || (navigator.connection && navigator.connection.saveData);
  async function readyClips() {
    if (saving()) return; if (HAVE.flyResidence) await getClip('fly-residence'); if (HAVE.flyPenthouse) await getClip('fly-penthouse');
    if (N && !matchMedia('(pointer: coarse)').matches) loadTurn();
  }
  // one leg of a flight: dir 'fly' (from the tower into a floor) or 'back' (out again). True when it ran to its end.
  let endClip = null;
  async function playClip(dir, key, id, rate = 1) {
    const v = $('#fly'), name = dir + '-' + key; v.classList.remove('is-leaving');
    if (REC) { v.hidden = false; return await recPlay(key, dir === 'fly' ? 0 : REC.n - 1, dir === 'fly' ? REC.n - 1 : 0, REC.ms / rate) && id === nav; }
    v.src = clipReady[name] || clipUrl(name); v.playbackRate = rate; v.hidden = false;
    try { await v.play(); await Promise.race([new Promise(r => { v.onended = v.onerror = endClip = r; }), wait(9000)]); } catch (e) { /* no clip: the picture simply appears */ }
    return id === nav;
  }
  // recording only (?rec=130): the paused clock of the recorder cannot run a <video>, so the same clips play as numbered pictures
  function recPlay(key, a, b, ms) {
    const v = $('#fly'), g = v.getContext('2d'), t0 = performance.now(), my = REC.run = (REC.run || 0) + 1; REC.key = key;
    return new Promise(done => { endClip = () => { REC.run++; done(false); }; (function f() {
      if (REC.run !== my) return; const u = clamp((performance.now() - t0) / ms, 0, 1), p = REC.pos = a + (b - a) * u, i = Math.floor(p), F = REC.frames[key];
      g.globalAlpha = 1; g.drawImage(F[i], 0, 0); if (i + 1 < REC.n) { g.globalAlpha = .5; g.drawImage(F[i + 1], 0, 0); }
      if (u < 1) requestAnimationFrame(f); else { REC.pos = 0; done(true); }
    })(); });
  }
  async function go() {
    const prev = route, was = on; route = parse(); const id = ++nav, s = scenes[route.scene];
    if (endClip) { endClip(); endClip = null; } if (!(REC && REC.pos)) $('#fly').hidden = true;
    hideTip(); heat(null); openList(false); setTurn(false); if (spot !== null) goSpot(spot);
    words(); await load(s); if (id !== nav) return;
    if (was === s && s === scenes.home && REC && REC.pos) {                       // recording: turned back half way in, the flight runs backwards
      await recPlay(REC.key, REC.pos, 0, 620); const v = $('#fly'); v.classList.add('is-leaving'); busy = false; body.classList.remove('is-flying'); look(s, ...HOME, 1, 300); wait(300).then(() => { if (id === nav) v.hidden = true; });
    } else if (was === s) { busy = false; body.classList.remove('is-flying');                                                             // another floor with the same plan: a short lift ride
      if (prev.floor !== route.floor && !calm) s.cam.animate([{ opacity: .25, translate: `0 ${route.floor > prev.floor ? 34 : -34}px` }, { opacity: 1, translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
    } else {
      busy = true; body.classList.add('is-flying');
      const f = floors[route.floor || route.view], home = scenes.home, clipOf = k => HAVE[k === 'penthouse' ? 'flyPenthouse' : 'flyResidence'];
      const legs = []; if (!calm && was) { if (D.plans[was.key] && HAVE.back) legs.push(['back', was.key]); if (D.plans[s.key] && clipOf(s.key) && (was === home || legs.length)) legs.push(['fly', s.key]); }
      if (legs.length) {                                                          // fly in, fly out, or out of one floor and into another
        const v = $('#fly'), eq = cover() / fitScale(home), at = was.at;           // the clips begin and end on the picture without the extra sky
        const quick = x => { for (const c of Object.values(scenes)) c.root.style.transition = x; }, frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        if (was === home) { look(home, W / 2, H / 2, eq, 260); await wait(260); } else if (Math.hypot(at.x - W / 2, at.y - H / 2) > 4 || fitScale(was) < cover()) { look(was, W / 2, H / 2, cover() / fitScale(was), 220); await wait(220); }
        for (const [n, [dir, key]] of legs.entries()) {
          if (n) { quick('none'); look(home, W / 2, H / 2, eq); show(home); }
          if (id !== nav || !await playClip(dir, key, id, legs.length > 1 ? 1.6 : 1)) { if (id === nav) v.hidden = true; quick(''); return; }
        }
        quick('none'); if (s === home || legs.at(-1)[0] === 'back') look(home, W / 2, H / 2, eq); else look(s, W / 2, H / 2, cover() / fitScale(s));
        show(D.plans[s.key] ? s : home); void s.root.offsetWidth; await frame(); if (id !== nav) return quick('');
        v.classList.add('is-leaving'); if (D.plans[s.key]) body.classList.remove('is-flying');                                            // the next picture is there at once behind the clip, then the clip fades away
        if (s === home) look(home, ...HOME, 1, 480); else if (D.plans[s.key] && fitScale(s) < cover()) look(s, W / 2, H / 2, 1, 620, 'cubic-bezier(.3,0,.15,1)');
        if (s === scenes.arrival) { quick(''); look(s, W / 2, H / 2, 1.08); show(s); look(s, W / 2, H / 2, 1, 1000, 'cubic-bezier(.15,.7,.2,1)'); }
        await wait(300); quick(''); if (id === nav) v.hidden = true;
      } else if (was === scenes.home && f) {                                     // fly into the lit floor, then open it
        heat(route.floor || route.view); look(was, HOME[0], f.y, route.view === 'arrival' ? 1.9 : 3.4, 1150, 'cubic-bezier(.6,0,.75,.55)');
        await wait(720); if (id !== nav) return; look(s, W / 2, H / 2, 1.22); show(s); look(s, W / 2, H / 2, 1, 1100, 'cubic-bezier(.12,.7,.2,1)'); await wait(620);
      } else if (s === scenes.home && was) {                                     // step back out of the floor
        const g = floors[prev.floor || prev.view]; look(s, HOME[0], g ? g.y : 700, 2); show(s); look(s, ...HOME, 1, 1200, 'cubic-bezier(.15,.7,.2,1)'); await wait(700);
      } else { look(s, s === scenes.home ? HOME[0] : W / 2, H / 2, 1.08); show(s); look(s, s === scenes.home ? HOME[0] : W / 2, s === scenes.home ? HOME[1] : H / 2, 1, 1000, 'cubic-bezier(.15,.7,.2,1)'); await wait(500); }
      if (id !== nav) return; heat(null); if (s !== scenes.home) look(scenes.home, ...HOME, 1);
      busy = false; body.classList.remove('is-flying');
    }
    if (HAVE.back && D.plans[route.scene] && !saving()) getClip('back-' + route.scene);                    // so flying out starts at once too
    const plan = D.plans[route.scene], r = plan && plan.rooms.find(r => r.id === route.room);
    if (r) openRoom(plan, r); else closeRoom();
  }
  addEventListener('hashchange', go);

  /* ---------- windows (room, booking) ---------- */
  let back = null;
  const openVeil = (v, focus) => { back = document.activeElement; v.hidden = false; focus.focus({ preventScroll: true }); };
  const closeVeil = v => { if (v.hidden) return; v.hidden = true; if (back && back.isConnected) back.focus({ preventScroll: true }); };
  const shut = () => { if (!$('#book').hidden) closeVeil($('#book')); else if (!$('#room').hidden) location.hash = base(route); };
  $$('.veil').forEach(v => {
    v.addEventListener('pointerdown', e => { if (e.target === v) shut(); });
    v.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return; const f = [...v.querySelectorAll('button, input, [tabindex="0"]')].filter(x => x.offsetParent); const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    });
  });
  $$('[data-close]').forEach(b => b.onclick = shut);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($$('.veil').some(v => !v.hidden)) shut(); else if (!list.hidden) openList(false); else if (turning) setTurn(false); else if (spot !== null) goSpot(spot); else if (route.view !== 'home') location.hash = '#/'; }
  });

  /* ---------- the turning room view ---------- */
  const pano = $('#pano'), pcam = $('.pano-cam'), pimg = $('#pano-img'), VIEW = 150; // the picture is shown as a 150 degree sweep
  let P = { x: 0, v: 0, w: 1, pw: 1, drag: null, raf: 0, room: null };
  function panoSize() { const w = pano.clientWidth, h = pano.clientHeight, r = 2688 / 1152; P.pw = w; P.w = Math.max(h * r, w * 1.4); const ih = P.w / r; pcam.style.width = P.w + 'px'; pcam.style.height = ih + 'px'; P.y = (h - ih) / 2; panoDraw(); }
  function panoDraw() {
    const max = P.w - P.pw; P.x = clamp(P.x, 0, max); pcam.style.transform = `translate3d(${-P.x}px,${P.y}px,0)`;
    const mid = (P.x + P.pw / 2) / P.w * VIEW - VIEW / 2, half = P.pw / P.w * VIEW / 2, pt = a => { a = (a - 90) * Math.PI / 180; return (26 * Math.cos(a)).toFixed(1) + ' ' + (26 * Math.sin(a)).toFixed(1); };
    $('#dial-view').setAttribute('d', `M0 0L${pt(mid - half)}A26 26 0 0 1 ${pt(mid + half)}Z`);
    const d = Math.round(mid); $('#dial-deg').textContent = Math.abs(d) < 2 ? 'Straight ahead' : Math.abs(d) + '° ' + (d < 0 ? 'left' : 'right');
  }
  function glide() { cancelAnimationFrame(P.raf); let last = performance.now(); (function f(n) { const dt = Math.min(40, n - last); last = n; if (P.drag || Math.abs(P.v) < .01) return; P.x += P.v * dt; P.v *= Math.pow(.994, dt); panoDraw(); P.raf = requestAnimationFrame(f); })(last); }
  addEventListener('dragstart', e => { if (e.target.nodeName !== 'INPUT') e.preventDefault(); });            // a selected word must never turn a look-around into a text drag
  pano.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; P.drag = { x: e.clientX, at: P.x, t: e.timeStamp }; P.v = 0; pano.setPointerCapture(e.pointerId); });
  pano.addEventListener('pointermove', e => { if (!P.drag) return; const nx = P.drag.at - (e.clientX - P.drag.x), dt = Math.max(1, e.timeStamp - P.drag.t); P.v = P.v * .6 + (nx - P.x) / dt * .4; P.drag.t = e.timeStamp; P.x = nx; panoDraw(); });
  const drop = () => { if (P.drag) { P.drag = null; glide(); } }; pano.addEventListener('pointerup', drop); pano.addEventListener('pointercancel', drop);
  pano.addEventListener('wheel', e => { e.preventDefault(); P.x += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .6; panoDraw(); }, { passive: false });
  pano.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); P.v = d * .9; glide(); } });
  async function openRoom(plan, r) {
    const veil = $('#room'), first = veil.hidden; P.room = r; P.plan = plan; P.v = 0;
    $('#room-where').textContent = route.floor ? 'Floor ' + route.floor : 'Penthouse'; $('#room-name').textContent = r.name; $('#room-line').textContent = r.line;
    hideTip(); if (first) openVeil(veil, pano);
    pimg.src = `assets/img/thumb-${r.id}.webp`; pimg.style.opacity = 0; const im = new Image(); im.src = src('room-' + r.id); if (!REC) await im.decode().catch(() => {});
    if (P.room !== r) return; pimg.src = im.src; pimg.alt = r.name + ': ' + r.line; pimg.style.opacity = 1; P.x = 0; panoSize(); P.x = (P.w - P.pw) * .3; panoDraw(); if (!calm && !REC) { P.v = .32 * P.pw / 1200; glide(); }
  }
  function closeRoom() { P.room = null; closeVeil($('#room')); }
  $$('[data-room]').forEach(b => b.onclick = () => { const a = P.plan.rooms, i = (a.indexOf(P.room) + +b.dataset.room + a.length) % a.length; location.replace(base(route) + '/' + a[i].id); });

  /* ---------- 360 turn of the tower (only when the clip has been cut into frames) ---------- */
  const N = HAVE.turn || 0, tbtn = $('#turn'); let frames = null, cv = null, ang = 0;
  const SIDES = ['Front', 'Right side', 'Back', 'Left side'];
  tbtn.hidden = !N;
  function drawTurn() {
    const i = Math.round(((ang % 360 + 360) % 360) / 360 * N) % N, im = frames[i];
    if (im && im.complete && im.naturalWidth) { if (cv.width !== im.naturalWidth) { cv.width = im.naturalWidth; cv.height = im.naturalHeight; } cv.getContext('2d').drawImage(im, 0, 0); }
    const d = Math.round((ang % 360 + 360) % 360); $('#turn-deg').textContent = d + '°'; $('#turn-side').textContent = SIDES[Math.round(d / 90) % 4]; $('#turn-hand').setAttribute('transform', `rotate(${d} 12 12)`);
  }
  let framesUp = false, loading = null;
  function loadTurn() {                                                         // also called quietly after the page is up, so the button answers at once
    return loading = loading || (async () => { frames = Array.from({ length: N }, (_, i) => { const im = new Image(); im.src = `assets/turn/${String(i + 1).padStart(3, '0')}.webp`; return im; }); await Promise.all(frames.map(f => f.decode().catch(() => {}))); framesUp = true; })();
  }
  // the turn follows the hand softly and glides on a little after letting go
  let aim = 0, spin = 0, turnRaf = 0;
  function runTurn() {
    if (turnRaf) return; let last = performance.now();
    turnRaf = requestAnimationFrame(function f(n) {
      const dt = Math.min(40, n - last); last = n; if (!turning) { turnRaf = 0; return; }
      if (!td) { aim += spin * dt; spin *= Math.pow(.9955, dt); }
      const gap = aim - ang; ang += calm ? gap : gap * (1 - Math.exp(-dt / 45)); drawTurn();
      const front = Math.round(aim / 360) * 360;
      if (!td && Math.abs(spin) < .02 && Math.abs(aim - front) < 16) { spin = 0; aim = front; }                    // close to the front: settle on it
      if (!td && Math.abs(spin) < .004 && Math.abs(aim - ang) < .1) { ang = aim; drawTurn(); turnRaf = 0; if (ang === front) setTurn(false); return; }     // and the floors work again
      turnRaf = requestAnimationFrame(f);
    });
  }
  async function setTurn(yes, now) {
    if (yes === turning || !N) return; turning = yes; heat(null); hideTip();
    if (!yes) { if (cv) { cv.style.transition = 'opacity .3s, visibility 0s .3s'; cv.style.opacity = 0; cv.style.visibility = 'hidden'; } look(scenes.home, ...HOME, 1, 500); $('#turn-deg').textContent = '360° view'; $('#turn-side').textContent = ''; $('#turn-hand').removeAttribute('transform'); scenes.home.root.style.touchAction = ''; return; }
    if (!cv) { cv = el('canvas'); cv.style.cssText = 'inset:0;width:100%;height:100%'; scenes.home.cam.append(cv); }
    if (!framesUp) $('#turn-deg').textContent = 'Loading'; await loadTurn(); if (!turning) return;
    if (!now) { look(scenes.home, ...HOME, 1, 300); await wait(300); if (!turning) return; } cv.style.transition = 'none'; cv.style.opacity = 1; cv.style.visibility = 'visible'; scenes.home.root.style.touchAction = 'none'; if (!now) aim = 0; ang = spin = 0; drawTurn();
  }
  let td = null, tbDragged = false;
  const tdown = e => { aim = ang; spin = 0; td = { x: e.clientX, a: ang, lx: e.clientX, lt: e.timeStamp }; tbDragged = false; };
  tbtn.addEventListener('pointerdown', async e => { if (!turning) return; tdown(e); }); tbtn.onclick = () => { if (!tbDragged) setTurn(!turning); };
  let grab = null;                                                              // dragging the tower itself starts the turn, no button needed
  scenes.home.root.addEventListener('pointerdown', e => { tbDragged = false; if (turning) tdown(e); else if (framesUp && !busy && e.pointerType !== 'touch') grab = { x: e.clientX }; });
  addEventListener('pointerup', () => { grab = null; });
  addEventListener('pointermove', e => { if (grab && !turning && Math.abs(e.clientX - grab.x) > 8) { ang = aim = 0; td = { x: grab.x, a: 0, lx: e.clientX, lt: e.timeStamp }; grab = null; tbDragged = true; setTurn(true, true); } });
  addEventListener('pointermove', e => {
    if (!td || !turning || !framesUp) return; if (Math.abs(e.clientX - td.x) > 5) tbDragged = true;
    const k = 415 / innerWidth, dt = Math.max(1, e.timeStamp - td.lt); spin = spin * .6 - (e.clientX - td.lx) * k / dt * .4; td.lx = e.clientX; td.lt = e.timeStamp; aim = td.a - (e.clientX - td.x) * k; runTurn();
  });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (td && e.timeStamp - td.lt > 90) spin = 0; td = null; spin = clamp(spin, -.25, .25); if (turning && framesUp) runTurn(); });

  /* ---------- booking ---------- */
  const form = $('#book form'), TIMES = ['10:00', '12:30', '16:00', '18:15'];
  const chips = (box, name, a) => box.innerHTML = a.map((t, i) => `<label><input type="radio" name="${name}" value="${t}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('');
  const days = Array.from({ length: 5 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); });
  chips($('#book-days'), 'day', days); chips($('#book-times'), 'time', TIMES); const blank = form.innerHTML;
  function openBook() {
    if (form.dataset.sent) { form.innerHTML = blank; delete form.dataset.sent; form.querySelector('[data-close]').onclick = shut; }
    const r = P.room; $('#book-for').textContent = (route.floor ? 'Floor ' + route.floor : route.view === 'penthouse' ? 'The Penthouse' : 'Nawra, Dubai Hills') + (r ? ', ' + r.name.toLowerCase() : ''); openVeil($('#book'), form.querySelector('input:checked'));
  }
  $$('[data-book]').forEach(b => b.onclick = openBook);
  form.onsubmit = e => {
    e.preventDefault(); const f = new FormData(form), name = (f.get('name') || '').trim(), c = (f.get('contact') || '').trim(), err = $('#book-err');
    if (!name) { err.textContent = 'Please add your name.'; return form.name.focus ? form.elements.name.focus() : 0; }
    if (!/^\S+@\S+\.\S+$/.test(c) && c.replace(/\D/g, '').length < 7) { err.textContent = 'Please add a phone number or an email address.'; return form.elements.contact.focus(); }
    const h = el('h2'), p = el('p'), q = el('p'), b = el('button', 'btn', 'Done'); h.textContent = 'Thank you, ' + name; h.id = 'book-title'; p.textContent = `${f.get('day')} at ${f.get('time')}, ${$('#book-for').textContent}.`; q.textContent = 'This is a concept site, so nothing was sent.'; b.type = 'button'; b.onclick = shut;
    form.dataset.sent = 1; form.replaceChildren(form.querySelector('.close'), h, p, q, b); b.focus();
  };

  /* ---------- start ---------- */
  let rt; const resize = () => { aimHome(); if (scenes.home.at.k === 1) scenes.home.at.x = HOME[0]; Object.values(scenes).forEach(size); words(); if (!$('#room').hidden) panoSize(); };
  addEventListener('resize', () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(resize); });
  const aimHome = () => { HOME[0] = squarish() ? 1341 - innerWidth * .1 / fitScale(scenes.home) : 1341; };          // the title needs room on the left
  aimHome(); scenes.home.at.x = HOME[0]; Object.values(scenes).forEach(size); paintHour();
  (async () => {
    route = parse(); const s = scenes[route.scene]; words(); await load(s); show(s);
    if (route.view === 'home' && !calm && !REC) {
      look(s, HOME[0], 560, 1.5); look(s, ...HOME, 1, 4300, 'cubic-bezier(.2,.55,.15,1)');
      await Clouds.play(4000, u => { if (u > .74) body.classList.remove('is-intro'); });
    }
    body.classList.remove('is-intro'); if (document.fonts) document.fonts.ready.then(words);
    if (route.room) go();
    for (const k of ['residence', 'penthouse', 'arrival', 'home']) await load(scenes[k]);
    for (const r of [...D.plans.residence.rooms, ...D.plans.penthouse.rooms]) { new Image().src = `assets/img/thumb-${r.id}.webp`; }
    if (REC) {
      const v = $('#fly'), c = el('canvas'); c.id = 'fly'; c.hidden = true; c.width = 1920; c.height = 1080; v.replaceWith(c);
      const get = u => { const i = new Image(); i.src = u; REC.keep.push(i); return i.decode().then(() => i); };
      const still = new URLSearchParams(location.search).has('still');              // &still: a take without flights or the 360 turn, loads much faster
      if (!still) for (const k in D.plans) REC.frames[k] = await Promise.all(Array.from({ length: REC.n }, (_, i) => get(`rec/${k}/${String(i + 1).padStart(3, '0')}.jpg`)));
      for (const k in D.plans) for (const r of D.plans[k].rooms) { await get(src('room-' + r.id)); await get(`assets/img/thumb-${r.id}.webp`); }
      if (!still) await loadTurn(); window.nawraRec = REC;
    } else setTimeout(readyClips, 1500);
    window.nawraReady = true;
  })();
})();
