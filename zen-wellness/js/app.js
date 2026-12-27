(() => {
  'use strict';
  const Z = window.ZEN, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, money = n => Z.currency + (n % 1 ? n.toFixed(2) : n);
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } } };
  const pages = $$('main > .page'), single = pages.length > 1;
  const base = (document.currentScript && document.currentScript.dataset.base) || '';
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + src; s.onload = ok; s.onerror = no; document.head.append(s); });

  /* ---------- dates ---------- */
  const D = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const key = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const fmt = (d, o) => d.toLocaleDateString('en-US', o), long = d => fmt(d, { weekday: 'long', month: 'long', day: 'numeric' });
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  const at = (d, t) => { const [h, m] = t.split(':').map(Number), x = new Date(d); x.setHours(h, m); return x; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 13) >>> 0; };

  /* ---------- header, menus ---------- */
  const top = $('.top'), mob = $('.mob'); let cur = null, page = pages[0];
  const paint = () => { const y = scrollY; top.classList.toggle('small', y > 40); top.classList.toggle('over', page.dataset.hero !== undefined && y < 40 && !cur); };
  addEventListener('scroll', paint, { passive: true });
  const menus = $$('.nav > li').map(li => ({ li, b: $('button', li), p: $('.panel', li) }));
  let timer;
  const show = m => { clearTimeout(timer); if (cur === m) return; hide(); cur = m; m.b.setAttribute('aria-expanded', 'true'); m.p.classList.add('open'); paint(); };
  const hide = () => { if (!cur) return; cur.b.setAttribute('aria-expanded', 'false'); cur.p.classList.remove('open'); cur = null; paint(); };
  menus.forEach((m, i) => {
    let viaHover = 0;
    m.li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(() => { show(m); viaHover = performance.now(); }, cur ? 60 : 130); } });
    m.li.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(hide, 260); } });
    m.b.addEventListener('click', () => cur === m && performance.now() - viaHover > 500 ? hide() : show(m));
    m.li.addEventListener('keydown', e => {
      const L = $$('a', m.p), j = L.indexOf(document.activeElement);
      if (e.key === 'Escape' && cur) { hide(); m.b.focus(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); show(m); L[(j + 1) % L.length].focus(); }
      else if (e.key === 'ArrowUp' && j > -1) { e.preventDefault(); j ? L[j - 1].focus() : m.b.focus(); }
      else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && j < 0) menus[(i + (e.key === 'ArrowRight' ? 1 : 5)) % 6].b.focus();
    });
    m.li.addEventListener('focusout', e => { if (cur === m && e.relatedTarget && !m.li.contains(e.relatedTarget)) hide(); });
  });
  document.addEventListener('pointerdown', e => { if (cur && !cur.li.contains(e.target)) hide(); });
  const burger = $('.burger');
  const menu = on => { mob.classList.toggle('open', on); mob.inert = !on; document.body.classList.toggle('lock', on); burger.setAttribute('aria-expanded', on); ['main', 'footer', '.top'].forEach(s => $(s).inert = on); (on ? $('.mob .ico') : burger).focus({ preventScroll: true }); };
  mob.inert = true; burger.onclick = () => menu(true); $('.mob .ico').onclick = () => menu(false);
  mob.addEventListener('keydown', e => e.key === 'Escape' && menu(false));
  mob.addEventListener('click', e => e.target.closest('a') && mob.classList.contains('open') && menu(false));

  /* ---------- views ---------- */
  const widgets = [];                    /* things that start and stop with visibility */
  function route(first) {
    let id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { }
    let el = id && document.getElementById(id), p = el && el.closest('main > .page');
    if (single) { if (id && !p) { if (id === 'main') return; } p = p || pages[0]; pages.forEach(x => x.hidden = x !== p); document.title = p.dataset.title; }
    else p = pages[0];
    page = p; hide(); paint();
    const slug = p.id;
    $$('.top a, .mob a, footer a').forEach(a => { const h = a.getAttribute('href'), s = h.replace(/\.html$/, '').replace('#', ''); s === (id || slug) || s === slug ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    menus.forEach(m => m.li.classList.toggle('now', !!$('[aria-current]', m.p)));
    const f = /^schedule-(yoga|pilates|breathwork|beginner)$/.exec(id);
    if (f) document.dispatchEvent(new CustomEvent('zen:filter', { detail: f[1] }));
    if (/^book-(massage|classes)$/.test(id)) tab(id.slice(5));
    if (!first || el) { if (el && el !== p) requestAnimationFrame(() => el.scrollIntoView()); else if (single) scrollTo(0, 0); }
    if (!first && single) { const h = $('h1', p); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'; } }
    if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  addEventListener('hashchange', () => route(false));
  /* clicking a link to the view you are already on goes to its top */
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(false); } });

  const watch = (el, on, off, margin = '0px') => new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? on() : off()), { rootMargin: margin }).observe(el);
  const near = (el, fn) => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: '900px 0px' }); o.observe(el); };

  /* ---------- content from config ---------- */
  const team = (r, g) => Z.team.filter(t => !r || t.role === r).map(t => `<article class="per"><div class="face">${t.img ? `<img src="${esc(t.img)}" alt="Portrait of ${esc(t.name)}" loading="lazy">` : `<span aria-hidden="true">${esc(t.name.replace(/[^A-Z]/g, ''))}</span>`}</div><h3>${esc(t.name)}</h3><p>${esc(t.title)}</p>${g ? '' : `<p>${esc(t.bio)}</p>`}</article>`).join('');
  $$('[data-team]').forEach(e => e.innerHTML = team(e.dataset.team, e.dataset.brief !== undefined));
  const bk = (label, title, meta, cls = '') => `<button class="btn ${cls}" type="button" data-book="${esc(title)}" data-meta="${esc(meta)}">${label}</button>`;
  const rows = {
    packs: () => Z.packs.map(p => `<div><p><b>${p.n === 1 ? 'Single class' : p.n + ' classes'}</b><small>${esc(p.note)}${p.n > 1 ? `, ${money(p.price / p.n)} a class` : ''}</small></p><span class="pr">${money(p.price)}</span>${bk('Choose', p.n === 1 ? 'Single class' : p.n + '-class package', money(p.price), 'ghost')}</div>`).join(''),
    mpacks: () => Z.massagePacks.map(p => { const one = Z.massage.find(m => m.min === p.min).price; return `<div><p><b>${p.n} hot stone massages, ${p.min} minutes</b><small>${money(p.price / p.n)} each, ${money(one * p.n - p.price)} less than booking singly</small></p><span class="pr">${money(p.price)}</span>${bk('Choose', `${p.n} hot stone massages, ${p.min} minutes`, money(p.price), 'ghost')}</div>`; }).join(''),
    mprices: () => Z.massage.map(p => `<div><p><b>${p.min} minutes</b><small>${esc(p.line)}</small></p><span class="pr">${money(p.price)}</span></div>`).join(''),
    intro: () => Z.intro.map(p => `<div><p><b>${esc(p.name)}</b><small>${esc(p.line)}</small></p><span class="pr">${money(p.price)}</span>${bk('Start here', p.name, money(p.price))}</div>`).join(''),
    gift: () => [50, 115, 200].map(n => `<div><p><b>${money(n)} gift card</b><small>For classes, memberships or massage</small></p><span></span>${bk('Request', money(n) + ' gift card', 'Delivered by email', 'ghost')}</div>`).join(''),
    hours: () => Z.hours.map(h => `<div><p>${esc(h[0])}</p><span>${esc(h[1])}</span></div>`).join('')
  };
  $$('[data-rows]').forEach(e => e.innerHTML = rows[e.dataset.rows]());
  $$('[data-contact]').forEach(e => { const k = e.dataset.contact, v = Z.contact[k]; e.textContent = v; if (k === 'email') e.href = 'mailto:' + v; if (k === 'phone') e.href = 'tel:' + v.replace(/[^\d+]/g, ''); });
  $$('[data-sample]').forEach(e => e.hidden = !Z.sample);
  $$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());

  /* events: next date of "nth weekday of the month" */
  const nth = (n, wd, t) => { const now = new Date(); for (let i = 0; ; i++) { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); d.setDate(1 + (wd - d.getDay() + 7) % 7 + (n - 1) * 7); if (at(d, t) > now) return d; } };
  const evs = Z.events.map(e => ({ ...e, d: nth(e.nth, e.day, e.time) })).sort((a, b) => a.d - b.d);
  $$('[data-events]').forEach(el => { const k = el.dataset.events; el.innerHTML = evs.filter(e => k === 'all' || e.kind === k).map(e => `<article class="evt"><div class="d"><b>${e.d.getDate()}</b>${fmt(e.d, { month: 'long' })}</div><div><h3>${esc(e.name)}</h3><p>${fmt(e.d, { weekday: 'long' })}, ${clock(e.time)}. ${esc(e.price)}.</p><p>${esc(e.line)}</p></div>${bk('Save a place', e.name, `${long(e.d)}, ${clock(e.time)}`, 'ghost')}</article>`).join(''); });

  /* ---------- memberships ---------- */
  $$('[data-plans]').forEach((el, k) => {
    el.innerHTML = `<div class="fit"><div class="fld"><label for="vis${k}">How many classes a month feels right?</label><input type="range" id="vis${k}" min="1" max="20" value="8"></div><output for="vis${k}"></output></div>` +
      Z.plans.map(p => `<article class="plan" data-id="${p.id}"><h3>${esc(p.name)}</h3><div><p>${esc(p.line)}</p><ul>${p.perks.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><p class="pr">${money(p.price)}<small> a month</small></p>${bk('Join ' + esc(p.name), p.name + ' membership', money(p.price) + ' a month')}</article>`).join('');
    const r = $('input', el), o = $('output', el);
    const calc = () => {
      const n = +r.value, opt = [...Z.packs.map(p => ({ name: p.n === 1 ? 'Dropping in' : `The ${p.n}-class package`, tot: p.price / p.n * n })).filter((_, i) => i === 0 || n >= 2), ...Z.plans.map(p => ({ id: p.id, name: p.name, tot: p.price + Math.max(0, n - p.classes) * Z.dropIn }))].sort((a, b) => a.tot - b.tot)[0];
      o.innerHTML = `<b>${esc(opt.name)}</b>is the best value for ${n} ${n === 1 ? 'class' : 'classes'} a month, about ${Z.currency}${(opt.tot / n).toFixed(2)} a class.`;
      $$('.plan', el).forEach(p => p.classList.toggle('best', p.dataset.id === opt.id));
    }; r.addEventListener('input', calc); calc();
  });

  /* ---------- weekly schedule ---------- */
  const spots = (c, d) => { const h = hash(key(d) + c[1] + c[2]) % 10; return h < 1 ? 0 : Math.max(1, Math.round(c[7] * h / 11)); };
  $$('[data-schedule]').forEach((el, k) => {
    const uniq = i => [...new Set(Z.classes.map(c => c[i]))].sort(), sel = (n, l, all, list) => `<div class="fld"><label for="s${k}${n}">${l}</label><select id="s${k}${n}"><option value="">${all}</option>${list.map(v => `<option>${esc(v)}</option>`).join('')}</select></div>`;
    el.classList.add('sched');
    el.innerHTML = `<div class="filters">${sel('t', 'Class type', 'All classes', uniq(3))}${sel('i', 'Instructor', 'Anyone', uniq(6))}${sel('l', 'Difficulty', 'Any level', ['Beginner', 'All levels', 'Intermediate', 'Advanced'])}<label class="chk"><input type="checkbox" id="s${k}o">Open spots only</label></div><div class="days" role="group" aria-label="Choose a day"></div><div class="list" aria-live="polite"></div>`;
    const f = n => $(`#s${k}${n}`), days = $('.days', el), list = $('.list', el); let week = 0, day = -1;
    /* open on today, or on tomorrow once today is nearly over */
    const begin = () => { const n = Z.classes.filter(c => c[0] === D(0).getDay() && at(D(0), c[1]) > new Date()).length; return n > 1 ? 0 : 1; };
    day = begin();
    const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    function draw() {
      const ds = Array.from({ length: 7 }, (_, i) => D(week * 7 + i));
      days.innerHTML = `<button class="ico" data-w="-1" aria-label="Previous seven days" ${week ? '' : 'disabled'}>${arrow('M15 5l-7 7 7 7')}</button><button data-d="-1" aria-pressed="${day < 0}">All <b>week</b></button>` + ds.map((d, i) => `<button data-d="${i}" aria-pressed="${day === i}" aria-label="${fmt(d, { weekday: 'short' })} ${d.getDate()}, ${long(d)}">${fmt(d, { weekday: 'short' })} <b>${d.getDate()}</b></button>`).join('') + `<button class="ico" data-w="1" aria-label="Next seven days" ${week > 2 ? 'disabled' : ''}>${arrow('M9 5l7 7-7 7')}</button>`;
      let html = '';
      ds.forEach((d, i) => {
        if (day >= 0 && day !== i) return;
        const cs = Z.classes.filter(c => c[0] === d.getDay() && (!f('t').value || c[3] === f('t').value) && (!f('i').value || c[6] === f('i').value) && (!f('l').value || c[4] === f('l').value || (f('l').value === 'Beginner' && c[4] === 'All levels')) && at(d, c[1]) > new Date() && (!f('o').checked || spots(c, d))).sort((a, b) => a[1].localeCompare(b[1]));
        if (cs.length) html += `<h3 class="dayh">${long(d)}</h3>` + cs.map(c => { const s = spots(c, d); return `<div class="row"><time>${clock(c[1])}<small>${c[5]} min</small></time><div class="nm"><b>${esc(c[2])}</b><small>${esc(c[3])}</small></div><div class="who">${esc(c[6])}</div><div class="sp">${esc(c[4])}<br><span class="${s && s < 4 ? 'few' : ''}">${s ? s + (s === 1 ? ' spot left' : ' spots left') : 'Full'}</span></div>${bk(s ? 'Book' : 'Waitlist', c[2] + ' with ' + c[6], `${long(d)}, ${clock(c[1])}, ${c[5]} minutes`, s ? '' : 'ghost')}</div>`; }).join('');
      });
      list.innerHTML = html || `<div class="empty"><h3>No classes match those choices.</h3><p>Try the whole week, or clear a filter.</p><p><button class="link" type="button" data-clear>Clear filters and show the week</button></p></div>`;
    }
    el.addEventListener('change', draw);
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) { day = +b.dataset.d; draw(); $(`[data-d="${day}"]`, days).focus(); } else if (b.dataset.w) { week = Math.max(0, Math.min(3, week + +b.dataset.w)); draw(); } else if (b.dataset.clear !== undefined) { ['t', 'i', 'l'].forEach(n => f(n).value = ''); f('o').checked = false; day = -1; draw(); } });
    document.addEventListener('zen:filter', e => { const v = e.detail; f('t').value = v === 'beginner' ? '' : v[0].toUpperCase() + v.slice(1); f('l').value = v === 'beginner' ? 'Beginner' : ''; day = -1; draw(); });
    draw();
  });

  /* ---------- massage appointments ---------- */
  const thera = Z.team.filter(t => t.role === 'massage'), first = d => new Date(d.getFullYear(), d.getMonth(), 1);
  const free = (d, who, min) => Z.massageClosed.includes(d.getDay()) || d < D(0) || d > D(60) ? [] : Z.massageTimes.filter((t, i) => at(d, t) > new Date() && !(min > 75 && i === 5) && (who ? [who] : thera.map(x => x.name)).some(w => hash(key(d) + t + w) % 5 > 1));
  const nextFree = min => { for (let i = 0; i < 60; i++) { const t = free(D(i), '', min); if (t.length) return [D(i), t[0]]; } };
  $$('[data-durations]').forEach((el, k) => {
    el.innerHTML = `<fieldset class="dur"><legend>Choose a length</legend>${Z.massage.map((m, i) => `<label><input type="radio" name="dur${k}" id="dur${k}${m.min}" value="${m.min}" ${i ? '' : 'checked'}><span><b>${m.min} minutes</b><small>${esc(m.line)}</small></span><b>${money(m.price)}</b></label>`).join('')}</fieldset><p class="next" aria-live="polite"></p><p class="note">With ${thera.map(t => esc(t.name)).join(' or ')}.</p>`;
    const up = () => { const min = +$('input:checked', el).value, n = nextFree(min); $('.next', el).textContent = n ? `Next opening: ${long(n[0])}, ${clock(n[1])}` : 'No openings in the next 60 days.'; store.set('zen-min', min); document.dispatchEvent(new CustomEvent('zen:min', { detail: min })); };
    const min = +$('input:checked', el).value, n = nextFree(min); $('.next', el).textContent = n ? `Next opening: ${long(n[0])}, ${clock(n[1])}` : '';
    el.addEventListener('change', up);
  });
  $$('[data-massage]').forEach((el, k) => {
    el.classList.add('mcal');
    const m0 = store.get('zen-min', 60);
    el.innerHTML = `<div><div class="mhead"><button class="ico" type="button" data-m="-1" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h3 class="mt0" aria-live="polite"></h3><button class="ico" type="button" data-m="1" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div><div class="mgrid"></div></div><div><div class="fld"><label for="m${k}l">Length</label><select id="m${k}l">${Z.massage.map(m => `<option value="${m.min}" ${m.min === m0 ? 'selected' : ''}>${m.min} minutes, ${money(m.price)}</option>`).join('')}</select></div><div class="fld"><label for="m${k}w">Therapist</label><select id="m${k}w"><option value="">First available</option>${thera.map(t => `<option>${esc(t.name)}</option>`).join('')}</select></div><div class="times" aria-live="polite"></div></div>`;
    $('.mt0', el).style.margin = 0;
    const L = $(`#m${k}l`), W = $(`#m${k}w`); let d = (nextFree(+L.value) || [D(0)])[0], mo = first(d);
    function draw() {
      $('h3', el).textContent = fmt(mo, { month: 'long', year: 'numeric' }); const n = new Date(mo.getFullYear(), mo.getMonth() + 1, 0).getDate();
      $('.mgrid', el).innerHTML = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<span>${x}</span>`).join('') + '<span></span>'.repeat(mo.getDay()) + Array.from({ length: n }, (_, i) => { const x = new Date(mo.getFullYear(), mo.getMonth(), i + 1); return `<button type="button" data-d="${i + 1}" aria-label="${i + 1}, ${long(x)}" aria-pressed="${key(x) === key(d)}" ${free(x, W.value, +L.value).length ? '' : 'disabled'}>${i + 1}</button>`; }).join('');
      $('[data-m="-1"]', el).disabled = mo <= first(D(0)); $('[data-m="1"]', el).disabled = mo >= first(D(60));
      const o = free(d, W.value, +L.value);
      $('.times', el).innerHTML = `<h3>${long(d)}</h3><div class="slots">${Z.massageTimes.map(t => `<button type="button" ${o.includes(t) ? '' : 'disabled'} data-book="${L.value}-minute hot stone massage" data-meta="${esc(`${long(d)}, ${clock(t)}, ${W.value ? 'with ' + W.value : 'first available therapist'}, ${money(Z.massage.find(m => m.min === +L.value).price)}`)}">${clock(t)}</button>`).join('')}</div>`;
    }
    el.addEventListener('change', draw); document.addEventListener('zen:min', e => { L.value = e.detail; draw(); });
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { mo = new Date(mo.getFullYear(), mo.getMonth() + +b.dataset.m, 1); draw(); } else if (b.dataset.d) { d = new Date(mo.getFullYear(), mo.getMonth(), +b.dataset.d); draw(); $('[aria-pressed=true]', el)?.focus(); } });
    draw();
  });
  function tab(n) { $$('.tabs button').forEach(b => { const on = b.dataset.tab === n; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#' + b.getAttribute('aria-controls')).hidden = !on; }); }
  $$('.tabs button').forEach((b, i, all) => { b.onclick = () => tab(b.dataset.tab); b.onkeydown = e => { if (/^Arrow(Left|Right)$/.test(e.key)) { const o = all[(i + 1) % all.length]; tab(o.dataset.tab); o.focus(); } }; });

  /* ---------- forms: validated, rate-limited, honeypot, honest about delivery ---------- */
  const opened = new WeakMap();
  const rules = { name: v => v.length > 1 && v.length <= 80 && !/[<>{}]|https?:/i.test(v) || 'Enter your name.', email: v => /^[^\s@<>"']{1,64}@[^\s@<>"']+\.[a-z]{2,24}$/i.test(v) || 'Enter an email address like name@example.com.', phone: v => !v || /^[\d\s()+.-]{7,20}$/.test(v) || 'Enter a phone number, or leave this empty.', message: v => v.length <= 1000 || 'Keep this under 1,000 characters.', consent: (v, i) => i.checked || 'Tick the box so we can reply to you.' };
  async function send(form, extra) {
    const err = $('.ferr', form); err.textContent = ''; let bad = null; const data = { ...extra };
    $$('[name]', form).forEach(i => { if (i.name === 'website') return; const v = i.type === 'checkbox' ? i.checked : i.value.trim(), need = i.required && !v, r = need && i.name === 'message' ? 'Write a short message.' : rules[i.name](v, i), e = document.getElementById(i.id + 'e'); i.setAttribute('aria-invalid', r !== true); if (e) e.textContent = r === true ? '' : r; if (r !== true && !bad) bad = i; data[i.name] = v; });
    if (bad) { bad.focus(); return null; }
    if (form.elements.website.value || Date.now() - (opened.get(form) || 0) < 2500) { err.textContent = 'That was very quick. Wait a moment, then try again.'; return null; }
    const sent = store.get('zen-rate', []).filter(t => Date.now() - t < 36e5); if (sent.length >= 6) { err.textContent = 'You have sent several requests this hour. Please call the studio instead.'; return null; }
    if (!Z.endpoint) return 'preview';
    const u = new URL(Z.endpoint, location.href); if (u.protocol !== 'https:') { err.textContent = 'This form needs a secure (https) address. Nothing was sent.'; return null; }
    const b = $('[type=submit]', form); b.disabled = true;
    try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'strict-origin', body: JSON.stringify(data), signal: AbortSignal.timeout(15000) }); if (!r.ok) throw 0; store.set('zen-rate', [...sent, Date.now()]); return 'sent'; }
    catch (_) { err.textContent = `Your request did not go through. Try again, or call ${Z.contact.phone}.`; return null; } finally { b.disabled = false; }
  }
  const dlg = $('#booking'), bf = $('form', dlg), done = $('.done', dlg); let item = {}, back;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-book]'); if (!b) return; item = { title: b.dataset.book, meta: b.dataset.meta }; back = b;
    $('.sum b', dlg).textContent = item.title; $('.sum span', dlg).textContent = item.meta; bf.hidden = false; done.hidden = true; opened.set(bf, Date.now()); dlg.showModal(); document.body.classList.add('lock');
  });
  $$('.x, [data-close]', dlg).forEach(b => b.onclick = () => dlg.close());
  dlg.addEventListener('click', e => e.target === dlg && dlg.close());
  dlg.addEventListener('close', () => { document.body.classList.remove('lock'); back?.isConnected && back.focus({ preventScroll: true }); });
  bf.addEventListener('submit', async e => {
    e.preventDefault(); const r = await send(bf, { kind: 'booking', item: item.title, details: item.meta }); if (!r) return;
    store.set('zen-requests', [{ ...item, sent: r === 'sent', t: Date.now() }, ...store.get('zen-requests', [])].slice(0, 20)); account();
    $('h3', done).textContent = r === 'sent' ? 'Your request is with the studio.' : 'Your request is ready, but it was not sent.';
    $('p', done).textContent = r === 'sent' ? 'We will confirm by email. You can see it any time under My Account on this device.' : 'This is a preview: online booking is not connected yet. The request is saved under My Account on this device.';
    bf.reset(); bf.hidden = true; done.hidden = false; $('button', done).focus();
  });
  const cf = $('#contactform');
  if (cf) { opened.set(cf, Date.now()); cf.addEventListener('submit', async e => { e.preventDefault(); const r = await send(cf, { kind: 'contact' }); if (!r) return; const o = $('.fok', cf); o.textContent = r === 'sent' ? 'Thank you. We will reply by email.' : 'This is a preview, so your message was not sent. Please email or call the studio.'; if (r === 'sent') cf.reset(); }); }
  function account() {
    const el = $('[data-account]'); if (!el) return; const list = store.get('zen-requests', []); el.replaceChildren();
    if (!list.length) { el.innerHTML = '<li><div><h3>Nothing booked yet.</h3><p>When you request a class or a massage, it appears here on this device.</p></div></li>'; return; }
    list.forEach((r, i) => { const li = document.createElement('li'), d = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'), b = document.createElement('button'); h.textContent = r.title; p.textContent = r.meta + (r.sent ? '. Sent to the studio.' : '. Not sent (preview).'); b.className = 'link'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove ' + r.title); b.onclick = () => { store.set('zen-requests', list.filter((_, j) => j !== i)); account(); }; d.append(h, p); li.append(d, b); el.append(li); });
  } account();

  /* ---------- depth on hover ---------- */
  if (matchMedia('(hover:hover)').matches && !calm) $$('.svc a, .jour a').forEach(a => { const i = $('.ph img', a); a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; i.style.transform = `scale(1.08) rotateY(${x * 5}deg) rotateX(${-y * 4}deg) translate(${-x * 14}px,${-y * 14}px)`; }); a.addEventListener('pointerleave', () => i.style.transform = ''); });

  /* ---------- hero film and water ---------- */
  const film = $('#film');
  if (film) {
    const small = matchMedia('(max-width:700px)').matches, save = navigator.connection && navigator.connection.saveData, btn = $('.hero .ctl'); let user = false, water;
    film.poster = base + (small ? 'img/hero-mobile-poster.jpg' : 'img/hero-poster.jpg');
    const icon = () => { btn.innerHTML = film.paused ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>'; btn.setAttribute('aria-label', film.paused ? 'Play background video' : 'Pause background video'); };
    const play = () => { if (!film.src) film.src = base + (small ? 'video/hero-mobile.mp4' : 'video/hero.mp4'); film.play().catch(() => { }); };
    film.addEventListener('play', icon); film.addEventListener('pause', icon); icon();
    btn.onclick = () => { if (film.paused) { user = false; play(); } else { user = true; film.pause(); } };
    if (!calm && !save && !small) try { water = ZenWater($('.hero .water'), film, $('.hero')); } catch (_) { }
    if (calm || save) user = true;
    watch($('.hero'), () => { if (!user) play(); water && water.start(); }, () => { film.pause(); water && water.stop(); });
  }
  $$('video[data-loop]').forEach(v => { if (calm) { v.controls = true; return; } watch(v, () => v.play().catch(() => { }), () => v.pause()); });

  /* ---------- 3D: loaded only when someone gets close to it ---------- */
  let three; const load3 = () => three = three || script('js/three.min.js');
  const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (_) { return false; } };
  const way = $('.way');
  if (way) {
    const stage = $('.stage', way), steps = $$('.step', way), dots = $$('.dots button', way), lite = matchMedia('(max-width:900px)').matches || (navigator.hardwareConcurrency || 8) < 4;
    const flat = () => way.classList.add('flat');
    if (calm || !webgl() || !window.gsap) flat();
    else {
      gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
      const tx = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: way, start: 'top top', end: 'bottom bottom', scrub: .6, onUpdate: s => { const n = Math.min(3, s.progress * 4 | 0); dots.forEach((d, i) => d.setAttribute('aria-current', i === n)); } } });
      steps.forEach((s, i) => { if (i) tx.fromTo(s, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: .06 }, i * .25 + .015); if (i < 3) tx.to(s, { autoAlpha: 0, y: -28, duration: .05 }, (i + 1) * .25 - .045); }); tx.set({}, {}, 1);
      dots.forEach((d, i) => d.onclick = () => { const r = way.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * [0, .37, .63, .97][i], behavior: 'smooth' }); });
      near(way, async () => {
        try {
          await load3(); const S = ZenScene($('canvas', stage), { mode: 'story', lite }), P = S.P; window.zenStory = S;
          const tall = innerWidth < innerHeight, m = tall ? 1.15 : 1, tl = gsap.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: { trigger: way, start: 'top top', end: 'bottom bottom', scrub: .9 } });
          P.cz *= m;
          tl.to(P, { stack: 1, duration: .17, ease: 'none' }, .015).to(P, { cx: -.5, cy: 1.75, cz: 7 * m, ty: 1.1, duration: .2 }, .02)
            .to(P, { breathe: 1, duration: .08 }, .28).to(P, { cx: .5, cy: 1.35, cz: 4.7 * m, ty: .4, tz: -.3, duration: .15 }, .27)
            .to(P, { breathe: 0, duration: .07 }, .5).to(P, { linen: 1, duration: .16, ease: 'none' }, .5).to(P, { ...(tall ? { cx: 7.6, cy: 5.4, cz: 6.6, tx: 7.55 } : { cx: 7.1, cy: 3.3, cz: 5.3, tx: 6.8 }), ty: .55, tz: .05, duration: .16 }, .49)
            .to(P, { heat: 1, duration: .05 }, .63).to(P, { ...(tall ? { cx: 7.1, cy: 4.7, cz: 6.3 } : { cx: 6.4, cy: 2.8, cz: 4.9 }), duration: .1, ease: 'none' }, .65).to(P, { heat: 0, duration: .03 }, .74)
            .to(P, { back: 1, duration: .15, ease: 'none' }, .75).to(P, { cx: 0, cy: 2.2, cz: 9.6 * m, tx: 0, ty: 1.35, tz: 0, duration: .17 }, .75).to(P, { dawn: 1, duration: .2 }, .78).set({}, {}, 1);
          new ResizeObserver(() => S.resize()).observe(stage); stage.classList.add('live');
          let seen = false; watch(stage, () => { seen = true; S.start(); }, () => { seen = false; S.stop(); });
          document.addEventListener('visibilitychange', () => document.hidden ? S.stop() : seen && S.start());
          S.renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); S.stop(); flat(); ScrollTrigger.refresh(); });
        } catch (_) { flat(); tx.scrollTrigger.kill(); steps.forEach(s => s.removeAttribute('style')); }
      });
    }
  }
  const table = $('.stone3d canvas');
  if (table) near(table, async () => { try { if (!webgl()) throw 0; await load3(); const S = ZenScene(table, { mode: 'linen', lite: innerWidth < 900 }); window.zenTable = S; new ResizeObserver(() => { S.resize(); S.draw(1); }).observe(table); if (calm) { S.draw(1); table.addEventListener('pointermove', () => S.draw(1)); } else watch(table, S.start, S.stop); $('.stone3d img').hidden = true; } catch (_) { table.hidden = true; $('.stone3d p').hidden = true; } });

  /* ---------- breathing guide ---------- */
  $$('.pace').forEach(el => {
    const c = $('canvas', el), g = c.getContext('2d'), w = $('b', el), n = $('span', el), b = el.parentElement.querySelector('[data-pace]'); let on = false, t0 = 0;
    const draw = k => { const s = c.clientWidth || 400, d = Math.min(2, devicePixelRatio); if (c.width !== (s * d | 0)) c.width = c.height = s * d | 0; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, s, s); for (let i = 5; i >= 0; i--) { const r = s * (.19 + .1 * k + i * (.012 + .03 * k)); g.beginPath(); g.arc(s / 2, s / 2, Math.min(r, s / 2 - 2), 0, 7); if (i) { g.strokeStyle = `rgba(38,61,50,${.5 - i * .075})`; g.stroke(); } else { g.fillStyle = '#c5d0bf'; g.fill(); } } };
    const tick = now => { if (!on) return; if (!c.offsetParent) { stop(); return; } const t = (now - t0) / 1000 % 10, inn = t < 4, u = inn ? t / 4 : 1 - (t - 4) / 6; draw(u * u * (3 - 2 * u)); const word = inn ? 'Breathe in' : 'Breathe out'; if (w.textContent !== word) w.textContent = word; n.textContent = Math.ceil(inn ? 4 - t : 10 - t); requestAnimationFrame(tick); };
    const stop = () => { on = false; b.textContent = 'Begin'; w.textContent = 'Ready'; n.textContent = 'In for 4, out for 6'; draw(.3); };
    b.onclick = () => { if (on) return stop(); on = true; b.textContent = 'Stop'; t0 = performance.now(); requestAnimationFrame(tick); };
    new ResizeObserver(() => on || draw(.3)).observe(c);
  });

  route(true); paint();
})();
