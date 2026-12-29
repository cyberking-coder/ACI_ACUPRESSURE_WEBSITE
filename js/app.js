/* 9D Wellness Audit: views, assessment flow and saved state */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('9d.' + k); return v ? JSON.parse(v) : d; } catch { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('9d.' + k, JSON.stringify(v)); } catch { /* private mode: keep in memory */ } },
  clear() { ['draft', 'reports', 'habits', 'consult'].forEach(k => { delete mem[k]; try { localStorage.removeItem('9d.' + k); } catch { } }); },
};
let lang = store.get('lang', 'en'), li = Math.max(0, LANGS.findIndex(l => l[0] === lang));
const X = a => a[li] ?? a[0];
const T = (k, v = {}) => X(TEXT[k]).replace(/\{(\w)\}/g, (_, n) => v[n]);
const fmt = t => new Date(t).toLocaleDateString({ en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' }[lang], { day: 'numeric', month: 'long', year: 'numeric' });
const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let demo = false, viewing = null, sample = 0, timer;

const summary = r => {
  if (r.ranked.length < 2) return T('sum1', { s: X(byId(r.ranked[0]).name) });
  const a = r.ranked[0], b = r.ranked.at(-1);
  return r.scores[a] === r.scores[b] ? T('sumEq') : T('sumT', { s: X(byId(a).name), w: X(byId(b).name) });
};
const focus = r => (r.improve.length ? r.improve : r.ranked.slice(-1));
const mind = r => r.concerns.some(([id]) => id === 'emotional' || id === 'mental');
const sampleScores = Object.fromEntries(DIMENSIONS.map(d => [d.id, d.sample]));
const mean = s => Math.round(Object.values(s).reduce((a, b) => a + b, 0) / Object.values(s).length);

/* ---------- shell ---------- */
function shell() {
  document.documentElement.lang = lang;
  $('#top').classList.remove('open');
  $('#skip').textContent = T('skip');
  $('#top').innerHTML = `<a class="brand" href="#home">${mark}<span>${T('brand')}</span></a>
    <button class="burger" id="burger" aria-expanded="false" aria-controls="nav">${T('menu')}</button>
    <nav id="nav" aria-label="${T('menu')}">${[['how', 'nHow'], ['dimensions', 'nDims'], ['sample', 'nReport'], ['dashboard', 'nDash']].map(([h, k]) => `<a href="#${h}">${T(k)}</a>`).join('')}
    <label class="lang"><span class="vh">${T('lang')}</span><select id="lang">${LANGS.map(([c, n]) => `<option value="${c}" ${c === lang ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <a class="btn small" href="#audit">${T(store.get('draft') ? 'resume' : 'startShort')}</a></nav>`;
  $('#foot').innerHTML = `<div class="wrap"><div>${mark}<p class="big">${T('brand')}</p><p>${T('motto')}</p></div>
    <nav aria-label="${T('brand')}"><a href="#how">${T('nHow')}</a><a href="#dimensions">${T('nDims')}</a><a href="#features">${T('nFeat')}</a><a href="#dashboard">${T('nDash')}</a><button class="link" data-consult>${T('consult')}</button></nav>
    <div class="fine"><p>${T('disc')}</p><p>${T('proto')}</p></div></div>`;
  $('#burger').onclick = e => { const o = $('#top').classList.toggle('open'); e.target.setAttribute('aria-expanded', o); };
  $('#lang').onchange = e => { lang = e.target.value; li = LANGS.findIndex(l => l[0] === lang); store.set('lang', lang); const y = scrollY; route(false); scrollTo(0, y); $('#lang').focus(); };
}

/* ---------- home ---------- */
const bars = (s, prev) => `<ul class="bars">${Object.keys(s).map(id => { const d = byId(id), dl = prev?.[id] != null ? s[id] - prev[id] : null; return `<li data-d="${id}"><span>${X(d.name)}</span><i><b style="width:${s[id]}%;background:${d.color}"></b></i><strong>${s[id]}%</strong>${dl == null ? '' : `<em class="${dl < 0 ? 'dn' : 'up'}">${dl > 0 ? '+' : dl < 0 ? '−' : ''}${Math.abs(dl)}</em>`}</li>`; }).join('')}</ul>`;

function wave(n) {
  let p = 'M0 60', s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let x = 0; x <= 640; x += 8) { const calmY = Math.sin(x / 52) * 15, j = n * n * 1.5 * (rnd() - .5) * 2; p += `L${x} ${(60 + calmY + j).toFixed(1)}`; }
  return p;
}
const night = () => {
  let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  return `<svg class="night" viewBox="0 0 640 560" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs>
  <linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10231f"/><stop offset=".6" stop-color="#2b4d45"/><stop offset="1" stop-color="#6d8468"/></linearGradient>
  <radialGradient id="mg"><stop offset="0" stop-color="#fff3cf" stop-opacity=".6"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient></defs>
  <rect width="640" height="560" fill="url(#ns)"/>${Array.from({ length: 70 }, () => `<circle cx="${r() * 640 | 0}" cy="${r() * 330 | 0}" r="${(.6 + r() * 1.5).toFixed(1)}" fill="#fff6dc" opacity="${(.25 + r() * .7).toFixed(2)}"/>`).join('')}
  <circle cx="455" cy="130" r="170" fill="url(#mg)"/><path d="M478 70a64 64 0 1 0 42 88 52 52 0 0 1-42-88z" fill="#fbe9b8"/>
  <g class="clouds" fill="#8fa598"><path d="M330 190c0-26 38-34 52-14 18-24 60-14 60 14 30-4 36 28 8 30H340c-30 0-32-28-10-30z"/><path d="M470 120c0-22 32-30 46-12 16-20 52-10 50 14 26-2 30 24 6 26H478c-26 0-28-26-8-28z"/><path d="M70 130c0-20 30-28 42-10 14-18 48-10 48 12 24-2 28 22 6 24H76c-24 0-26-24-6-26z"/></g>
  <path d="M0 400C90 340 170 372 250 392S430 330 520 356s90 20 120 14v190H0z" fill="#3d5e50"/><path d="M0 450c110-50 190-14 290-6s220-54 350-14v130H0z" fill="#274338"/><path d="M0 506c130-34 300 12 640-20v74H0z" fill="#152b23"/>
  <path class="wave" transform="translate(0 222)" d="${wave(sample)}"/></svg>`;
};

function home() {
  const draft = store.get('draft');
  const go = `<a class="btn" href="#audit">${T(draft ? 'resume' : 'start')}</a>`;
  $('#main').innerHTML = `
  <section class="hero"><div class="wrap">
    <div class="copy"><p class="motto">${T('motto')}</p><h1>${T('heroT')}</h1><p class="lead">${T('heroP')}</p><p class="acts">${go}<a class="btn ghost" href="#sample">${T('heroSee')}</a></p></div>
    <div class="orbit"><svg class="rings" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="258"/><circle cx="300" cy="300" r="246"/></svg>
      <img src="assets/img/figure.webp" width="1200" height="1400" alt="">
      ${DIMENSIONS.map((d, i) => { const a = (-212 + i * 30.5) * Math.PI / 180; return `<button class="node" data-start="${d.id}" style="left:${50 + Math.cos(a) * 42}%;top:${50 + Math.sin(a) * 42}%" title="${X(d.goal)}"><span>${icon(d.id)}</span><em>${X(d.name)}</em></button>`; }).join('')}
    </div></div>
    <ul class="promise wrap">${['pr1', 'pr2', 'pr3', 'pr4'].map(k => `<li>${T(k)}</li>`).join('')}</ul>
  </section>

  <section id="how" class="how"><div class="wrap"><div class="head"><h2>${T('howT')}</h2><p>${T('howP')}</p></div>
    <div class="trail"><svg viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden="true"><path d="M0 95C60 95 45 50 86 50S215 130 257 130 385 50 428 50s130 80 172 80 130-80 172-80 130 80 171 80 130-80 171-80 40 45 86 45"/></svg>
    <ol>${[1, 2, 3, 4, 5, 6, 7].map(n => `<li><b>${n}</b><h3>${T('s' + n)}</h3><p>${T('s' + n + 'p')}</p></li>`).join('')}</ol></div></div></section>

  <section id="dimensions" class="dims"><div class="wrap">
    <div class="stick"><h2>${T('dimT')}</h2><p>${T('dimP')}</p>${lotus(Object.fromEntries(DIMENSIONS.map(d => [d.id, 100])), { label: T('dimT') })}</div>
    <div><ul class="dlist">${DIMENSIONS.map(d => `<li data-d="${d.id}"><span class="dot" style="background:${d.color}">${icon(d.id)}</span><div><h3>${X(d.name)}</h3><p>${X(d.goal)}</p></div><button class="link" data-start="${d.id}" aria-label="${T('assess')}: ${X(d.name)}">${T('assess')}</button></li>`).join('')}</ul></div>
    <div class="extra"><h3>${T('addT')}</h3><div>${EXTRAS.map(d => `<button data-start="${d.id}" style="--c:${d.color}">${icon(d.id)}<span><strong>${X(d.name)}</strong>${X(d.goal)}</span></button>`).join('')}</div></div>
  </div></section>

  <section class="try" id="try">${night()}<div class="card"><p class="tag">${T('sqTag')}</p><h2>${X(byId('physical').q[0][2])}</h2>
    <div class="opts" role="radiogroup" aria-label="${T('sqT')}">${SCALE.map((s, i) => `<button role="radio" aria-checked="${i === sample}" data-try="${i}">${X(s)}</button>`).join('')}</div>
    <p class="say" aria-live="polite">${T('sq' + sample)}</p><p class="note">${T('sqNote')}</p></div></section>

  <section id="sample" class="prof"><div class="wrap"><div class="head"><h2>${T('rpT')}</h2><p>${T('rpP')}</p></div>
    <div class="two">${lotus(sampleScores, { center: mean(sampleScores) + '%', sub: T('overall'), label: T('rpT') })}${bars(sampleScores)}</div>
    <div class="contents"><h3>${T('rcT')}</h3><ul>${TEXT.rc.map(c => `<li>${X(c)}</li>`).join('')}</ul></div></div></section>

  <section id="features" class="feat"><div class="wrap"><h2>${T('ftT')}</h2><dl>${TEXT.ft.map(([a, b]) => `<div><dt>${X(a)}</dt><dd>${X(b)}</dd></div>`).join('')}</dl></div></section>

  <section class="dusk"><div class="wrap"><h2>${T('ctaT')}</h2><p>${T('ctaP')}</p><p class="acts">${go}<button class="btn ghost" data-consult>${T('consult')}</button></p></div><img src="assets/img/still-life.webp" width="2000" height="900" alt="" loading="lazy"></section>`;

  $$('[data-try]').forEach(b => b.onclick = () => { sample = +b.dataset.try; $$('[data-try]').forEach(o => o.setAttribute('aria-checked', o === b)); $('.say').textContent = T('sq' + sample); $('.wave').setAttribute('d', wave(sample)); $('.try').style.setProperty('--n', sample); });
  $('.try').style.setProperty('--n', sample);
  $$('.dims [data-d], .prof [data-d]').forEach(el => {
    const sec = el.closest('section'), on = f => () => { sec.classList.toggle('focus', f); $$(`[data-d="${el.dataset.d}"]`, sec).forEach(e => e.classList.toggle('on', f)); };
    el.onmouseenter = on(true); el.onmouseleave = on(false); el.addEventListener('focusin', on(true)); el.addEventListener('focusout', on(false));
  });
  $$('.dims .pt').forEach(p => p.onclick = () => startWith(p.dataset.d));
}
let preset = null;
function startWith(id) { preset = [id]; if (location.hash === '#audit') route(); else location.hash = 'audit'; }

/* ---------- audit ---------- */
const list = sel => sel.flatMap(id => byId(id).q.map((q, i) => ({ id, i, q, k: id + '.' + i })));

function audit() {
  clearTimeout(timer);
  const d = store.get('draft');
  if (d && !preset && d.go) return question(d);
  if (d && !preset) return choose([], d);
  choose(preset || DIMENSIONS.map(x => x.id), d); preset = null;
}
function choose(sel, draft) {
  const on = new Set(sel), n = draft && list(draft.sel).length;
  $('#main').innerHTML = `<section class="flow"><div class="sheet wide">
    ${draft ? `<div class="notice"><p>${T('draftT', { a: Object.keys(draft.ans).length, n })}</p><button class="btn small" id="res">${T('resume')}</button><button class="link" id="dis">${T('discard')}</button></div>` : ''}
    <h1>${T('selT')}</h1><div class="pickbar"><button class="link" id="all">${T('selAll')}</button><button class="link" id="none">${T('selNone')}</button></div>
    <div class="picks">${DIMENSIONS.map(pick).join('')}</div><h2>${T('addT')}</h2><div class="picks two">${EXTRAS.map(pick).join('')}</div>
    <label class="consent"><input type="checkbox" id="ok"><span>${T('consent')}</span></label>
    <p class="err" id="err" role="alert"></p><div class="bar"><p id="cnt" aria-live="polite"></p><button class="btn" id="go">${T('begin')}</button></div><p class="note">${T('disc')}</p></div></section>`;
  function pick(d) { return `<label class="pick" style="--c:${d.color}"><input type="checkbox" value="${d.id}" ${on.has(d.id) ? 'checked' : ''}><span class="dot">${icon(d.id)}</span><span><strong>${X(d.name)}</strong>${X(d.goal)}</span></label>`; }
  const boxes = $$('.pick input'), chosen = () => boxes.filter(b => b.checked).map(b => b.value);
  const upd = () => { const c = list(chosen()).length; $('#cnt').textContent = c ? T('qCount', { n: c, m: Math.max(1, Math.round(c / 6)) }) : T('selZero'); $('#err').textContent = ''; };
  boxes.forEach(b => b.onchange = upd); upd();
  $('#all').onclick = () => { boxes.forEach(b => b.checked = DIMENSIONS.some(d => d.id === b.value)); upd(); };
  $('#none').onclick = () => { boxes.forEach(b => b.checked = false); upd(); };
  $('#ok').onchange = () => $('#err').textContent = '';
  $('#go').onclick = () => {
    const s = chosen(); if (!s.length) return $('#err').textContent = T('selZero');
    if (!$('#ok').checked) { $('#err').textContent = T('consentNeed'); return $('#ok').focus(); }
    question(save({ sel: s, ans: {}, at: 0, go: true, consent: Date.now() }));
  };
  if (draft) { $('#res').onclick = () => question(save({ ...draft, go: true })); $('#dis').onclick = () => { store.set('draft', null); shell(); audit(); }; }
}
const save = d => (store.set('draft', d), d);

function question(d) {
  clearTimeout(timer);
  const qs = list(d.sel), n = qs.length;
  if (d.at >= n) return review(d, n);
  const { id, q, k, i } = qs[d.at], dim = byId(id), done = Object.keys(d.ans).length;
  $('#main').innerHTML = `<section class="flow" style="--c:${dim.color}"><div class="sheet quiz">
    <div class="prog"><span>${T('qOf', { i: d.at + 1, n })}</span><button class="link" id="exit">${T('saveExit')}</button><div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}" aria-label="${T('qOf', { i: d.at + 1, n })}"><b style="width:${done / n * 100}%"></b></div></div>
    <aside><span class="dot">${icon(id)}</span><strong>${X(dim.name)}</strong><span class="pips">${dim.q.map((_, j) => `<i class="${j < i ? 'full' : j === i ? 'now' : ''}"></i>`).join('')}</span></aside>
    <div class="ask"><h1 tabindex="-1">${X(q[2])}</h1><div class="opts" role="radiogroup" aria-label="${X(q[1])}">${SCALE.map((s, j) => `<button role="radio" aria-checked="${d.ans[k] === j}" data-a="${j}">${X(s)}</button>`).join('')}</div></div>
    <div class="bar"><button class="btn ghost" id="back" ${d.at ? '' : 'disabled'}>${T('back')}</button><span class="note keys">${T('keys')}</span><button class="btn" id="next" ${d.ans[k] == null ? 'disabled' : ''}>${T('next')}</button></div></div></section>`;
  const go = s => question(save({ ...d, at: d.at + s }));
  $$('[data-a]').forEach(b => b.onclick = () => {
    d.ans[k] = +b.dataset.a; save(d); $$('[data-a]').forEach(o => o.setAttribute('aria-checked', o === b)); $('#next').disabled = false;
    clearTimeout(timer); timer = setTimeout(() => go(1), 320);
  });
  $('#back').onclick = () => go(-1); $('#next').onclick = () => go(1);
  $('#exit').onclick = () => { clearTimeout(timer); save({ ...d, go: false }); location.hash = 'home'; };
  $('.ask h1').focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' });
}
function review(d, n) {
  $('#main').innerHTML = `<section class="flow"><div class="sheet mid">${lotus(Object.fromEntries(d.sel.map(id => [id, 100])), { label: T('revT') })}<h1>${T('revT')}</h1><p>${T('revP', { n })}</p><div class="acts"><button class="btn ghost" id="back">${T('back')}</button><button class="btn" id="sub">${T('submit')}</button></div></div></section>`;
  $('#back').onclick = () => question(save({ ...d, at: n - 1 }));
  $('#sub').onclick = () => analysing(Engine.analyse(d));
}
function analysing(r) {
  store.set('reports', [...store.get('reports', []), r]); store.set('draft', null); demo = false; viewing = r.id;
  $('#main').innerHTML = `<section class="flow"><div class="sheet mid work">${lotus(r.scores, { tips: false, label: '' })}<p class="big" aria-live="polite">${T('an1')}</p></div></section>`;
  scrollTo(0, 0);
  const step = calm.matches ? 300 : 1000; let i = 1;
  const tick = () => { if (location.hash !== '#audit') return; if (++i > 3) { location.hash = 'report'; return; } $('.work .big').textContent = T('an' + i); timer = setTimeout(tick, step); };
  timer = setTimeout(tick, step);
}

/* ---------- report ---------- */
const lab = ([id, i]) => `<strong>${X(byId(id).q[i][1])}</strong><span>${X(byId(id).name)}</span>`;
function report() {
  const all = reports(), r = all.find(x => x.id === viewing) || all.at(-1);
  if (!r) return location.replace('#dashboard');
  const f = focus(r), wheel = r.sel.some(id => DIMENSIONS.some(d => d.id === id));
  $('#main').innerHTML = `<section class="rep"><div class="wrap">
    <div class="top"><div><h1>${T('rpT')}</h1><p>${T('repOf', { d: fmt(r.at) })}</p><p class="score"><b>${r.overall}%</b><span>${T('band' + Engine.band(r.overall))}</span></p><p class="lead">${summary(r)}</p>
      <p class="acts"><button class="btn" id="pdf">${T('pdf')}</button><a class="btn ghost" href="#dashboard">${T('toDash')}</a></p><p class="err" id="perr" role="alert"></p></div>
      ${wheel ? lotus(r.scores, { center: r.overall + '%', sub: T('overall'), label: `${T('rpT')} ${r.overall}%` }) : ''}</div>
    ${r.concerns.length ? `<div class="refer"><h2>${T('refT')}</h2><p>${T('refP')} <b>${r.concerns.map(([id, i]) => X(byId(id).q[i][1])).join(', ')}</b>. ${T('refDoc')}</p>${mind(r) ? `<p><b>${T('refMind')}</b></p>` : ''}<button class="btn small" data-consult>${T('consult')}</button></div>` : ''}
    ${bars(r.scores)}
    <div class="cols"><div><h2>${T('strT')}</h2>${r.strengths.length ? `<ul class="ticks">${r.strengths.map(k => `<li>${lab(k)}</li>`).join('')}</ul>` : `<p>${T('strNone')}</p>`}</div>
      <div><h2>${T('impT')}</h2>${r.improve.length ? `<ul class="ticks warm">${r.improve.map(id => `<li><strong>${X(byId(id).name)}</strong><span>${r.scores[id]}%, ${T('band' + Engine.band(r.scores[id]))}</span></li>`).join('')}</ul>` : `<p>${T('impNone')}</p>`}</div>
      <div><h2>${T('patT')}</h2>${r.patterns.length ? `<ul class="ticks warm">${r.patterns.map(k => `<li><strong>${X(byId(k[0]).q[k[1]][1])}</strong><span>${T('youSaid', { a: X(SCALE[k[2]]) })}</span></li>`).join('')}</ul>` : `<p>${T('patNone')}</p>`}</div></div></div>
    <div class="green"><div class="wrap"><h2>${T('guiT')}</h2><div class="guide">${f.map(id => `<div><span class="dot" style="background:${byId(id).color}">${icon(id)}</span><h3>${X(byId(id).name)}</h3><p>${X(byId(id).guide)}</p></div>`).join('')}</div></div></div>
    <div class="wrap cols after">${r.habits.length ? `<div><h2>${T('habT')}</h2><p>${T('habP')}</p><ul class="ticks">${r.habits.map(([id, i]) => `<li><strong>${X(byId(id).q[i][3])}</strong></li>`).join('')}</ul></div>` : ''}
      <div><h2>${T('careT')}</h2><ul class="ticks">${f.map(id => `<li><strong>${X(byId(id).care)}</strong></li>`).join('')}</ul></div>
      <div><h2>${T('thT')}</h2><ul class="ticks">${f.map(id => `<li><strong>${X(byId(id).prog)}</strong></li>`).join('')}</ul></div></div>
    <div class="wrap end"><div><h2>${T('reT', { d: fmt(r.at + 30 * 864e5) })}</h2><p>${T('reP')}</p></div><button class="btn" data-consult>${T('consult')}</button><p class="note">${T('disc')} ${T('proto')}</p></div></section>`;
  $('#pdf').onclick = async e => {
    const b = e.currentTarget; b.disabled = true; b.textContent = T('pdfBusy'); $('#perr').textContent = '';
    try {
      const blob = await reportPDF(r, { lang, date: fmt, summary, focus, mind }), name = '9d-wellness-report.pdf';
      if (window.claude?.use) { const dl = await claude.use('downloads'); if (!dl) throw 0; await dl.save({ filename: name, data: blob }); }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    } catch (x) { console.warn('PDF', x); $('#perr') && ($('#perr').textContent = T('pdfNo')); }
    b.disabled = false; b.textContent = T('pdf');
  };
}

/* ---------- dashboard ---------- */
let demoSet;
function demoReports() {
  if (demoSet) return demoSet;
  const sel = DIMENSIONS.map(d => d.id), shift = [-14, -7, 0];
  return demoSet = shift.map((s, k) => {
    const ans = {}; DIMENSIONS.forEach((d, j) => d.q.forEach((q, i) => { const p = Math.max(0, Math.min(4, Math.round((d.sample + s + ((i * 37 + j * 11) % 40 - 20)) / 25))); ans[d.id + '.' + i] = q[0] > 0 ? p : 4 - p; }));
    const r = Engine.analyse({ sel, ans }); r.at = Date.now() - (2 - k) * 31 * 864e5; r.id = 'demo' + k;
    r.concerns = []; if (k === 2) { r.scores = { ...sampleScores }; r.overall = mean(r.scores); r.ranked = [...sel].sort((a, b) => r.scores[b] - r.scores[a]); r.improve = r.ranked.filter(x => r.scores[x] < 75).reverse().slice(0, 3); }
    return r;
  });
}
const reports = () => demo ? demoReports() : store.get('reports', []);
let demoHab = {};
const habits = () => demo ? demoHab : store.get('habits', {});

function trend(rs) {
  if (rs.length < 2) return `<p class="empty">${T('trend1')}</p>`;
  const W = 560, H = 220, x = i => 40 + i * (W - 80) / (rs.length - 1), y = v => 24 + (100 - v) / 100 * (H - 64), show = i => i === 0 || i === rs.length - 1 || (rs.length < 5);
  const pts = rs.map((r, i) => `${x(i)} ${y(r.overall)}`);
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('trend')}: ${rs.map(r => r.overall + '%').join(', ')}">${[0, 50, 100].map(v => `<path class="grid" d="M20 ${y(v)}H${W - 10}"/>`).join('')}<path class="area" d="M${pts.join('L')}L${x(rs.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z"/><path class="line" d="M${pts.join('L')}"/>${rs.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.overall)}" r="6"/>${show(i) ? `<text x="${x(i)}" y="${y(r.overall) - 14}" class="v">${r.overall}%</text><text x="${x(i)}" y="${H - 12}">${new Date(r.at).toLocaleDateString(lang === 'en' ? 'en-IN' : lang + '-IN', { day: 'numeric', month: 'short' })}</text>` : ''}`).join('')}</svg>`;
}
function dashboard() {
  const rs = reports();
  if (!rs.length) {
    $('#main').innerHTML = `<section class="flow"><div class="sheet mid">${lotus({}, { label: T('daE') })}<h1>${T('daE')}</h1><p>${T('daEP')}</p><div class="acts"><a class="btn" href="#audit">${T(store.get('draft') ? 'resume' : 'start')}</a><button class="btn ghost" id="demo">${T('daDemo')}</button></div></div></section>`;
    $('#demo').onclick = () => { demo = true; viewing = null; demoHab = {}; demoReports().at(-1).habits.forEach(([a, b], k) => { for (let j = 0; j < 7; j++) if ((j * 3 + k * 2) % 5 > 1) { const d = new Date(); d.setDate(d.getDate() - j); (demoHab[dayKey(d)] ??= []).push(a + '.' + b); } }); dashboard(); scrollTo(0, 0); };
    return;
  }
  const r = rs.at(-1), p = rs.at(-2), H = habits(), days = Array.from({ length: 7 }, (_, j) => { const d = new Date(); d.setDate(d.getDate() - 6 + j); return d; });
  $('#main').innerHTML = `<section class="dash"><div class="wrap">
    ${demo ? `<div class="notice"><p>${T('daDemoOn')}</p><button class="link" id="off">${T('daDemoOff')}</button></div>` : ''}
    <div class="dtop"><h1>${T('daT')}</h1><a class="btn" href="#audit">${T('again')}</a></div>
    <div class="grid">
      <div class="pan tall"><h2>${T('latest')}</h2><p>${fmt(r.at)}</p>${lotus(r.scores, { center: r.overall + '%', sub: T('overall'), prev: p?.scores, label: `${T('latest')} ${r.overall}%` })}${p ? `<p class="note">${T('dash')}</p>` : ''}</div>
      <div class="pan"><h2>${T('trend')}</h2>${trend(rs)}</div>
      ${r.habits.length ? `<div class="pan"><h2>${T('habW')}</h2><div class="scroll"><table><thead><tr><th></th>${days.map((d, j) => `<th class="${j === 6 ? 'today' : ''}">${d.toLocaleDateString(lang === 'en' ? 'en-IN' : lang + '-IN', { weekday: 'narrow' })}<br>${d.getDate()}</th>`).join('')}</tr></thead><tbody>${r.habits.map(([id, i]) => { const k = id + '.' + i, n = X(byId(id).q[i][3]); return `<tr><th scope="row">${n}</th>${days.map(d => `<td><input type="checkbox" data-h="${k}" data-day="${dayKey(d)}" aria-label="${n}, ${d.toLocaleDateString()}" ${H[dayKey(d)]?.includes(k) ? 'checked' : ''}></td>`).join('')}</tr>`; }).join('')}</tbody></table></div></div>` : ''}
      <div class="pan full"><h2>${p ? T('change') : T('first')}</h2>${bars(r.scores, p?.scores)}</div>
      <div class="pan"><h2>${T('past')}</h2><ul class="past">${[...rs].reverse().map(x => `<li><span>${fmt(x.at)}</span><b>${x.overall}%</b><button class="link" data-r="${x.id}" aria-label="${T('open')}: ${fmt(x.at)}">${T('open')}</button></li>`).join('')}</ul></div>
      <div class="pan next"><h2>${T('reT', { d: fmt(r.at + 30 * 864e5) })}</h2><p>${T('reP')}</p><button class="btn small" data-consult>${T('consult')}</button></div>
    </div>${demo ? '' : `<p class="danger"><button class="link" id="del">${T('del')}</button></p>`}</div></section>`;
  $$('[data-h]').forEach(b => b.onchange = () => { const h = habits(), a = new Set(h[b.dataset.day] || []); b.checked ? a.add(b.dataset.h) : a.delete(b.dataset.h); h[b.dataset.day] = [...a]; if (!demo) store.set('habits', h); });
  $$('[data-r]').forEach(b => b.onclick = () => { viewing = rs.find(x => String(x.id) === b.dataset.r).id; location.hash = 'report'; });
  if (demo) $('#off').onclick = () => { demo = false; viewing = null; dashboard(); };
  else $('#del').onclick = e => { const b = e.target; if (b.dataset.sure) { store.clear(); viewing = null; shell(); dashboard(); } else { b.dataset.sure = 1; b.textContent = T('delSure'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = T('del'); } }, 4000); } };
}

/* ---------- consultation ---------- */
function consult() {
  const d = $('#consult');
  d.innerHTML = `<form novalidate><h2 id="consult-t">${T('coT')}</h2><p>${T('coP')}</p>
    <label>${T('coN')}<input id="cn" autocomplete="name"></label><label>${T('coC')}<input id="cc"></label>
    <label>${T('coD')}<select id="cd">${ALL.map(x => `<option value="${x.id}">${X(x.name)}</option>`).join('')}</select></label>
    <label>${T('coM')}<textarea id="cm" rows="3"></textarea></label><p class="err" role="alert"></p>
    <div class="acts"><button type="button" class="btn ghost" id="cx">${T('close')}</button><button class="btn">${T('coS')}</button></div></form>`;
  $('#cx').onclick = () => d.close();
  $('form', d).onsubmit = e => {
    e.preventDefault(); const n = $('#cn').value.trim(), c = $('#cc').value.trim();
    if (!n || !c) return $('.err', d).textContent = T('coReq');
    store.set('consult', [...store.get('consult', []), { n, c, topic: $('#cd').value, m: $('#cm').value.trim(), at: Date.now() }]);
    d.innerHTML = `<h2 id="consult-t">${T('coT')}</h2><p>${T('coOk')}</p><div class="acts"><button class="btn" id="cx">${T('close')}</button></div>`; $('#cx').onclick = () => d.close(); $('#cx').focus();
  };
  d.showModal();
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-start]'); if (s) return startWith(s.dataset.start);
  if (e.target.closest('[data-consult]')) return consult();
  if (e.target.closest('#nav a')) { $('#top').classList.remove('open'); $('#burger').setAttribute('aria-expanded', false); }
  if (e.target.closest('#skip')) { e.preventDefault(); $('#main').focus(); }
  const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); }
});
document.addEventListener('keydown', e => { if (/^[1-5]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !$('#consult').open && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) $(`.quiz [data-a="${e.key - 1}"]`)?.click(); });

/* ---------- routing ---------- */
const VIEWS = { audit, report, dashboard };
function route(jump = true) {
  clearTimeout(timer);
  const h = location.hash.slice(1), v = VIEWS[h];
  shell(); document.body.dataset.view = v ? h : 'home';
  (v || home)();
  if (!jump) return;
  const t = !v && h && h !== 'home' && document.getElementById(h);
  t ? t.scrollIntoView() : scrollTo(0, 0);
}
addEventListener('hashchange', () => route());
route();
