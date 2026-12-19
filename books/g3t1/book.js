/* محرّك الكتاب التفاعلي: يقرأ window.LESSON ويبني صفحات الكتاب */
{
const L = window.LESSON, A = window.ART || {};
const $ = s => document.querySelector(s);
const KEY = 'rbook-' + L.id;
const store = { get(d) { try { return JSON.parse(localStorage.getItem(KEY)) ?? d } catch (e) { return d } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch (e) {} } };
const st = store.get({ page: 0, done: {}, notes: {} });
st.done ||= {}; st.notes ||= {};
const save = () => store.set(st);
if (L.color) document.documentElement.style.setProperty('--c', L.color);
const shuffle = (a, seed = 7) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };
const art = k => A[k] || '';

/* الصفحات: غلاف، صفحات الدرس، ثم صفحة الختام */
const pages = [{ cover: 1, title: 'الغلاف' }, ...L.pages, { end: 1, title: 'الختام' }];
let acts = []; // كل نشاط له رقم ثابت
pages.forEach((p, pi) => (p.blocks || []).forEach((b, bi) => { if (['mcq', 'tf', 'sort', 'order', 'match', 'grid', 'label', 'stage', 'rgb'].includes(b.t)) { b.id = pi + '-' + bi; acts.push(b.id) } }));

document.body.innerHTML = `
<div class="bar"><a href="index.html">← مكتبة الصف</a><span class="t">${L.n}: ${L.title}</span><span class="stars" id="stars"></span></div>
<div class="prog"><i id="pbar"></i></div>
<main id="pg" tabindex="-1"></main>
<div class="nav"><button id="prev">السابق</button><div class="dots" id="dots"></div><button class="pri" id="next">التالي</button></div>`;

function stars() {
  const n = acts.filter(a => st.done[a]).length;
  if (st.n !== n || st.total !== acts.length) { st.n = n; st.total = acts.length; save() }
  $('#stars').textContent = `★ ${n} / ${acts.length}`;
  return n;
}
function star(id) { if (!st.done[id]) { st.done[id] = 1; save(); stars(); dots() } }
const fb = (el, ok, txt) => { el.innerHTML = `<b class="${ok ? 'ok' : 'no'}">${ok ? 'أحسنت!' : 'حاول مرة أخرى.'}</b> ${txt || ''}` };

const SPR = `<svg viewBox="0 0 60 60"><ellipse cx="30" cy="56" rx="16" ry="3" fill="rgba(0,0,0,.2)"/><circle cx="30" cy="32" r="20" fill="#f59e0b"/><circle cx="30" cy="38" r="11" fill="#fde68a"/><circle cx="23" cy="27" r="6" fill="#fff"/><circle cx="37" cy="27" r="6" fill="#fff"/><circle cx="24" cy="28" r="3" fill="#0d1b2a"/><circle cx="38" cy="28" r="3" fill="#0d1b2a"/><path d="M27 35l3 4 3-4z" fill="#ea580c"/><path d="M22 12l4 9M38 12l-4 9" stroke="#0d1b2a" stroke-width="3" stroke-linecap="round"/><circle cx="22" cy="11" r="3" fill="#ffc928"/><circle cx="38" cy="11" r="3" fill="#ffc928"/></svg>`;
const CMDS = { R: ['→ تحرك يمينًا', '#3b82f6'], L: ['← تحرك يسارًا', '#3b82f6'], U: ['↑ تحرك للأعلى', '#3b82f6'], D: ['↓ تحرك للأسفل', '#3b82f6'], J: ['⤒ اقفز', '#3b82f6'], T: ['↻ استدر', '#3b82f6'], S: ['قل: مرحبًا', '#a855f7'], G: ['كبّر', '#a855f7'], K: ['صغّر', '#a855f7'], W: ['انتظر', '#f97316'] };
const sel0 = 'flag';
/* ---------- كتل المحتوى ---------- */
const R = {
  p: b => `<div class="blk">${b.h}</div>`,
  h: b => `<h3>${b.h}</h3>`,
  fact: b => `<div class="blk fact">${b.h}</div>`,
  art: b => `<figure>${art(b.a)}${b.cap ? `<figcaption>${b.cap}</figcaption>` : ''}</figure>`,
  cards: b => `<div class="blk cards">${b.items.map(c => `<div class="card">${c.a ? art(c.a) : ''}<h3>${c.h}</h3><p>${c.p}</p></div>`).join('')}</div>`,
  words: b => `<div class="blk words">${(b.items || L.words).map(w => `<div><b>${w.t}</b>${w.d}</div>`).join('')}</div>`,
  hands: b => `<div class="blk act" style="border-style:dashed"><h3>${b.title || 'نشاط عملي'}</h3><div class="hands">
    <div>${b.mat ? `<b>الأدوات</b><ul>${b.mat.map(m => `<li>${m}</li>`).join('')}</ul>` : ''}${b.time ? `<p class="note" style="margin-top:8px">الزمن: ${b.time}</p>` : ''}</div>
    <div><b>الخطوات</b><ol>${b.steps.map(s => `<li>${s}</li>`).join('')}</ol></div></div>
    ${b.roles !== false ? `<div class="roles"><div><b>المبرمج</b>يكتب الأوامر أو يرتّب البطاقات</div><div><b>المهندس</b>يجهّز الروبوت ويختبره</div><div><b>الموثّق</b>يسجّل النتائج ويصوّر</div></div>` : ''}
    ${b.tip ? `<p class="note" style="margin-top:10px">${b.tip}</p>` : ''}</div>`,
  think: (b, id) => `<div class="blk act"><h3>${b.title || 'أفكّر وأكتب'}</h3><p>${b.q}</p><textarea data-note="${id}" aria-label="${b.q.replace(/"/g, '')}">${(st.notes[id] || '').replace(/</g, '&lt;')}</textarea><p class="note">تُحفظ إجابتك على هذا الجهاز.</p></div>`,
  mcq: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اختر الإجابة الصحيحة'}</h3><p><b>${b.q}</b></p>${b.a2 ? `<figure style="margin:0 0 12px">${art(b.a2)}</figure>` : ''}<div class="opts">${b.o.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div><div class="fb"></div></div>`,
  tf: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'صواب أم خطأ؟'}</h3><div class="tf">${b.items.map((x, i) => `<div class="row" data-r="${i}"><span>${x.s}</span><div class="bt"><button data-v="1">صواب</button><button data-v="0">خطأ</button></div><div class="why"></div></div>`).join('')}</div><div class="fb"></div></div>`,
  sort: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'صنّف'}</h3><p>${b.q} <span class="note">اضغط على بطاقة، ثم على المجموعة المناسبة.</span></p><div class="pool"></div><div class="bins">${b.bins.map((n, i) => `<button class="bin" data-b="${i}"><b>${n}</b></button>`).join('')}</div><div class="fb"></div><button class="again" style="margin-top:8px">أعد النشاط</button></div>`,
  order: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'رتّب الخطوات'}</h3><p>${b.q} <span class="note">اضغط على الخطوات بالترتيب الصحيح.</span></p><div class="pool"></div><div class="seq"></div><div class="fb"></div><button class="again">أعد الترتيب</button></div>`,
  match: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'صِل كل كلمة بمعناها'}</h3><p>${b.q || ''} <span class="note">اضغط على عنصر من اليمين ثم على ما يناسبه من اليسار.</span></p><div class="mt"><div class="col c1"></div><div class="col c2"></div></div><div class="fb"></div></div>`,
  label: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'سمِّ الأجزاء'}</h3><p>${b.q}</p><div class="lab"><svg viewBox="0 0 240 180">${art(b.a).replace(/^<svg[^>]*>|<\/svg>$/g, '')}${b.spots.map((s, i) => `<circle cx="${s.x}" cy="${s.y}" r="11" fill="#e11d48" stroke="#fff" stroke-width="3"/><text x="${s.x}" y="${s.y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${i + 1}</text>`).join('')}</svg>
    <div class="sl">${b.spots.map((s, i) => `<label><i>${i + 1}</i><select data-s="${i}"><option value="">اختر…</option>${b.opts.map(o => `<option>${o}</option>`).join('')}</select></label>`).join('')}</div></div><div class="fb"></div></div>`,
  stage: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج الشخصية'}</h3><p>${b.q}</p>
    <div class="stg bg-${b.bg || 'park'}" style="aspect-ratio:${b.n[0]}/${b.n[1]}"><div class="gl"></div><div class="spr"><div class="say"></div>${SPR}</div></div>
    <div class="pal">${Object.entries(CMDS).filter(([k]) => !b.only || b.only.includes(k)).map(([k, c]) => `<button data-c="${k}" style="background:${c[1]}">${c[0]}</button>`).join('')}</div>
    ${(b.events ? ['flag', 'tap'] : ['flag']).map(ev => `<div class="scr" data-ev="${ev}"><button class="evh ${ev === sel0 ? 'on' : ''}" data-ev="${ev}">${ev === 'flag' ? 'عند الضغط على العلم الأخضر' : 'عند لمس الشخصية'}</button><div class="blks"></div></div>`).join('')}
    <div class="cmd"><button class="pri go">▶ العلم الأخضر</button><button class="clr">امسح البرنامج</button><button class="home">أعد الشخصية لمكانها</button></div><div class="fb"></div></div>`,
  rgb: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اخلط ألوان الضوء'}</h3><p>${b.q}</p><div class="rgbw"><svg viewBox="0 0 120 120" class="ledv"><circle cx="60" cy="60" r="50" class="glow"/><path d="M38 70a22 22 0 1 1 44 0v18H38z" class="bulb" stroke="#0d1b2a" stroke-width="3"/><rect x="34" y="88" width="52" height="10" rx="2" fill="#64748b"/></svg>
    <div class="cmd">${[['#ef4444', 'أحمر'], ['#22c55e', 'أخضر'], ['#3b82f6', 'أزرق']].map(([c, n], i) => `<button data-i="${i}" aria-pressed="false" style="border-color:${c}">${n}: مطفأ</button>`).join('')}</div></div><div class="fb"></div></div>`,
  grid: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج الروبوت'}</h3><p>${b.q}</p><div class="gw"><div class="grid" style="grid-template-columns:repeat(${b.n},1fr)"></div>
    <div><div class="cmd">${(b.mode === 'turn' ? [['F', 'تقدّم ↑'], ['L', 'استدر يسارًا ↶'], ['R', 'استدر يمينًا ↷']] : [['U', '↑'], ['D', '↓'], ['L', '←'], ['R', '→']]).map(([k, t]) => `<button data-c="${k}" aria-label="${t}">${t}</button>`).join('')}</div>
    <div class="prog-list" aria-label="البرنامج"></div><p class="note" style="margin:0 0 8px">اضغط على أي أمر في البرنامج لحذفه.</p><div class="cmd"><button class="pri run">تشغيل</button><button class="undo">احذف آخر أمر</button><button class="clr">امسح</button></div><div class="fb"></div></div></div></div>`
};

/* ---------- سلوك الأنشطة ---------- */
const B = {
  mcq(el, b) {
    const done = () => { el.querySelectorAll('button').forEach((x, i) => { x.disabled = true; if (i === b.a) x.classList.add('ok') }) };
    if (st.done[b.id]) { done(); fb(el.querySelector('.fb'), true, b.w) }
    el.querySelector('.opts').onclick = e => { const x = e.target.closest('button'); if (!x) return; const i = +x.dataset.i;
      if (i === b.a) { done(); fb(el.querySelector('.fb'), true, b.w); el.classList.add('done'); star(b.id) } else { x.classList.add('no'); x.disabled = true; fb(el.querySelector('.fb'), false, b.hint || '') } };
  },
  tf(el, b) {
    const got = {};
    const fin = () => { if (Object.keys(got).length === b.items.length) { el.classList.add('done'); fb(el.querySelector('.fb'), true, 'أجبت عن كل العبارات.'); star(b.id) } };
    el.querySelectorAll('.row').forEach(r => { const x = b.items[+r.dataset.r];
      const show = () => { r.querySelectorAll('button').forEach(y => { y.disabled = true; if (!!+y.dataset.v === x.a) y.classList.add('ok') }); r.querySelector('.why').textContent = x.w || '' };
      if (st.done[b.id]) { got[r.dataset.r] = 1; show() }
      r.onclick = e => { const y = e.target.closest('button'); if (!y || y.disabled) return;
        if (!!+y.dataset.v === x.a) { got[r.dataset.r] = 1; show(); fin() } else { y.classList.add('no'); y.disabled = true; r.querySelector('.why').textContent = 'فكّر مرة أخرى…' } } });
  },
  sort(el, b) {
    let pick = null, put = {};
    const items = shuffle(b.items.map((x, i) => ({ ...x, i })));
    const draw = () => {
      el.querySelector('.pool').innerHTML = items.filter(x => put[x.i] === undefined).map(x => `<button data-i="${x.i}" class="${pick === x.i ? 'sel' : ''}">${x.s}</button>`).join('') || '<span class="note">انتهت البطاقات.</span>';
      el.querySelectorAll('.bin').forEach(bn => { const k = +bn.dataset.b; bn.querySelectorAll('span').forEach(s => s.remove());
        items.filter(x => put[x.i] === k).forEach(x => { const s = document.createElement('span'); s.textContent = x.s + (x.b === k ? ' ✓' : ' ✗'); s.className = x.b === k ? 'ok' : 'no'; bn.append(s) }) });
      const n = Object.keys(put).length, good = items.filter(x => put[x.i] === x.b).length;
      if (n === items.length) { if (good === n) { el.classList.add('done'); fb(el.querySelector('.fb'), true, b.w || 'كل البطاقات في مكانها.'); star(b.id) } else fb(el.querySelector('.fb'), false, `${good} من ${n} صحيحة. اضغط «أعد النشاط».`) }
      else el.querySelector('.fb').textContent = '';
    };
    if (st.done[b.id]) items.forEach(x => put[x.i] = x.b);
    el.querySelector('.pool').onclick = e => { const x = e.target.closest('button'); if (!x) return; pick = +x.dataset.i; draw() };
    el.querySelector('.bins').onclick = e => { const bn = e.target.closest('.bin'); if (!bn || pick === null) return; put[pick] = +bn.dataset.b; pick = null; draw() };
    el.querySelector('.again').onclick = () => { put = {}; pick = null; draw() };
    draw();
  },
  order(el, b) {
    let seq = [];
    const items = shuffle(b.items.map((s, i) => ({ s, i })), 11);
    const draw = () => {
      el.querySelector('.pool').innerHTML = items.filter(x => !seq.includes(x.i)).map(x => `<button data-i="${x.i}">${x.s}</button>`).join('');
      el.querySelector('.seq').innerHTML = seq.map((i, k) => `<div class="${seq.length === b.items.length ? (i === k ? 'ok' : 'no') : ''}">${b.items[i]}</div>`).join('');
      if (seq.length === b.items.length) { const ok = seq.every((i, k) => i === k); if (ok) { el.classList.add('done'); star(b.id) } fb(el.querySelector('.fb'), ok, ok ? (b.w || 'الترتيب صحيح.') : 'بعض الخطوات في غير مكانها. اضغط «أعد الترتيب».') }
      else el.querySelector('.fb').textContent = '';
    };
    if (st.done[b.id]) seq = b.items.map((_, i) => i);
    el.querySelector('.pool').onclick = e => { const x = e.target.closest('button'); if (!x) return; seq.push(+x.dataset.i); draw() };
    el.querySelector('.again').onclick = () => { seq = []; draw() };
    draw();
  },
  match(el, b) {
    let pick = null, ok = new Set();
    const right = shuffle(b.pairs.map((p, i) => ({ s: p[1], i })), 5);
    const draw = () => {
      el.querySelector('.c1').innerHTML = b.pairs.map((p, i) => `<button data-l="${i}" class="${ok.has(i) ? 'ok' : pick === i ? 'sel' : ''}" ${ok.has(i) ? 'disabled' : ''}>${p[0]}</button>`).join('');
      el.querySelector('.c2').innerHTML = right.map(x => `<button data-r="${x.i}" class="${ok.has(x.i) ? 'ok' : ''}" ${ok.has(x.i) ? 'disabled' : ''}>${x.s}</button>`).join('');
      if (ok.size === b.pairs.length) { el.classList.add('done'); fb(el.querySelector('.fb'), true, b.w || 'وصّلت كل الأزواج.'); star(b.id) }
    };
    if (st.done[b.id]) b.pairs.forEach((_, i) => ok.add(i));
    el.querySelector('.mt').onclick = e => { const x = e.target.closest('button'); if (!x) return;
      if (x.dataset.l !== undefined) { pick = +x.dataset.l; el.querySelector('.fb').textContent = ''; draw(); return }
      if (pick === null) { el.querySelector('.fb').textContent = 'ابدأ باختيار عنصر من العمود الأيمن.'; return }
      if (+x.dataset.r === pick) { ok.add(pick); pick = null; draw() } else { fb(el.querySelector('.fb'), false, 'هذا ليس الزوج الصحيح.') } };
    draw();
  },
  label(el, b) {
    const sels = el.querySelectorAll('select');
    const check = () => { let all = true, n = 0; sels.forEach((s, i) => { s.className = ''; if (!s.value) { all = false; return } n++; const ok = s.value === b.spots[i].ans; s.classList.add(ok ? 'ok' : 'no'); if (!ok) all = false });
      if (all) { el.classList.add('done'); fb(el.querySelector('.fb'), true, b.w || 'سمّيت كل الأجزاء.'); star(b.id) } else if (n === sels.length) fb(el.querySelector('.fb'), false, 'غيّر الاختيار ذا الإطار الأحمر.'); else el.querySelector('.fb').textContent = '' };
    if (st.done[b.id]) sels.forEach((s, i) => s.value = b.spots[i].ans);
    sels.forEach(s => s.onchange = check); if (st.done[b.id]) check();
  },
  stage(el, b) {
    const spr = el.querySelector('.spr'), stg = el.querySelector('.stg'), F = el.querySelector('.fb'), say = el.querySelector('.say');
    const [W, H] = b.n; let pos, size = 1, rot = 0, busy = false, cur = 'flag', tapped = false;
    const scripts = { flag: (b.prog || []).slice(), tap: [] };
    const gl = el.querySelector('.gl');
    if (b.goal) { gl.style.cssText = `left:${(b.goal[0] + .5) / W * 100}%;top:${(b.goal[1] + .5) / H * 100}%;width:${100 / W}%`; gl.innerHTML = b.goalArt ? art(b.goalArt) : '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.7 1.5 7-6.3-3.6-6.3 3.6 1.5-7L2 9.3l7-.8z" fill="#ffc928" stroke="#b45309"/></svg>' } else gl.remove();
    spr.style.width = (100 / W) + '%';
    const place = (jump) => { spr.style.left = ((pos[0] + .5) / W * 100) + '%'; spr.style.top = ((pos[1] + .5) / H * 100) + '%'; spr.style.transform = `translate(-50%,-50%) translateY(${jump ? -60 : 0}%) scale(${size}) rotate(${rot}deg)` };
    const home = () => { pos = b.start.slice(); size = 1; rot = 0; say.textContent = ''; say.style.display = 'none'; place() };
    const drawS = () => el.querySelectorAll('.scr').forEach(sc => { const ev = sc.dataset.ev; sc.querySelector('.evh').classList.toggle('on', ev === cur);
      sc.querySelector('.blks').innerHTML = scripts[ev].map((k, i) => `<span data-k="${i}" style="background:${CMDS[k][1]}">${CMDS[k][0]}</span>`).join('') || '<em class="note">أضف كتلًا من الأعلى</em>' });
    home(); drawS();
    el.querySelector('.pal').onclick = e => { const x = e.target.closest('[data-c]'); if (!x || busy) return; if (scripts[cur].length >= (b.max || 12)) { F.textContent = 'البرنامج طويل جدًا.'; return } scripts[cur].push(x.dataset.c); drawS(); F.textContent = '' };
    el.querySelectorAll('.scr').forEach(sc => sc.onclick = e => { if (busy) return; const k = e.target.closest('[data-k]'); if (k) { scripts[sc.dataset.ev].splice(+k.dataset.k, 1); drawS(); return } if (e.target.closest('.evh')) { cur = sc.dataset.ev; drawS() } });
    el.querySelector('.clr').onclick = () => { if (busy) return; scripts[cur] = []; drawS() };
    el.querySelector('.home').onclick = () => { if (!busy) home() };
    const run = (ev, done) => { const list = scripts[ev]; if (!list.length) { F.textContent = 'البرنامج فارغ. أضف كتلًا أولًا.'; return } busy = true; let i = 0; const sp = el.querySelectorAll(`.scr[data-ev="${ev}"] .blks span`);
      const tick = () => { sp.forEach(x => x.style.outline = ''); if (i >= list.length) { busy = false; done && done(); return } const k = list[i]; sp[i] && (sp[i].style.outline = '3px solid #0d1b2a'); let jump = false, ok = true;
        const mv = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] }[k];
        if (mv) { const nx = pos[0] + mv[0], ny = pos[1] + mv[1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) ok = false; else pos = [nx, ny] }
        if (k === 'J') jump = true; if (k === 'T') rot += 360; if (k === 'G') size = Math.min(1.8, size + .3); if (k === 'K') size = Math.max(.5, size - .3);
        if (k === 'S') { say.textContent = b.sayText || 'مرحبًا!'; say.style.display = 'block' }
        place(jump); if (jump) setTimeout(() => place(), 250);
        if (!ok) F.textContent = 'الشخصية عند حافة المسرح، لا تستطيع التحرك أكثر.';
        i++; setTimeout(tick, k === 'W' ? 1000 : 480) };
      tick() };
    const check = () => { const atGoal = !b.goal || (pos[0] === b.goal[0] && pos[1] === b.goal[1]);
      const all = [...scripts.flag, ...scripts.tap]; const need = (b.need || []).every(k => all.includes(k));
      const evOk = !b.events || (scripts.tap.length && tapped);
      if (atGoal && need && evOk) { el.classList.add('done'); fb(F, true, b.w || 'برنامجك يعمل!'); star(b.id) }
      else fb(F, false, !atGoal ? 'لم تصل الشخصية إلى الهدف بعد.' : !need ? (b.needMsg || 'استخدم الكتل المطلوبة في المهمة.') : 'برمج حدث «عند لمس الشخصية» ثم المس الشخصية.') };
    el.querySelector('.go').onclick = () => { if (busy) return; home(); run('flag', check) };
    spr.onclick = () => { if (busy || !b.events) return; if (!scripts.tap.length) { F.textContent = 'لا يوجد برنامج لحدث اللمس بعد.'; return } tapped = true; run('tap', check) };
    spr.style.cursor = b.events ? 'pointer' : '';
  },
  rgb(el, b) {
    const on = [0, 0, 0], N = ['أحمر', 'أخضر', 'أزرق'], F = el.querySelector('.fb');
    const draw = () => { const col = `rgb(${on[0] * 255},${on[1] * 255},${on[2] * 255})`, any = on.some(Boolean);
      el.querySelector('.bulb').setAttribute('fill', any ? col : '#e5e7eb'); el.querySelector('.glow').setAttribute('fill', any ? col : 'none'); el.querySelector('.glow').setAttribute('opacity', '.3');
      el.querySelectorAll('.cmd button').forEach((x, i) => { x.textContent = N[i] + (on[i] ? ': مضاء' : ': مطفأ'); x.setAttribute('aria-pressed', !!on[i]); x.style.background = on[i] ? x.style.borderColor : ''; x.style.color = on[i] ? '#fff' : '' });
      const ok = on.every((v, i) => v === b.target[i]); if (ok) { el.classList.add('done'); fb(F, true, b.w || `صنعت اللون ${b.name}!`); star(b.id) } else F.textContent = '' };
    if (st.done[b.id]) b.target.forEach((v, i) => on[i] = v);
    el.querySelector('.cmd').onclick = e => { const x = e.target.closest('[data-i]'); if (!x) return; on[+x.dataset.i] ^= 1; draw() };
    draw();
  },
  grid(el, b) {
    const g = el.querySelector('.grid'), pl = el.querySelector('.prog-list'), F = el.querySelector('.fb');
    const D = { U: [-1, 0, 0], R: [0, 1, 90], D: [1, 0, 180], L: [0, -1, 270] }, ORD = ['U', 'R', 'D', 'L'];
    const NAMES = { U: '↑', D: '↓', L: '←', R: '→', F: 'تقدّم' };
    let prog = (b.prog || []).slice(), pos, busy = false, trail = [];
    const wall = (r, c) => (b.walls || []).some(w => w[0] === r && w[1] === c);
    const reset = () => { pos = { r: b.start[0], c: b.start[1], d: b.start[2] || 'U' }; trail = [] };
    const robot = d => `<svg viewBox="0 0 40 40" style="transform:rotate(${D[d][2]}deg)"><rect x="8" y="10" width="24" height="24" rx="6" fill="var(--c)"/><rect x="4" y="12" width="5" height="18" rx="2" fill="#111"/><rect x="31" y="12" width="5" height="18" rx="2" fill="#111"/><circle cx="15" cy="12" r="4" fill="#fff"/><circle cx="25" cy="12" r="4" fill="#fff"/><path d="M20 1l6 7h-12z" fill="#ffc928"/></svg>`;
    const draw = () => { let h = ''; for (let r = 0; r < b.n; r++)for (let c = 0; c < b.n; c++) { const cls = wall(r, c) ? 'w' : (b.goal[0] === r && b.goal[1] === c) ? 'g' : trail.some(t => t[0] === r && t[1] === c) ? 'tr' : '';
        h += `<div class="${cls}">${pos.r === r && pos.c === c ? robot(pos.d) : (b.goal[0] === r && b.goal[1] === c) ? (b.goalArt ? `<span style="font-size:13px;font-weight:700">${b.goalArt}</span>` : '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.7 1.5 7-6.3-3.6-6.3 3.6 1.5-7L2 9.3l7-.8z" fill="#d97706"/></svg>') : ''}</div>` }
      g.innerHTML = h; pl.innerHTML = prog.map((k, i) => `<span data-k="${i}">${b.mode === 'turn' ? { F: '↑', L: '↶', R: '↷' }[k] : NAMES[k]}</span>`).join('') || '<span style="background:none;color:var(--mut)">البرنامج فارغ</span>' };
    reset(); draw();
    el.querySelector('.cmd').onclick = e => { const x = e.target.closest('[data-c]'); if (!x || busy) return; if (prog.length >= (b.max || 14)) { F.textContent = 'وصلت للحد الأقصى من الأوامر.'; return } prog.push(x.dataset.c); reset(); draw(); F.textContent = '' };
    pl.onclick = e => { const x = e.target.closest('[data-k]'); if (!x || busy) return; prog.splice(+x.dataset.k, 1); reset(); draw(); F.textContent = 'حذفت أمرًا من البرنامج.' };
    el.querySelector('.undo').onclick = () => { if (busy) return; prog.pop(); reset(); draw() };
    el.querySelector('.clr').onclick = () => { if (busy) return; prog = []; reset(); draw(); F.textContent = '' };
    el.querySelector('.run').onclick = () => { if (busy || !prog.length) return; busy = true; reset(); draw(); let i = 0;
      const tick = () => { if (i >= prog.length) { busy = false; const win = pos.r === b.goal[0] && pos.c === b.goal[1];
          if (win) { el.classList.add('done'); fb(F, true, b.w || `وصل الروبوت باستخدام ${prog.length} أوامر.`); star(b.id) } else fb(F, false, 'لم يصل الروبوت إلى الهدف. عدّل البرنامج.'); return }
        const k = prog[i]; let mv = null;
        if (b.mode === 'turn') { if (k === 'F') mv = D[pos.d]; else pos.d = ORD[(ORD.indexOf(pos.d) + (k === 'R' ? 1 : 3)) % 4] } else { pos.d = k; mv = D[k] }
        if (mv) { const nr = pos.r + mv[0], nc = pos.c + mv[1]; if (nr < 0 || nc < 0 || nr >= b.n || nc >= b.n || wall(nr, nc)) { draw(); pl.children[i]?.classList.add('on'); busy = false; fb(F, false, `الأمر رقم ${i + 1} يصطدم ${wall(nr, nc) ? 'بحاجز' : 'بحافة اللوحة'}. أصلح الخطأ وجرّب.`); return } trail.push([pos.r, pos.c]); pos.r = nr; pos.c = nc }
        draw(); pl.children[i]?.classList.add('on'); i++; setTimeout(tick, 450) };
      tick() };
  }
};

/* ---------- الصفحات ---------- */
function cover() {
  return `<div class="cover"><div><span class="kicker">${L.unit}</span><h1>${L.title}</h1><p class="meta">${L.grade} · ${L.n} · ${L.period}</p>
  <h3>سأتعلم في هذا الدرس أن:</h3><ul class="goals">${L.goals.map(g => `<li>${g}</li>`).join('')}</ul>
  <h3>كلمات الدرس</h3><div class="chips">${L.words.map(w => `<span class="chip">${w.t}</span>`).join('')}</div></div>
  <div class="art">${art(L.art)}</div></div>`;
}
function end() {
  const n = stars(), all = acts.length, pct = all ? n / all : 1;
  const msg = pct === 1 ? 'رائع! أكملت كل أنشطة الدرس.' : pct >= .6 ? 'عمل جيد! ارجع للأنشطة التي لم تكملها.' : 'ارجع إلى الصفحات وأكمل الأنشطة لتحصل على الشارة.';
  return `<div class="end"><svg class="badge" viewBox="0 0 120 120"><polygon points="60,4 108,32 108,88 60,116 12,88 12,32" fill="${pct === 1 ? 'var(--c)' : 'var(--line)'}"/><circle cx="60" cy="60" r="30" fill="${pct === 1 ? '#ffc928' : 'var(--soft)'}"/>${pct === 1 ? '<path d="M46 60l10 10 20-20" stroke="#0d1b2a" stroke-width="7" fill="none" stroke-linecap="round"/>' : ''}</svg>
  <h2>${pct === 1 ? 'حصلت على شارة: ' + L.badge : 'شارة: ' + L.badge}</h2><div class="score">★ ${n} من ${all}</div><p style="margin-inline:auto">${msg}</p></div>
  <h3>ملخص الدرس</h3><div class="blk fact">${L.summary}</div>
  ${R.words({ items: L.words })}
  ${R.think({ q: L.exit || 'ما أهم شيء تعلمته اليوم؟', title: 'بطاقة الخروج' }, 'exit')}
  ${L.next ? `<p><a href="${L.next[0]}">الدرس التالي: ${L.next[1]} ←</a></p>` : ''}`;
}
function show(i, focus) {
  i = Math.max(0, Math.min(pages.length - 1, i)); st.page = i; save();
  const p = pages[i], el = $('#pg');
  el.innerHTML = p.cover ? cover() : p.end ? end() : `<span class="kicker">${p.tag || 'صفحة ' + i}</span><h2>${p.title}</h2>` + (p.blocks || []).map((b, bi) => R[b.t](b, i + '-' + bi)).join('');
  (p.blocks || []).forEach(b => { if (B[b.t]) B[b.t](el.querySelector(`[data-a="${b.id}"]`), b) });
  el.querySelectorAll('textarea[data-note]').forEach(t => t.oninput = () => { st.notes[t.dataset.note] = t.value; save() });
  $('#prev').disabled = i === 0; $('#next').textContent = i === pages.length - 1 ? 'إلى المكتبة' : 'التالي';
  $('#pbar').style.width = (i / (pages.length - 1) * 100) + '%';
  dots(); if (focus) { el.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) }
}
function dots() {
  $('#dots').innerHTML = pages.map((p, k) => { const as = (p.blocks || []).filter(b => b.id); const dn = as.length && as.every(b => st.done[b.id]);
    return `<button class="${k === st.page ? 'on' : dn ? 'dn' : ''}" data-p="${k}" aria-label="صفحة ${k + 1}: ${p.title}"></button>` }).join('');
}
$('#dots').onclick = e => { const x = e.target.closest('[data-p]'); if (x) show(+x.dataset.p, 1) };
$('#prev').onclick = () => show(st.page - 1, 1);
$('#next').onclick = () => { if (st.page === pages.length - 1) location.href = 'index.html'; else show(st.page + 1, 1) };
document.addEventListener('keydown', e => { if (e.target.closest('textarea,select,input')) return; if (e.key === 'ArrowLeft') show(st.page + 1, 1); if (e.key === 'ArrowRight') show(st.page - 1, 1) });
stars(); show(st.page || 0);
}
