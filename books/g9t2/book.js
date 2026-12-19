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
pages.forEach((p, pi) => (p.blocks || []).forEach((b, bi) => { if (['mcq', 'tf', 'sort', 'order', 'match', 'grid', 'label', 'stage', 'rgb', 'sense', 'rules', 'train', 'trace', 'xy', 'remote', 'logic', 'conf', 'pix', 'pen', 'lst', 'chart', 'drive', 'voice', 'pctl', 'fsm', 'bits', 'relay', 'tree', 'knn', 'maze', 'wave', 'shrink', 'gear', 'prio', 'neuron', 'net', 'brait', 'convoy', 'alloc', 'xing', 'odo', 'drift', 'scan', 'filt', 'fuse', 'thr', 'conv', 'blob', 'bandit', 'qgrid', 'evo', 'cost', 'astar', 'wp', 'pid', 'intent', 'slots', 'ask', 'tcase', 'safe', 'fair', 'mtx', 'motor', 'dbase', 'csort', 'lfol', 'gyro', 'para', 'arm', 'myb', 'steer', 'accel', 'route', 'dlog', 'stat', 'calib', 'teach', 'trade', 'trial', 'runs', 'ohm', 'rcode', 'bb', 'ino', 'tm', 'qcalc', 'hb', 'lcdd', 'kpad', 'py', 'pyo'].includes(b.t)) { b.id = pi + '-' + bi; acts.push(b.id) } }));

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
    ${b.loop ? `<label class="loopsel">🔁 كرّر برنامج العلم الأخضر <select class="lc">${[1,2,3,4,5,6].map(n => `<option>${n}</option>`).join('')}</select> مرات</label>` : ''}
    <div class="cmd"><button class="pri go">▶ العلم الأخضر</button><button class="clr">امسح البرنامج</button><button class="home">أعد الشخصية لمكانها</button></div><div class="fb"></div></div>`,
  rgb: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اخلط ألوان الضوء'}</h3><p>${b.q}</p><div class="rgbw"><svg viewBox="0 0 120 120" class="ledv"><circle cx="60" cy="60" r="50" class="glow"/><path d="M38 70a22 22 0 1 1 44 0v18H38z" class="bulb" stroke="#0d1b2a" stroke-width="3"/><rect x="34" y="88" width="52" height="10" rx="2" fill="#64748b"/></svg>
    <div class="cmd">${[['#ef4444', 'أحمر'], ['#22c55e', 'أخضر'], ['#3b82f6', 'أزرق']].map(([c, n], i) => `<button data-i="${i}" aria-pressed="false" style="border-color:${c}">${n}: مطفأ</button>`).join('')}</div></div><div class="fb"></div></div>`,
  grid: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج الروبوت'}</h3><p>${b.q}</p><div class="gw"><div class="grid" style="grid-template-columns:repeat(${b.n},1fr)"></div>
    <div><div class="cmd">${(b.mode === 'turn' ? [['F', 'تقدّم ↑'], ['L', 'استدر يسارًا ↶'], ['R', 'استدر يمينًا ↷']] : [['U', '↑'], ['D', '↓'], ['L', '←'], ['R', '→']]).map(([k, t]) => `<button data-c="${k}" aria-label="${t}">${t}</button>`).join('')}</div>
    ${b.loop ? `<label class="loopsel">🔁 كرّر البرنامج <select class="lc">${[1,2,3,4,5,6].map(n => `<option ${n === (b.loopStart || 1) ? 'selected' : ''}>${n}</option>`).join('')}</select> مرات</label>` : ''}<div class="prog-list${b.loop ? ' loopbox' : ''}" aria-label="البرنامج"></div><p class="note" style="margin:0 0 8px">اضغط على أي أمر في البرنامج لحذفه.</p><div class="cmd"><button class="pri run">تشغيل</button><button class="undo">احذف آخر أمر</button><button class="clr">امسح</button></div><div class="fb"></div></div></div></div>`
};

Object.assign(R, {
  sense: b => { const nm = b.scene === 'night' ? ['شدة الضوء', ''] : ['المسافة', 'سم'];
    return `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج الحسّاس'}</h3><p>${b.q}</p><div class="sns"><svg class="scene" viewBox="0 0 400 150" role="img" aria-label="محاكي"></svg>
    <div class="rule"><div><b>إذا</b> كانت ${nm[0]} أقل من <select class="s-thr" aria-label="الرقم"><option value="">؟</option>${b.thr.map(v => `<option>${v}</option>`).join('')}</select> ${nm[1]}</div>
    <div><b>فإن</b> <select class="s-then" aria-label="الأمر عند تحقق الشرط"><option value="">اختر…</option>${b.thenO.map(v => `<option>${v}</option>`).join('')}</select></div>
    <div><b>وإلا</b> <select class="s-else" aria-label="الأمر عند عدم تحقق الشرط"><option value="">اختر…</option>${(b.elseO || b.thenO).map(v => `<option>${v}</option>`).join('')}</select></div>
    <p class="rd">${nm[0]} الآن: <b class="val">—</b> ${nm[1]} · الأمر: <b class="now">—</b></p></div></div>
    <div class="cmd"><button class="pri go">▶ شغّل المحاكي</button></div><div class="fb"></div></div>` },
  rules: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ماذا يفعل الروبوت؟'}</h3><p>${b.q}</p><div class="rls">${b.rows.map((r, i) => `<div class="rr">${r.a ? `<div class="ra">${art(r.a)}</div>` : ''}<div class="rt">${r.s}</div><select data-s="${i}" aria-label="${r.s.replace(/<[^>]+>/g, '').replace(/"/g, '')}"><option value="">اختر…</option>${b.opts.map(o => `<option>${o}</option>`).join('')}</select></div>`).join('')}</div><div class="fb"></div></div>`,
  train: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'درّب الآلة'}</h3><p>${b.q} <span class="note">1) اضغط على مثال ثم على اسم المجموعة لتعليمه للآلة. 2) اضغط «درّب واختبر».</span></p>
    <div class="pool"></div><div class="bins">${b.classes.map((n, i) => `<button class="bin" data-b="${i}"><b>${n}</b></button>`).join('')}</div>
    <div class="cmd" style="margin-top:10px"><button class="pri trn">🧠 درّب واختبر</button><button class="again">ابدأ من جديد</button></div>
    <div class="tst"></div><div class="fb"></div></div>`,

});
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
    const [W, H] = b.n; let pos, size = 1, rot = 0, busy = false, cur = 'flag', tapped = false, runs = 1;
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
    const run = (ev, done) => { const lc = b.loop && ev === 'flag' ? +el.querySelector('.lc').value : 1, list = Array(lc).fill(scripts[ev]).flat(); runs = lc; if (!list.length) { F.textContent = 'البرنامج فارغ. أضف كتلًا أولًا.'; return } busy = true; let i = 0; const sp0 = el.querySelectorAll(`.scr[data-ev="${ev}"] .blks span`), sp = list.map((_, j) => sp0[j % scripts[ev].length]);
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
      if (atGoal && need && evOk && b.needLoop && runs < 2) { fb(F, false, 'استخدم «كرّر» بعدد أكبر من 1 ليكون برنامجك أقصر.'); return }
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
      const lc = b.loop ? +el.querySelector('.lc').value : 1, run = Array(lc).fill(prog).flat();
      const tick = () => { if (i >= run.length) { busy = false; const win = pos.r === b.goal[0] && pos.c === b.goal[1];
          if (win && trail.length < (b.minSteps || 0)) { fb(F, false, 'الروبوت في مكان الهدف، لكنه لم يكمل اللفة كاملة حول الحاجز.'); return }
          if (win && b.needLoop && lc < 2) { fb(F, false, 'وصل الروبوت، لكن المهمة تطلب استخدام «كرّر» بعدد أكبر من 1 وبرنامج أقصر.'); return }
          if (win) { el.classList.add('done'); fb(F, true, b.w || `وصل الروبوت باستخدام ${prog.length} أوامر.`); star(b.id) } else fb(F, false, 'لم يصل الروبوت إلى الهدف. عدّل البرنامج.'); return }
        const k = run[i]; let mv = null;
        if (b.mode === 'turn') { if (k === 'F') mv = D[pos.d]; else pos.d = ORD[(ORD.indexOf(pos.d) + (k === 'R' ? 1 : 3)) % 4] } else { pos.d = k; mv = D[k] }
        if (mv) { const nr = pos.r + mv[0], nc = pos.c + mv[1]; if (nr < 0 || nc < 0 || nr >= b.n || nc >= b.n || wall(nr, nc)) { draw(); pl.children[i % prog.length]?.classList.add('on'); busy = false; fb(F, false, `الأمر رقم ${i + 1} يصطدم ${wall(nr, nc) ? 'بحاجز' : 'بحافة اللوحة'}. أصلح الخطأ وجرّب.`); return } trail.push([pos.r, pos.c]); pos.r = nr; pos.c = nc }
        draw(); pl.children[i % prog.length]?.classList.add('on'); i++; setTimeout(tick, b.loop ? 380 : 450) };
      tick() };
  }
};

Object.assign(B, {
  sense(el, b) {
    const svg = el.querySelector('.scene'), F = el.querySelector('.fb'), S = c => el.querySelector(c);
    const night = b.scene === 'night', guard = b.scene === 'guard';
    const bot = (x, rot, glow) => `<g transform="translate(${x},92) rotate(${rot})">${glow ? `<circle r="34" fill="${glow}" opacity=".45"/>` : ''}<rect x="-26" y="-18" width="52" height="34" rx="8" fill="#1d4ed8"/><rect x="-22" y="14" width="14" height="12" rx="4" fill="#111"/><rect x="8" y="14" width="14" height="12" rx="4" fill="#111"/><circle cx="30" cy="-6" r="6" fill="#e5e7eb" stroke="#334155" stroke-width="2"/><circle cx="30" cy="8" r="6" fill="#e5e7eb" stroke="#334155" stroke-width="2"/></g>`;
    const draw = (v, act, extra = {}) => {
      let h = '';
      if (night) { const t = v / 100; const sky = `rgb(${Math.round(20 + 150 * t)},${Math.round(30 + 170 * t)},${Math.round(70 + 170 * t)})`;
        h = `<rect width="400" height="150" fill="${sky}"/>${t > .5 ? `<circle cx="340" cy="34" r="20" fill="#ffc928"/>` : `<circle cx="340" cy="34" r="16" fill="#f1f5f9"/><circle cx="332" cy="30" r="14" fill="${sky}"/>`}<rect y="122" width="400" height="28" fill="#475569"/>${bot(200, 0, /أضئ|شغّل/.test(act || '') ? '#ffe066' : '')}`;
      } else if (guard) { const x = 110 + v * 2.6;
        h = `<rect width="400" height="150" fill="#eef4ff"/><rect y="122" width="400" height="28" fill="#cbd5e1"/><rect x="6" y="20" width="44" height="102" fill="#92400e"/><circle cx="40" cy="74" r="4" fill="#ffc928"/>${bot(78, 0, /شغّل|أضئ/.test(act || '') ? '#fb7185' : '')}
        <g transform="translate(${x},70)"><circle cy="-22" r="13" fill="#f2c79a"/><rect x="-14" y="-8" width="28" height="40" rx="10" fill="#16a34a"/><rect x="-12" y="30" width="9" height="22" fill="#334155"/><rect x="3" y="30" width="9" height="22" fill="#334155"/></g>
        ${/شغّل/.test(act || '') ? `<text x="78" y="44" text-anchor="middle" font-size="22">🔔</text>` : ''}`;
      } else { const x = 336 - v * 2.7;
        h = `<rect width="400" height="150" fill="#eef4ff"/><rect y="122" width="400" height="28" fill="#cbd5e1"/><rect x="368" y="20" width="26" height="102" fill="#b45309"/><path d="M368 40h26M368 60h26M368 80h26M368 100h26" stroke="#7c2d12" stroke-width="2"/>${bot(x, extra.rot || 0)}${extra.crash ? `<text x="${x + 30}" y="50" font-size="30">💥</text>` : ''}
        <path d="M${x + 38} 92h${Math.max(0, v * 2.7 - 40)}" stroke="#0ea5e9" stroke-width="2" stroke-dasharray="5 5"/>`;
      }
      svg.innerHTML = h; S('.val').textContent = Math.max(0, Math.round(v)); S('.now').textContent = act || '—';
    };
    const start = () => draw(night ? 100 : guard ? 100 : 100, '');
    start();
    const sels = ['.s-thr', '.s-then', '.s-else'].map(S);
    if (st.done[b.id]) { sels[0].value = b.ans.thr[0]; sels[1].value = [].concat(b.ans.then)[0]; sels[2].value = b.ans.else }
    let busy = false;
    S('.go').onclick = () => { if (busy) return; const thr = +sels[0].value, th = sels[1].value, el2 = sels[2].value;
      if (!sels[0].value || !th || !el2) { F.textContent = 'أكمل القاعدة أولًا: اختر الرقم والأمرين.'; return }
      busy = true; F.textContent = ''; let v = 100, k = 0, still = 0, crash = false, rot = 0;
      const line = night ? [100, 85, 70, 55, 40, 25, 12, 5, 5, 12, 30, 60, 90, 100] : [100, 85, 70, 55, 40, 28, 18, 10, 6, 10, 22, 40, 65, 90, 100];
      const fin = () => { busy = false;
        const good = b.ans.thr.includes(thr) && [].concat(b.ans.then).includes(th) && el2 === b.ans.else;
        if (good) { el.classList.add('done'); fb(F, true, b.w || 'قاعدتك صحيحة!'); star(b.id); return }
        let why = '';
        if (crash) why = 'اصطدم الروبوت بالجدار! متى يجب أن يتوقف؟';
        else if (!b.ans.thr.includes(thr)) why = thr < Math.min(...b.ans.thr) ? 'الرقم صغير جدًا، فالحسّاس يتأخر في التنبيه.' : 'الرقم كبير جدًا، فالروبوت يتصرف وهو ما زال بعيدًا.';
        else why = b.hint || 'راجع الأمر بعد «فإن» والأمر بعد «وإلا».';
        fb(F, false, why) };
      const tick = () => { const act = v < thr ? th : el2;
        if (night || guard) { v = line[k]; const a = v < thr ? th : el2; draw(v, a); k++; if (k >= line.length) return fin(); return setTimeout(tick, 420) }
        if (/تقدّم/.test(act)) { v -= 5; still = 0 } else if (/ارجع/.test(act)) { v = Math.min(100, v + 5); still = 0 } else if (/استدر/.test(act)) { rot = -90; draw(v, act, { rot }); return setTimeout(fin, 500) } else still++;
        if (v <= 0) { v = 0; crash = true; draw(v, act, { crash }); return fin() }
        draw(v, act, { rot }); k++; if (k > 45 || still > 3) return fin(); setTimeout(tick, 160) };
      tick() };
  },
  rules(el, b) {
    const sels = el.querySelectorAll('select');
    const check = () => { let all = true, n = 0; sels.forEach((s, i) => { s.className = ''; if (!s.value) { all = false; return } n++; const ok = s.value === b.rows[i].ans; s.classList.add(ok ? 'ok' : 'no'); if (!ok) all = false });
      if (all) { el.classList.add('done'); fb(el.querySelector('.fb'), true, b.w || 'كل القواعد صحيحة.'); star(b.id) } else if (n === sels.length) fb(el.querySelector('.fb'), false, 'غيّر الاختيار ذا الإطار الأحمر.'); else el.querySelector('.fb').textContent = '' };
    if (st.done[b.id]) sels.forEach((s, i) => s.value = b.rows[i].ans);
    sels.forEach(s => s.onchange = check); if (st.done[b.id]) check();
  },
  train(el, b) {
    let pick = null, put = {}; const F = el.querySelector('.fb'), T = el.querySelector('.tst');
    const items = shuffle(b.items.map((x, i) => ({ ...x, i })), 3);
    const draw = () => {
      el.querySelector('.pool').innerHTML = items.filter(x => put[x.i] === undefined).map(x => `<button data-i="${x.i}" class="${pick === x.i ? 'sel' : ''}">${x.s}</button>`).join('') || '<span class="note">علّمت الآلة كل الأمثلة.</span>';
      el.querySelectorAll('.bin').forEach(bn => { const k = +bn.dataset.b; bn.querySelectorAll('span').forEach(s => s.remove()); items.filter(x => put[x.i] === k).forEach(x => { const s = document.createElement('span'); s.textContent = x.s; bn.append(s) }) }) };
    const test = () => { const lab = items.filter(x => put[x.i] !== undefined);
      if (b.classes.some((_, k) => !lab.some(x => put[x.i] === k))) { F.textContent = 'أعطِ الآلة مثالًا واحدًا على الأقل لكل مجموعة.'; return }
      const d = (p, q) => p.f.reduce((s, v, j) => s + (v - q.f[j]) ** 2, 0);
      const res = b.test.map(t => { const nn = lab.reduce((m, x) => d(x, t) < d(m, t) ? x : m); return { t, p: put[nn.i] } });
      const good = res.filter(r => r.p === r.t.c).length;
      T.innerHTML = `<h4>اختبار الآلة بأمثلة جديدة لم ترها من قبل</h4><div class="tr2">${res.map(r => `<div class="${r.p === r.t.c ? 'ok' : 'no'}"><span class="em">${r.t.s}</span>الآلة تقول: <b>${b.classes[r.p]}</b> ${r.p === r.t.c ? '✓' : '✗'}</div>`).join('')}</div><p><b>الدقة: ${Math.round(good / res.length * 100)}%</b> (${good} من ${res.length})</p>`;
      const bad = lab.filter(x => put[x.i] !== x.c).length;
      if (good === res.length && lab.length === items.length && bad) { fb(F, false, `أصابت الآلة هذه المرة، لكن في بياناتك ${bad === 1 ? 'مثالًا واحدًا' : bad + ' أمثلة'} في مجموعة خاطئة، وقد يسبب أخطاء لاحقًا. ابحث عنه وصحّحه.`); return }
      if (good === res.length && lab.length === items.length) { el.classList.add('done'); fb(F, true, b.w || 'دربت الآلة جيدًا فأصابت في كل الأمثلة الجديدة!'); star(b.id) }
      else if (lab.length < items.length) fb(F, false, 'علّم الآلة كل الأمثلة لتتعلم أفضل.');
      else fb(F, false, b.hint || 'أخطأت الآلة لأن بعض الأمثلة وُضعت في مجموعة خاطئة. البيانات الخاطئة تعلّم الآلة خطأً. صحّح وأعد التدريب.') };
    if (st.done[b.id]) items.forEach(x => put[x.i] = x.c);
    el.querySelector('.pool').onclick = e => { const x = e.target.closest('button'); if (!x) return; pick = +x.dataset.i; draw() };
    el.querySelector('.bins').onclick = e => { const bn = e.target.closest('.bin'); if (!bn || pick === null) return; put[pick] = +bn.dataset.b; pick = null; T.innerHTML = ''; F.textContent = ''; draw() };
    el.querySelector('.again').onclick = () => { put = {}; pick = null; T.innerHTML = ''; F.textContent = ''; draw() };
    el.querySelector('.trn').onclick = test;
    draw(); if (st.done[b.id]) test();
  },

});
/* ---------- إضافات الصف الرابع: تتبّع المتغيرات، الإحداثيات، الريموت، المنطق، الثقة، البكسلات ---------- */
const LOGIC = { 'و': (a, b) => a && b, 'أو': (a, b) => a || b, 'و ليس': (a, b) => a && !b, 'ليس… أو': (a, b) => !a || b };
Object.assign(R, {
  trace: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'تتبّع المتغير'}</h3><p>${b.q}</p>
    <div class="trc"><ol class="code">${b.code.map((c, i) => `<li data-l="${i}" style="padding-inline-start:${(c.match(/^ */)[0].length) * 14 + 10}px" class="${/^ *(كرّر|إذا|وإلا|عند)/.test(c) ? 'ctl' : ''}">${c.trim()}</li>`).join('')}</ol>
    <div class="vars"><b>المتغيرات</b>${b.vars.map(v => `<div class="vb"><span>${v}</span><output data-v="${v}">؟</output></div>`).join('')}<p class="note stp">الخطوة 0 من ${b.run.length}</p>
    <div class="cmd"><button class="pri st1">▶ نفّذ خطوة</button><button class="st0">⟲ من البداية</button></div></div></div>
    ${b.ask ? `<p style="margin-top:12px"><b>${b.ask}</b></p><div class="opts">${b.o.map((o, i) => `<button data-i="${i}">${o}</button>`).join('')}</div>` : ''}<div class="fb"></div></div>`,
  xy: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'انقل الكائن'}</h3><p>${b.q}</p>
    <div class="xyw"><svg class="xys" viewBox="-250 -190 500 380" role="img" aria-label="مسرح mBlock بالإحداثيات"></svg>
    <div><p class="note pos" aria-live="polite">حرّك المؤشر فوق المسرح لترى الإحداثيات.</p><div class="rule"><div><b>انتقل إلى</b></div>
    <div>x: <select class="sx" aria-label="x"><option value="">؟</option>${b.xs.map(v => `<option>${v}</option>`).join('')}</select> &nbsp; y: <select class="sy" aria-label="y"><option value="">؟</option>${b.ys.map(v => `<option>${v}</option>`).join('')}</select></div></div>
    <div class="cmd" style="margin-top:10px"><button class="pri go">▶ نفّذ</button></div><p class="tg"></p></div></div><div class="fb"></div></div>`,
  remote: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'قُد الروبوت بالريموت'}</h3><p>${b.q}</p>
    <div class="rmw"><div><div class="grid" style="grid-template-columns:repeat(${b.n},1fr)"></div></div>
    <div><b>1) برمج الأزرار</b><div class="rmap">${b.keys.map((k, i) => `<label><i>${k}</i> عند ضغط الزر <select data-k="${i}"><option value="">اختر…</option>${b.opts.map(o => `<option>${o}</option>`).join('')}</select></label>`).join('')}</div>
    <b>2) استخدم الريموت</b><div class="rpad">${b.keys.map((k, i) => `<button data-p="${i}" aria-label="زر ${k}">${k}</button>`).join('')}</div>
    <p class="note cnt">ضغطات: 0</p><div class="cmd"><button class="rst">⟲ أعد الروبوت</button></div></div></div><div class="fb"></div></div>`,
  logic: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ابنِ الشرط المركّب'}</h3><p>${b.q}</p>
    <div class="lgw"><div class="lgc"><button class="sw" data-s="0" aria-pressed="false">${b.A}: <b>لا</b></button>
    <select class="op" aria-label="العملية المنطقية"><option value="">اختر…</option>${b.ops.map(o => `<option>${o}</option>`).join('')}</select>
    <button class="sw" data-s="1" aria-pressed="false">${b.B}: <b>لا</b></button></div>
    <div class="lamp"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" class="lb"/></svg><span>${b.out}</span></div></div>
    <table class="tt"><thead><tr><th>${b.A}</th><th>${b.B}</th><th>المطلوب</th><th>برنامجك</th></tr></thead><tbody></tbody></table>
    <div class="cmd"><button class="pri chk">افحص كل الحالات</button></div><div class="fb"></div></div>`,
  conf: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'متى يثق الروبوت بالنموذج؟'}</h3><p>${b.q}</p>
    <label class="cfl">الروبوت ينفّذ فقط إذا كانت الثقة ≥ <output class="tv">50</output>%<input type="range" min="0" max="100" step="5" value="50" class="thr" aria-label="حد الثقة"></label>
    <div class="cfr"></div><p class="sum"></p><div class="cmd"><button class="pri chk">اعتمد هذا الحد</button></div><div class="fb"></div></div>`,
  pix: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'من الأرقام إلى الصورة'}</h3><p>${b.q} <span class="note">اضغط على المربع لتلوينه (1 = أسود، 0 = أبيض).</span></p>
    <div class="pxw"><table class="pxn" aria-label="الأرقام">${b.target.map(r => `<tr>${[...r].map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>
    <div class="pxg" style="grid-template-columns:repeat(${b.target[0].length},1fr)">${b.target.map((r, y) => [...r].map((_, x) => `<button data-x="${x}" data-y="${y}" aria-label="مربع ${y + 1}، ${x + 1}"></button>`).join('')).join('')}</div></div>
    <div class="cmd"><button class="clr">امسح</button></div><div class="fb"></div></div>`
});
Object.assign(B, {
  trace(el, b) {
    let k = 0; const F = el.querySelector('.fb');
    const paint = () => { const s = {}; b.run.slice(0, k).forEach(r => Object.assign(s, r[1]));
      el.querySelectorAll('output[data-v]').forEach(o => { const v = s[o.dataset.v]; const old = o.textContent; o.textContent = v === undefined ? '؟' : v; if (old !== o.textContent && k) { o.classList.remove('fl'); void o.offsetWidth; o.classList.add('fl') } });
      el.querySelectorAll('.code li').forEach(li => li.classList.toggle('on', k > 0 && +li.dataset.l === b.run[k - 1][0]));
      el.querySelector('.stp').textContent = `الخطوة ${k} من ${b.run.length}` + (k === b.run.length ? ' · انتهى البرنامج' : '') };
    el.querySelector('.st1').onclick = () => { if (k < b.run.length) { k++; paint() } };
    el.querySelector('.st0').onclick = () => { k = 0; paint() };
    paint();
    const ops = el.querySelector('.opts');
    if (!ops) { el.querySelector('.st1').addEventListener('click', () => { if (k === b.run.length) { el.classList.add('done'); fb(F, true, b.w || 'تتبعت البرنامج حتى النهاية.'); star(b.id) } }); return }
    const done = () => ops.querySelectorAll('button').forEach((x, i) => { x.disabled = true; if (i === b.a) x.classList.add('ok') });
    if (st.done[b.id]) { done(); fb(F, true, b.w) }
    ops.onclick = e => { const x = e.target.closest('button'); if (!x) return; if (+x.dataset.i === b.a) { done(); el.classList.add('done'); fb(F, true, b.w); star(b.id) } else { x.classList.add('no'); x.disabled = true; fb(F, false, b.hint || 'نفّذ البرنامج خطوة خطوة وراقب جدول المتغيرات.') } };
  },
  xy(el, b) {
    const svg = el.querySelector('.xys'), F = el.querySelector('.fb'), sx = el.querySelector('.sx'), sy = el.querySelector('.sy');
    let p = [0, 0], t = st.done[b.id] ? b.targets.length : 0, busy = false;
    const draw = () => { let h = `<rect x="-240" y="-180" width="480" height="360" fill="${b.bg || '#e0f2fe'}" rx="6"/>`;
      for (let x = -200; x <= 200; x += 100) h += `<line x1="${x}" y1="-180" x2="${x}" y2="180" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4 6"/><text x="${x}" y="172" font-size="14" text-anchor="middle" fill="#475569">${x}</text>`;
      for (let y = -100; y <= 100; y += 100) h += `<line x1="-240" y1="${-y}" x2="240" y2="${-y}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4 6"/><text x="-232" y="${-y - 4}" font-size="14" fill="#475569">${y}</text>`;
      h += `<line x1="-240" y1="0" x2="240" y2="0" stroke="#334155" stroke-width="2"/><line x1="0" y1="-180" x2="0" y2="180" stroke="#334155" stroke-width="2"/><text x="226" y="-6" font-size="16" font-weight="800" fill="#334155">x</text><text x="6" y="-164" font-size="16" font-weight="800" fill="#334155">y</text>`;
      b.targets.forEach((g, i) => { if (i < t) h += `<text x="${g[0]}" y="${-g[1] + 8}" text-anchor="middle" font-size="22">✅</text>`; else if (i === t) h += `<g transform="translate(${g[0]},${-g[1]})"><circle r="22" fill="#ffc928" opacity=".5"/><text y="9" text-anchor="middle" font-size="26">${g[2] || '⭐'}</text></g>` });
      h += `<g class="sp" transform="translate(${p[0]},${-p[1]})"><circle r="18" fill="#f59e0b" stroke="#0d1b2a" stroke-width="3"/><circle cx="-6" cy="-4" r="4" fill="#fff"/><circle cx="6" cy="-4" r="4" fill="#fff"/><path d="M-6 6q6 5 12 0" stroke="#0d1b2a" stroke-width="2" fill="none"/></g>`;
      svg.innerHTML = h;
      el.querySelector('.tg').innerHTML = t < b.targets.length ? `الهدف ${t + 1} من ${b.targets.length}: ${b.targets[t][3] || 'أوصل الكائن إلى ' + (b.targets[t][2] || 'النجمة')}` : '<b>وصلت إلى كل الأهداف!</b>' };
    svg.onpointermove = e => { const r = svg.getBoundingClientRect(); const x = Math.round((e.clientX - r.left) / r.width * 500 - 250), y = -Math.round((e.clientY - r.top) / r.height * 380 - 190);
      el.querySelector('.pos').textContent = `المؤشر عند x: ${Math.max(-240, Math.min(240, x))} ، y: ${Math.max(-180, Math.min(180, y))}` };
    draw(); if (st.done[b.id]) fb(F, true, b.w || 'أتقنت الإحداثيات!');
    el.querySelector('.go').onclick = () => { if (busy) return; if (!sx.value || !sy.value) { F.textContent = 'اختر قيمة x وقيمة y.'; return }
      const q = [+sx.value, +sy.value], a = p.slice(); let i = 0; busy = true;
      const step = () => { i++; p = [a[0] + (q[0] - a[0]) * i / 12, a[1] + (q[1] - a[1]) * i / 12]; draw(); if (i < 12) return setTimeout(step, 30); busy = false; p = q;
        if (t >= b.targets.length) return; const g = b.targets[t];
        if (q[0] === g[0] && q[1] === g[1]) { t++; draw(); if (t === b.targets.length) { el.classList.add('done'); fb(F, true, b.w || 'أتقنت الإحداثيات!'); star(b.id) } else fb(F, true, 'وصلت! انظر إلى الهدف التالي.') }
        else fb(F, false, q[0] !== g[0] && q[1] !== g[1] ? 'x و y كلاهما يحتاج تعديلًا.' : q[0] !== g[0] ? 'y صحيح، لكن x يحتاج تعديلًا (x للأفقي: يمين ويسار).' : 'x صحيح، لكن y يحتاج تعديلًا (y للرأسي: أعلى وأسفل).') };
      step() };
  },
  remote(el, b) {
    const g = el.querySelector('.grid'), F = el.querySelector('.fb'), sels = el.querySelectorAll('.rmap select');
    const D = { U: [-1, 0, 0], R: [0, 1, 90], D: [1, 0, 180], L: [0, -1, 270] }, ORD = ['U', 'R', 'D', 'L'];
    let pos, n = 0, won = !!st.done[b.id];
    const wall = (r, c) => (b.walls || []).some(w => w[0] === r && w[1] === c);
    const reset = () => { pos = { r: b.start[0], c: b.start[1], d: b.start[2] || 'U' }; n = 0 };
    const robot = d => `<svg viewBox="0 0 40 40" style="transform:rotate(${D[d][2]}deg)"><rect x="8" y="10" width="24" height="24" rx="6" fill="var(--c)"/><rect x="4" y="12" width="5" height="18" rx="2" fill="#111"/><rect x="31" y="12" width="5" height="18" rx="2" fill="#111"/><circle cx="15" cy="12" r="4" fill="#fff"/><circle cx="25" cy="12" r="4" fill="#fff"/><path d="M20 1l6 7h-12z" fill="#ffc928"/></svg>`;
    const draw = () => { let h = ''; for (let r = 0; r < b.n; r++)for (let c = 0; c < b.n; c++) { const gl = b.goal[0] === r && b.goal[1] === c;
        h += `<div class="${wall(r, c) ? 'w' : gl ? 'g' : ''}">${pos.r === r && pos.c === c ? robot(pos.d) : gl ? `<span style="font-size:22px">${b.goalArt || '⭐'}</span>` : ''}</div>` }
      g.innerHTML = h; el.querySelector('.cnt').textContent = `ضغطات: ${n}` };
    if (won) sels.forEach((s, i) => s.value = b.ans ? b.ans[i] : '');
    reset(); draw(); if (won) fb(F, true, b.w || 'قدت الروبوت بنجاح!');
    el.querySelector('.rst').onclick = () => { reset(); draw(); F.textContent = '' };
    sels.forEach(s => s.onchange = () => { reset(); draw(); F.textContent = '' });
    el.querySelector('.rpad').onclick = e => { const x = e.target.closest('[data-p]'); if (!x) return; const act = sels[+x.dataset.p].value;
      if (!act) { F.textContent = 'هذا الزر لم يُبرمج بعد! اختر له أمرًا أولًا.'; return }
      n++; let mv = null;
      if (/تقدّم/.test(act)) mv = D[pos.d]; else if (/ارجع/.test(act)) mv = D[pos.d].map((v, j) => j < 2 ? -v : v);
      else if (/يمين/.test(act)) pos.d = ORD[(ORD.indexOf(pos.d) + 1) % 4]; else if (/يسار/.test(act)) pos.d = ORD[(ORD.indexOf(pos.d) + 3) % 4];
      if (/جرس|زمّر/.test(act)) F.textContent = '🔔 بيب بيب!'; else F.textContent = '';
      if (/توقّف/.test(act)) F.textContent = 'الروبوت متوقف.';
      if (mv) { const nr = pos.r + mv[0], nc = pos.c + mv[1]; if (nr < 0 || nc < 0 || nr >= b.n || nc >= b.n || wall(nr, nc)) { fb(F, false, 'اصطدام! الطريق مغلق في هذا الاتجاه.'); draw(); return } pos.r = nr; pos.c = nc }
      draw();
      if (pos.r === b.goal[0] && pos.c === b.goal[1]) {
        const ok = !b.ans || [...sels].every((s, i) => s.value === b.ans[i]);
        if (!ok) { fb(F, false, 'وصلت، لكن برمجة بعض الأزرار غير منطقية للسائق. اجعل كل سهم يفعل ما يدل عليه شكله، ثم أعد المحاولة.'); return }
        el.classList.add('done'); fb(F, true, (b.w || 'وصلت إلى الهدف!') + ` (${n} ضغطة)`); star(b.id) } };
  },
  logic(el, b) {
    const F = el.querySelector('.fb'), op = el.querySelector('.op'), sw = [0, 0], cases = [[0, 0], [0, 1], [1, 0], [1, 1]];
    const out = () => op.value ? !!LOGIC[op.value](!!sw[0], !!sw[1]) : null;
    const draw = (full) => { el.querySelectorAll('.sw').forEach((x, i) => { x.querySelector('b').textContent = sw[i] ? 'نعم' : 'لا'; x.setAttribute('aria-pressed', !!sw[i]); x.classList.toggle('on', !!sw[i]) });
      const o = out(); el.querySelector('.lb').setAttribute('fill', o ? '#ffc928' : '#cbd5e1'); el.querySelector('.lamp').classList.toggle('on', !!o);
      el.querySelector('tbody').innerHTML = cases.map(([a, c], i) => { const mine = op.value ? LOGIC[op.value](!!a, !!c) : null; const cur = a === sw[0] && c === sw[1];
        return `<tr class="${cur ? 'cur' : ''}"><td>${a ? 'نعم' : 'لا'}</td><td>${c ? 'نعم' : 'لا'}</td><td>${b.want[i] ? 'يعمل' : 'لا يعمل'}</td><td class="${full && mine !== null ? (mine === !!b.want[i] ? 'ok' : 'no') : ''}">${mine === null ? '—' : mine ? 'يعمل' : 'لا يعمل'}</td></tr>` }).join('') };
    if (st.done[b.id]) op.value = b.ans;
    el.querySelectorAll('.sw').forEach(x => x.onclick = () => { sw[+x.dataset.s] ^= 1; draw() });
    op.onchange = () => { F.textContent = ''; draw() };
    el.querySelector('.chk').onclick = () => { if (!op.value) { F.textContent = 'اختر العملية أولًا.'; return } draw(1);
      const good = cases.every(([a, c], i) => LOGIC[op.value](!!a, !!c) === !!b.want[i]);
      if (good) { el.classList.add('done'); fb(F, true, b.w || 'شرطك صحيح في كل الحالات!'); star(b.id) } else fb(F, false, 'في بعض الحالات (ذات الإطار الأحمر) يتصرف برنامجك بشكل مختلف عن المطلوب.') };
    draw(st.done[b.id]); if (st.done[b.id]) fb(F, true, b.w || 'شرطك صحيح في كل الحالات!');
  },
  conf(el, b) {
    const F = el.querySelector('.fb'), sl = el.querySelector('.thr'); if (st.done[b.id] && b.ans !== undefined) sl.value = b.ans;
    const calc = () => { const t = +sl.value; let good = 0, bad = 0, skip = 0;
      const rows = b.items.map(x => { const act = x.c >= t, ok = x.pred === x.truth; if (act) ok ? good++ : bad++; else skip++;
        return `<div class="cr ${act ? (ok ? 'ok' : 'no') : 'sk'}"><span class="em">${x.s}</span><span>النموذج: <b>${x.pred}</b></span><span class="cb"><i style="width:${x.c}%"></i><em>${x.c}%</em></span><span>${act ? (ok ? '✓ نفّذ أمرًا صحيحًا' : '✗ نفّذ أمرًا خاطئًا') : '… لم يتحرك (غير متأكد)'}</span></div>` }).join('');
      el.querySelector('.tv').textContent = t; el.querySelector('.cfr').innerHTML = rows;
      el.querySelector('.sum').innerHTML = `أوامر صحيحة: <b>${good}</b> · أوامر خاطئة: <b>${bad}</b> · لم يتحرك: <b>${skip}</b>`; return { good, bad } };
    sl.oninput = () => { calc(); F.textContent = '' }; calc(); if (st.done[b.id]) fb(F, true, b.w);
    el.querySelector('.chk').onclick = () => { const { good, bad } = calc();
      if (bad === 0 && good >= b.min) { el.classList.add('done'); fb(F, true, b.w || 'حدّ ثقة مناسب!'); star(b.id) }
      else fb(F, false, bad ? 'الروبوت ما زال ينفّذ أوامر خاطئة. ارفع الحد.' : 'الروبوت لا ينفّذ إلا القليل لأنه حذر جدًا. اخفض الحد قليلًا.') };
  },
  pix(el, b) {
    const F = el.querySelector('.fb'), cells = el.querySelectorAll('.pxg button');
    const chk = () => { const ok = [...cells].every(c => (c.classList.contains('on') ? '1' : '0') === b.target[+c.dataset.y][+c.dataset.x]);
      if (ok) { el.classList.add('done'); fb(F, true, b.w || 'ظهرت الصورة!'); star(b.id) } else F.textContent = '' };
    if (st.done[b.id]) { cells.forEach(c => c.classList.toggle('on', b.target[+c.dataset.y][+c.dataset.x] === '1')); fb(F, true, b.w || 'ظهرت الصورة!') }
    el.querySelector('.pxg').onclick = e => { const c = e.target.closest('button'); if (!c) return; c.classList.toggle('on'); chk() };
    el.querySelector('.clr').onclick = () => { cells.forEach(c => c.classList.remove('on')); F.textContent = '' };
  }
});
/* ---------- إضافات الصف الرابع (الترم الثاني): القلم والكتل الخاصة، القوائم، الرسوم البيانية، المسافة والزاوية، الأوامر الصوتية ---------- */
const opt = (a, sel) => a.map(v => `<option ${String(v) === String(sel) ? 'selected' : ''}>${v}</option>`).join('');
Object.assign(R, {
  pen: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ارسم بالقلم'}</h3><p>${b.q} <span class="note">الخط المتقطع هو الشكل المطلوب. اضغط على أي أمر في البرنامج لحذفه.</span></p>
    <div class="pnw"><svg class="pns" viewBox="-160 -160 320 320" role="img" aria-label="لوحة الرسم"></svg>
    <div><div class="ppal"><div><button class="pb" data-k="F">تقدّم</button><select class="pl" aria-label="عدد الخطوات">${opt(b.lens || [40, 60, 80], (b.lens || [60])[0])}${b.param ? `<option>${b.param}</option>` : ''}</select> خطوة</div>
    <div><button class="pb" data-k="R">↷ استدر يمينًا</button><button class="pb" data-k="L">↶ استدر يسارًا</button><select class="pa" aria-label="الزاوية">${opt(b.angs || [90])}</select> درجة</div>
    ${b.fn ? `<div><button class="pb fnb" data-k="C">استدعِ «${b.fn}»</button>${b.param ? `${b.param}: <select class="pp" aria-label="${b.param}">${opt(b.pvals || b.lens)}</select>` : ''}</div>` : ''}</div>
    ${b.fn ? `<div class="pto" role="group" aria-label="أين تضيف الأوامر؟"><span>أضيف الأوامر إلى:</span><button class="ptg on" data-t="def">تعريف «${b.fn}»</button><button class="ptg" data-t="main">البرنامج الرئيسي</button></div>
    <div class="pbox def"><b>عرّف «${b.fn}»${b.param ? ` (${b.param})` : ''}</b><label class="loopsel">🔁 كرّر <select class="dl">${opt([1, 2, 3, 4, 5, 6], 1)}</select> مرات</label><div class="pls" data-l="def"></div></div>` : ''}
    <div class="pbox main"><b>${b.fn ? 'البرنامج الرئيسي' : 'البرنامج'}: عند الضغط على العلم الأخضر</b>${b.loop ? `<label class="loopsel">🔁 كرّر <select class="ml">${opt([1, 2, 3, 4, 5, 6], 1)}</select> مرات</label>` : ''}<div class="pls" data-l="main"></div></div>
    <div class="cmd"><button class="pri go">▶ ارسم</button><button class="clr">امسح البرنامج</button></div></div></div><div class="fb"></div></div>`,
  lst: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'عدّل القائمة'}</h3><p>${b.q}</p>
    <div class="lsw"><div><div class="lsv"></div><p class="note">المطلوب: <span class="lgoal">${b.goal.map((x, i) => `<i>${i + 1}. ${x}</i>`).join('')}</span></p></div>
    <div class="lsops">${(b.ops || ['add', 'del', 'ins', 'rep']).map(o => ({
      add: `<div><button data-o="add">أضف</button><select class="v" aria-label="العنصر">${opt(b.vals)}</select> إلى «${b.name}»</div>`,
      del: `<div><button data-o="del">احذف العنصر رقم</button><select class="i" aria-label="الرقم"></select> من «${b.name}»</div>`,
      ins: `<div><button data-o="ins">أدرج</button><select class="v" aria-label="العنصر">${opt(b.vals)}</select> في الموضع <select class="i" aria-label="الموضع"></select></div>`,
      rep: `<div><button data-o="rep">استبدل العنصر رقم</button><select class="i" aria-label="الرقم"></select> بـ <select class="v" aria-label="العنصر">${opt(b.vals)}</select></div>`,
      clr: `<div><button data-o="clr">احذف كل عناصر «${b.name}»</button></div>`
    })[o]).join('')}<ol class="lslog" aria-label="الأوامر التي نفذتها"></ol><div class="cmd"><button class="rst">⟲ ابدأ من جديد</button></div></div></div><div class="fb"></div></div>`,
  chart: b => { const mx = Math.max(...b.data) * 1.15, W = 60 * b.data.length + 40;
    return `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اقرأ الرسم البياني'}</h3><p>${b.q}</p>
    <figure class="chw"><svg viewBox="0 0 ${W} 240" role="img" aria-label="رسم بياني بالأعمدة: ${b.labels.map((l, i) => l + ' ' + b.data[i]).join('، ')}">
    ${[0, .25, .5, .75, 1].map(f => `<line x1="30" x2="${W - 6}" y1="${200 - f * 180}" y2="${200 - f * 180}" stroke="var(--line)"/>`).join('')}
    ${b.data.map((v, i) => { const h = v / mx * 180, x = 40 + i * 60; return `<rect x="${x}" y="${200 - h}" width="40" height="${h}" rx="5" fill="${b.color || 'var(--c)'}"/><text x="${x + 20}" y="${194 - h}" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">${v}</text><text x="${x + 20}" y="222" text-anchor="middle" font-size="13" fill="currentColor">${b.labels[i]}</text>` }).join('')}
    </svg>${b.cap ? `<figcaption>${b.cap}</figcaption>` : ''}</figure>
    <div class="rls">${b.rows.map((r, i) => `<div class="rr"><div class="rt">${r.s}</div><select data-s="${i}" aria-label="${r.s.replace(/<[^>]+>/g, '').replace(/"/g, '')}"><option value="">اختر…</option>${opt(r.o || b.opts)}</select></div>`).join('')}</div><div class="fb"></div></div>` },
  drive: b => { const turn = b.mode === 'turn', u = turn ? 'درجة' : 'سم';
    return `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || (turn ? 'انعطف بدقة' : 'أوصل الروبوت بدقة')}</h3><p>${b.q}</p>
    <div class="dvw"><svg class="dvs" viewBox="${turn ? '-130 -130 260 260' : '0 0 520 170'}" role="img" aria-label="${turn ? 'منقلة' : 'مسار بمسطرة'}"></svg>
    <div><div class="cal"><b>قياساتنا</b>${b.speeds.map(s => `<span>بسرعة ${s}% ← ${b.cal[s]} ${u} في الثانية</span>`).join('')}</div>
    <div class="rule"><div><b>${turn ? 'استدر يمينًا' : 'تقدّم'}</b> بسرعة <select class="ds" aria-label="السرعة">${opt(b.speeds)}</select>% لمدة <select class="dt" aria-label="الزمن"><option value="">؟</option>${opt(b.times)}</select> ثانية</div>
    <p class="rd">${turn ? 'الزاوية' : 'المسافة'} = ${turn ? 'سرعة الدوران' : 'السرعة'} × الزمن = <b class="calc">—</b> ${u}</p></div>
    <div class="cmd"><button class="pri go">▶ نفّذ</button><button class="rst">⟲ أعد الروبوت</button></div><p class="tg"></p></div></div><div class="fb"></div></div>` },
  voice: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج الأوامر الصوتية'}</h3><p>${b.q} <span class="note">يفحص البرنامج القواعد من الأعلى إلى الأسفل وينفّذ أول قاعدة تتحقق.</span></p>
    <div class="vcw"><div class="vrules">${Array.from({ length: b.n }, (_, i) => `<div><b>${i ? 'وإلا إذا' : 'إذا'}</b> كان النص المسموع يحتوي على <select class="vw" data-r="${i}" aria-label="الكلمة ${i + 1}"><option value="">اختر…</option>${opt(b.words)}</select> فإن <select class="va" data-r="${i}" aria-label="الأمر ${i + 1}"><option value="">اختر…</option>${opt(b.acts)}</select></div>`).join('')}
    <div><b>وإلا</b> <select class="ve" aria-label="الأمر عندما لا تتحقق أي قاعدة"><option value="">اختر…</option>${opt(b.acts)}</select></div></div>
    <div class="cmd"><button class="pri go">🎤 اختبر الجمل</button></div><div class="vtests"></div></div><div class="fb"></div></div>`
});
Object.assign(B, {
  pen(el, b) {
    const svg = el.querySelector('.pns'), F = el.querySelector('.fb'); let to = b.fn ? 'def' : 'main', busy = false;
    const P = { def: (b.def0 || []).slice(), main: (b.main0 || []).slice() };
    const lab = c => c.k === 'F' ? `تقدّم ${c.v}` : c.k === 'R' ? `↷ ${c.v}°` : c.k === 'L' ? `↶ ${c.v}°` : `«${b.fn}»${b.param ? ' ' + c.v : ''}`;
    const list = () => el.querySelectorAll('.pls').forEach(l => { const a = P[l.dataset.l]; l.innerHTML = a.map((c, i) => `<span data-i="${i}" class="k${c.k}">${lab(c)}</span>`).join('') || '<em class="note">فارغ</em>' });
    const expand = (D, M, dl, ml) => { const out = []; let err = '';
      for (let r = 0; r < ml; r++) M.forEach(c => { if (c.k === 'C') { for (let j = 0; j < dl; j++) D.forEach(d => out.push(d.k === 'F' && d.v === b.param ? { k: 'F', v: +c.v } : d)) } else { if (c.k === 'F' && c.v === b.param) err = `«${b.param}» يُستخدم داخل تعريف الكتلة فقط.`; out.push(c) } });
      return { out, err } };
    const walk = cmds => { let x = 0, y = 0, h = 0; const seg = [];
      cmds.forEach(c => { if (c.k === 'R') h += +c.v; else if (c.k === 'L') h -= +c.v; else if (c.k === 'F') { const r = h * Math.PI / 180, nx = x + Math.sin(r) * c.v, ny = y - Math.cos(r) * c.v; seg.push([x, y, nx, ny]); x = nx; y = ny } });
      return { seg, x, y, h } };
    const key = s => { const p = [[s[0], s[1]], [s[2], s[3]]].map(q => q.map(v => Math.round(v) + 0).join(',')).sort(); return p.join('|') };
    const T = walk(b.target);
    const tset = new Set(T.seg.filter(s => Math.hypot(s[2] - s[0], s[3] - s[1]) > .5).map(key));
    const sc = (() => { const all = T.seg.flat(); const m = Math.max(60, ...all.map(Math.abs)); return Math.min(1.6, 130 / m) })();
    const pth = (segs, cls) => segs.map(s => `<line x1="${s[0] * sc}" y1="${s[1] * sc}" x2="${s[2] * sc}" y2="${s[3] * sc}" class="${cls}"/>`).join('');
    const bot = (x, y, h) => `<g transform="translate(${x * sc},${y * sc}) rotate(${h})"><path d="M0-13l10 18H-10z" fill="var(--c)" stroke="#fff" stroke-width="2"/><circle r="3" fill="#ffc928"/></g>`;
    const draw = (segs = [], x = 0, y = 0, h = 0) => { svg.innerHTML = `<rect x="-160" y="-160" width="320" height="320" fill="#fffdf5"/>${pth(T.seg, 'tgt')}${pth(segs, 'ink')}${bot(x, y, h)}` };
    draw(st.done[b.id] ? T.seg : []); list(); if (st.done[b.id]) fb(F, true, b.w || 'رسمت الشكل المطلوب!');
    el.querySelectorAll('.ptg').forEach(t => t.onclick = () => { to = t.dataset.t; el.querySelectorAll('.ptg').forEach(x => x.classList.toggle('on', x === t)); el.querySelector('.fnb').disabled = to === 'def' });
    if (b.fn) el.querySelector('.fnb').disabled = true;
    el.querySelector('.ppal').onclick = e => { const x = e.target.closest('.pb'); if (!x || busy) return; const k = x.dataset.k;
      if (P[to].length >= 12) { F.textContent = 'وصلت للحد الأقصى من الأوامر.'; return }
      const v = k === 'F' ? el.querySelector('.pl').value : k === 'C' ? (b.param ? el.querySelector('.pp').value : '') : el.querySelector('.pa').value;
      P[to].push({ k, v: k !== 'C' && v !== b.param ? +v : v }); list(); F.textContent = '' };
    el.querySelectorAll('.pls').forEach(l => l.onclick = e => { const s = e.target.closest('[data-i]'); if (!s || busy) return; P[l.dataset.l].splice(+s.dataset.i, 1); list() });
    el.querySelector('.clr').onclick = () => { if (busy) return; P.def = []; P.main = []; list(); draw(); F.textContent = '' };
    el.querySelector('.go').onclick = () => { if (busy) return;
      if (!P.main.length) { F.textContent = 'البرنامج الرئيسي فارغ.'; return }
      const dl = b.fn ? +el.querySelector('.dl').value : 1, ml = b.loop ? +el.querySelector('.ml').value : 1;
      const { out, err } = expand(P.def, P.main, dl, ml); if (err) { fb(F, false, err); return }
      const W = walk(out); let i = 0; busy = true; F.textContent = '';
      const tick = () => { const part = walk(out.slice(0, i)); draw(part.seg, part.x, part.y, part.h);
        if (i++ < out.length) return setTimeout(tick, Math.max(40, Math.min(220, 2400 / out.length)));
        busy = false; const mine = new Set(W.seg.filter(s => Math.hypot(s[2] - s[0], s[3] - s[1]) > .5).map(key));
        const same = mine.size === tset.size && [...mine].every(k => tset.has(k));
        if (!same) { fb(F, false, [...tset].every(k => mine.has(k)) ? 'رسمت الشكل، لكن معه خطوطًا زائدة.' : 'الرسم لا يطابق الشكل المطلوب. راقب الأطوال والزوايا واتجاه الدوران.'); return }
        if (b.needFn && !P.main.some(c => c.k === 'C')) { fb(F, false, `الشكل صحيح! لكن المهمة أن تستخدم الكتلة الخاصة «${b.fn}» في البرنامج الرئيسي.`); return }
        if (b.maxMain && P.main.length > b.maxMain) { fb(F, false, `الشكل صحيح، لكن البرنامج الرئيسي فيه ${P.main.length} أوامر. اختصره إلى ${b.maxMain} أو أقل باستخدام «كرّر»${b.fn ? ' والكتلة الخاصة' : ''}.`); return }
        if (b.maxDef && P.def.length > b.maxDef) { fb(F, false, `الشكل صحيح، لكن التعريف طويل. اختصره إلى ${b.maxDef} أوامر باستخدام «كرّر».`); return }
        el.classList.add('done'); fb(F, true, b.w || 'رسمت الشكل المطلوب!'); star(b.id) };
      tick() };
  },
  lst(el, b) {
    const F = el.querySelector('.fb'), log = el.querySelector('.lslog'); let L2 = b.start.slice(), won = !!st.done[b.id];
    const eq = () => L2.length === b.goal.length && L2.every((x, i) => x === b.goal[i]);
    const draw = () => { el.querySelector('.lsv').innerHTML = `<div class="lsh">${b.name}</div><ol>${L2.map(x => `<li>${x}</li>`).join('') || '<li class="emp">(فارغة)</li>'}</ol><div class="lsh">الطول: ${L2.length}</div>`;
      el.querySelectorAll('select.i').forEach(s => { const v = s.value; const n = s.closest('div').querySelector('[data-o]').dataset.o === 'ins' ? L2.length + 1 : L2.length; s.innerHTML = Array.from({ length: n }, (_, i) => `<option ${String(i + 1) === v ? 'selected' : ''}>${i + 1}</option>`).join('') }) };
    if (won) { L2 = b.goal.slice(); fb(F, true, b.w || 'القائمة كما هو مطلوب!') }
    draw();
    el.querySelector('.lsops').onclick = e => { const x = e.target.closest('[data-o]'); if (!x) return; const row = x.closest('div'), o = x.dataset.o;
      const v = row.querySelector('.v')?.value, i = +(row.querySelector('.i')?.value || 0);
      if (o !== 'add' && o !== 'clr' && !i) { F.textContent = 'القائمة فارغة: لا يوجد عنصر بهذا الرقم.'; return }
      if (o === 'add') L2.push(v); if (o === 'del') L2.splice(i - 1, 1); if (o === 'ins') L2.splice(i - 1, 0, v); if (o === 'rep') L2[i - 1] = v; if (o === 'clr') L2 = [];
      log.insertAdjacentHTML('beforeend', `<li>${{ add: `أضف ${v}`, del: `احذف العنصر ${i}`, ins: `أدرج ${v} في الموضع ${i}`, rep: `استبدل العنصر ${i} بـ ${v}`, clr: 'احذف الكل' }[o]}</li>`);
      draw();
      if (eq()) { if (b.max && log.children.length > b.max) { fb(F, false, `وصلت إلى القائمة المطلوبة في ${log.children.length} أوامر. هل تستطيع في ${b.max} فقط؟ اضغط «ابدأ من جديد».`); return }
        el.classList.add('done'); fb(F, true, b.w || 'القائمة كما هو مطلوب!'); star(b.id) } else F.textContent = '' };
    el.querySelector('.rst').onclick = () => { L2 = b.start.slice(); log.innerHTML = ''; F.textContent = ''; draw() };
  },
  chart(el, b) {
    const F = el.querySelector('.fb'), sels = el.querySelectorAll('select[data-s]');
    const chk = () => { let all = true; sels.forEach(s => { const r = b.rows[+s.dataset.s]; s.classList.remove('ok', 'no'); if (!s.value) { all = false; return } if (s.value === String(r.ans)) s.classList.add('ok'); else { s.classList.add('no'); all = false } });
      if (all) { el.classList.add('done'); fb(F, true, b.w || 'قرأت البيانات قراءة صحيحة!'); star(b.id) } else if ([...sels].every(s => s.value)) fb(F, false, 'بعض الإجابات (ذات الإطار الأحمر) تحتاج مراجعة. انظر إلى طول الأعمدة.'); else F.textContent = '' };
    if (st.done[b.id]) sels.forEach(s => s.value = String(b.rows[+s.dataset.s].ans));
    sels.forEach(s => s.onchange = chk); if (st.done[b.id]) chk();
  },
  drive(el, b) {
    const svg = el.querySelector('.dvs'), F = el.querySelector('.fb'), ds = el.querySelector('.ds'), dt = el.querySelector('.dt'), turn = b.mode === 'turn';
    let pos = 0, t = st.done[b.id] ? b.targets.length : 0, busy = false;
    const calc = () => { const v = dt.value ? b.cal[ds.value] * +dt.value : null; el.querySelector('.calc').textContent = v === null ? '—' : Math.round(v * 10) / 10; return v };
    const draw = () => { let h = '';
      if (turn) { h += `<circle r="110" fill="#fffdf5" stroke="var(--line)" stroke-width="3"/>`;
        for (let a = 0; a < 360; a += 15) { const r = a * Math.PI / 180, l = a % 45 ? 100 : 90; h += `<line x1="${Math.sin(r) * l}" y1="${-Math.cos(r) * l}" x2="${Math.sin(r) * 110}" y2="${-Math.cos(r) * 110}" stroke="#94a3b8" stroke-width="${a % 90 ? 1.5 : 3}"/>`; if (!(a % 90)) h += `<text x="${Math.sin(r) * 76}" y="${-Math.cos(r) * 76 + 6}" text-anchor="middle" font-size="15" font-weight="800" fill="#475569">${a}°</text>` }
        if (t < b.targets.length) { const r = b.targets[t].d * Math.PI / 180; h += `<line x1="0" y1="0" x2="${Math.sin(r) * 108}" y2="${-Math.cos(r) * 108}" stroke="#ffc928" stroke-width="10" stroke-linecap="round" opacity=".8"/>` }
        h += `<g transform="rotate(${pos})"><rect x="-26" y="-22" width="52" height="46" rx="10" fill="var(--c)"/><rect x="-32" y="-16" width="8" height="34" rx="3" fill="#111"/><rect x="24" y="-16" width="8" height="34" rx="3" fill="#111"/><path d="M0-48l10 16h-20z" fill="#e11d48"/><line x1="0" y1="-22" x2="0" y2="-34" stroke="#e11d48" stroke-width="4"/></g>` }
      else { const L = b.len || 120, k = 440 / L, x0 = 56;
        h += `<rect x="0" y="60" width="520" height="56" fill="#e2e8f0" rx="8"/>`;
        for (let c = 0; c <= L; c += 10) h += `<line x1="${x0 + c * k}" y1="116" x2="${x0 + c * k}" y2="${c % 50 ? 126 : 134}" stroke="#475569" stroke-width="2"/>${c % 20 ? '' : `<text x="${x0 + c * k}" y="152" text-anchor="middle" font-size="14" fill="currentColor">${c}</text>`}`;
        b.targets.forEach((g, i) => h += `<g transform="translate(${x0 + g.d * k},30)" opacity="${i < t ? .45 : 1}"><rect x="-16" y="0" width="32" height="26" fill="${g.c || '#7c3aed'}"/><path d="M-20 2L0-16 20 2z" fill="#ffc928"/><text y="20" text-anchor="middle" font-size="14" fill="#fff" font-weight="800">${i < t ? '✓' : i + 1}</text></g><line x1="${x0 + g.d * k}" y1="58" x2="${x0 + g.d * k}" y2="116" stroke="${g.c || '#7c3aed'}" stroke-width="3" stroke-dasharray="5 4"/>`);
        h += `<g transform="translate(${x0 + pos * k},88)"><rect x="-36" y="-20" width="36" height="40" rx="8" fill="var(--c)"/><circle cx="-24" cy="20" r="7" fill="#111"/><circle cx="-8" cy="20" r="7" fill="#111"/><line x1="0" y1="-26" x2="0" y2="26" stroke="#e11d48" stroke-width="3"/></g>` }
      svg.innerHTML = h;
      el.querySelector('.tg').innerHTML = t < b.targets.length ? `المهمة ${t + 1} من ${b.targets.length}: ${b.targets[t].s}` : '<b>أنجزت كل المهام!</b>' };
    draw(); if (st.done[b.id]) fb(F, true, b.w || 'حركة دقيقة!');
    ds.onchange = dt.onchange = () => { calc(); F.textContent = '' };
    el.querySelector('.rst').onclick = () => { if (busy) return; pos = 0; draw(); F.textContent = '' };
    el.querySelector('.go').onclick = () => { if (busy) return; const v = calc(); if (v === null) { F.textContent = 'اختر الزمن أولًا.'; return }
      const g = t < b.targets.length ? b.targets[t] : null, from = turn ? 0 : pos, to = from + v; let i = 0; busy = true;
      if (turn) pos = 0;
      const step = () => { i++; pos = from + (to - from) * i / 20; draw(); if (i < 20) return setTimeout(step, 40); busy = false; pos = to; if (!g) return;
        const goal = turn ? g.d : g.d;
        if (Math.abs(to - goal) < .01) { t++; if (turn) pos = 0; draw(); if (t === b.targets.length) { el.classList.add('done'); fb(F, true, b.w || 'حركة دقيقة!'); star(b.id) } else fb(F, true, 'بالضبط! انظر إلى المهمة التالية.') }
        else { fb(F, false, (to > goal ? `تجاوز الهدف بمقدار ${Math.round((to - goal) * 10) / 10}` : `توقف قبل الهدف بمقدار ${Math.round((goal - to) * 10) / 10}`) + (turn ? ' درجة.' : ' سم. اضغط «أعد الروبوت» وجرّب.')); if (turn) setTimeout(() => { if (!busy) { pos = 0; draw() } }, 1200) } };
      step() };
  },
  voice(el, b) {
    const F = el.querySelector('.fb'), out = el.querySelector('.vtests');
    const run = () => { const rules = [...el.querySelectorAll('.vw')].map((w, i) => [w.value, el.querySelectorAll('.va')[i].value]), els = el.querySelector('.ve').value;
      let good = 0; out.innerHTML = b.tests.map(x => { const m = rules.find(r => r[0] && x.say.includes(r[0])); const act = m ? m[1] || '—' : els || '—'; const ok = act === x.want; if (ok) good++;
        return `<div class="${ok ? 'ok' : 'no'}"><span class="em">🗣️</span><span>«${x.say}»</span><span>← <b>${act}</b></span><span>${ok ? '✓' : '✗ المطلوب: ' + x.want}</span></div>` }).join('');
      return good === b.tests.length };
    if (st.done[b.id] && b.ans) { el.querySelectorAll('.vw').forEach((s, i) => s.value = b.ans[i]?.[0] || ''); el.querySelectorAll('.va').forEach((s, i) => s.value = b.ans[i]?.[1] || ''); el.querySelector('.ve').value = b.ansElse || ''; run(); fb(F, true, b.w || 'الروبوت يفهم كل الجمل!') }
    el.querySelectorAll('select').forEach(s => s.onchange = () => { F.textContent = ''; out.innerHTML = '' });
    el.querySelector('.go').onclick = () => { if (run()) { el.classList.add('done'); fb(F, true, b.w || 'الروبوت يفهم كل الجمل!'); star(b.id) } else fb(F, false, b.hint || 'بعض الجمل نُفّذ لها أمر غير مطلوب. راجع الكلمات وترتيب القواعد.') };
  }
});
/* ===== إضافات الصف الخامس - الترم الأول: pctl fsm bits relay tree knn ===== */
Object.assign(R, {
  pctl: b => { const p = b.mode === 'p';
    return `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || (p ? 'اضبط التحكم التناسبي' : 'جرّب التحكم تشغيل/إيقاف')}</h3><p>${b.q}</p>
    <div class="pcw"><div><svg class="pcs" viewBox="0 0 520 110" role="img" aria-label="الروبوت والجدار"></svg><svg class="pcg" viewBox="0 0 520 200" role="img" aria-label="رسم المسافة مع الزمن"></svg></div>
    <div><div class="rule">${p ? `<div><b>كرّر دائمًا</b></div><div>الخطأ = المسافة − ${b.target}</div><div>السرعة = الخطأ × <select class="pk" aria-label="المعامل"><option value="">؟</option>${opt(b.ks)}</select></div><div>تحرّك بالسرعة (موجبة = للأمام، سالبة = للخلف)</div>`
      : `<div><b>كرّر دائمًا</b></div><div><b>إذا</b> المسافة أكبر من ${b.target} <b>فإن</b> تقدّم بسرعة <select class="pk" aria-label="السرعة"><option value="">؟</option>${opt(b.ks)}</select>%</div><div><b>وإلا</b> ${b.stop ? 'توقف' : 'ارجع للخلف بالسرعة نفسها'}</div>`}
    <p class="rd">المسافة: <b class="pv">${b.start}</b> سم · السرعة: <b class="ps">0</b>%</p></div>
    <p class="note">${b.goal || `الهدف: يقف الروبوت عند ${b.target} سم تقريبًا (± ${b.tol || 2}) خلال ${(b.N || 80) / 10} ثوانٍ، ولا يعبر الشريط الأصفر.`}</p>
    <div class="cmd"><button class="pri go">▶ شغّل</button></div><ol class="pclog" aria-label="تجاربي"></ol></div></div><div class="fb"></div></div>` },
  fsm: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'أكمل آلة الحالات'}</h3><p>${b.q}</p>
    <div class="fsw"><div><div class="fsd"></div><p class="fsa"></p><div class="cmd fse">${b.events.map((e, i) => `<button data-e="${i}">⚡ ${e}</button>`).join('')}<button class="rst">⟲ ابدأ من «${b.states[0].n}»</button></div><ol class="fslog" aria-label="ما حدث"></ol></div>
    <div><table class="fst"><thead><tr><th>الحالة الآن</th><th>إذا حدث</th><th>تنتقل إلى</th></tr></thead><tbody>${b.rows.map((r, i) => `<tr><td><span class="fsn" style="background:${b.states[r.s].c}">${b.states[r.s].n}</span></td><td>${b.events[r.e]}</td><td>${r.fixed ? `<span class="fsn" style="background:${b.states[r.ans].c}">${b.states[r.ans].n}</span>` : `<select data-r="${i}" aria-label="الحالة التالية"><option value="">اختر…</option>${b.states.map((s, k) => `<option value="${k}">${s.n}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table>
    <p class="note">الأحداث غير المذكورة في الجدول لا تغيّر الحالة.</p><div class="cmd"><button class="pri chk">✓ تحقّق من الجدول</button></div></div></div><div class="fb"></div></div>`,
  bits: b => { const n = b.n + (b.parity ? 1 : 0);
    return `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'شغّل المصابيح الثنائية'}</h3><p>${b.q} <span class="note">اضغط على المصباح ليصبح 1 (مضاء) أو 0 (مطفأ).</span></p>
    <div class="bw"><div class="bl">${Array.from({ length: n }, (_, i) => { const par = b.parity && i === 0, pv = 2 ** (n - 1 - i - 0);
      return `<button class="bt" data-i="${i}" aria-pressed="false"><small>${par ? 'التحقق' : 2 ** (b.n - 1 - (i - (b.parity ? 1 : 0)))}</small><span>0</span></button>` }).join('')}</div>
    <p class="rd">${b.parity ? 'عدد الآحاد: <b class="b1">0</b> · ' : ''}القيمة: <b class="bv">0</b>${b.table ? ' · الحرف: <b class="bc">—</b>' : ''}</p>
    ${b.table ? `<div class="btab">${Object.entries(b.table).map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join('')}</div>` : ''}
    <p class="tg"></p></div><div class="fb"></div></div>` },
  relay: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'روبوت يرسل وروبوت يستقبل'}</h3><p>${b.q}</p>
    <div class="rlw"><div class="rlb"><h4>🤖 المُرسِل (أ): الأمر ← الرقم</h4>${b.acts.map((a, i) => `<div>${a} ← أرسل <select class="ra-s" data-i="${i}" aria-label="رقم ${a}"><option value="">؟</option>${opt(b.codes)}</select></div>`).join('')}</div>
    <div class="rlb"><h4>🤖 المستقبِل (ب): الرقم ← الأمر</h4>${b.codes.map((c, i) => `<div>إذا وصل ${c} ← <select class="ra-r" data-c="${c}" aria-label="أمر الرقم ${c}"><option value="">لا شيء</option>${opt(b.acts)}</select></div>`).join('')}</div></div>
    ${b.noise !== undefined ? `<label class="rlk"><input type="checkbox" class="ack"> المُرسِل ينتظر رسالة «وصلت ✓» من (ب)، ويعيد الإرسال إذا لم تصل خلال ثانية</label>` : ''}
    <div class="cmd"><button class="pri go">📡 أرسل الرسائل: ${b.send.join('، ')}</button></div><div class="rlout"></div><div class="fb"></div></div>`,
  tree: b => { const qo = `<optgroup label="سؤال">${b.qs.map((q, i) => `<option value="q${i}">${q.s}</option>`).join('')}</optgroup>`, lo = `<optgroup label="قرار">${b.labels.map((l, i) => `<option value="l${i}">${l}</option>`).join('')}</optgroup>`;
    const node = (path, depth) => `<div class="tn" data-p="${path}"><select data-p="${path}" aria-label="العقدة"><option value="">اختر…</option>${depth < (b.depth || 2) ? qo : ''}${depth ? lo : ''}</select>${depth < (b.depth || 2) ? `<div class="tk"><div><i>نعم</i>${node(path + 'y', depth + 1)}</div><div><i>لا</i>${node(path + 'n', depth + 1)}</div></div>` : ''}</div>`;
    return `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ابنِ شجرة القرار'}</h3><p>${b.q} <span class="note">في كل مربع اختر سؤالًا (فتتفرّع منه «نعم» و«لا») أو قرارًا نهائيًا.</span></p>
    <div class="trw"><div class="trt">${node('r', 0)}</div><div><table class="trd"><thead><tr><th>المثال</th>${b.cols.map(c => `<th>${c[1]}</th>`).join('')}<th>الصحيح</th><th>قرار الشجرة</th></tr></thead><tbody></tbody></table><p class="rd">الدقة على بيانات التدريب: <b class="tacc">—</b></p>${b.test ? `<div class="trx"></div>` : ''}</div></div><div class="fb"></div></div>` },
  knn: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'صنّف بأقرب الجيران'}</h3><p>${b.q}</p>
    <div class="knw"><svg class="kns" viewBox="0 0 340 300" role="img" aria-label="رسم النقاط"></svg>
    <div><p class="kleg">${b.classes.map(c => `<span><i style="background:${c.c}"></i>${c.n}</span>`).join('')}<span><i class="qq">؟</i>مثال جديد</span></p>
    <p>عدد الجيران k = <b>${b.k}</b></p>
    ${b.qs.map((p, i) => `<div class="kq"><button class="kshow" data-i="${i}">👁 جيران ${['أ', 'ب', 'ج', 'د', 'هـ'][i]}</button> المثال ${['أ', 'ب', 'ج', 'د', 'هـ'][i]} هو <select data-i="${i}" aria-label="صنف المثال"><option value="">اختر…</option>${b.classes.map((c, k) => `<option value="${k}">${c.n}</option>`).join('')}</select></div>`).join('')}</div></div><div class="fb"></div></div>`
});
Object.assign(B, {
  pctl(el, b) {
    const F = el.querySelector('.fb'), pk = el.querySelector('.pk'), S = el.querySelector('.pcs'), G = el.querySelector('.pcg'), N = b.N || 80, tol = b.tol || 2, amp = b.amp || 1, M = b.max || 100, p = b.mode === 'p';
    let busy = false;
    const X = d => 500 - d / M * 460, gx = i => 40 + i / N * 470, gy = d => 180 - d / M * 165;
    const scene = (d, s) => { S.innerHTML = `<rect x="502" y="6" width="14" height="96" fill="#94a3b8"/><line x1="${X(b.target)}" y1="6" x2="${X(b.target)}" y2="102" stroke="#ffc928" stroke-width="5" stroke-dasharray="6 5"/><text x="${X(b.target)}" y="20" text-anchor="middle" font-size="13" font-weight="800" fill="#b45309">${b.target} سم</text>
      <rect x="0" y="84" width="502" height="6" fill="#cbd5e1"/><g transform="translate(${X(d)},60)"><rect x="-64" y="-20" width="60" height="38" rx="8" fill="var(--c)"/><circle cx="-50" cy="20" r="7" fill="#111"/><circle cx="-18" cy="20" r="7" fill="#111"/><rect x="-6" y="-12" width="8" height="8" rx="2" fill="#e2e8f0"/><rect x="-6" y="2" width="8" height="8" rx="2" fill="#e2e8f0"/>${s ? `<path d="${s > 0 ? 'M6 -2l10 6-10 6z' : 'M-74 -2l-10 6 10 6z'}" fill="#16a34a"/>` : ''}</g>`;
      el.querySelector('.pv').textContent = Math.round(d * 10) / 10; el.querySelector('.ps').textContent = Math.round(s) };
    const grid = () => { let h = `<rect x="40" y="${gy(b.target + tol)}" width="470" height="${gy(b.target - tol) - gy(b.target + tol)}" fill="#ffc928" opacity=".35"/><line x1="40" x2="510" y1="${gy(b.target)}" y2="${gy(b.target)}" stroke="#b45309" stroke-dasharray="6 5"/><line x1="40" y1="180" x2="510" y2="180" stroke="currentColor"/><line x1="40" y1="10" x2="40" y2="180" stroke="currentColor"/>`;
      for (let d = 0; d <= M; d += 20) h += `<text x="34" y="${gy(d) + 4}" text-anchor="end" font-size="11" fill="currentColor">${d}</text>`;
      for (let t = 0; t <= N / 10; t += 2) h += `<text x="${gx(t * 10)}" y="196" text-anchor="middle" font-size="11" fill="currentColor">${t}ث</text>`; return h };
    const sim = k => { let d = b.start, v = 0; const h = [d, d, d], out = []; for (let i = 0; i < N; i++) { const r = h[h.length - 3]; let s = p ? (r - b.target) * k : (r > b.target ? k : (b.stop ? 0 : -k)); s = Math.max(-100, Math.min(100, s)); v += (s * .4 - v) * .25; d -= v * .1; h.push(d); out.push([d, s]); if (d < 2) { out.crash = 1; break } } return out };
    const judge = o => { if (o.crash) return [0, 'اصطدم الروبوت بالجدار! السرعة كبيرة جدًا.']; const ds = o.map(x => x[0]), mn = Math.min(...ds), fin = ds[ds.length - 1];
      let cr = 0; for (let i = 1; i < ds.length; i++) if ((ds[i - 1] - b.target) * (ds[i] - b.target) < 0) cr++;
      if (mn < b.target - tol) return [0, cr >= 3 ? `الروبوت يتأرجح: عبر الهدف ${cr} مرات ذهابًا وإيابًا، ووصل إلى ${Math.round(mn)} سم.` : `تجاوز الهدف ووصل إلى ${Math.round(mn)} سم.`];
      if (Math.abs(fin - b.target) > tol) return [0, `بطيء جدًا: بعد ${N / 10} ثوانٍ ما زال على بعد ${Math.round(fin)} سم.`];
      return [1, `وصل واستقر عند ${Math.round(fin)} سم تقريبًا.`] };
    scene(b.start, 0); G.innerHTML = grid();
    if (st.done[b.id] && b.ans !== undefined) { pk.value = String(b.ans); const o = sim(b.ans); G.innerHTML = grid() + `<polyline points="${o.map((x, i) => gx(i + 1) + ',' + gy(x[0])).join(' ')}" fill="none" stroke="var(--c)" stroke-width="3"/>`; fb(F, true, b.w || '') }
    el.querySelector('.go').onclick = () => { if (busy) return; if (!pk.value) { F.textContent = p ? 'اختر المعامل أولًا.' : 'اختر السرعة أولًا.'; return }
      const k = +pk.value, o = sim(k), [ok, msg] = judge(o); let i = 0; busy = true; F.textContent = '';
      const step = () => { i = Math.min(o.length, i + 2); scene(o[i - 1][0], o[i - 1][1]); G.innerHTML = grid() + `<polyline points="${o.slice(0, i).map((x, j) => gx(j + 1) + ',' + gy(x[0])).join(' ')}" fill="none" stroke="var(--c)" stroke-width="3"/>`;
        if (i < o.length) return setTimeout(step, 30); busy = false;
        el.querySelector('.pclog').insertAdjacentHTML('beforeend', `<li>${p ? 'المعامل' : 'السرعة'} ${k}: ${msg}</li>`);
        if (ok) { el.classList.add('done'); fb(F, true, msg + ' ' + (b.w || '')); star(b.id) } else fb(F, false, msg + ' جرّب رقمًا آخر.') };
      step() };
  },
  fsm(el, b) {
    const F = el.querySelector('.fb'), sels = el.querySelectorAll('select[data-r]'); let cur = 0;
    const next = (s, e) => { const i = b.rows.findIndex(r => r.s === s && r.e === e); if (i < 0) return s; const r = b.rows[i]; if (r.fixed) return r.ans; const v = el.querySelector(`select[data-r="${i}"]`).value; return v === '' ? null : +v };
    const draw = () => { el.querySelector('.fsd').innerHTML = b.states.map((s, i) => `<span class="fsn ${i === cur ? 'on' : ''}" style="background:${s.c}">${s.n}</span>`).join('<i>·</i>'); el.querySelector('.fsa').innerHTML = `<b>الحالة الآن: ${b.states[cur].n}</b> ← ${b.states[cur].a}` };
    draw();
    el.querySelector('.fse').onclick = e => { const x = e.target.closest('[data-e]'); if (!x) return; const ev = +x.dataset.e, n = next(cur, ev), log = el.querySelector('.fslog');
      if (n === null) { log.insertAdjacentHTML('beforeend', `<li>${b.events[ev]}: لم تختر الحالة التالية في الجدول بعد.</li>`); return }
      log.insertAdjacentHTML('beforeend', `<li>${b.states[cur].n} + ${b.events[ev]} ← ${b.states[n].n}</li>`); if (log.children.length > 6) log.firstElementChild.remove(); cur = n; draw() };
    el.querySelector('.rst').onclick = () => { cur = 0; el.querySelector('.fslog').innerHTML = ''; draw() };
    const chk = () => { let all = true; sels.forEach(s => { const r = b.rows[+s.dataset.r]; s.classList.remove('ok', 'no'); if (s.value === String(r.ans)) s.classList.add('ok'); else { all = false; if (s.value) s.classList.add('no') } }); return all };
    if (st.done[b.id]) { sels.forEach(s => s.value = String(b.rows[+s.dataset.r].ans)); chk(); fb(F, true, b.w || '') }
    sels.forEach(s => s.onchange = () => { s.classList.remove('ok', 'no'); F.textContent = '' });
    el.querySelector('.chk').onclick = () => { if (chk()) { el.classList.add('done'); fb(F, true, b.w || 'آلة الحالات تعمل كما يجب!'); star(b.id) } else fb(F, false, b.hint || 'بعض الانتقالات تحتاج مراجعة. جرّب الأحداث بالأزرار وراقب الحالة.') };
  },
  bits(el, b) {
    const F = el.querySelector('.fb'), bt = [...el.querySelectorAll('.bt')], n0 = b.parity ? 1 : 0; let t = st.done[b.id] ? b.targets.length : 0, on = bt.map(() => 0);
    const val = () => on.slice(n0).reduce((a, x) => a * 2 + x, 0), ones = () => on.reduce((a, x) => a + x, 0);
    const draw = () => { bt.forEach((x, i) => { x.classList.toggle('on', !!on[i]); x.setAttribute('aria-pressed', !!on[i]); x.querySelector('span').textContent = on[i] }); const v = val();
      el.querySelector('.bv').textContent = v; if (b.table) el.querySelector('.bc').textContent = b.table[v] || '—'; if (b.parity) el.querySelector('.b1').textContent = ones() + (ones() % 2 ? ' (فردي)' : ' (زوجي)');
      el.querySelector('.tg').innerHTML = t < b.targets.length ? `المهمة ${t + 1} من ${b.targets.length}: ${b.targets[t].s}` : '<b>أنجزت كل المهام!</b>' };
    draw(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.bl').onclick = e => { const x = e.target.closest('.bt'); if (!x) return; const i = +x.dataset.i; on[i] = 1 - on[i]; draw(); F.textContent = '';
      const g = b.targets[t]; if (!g) return;
      if (val() === g.v && (!b.parity || ones() % 2 === 0)) { t++; draw(); if (t === b.targets.length) { el.classList.add('done'); fb(F, true, b.w || 'أتقنت النظام الثنائي!'); star(b.id) } else fb(F, true, 'صحيح! انتقل للمهمة التالية.') }
      else if (val() === g.v && b.parity) F.textContent = 'القيمة صحيحة، لكن عدد الآحاد فردي. اضبط مصباح التحقق.' };
  },
  relay(el, b) {
    const F = el.querySelector('.fb'), out = el.querySelector('.rlout'), ack = el.querySelector('.ack');
    const run = () => { const send = {}, recv = {}; el.querySelectorAll('.ra-s').forEach(s => send[b.acts[+s.dataset.i]] = s.value); el.querySelectorAll('.ra-r').forEach(s => recv[s.dataset.c] = s.value);
      let good = 0; out.innerHTML = b.send.map((a, i) => { const c = send[a]; const lost = b.noise === i; let got = c && !lost ? recv[c] || 'لا شيء' : 'لا شيء', note = '';
        if (!c) note = 'المُرسِل لا يعرف رقم هذا الأمر'; else if (lost && ack && ack.checked) { got = recv[c] || 'لا شيء'; note = 'ضاعت الرسالة، فلم يصل «وصلت ✓»، فأعاد (أ) الإرسال' } else if (lost) note = 'ضاعت الرسالة في الطريق (شخص مرّ بين الروبوتين)!';
        const ok = got === a; if (ok) good++;
        return `<div class="${ok ? 'ok' : 'no'}"><span>أ يريد: <b>${a}</b></span><span>📡 ${c || '؟'}</span><span>ب ينفّذ: <b>${got}</b></span><span>${ok ? '✓' : '✗'} ${note}</span></div>` }).join('');
      return good === b.send.length };
    if (st.done[b.id] && b.ans) { el.querySelectorAll('.ra-s').forEach(s => s.value = String(b.ans[+s.dataset.i])); el.querySelectorAll('.ra-r').forEach(s => { const i = b.ans.findIndex(x => String(x) === s.dataset.c); s.value = i < 0 ? '' : b.acts[i] }); if (ack) ack.checked = true; run(); fb(F, true, b.w || '') }
    el.querySelectorAll('select,input').forEach(s => s.onchange = () => { out.innerHTML = ''; F.textContent = '' });
    el.querySelector('.go').onclick = () => { if (run()) { el.classList.add('done'); fb(F, true, b.w || 'الروبوتان يتفاهمان تمامًا!'); star(b.id) } else fb(F, false, b.hint || 'بعض الرسائل لم تُفهم. هل يستخدم الروبوتان «الاتفاق» نفسه؟') };
  },
  tree(el, b) {
    const F = el.querySelector('.fb'), sel = p => el.querySelector(`select[data-p="${p}"]`);
    const yes = (q, it) => { const v = it.v[q.k]; return q.lt !== undefined ? v < q.lt : q.t === undefined ? !!v : v > q.t };
    const pred = (it, p = 'r') => { const s = sel(p); if (!s || !s.value) return null; const k = +s.value.slice(1); if (s.value[0] === 'l') return k; return pred(it, p + (yes(b.qs[k], it) ? 'y' : 'n')) };
    const vis = () => el.querySelectorAll('.tn').forEach(n => { const s = n.querySelector(':scope>select'), kids = n.querySelector(':scope>.tk'); if (kids) kids.hidden = !(s.value && s.value[0] === 'q') });
    const rows = (its, tb) => { let g = 0; tb.innerHTML = its.map(it => { const p = pred(it), ok = p === b.labels.indexOf(it.y); if (ok) g++; return `<tr class="${p === null ? '' : ok ? 'ok' : 'no'}"><td>${it.s}</td>${b.cols.map(c => `<td>${it.v[c[0]] === true ? 'نعم' : it.v[c[0]] === false ? 'لا' : it.v[c[0]]}</td>`).join('')}<td>${it.y}</td><td>${p === null ? '…' : b.labels[p]} ${p === null ? '' : ok ? '✓' : '✗'}</td></tr>` }).join(''); return g };
    const run = () => { vis(); const g = rows(b.items, el.querySelector('.trd tbody')), pc = Math.round(g / b.items.length * 100); el.querySelector('.tacc').textContent = `${g} من ${b.items.length} (${pc}%)`;
      const ok = pc >= (b.need || 100); const tx = el.querySelector('.trx');
      if (tx) { if (ok) { tx.innerHTML = `<h4>اختبار على أمثلة جديدة لم ترها الشجرة</h4><table class="trd"><thead><tr><th>المثال</th>${b.cols.map(c => `<th>${c[1]}</th>`).join('')}<th>الصحيح</th><th>قرار الشجرة</th></tr></thead><tbody></tbody></table><p class="rd">الدقة على الأمثلة الجديدة: <b class="xacc"></b></p>`; const g2 = rows(b.test, tx.querySelector('tbody')); tx.querySelector('.xacc').textContent = `${g2} من ${b.test.length} (${Math.round(g2 / b.test.length * 100)}%)` } else tx.innerHTML = '' }
      return ok };
    if (st.done[b.id] && b.ans) { Object.entries(b.ans).forEach(([p, v]) => { const s = sel(p); if (s) s.value = v }); run(); fb(F, true, b.w || '') } else run();
    el.querySelectorAll('.trt select').forEach(s => s.onchange = () => { if (run()) { el.classList.add('done'); fb(F, true, b.w || 'شجرة القرار تصنّف كل الأمثلة!'); star(b.id) } else F.textContent = '' });
  },
  knn(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.kns'), L = ['أ', 'ب', 'ج', 'د', 'هـ'], sx = x => 40 + x * 2.9, sy = y => 270 - y * 2.55; let show = -1;
    const near = q => b.pts.map(p => [Math.hypot(p[0] - q[0], p[1] - q[1]), p]).sort((a, c) => a[0] - c[0]).slice(0, b.k);
    const vote = q => { const c = {}; near(q).forEach(([, p]) => c[p[2]] = (c[p[2]] || 0) + 1); return +Object.entries(c).sort((a, z) => z[1] - a[1])[0][0] };
    const draw = () => { let h = `<line x1="40" y1="270" x2="335" y2="270" stroke="currentColor"/><line x1="40" y1="10" x2="40" y2="270" stroke="currentColor"/><text x="190" y="294" text-anchor="middle" font-size="13" fill="currentColor">${b.ax[0]}</text><text x="14" y="140" text-anchor="middle" font-size="13" fill="currentColor" transform="rotate(-90 14 140)">${b.ax[1]}</text>`;
      for (let v = 0; v <= 100; v += 25) h += `<text x="${sx(v)}" y="284" text-anchor="middle" font-size="10" fill="currentColor">${v}</text><text x="34" y="${sy(v) + 4}" text-anchor="end" font-size="10" fill="currentColor">${v}</text>`;
      if (show >= 0) { const q = b.qs[show], nn = near(q); h += `<circle cx="${sx(q[0])}" cy="${sy(q[1])}" r="${nn[nn.length - 1][0] * 2.7 + 8}" fill="#ffc928" opacity=".18" stroke="#b45309" stroke-dasharray="5 4"/>` + nn.map(([, p]) => `<line x1="${sx(q[0])}" y1="${sy(q[1])}" x2="${sx(p[0])}" y2="${sy(p[1])}" stroke="#b45309" stroke-width="2.5"/>`).join('') }
      h += b.pts.map(p => `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="7" fill="${b.classes[p[2]].c}" stroke="#fff" stroke-width="2"/>`).join('');
      h += b.qs.map((q, i) => `<g transform="translate(${sx(q[0])},${sy(q[1])})"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="${i === show ? '#ffc928' : '#fff'}" stroke="#0d1b2a" stroke-width="2.5"/><text y="5" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1b2a">${L[i]}</text></g>`).join('');
      svg.innerHTML = h };
    const sels = el.querySelectorAll('.kq select');
    const chk = () => { let all = true; sels.forEach(s => { const i = +s.dataset.i; s.classList.remove('ok', 'no'); if (!s.value) { all = false; return } if (+s.value === vote(b.qs[i])) s.classList.add('ok'); else { s.classList.add('no'); all = false } });
      if (all) { el.classList.add('done'); fb(F, true, b.w || 'صنّفت كل الأمثلة كما يفعل النموذج!'); star(b.id) } else if ([...sels].every(s => s.value)) fb(F, false, 'بعض الإجابات (ذات الإطار الأحمر) تحتاج مراجعة. اضغط «جيران» وعدّ الألوان.'); else F.textContent = '' };
    if (st.done[b.id]) sels.forEach(s => s.value = String(vote(b.qs[+s.dataset.i])));
    sels.forEach(s => s.onchange = chk); if (st.done[b.id]) chk();
    el.querySelectorAll('.kshow').forEach(x => x.onclick = () => { show = show === +x.dataset.i ? -1 : +x.dataset.i; draw() });
    draw();
  }
});

/* ===== إضافات الصف الخامس - الترم الثاني: maze wave shrink gear prio neuron net brait convoy alloc xing ===== */
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], RD = { 'أمام': 0, 'يمين': 1, 'خلف': 2, 'يسار': 3 };
const gridOf = g => { const c = g.map(r => [...r]); let s, e; c.forEach((r, y) => r.forEach((v, x) => { if (v === 'S') s = [x, y]; if (v === 'E') e = [x, y] }));
  return { c, s, e, W: c[0].length, H: c.length, open: (x, y) => y >= 0 && y < c.length && x >= 0 && x < c[0].length && c[y][x] !== '#' } };
const cellsSvg = (G, cs, f) => { let h = ''; G.c.forEach((r, y) => r.forEach((v, x) => { h += `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${v === '#' ? '#334155' : v === 'S' ? '#bbf7d0' : v === 'E' ? '#fde68a' : '#f8fafc'}" stroke="#cbd5e1" ${f ? f(x, y, v) : ''}/>` }));
  h += `<text x="${(G.s[0] + .5) * cs}" y="${(G.s[1] + .5) * cs + 5}" text-anchor="middle" font-size="12" font-weight="800" fill="#166534" pointer-events="none">بداية</text><text x="${(G.e[0] + .5) * cs}" y="${(G.e[1] + .5) * cs + 5}" text-anchor="middle" font-size="12" font-weight="800" fill="#92400e" pointer-events="none">مخرج</text>`; return h };
const TN = ['أمام', 'يمين', 'رجوع', 'يسار'], TC = ['#16a34a', '#0b5fd6', '#e11d48', '#7c3aed'];
const NB = ['أ', 'ب', 'ج', 'د', 'هـ'];
Object.assign(R, {
  maze: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'حلّ المتاهة بقاعدة ثابتة'}</h3><p>${b.q}</p>
    <div class="mzw"><div><div class="cmd mzt">${b.mazes.map((m, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">متاهة ${i + 1}</button>`).join('')}</div><svg class="mzs" role="img" aria-label="المتاهة"></svg><p class="rd">الخطوات: <b class="mzn">0</b></p></div>
    <div><div class="rule"><div><b>كرّر حتى تصل إلى المخرج</b></div>${['أولًا', 'ثانيًا', 'ثالثًا', 'أخيرًا'].map((w, i) => `<div>${w}: إذا كان الطريق مفتوحًا جهة <select class="mo" data-i="${i}" aria-label="الجهة ${w}"><option value="">؟</option>${opt(Object.keys(RD))}</select> فاتّجه إليها وتقدّم خانة</div>`).join('')}</div>
    <div class="cmd"><button class="pri go">▶ شغّل على كل المتاهات</button></div><ol class="pclog" aria-label="النتائج"></ol></div></div><div class="fb"></div></div>`,
  wave: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'موجة الأرقام: أقصر طريق'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="mzs" role="img" aria-label="الخريطة"></svg></div>
    <div><p class="rd">رقم الموجة: <b class="wvn">0</b></p><div class="cmd"><button class="pri nx">🌊 الموجة التالية</button><button class="all">⏩ كل الموجات</button></div>
    <p class="note">${b.hint2 || 'كل موجة تكتب رقمًا جديدًا في الخانات المجاورة للموجة السابقة. عندما يصل الرقم إلى المخرج، اضغط على الخانات لترسم أقصر طريق: من المخرج نتبع الأرقام وهي تتناقص حتى البداية.'}</p>
    <p class="rd">خانات الطريق: <b class="wvm">0</b></p><div class="cmd"><button class="chk">✓ تحقّق من الطريق</button><button class="rs">⟲ امسح الطريق</button></div></div></div><div class="fb"></div></div>`,
  shrink: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اختصر الطريق المحفوظ'}</h3><p>${b.q} <span class="note">اضغط على حركة «رجوع» (حمراء) لها جار من الجهتين، ثم اختر الحركة الواحدة التي تساوي الحركات الثلاث.</span></p>
    <div class="shw"><p class="rd">طول الطريق: <b class="shl"></b> حركات</p><div class="shs" role="list"></div><div class="sho" hidden><p class="sht"></p><div class="cmd">${TN.map((t, i) => `<button data-v="${i}" style="background:${TC[i]};color:#fff">${t}</button>`).join('')}</div></div>
    <div class="cmd"><button class="again">⟲ ابدأ من جديد</button></div></div><div class="fb"></div></div>`,
  gear: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اختر التروس'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="grs" viewBox="0 0 360 200" role="img" aria-label="الترسان"></svg><p class="note">الترس الأزرق على المحرك (${b.rpm} دورة في الدقيقة)، والبرتقالي على العجلة.</p></div>
    <div><div class="rule"><div>الترس القائد (المحرك): <select class="ga" aria-label="أسنان القائد">${opt(b.teeth, b.teeth[1])}</select> سنًّا</div><div>الترس المَقود (العجلة): <select class="gb" aria-label="أسنان المقود">${opt(b.teeth, b.teeth[1])}</select> سنًّا</div></div>
    <p class="rd">العجلة تدور <b class="gs"></b> دورة/دقيقة · قوة الدفع <b class="gt"></b> ضعف${b.need ? ` · المنحدر: <b class="gc"></b>` : ''}</p>
    <p class="tg"></p><div class="cmd"><button class="pri chk">✓ تحقّق</button></div></div></div><div class="fb"></div></div>`,
  prio: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'رتّب أولويات السلوك'}</h3><p>${b.q} <span class="note">الأعلى له الأولوية: يفحص الروبوت الطبقات من الأعلى وينفّذ أول سلوك يتحقق شرطه.</span></p>
    <div class="mzw"><ol class="prl" aria-label="الطبقات"></ol><div><div class="cmd"><button class="pri go">▶ اختبر كل المواقف</button></div><table class="fst prt"><thead><tr><th>الموقف</th><th>المطلوب</th><th>ما فعله الروبوت</th></tr></thead><tbody></tbody></table></div></div><div class="fb"></div></div>`,
  neuron: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || (b.train ? 'درّب الخلية العصبية' : 'اضبط الخلية العصبية')}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="nus" viewBox="0 0 360 230" role="img" aria-label="الخلية العصبية"></svg></div><div>
    ${b.train ? `<div class="rule"><div>العتبة ثابتة = <b>${b.th}</b> · إذا المجموع ≥ العتبة ← ${b.out[1]}، وإلا ← ${b.out[0]}</div></div><p class="rd nuq"></p>
      <div class="cmd nua"><button data-k="ok">✓ القرار صحيح: المثال التالي</button><button data-k="up">⬆ زِد وزن كل مدخل قيمته 1</button><button data-k="dn">⬇ أنقص وزن كل مدخل قيمته 1</button></div><p class="rd">أمثلة صحيحة متتالية: <b class="nus2">0</b> من ${b.rows.length} · الجولة <b class="nue">1</b></p>`
      : `<div class="rule">${b.ins.map((n, i) => `<div>وزن «${n}» = <select class="nw" data-i="${i}" aria-label="وزن ${n}"><option value="">؟</option>${opt(b.ws)}</select></div>`).join('')}<div>العتبة = ${b.ths ? `<select class="nt" aria-label="العتبة"><option value="">؟</option>${opt(b.ths)}</select>` : `<b>${b.th}</b>`}</div><div>إذا المجموع ≥ العتبة ← ${b.out[1]}، وإلا ← ${b.out[0]}</div></div>`}
    </div></div><table class="fst nut"><thead><tr>${b.ins.map(n => `<th>${n}</th>`).join('')}<th>المجموع</th><th>قرار الخلية</th><th>الصحيح</th></tr></thead><tbody></tbody></table><div class="fb"></div></div>`,
  net: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ابنِ شبكة من طبقتين'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="nts" viewBox="0 0 360 220" role="img" aria-label="الشبكة"></svg></div><div><div class="rule">${['الخلية المخفية 1', 'الخلية المخفية 2', 'خلية الإخراج (تأخذ من المخفيتين)'].map((n, i) => `<div>${n}: <select class="ng" data-i="${i}" aria-label="${n}"><option value="">اختر…</option>${b.gates.map((g, k) => `<option value="${k}">${g.n}</option>`).join('')}</select></div>`).join('')}</div>
    <p class="note">${b.gates.map(g => `${g.n}: الوزنان ${g.w.join(' و ')}، العتبة ${g.t}`).join(' · ')}</p></div></div>
    <table class="fst ntt"><thead><tr><th>${b.ins[0]}</th><th>${b.ins[1]}</th><th>مخفية 1</th><th>مخفية 2</th><th>الإخراج</th><th>المطلوب</th></tr></thead><tbody></tbody></table><div class="fb"></div></div>`,
  brait: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'مركبة بعينين: وصّل الحسّاسات بالمحركات'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="brs" viewBox="0 0 360 240" role="img" aria-label="الساحة والمصباح"></svg></div>
    <div><div class="rule"><div>التوصيل: <select class="bw1" aria-label="التوصيل"><option value="">؟</option><option value="same">كل عين بمحرك جهتها</option><option value="cross">كل عين بمحرك الجهة الأخرى (متقاطع)</option></select></div>
    <div>الأثر: <select class="bw2" aria-label="الأثر"><option value="">؟</option><option value="ex">ضوء أكثر ← المحرك أسرع</option><option value="in">ضوء أكثر ← المحرك أبطأ</option></select></div></div>
    <p class="tg"></p><div class="cmd"><button class="pri go">▶ شغّل المركبة</button></div><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  convoy: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'قافلة الروبوتات'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="cvs" viewBox="0 0 520 90" role="img" aria-label="القافلة"></svg><svg class="pcg cvg" viewBox="0 0 520 200" role="img" aria-label="الفجوات مع الزمن"></svg><p class="kleg">${['#0b5fd6', '#16a34a', '#7c3aed'].slice(0, b.n || 3).map((c, i) => `<span><i style="background:${c}"></i>فجوة التابع ${i + 1}</span>`).join('')}</p></div>
    <div><div class="rule"><div><b>كل تابع يكرّر دائمًا</b></div><div>الخطأ = الفجوة أمامي − ${b.gap}</div><div>السرعة = الخطأ × <select class="pk" aria-label="المعامل"><option value="">؟</option>${opt(b.ks)}</select></div></div>
    <p class="note">القائد (البرتقالي) يسير ثم يتوقف فجأة عند الثانية ${b.stopAt || 4}. الهدف: لا تصادم، ولا يقترب أي تابع أقل من ${b.gap - (b.tol || 4)} سم، وتستقر كل الفجوات قرب ${b.gap} سم في النهاية.</p>
    <div class="cmd"><button class="pri go">▶ شغّل القافلة</button></div><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  alloc: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'وزّع المهام على الروبوتات'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="mzs als" viewBox="0 0 ${b.n * 40} ${b.n * 40}" role="img" aria-label="خريطة المهام"></svg><p class="note">المسافة تُعدّ بالخانات أفقيًا ورأسيًا (لا يسير الروبوت قطريًا).</p></div>
    <div>${b.tasks.map((t, i) => `<div class="kq">المهمة ${i + 1} (${t[2]}) يأخذها الروبوت <select data-i="${i}" aria-label="روبوت المهمة ${i + 1}"><option value="">؟</option>${b.robots.map((r, k) => `<option value="${k}">${NB[k]}</option>`).join('')}</select> <span class="ald"></span></div>`).join('')}
    <p class="rd">${b.metric === 'max' ? 'زمن إنهاء الفريق (أطول مسافة)' : 'مجموع المسافات'}: <b class="alt">—</b></p></div></div><div class="fb"></div></div>`,
  xing: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'قاعدة التقاطع'}</h3><p>${b.q}</p>
    <div class="mzw"><div><div class="cmd mzt">${b.scen.map((s, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">${s.n}</button>`).join('')}</div><svg class="xgs" viewBox="0 0 300 300" role="img" aria-label="التقاطع"></svg><p class="rd xgt"></p></div>
    <div><div class="rule"><div>القاعدة: <select class="xr" aria-label="القاعدة"><option value="">اختر…</option>${b.rules.map(r => `<option value="${r}">${XR[r]}</option>`).join('')}</select></div></div>
    <div class="cmd"><button class="pri go">▶ جرّب القاعدة في كل المواقف</button></div><ol class="pclog"></ol></div></div><div class="fb"></div></div>`
});
const XR = { none: 'بلا قاعدة: كل روبوت يعبر فور وصوله', light: 'إشارة ضوئية: أخضر للشمال والجنوب ثم للشرق والغرب', right: 'الأولوية لمن على اليمين', token: 'بطاقة المرور: الأسبق وصولًا يأخذ البطاقة ويعبر، ثم يسلّمها' };
const XD = { N: 'الشمال', E: 'الشرق', S: 'الجنوب', W: 'الغرب' }, XRT = { N: 'W', E: 'N', S: 'E', W: 'S' }, XNS = d => d === 'N' || d === 'S';
const xsim = (sc, rule) => { const rb = sc.r.map((r, i) => ({ ...r, i, st: 'come', in: 0, en: -1 })), frames = []; let res = 'ok';
  for (let t = 0; t < 40; t++) {
    rb.forEach(r => { if (r.st === 'come' && t >= r.t) r.st = 'wait' });
    const inBox = rb.filter(r => r.st === 'in'), waiting = rb.filter(r => r.st === 'wait');
    const perpIn = r => inBox.some(o => XNS(o.d) !== XNS(r.d));
    let go = [];
    if (rule === 'none') go = waiting;
    else if (rule === 'light') { const ns = Math.floor(t / 4) % 2 === 0; go = waiting.filter(r => XNS(r.d) === ns && !perpIn(r)) }
    else if (rule === 'right') go = waiting.filter(r => !perpIn(r) && !rb.some(o => o.d === XRT[r.d] && o.st === 'wait'));
    else if (rule === 'token') { if (!inBox.length && waiting.length) go = [waiting.slice().sort((a, c) => a.t - c.t || 'NESW'.indexOf(a.d) - 'NESW'.indexOf(c.d))[0]] }
    rb.forEach(r => { if (r.st === 'in') { r.in++; if (r.in >= 2) r.st = 'out' } });
    go.forEach(r => { r.st = 'in'; r.in = 0; r.en = t });
    frames.push(rb.map(r => ({ d: r.d, st: r.st, in: r.in, k: r.t - t })));
    const now = rb.filter(r => r.st === 'in');
    if (now.some(a => now.some(c => XNS(a.d) !== XNS(c.d)))) { res = 'crash'; break }
    if (rb.every(r => r.st === 'out')) break;
    if (rule === 'right' && !now.length && rb.every(r => r.st === 'wait' || r.st === 'out') && rb.some(r => r.st === 'wait') && !rb.filter(r => r.st === 'wait').some(r => !rb.some(o => o.d === XRT[r.d] && o.st === 'wait'))) { res = 'lock'; frames.push(frames[frames.length - 1]); break }
  }
  const wait = rb.reduce((a, r) => a + (r.en < 0 ? 0 : r.en - r.t), 0);
  return { res, frames, wait } };
Object.assign(B, {
  maze(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.mzs'), sels = [...el.querySelectorAll('.mo')], cs = 40; let cur = 0, busy = false;
    const sim = (m, ord) => { const G = gridOf(m.g); let [x, y] = G.s, h = m.h ?? 1; const path = [[x, y, h]], seen = new Set();
      for (let i = 0; i < (b.max || 150); i++) { if (x === G.e[0] && y === G.e[1]) return { path, ok: 1 }; const k = x + ',' + y + ',' + h; if (seen.has(k)) return { path, loop: 1 }; seen.add(k);
        let mv = 0; for (const o of ord) { const d = (h + RD[o]) % 4; if (G.open(x + DX[d], y + DY[d])) { h = d; x += DX[d]; y += DY[d]; mv = 1; break } } if (!mv) return { path, stuck: 1 }; path.push([x, y, h]) }
      return { path, ok: x === G.e[0] && y === G.e[1] } };
    const draw = (i, path) => { const m = b.mazes[i], G = gridOf(m.g); svg.setAttribute('viewBox', `0 0 ${G.W * cs} ${G.H * cs}`); let h = cellsSvg(G, cs);
      const p = path || [[...G.s, m.h ?? 1]], c = q => `${(q[0] + .5) * cs},${(q[1] + .5) * cs}`;
      if (p.length > 1) h += `<polyline points="${p.map(c).join(' ')}" fill="none" stroke="#0b5fd6" stroke-width="5" stroke-linejoin="round" opacity=".55"/>`;
      const q = p[p.length - 1]; h += `<polygon points="0,-14 11,11 -11,11" fill="#ea580c" stroke="#fff" stroke-width="2" transform="translate(${c(q)}) rotate(${q[2] * 90})"/>`; svg.innerHTML = h; el.querySelector('.mzn').textContent = p.length - 1 };
    const tabs = el.querySelector('.mzt'); tabs.onclick = e => { const x = e.target.closest('[data-m]'); if (!x || busy) return; cur = +x.dataset.m; tabs.querySelectorAll('button').forEach(t => t.classList.toggle('on', t === x)); draw(cur) };
    draw(0);
    if (st.done[b.id] && b.ans) { sels.forEach((s, i) => s.value = b.ans[i]); draw(0, sim(b.mazes[0], b.ans).path); fb(F, true, b.w || '') }
    sels.forEach(s => s.onchange = () => { F.textContent = ''; if (!busy) draw(cur) });
    el.querySelector('.go').onclick = () => { if (busy) return; const ord = sels.map(s => s.value); if (ord.some(v => !v)) { F.textContent = 'اختر الجهات الأربع أولًا.'; return } if (new Set(ord).size < 4) { F.textContent = 'استخدم كل جهة مرة واحدة فقط.'; return }
      const rs = b.mazes.map(m => sim(m, ord)), log = el.querySelector('.pclog'); log.innerHTML = rs.map((r, i) => `<li>متاهة ${i + 1}: ${r.ok ? `وصل إلى المخرج في ${r.path.length - 1} خطوة ✓` : r.loop ? 'يدور في حلقة ولا يصل ✗' : 'علق ولم يصل ✗'}</li>`).join('');
      const p = rs[cur].path; let i = 1; busy = true; F.textContent = '';
      const step = () => { draw(cur, p.slice(0, i)); if (i++ < p.length) return setTimeout(step, 110); busy = false;
        if (rs.every(r => r.ok)) { el.classList.add('done'); fb(F, true, b.w || 'القاعدة تحلّ كل المتاهات!'); star(b.id) } else fb(F, false, b.hint || 'القاعدة لا تنجح في كل المتاهات. راجع ترتيب الجهات.') };
      step() };
  },
  wave(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.mzs'), G = gridOf(b.g), cs = 40, D = {}, k = (x, y) => x + ',' + y; let w = 0, mark = new Set();
    D[k(...G.s)] = 0; const qu = [G.s]; while (qu.length) { const [x, y] = qu.shift(); for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (G.open(nx, ny) && D[k(nx, ny)] === undefined) { D[k(nx, ny)] = D[k(x, y)] + 1; qu.push([nx, ny]) } } }
    const DE = D[k(...G.e)];
    svg.setAttribute('viewBox', `0 0 ${G.W * cs} ${G.H * cs}`);
    const draw = () => { let h = cellsSvg(G, cs, (x, y, v) => v === '#' ? '' : `data-c="${x},${y}" style="cursor:pointer"`);
      G.c.forEach((r, y) => r.forEach((v, x) => { const d = D[k(x, y)]; if (v === '#' || d === undefined) return; if (mark.has(k(x, y))) h += `<rect x="${x * cs + 3}" y="${y * cs + 3}" width="${cs - 6}" height="${cs - 6}" rx="8" fill="#0b5fd6" opacity=".8" pointer-events="none"/>`;
        if (d <= w && v === '.') h += `<text x="${(x + .5) * cs}" y="${(y + .5) * cs + 7}" text-anchor="middle" font-size="19" font-weight="800" fill="${mark.has(k(x, y)) ? '#fff' : d === w ? '#ea580c' : '#334155'}" pointer-events="none">${d}</text>`;
        if (v === 'E' && w >= DE) h += `<text x="${(x + .5) * cs}" y="${y * cs + 12}" text-anchor="middle" font-size="12" font-weight="800" fill="#ea580c" pointer-events="none">${DE}</text>` }));
      svg.innerHTML = h; el.querySelector('.wvn').textContent = w; el.querySelector('.wvm').textContent = mark.size };
    const ok = () => { if (w < DE || mark.size !== DE - 1) return false; const by = {}; for (const c of mark) { const d = D[c]; if (by[d]) return false; by[d] = c.split(',').map(Number) }
      for (let d = 1; d < DE; d++) { const c = by[d], nx = d === DE - 1 ? G.e : by[d + 1]; if (!c || Math.abs(c[0] - nx[0]) + Math.abs(c[1] - nx[1]) !== 1) return false } return true };
    if (st.done[b.id]) { w = DE; let c = G.e; for (let d = DE - 1; d > 0; d--) { for (let q = 0; q < 4; q++) { const nx = c[0] + DX[q], ny = c[1] + DY[q]; if (D[k(nx, ny)] === d) { c = [nx, ny]; mark.add(k(nx, ny)); break } } } fb(F, true, b.w || '') }
    draw();
    el.querySelector('.nx').onclick = () => { if (w < DE) w++; draw(); if (w === DE) F.textContent = 'وصلت الموجة إلى المخرج! الرقم ' + DE + ' يعني أن أقصر طريق فيه ' + DE + ' خطوات. ارسم الطريق الآن.' };
    el.querySelector('.all').onclick = () => { w = DE; draw() };
    svg.onclick = e => { const c = e.target.closest('[data-c]'); if (!c) return; const key = c.dataset.c, [x, y] = key.split(',').map(Number); if (G.c[y][x] !== '.' || D[key] === undefined || D[key] > w) return; mark.has(key) ? mark.delete(key) : mark.add(key); F.textContent = ''; draw() };
    el.querySelector('.rs').onclick = () => { mark = new Set(); F.textContent = ''; draw() };
    el.querySelector('.chk').onclick = () => { if (w < DE) { F.textContent = 'أطلق الموجات حتى تصل إلى المخرج أولًا.'; return } if (ok()) { el.classList.add('done'); fb(F, true, b.w || `رسمت أقصر طريق: ${DE} خطوات.`); star(b.id) } else fb(F, false, `الطريق الأقصر فيه ${DE - 1} خانة بين البداية والمخرج، وكل خانة تجاور التي بعدها، والأرقام تتسلسل 1، 2، 3…`) };
  },
  shrink(el, b) {
    const F = el.querySelector('.fb'), box = el.querySelector('.shs'), op = el.querySelector('.sho'); let tk = b.tokens.map(t => TN.indexOf(t)), sel = -1;
    const done = () => !tk.some((t, i) => t === 2 && i > 0 && i < tk.length - 1);
    const draw = () => { box.innerHTML = tk.map((t, i) => `<button role="listitem" data-i="${i}" class="${sel >= 0 && Math.abs(i - sel) <= 1 ? 'on' : ''}" style="background:${TC[t]}">${TN[t]}</button>`).join(''); el.querySelector('.shl').textContent = tk.length;
      op.hidden = sel < 0; if (sel >= 0) el.querySelector('.sht').innerHTML = `«${TN[tk[sel - 1]]} ثم ${TN[tk[sel]]} ثم ${TN[tk[sel + 1]]}» تساوي حركة واحدة هي:` };
    if (st.done[b.id] && b.ans) { tk = b.ans.map(t => TN.indexOf(t)); fb(F, true, b.w || '') }
    draw();
    box.onclick = e => { const x = e.target.closest('[data-i]'); if (!x || el.classList.contains('done') && done()) return; const i = +x.dataset.i;
      if (tk[i] !== 2) { F.textContent = 'اختر حركة «رجوع» الحمراء: هي علامة الطريق المسدود.'; sel = -1 } else if (i === 0 || i === tk.length - 1) { F.textContent = 'هذه «رجوع» ليس لها جار من الجهتين.'; sel = -1 } else { sel = i; F.textContent = '' } draw() };
    op.onclick = e => { const x = e.target.closest('[data-v]'); if (!x || sel < 0) return; const r = (tk[sel - 1] + tk[sel] + tk[sel + 1]) % 4;
      if (+x.dataset.v !== r) { F.innerHTML = `<b class="no">ليس بعد.</b> تخيّل أنك تسير بالحركات الثلاث: إلى أين تتجه في النهاية مقارنة باتجاهك الأول؟`; return }
      tk.splice(sel - 1, 3, r); sel = -1; draw();
      if (done()) { el.classList.add('done'); fb(F, true, (b.w || '') + ` صار الطريق ${tk.length} حركات بدل ${b.tokens.length}.`); star(b.id) } else F.innerHTML = '<b class="ok">صحيح!</b> ابحث عن «رجوع» أخرى.' };
    el.querySelector('.again').onclick = () => { tk = b.tokens.map(t => TN.indexOf(t)); sel = -1; F.textContent = ''; draw() };
  },
  gear(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.grs'), ga = el.querySelector('.ga'), gb = el.querySelector('.gb'); let t = st.done[b.id] ? b.tasks.length : 0, ang = 0;
    const gp = (n, r) => { let p = ''; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, rr = i % 4 < 2 ? r : r - 7; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr).toFixed(1) } return p + 'Z' };
    const R0 = n => 16 + n * 1.6;
    const val = () => { const a = +ga.value, c = +gb.value; return { a, c, rpm: Math.round(b.rpm * a / c), tq: Math.round(c / a * 100) / 100 } };
    const info = () => { const v = val(); el.querySelector('.gs').textContent = v.rpm; el.querySelector('.gt').textContent = v.tq; if (b.need) el.querySelector('.gc').innerHTML = v.tq >= b.need ? '<span style="color:var(--ok)">يصعد ✓</span>' : '<span style="color:var(--bad)">لا يصعد ✗</span>';
      el.querySelector('.tg').innerHTML = t < b.tasks.length ? `المهمة ${t + 1} من ${b.tasks.length}: ${b.tasks[t].s}` : '<b>أنجزت كل المهام!</b>' };
    const draw = () => { const v = val(), ra = R0(v.a), rb = R0(v.c), x1 = 18 + ra, x2 = x1 + ra + rb - 4;
      svg.innerHTML = `<g transform="translate(${x1},100) rotate(${ang})"><path d="${gp(v.a, ra)}" fill="#0b5fd6"/><circle r="7" fill="#fff"/><rect x="-2" y="${-ra + 10}" width="4" height="14" fill="#ffc928"/></g><g transform="translate(${x2},100) rotate(${-ang * v.a / v.c + 180 / v.c * 2})"><path d="${gp(v.c, rb)}" fill="#ea580c"/><circle r="7" fill="#fff"/><rect x="-2" y="${-rb + 10}" width="4" height="14" fill="#ffc928"/></g>` };
    const loop = () => { if (!el.isConnected) return; ang = (ang + 1.2) % 360000; draw(); requestAnimationFrame(loop) };
    if (st.done[b.id] && b.ans) { ga.value = b.ans[0]; gb.value = b.ans[1] }
    info(); loop(); if (st.done[b.id]) fb(F, true, b.w || '');
    [ga, gb].forEach(s => s.onchange = () => { info(); F.textContent = '' });
    el.querySelector('.chk').onclick = () => { const g = b.tasks[t]; if (!g) return; const v = val();
      const ok = (g.rpmMin === undefined || v.rpm >= g.rpmMin) && (g.rpmMax === undefined || v.rpm <= g.rpmMax) && (g.tqMin === undefined || v.tq >= g.tqMin) && (g.tqMax === undefined || v.tq <= g.tqMax) && (g.eq === undefined || v.a === v.c);
      if (ok) { t++; info(); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'أصبحت خبير تروس!'); star(b.id) } else fb(F, true, g.w || 'صحيح! انتقل للمهمة التالية.') } else fb(F, false, g.h || 'راقب سرعة العجلة وقوة الدفع، ثم جرّب ترسين آخرين.') };
  },
  prio(el, b) {
    const F = el.querySelector('.fb'), ol = el.querySelector('.prl'), tb = el.querySelector('.prt tbody'); let ord = st.done[b.id] && b.ans ? b.ans.slice() : (b.start || b.behs.map((_, i) => i).reverse());
    const cond = h => h.c.length ? h.c.map(k => b.sens[k]).join(' و ') : 'دائمًا';
    const draw = () => { ol.innerHTML = ord.map((i, p) => { const h = b.behs[i]; return `<li style="border-color:${h.col || 'var(--line)'}"><span><b>${h.n}</b><br><small>إذا ${cond(h)} ← ${h.a}</small></span><span class="cmd"><button data-u="${p}" aria-label="ارفع ${h.n}" ${p ? '' : 'disabled'}>▲</button><button data-d="${p}" aria-label="أنزل ${h.n}" ${p < ord.length - 1 ? '' : 'disabled'}>▼</button></span></li>` }).join('') };
    const pick = v => ord.find(i => b.behs[i].c.every(k => v[k]));
    const run = () => { let g = 0; tb.innerHTML = b.tests.map(x => { const p = pick(x.v), ok = p === x.want; if (ok) g++; return `<tr class="${ok ? 'ok' : 'no'}"><td>${x.s}</td><td>${b.behs[x.want].n}</td><td style="color:${ok ? 'var(--ok)' : 'var(--bad)'};font-weight:800">${p === undefined ? 'لا شيء!' : b.behs[p].n} ${ok ? '✓' : '✗'}</td></tr>` }).join(''); return g === b.tests.length };
    draw(); if (st.done[b.id]) { run(); fb(F, true, b.w || '') }
    ol.onclick = e => { const x = e.target.closest('button'); if (!x) return; const p = +(x.dataset.u ?? x.dataset.d), q = x.dataset.u !== undefined ? p - 1 : p + 1; [ord[p], ord[q]] = [ord[q], ord[p]]; tb.innerHTML = ''; F.textContent = ''; draw() };
    el.querySelector('.go').onclick = () => { if (run()) { el.classList.add('done'); fb(F, true, b.w || 'الطبقات مرتبة بحكمة!'); star(b.id) } else fb(F, false, b.hint || 'في بعض المواقف فاز السلوك الخطأ. أي سلوك يجب أن يغلب الآخرين؟') };
  },
  neuron(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.nus'), tb = el.querySelector('.nut tbody'), n = b.ins.length; let w = b.train ? b.w0.slice() : null, cur = 0, streak = 0, ep = 1;
    const ws = () => b.train ? w : [...el.querySelectorAll('.nw')].map(s => s.value === '' ? null : +s.value), th = () => b.train || !b.ths ? b.th : (el.querySelector('.nt').value === '' ? null : +el.querySelector('.nt').value);
    const sum = (x, W) => x.reduce((a, v, i) => a + v * (W[i] ?? 0), 0);
    const draw = x => { const W = ws(), T = th(), s = sum(x, W), o = T !== null && s >= T ? 1 : 0, ys = i => 30 + (i + .5) * (170 / n);
      let h = ''; b.ins.forEach((nm, i) => { const wi = W[i]; h += `<line x1="292" y1="${ys(i)}" x2="160" y2="115" stroke="${wi === null ? '#94a3b8' : wi > 0 ? '#16a34a' : wi < 0 ? '#e11d48' : '#94a3b8'}" stroke-width="${2 + Math.min(4, Math.abs(wi || 0) * 1.5)}"/><rect x="${222 - 16}" y="${(ys(i) + 115) / 2 - 14}" width="40" height="22" rx="6" fill="#fff" stroke="#0d1b2a"/><text x="${226}" y="${(ys(i) + 115) / 2 + 3}" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1b2a">${wi === null ? '؟' : wi}</text>
        <circle cx="310" cy="${ys(i)}" r="18" fill="${x[i] ? '#ffc928' : '#e2e8f0'}" stroke="#0d1b2a" stroke-width="2"/><text x="310" y="${ys(i) + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#0d1b2a">${x[i]}</text><text x="310" y="${ys(i) + 32}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${nm.length > 16 ? nm.slice(0, 15) + '…' : nm}</text>` });
      h += `<circle cx="140" cy="115" r="38" fill="#7c3aed"/><text x="140" y="110" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">Σ = ${s}</text><text x="140" y="130" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">العتبة ${T === null ? '؟' : T}</text><line x1="102" y1="115" x2="70" y2="115" stroke="#0d1b2a" stroke-width="4"/><rect x="6" y="95" width="64" height="40" rx="10" fill="${o ? '#e11d48' : '#16a34a'}"/><text x="38" y="120" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">${T === null ? '؟' : b.out[o]}</text>`;
      svg.innerHTML = h };
    const table = () => { const W = ws(), T = th(); let g = 0; tb.innerHTML = b.rows.map((r, i) => { const s = sum(r.x, W), full = W.every(v => v !== null) && T !== null, o = s >= T ? 1 : 0, ok = full && o === r.y; if (ok) g++;
      return `<tr data-r="${i}" class="${!full ? '' : ok ? 'ok' : 'no'} ${b.train && i === cur ? 'cur' : ''}">${r.x.map(v => `<td>${v}</td>`).join('')}<td>${full ? s : '…'}</td><td>${full ? b.out[o] : '…'}</td><td>${b.out[r.y]} ${full ? ok ? '✓' : '✗' : ''}</td></tr>` }).join(''); return g === b.rows.length };
    const tq = () => { const r = b.rows[cur], s = sum(r.x, w); el.querySelector('.nuq').innerHTML = `المثال ${cur + 1}: (${r.x.join('، ')}) ← المجموع ${s} ← قرار الخلية <b>${b.out[s >= b.th ? 1 : 0]}</b>، والصحيح <b>${b.out[r.y]}</b>`; el.querySelector('.nus2').textContent = streak; el.querySelector('.nue').textContent = ep };
    if (b.train) {
      if (st.done[b.id] && b.ans) { w = b.ans.slice(); streak = b.rows.length }
      table(); draw(b.rows[cur].x); tq(); if (st.done[b.id]) fb(F, true, b.w || '');
      el.querySelector('.nua').onclick = e => { const x = e.target.closest('[data-k]'); if (!x) return; const r = b.rows[cur], o = sum(r.x, w) >= b.th ? 1 : 0, need = o === r.y ? 'ok' : o < r.y ? 'up' : 'dn';
        if (x.dataset.k !== need) { fb(F, false, need === 'ok' ? 'قرار الخلية صحيح هنا، فلا نغيّر شيئًا.' : need === 'up' ? 'الخلية قالت «' + b.out[0] + '» والصحيح «' + b.out[1] + '»: نحتاج مجموعًا أكبر.' : 'الخلية قالت «' + b.out[1] + '» والصحيح «' + b.out[0] + '»: نحتاج مجموعًا أصغر.'); return }
        if (need === 'ok') streak++; else { r.x.forEach((v, i) => w[i] += need === 'up' ? v : -v); streak = 0; F.innerHTML = '<b class="ok">تعلّمت الخلية!</b> تغيّرت الأوزان. تابع.' }
        if (need === 'ok') F.textContent = ''; cur = (cur + 1) % b.rows.length; if (cur === 0) ep++;
        table(); draw(b.rows[cur].x); tq();
        if (streak >= b.rows.length) { el.classList.add('done'); fb(F, true, (b.w || '') + ` الأوزان النهائية: ${w.join('، ')}.`); star(b.id) } };
    } else {
      const sels = el.querySelectorAll('select'); let shown = 0;
      if (st.done[b.id] && b.ans) { el.querySelectorAll('.nw').forEach((s, i) => s.value = b.ans[i]); if (b.ths) el.querySelector('.nt').value = b.ans[n] }
      const upd = () => { const ok = table(); draw(b.rows[shown].x); return ok };
      upd(); if (st.done[b.id]) fb(F, true, b.w || '');
      tb.onclick = e => { const r = e.target.closest('[data-r]'); if (r) { shown = +r.dataset.r; draw(b.rows[shown].x) } };
      sels.forEach(s => s.onchange = () => { const ok = upd(); if (ok) { el.classList.add('done'); fb(F, true, b.w || 'الخلية تقرّر صحيحًا في كل الحالات!'); star(b.id) } else F.textContent = '' });
    }
  },
  net(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.nts'), tb = el.querySelector('.ntt tbody'), sels = [...el.querySelectorAll('.ng')];
    const fire = (g, x) => g ? (x[0] * g.w[0] + x[1] * g.w[1] >= g.t ? 1 : 0) : null, X = [[0, 0], [0, 1], [1, 0], [1, 1]];
    const run = () => { const G = sels.map(s => s.value === '' ? null : b.gates[+s.value]); let g = 0;
      tb.innerHTML = X.map((x, i) => { const h1 = fire(G[0], x), h2 = fire(G[1], x), o = h1 === null || h2 === null || !G[2] ? null : fire(G[2], [h1, h2]), ok = o === b.y[i]; if (ok) g++;
        return `<tr class="${o === null ? '' : ok ? 'ok' : 'no'}"><td>${x[0]}</td><td>${x[1]}</td><td>${h1 ?? '…'}</td><td>${h2 ?? '…'}</td><td>${o ?? '…'}</td><td>${b.y[i]} ${o === null ? '' : ok ? '✓' : '✗'}</td></tr>` }).join('');
      const nm = i => G[i] ? G[i].n.split(' ')[0] : '؟', node = (x, y, c, t) => `<circle cx="${x}" cy="${y}" r="26" fill="${c}"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${t}</text>`;
      svg.innerHTML = [[300, 60], [300, 160]].map(p => [[180, 60], [180, 160]].map(q => `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#94a3b8" stroke-width="3"/>`).join('')).join('') + `<line x1="180" y1="60" x2="60" y2="110" stroke="#94a3b8" stroke-width="3"/><line x1="180" y1="160" x2="60" y2="110" stroke="#94a3b8" stroke-width="3"/>`
        + node(300, 60, '#0ea5e9', b.ins[0].slice(0, 8)) + node(300, 160, '#0ea5e9', b.ins[1].slice(0, 8)) + node(180, 60, '#7c3aed', nm(0)) + node(180, 160, '#7c3aed', nm(1)) + node(60, 110, '#ea580c', nm(2))
        + `<text x="300" y="214" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">المدخلات</text><text x="180" y="214" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">الطبقة المخفية</text><text x="60" y="214" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">الإخراج</text>`;
      return g === 4 };
    if (st.done[b.id] && b.ans) sels.forEach((s, i) => s.value = b.ans[i]);
    run(); if (st.done[b.id]) fb(F, true, b.w || '');
    sels.forEach(s => s.onchange = () => { if (run()) { el.classList.add('done'); fb(F, true, b.w || 'شبكتك تحلّ ما لا تستطيعه خلية واحدة!'); star(b.id) } else F.textContent = '' });
  },
  brait(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.brs'), s1 = el.querySelector('.bw1'), s2 = el.querySelector('.bw2'), LX = b.light || [290, 60], P0 = b.start || [150, 170, -0.2]; let t = st.done[b.id] ? b.tasks.length : 0, busy = false;
    const I = (x, y) => 4000 / ((x - LX[0]) ** 2 + (y - LX[1]) ** 2 + 4000);
    const sim = (wr, sg) => { let [x, y, a] = P0; const out = [[x, y, a]]; for (let i = 0; i < 260; i++) {
        const se = s => [x + Math.cos(a) * 14 - Math.sin(a) * 10 * s, y + Math.sin(a) * 14 + Math.cos(a) * 10 * s]; const L = I(...se(-1)), Rr = I(...se(1));
        const inL = wr === 'same' ? L : Rr, inR = wr === 'same' ? Rr : L, m = v => sg === 'ex' ? .3 + 6 * v : 2.6 - 3 * v, mL = Math.max(0, m(inL)), mR = Math.max(0, m(inR));
        a += (mL - mR) / 14; const v = (mL + mR) / 2; x += Math.cos(a) * v; y += Math.sin(a) * v;
        if (x < 12 || x > 348 || y < 12 || y > 228) { x = Math.max(12, Math.min(348, x)); y = Math.max(12, Math.min(228, y)); out.push([x, y, a]); out.wall = 1; break }
        out.push([x, y, a]); if (Math.hypot(x - LX[0], y - LX[1]) < 20) { out.hit = 1; break } } return out };
    const dist = q => Math.hypot(q[0] - LX[0], q[1] - LX[1]);
    const draw = (p) => { const q = p[p.length - 1]; svg.innerHTML = `<rect x="2" y="2" width="356" height="236" rx="14" fill="#0f172a"/><circle cx="${LX[0]}" cy="${LX[1]}" r="90" fill="url(#bg${b.id})"/><defs><radialGradient id="bg${b.id}"><stop offset="0" stop-color="#ffc928" stop-opacity=".75"/><stop offset="1" stop-color="#ffc928" stop-opacity="0"/></radialGradient></defs><circle cx="${LX[0]}" cy="${LX[1]}" r="13" fill="#fef08a" stroke="#ffc928" stroke-width="4"/>
      ${p.length > 1 ? `<polyline points="${p.map(r => r[0].toFixed(1) + ',' + r[1].toFixed(1)).join(' ')}" fill="none" stroke="#5ee3ff" stroke-width="3" stroke-dasharray="5 4"/>` : ''}
      <g transform="translate(${q[0]},${q[1]}) rotate(${q[2] * 180 / Math.PI})"><rect x="-16" y="-12" width="30" height="24" rx="6" fill="#ea580c"/><rect x="-12" y="-17" width="14" height="5" rx="2" fill="#111"/><rect x="-12" y="12" width="14" height="5" rx="2" fill="#111"/><circle cx="14" cy="-9" r="5" fill="#ffc928" stroke="#fff"/><circle cx="14" cy="9" r="5" fill="#ffc928" stroke="#fff"/></g>` };
    const info = () => { el.querySelector('.tg').innerHTML = t < b.tasks.length ? `المهمة ${t + 1} من ${b.tasks.length}: ${b.tasks[t].s}` : '<b>أنجزت كل المهام!</b>' };
    draw([P0]); info(); if (st.done[b.id]) fb(F, true, b.w || '');
    [s1, s2].forEach(s => s.onchange = () => { F.textContent = '' });
    el.querySelector('.go').onclick = () => { if (busy) return; if (!s1.value || !s2.value) { F.textContent = 'اختر التوصيل والأثر أولًا.'; return }
      const p = sim(s1.value, s2.value), d0 = dist(P0), d1 = dist(p[p.length - 1]), mn = Math.min(...p.map(dist)), g = b.tasks[t] || {};
      const beh = p.hit || d1 < 40 ? 'seek' : mn >= d0 - 50 && d1 >= d0 - 15 ? 'flee' : mn < d0 - 60 && d1 > mn + 40 ? 'visit' : 'none', nm = { seek: 'اقتربت من الضوء ووصلت إليه', flee: 'هربت بعيدًا عن الضوء', visit: 'اقتربت من الضوء ثم ابتعدت عنه تستكشف', none: 'لم تقترب ولم تبتعد كثيرًا' }[beh];
      let i = 1; busy = true; F.textContent = '';
      const step = () => { i = Math.min(p.length, i + 3); draw(p.slice(0, i)); if (i < p.length) return setTimeout(step, 25); busy = false;
        el.querySelector('.pclog').insertAdjacentHTML('beforeend', `<li>${s1.selectedOptions[0].text} + ${s2.selectedOptions[0].text}: ${nm}</li>`);
        if (t < b.tasks.length && beh === g.goal) { t++; info(); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'صمّمت سلوكين مختلفين بتغيير الأسلاك فقط!'); star(b.id) } else fb(F, true, 'صحيح! انتقل للمهمة التالية.') } else if (t < b.tasks.length) fb(F, false, nm + '. جرّب توصيلًا أو أثرًا آخر.') };
      step() };
  },
  convoy(el, b) {
    const F = el.querySelector('.fb'), pk = el.querySelector('.pk'), S = el.querySelector('.cvs'), G = el.querySelector('.cvg'), n = b.n || 3, N = b.N || 100, gap = b.gap, tol = b.tol || 4, C = ['#0b5fd6', '#16a34a', '#7c3aed'], stopAt = (b.stopAt || 4) * 10; let busy = false;
    const sim = k => { const x = [0]; for (let i = 1; i <= n; i++) x.push(-i * gap); const v = x.map(() => 0), hist = [], out = []; let crash = 0;
      for (let t = 0; t < N; t++) { hist.push(x.slice()); const old = hist[Math.max(0, hist.length - 3)];
        v[0] = t < stopAt ? (b.vL || 16) : 0; x[0] += v[0] * .1;
        for (let i = 1; i <= n; i++) { let s = (old[i - 1] - old[i] - gap) * k; s = Math.max(-100, Math.min(100, s)); v[i] += (s * .4 - v[i]) * .25; x[i] += v[i] * .1 }
        const gs = []; for (let i = 1; i <= n; i++) gs.push(x[i - 1] - x[i]); out.push({ x: x.slice(), g: gs }); if (gs.some(q => q < 2)) { crash = 1; break } }
      out.crash = crash; return out };
    const judge = o => { if (o.crash) return [0, 'تصادم! أحد التوابع اصطدم بالروبوت الذي أمامه.']; const fin = o[o.length - 1].g, mins = Array.from({ length: n }, (_, i) => Math.min(...o.map(r => r.g[i])));
      const bad = mins.findIndex(m => m < gap - tol); if (bad >= 0) return [0, `التابع ${bad + 1} اقترب حتى ${Math.round(mins[bad])} سم: تأرجح «الأكورديون» يكبر كلما رجعنا في القافلة.`];
      const far = fin.findIndex(g => Math.abs(g - gap) > tol); if (far >= 0) return [0, `بطيء: بعد ${N / 10} ثوانٍ ما زالت فجوة التابع ${far + 1} = ${Math.round(fin[far])} سم.`];
      return [1, `القافلة توقفت بأمان واستقرت الفجوات قرب ${gap} سم.`] };
    const mx = gap * 2.4, gx = i => 40 + i / N * 470, gy = d => 180 - d / mx * 165;
    const grid = () => { let h = `<rect x="40" y="${gy(gap + tol)}" width="470" height="${gy(gap - tol) - gy(gap + tol)}" fill="#ffc928" opacity=".35"/><line x1="40" x2="510" y1="${gy(gap)}" y2="${gy(gap)}" stroke="#b45309" stroke-dasharray="6 5"/><line x1="40" y1="180" x2="510" y2="180" stroke="currentColor"/><line x1="40" y1="10" x2="40" y2="180" stroke="currentColor"/><line x1="${gx(stopAt)}" y1="10" x2="${gx(stopAt)}" y2="180" stroke="#e11d48" stroke-dasharray="3 4"/>`;
      for (let d = 0; d <= mx; d += 10) h += `<text x="34" y="${gy(d) + 4}" text-anchor="end" font-size="11" fill="currentColor">${d}</text>`; for (let t = 0; t <= N / 10; t += 2) h += `<text x="${gx(t * 10)}" y="196" text-anchor="middle" font-size="11" fill="currentColor">${t}ث</text>`; return h };
    const lines = (o, i) => C.slice(0, n).map((c, j) => `<polyline points="${o.slice(0, i).map((r, q) => gx(q + 1) + ',' + gy(Math.max(0, r.g[j]))).join(' ')}" fill="none" stroke="${c}" stroke-width="3"/>`).join('');
    const road = xs => { const off = Math.max(...xs) - 440; S.innerHTML = `<rect x="0" y="58" width="520" height="8" fill="#cbd5e1"/>` + xs.map((x, i) => `<g transform="translate(${x - off},40)"><rect x="-26" y="-14" width="26" height="24" rx="5" fill="${i ? C[i - 1] : '#ea580c'}"/><circle cx="-20" cy="12" r="5" fill="#111"/><circle cx="-6" cy="12" r="5" fill="#111"/><text x="-13" y="3" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${i ? i : 'ق'}</text></g>`).join('') };
    road([0, ...Array.from({ length: n }, (_, i) => -(i + 1) * gap)].map(x => x * 2.2)); G.innerHTML = grid();
    if (st.done[b.id] && b.ans !== undefined) { pk.value = String(b.ans); const o = sim(b.ans); G.innerHTML = grid() + lines(o, o.length); road(o[o.length - 1].x.map(x => x * 2.2)); fb(F, true, b.w || '') }
    el.querySelector('.go').onclick = () => { if (busy) return; if (!pk.value) { F.textContent = 'اختر المعامل أولًا.'; return } const k = +pk.value, o = sim(k), [ok, msg] = judge(o); let i = 0; busy = true; F.textContent = '';
      const step = () => { i = Math.min(o.length, i + 2); road(o[i - 1].x.map(x => x * 2.2)); G.innerHTML = grid() + lines(o, i); if (i < o.length) return setTimeout(step, 30); busy = false;
        el.querySelector('.pclog').insertAdjacentHTML('beforeend', `<li>المعامل ${k}: ${msg}</li>`);
        if (ok) { el.classList.add('done'); fb(F, true, msg + ' ' + (b.w || '')); star(b.id) } else fb(F, false, msg + ' جرّب معاملًا آخر.') };
      step() };
  },
  alloc(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.als'), sels = [...el.querySelectorAll('select')], cs = 40, C = ['#0b5fd6', '#ea580c', '#16a34a', '#7c3aed', '#e11d48'];
    const md = (r, t) => Math.abs(r[0] - t[0]) + Math.abs(r[1] - t[1]), agg = ds => b.metric === 'max' ? Math.max(...ds) : ds.reduce((a, c) => a + c, 0);
    const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
    const best = Math.min(...perms(b.robots.map((_, i) => i)).map(p => agg(b.tasks.map((t, i) => md(b.robots[p[i]], t)))));
    const draw = () => { let h = ''; for (let y = 0; y < b.n; y++) for (let x = 0; x < b.n; x++) h += `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="#f8fafc" stroke="#cbd5e1"/>`;
      sels.forEach((s, i) => { if (s.value === '') return; const r = b.robots[+s.value], t = b.tasks[i], c = C[+s.value]; h += `<polyline points="${(r[0] + .5) * cs},${(r[1] + .5) * cs} ${(t[0] + .5) * cs},${(r[1] + .5) * cs} ${(t[0] + .5) * cs},${(t[1] + .5) * cs}" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="8 5" opacity=".8"/>` });
      b.tasks.forEach((t, i) => h += `<rect x="${t[0] * cs + 6}" y="${t[1] * cs + 6}" width="${cs - 12}" height="${cs - 12}" rx="5" fill="#ffc928" stroke="#b45309" stroke-width="2"/><text x="${(t[0] + .5) * cs}" y="${(t[1] + .5) * cs + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#0d1b2a">${i + 1}</text>`);
      b.robots.forEach((r, i) => h += `<circle cx="${(r[0] + .5) * cs}" cy="${(r[1] + .5) * cs}" r="15" fill="${C[i]}" stroke="#fff" stroke-width="3"/><text x="${(r[0] + .5) * cs}" y="${(r[1] + .5) * cs + 6}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${NB[i]}</text>`);
      svg.innerHTML = h };
    const chk = () => { draw(); let all = true; const ds = sels.map((s, i) => { const sp = s.closest('.kq').querySelector('.ald'); if (s.value === '') { all = false; sp.textContent = ''; return 0 } const d = md(b.robots[+s.value], b.tasks[i]); sp.textContent = `← ${d} خانات`; return d });
      if (!all) { el.querySelector('.alt').textContent = '—'; F.textContent = ''; return } const v = agg(ds); el.querySelector('.alt').textContent = v + ' خانة';
      if (new Set(sels.map(s => s.value)).size < sels.length) { fb(F, false, 'كل روبوت يأخذ مهمة واحدة فقط، فلا تكرّر الروبوت.'); return }
      if (v === best) { el.classList.add('done'); fb(F, true, (b.w || '') + ` ${v} هو أفضل ما يمكن.`); star(b.id) } else fb(F, false, `${v} خانة. يوجد توزيع أفضل! جرّب تبديل روبوتين.`) };
    if (st.done[b.id] && b.ans) sels.forEach((s, i) => s.value = String(b.ans[i]));
    sels.forEach(s => s.onchange = chk); if (st.done[b.id]) chk(); else draw();
  },
  xing(el, b) {
    const F = el.querySelector('.fb'), svg = el.querySelector('.xgs'), xr = el.querySelector('.xr'); let cur = 0, busy = false;
    const C = { N: '#0b5fd6', E: '#ea580c', S: '#16a34a', W: '#7c3aed' };
    const pos = (d, st2, inn, k) => { const lane = 14, u = st2 === 'come' ? 66 + Math.min(3, k) * 26 : st2 === 'wait' ? 66 : st2 === 'in' ? (inn ? -20 : 22) : -110;
      return { N: [150 - lane, 150 - u], S: [150 + lane, 150 + u], E: [150 + u, 150 - lane], W: [150 - u, 150 + lane] }[d] };
    const draw = (fr, t, light) => { let h = `<rect width="300" height="300" fill="#bbf7d0"/><rect x="110" y="0" width="80" height="300" fill="#475569"/><rect x="0" y="110" width="300" height="80" fill="#475569"/><rect x="110" y="110" width="80" height="80" fill="#64748b"/>
      <path d="M150 0v104M150 196v104M0 150h104M196 150h104" stroke="#fff" stroke-width="2" stroke-dasharray="8 8"/>`;
      if (light !== undefined) h += `<circle cx="96" cy="96" r="9" fill="${light ? '#16a34a' : '#e11d48'}"/><circle cx="204" cy="204" r="9" fill="${light ? '#16a34a' : '#e11d48'}"/><circle cx="204" cy="96" r="9" fill="${light ? '#e11d48' : '#16a34a'}"/><circle cx="96" cy="204" r="9" fill="${light ? '#e11d48' : '#16a34a'}"/>`;
      ['N', 'E', 'S', 'W'].forEach(d => h += `<text x="${{ N: 150, S: 150, E: 280, W: 20 }[d]}" y="${{ N: 18, S: 294, E: 100, W: 100 }[d]}" text-anchor="middle" font-size="13" font-weight="800" fill="#14532d">${XD[d]}</text>`);
      (fr || b.scen[cur].r.map(r => ({ d: r.d, st: 'come', in: 0, k: r.t }))).forEach(r => { if (r.st === 'out') return; const [x, y] = pos(r.d, r.st, r.in, r.k), rot = { N: 180, S: 0, E: 270, W: 90 }[r.d];
        h += `<g style="transition:transform .35s" transform="translate(${x},${y}) rotate(${rot})"><rect x="-11" y="-14" width="22" height="28" rx="6" fill="${C[r.d]}" stroke="#fff" stroke-width="2"/><rect x="-7" y="-14" width="14" height="6" rx="2" fill="#e2e8f0"/></g>` });
      svg.innerHTML = h; el.querySelector('.xgt').textContent = t === undefined ? b.scen[cur].s : `الزمن: ${t} · ${b.scen[cur].s}` };
    const tabs = el.querySelector('.mzt'); tabs.onclick = e => { const x = e.target.closest('[data-m]'); if (!x || busy) return; cur = +x.dataset.m; tabs.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === x)); draw() };
    draw(); if (st.done[b.id] && b.ans) { xr.value = b.ans; fb(F, true, b.w || '') }
    xr.onchange = () => { F.textContent = '' };
    el.querySelector('.go').onclick = () => { if (busy) return; const rule = xr.value; if (!rule) { F.textContent = 'اختر قاعدة أولًا.'; return }
      const rs = b.scen.map(s => xsim(s, rule)), NM = { ok: 'عبروا كلهم بأمان', crash: 'تصادم! ✗', lock: 'توقف تام: كل روبوت ينتظر الذي على يمينه ✗' };
      el.querySelector('.pclog').innerHTML = rs.map((r, i) => `<li>${b.scen[i].n}: ${NM[r.res]}${r.res === 'ok' ? ` · مجموع الانتظار ${r.wait}` : ''}</li>`).join('');
      const fr = rs[cur].frames; let i = 0; busy = true; F.textContent = '';
      const step = () => { draw(fr[i], i, rule === 'light' ? Math.floor(i / 4) % 2 === 0 : undefined); if (++i < fr.length) return setTimeout(step, 420); busy = false;
        const safe = rs.every(r => r.res === 'ok'), tot = rs.reduce((a, r) => a + r.wait, 0);
        let bestT = Infinity; if (b.best) b.rules.forEach(q => { const z = b.scen.map(s => xsim(s, q)); if (z.every(r => r.res === 'ok')) bestT = Math.min(bestT, z.reduce((a, r) => a + r.wait, 0)) });
        if (safe && (!b.best || tot <= bestT)) { el.classList.add('done'); fb(F, true, (b.w || '') + ` مجموع الانتظار في كل المواقف: ${tot}.`); star(b.id) }
        else if (safe) fb(F, false, `القاعدة آمنة، لكن مجموع الانتظار ${tot}. توجد قاعدة آمنة أسرع.`); else fb(F, false, b.hint || 'القاعدة فشلت في موقف واحد على الأقل. شاهد ما حدث وجرّب قاعدة أخرى.') };
      step() };
  }
});



/* ===== إضافات الصف السادس - الترم الأول: odo drift scan filt fuse thr conv blob bandit qgrid evo ===== */
const rng6 = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
const DIR8 = { 0: [0, -1], 45: [1, -1], 90: [1, 0], 135: [1, 1], 180: [0, 1], 225: [-1, 1], 270: [-1, 0], 315: [-1, -1] };
const ANGN = { 0: 'أمام ↑', 45: 'أمام يمين ↗', 90: 'يمين →', 135: 'خلف يمين ↘', 180: 'خلف ↓', 225: 'خلف يسار ↙', 270: 'يسار ←', 315: 'أمام يسار ↖' };
const FTN = { none: 'بلا مرشّح (القراءة كما هي)', avg: 'المتوسط لآخر القراءات', med: 'الوسيط لآخر القراءات' };
const FZ = { a0: 'صدّق الحسّاس الأول فقط', all: 'عائق فقط إذا قالت كل الحسّاسات «عائق»', any: 'عائق إذا قال أي حسّاس «عائق»', maj: 'الأغلبية: عائق إذا قالها أكثر من نصف الحسّاسات' };
const KR = { id: { n: 'بلا تغيير', k: [0, 0, 0, 0, 1, 0, 0, 0, 0], d: 1 }, blur: { n: 'التنعيم (متوسط الجيران)', k: [1, 1, 1, 1, 1, 1, 1, 1, 1], d: 9 },
  ev: { n: 'كاشف الحواف العمودية', k: [-1, 0, 1, -1, 0, 1, -1, 0, 1], d: 3, abs: 1 }, eh: { n: 'كاشف الحواف الأفقية', k: [-1, -1, -1, 0, 0, 0, 1, 1, 1], d: 3, abs: 1 },
  sharp: { n: 'التوضيح (زيادة الحدّة)', k: [0, -1, 0, -1, 5, -1, 0, -1, 0], d: 1 } };
const BLC = ['استدر يسارًا', 'تقدّم للأمام', 'استدر يمينًا', 'توقّف: الكرة قريبة', 'ابحث: استدر في مكانك'];
const gray = v => `hsl(215,15%,${Math.round(Math.max(0, Math.min(9, v)) * 10.5 + 4)}%)`;
const imgOf = rows => rows.map(r => [...r].map(Number));
const blobs = (B) => { const H = B.length, W = B[0].length, lab = B.map(r => r.map(() => 0)); let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (B[y][x] && !lab[y][x]) { n++; const q = [[x, y]]; lab[y][x] = n;
    while (q.length) { const [a, c] = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const u = a + dx, v = c + dy; if (u >= 0 && v >= 0 && u < W && v < H && B[v][u] && !lab[v][u]) { lab[v][u] = n; q.push([u, v]) } }) } }
  return { n, lab } };
const convImg = (I, K) => { const H = I.length, W = I[0].length, g = (x, y) => I[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
  return I.map((r, y) => r.map((_, x) => { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += g(x + i, y + j) * K.k[(j + 1) * 3 + i + 1]; return s })) };
const convShow = (s, K) => { let v = K.abs ? Math.abs(s) / K.d : s / K.d; return Math.max(0, Math.min(9, Math.round(v))) };
const blobCmd = (rows, b) => { const I = imgOf(rows); let n = 0, sx = 0; I.forEach(r => r.forEach((v, x) => { if (v) { n++; sx += x } }));
  if (!n) return { c: 4, n, cx: null }; const cx = sx / n; if (n >= b.stop) return { c: 3, n, cx }; return { c: cx < b.mid[0] ? 0 : cx > b.mid[1] ? 2 : 1, n, cx } };
const evoPts = (s, k) => Math.round(s * Math.max(0, 1 - Math.abs(k - s / 50) / 1.6));
Object.assign(R, {
  odo: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'احسب الزمن من السرعة'}</h3><p>${b.q}</p>
    <svg class="ods" viewBox="0 0 520 120" role="img" aria-label="المسطرة والروبوت"></svg>
    <div class="mzw"><div><div class="cmd"><button class="pri cal">⏱ جولة معايرة: تقدّم ${b.ct || 2} ثانية بقوة ${b.pw || 50}%</button></div><p class="rd">في جولة المعايرة قطع الروبوت: <b class="odc">؟</b> سم</p>
    <div class="rule"><div>السرعة = المسافة ÷ الزمن = <input class="odv" type="number" inputmode="decimal" step="0.5" min="0" aria-label="السرعة"> سم في الثانية</div></div><p class="note">الزمن اللازم = المسافة المطلوبة ÷ السرعة.</p></div>
    <div>${b.targets.map((t, i) => `<div class="kq">الهدف ${t} سم: الزمن = <input class="odt" data-i="${i}" type="number" inputmode="decimal" step="0.1" min="0" aria-label="زمن الهدف ${t} سم"> ثانية <button data-i="${i}" class="odg">▶ جرّب</button> <span class="ald"></span></div>`).join('')}</div></div>
    <ol class="pclog"></ol><div class="fb"></div></div>`,
  drift: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'المربع الذي لا يُغلق'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="dfs" viewBox="0 0 320 320" role="img" aria-label="مسار الروبوت"></svg><p class="kleg"><span><i style="background:#94a3b8"></i>المسار الصحيح</span><span><i style="background:#e11d48"></i>مسار الروبوت</span>${b.marks ? '<span><i style="background:#111827;border-radius:3px"></i>علامة سوداء على الأرض</span>' : ''}</p></div>
    <div><div class="rule"><div>يرسم الروبوت مربعًا ضلعه ${b.S || 100} سم، ويكرّره ${b.laps || 3} مرات.</div>
    <div>خطأ كل انعطاف: ${b.errs ? `<select class="dfe" aria-label="خطأ الانعطاف">${opt(b.errs.map(e => e + '°'), (b.err ?? b.errs[0]) + '°')}</select>` : `<b>${b.err}°</b>`} زيادة على 90°</div>
    ${b.marks ? `<div>العلامات في الأركان: ${[1, 2, 3, 4].map(c => `<label class="dfm"><input type="checkbox" data-c="${c - 1}"> الركن ${c}</label>`).join('')}</div>` : ''}</div>
    ${b.marks ? `<p class="note">عند العلامة يقرأ حسّاس الخط اللون الأسود، فيصحّح الروبوت مكانه واتجاهه. الهدف: أكبر خطأ أقل من ${b.tol} سم، بأقل عدد من العلامات (${b.max}).</p>` : ''}
    <div class="cmd"><button class="pri go">▶ شغّل الروبوت</button></div><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  scan: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ارسم الخريطة من القراءات'}</h3><p>${b.q} <span class="note">اضغط على قراءة لترى اتجاهها، ثم اضغط على الخانة التي فيها العائق.</span></p>
    <div class="mzw"><div><svg class="mzs scs" viewBox="0 0 ${b.n * 36} ${b.n * 36}" role="img" aria-label="شبكة الخريطة"></svg><p class="note">كل خانة = ${b.cell || 20} سم. الروبوت في الوسط ووجهه إلى الأعلى.</p></div>
    <div><table class="fst sct"><thead><tr><th>الاتجاه</th><th>الزاوية</th><th>المسافة</th></tr></thead><tbody>${b.rd.map((r, i) => `<tr data-i="${i}"><td>${ANGN[r[0]]}</td><td>${r[0]}°</td><td>${r[1] ? r[1] * (b.cell || 20) + ' سم' : 'لا شيء'}</td></tr>`).join('')}</tbody></table>
    <p class="rd">علامات الخريطة: <b class="scn">0</b></p><div class="cmd"><button class="pri chk">✓ تحقّق من الخريطة</button><button class="rs">⟲ امسح</button></div></div></div><div class="fb"></div></div>`,
  filt: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'نظّف القراءات بالمرشّح'}</h3><p>${b.q}</p>
    <svg class="pcg flg" viewBox="0 0 520 220" role="img" aria-label="رسم القراءات"></svg><p class="kleg"><span><i style="background:#94a3b8"></i>القراءة الخام</span><span><i style="background:var(--c)"></i>بعد المرشّح</span><span><i style="background:#e11d48"></i>العتبة ${b.thr} ${b.unit || 'سم'}</span><span><i style="background:#16a34a"></i>العائق الحقيقي يبدأ هنا</span></p>
    <div class="mzw"><div class="rule"><div>المرشّح: <select class="ft" aria-label="المرشّح">${(b.types || ['none', 'avg', 'med']).map(t => `<option value="${t}">${FTN[t]}</option>`).join('')}</select></div>
    <div>عدد القراءات: <select class="fk" aria-label="عدد القراءات">${opt(b.ks || [3, 5])}</select> (آخر القراءات مع القراءة الحالية)</div>
    <div><b>إذا</b> القيمة بعد المرشّح ${b.dir === 'gt' ? 'أكبر' : 'أقل'} من ${b.thr} <b>فإن</b> ${b.act || 'توقّف'}</div></div>
    <div><p class="note">الهدف: لا يتوقف الروبوت قبل العائق الحقيقي (توقّف وهمي)، ولا يتأخر أكثر من ${b.late} قراءة بعده.</p><div class="cmd"><button class="pri go">▶ شغّل على القراءات</button></div><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  fuse: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ادمج آراء الحسّاسات'}</h3><p>${b.q}</p>
    <div class="rule fzr"><div>قاعدة القرار: <select class="fz" aria-label="قاعدة القرار"><option value="">اختر…</option>${b.rules.map(r => `<option value="${r}">${FZ[r]}</option>`).join('')}</select></div></div>
    <div class="trt"><table class="fst fzt"><thead><tr><th>الموقف</th>${b.sens.map(s => `<th>${s}</th>`).join('')}<th>الحقيقة</th><th>قرار الروبوت</th></tr></thead><tbody>${b.scen.map(s => `<tr><td>${s.n}</td>${s.r.map(v => `<td>${v ? '🟥 عائق' : '⬜ لا شيء'}</td>`).join('')}<td>${s.t ? 'عائق' : 'لا شيء'}</td><td class="fzd">—</td></tr>`).join('')}</tbody></table></div>
    <div class="cmd"><button class="pri go">▶ طبّق القاعدة</button></div><div class="fb"></div></div>`,
  thr: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اختر العتبة لتفصل الجسم عن الخلفية'}</h3><p>${b.q}</p>
    <div class="imw"><figure><svg class="ims th0" viewBox="0 0 ${imgOf(b.img)[0].length * 30} ${b.img.length * 30}" role="img" aria-label="الصورة الرمادية"></svg><figcaption>الصورة كما تراها الكاميرا (الرقم = شدة الإضاءة 0 إلى 9)</figcaption></figure>
    <figure><svg class="ims th1" viewBox="0 0 ${imgOf(b.img)[0].length * 30} ${b.img.length * 30}" role="img" aria-label="الصورة بعد العتبة"></svg><figcaption>بعد العتبة: الأبيض = جسم</figcaption></figure></div>
    <div class="rule thr2"><div><b>إذا</b> البكسل ≥ <select class="tt" aria-label="العتبة">${opt([1, 2, 3, 4, 5, 6, 7, 8, 9], b.start || 1)}</select> <b>فإن</b> أبيض (جسم) <b>وإلا</b> أسود</div><div>عدد الأجسام المنفصلة: <b class="tn2">0</b></div></div>
    <div class="cmd"><button class="pri chk">✓ تحقّق</button></div><div class="fb"></div></div>`,
  conv: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'المرشّح 3×3: اختر النافذة المناسبة'}</h3><p>${b.q} <span class="note">اضغط على أي بكسل في الصورة الأصلية لترى كيف حُسبت قيمته الجديدة.</span></p>
    <div class="cmd mzt">${b.tasks.map((t, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">المهمة ${i + 1}</button>`).join('')}</div><p class="rd cvq"></p>
    <div class="imw"><figure><svg class="ims cv0" viewBox="0 0 ${imgOf(b.img)[0].length * 30} ${b.img.length * 30}" role="img" aria-label="الصورة الأصلية"></svg><figcaption>الصورة الأصلية</figcaption></figure>
    <figure><div class="kgrid" aria-label="المرشّح"></div><figcaption><select class="ck" aria-label="المرشّح"><option value="">اختر مرشّحًا…</option>${(b.ks || Object.keys(KR)).map(k => `<option value="${k}">${KR[k].n}</option>`).join('')}</select></figcaption></figure>
    <figure><svg class="ims cv1" viewBox="0 0 ${imgOf(b.img)[0].length * 30} ${b.img.length * 30}" role="img" aria-label="الناتج"></svg><figcaption>الناتج</figcaption></figure></div>
    <p class="note cvx"></p><div class="cmd"><button class="pri chk">✓ تحقّق من المهمة</button></div><div class="fb"></div></div>`,
  blob: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'أين الكرة؟ قرّر الحركة'}</h3><p>${b.q}</p>
    <div class="rule blr"><div>المركز = متوسط أرقام أعمدة البكسلات البيضاء (الأعمدة من 0 يسارًا إلى ${imgOf(b.frames[0])[0].length - 1} يمينًا).</div><div>إذا لا يوجد بكسل أبيض ← ابحث · إذا البكسلات البيضاء ≥ ${b.stop} ← توقّف · إذا المركز < ${b.mid[0]} ← يسار · إذا المركز > ${b.mid[1]} ← يمين · وإلا ← تقدّم</div></div>
    <div class="blg">${b.frames.map((f, i) => `<figure><svg class="ims blf" data-i="${i}" viewBox="0 0 ${f[0].length * 24} ${f.length * 24 + 16}" role="img" aria-label="الصورة ${i + 1}"></svg><figcaption>الصورة ${i + 1}<select data-i="${i}" aria-label="قرار الصورة ${i + 1}"><option value="">؟</option>${BLC.map((c, k) => `<option value="${k}">${c}</option>`).join('')}</select><span class="ald"></span></figcaption></figure>`).join('')}</div>
    <div class="cmd"><button class="pri chk">✓ تحقّق من القرارات</button></div><div class="fb"></div></div>`,
  bandit: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || (b.mode === 'eps' ? 'كم نستكشف؟' : 'أي طريق يعطي مكافأة أكبر؟')}</h3><p>${b.q}</p>
    ${b.mode === 'eps' ? `<div class="mzw"><div class="rule"><div><b>في كل محاولة</b></div><div>بنسبة <select class="be" aria-label="نسبة الاستكشاف">${b.eps.map(e => `<option value="${e}">${Math.round(e * 100)}%</option>`).join('')}</select> من المرات: جرّب طريقًا عشوائيًا (استكشاف)</div><div>وفي باقي المرات: اختر الطريق الأفضل حتى الآن (استغلال)</div></div>
      <div><p class="note">نشغّل ${b.runs || 200} روبوتًا، لكل منها ${b.N} محاولة على ${b.arms.length} طرق، ونحسب متوسط مجموع المكافآت.</p><div class="cmd"><button class="pri go">▶ شغّل الروبوتات</button></div><ol class="pclog"></ol></div></div>`
      : `<div class="bdg">${b.arms.map((a, i) => `<button class="bda" data-i="${i}"><b>${a}</b><span class="bdn">جرّبته 0 مرة</span><span class="bdm">المتوسط —</span></button>`).join('')}</div>
      <p class="rd">المحاولات المتبقية: <b class="bdr">${b.N}</b> · مجموع المكافآت: <b class="bdt">0</b> · آخر مكافأة: <b class="bdl">—</b></p>
      <div class="kq bdq" hidden>أي طريق هو الأفضل في رأيك؟ <select class="bdx" aria-label="الطريق الأفضل"><option value="">؟</option>${b.arms.map((a, i) => `<option value="${i}">${a}</option>`).join('')}</select> <button class="pri chk">✓ تحقّق</button></div>
      <div class="cmd"><button class="again">⟲ جولة جديدة</button></div>`}<div class="fb"></div></div>`,
  qgrid: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'الروبوت يتعلّم بالمكافأة'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="mzs qgs" role="img" aria-label="عالم الروبوت"></svg><p class="kleg"><span><i style="background:#fde68a"></i>الهدف +${b.rg || 10}</span><span><i style="background:#fecaca"></i>حفرة −${b.rp || 10}</span><span>كل خطوة ${b.rs ?? -1}</span></p></div>
    <div><p class="rd">حلقات التعلّم: <b class="qge">0</b></p><div class="cmd"><button class="pri q1">▶ حلقة واحدة (شاهد)</button><button class="q20">⏩ 20 حلقة</button></div>
    <div class="cmd"><button class="qt">🧪 اختبر: اتبع أفضل سهم</button><button class="rs">⟲ امسح الذاكرة</button></div>
    <p class="note">${b.note || 'الرقم في كل خانة هو «قيمة» أفضل حركة منها: كم مكافأة يتوقع الروبوت إذا بدأ من هنا. السهم هو الحركة الأفضل حتى الآن.'}</p><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  evo: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'طوّر الروبوت الأسرع'}</h3><p>${b.q} <span class="note">اختر أبوين (روبوتين)، ثم أنتج الجيل التالي.</span></p>
    <p class="rd">الجيل: <b class="evg">1</b> من ${b.gens} · أفضل نقاط: <b class="evb">0</b> · الهدف: ${b.goal}</p><div class="evp"></div>
    <div class="cmd"><button class="pri go">🧬 أنتج الجيل التالي</button><button class="again">⟲ ابدأ من جديد</button></div><ol class="pclog evl"></ol><div class="fb"></div></div>`
});
Object.assign(B, {
  odo(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.ods'), M = b.max || 200, X = d => 50 + Math.min(d, M * 1.04) / M * 440, tol = b.tol || 3, ok = {}, log = el.querySelector('.pclog');
    let busy = false;
    const draw = (d, tgt) => { let h = `<rect width="520" height="120" fill="#fffdf5"/><rect x="50" y="70" width="${440 * 1.04}" height="22" fill="#e2e8f0"/>`;
      for (let c = 0; c <= M; c += 10) h += `<line x1="${X(c)}" y1="70" x2="${X(c)}" y2="${c % 50 ? 78 : 86}" stroke="#334155" stroke-width="${c % 50 ? 1 : 2}"/>${c % 50 ? '' : `<text x="${X(c)}" y="108" text-anchor="middle" font-size="12" fill="#334155">${c}</text>`}`;
      if (tgt !== undefined) h += `<line x1="${X(tgt)}" y1="18" x2="${X(tgt)}" y2="92" stroke="#16a34a" stroke-width="3" stroke-dasharray="5 4"/><text x="${X(tgt)}" y="14" text-anchor="middle" font-size="12" font-weight="800" fill="#16a34a">الهدف ${tgt}</text>`;
      h += `<g transform="translate(${X(d)},52)"><rect x="-40" y="-18" width="40" height="30" rx="7" fill="#1d4ed8"/><rect x="-6" y="-14" width="8" height="10" rx="2" fill="#e2e8f0"/><circle cx="-30" cy="14" r="6" fill="#111"/><circle cx="-10" cy="14" r="6" fill="#111"/></g>`;
      S.innerHTML = h };
    const anim = (to, tgt, done) => { busy = true; let k = 0; const N = 24; const f = () => { draw(to * k / N, tgt); if (k++ < N) return setTimeout(f, 40); busy = false; done && done() }; f() };
    draw(0);
    const fin = () => { if (b.targets.every((_, i) => ok[i])) { el.classList.add('done'); fb(F, true, b.w || 'وصلت إلى كل الأهداف بالحساب!'); star(b.id) } };
    if (st.done[b.id]) { b.targets.forEach((t, i) => { ok[i] = 1; el.querySelectorAll('.odt')[i].value = +(t / b.v).toFixed(2); el.querySelectorAll('.ald')[i].textContent = '✓' }); el.querySelector('.odc').textContent = b.v * (b.ct || 2); el.querySelector('.odv').value = b.v; fb(F, true, b.w || '') }
    el.querySelector('.cal').onclick = () => { if (busy) return; const d = b.v * (b.ct || 2); anim(d, undefined, () => { el.querySelector('.odc').textContent = d }) };
    el.querySelector('.odv').oninput = e => { const v = +e.target.value; e.target.classList.toggle('ok', Math.abs(v - b.v) <= .25); e.target.classList.toggle('no', !!e.target.value && Math.abs(v - b.v) > .25) };
    el.querySelectorAll('.odg').forEach(bt => bt.onclick = () => { if (busy) return; const i = +bt.dataset.i, t = +el.querySelectorAll('.odt')[i].value, tg = b.targets[i], sp = el.querySelectorAll('.ald')[i];
      if (!(t > 0)) { F.textContent = 'اكتب الزمن أولًا.'; return } const d = Math.round(b.v * t * 10) / 10, e = Math.round((d - tg) * 10) / 10;
      anim(d, tg, () => { const good = Math.abs(e) <= tol; sp.textContent = good ? '✓' : e > 0 ? `تجاوز ${e} سم` : `نقص ${-e} سم`; sp.style.color = good ? 'var(--ok)' : 'var(--bad)';
        log.insertAdjacentHTML('beforeend', `<li>الهدف ${tg} سم، الزمن ${t} ث ← قطع ${d} سم ${good ? '✓' : '✗'}</li>`);
        if (good) { ok[i] = 1; F.textContent = ''; fin() } else fb(F, false, b.hint || 'احسب السرعة من جولة المعايرة أولًا، ثم اقسم المسافة على السرعة.') }) });
  },
  drift(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.dfs'), L = b.S || 100, laps = b.laps || 3, C = [[L, 0], [L, L], [0, L], [0, 0]], log = el.querySelector('.pclog'), tried = new Set();
    const P = ([x, y]) => [50 + x * 220 / L, 270 - y * 220 / L];
    const base = () => { let h = `<rect width="320" height="320" fill="#fffdf5"/><path d="M${P([0, 0])}L${P(C[0])}L${P(C[1])}L${P(C[2])}Z" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="8 6"/>`;
      el.querySelectorAll('.dfm input').forEach((c, i) => { if (c.checked) { const [x, y] = P(C[i]); h += `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" fill="#111827"/>` } });
      C.forEach((c, i) => { const [x, y] = P(c); h += `<text x="${x + (i === 0 || i === 1 ? 22 : -22)}" y="${y + (i === 1 || i === 2 ? -10 : 22)}" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">${i === 3 ? 'البداية / 4' : 'الركن ' + (i + 1)}</text>` }); return h };
    const sim = (d, marks) => { let x = 0, y = 0, h = 0, m = 0; const pts = [[0, 0]], fix = [];
      for (let l = 0; l < laps; l++) for (let c = 0; c < 4; c++) { x += L * Math.cos(h * Math.PI / 180); y += L * Math.sin(h * Math.PI / 180); pts.push([x, y]); m = Math.max(m, Math.hypot(x - C[c][0], y - C[c][1]));
        if (marks.includes(c)) { fix.push([[x, y], C[c]]); x = C[c][0]; y = C[c][1]; h = 90 * (c + 1); pts.push([x, y]) } else h += 90 + d }
      return { m: Math.round(m * 10) / 10, pts, fix } };
    const draw = (r, k) => { let h = base(); if (r) { const p = r.pts.slice(0, k).map(P); h += `<polyline points="${p.map(q => q.join(',')).join(' ')}" fill="none" stroke="#e11d48" stroke-width="3"/>`; const q = p[p.length - 1]; if (q) h += `<circle cx="${q[0]}" cy="${q[1]}" r="8" fill="#1d4ed8" stroke="#fff" stroke-width="2"/>` } S.innerHTML = h };
    draw(); el.querySelectorAll('.dfm input').forEach(c => c.onchange = () => draw());
    if (st.done[b.id]) fb(F, true, b.w || '');
    let busy = false;
    el.querySelector('.go').onclick = () => { if (busy) return; const d = b.errs ? parseFloat(el.querySelector('.dfe').value) : b.err, marks = [...el.querySelectorAll('.dfm input')].filter(c => c.checked).map(c => +c.dataset.c), r = sim(d, marks);
      let k = 1; busy = true; const f = () => { draw(r, ++k); if (k < r.pts.length) return setTimeout(f, 160); busy = false;
        log.insertAdjacentHTML('beforeend', `<li>خطأ الانعطاف ${d}°${b.marks ? `، العلامات: ${marks.length}` : ''} ← أكبر بُعد عن المسار الصحيح: ${r.m} سم</li>`); tried.add(d);
        if (b.marks) { if (r.m <= b.tol && marks.length <= b.max) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else if (r.m <= b.tol) fb(F, false, `الخطأ صغير، لكنك استخدمت ${marks.length} علامات. هل تكفي ${b.max}؟`); else fb(F, false, b.hint || 'الخطأ ما زال كبيرًا. أين تضع العلامات لتقطع تراكم الخطأ؟') }
        else if (b.errs && b.errs.every(e => tried.has(e))) { el.classList.add('done'); fb(F, true, b.w || 'جرّبت كل القيم. قارن الأرقام في السجل.'); star(b.id) }
        else if (b.errs) F.textContent = `جرّبت ${tried.size} من ${b.errs.length} قيم. غيّر الخطأ وجرّب مرة أخرى.` }; f() };
  },
  scan(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.scs'), n = b.n, c = Math.floor(n / 2), cs = 36, mk = new Set(), cell = b.cell || 20; let hi = -1;
    const ans = new Set(b.rd.filter(r => r[1]).map(([a, d]) => `${c + DIR8[a][0] * d},${c + DIR8[a][1] * d}`));
    const draw = () => { let h = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h += `<rect data-x="${x}" data-y="${y}" x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${mk.has(x + ',' + y) ? '#334155' : '#f8fafc'}" stroke="#cbd5e1" style="cursor:pointer"/>`;
      if (hi >= 0) { const [a, d] = b.rd[hi], [dx, dy] = DIR8[a], L = d || (n - c - 1); h += `<line x1="${(c + .5) * cs}" y1="${(c + .5) * cs}" x2="${(c + .5 + dx * (L - (d ? .35 : 0))) * cs}" y2="${(c + .5 + dy * (L - (d ? .35 : 0))) * cs}" stroke="#f59e0b" stroke-width="5" stroke-dasharray="${d ? '' : '6 6'}" pointer-events="none"/>`;
        for (let k = 1; k <= (d || 0); k++) h += `<text x="${(c + .5 + dx * k) * cs}" y="${(c + .5 + dy * k) * cs + 5}" text-anchor="middle" font-size="12" font-weight="800" fill="#b45309" pointer-events="none">${k * cell}</text>` }
      h += `<g transform="translate(${(c + .5) * cs},${(c + .5) * cs})" pointer-events="none"><rect x="-13" y="-15" width="26" height="30" rx="6" fill="#1d4ed8"/><rect x="-9" y="-15" width="18" height="7" rx="2" fill="#e2e8f0"/></g>`;
      S.innerHTML = h; el.querySelector('.scn').textContent = mk.size;
      el.querySelectorAll('.sct tbody tr').forEach((t, i) => t.classList.toggle('cur', i === hi)) };
    if (st.done[b.id]) { ans.forEach(k => mk.add(k)); fb(F, true, b.w || '') }
    draw();
    el.querySelector('.sct tbody').onclick = e => { const t = e.target.closest('tr'); if (!t) return; hi = +t.dataset.i; draw() };
    S.onclick = e => { const r = e.target.closest('rect[data-x]'); if (!r) return; const k = r.dataset.x + ',' + r.dataset.y; if (k === c + ',' + c) return; mk.has(k) ? mk.delete(k) : mk.add(k); F.textContent = ''; draw() };
    el.querySelector('.rs').onclick = () => { mk.clear(); draw() };
    el.querySelector('.chk').onclick = () => { const good = [...mk].filter(k => ans.has(k)).length, bad = mk.size - good, miss = ans.size - good;
      if (!bad && !miss) { el.classList.add('done'); fb(F, true, b.w || 'الخريطة مطابقة للقراءات.'); star(b.id) }
      else fb(F, false, `صحيحة: ${good} · زائدة: ${bad} · ناقصة: ${miss}. ${b.hint || 'عُدّ الخانات من الروبوت في اتجاه كل قراءة: المسافة ÷ ' + cell + ' = عدد الخانات.'}`) };
  },
  filt(el, b) {
    const F = el.querySelector('.fb'), G = el.querySelector('.flg'), D = b.data, N = D.length, mx = b.max || Math.max(...D) * 1.1, log = el.querySelector('.pclog');
    const X = i => 30 + i * 480 / (N - 1), Y = v => 200 - Math.min(v, mx) / mx * 180, lt = b.dir === 'gt' ? (v => v > b.thr) : (v => v < b.thr);
    const filt = (t, k) => D.map((_, i) => { const w = D.slice(Math.max(0, i - k + 1), i + 1); if (t === 'avg') return Math.round(w.reduce((a, v) => a + v, 0) / w.length * 10) / 10; if (t === 'med') { const s = w.slice().sort((a, c) => a - c); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 } return D[i] });
    const draw = (f, stop) => { let h = `<rect width="520" height="220" fill="#fffdf5"/>`;
      for (let v = 0; v <= mx; v += (b.step || 20)) h += `<line x1="30" x2="510" y1="${Y(v)}" y2="${Y(v)}" stroke="#e2e8f0"/><text x="24" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#64748b">${v}</text>`;
      h += `<line x1="${X(b.ev)}" x2="${X(b.ev)}" y1="16" y2="200" stroke="#16a34a" stroke-width="3" stroke-dasharray="5 4"/><line x1="30" x2="510" y1="${Y(b.thr)}" y2="${Y(b.thr)}" stroke="#e11d48" stroke-width="2"/>`;
      h += `<polyline points="${D.map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="#94a3b8" stroke-width="2"/>` + D.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="#94a3b8"/>`).join('');
      if (f) h += `<polyline points="${f.slice(0, stop < 0 ? N : stop + 1).map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="var(--c)" stroke-width="4"/>`;
      if (stop >= 0) h += `<text x="${X(stop)}" y="14" text-anchor="middle" font-size="13" font-weight="800" fill="#e11d48">✋ توقّف</text><line x1="${X(stop)}" x2="${X(stop)}" y1="18" y2="200" stroke="#e11d48" stroke-width="2"/>`;
      G.innerHTML = h };
    draw(); if (st.done[b.id] && b.ans) { el.querySelector('.ft').value = b.ans[0]; el.querySelector('.fk').value = b.ans[1]; const f = filt(b.ans[0], b.ans[1]); draw(f, f.findIndex(lt)); fb(F, true, b.w || '') }
    el.querySelector('.go').onclick = () => { const t = el.querySelector('.ft').value, k = +el.querySelector('.fk').value, f = filt(t, k), s = f.findIndex(lt); draw(f, s);
      const nm = t === 'none' ? FTN.none : `${FTN[t]} (${k})`;
      if (s < 0) { log.insertAdjacentHTML('beforeend', `<li>${nm}: لم يتوقف أبدًا ✗</li>`); fb(F, false, 'الروبوت لم يتوقف واصطدم بالعائق!'); return }
      if (s < b.ev) { log.insertAdjacentHTML('beforeend', `<li>${nm}: توقّف وهمي عند القراءة ${s + 1} ✗</li>`); fb(F, false, b.hint || 'توقّف الروبوت قبل العائق الحقيقي بسبب قراءة خاطئة.'); return }
      if (s - b.ev > b.late) { log.insertAdjacentHTML('beforeend', `<li>${nm}: تأخّر ${s - b.ev} قراءات ✗</li>`); fb(F, false, b.hint2 || 'المرشّح بطيء جدًا: تأخّر الروبوت. جرّب عددًا أقل من القراءات أو مرشّحًا آخر.'); return }
      log.insertAdjacentHTML('beforeend', `<li>${nm}: توقّف بعد ${s - b.ev} قراءة من بداية العائق ✓</li>`); el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) };
  },
  fuse(el, b) {
    const F = el.querySelector('.fb'), sel = el.querySelector('.fz');
    const dec = (r, rule) => { const k = r.filter(Boolean).length; return rule === 'a0' ? r[0] : rule === 'all' ? k === r.length : rule === 'any' ? k > 0 : k * 2 > r.length };
    const run = rule => { let good = 0; el.querySelectorAll('.fzt tbody tr').forEach((tr, i) => { const s = b.scen[i], d = !!dec(s.r, rule), ok = d === !!s.t; if (ok) good++;
      tr.className = ok ? 'ok' : 'no'; tr.querySelector('.fzd').textContent = (d ? 'عائق' : 'لا شيء') + (ok ? ' ✓' : ' ✗') }); return good };
    if (st.done[b.id] && b.ans) { sel.value = b.ans; run(b.ans); fb(F, true, b.w || '') }
    sel.onchange = () => { F.textContent = '' };
    el.querySelector('.go').onclick = () => { if (!sel.value) { F.textContent = 'اختر قاعدة أولًا.'; return } const g = run(sel.value);
      if (g === b.scen.length) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, `أصابت القاعدة في ${g} من ${b.scen.length} مواقف. ${b.hint || ''}`) };
  },
  thr(el, b) {
    const F = el.querySelector('.fb'), I = imgOf(b.img), H = I.length, W = I[0].length, tt = el.querySelector('.tt'), cs = 30, COL = ['#fff', '#fde68a', '#bae6fd', '#bbf7d0', '#fbcfe8', '#ddd6fe'];
    el.querySelector('.th0').innerHTML = I.map((r, y) => r.map((v, x) => `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${gray(v)}"/><text x="${x * cs + 15}" y="${y * cs + 20}" text-anchor="middle" font-size="13" fill="${v > 5 ? '#0d1b2a' : '#fff'}">${v}</text>`).join('')).join('');
    const ok = t => blobs(I.map(r => r.map(v => v >= t ? 1 : 0))).n === b.objects && (!b.need || b.need.includes(t));
    const draw = () => { const t = +tt.value, Bn = I.map(r => r.map(v => v >= t ? 1 : 0)), bl = blobs(Bn);
      el.querySelector('.th1').innerHTML = Bn.map((r, y) => r.map((v, x) => `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${v ? COL[(bl.lab[y][x] - 1) % COL.length] : '#0f172a'}" stroke="#334155" stroke-width=".5"/>`).join('')).join('');
      el.querySelector('.tn2').textContent = bl.n; return bl.n };
    if (st.done[b.id]) { tt.value = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(ok); fb(F, true, b.w || '') }
    draw(); tt.onchange = () => { draw(); F.textContent = '' };
    el.querySelector('.chk').onclick = () => { const t = +tt.value, n = draw();
      if (ok(t)) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, n !== b.objects ? `المطلوب ${b.objects} ${b.objects === 1 ? 'جسم' : 'أجسام'}، والعتبة الحالية تعطي ${n}. ${b.hint || ''}` : (b.hint2 || 'عدد الأجسام صحيح، لكن شكلها ناقص أو فيه أجزاء من الخلفية. جرّب عتبة أخرى.')) };
  },
  conv(el, b) {
    const F = el.querySelector('.fb'), I = imgOf(b.img), cs = 30, ck = el.querySelector('.ck'), okT = {}; let cur = 0, px = null;
    el.querySelector('.cv0').innerHTML = I.map((r, y) => r.map((v, x) => `<rect data-x="${x}" data-y="${y}" x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${gray(v)}" stroke="#94a3b8" stroke-width=".5" style="cursor:pointer"/>`).join('')).join('');
    const tabs = el.querySelector('.mzt');
    const draw = () => { const K = KR[ck.value]; el.querySelector('.cvq').textContent = b.tasks[cur].q;
      el.querySelector('.kgrid').innerHTML = K ? K.k.map(v => `<span class="${v > 0 ? 'p' : v < 0 ? 'n' : ''}">${v}</span>`).join('') + `<i>${K.d > 1 ? `ثم نقسم على ${K.d}` : ''}${K.abs ? ' ونأخذ القيمة دون إشارة' : ''}</i>` : '<i>اختر مرشّحًا</i>';
      const O = K ? convImg(I, K) : null; let h = '';
      if (O) h = O.map((r, y) => r.map((s, x) => `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${gray(convShow(s, K))}" stroke="#94a3b8" stroke-width=".5"/>`).join('')).join('');
      if (px) { const [x, y] = px; h += `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="none" stroke="#f59e0b" stroke-width="4"/>`;
        el.querySelectorAll('.cv0 .hl').forEach(e => e.remove()); el.querySelector('.cv0').insertAdjacentHTML('beforeend', `<rect class="hl" x="${(x - 1) * cs}" y="${(y - 1) * cs}" width="${cs * 3}" height="${cs * 3}" fill="none" stroke="#f59e0b" stroke-width="4" pointer-events="none"/>`);
        if (K) { const H = I.length, W = I[0].length, g = (u, v) => I[Math.max(0, Math.min(H - 1, v))][Math.max(0, Math.min(W - 1, u))], parts = []; let s = 0;
          for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const w = K.k[(j + 1) * 3 + i + 1]; if (w) { parts.push(`${g(x + i, y + j)}×${w}`); s += g(x + i, y + j) * w } }
          el.querySelector('.cvx').textContent = `البكسل المختار: ${parts.join(' + ')} = ${s}${K.d > 1 || K.abs ? ` ← ${K.abs ? '|' + s + '|' : s} ÷ ${K.d} ≈ ${convShow(s, K)}` : ''} (القيم من 0 إلى 9)` } }
      el.querySelector('.cv1').innerHTML = h;
      tabs.querySelectorAll('button').forEach((q, i) => { q.classList.toggle('on', i === cur); q.textContent = `المهمة ${i + 1}${okT[i] ? ' ✓' : ''}` }) };
    if ((b.ks || Object.keys(KR)).includes('id')) ck.value = 'id';
    if (st.done[b.id]) { b.tasks.forEach((_, i) => okT[i] = 1); ck.value = b.tasks[0].ans; fb(F, true, b.w || '') }
    draw();
    tabs.onclick = e => { const x = e.target.closest('[data-m]'); if (!x) return; cur = +x.dataset.m; F.textContent = ''; draw() };
    ck.onchange = () => { F.textContent = ''; draw() };
    el.querySelector('.cv0').onclick = e => { const r = e.target.closest('rect[data-x]'); if (!r) return; px = [+r.dataset.x, +r.dataset.y]; draw() };
    el.querySelector('.chk').onclick = () => { if (!ck.value) { F.textContent = 'اختر مرشّحًا أولًا.'; return }
      if (ck.value === b.tasks[cur].ans) { okT[cur] = 1; draw(); if (b.tasks.every((_, i) => okT[i])) { el.classList.add('done'); fb(F, true, b.w || 'أنجزت كل المهام!'); star(b.id) } else fb(F, true, b.tasks[cur].w || 'انتقل إلى المهمة التالية.') }
      else fb(F, false, b.tasks[cur].h || 'قارن الناتج بالمطلوب، وجرّب مرشّحًا آخر.') };
  },
  blob(el, b) {
    const F = el.querySelector('.fb'), cs = 24;
    const draw = (i, show) => { const f = imgOf(b.frames[i]), W = f[0].length, H = f.length, r = blobCmd(b.frames[i], b); let h = '';
      f.forEach((row, y) => row.forEach((v, x) => h += `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${v ? '#fff' : '#0f172a'}" stroke="#334155" stroke-width=".5"/>`));
      h += `<rect x="${(b.mid[0] + .5) * cs}" y="0" width="${(b.mid[1] - b.mid[0]) * cs}" height="${H * cs}" fill="#16a34a" opacity=".25"/>`;
      for (let x = 0; x < W; x++) h += `<text x="${x * cs + cs / 2}" y="${H * cs + 13}" text-anchor="middle" font-size="11" fill="#64748b">${x}</text>`;
      if (show && r.cx !== null) h += `<line x1="${(r.cx + .5) * cs}" x2="${(r.cx + .5) * cs}" y1="0" y2="${H * cs}" stroke="#e11d48" stroke-width="3"/>`;
      el.querySelector(`.blf[data-i="${i}"]`).innerHTML = h; return r };
    b.frames.forEach((_, i) => draw(i));
    const sels = [...el.querySelectorAll('.blg select')];
    if (st.done[b.id]) { sels.forEach((s, i) => { const r = draw(i, 1); s.value = r.c; s.classList.add('ok') }); fb(F, true, b.w || '') }
    el.querySelector('.chk').onclick = () => { let good = 0, empty = 0;
      sels.forEach((s, i) => { const r = draw(i, 1), sp = s.parentNode.querySelector('.ald'); if (s.value === '') { empty++; return } const ok = +s.value === r.c; if (ok) good++;
        s.classList.toggle('ok', ok); s.classList.toggle('no', !ok); sp.textContent = ` بيضاء ${r.n}${r.cx !== null ? ` · المركز ${Math.round(r.cx * 10) / 10}` : ''}` });
      if (empty) { F.textContent = 'اختر قرارًا لكل صورة.'; return }
      if (good === sels.length) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, `${good} من ${sels.length} صحيحة. الخط الأحمر هو المركز، والمنطقة الخضراء هي «الأمام».`) };
  },
  bandit(el, b) {
    const F = el.querySelector('.fb'), n = b.arms.length, best = b.means.indexOf(Math.max(...b.means));
    const play = (eps, N, R, noise) => { const cnt = Array(n).fill(0), sum = Array(n).fill(0); let tot = 0;
      for (let t = 0; t < N; t++) { let a; if (R() < eps) a = Math.floor(R() * n); else { let bv = -1; a = 0; for (let i = 0; i < n; i++) { const v = cnt[i] ? sum[i] / cnt[i] : 0; if (v > bv) { bv = v; a = i } } }
        const r = Math.max(0, Math.min(10, Math.round(b.means[a] + (R() * 2 - 1) * noise))); cnt[a]++; sum[a] += r; tot += r } return tot };
    if (b.mode === 'eps') {
      const avg = e => { const R = rng6(5); let s = 0; const runs = b.runs || 200; for (let k = 0; k < runs; k++) s += play(e, b.N, R, b.noise ?? 2); return Math.round(s / runs * 10) / 10 };
      const res = b.eps.map(avg), top = b.eps[res.indexOf(Math.max(...res))];
      if (st.done[b.id]) { el.querySelector('.be').value = top; fb(F, true, b.w || '') }
      el.querySelector('.go').onclick = () => { const e = +el.querySelector('.be').value, v = res[b.eps.indexOf(e)];
        el.querySelector('.pclog').insertAdjacentHTML('beforeend', `<li>استكشاف ${Math.round(e * 100)}% ← متوسط مجموع المكافآت: ${v} من ${b.N * 10}</li>`);
        if (e === top) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, b.hint || 'جرّب نسبة أخرى، وقارن المتوسطات في السجل.') };
      return }
    let seed = 3, R = rng6(seed), cnt, sum, tot, left;
    const reset = () => { cnt = Array(n).fill(0); sum = Array(n).fill(0); tot = 0; left = b.N; R = rng6(seed += 17); draw(); el.querySelector('.bdq').hidden = true; el.querySelector('.bdl').textContent = '—'; F.textContent = '' };
    const draw = () => { el.querySelectorAll('.bda').forEach((bt, i) => { bt.querySelector('.bdn').textContent = `جرّبته ${cnt[i]} ${cnt[i] === 1 ? 'مرة' : 'مرات'}`; bt.querySelector('.bdm').textContent = `المتوسط ${cnt[i] ? Math.round(sum[i] / cnt[i] * 10) / 10 : '—'}`; bt.disabled = left <= 0 });
      el.querySelector('.bdr').textContent = left; el.querySelector('.bdt').textContent = tot };
    reset();
    if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.bdg').onclick = e => { const bt = e.target.closest('.bda'); if (!bt || left <= 0) return; const i = +bt.dataset.i, r = Math.max(0, Math.min(10, Math.round(b.means[i] + (R() * 2 - 1) * (b.noise ?? 2))));
      cnt[i]++; sum[i] += r; tot += r; left--; el.querySelector('.bdl').textContent = `${r} من ${b.arms[i]}`; draw(); if (!left) el.querySelector('.bdq').hidden = false };
    el.querySelector('.chk').onclick = () => { const g = el.querySelector('.bdx').value; if (g === '') { F.textContent = 'اختر طريقًا.'; return }
      if (cnt.some(c => !c)) { fb(F, false, 'لم تجرّب كل الطرق! كيف تعرف الأفضل دون أن تجرّب؟ اضغط «جولة جديدة».'); return }
      if (+g !== best) { fb(F, false, `ليس هذا. متوسطاته الحقيقية: ${b.arms.map((a, i) => a + ' ' + b.means[i]).join('، ')}. جرّبت بعضها مرات قليلة جدًا؟ اضغط «جولة جديدة».`); return }
      if (tot < b.goal) { fb(F, false, `عرفت الأفضل، لكن مجموعك ${tot} أقل من ${b.goal}: استكشفت كثيرًا ولم تستغل ما عرفته. جولة جديدة؟`); return }
      el.classList.add('done'); fb(F, true, (b.w || '') + ` مجموعك ${tot}.`); star(b.id) };
    el.querySelector('.again').onclick = reset;
  },
  qgrid(el, b) {
    const F = el.querySelector('.fb'), G = gridOf(b.g.map(r => r.replace('G', 'E'))), S = el.querySelector('.qgs'), cs = 52, W = G.W, H = G.H, log = el.querySelector('.pclog');
    S.setAttribute('viewBox', `0 0 ${W * cs} ${H * cs}`);
    const A = [[0, -1], [1, 0], [0, 1], [-1, 0]], AR = ['↑', '→', '↓', '←'], al = b.alpha || .5, ga = b.gamma || .9, ep = b.eps || .2, rs = b.rs ?? -1;
    let Q, eps0, R, busy = false;
    const reset = () => { Q = {}; eps0 = 0; R = rng6(11); log.innerHTML = ''; draw() };
    const q = s => Q[s] || (Q[s] = [0, 0, 0, 0]), term = (x, y) => G.c[y][x] === 'E' || G.c[y][x] === 'X';
    const bestA = s => { const v = q(s), m = Math.max(...v), c = v.map((x, i) => x === m ? i : -1).filter(i => i >= 0); return c.length === 1 ? c[0] : c[Math.floor(R() * c.length)] };
    const stepF = (x, y, a) => { let nx = x + A[a][0], ny = y + A[a][1]; if (!G.open(nx, ny)) { nx = x; ny = y } const c = G.c[ny][nx]; return [nx, ny, c === 'E' ? (b.rg || 10) : c === 'X' ? -(b.rp || 10) : rs] };
    const draw = (pos, path) => { let h = '';
      G.c.forEach((r, y) => r.forEach((v, x) => { const k = x + ',' + y, vis = Q[k] && Q[k].some(z => z);
        h += `<rect x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${v === '#' ? '#334155' : v === 'E' ? '#fde68a' : v === 'X' ? '#fecaca' : v === 'S' ? '#bbf7d0' : '#f8fafc'}" stroke="#cbd5e1"/>`;
        if (v === 'E') h += `<text x="${(x + .5) * cs}" y="${(y + .5) * cs + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#92400e">🏁 +${b.rg || 10}</text>`;
        else if (v === 'X') h += `<text x="${(x + .5) * cs}" y="${(y + .5) * cs + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#991b1b">⚠ −${b.rp || 10}</text>`;
        else if (v !== '#' && vis) { const m = Math.max(...Q[k]), a = Q[k].indexOf(m); h += `<text x="${(x + .5) * cs}" y="${(y + .5) * cs - 6}" text-anchor="middle" font-size="18" font-weight="800" fill="${m >= 0 ? '#0b5fd6' : '#e11d48'}">${AR[a]}</text><text x="${(x + .5) * cs}" y="${(y + .5) * cs + 16}" text-anchor="middle" font-size="12" fill="#334155">${Math.round(m * 10) / 10}</text>` } }));
      if (path) h += `<polyline points="${path.map(([x, y]) => `${(x + .5) * cs},${(y + .5) * cs}`).join(' ')}" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" opacity=".8"/>`;
      const p = pos || G.s; h += `<circle cx="${(p[0] + .5) * cs}" cy="${(p[1] + .5) * cs}" r="13" fill="#1d4ed8" stroke="#fff" stroke-width="3"/>`;
      S.innerHTML = h; el.querySelector('.qge').textContent = eps0 };
    const episode = rec => { let [x, y] = G.s, tr = [[x, y]], ret = 0;
      for (let t = 0; t < (b.maxT || 60); t++) { const s = x + ',' + y, a = R() < ep ? Math.floor(R() * 4) : bestA(s), [nx, ny, r] = stepF(x, y, a), ns = nx + ',' + ny, tm = term(nx, ny);
        q(s)[a] += al * (r + (tm ? 0 : ga * Math.max(...q(ns))) - q(s)[a]); ret += r; x = nx; y = ny; tr.push([x, y]); if (tm) break }
      eps0++; return { tr, ret, end: G.c[y][x] } };
    reset();
    if (st.done[b.id]) fb(F, true, b.w || '');
    const msg = r => `<li>الحلقة ${eps0}: ${r.tr.length - 1} خطوة، ${r.end === 'E' ? 'وصل إلى الهدف 🏁' : r.end === 'X' ? 'سقط في الحفرة ⚠' : 'لم يصل'} · مجموع المكافأة ${Math.round(r.ret)}</li>`;
    el.querySelector('.q1').onclick = () => { if (busy) return; const r = episode(); log.insertAdjacentHTML('beforeend', msg(r)); let k = 0; busy = true; const f = () => { draw(r.tr[k], r.tr.slice(0, k + 1)); if (++k < r.tr.length) return setTimeout(f, 130); busy = false }; f() };
    el.querySelector('.q20').onclick = () => { if (busy) return; let r; for (let i = 0; i < 20; i++) r = episode(); log.insertAdjacentHTML('beforeend', msg(r)); draw() };
    el.querySelector('.rs').onclick = () => { if (!busy) { reset(); F.textContent = '' } };
    el.querySelector('.qt').onclick = () => { if (busy) return; let [x, y] = G.s; const tr = [[x, y]], seen = new Set();
      for (let t = 0; t < 40; t++) { const s = x + ',' + y; if (seen.has(s)) break; seen.add(s); const v = q(s), a = v.indexOf(Math.max(...v)), [nx, ny] = stepF(x, y, a); x = nx; y = ny; tr.push([x, y]); if (term(x, y)) break }
      let k = 0; busy = true; const f = () => { draw(tr[k], tr.slice(0, k + 1)); if (++k < tr.length) return setTimeout(f, 160); busy = false;
        const end = G.c[y][x]; if (end === 'E') { el.classList.add('done'); fb(F, true, (b.w || '') + ` وصل في ${tr.length - 1} خطوة بعد ${eps0} حلقة تعلّم.`); star(b.id) }
        else fb(F, false, end === 'X' ? 'سقط في الحفرة! يحتاج حلقات تعلّم أكثر.' : eps0 ? 'لم يصل بعد: الأسهم لم تكتمل. درّبه حلقات أكثر.' : 'الروبوت لم يتعلّم شيئًا بعد! شغّل حلقات التعلّم أولًا.') }; f() };
  },
  evo(el, b) {
    const F = el.querySelector('.fb'), P = el.querySelector('.evp'), log = el.querySelector('.evl'), CL = ['#0b5fd6', '#ea580c', '#16a34a', '#7c3aed', '#db2777', '#0891b2'];
    let pop, gen, pick, R, over = false;
    const cl = (v, a, z) => Math.max(a, Math.min(z, v)), mut = g => ({ s: cl(g.s + (R() < .7 ? (R() < .5 ? -10 : 10) : 0), 20, 100), k: cl(Math.round((g.k + (R() < .7 ? (R() < .5 ? -.2 : .2) : 0)) * 10) / 10, .2, 2) });
    const reset = () => { R = rng6(b.seed || 9); pop = Array.from({ length: 6 }, () => ({ s: 20 + Math.floor(R() * 4) * 10, k: Math.round((.2 + Math.floor(R() * 10) * .2) * 10) / 10 })); gen = 1; pick = []; over = false; log.innerHTML = ''; F.textContent = ''; draw() };
    const draw = () => { const pts = pop.map(g => evoPts(g.s, g.k)), bst = Math.max(...pts);
      P.innerHTML = pop.map((g, i) => `<button class="evc ${pick.includes(i) ? 'sel' : ''}" data-i="${i}" style="--k:${CL[i]}"><b>الروبوت ${i + 1}</b><span>السرعة ${g.s}</span><span>المعامل ${g.k}</span><span class="evs"><i style="width:${pts[i]}%"></i></span><strong>${pts[i]} نقطة</strong></button>`).join('');
      el.querySelector('.evg').textContent = gen; el.querySelector('.evb').textContent = bst; return bst };
    reset(); if (st.done[b.id]) fb(F, true, b.w || '');
    P.onclick = e => { const x = e.target.closest('.evc'); if (!x || over) return; const i = +x.dataset.i; pick = pick.includes(i) ? pick.filter(j => j !== i) : [...pick, i].slice(-2); draw() };
    el.querySelector('.again').onclick = reset;
    el.querySelector('.go').onclick = () => { if (over) { F.textContent = 'انتهت الأجيال. اضغط «ابدأ من جديد».'; return } if (pick.length < 2) { F.textContent = 'اختر أبوين أولًا.'; return }
      const [a, c] = pick.map(i => pop[i]), pa = pick.map(i => evoPts(pop[i].s, pop[i].k));
      pop = [a, c, mut({ s: a.s, k: c.k }), mut({ s: c.s, k: a.k }), mut({ s: R() < .5 ? a.s : c.s, k: R() < .5 ? a.k : c.k }), mut({ s: R() < .5 ? a.s : c.s, k: R() < .5 ? a.k : c.k })]; gen++; pick = [];
      const bst = draw(); log.insertAdjacentHTML('beforeend', `<li>الجيل ${gen}: الأبوان (${pa.join(' و ')} نقطة) ← أفضل روبوت الآن ${bst} نقطة</li>`);
      if (bst >= b.goal) { over = true; el.classList.add('done'); fb(F, true, (b.w || '') + ` وصلت إلى ${bst} نقطة في الجيل ${gen}.`); star(b.id) }
      else if (gen >= b.gens) { over = true; fb(F, false, `انتهت ${b.gens} أجيال وأفضل نقاط ${bst}. هل اخترت دائمًا الأفضل أبوين؟ ابدأ من جديد.`) } else F.textContent = '' };
  }
});


/* ===== إضافات الصف السادس - الترم الثاني: cost astar wp pid intent slots ask tcase safe fair ===== */
const TCOST = { '.': 1, 'S': 1, 'E': 1, ':': 2, '~': 4 }, TCOL = { '.': '#f8fafc', ':': '#bbf7d0', '~': '#fde68a', '#': '#334155', 'S': '#bfdbfe', 'E': '#fecaca' };
const N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const dijk = (G, from) => { const D = {}, k = (x, y) => x + ',' + y, Q = [[0, ...from]]; D[k(...from)] = 0;
  while (Q.length) { Q.sort((a, c) => a[0] - c[0]); const [d, x, y] = Q.shift(); if (d > D[k(x, y)]) continue;
    N4.forEach(([dx, dy]) => { const u = x + dx, v = y + dy; if (!G.open(u, v)) return; const nd = d + (TCOST[G.c[v][u]] || 1); if (D[k(u, v)] === undefined || nd < D[k(u, v)]) { D[k(u, v)] = nd; Q.push([nd, u, v]) } }) }
  return D };
const search = (G, m) => { const k = (x, y) => x + ',' + y, h = (x, y) => Math.abs(x - G.e[0]) + Math.abs(y - G.e[1]);
  const g = { [k(...G.s)]: 0 }, par = {}, open = [[...G.s]], closed = new Set(), order = []; let tie = 0; const tb = {}; tb[k(...G.s)] = tie++;
  const f = ([x, y]) => m === 'bfs' ? g[k(x, y)] : m === 'greedy' ? h(x, y) : g[k(x, y)] + h(x, y);
  while (open.length) { open.sort((a, c) => f(a) - f(c) || (m === 'astar' ? h(...a) - h(...c) : 0) || tb[k(...a)] - tb[k(...c)]); const [x, y] = open.shift(), s = k(x, y); if (closed.has(s)) continue; closed.add(s); order.push([x, y]);
    if (x === G.e[0] && y === G.e[1]) break;
    N4.forEach(([dx, dy]) => { const u = x + dx, v = y + dy, t = k(u, v); if (!G.open(u, v) || closed.has(t)) return; const ng = g[s] + 1; if (g[t] === undefined || ng < g[t]) { g[t] = ng; par[t] = s; tb[t] = tie++; open.push([u, v]) } }) }
  const path = []; let c = k(...G.e); if (g[c] === undefined) return { order, path: [], g, h }; while (c) { path.unshift(c.split(',').map(Number)); c = par[c] }
  return { order, path, g, h } };
const SM = { bfs: 'البحث بالموجة (بلا تقدير): يوسّع الأقرب إلى البداية', greedy: 'الجشِع: يوسّع الأقرب إلى الهدف فقط (التقدير)', astar: 'A* (إيه ستار): المسافة المقطوعة + التقدير' };
const pidSim = (c, k) => { const dt = .1, N = c.N || 100; let y = c.y0, v = 0, S = 0, ep = null; const ys = [], hist = [], us = [];
  for (let t = 0; t < N; t++) { hist.push(y); const m = hist[Math.max(0, hist.length - 1 - (c.lagS ?? 2))], e = m - c.T; if (ep === null) ep = e;
    S = Math.max(-(c.iw || 10), Math.min(c.iw || 10, S + e * dt)); let u = k.kp * e + k.ki * S + k.kd * (e - ep) / dt; ep = e; u = Math.max(-100, Math.min(100, u)); us.push(u);
    v += (u * (c.vm || 60) / 100 - v) * (c.a || .15); y -= (v - (c.d || 0)) * dt; ys.push(y) }
  const over = Math.max(0, ...ys.map(q => c.T - q)); let set = 0; for (let i = N - 1; i >= 0; i--) if (Math.abs(ys[i] - c.T) > (c.band || 2)) { set = i + 1; break }
  return { ys, us, over: Math.round(over * 10) / 10, set: Math.round(set * dt * 10) / 10, fin: Math.round(Math.abs(ys[N - 1] - c.T) * 10) / 10 } };
const pidOk = (r, g) => (g.over === undefined || r.over <= g.over) && (g.set === undefined || r.set <= g.set) && (g.fin === undefined || r.fin <= g.fin);
const turnN = a => a === 0 ? 'لا تدُر' : a === 180 ? 'استدر 180°' : a > 0 ? `يمينًا ${a}°` : `يسارًا ${-a}°`;
const intentOf = (s, asg, n) => { const sc = Array(n).fill(0); s.split(/\s+/).forEach(w => { const a = asg[w]; if (a !== undefined && a >= 0) sc[a]++ }); const m = Math.max(...sc); return m === 0 || sc.filter(v => v === m).length > 1 ? -1 : sc.indexOf(m) };
const askAct = (c, T, Lo) => c >= T ? 0 : c >= Lo ? 1 : 2, ASKN = ['ينفّذ مباشرة', 'يسأل: «هل تقصد…؟»', 'يقول: «أعد من فضلك»'];
const askPts = (u, a) => a === 0 ? (u.ok ? 3 : -10) : a === 1 ? (u.ok ? 1 : 2) : -2;
const cmpF = (c, t, d) => c === '<' ? d < t : c === '<=' ? d <= t : c === '>' ? d > t : c === '>=' ? d >= t : c === '==' ? d === t : false;
const cmpN = { '<': 'أقل من', '<=': 'أقل من أو يساوي', '>': 'أكبر من', '>=': 'أكبر من أو يساوي', '==': 'يساوي' };
const fairAcc = (n, k) => Math.round(50 + 45 * (1 - Math.exp(-n / k)));
Object.assign(R, {
  cost: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'جد الطريق الأرخص'}</h3><p>${b.q} <span class="note">اضغط على خانة مجاورة لآخر خانة في طريقك لتمدّه، واضغط على آخر خانة لتتراجع.</span></p>
    <div class="mzw"><div><svg class="mzs cos" role="img" aria-label="خريطة الأرض"></svg><p class="kleg"><span><i style="background:#f8fafc;border:1px solid #cbd5e1"></i>طريق ممهّد: 1</span><span><i style="background:#bbf7d0"></i>عشب: 2</span><span><i style="background:#fde68a"></i>رمل: 4</span><span><i style="background:#334155"></i>جدار</span></p></div>
    <div><p class="rd">تكلفة طريقك: <b class="cst">0</b> · عدد الخطوات: <b class="csn">0</b></p><div class="cmd"><button class="pri chk">✓ تحقّق</button><button class="rs">⟲ امسح الطريق</button>${b.wave ? '<button class="cwv">🌊 أظهر تكلفة الوصول</button>' : ''}</div>
    <p class="note">${b.note || 'التكلفة = مجموع تكاليف الخانات التي يدخلها الروبوت. الأقصر ليس دائمًا الأرخص!'}</p><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  astar: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'قارن طرق البحث'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="mzs ass" role="img" aria-label="خريطة البحث"></svg><p class="kleg"><span><i style="background:#bfdbfe"></i>خانة فحصها البحث</span><span><i style="background:var(--c)"></i>الطريق الذي وجده</span></p></div>
    <div><div class="rule"><div>طريقة البحث: <select class="asm" aria-label="طريقة البحث">${(b.ms || ['bfs', 'greedy', 'astar']).map(m => `<option value="${m}">${SM[m]}</option>`).join('')}</select></div></div>
    <div class="cmd"><button class="pri go">▶ ابحث</button><button class="st1">خطوة واحدة</button></div><p class="rd">الخانات المفحوصة: <b class="asn">0</b> · طول الطريق: <b class="asl">—</b></p>
    <p class="note">في A* الرقم الكبير في الخانة = المسافة من البداية + تقدير المسافة إلى الهدف (عدد الخانات أفقيًا وعموديًا، كأن لا جدران).</p><ol class="pclog"></ol>
    <div class="kq asq" hidden>${b.ask || 'أي طريقة وجدت أقصر طريق وفحصت أقل عدد من الخانات؟'} <select class="asx" aria-label="الإجابة"><option value="">؟</option>${(b.ms || ['bfs', 'greedy', 'astar']).map(m => `<option value="${m}">${SM[m].split(':')[0]}</option>`).join('')}</select> <button class="pri ack">✓ تحقّق</button></div></div></div><div class="fb"></div></div>`,
  wp: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'حوّل الطريق إلى أوامر'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="mzs wps" role="img" aria-label="المسار ونقاط الطريق"></svg><p class="note">كل مربع في الشبكة = ${b.grid || 20} سم. الروبوت يبدأ عند «أ» ووجهه إلى الأعلى.</p></div>
    <div>${b.pts.slice(1).map((p, i) => `<div class="kq">من ${NB[i] || i + 1} إلى ${NB[i + 1] || i + 2}: <select class="wpt" data-i="${i}" aria-label="الدوران ${i + 1}">${[0, 45, 90, 135, 180, -45, -90, -135].map(a => `<option value="${a}">${turnN(a)}</option>`).join('')}</select> ثم تقدّم <input class="wpd" data-i="${i}" type="number" inputmode="decimal" min="0" step="1" aria-label="المسافة ${i + 1}"> سم <span class="ald"></span></div>`).join('')}
    <div class="cmd"><button class="pri go">▶ نفّذ الأوامر</button></div><p class="note">${b.note || 'الدوران يُحسب من اتجاه الروبوت الحالي، لا من أعلى الورقة. القطر في مربع ضلعه 20 سم ≈ 28 سم (الضلع × 1.41).'}</p><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  pid: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اضبط المتحكّم'}</h3><p>${b.q}</p>
    ${b.tasks.length > 1 ? `<div class="cmd mzt">${b.tasks.map((t, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">${t.n || 'المهمة ' + (i + 1)} <span class="ald"></span></button>`).join('')}</div>` : ''}<p class="rd pdq"></p>
    <svg class="pds" viewBox="0 0 520 70" role="img" aria-label="الروبوت والجدار"></svg>
    <svg class="pcg pdg" viewBox="0 0 520 220" role="img" aria-label="رسم المسافة مع الزمن"></svg><p class="kleg"><span><i style="background:var(--c)"></i>${b.yl || 'المسافة عن الجدار'}</span><span><i style="background:#16a34a"></i>الهدف ${b.c.T} سم ± ${b.c.band || 2}</span></p>
    <div class="mzw"><div class="rule pdr">${['kp', 'ki', 'kd'].map(k => `<div class="pk-${k}"><b>${k === 'kp' ? 'P' : k === 'ki' ? 'I' : 'D'}</b> ${k === 'kp' ? 'المعامل التناسبي' : k === 'ki' ? 'معامل التكامل (الذاكرة)' : 'معامل التفاضل (المكبح)'}: <select data-k="${k}" aria-label="${k}"></select></div>`).join('')}
    <div class="note" style="background:none">القوة = P × الخطأ ${b.noI ? '' : '+ I × مجموع الأخطاء '}${b.noD ? '' : '+ D × تغيّر الخطأ'}</div></div>
    <div><div class="cmd"><button class="pri go">▶ شغّل</button></div><table class="fst pdt"><tbody><tr><th>التجاوز (اقترب أكثر من الهدف)</th><td class="p1">—</td></tr><tr><th>زمن الاستقرار</th><td class="p2">—</td></tr><tr><th>الخطأ في النهاية</th><td class="p3">—</td></tr></tbody></table><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  intent: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'علّم الروبوت الكلمات المفتاحية'}</h3><p>${b.q} <span class="note">اضغط على الكلمة مرة بعد مرة لتغيّر النيّة التي تدلّ عليها.</span></p>
    <p class="kleg">${b.ints.map((n, i) => `<span><i style="background:${IC[i]}"></i>${n}</span>`).join('')}<span><i style="background:var(--soft);border:1px solid var(--line)"></i>كلمة لا تدلّ على شيء</span></p>
    <div class="itw"></div><div class="cmd"><button class="pri go">▶ اختبر الجمل</button></div>
    <div class="trt"><table class="fst itt"><thead><tr><th>الجملة</th><th>المقصود</th><th>فهم الروبوت</th></tr></thead><tbody>${b.tests.map(t => `<tr><td>${t.s}</td><td>${t.want < 0 ? 'لم أفهم' : b.ints[t.want]}</td><td class="itd">—</td></tr>`).join('')}</tbody></table></div>
    <p class="note">قاعدة الروبوت: يعدّ كلمات كل نيّة في الجملة، ويختار النيّة صاحبة العدد الأكبر. إذا لم يجد كلمة أو تساوت نيّتان يقول «لم أفهم».</p><div class="fb"></div></div>`,
  slots: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'استخرج تفاصيل الأمر'}</h3><p>${b.q} <span class="note">اضغط على الكلمة لتغيّر نوعها.</span></p>
    <p class="kleg">${b.types.map((n, i) => `<span><i style="background:${IC[i]}"></i>${n}</span>`).join('')}</p>
    ${b.sents.map((s, i) => `<div class="slr" data-i="${i}"><div class="itw">${s.w.map((w, j) => `<button class="itc" data-j="${j}">${w}</button>`).join('')}</div><p class="rd">رد الروبوت: <b class="slx">—</b></p></div>`).join('')}
    <div class="cmd"><button class="pri chk">✓ تحقّق</button></div><div class="fb"></div></div>`,
  ask: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'متى ينفّذ ومتى يسأل؟'}</h3><p>${b.q}</p>
    <div class="mzw"><div class="rule"><div><b>إذا</b> الثقة ≥ <select class="akh" aria-label="عتبة التنفيذ">${opt(b.hi.map(v => v + '%'))}</select> <b>فإن</b> نفّذ</div><div><b>وإلا إذا</b> الثقة ≥ <select class="akl" aria-label="عتبة السؤال">${opt(b.lo.map(v => v + '%'))}</select> <b>فإن</b> اسأل للتأكيد</div><div><b>وإلا</b> اطلب الإعادة</div></div>
    <div><p class="note">النقاط: تنفيذ صحيح +3 · تنفيذ خاطئ −10 · سؤال وكان السماع صحيحًا +1 · سؤال أنقذنا من خطأ +2 · طلب إعادة −2. الهدف: ${b.goal} نقطة أو أكثر.</p><div class="cmd"><button class="pri go">▶ شغّل على الأوامر</button></div><p class="rd">النقاط: <b class="akp">—</b></p></div></div>
    <div class="trt"><table class="fst akt"><thead><tr><th>قال الطالب</th><th>سمع الروبوت</th><th>الثقة</th><th>تصرّف الروبوت</th><th>النقاط</th></tr></thead><tbody>${b.utt.map(u => `<tr><td>${u.said}</td><td>${u.heard}</td><td>${u.c}%</td><td class="ak1">—</td><td class="ak2">—</td></tr>`).join('')}</tbody></table></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  tcase: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اصطد الأخطاء بالاختبارات'}</h3><p>${b.q}</p>
    <div class="rule"><div><b>المطلوب</b> ${b.spec.txt || `يتوقف الروبوت إذا كانت المسافة ${cmpN[b.spec.cmp]} ${b.spec.t} سم، وإلا يتقدّم.`}</div></div>
    <div class="kq">قيمة الاختبار (المسافة): <input class="tci" type="number" inputmode="numeric" min="0" max="400" step="1" aria-label="قيمة الاختبار"> سم <button class="pri add">＋ أضف الاختبار</button> <button class="rs">⟲ امسح الاختبارات</button> <span class="ald tcn"></span></div>
    <div class="trt"><table class="fst tct"><thead><tr><th>الاختبار</th><th>المتوقّع</th>${b.progs.map((p, i) => `<th>البرنامج ${NB[i] || i + 1}<br><small>${p.cmp ? `إذا المسافة ${cmpN[p.cmp]} ${p.t} ← توقّف` : ''}</small></th>`).join('')}</tr></thead><tbody></tbody><tfoot><tr><th colspan="2">هل اصطدناه؟</th>${b.progs.map(() => `<td class="tcc">—</td>`).join('')}</tr></tfoot></table></div>
    <p class="note">${b.note || `البرامج كتبها فريق مستعجل، وكلها فيها خطأ. الهدف: اصطياد كل البرامج بـ ${b.max} اختبارات أو أقل.`}</p><div class="fb"></div></div>`,
  safe: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'أضف قواعد الأمان'}</h3><p>${b.q}</p>
    <div class="sfr">${b.rules.map((r, i) => `<label class="dfm"><input type="checkbox" data-i="${i}"> ${r.n}</label>`).join('')}</div>
    <div class="cmd"><button class="pri go">▶ شغّل المواقف</button></div>
    <div class="trt"><table class="fst sft"><thead><tr><th>الموقف</th><th>ماذا حدث؟</th><th>النتيجة</th></tr></thead><tbody>${b.scen.map(s => `<tr><td>${s.n}</td><td class="sf1">—</td><td class="sf2">—</td></tr>`).join('')}</tbody></table></div><div class="fb"></div></div>`,
  fair: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'وزّع أمثلة التدريب بعدل'}</h3><p>${b.q}</p>
    <div class="mzw"><div class="rule">${b.groups.map((g, i) => `<div>${g.n}: <select class="frs" data-i="${i}" aria-label="أمثلة ${g.n}">${opt(Array.from({ length: Math.floor(b.budget / (b.step || 10)) + 1 }, (_, k) => k * (b.step || 10)), g.start ?? 0)}</select> مثالًا</div>`).join('')}
    <div>المجموع: <b class="frt">0</b> من ${b.budget}</div></div>
    <div><div class="cmd"><button class="pri go">▶ درّب واختبر</button></div><div class="frb"></div><p class="rd">الدقة العامة على كل الطلاب: <b class="fro">—</b> · أضعف مجموعة: <b class="frm">—</b></p><p class="note">${b.note || ''}الهدف: كل مجموعة ${b.goal}% أو أكثر.</p></div></div><ol class="pclog"></ol><div class="fb"></div></div>`
});
const IC = ['#0b5fd6', '#ea580c', '#16a34a', '#7c3aed', '#db2777'];
Object.assign(B, {
  cost(el, b) {
    const F = el.querySelector('.fb'), G = gridOf(b.g), S = el.querySelector('.cos'), cs = 48, log = el.querySelector('.pclog'), D = dijk(G, G.s), best = D[G.e.join(',')];
    let path = [G.s.slice()], wave = false; S.setAttribute('viewBox', `0 0 ${G.W * cs} ${G.H * cs}`);
    const cost = () => path.slice(1).reduce((a, [x, y]) => a + (TCOST[G.c[y][x]] || 1), 0);
    const draw = () => { let h = ''; G.c.forEach((r, y) => r.forEach((v, x) => { h += `<rect data-x="${x}" data-y="${y}" x="${x * cs}" y="${y * cs}" width="${cs}" height="${cs}" fill="${TCOL[v] || '#f8fafc'}" stroke="#cbd5e1" style="cursor:pointer"/>`;
        if (v !== '#' && v !== 'S' && v !== 'E') h += `<text x="${x * cs + 7}" y="${y * cs + 15}" font-size="11" fill="#64748b" pointer-events="none">${TCOST[v]}</text>`;
        if (wave && D[x + ',' + y] !== undefined && v !== 'S') h += `<text x="${(x + .5) * cs}" y="${(y + .5) * cs + 7}" text-anchor="middle" font-size="18" font-weight="800" fill="#7c3aed" pointer-events="none">${D[x + ',' + y]}</text>` }));
      h += `<polyline points="${path.map(([x, y]) => `${(x + .5) * cs},${(y + .5) * cs}`).join(' ')}" fill="none" stroke="var(--c)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity=".8" pointer-events="none"/>`;
      h += `<text x="${(G.s[0] + .5) * cs}" y="${(G.s[1] + .5) * cs + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#1e3a8a" pointer-events="none">🤖</text><text x="${(G.e[0] + .5) * cs}" y="${(G.e[1] + .5) * cs + 6}" text-anchor="middle" font-size="16" pointer-events="none">📦</text>`;
      S.innerHTML = h; el.querySelector('.cst').textContent = cost(); el.querySelector('.csn').textContent = path.length - 1 };
    if (st.done[b.id]) fb(F, true, b.w || '');
    draw();
    S.onclick = e => { const r = e.target.closest('rect[data-x]'); if (!r) return; const x = +r.dataset.x, y = +r.dataset.y, [lx, ly] = path[path.length - 1];
      if (x === lx && y === ly) { if (path.length > 1) path.pop(); draw(); return }
      if (lx === G.e[0] && ly === G.e[1]) { F.textContent = 'وصلت إلى الهدف. تحقّق، أو تراجع لتغيّر الطريق.'; return }
      if (Math.abs(x - lx) + Math.abs(y - ly) !== 1 || !G.open(x, y)) { F.textContent = 'اختر خانة مجاورة (ليست جدارًا) لآخر خانة في طريقك.'; return }
      if (path.some(([a, c]) => a === x && c === y)) { F.textContent = 'هذه الخانة في طريقك من قبل.'; return }
      path.push([x, y]); F.textContent = ''; draw() };
    el.querySelector('.rs').onclick = () => { path = [G.s.slice()]; F.textContent = ''; draw() };
    const wv = el.querySelector('.cwv'); if (wv) wv.onclick = () => { wave = !wave; draw() };
    el.querySelector('.chk').onclick = () => { const [lx, ly] = path[path.length - 1];
      if (lx !== G.e[0] || ly !== G.e[1]) { fb(F, false, 'الطريق لم يصل إلى الصندوق بعد.'); return }
      const c = cost(); log.insertAdjacentHTML('beforeend', `<li>طريق من ${path.length - 1} خطوة، تكلفته ${c} ${c === best ? '✓' : '✗'}</li>`);
      if (c === best) { el.classList.add('done'); fb(F, true, (b.w || '') + ` تكلفة ${best} هي الأقل.`); star(b.id) } else fb(F, false, b.hint || `يوجد طريق أرخص من ${c}. هل يمكنك تجنّب الرمل؟`) };
  },
  astar(el, b) {
    const F = el.querySelector('.fb'), G = gridOf(b.g), S = el.querySelector('.ass'), cs = 44, log = el.querySelector('.pclog'), tried = new Set(), best = search(G, 'bfs').path.length;
    let busy = false, res = null, k = 0; S.setAttribute('viewBox', `0 0 ${G.W * cs} ${G.H * cs}`);
    const draw = () => { let h = cellsSvg(G, cs); const m = el.querySelector('.asm').value;
      if (res) { res.order.slice(0, k).forEach(([x, y]) => { const s = x + ',' + y; h += `<rect x="${x * cs + 3}" y="${y * cs + 3}" width="${cs - 6}" height="${cs - 6}" rx="6" fill="#bfdbfe" opacity=".85"/>`;
          if (G.c[y][x] === '.') h += `<text x="${(x + .5) * cs}" y="${(y + .5) * cs + 6}" text-anchor="middle" font-size="${m === 'astar' ? 15 : 14}" font-weight="800" fill="#1e3a8a">${m === 'bfs' ? res.g[s] : m === 'greedy' ? res.h(x, y) : res.g[s] + res.h(x, y)}</text>` });
        if (k >= res.order.length && res.path.length) h += `<polyline points="${res.path.map(([x, y]) => `${(x + .5) * cs},${(y + .5) * cs}`).join(' ')}" fill="none" stroke="var(--c)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>` }
      S.innerHTML = h; el.querySelector('.asn').textContent = res ? Math.min(k, res.order.length) : 0; el.querySelector('.asl').textContent = res && k >= res.order.length ? (res.path.length - 1) + ' خطوة' : '—' };
    draw();
    const fin = () => { const m = el.querySelector('.asm').value; tried.add(m); busy = false; draw();
      log.insertAdjacentHTML('beforeend', `<li>${SM[m].split(':')[0]}: فحص ${res.order.length} خانة، وطول الطريق ${res.path.length - 1} ${res.path.length === best ? '(أقصر طريق ✓)' : '(ليس الأقصر ✗)'}</li>`);
      if ((b.ms || ['bfs', 'greedy', 'astar']).every(x => tried.has(x))) el.querySelector('.asq').hidden = false; else F.textContent = `جرّبت ${tried.size} من ${(b.ms || ['bfs', 'greedy', 'astar']).length} طرق. غيّر الطريقة وابحث مرة أخرى.` };
    el.querySelector('.asm').onchange = () => { if (!busy) { res = null; k = 0; draw() } };
    el.querySelector('.go').onclick = () => { if (busy) return; res = search(G, el.querySelector('.asm').value); k = 0; busy = true; const f = () => { k++; draw(); if (k < res.order.length) return setTimeout(f, 90); fin() }; f() };
    el.querySelector('.st1').onclick = () => { if (busy) return; if (!res || k >= res.order.length) { res = search(G, el.querySelector('.asm').value); k = 0 } k++; draw(); if (k >= res.order.length) fin() };
    if (st.done[b.id]) { el.querySelector('.asq').hidden = false; el.querySelector('.asx').value = b.ans || 'astar'; fb(F, true, b.w || '') }
    el.querySelector('.ack').onclick = () => { const v = el.querySelector('.asx').value; if (v === (b.ans || 'astar')) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, 'قارن الأرقام في السجل: طول الطريق أولًا، ثم عدد الخانات المفحوصة.') };
  },
  wp(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.wps'), P = b.pts, gr = b.grid || 20, sc = 2, log = el.querySelector('.pclog'), tol = b.tol || 3;
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs) - gr, x1 = Math.max(...xs) + gr, y0 = Math.min(...ys) - gr, y1 = Math.max(...ys) + gr;
    const X = x => (x - x0) * sc, Y = y => (y1 - y) * sc; S.setAttribute('viewBox', `0 0 ${(x1 - x0) * sc} ${(y1 - y0) * sc}`);
    const need = P.slice(1).map((p, i) => { const q = P[i]; return { d: Math.round(Math.hypot(p[0] - q[0], p[1] - q[1])), h: (Math.round(Math.atan2(p[0] - q[0], p[1] - q[1]) * 180 / Math.PI) + 360) % 360 } });
    const draw = (tr, rob) => { let h = '';
      for (let x = x0; x <= x1; x += gr) h += `<line x1="${X(x)}" x2="${X(x)}" y1="0" y2="${(y1 - y0) * sc}" stroke="#e2e8f0"/>`; for (let y = y0; y <= y1; y += gr) h += `<line y1="${Y(y)}" y2="${Y(y)}" x1="0" x2="${(x1 - x0) * sc}" stroke="#e2e8f0"/>`;
      (b.obs || []).forEach(([a, c, w, z]) => h += `<rect x="${X(a)}" y="${Y(c + z)}" width="${w * sc}" height="${z * sc}" fill="#334155" rx="4"/>`);
      h += `<polyline points="${P.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="8 6"/>`;
      P.forEach((p, i) => h += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="13" fill="${i === P.length - 1 ? '#ffc928' : '#fff'}" stroke="#0d1b2a" stroke-width="2"/><text x="${X(p[0])}" y="${Y(p[1]) + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#0d1b2a">${NB[i] || i + 1}</text>`);
      if (tr) h += `<polyline points="${tr.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="var(--c)" stroke-width="4"/>`;
      const [rx, ry, rh] = rob || [P[0][0], P[0][1], 0]; h += `<g transform="translate(${X(rx)},${Y(ry)}) rotate(${rh})"><rect x="-12" y="-14" width="24" height="28" rx="6" fill="#1d4ed8"/><rect x="-8" y="-14" width="16" height="7" rx="2" fill="#e2e8f0"/></g>`;
      S.innerHTML = h };
    draw();
    if (st.done[b.id]) { let hd = 0; need.forEach((n, i) => { let t = ((n.h - hd + 540) % 360) - 180; el.querySelectorAll('.wpt')[i].value = t === -180 ? 180 : t; el.querySelectorAll('.wpd')[i].value = n.d; hd = n.h }); fb(F, true, b.w || '') }
    let busy = false;
    el.querySelector('.go').onclick = () => { if (busy) return; const T = [...el.querySelectorAll('.wpt')].map(s => +s.value), Dd = [...el.querySelectorAll('.wpd')].map(s => +s.value);
      if (Dd.some(d => !(d > 0))) { F.textContent = 'اكتب كل المسافات أولًا.'; return }
      let x = P[0][0], y = P[0][1], hd = 0; const fr = [], tr = [[x, y]], err = []; fr.push([x, y, hd, tr.slice()]);
      T.forEach((t, i) => { const h0 = hd; for (let s = 1; s <= 6; s++) fr.push([x, y, h0 + t * s / 6, tr.slice()]); hd = (h0 + t + 360) % 360;
        const xa = x, ya = y; for (let s = 1; s <= 12; s++) { x = xa + Dd[i] * s / 12 * Math.sin(hd * Math.PI / 180); y = ya + Dd[i] * s / 12 * Math.cos(hd * Math.PI / 180); if (s === 12) tr.push([x, y]); fr.push([x, y, hd, [...tr, [x, y]]]) }
        err.push(Math.round(Math.hypot(x - P[i + 1][0], y - P[i + 1][1]))) });
      let k = 0; busy = true; const f = () => { const [a, c, h, t] = fr[k]; draw(t, [a, c, h]); if (++k < fr.length) return setTimeout(f, 35); busy = false;
        const bad = err.findIndex(e => e > tol); el.querySelectorAll('.kq .ald').forEach((s, i) => { if (i < err.length) { s.textContent = err[i] <= tol ? '✓' : `بعيد ${err[i]} سم`; s.style.color = err[i] <= tol ? 'var(--ok)' : 'var(--bad)' } });
        log.insertAdjacentHTML('beforeend', `<li>${bad < 0 ? `وصل إلى ${NB[P.length - 1]} ✓` : `ابتعد عن النقطة ${NB[bad + 1]} بمقدار ${err[bad]} سم ✗`}</li>`);
        if (bad < 0) { el.classList.add('done'); fb(F, true, b.w || 'كل الأوامر صحيحة!'); star(b.id) } else fb(F, false, b.hint || 'راجع اتجاه الروبوت بعد كل دوران، ثم احسب المسافة بعدد المربعات.') }; f() };
  },
  pid(el, b) {
    const F = el.querySelector('.fb'), G = el.querySelector('.pdg'), Sg = el.querySelector('.pds'), log = el.querySelector('.pclog'), ok = {}; let ti = 0, busy = false;
    const T = () => b.tasks[ti], C = () => ({ ...b.c, ...(T().c || {}) });
    const sels = el.querySelectorAll('.pdr select');
    const setup = () => { const t = T(); el.querySelector('.pdq').innerHTML = `${t.q || ''} <b>الشرط: ${[t.goal.over !== undefined ? `التجاوز ≤ ${t.goal.over} سم` : '', t.goal.set !== undefined ? `الاستقرار ≤ ${t.goal.set} ث` : '', t.goal.fin !== undefined ? `الخطأ في النهاية ≤ ${t.goal.fin} سم` : ''].filter(Boolean).join(' · ')}</b>`;
      sels.forEach(s => { const k = s.dataset.k, o = (t.opts || b.opts)[k] || [0]; s.innerHTML = opt(o, (ok[ti] || {})[k] ?? o[0]); s.closest('div').hidden = o.length === 1 && o[0] === 0 && !(t.show || []).includes(k) });
      el.querySelectorAll('.mzt button').forEach((x, i) => x.classList.toggle('on', i === ti)); draw() };
    const draw = (r, n) => { const c = C(), N = c.N || 100, mx = Math.max(c.y0, c.T) * 1.15, Xg = i => 40 + i * 470 / N, Yg = v => 200 - Math.max(0, Math.min(v, mx)) / mx * 185;
      let h = `<rect width="520" height="220" fill="#fffdf5"/><rect x="40" y="${Yg(c.T + (c.band || 2))}" width="470" height="${Yg(c.T - (c.band || 2)) - Yg(c.T + (c.band || 2))}" fill="#bbf7d0" opacity=".6"/>`;
      for (let v = 0; v <= mx; v += 10) h += `<line x1="40" x2="510" y1="${Yg(v)}" y2="${Yg(v)}" stroke="#e2e8f0"/><text x="34" y="${Yg(v) + 4}" text-anchor="end" font-size="11" fill="#64748b">${v}</text>`;
      for (let s = 0; s <= N / 10; s++) h += `<text x="${Xg(s * 10)}" y="214" text-anchor="middle" font-size="11" fill="#64748b">${s}ث</text>`;
      h += `<line x1="40" x2="510" y1="${Yg(c.T)}" y2="${Yg(c.T)}" stroke="#16a34a" stroke-width="2" stroke-dasharray="6 4"/>`;
      if (r) h += `<polyline points="${[c.y0, ...r.ys.slice(0, n)].map((v, i) => Xg(i) + ',' + Yg(v)).join(' ')}" fill="none" stroke="var(--c)" stroke-width="3.5"/>`;
      G.innerHTML = h; const y = r ? r.ys[Math.max(0, n - 1)] : c.y0, Xs = v => 40 + (1 - Math.min(v, mx) / mx) * 440;
      Sg.innerHTML = `<rect width="520" height="70" fill="#fffdf5"/><rect x="484" y="4" width="22" height="62" fill="#94a3b8"/><text x="474" y="40" text-anchor="end" font-size="12" fill="#334155">${b.wall || 'الجدار'}</text><line x1="${Xs(c.T)}" x2="${Xs(c.T)}" y1="6" y2="64" stroke="#16a34a" stroke-width="3" stroke-dasharray="5 4"/>${c.d ? `<text x="60" y="16" font-size="12" fill="#b45309" font-weight="800">${b.dn || '⇠ منحدر يدفع الروبوت إلى الخلف'}</text>` : ''}<g transform="translate(${Math.max(20, 484 - (484 - Xs(y)))},42)"><rect x="-40" y="-16" width="40" height="28" rx="7" fill="#1d4ed8"/><rect x="-6" y="-12" width="8" height="10" rx="2" fill="#e2e8f0"/><circle cx="-30" cy="13" r="6" fill="#111"/><circle cx="-10" cy="13" r="6" fill="#111"/></g>` };
    const mark = () => { el.querySelectorAll('.mzt .ald').forEach((s, i) => s.textContent = ok[i] ? '✓' : '') };
    el.querySelectorAll('.mzt button').forEach(x => x.onclick = () => { if (busy) return; ti = +x.dataset.m; F.textContent = ''; setup() });
    if (st.done[b.id]) { b.tasks.forEach((t, i) => ok[i] = t.ans ? { kp: t.ans[0], ki: t.ans[1], kd: t.ans[2] } : 1); fb(F, true, b.w || '') }
    setup(); mark();
    el.querySelector('.go').onclick = () => { if (busy) return; const k = {}; sels.forEach(s => k[s.dataset.k] = +s.value); const r = pidSim(C(), k), t = T(), good = pidOk(r, t.goal);
      let n = 0; busy = true; const f = () => { n += 2; draw(r, n); if (n < r.ys.length) return setTimeout(f, 22); busy = false;
        const td = (c, v, lim, u) => { const e = el.querySelector(c); e.textContent = v + ' ' + u; e.style.color = lim === undefined ? '' : v <= lim ? 'var(--ok)' : 'var(--bad)' };
        td('.p1', r.over, t.goal.over, 'سم'); td('.p2', r.set >= (C().N || 100) / 10 ? 'لم يستقر' : r.set, t.goal.set === undefined ? undefined : r.set >= (C().N || 100) / 10 ? -1 : t.goal.set, r.set >= (C().N || 100) / 10 ? '' : 'ث'); td('.p3', r.fin, t.goal.fin, 'سم');
        log.insertAdjacentHTML('beforeend', `<li>${b.tasks.length > 1 ? (t.n || 'المهمة ' + (ti + 1)) + ': ' : ''}P=${k.kp}${b.noI ? '' : ' I=' + k.ki}${b.noD ? '' : ' D=' + k.kd} ← تجاوز ${r.over} سم، استقرار ${r.set} ث، خطأ نهائي ${r.fin} سم ${good ? '✓' : '✗'}</li>`);
        if (good) { ok[ti] = k; mark(); if (b.tasks.every((_, i) => ok[i])) { el.classList.add('done'); fb(F, true, b.w || 'المتحكّم مضبوط!'); star(b.id) } else fb(F, true, 'نجحت هذه المهمة. انتقل إلى المهمة التالية.') }
        else fb(F, false, t.hint || (r.over > (t.goal.over ?? 99) ? 'الروبوت يتجاوز الهدف: قلّل P أو زِد D.' : r.fin > (t.goal.fin ?? 99) ? 'يبقى خطأ في النهاية: هنا يفيد I.' : 'الروبوت بطيء: جرّب P أكبر مع D مناسب.')) }; f() };
  },
  intent(el, b) {
    const F = el.querySelector('.fb'), W = el.querySelector('.itw'), n = b.ints.length, asg = {};
    b.words.forEach(w => asg[w] = -1); if (st.done[b.id] && b.ans) Object.assign(asg, b.ans);
    const draw = () => { W.innerHTML = b.words.map(w => `<button class="itc" data-w="${w}" style="${asg[w] >= 0 ? `background:${IC[asg[w]]};color:#fff;border-color:${IC[asg[w]]}` : ''}">${w}</button>`).join('') };
    draw(); if (st.done[b.id]) fb(F, true, b.w || '');
    W.onclick = e => { const x = e.target.closest('.itc'); if (!x) return; const w = x.dataset.w; asg[w] = asg[w] + 1 >= n ? -1 : asg[w] + 1; draw() };
    el.querySelector('.go').onclick = () => { let good = 0; el.querySelectorAll('.itt tbody tr').forEach((tr, i) => { const t = b.tests[i], g = intentOf(t.s, asg, n), o = g === t.want; if (o) good++;
      tr.className = o ? 'ok' : 'no'; tr.querySelector('.itd').textContent = (g < 0 ? 'لم أفهم' : b.ints[g]) + (o ? ' ✓' : ' ✗') });
      if (good === b.tests.length) { el.classList.add('done'); fb(F, true, b.w || 'فهم الروبوت كل الجمل!'); star(b.id) } else fb(F, false, `فهم ${good} من ${b.tests.length}. ${b.hint || 'هل جعلت كلمة عامة (تأتي مع كل النيّات) كلمة مفتاحية؟'}`) };
  },
  slots(el, b) {
    const F = el.querySelector('.fb'), tg = b.sents.map(s => s.w.map(() => -1)), n = b.types.length;
    if (st.done[b.id]) b.sents.forEach((s, i) => tg[i] = s.ans.slice());
    const reply = i => { const s = b.sents[i], got = b.types.map((_, k) => s.w.filter((_, j) => tg[i][j] === k).join(' '));
      const miss = (b.need || b.types.map((_, k) => k)).find(k => !got[k]); return miss !== undefined ? `❓ ${b.ask[miss]}` : `✅ ${b.say(got)}` };
    const draw = () => el.querySelectorAll('.slr').forEach(r => { const i = +r.dataset.i; r.querySelectorAll('.itc').forEach(x => { const v = tg[i][+x.dataset.j]; x.style.cssText = v >= 0 ? `background:${IC[v]};color:#fff;border-color:${IC[v]}` : '' }); r.querySelector('.slx').textContent = reply(i) });
    b.say = b.say || (g => g.filter(Boolean).join(' · ')); if (typeof b.say === 'string') { const t = b.say; b.say = g => t.replace(/\{(\d)\}/g, (_, k) => g[k] || (b.def || [])[k] || '') }
    draw(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelectorAll('.slr').forEach(r => r.onclick = e => { const x = e.target.closest('.itc'); if (!x) return; const i = +r.dataset.i, j = +x.dataset.j; tg[i][j] = tg[i][j] + 1 >= n ? -1 : tg[i][j] + 1; F.textContent = ''; draw() });
    el.querySelector('.chk').onclick = () => { let bad = 0; b.sents.forEach((s, i) => s.ans.forEach((a, j) => { if (tg[i][j] !== a) bad++ }));
      if (!bad) { el.classList.add('done'); fb(F, true, b.w || 'استخرجت كل التفاصيل!'); star(b.id) } else fb(F, false, `${bad} كلمة نوعها غير صحيح. ${b.hint || 'ليست كل كلمة تفصيلًا: «من فضلك» و«إلى» لا تحمل معلومة.'}`) };
  },
  ask(el, b) {
    const F = el.querySelector('.fb'), log = el.querySelector('.pclog');
    if (st.done[b.id] && b.ans) { el.querySelector('.akh').value = b.ans[0] + '%'; el.querySelector('.akl').value = b.ans[1] + '%'; fb(F, true, b.w || '') }
    el.querySelector('.go').onclick = () => { const T = parseInt(el.querySelector('.akh').value), Lo = parseInt(el.querySelector('.akl').value);
      if (Lo > T) { fb(F, false, 'عتبة السؤال يجب أن تكون أقل من عتبة التنفيذ أو تساويها.'); return } let sum = 0;
      el.querySelectorAll('.akt tbody tr').forEach((tr, i) => { const u = b.utt[i], a = askAct(u.c, T, Lo), p = askPts(u, a); sum += p; tr.querySelector('.ak1').textContent = ASKN[a]; tr.querySelector('.ak2').textContent = (p > 0 ? '+' : '') + p; tr.className = p > 0 ? 'ok' : 'no' });
      el.querySelector('.akp').textContent = sum; log.insertAdjacentHTML('beforeend', `<li>تنفيذ من ${T}%، سؤال من ${Lo}% ← ${sum} نقطة ${sum >= b.goal ? '✓' : '✗'}</li>`);
      if (sum >= b.goal) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, b.hint || 'انظر إلى الصفوف الحمراء: أين نفّذ الروبوت خطأً؟ وأين سأل أو طلب الإعادة بلا داعٍ؟') };
  },
  tcase(el, b) {
    const F = el.querySelector('.fb'), body = el.querySelector('.tct tbody'), tests = [], sp = b.spec, A = ['توقّف', 'تقدّم'];
    const out = (p, d) => p.f ? p.f(d) : cmpF(p.cmp, p.t, d) ? 0 : 1, want = d => cmpF(sp.cmp, sp.t, d) ? 0 : 1;
    const draw = () => { body.innerHTML = tests.map(d => `<tr><td>${d} سم</td><td>${A[want(d)]}</td>${b.progs.map(p => { const o = out(p, d), w = o !== want(d); return `<td style="${w ? 'background:color-mix(in srgb,var(--bad) 14%,transparent);font-weight:800' : ''}">${A[o]}${w ? ' 🐞' : ''}</td>` }).join('')}</tr>`).join('');
      const caught = b.progs.map(p => tests.some(d => out(p, d) !== want(d)));
      el.querySelectorAll('.tcc').forEach((c, i) => { c.textContent = caught[i] ? '🐞 اصطدناه' : '—'; c.style.color = caught[i] ? 'var(--ok)' : '' }); el.querySelector('.tcn').textContent = `الاختبارات: ${tests.length} من ${b.max}`; return caught };
    if (st.done[b.id] && b.ans) { tests.push(...b.ans); fb(F, true, b.w || '') } draw();
    el.querySelector('.rs').onclick = () => { tests.length = 0; F.textContent = ''; draw() };
    el.querySelector('.add').onclick = () => { const v = el.querySelector('.tci').value, d = Math.round(+v);
      if (v === '' || d < 0 || d > 400) { F.textContent = 'اكتب مسافة بين 0 و 400.'; return } if (tests.includes(d)) { F.textContent = 'هذا الاختبار موجود.'; return }
      if (tests.length >= b.max) { fb(F, false, `استخدمت ${b.max} اختبارات. امسحها وفكّر في قيم أذكى.`); return }
      tests.push(d); el.querySelector('.tci').value = ''; const c = draw();
      if (c.every(Boolean)) { el.classList.add('done'); fb(F, true, (b.w || '') + ` اصطدت كل الأخطاء بـ ${tests.length} اختبارات.`); star(b.id) } else F.textContent = `اصطدت ${c.filter(Boolean).length} من ${c.length}.` };
  },
  safe(el, b) {
    const F = el.querySelector('.fb');
    if (st.done[b.id] && b.ans) el.querySelectorAll('.sfr input').forEach((c, i) => c.checked = b.ans.includes(i));
    if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const on = [...el.querySelectorAll('.sfr input')].filter(c => c.checked).map(c => +c.dataset.i); let good = 0;
      el.querySelectorAll('.sft tbody tr').forEach((tr, i) => { const s = b.scen[i], br = on.find(r => (b.rules[r].breaks || []).includes(i)), fx = s.need === undefined || on.includes(s.need);
        let t, o; if (br !== undefined) { t = b.rules[br].bm || 'توقّف الروبوت بلا سبب حقيقي'; o = false } else if (!fx) { t = s.bad; o = false } else { t = s.good; o = true }
        if (o) good++; tr.className = o ? 'ok' : 'no'; tr.querySelector('.sf1').textContent = t; tr.querySelector('.sf2').textContent = o ? '✓ آمن ويعمل' : (br !== undefined ? '✗ قاعدة مزعجة' : '✗ خطر') });
      if (good === b.scen.length) { el.classList.add('done'); fb(F, true, b.w || 'الروبوت آمن في كل المواقف، ولا يتوقف بلا سبب.'); star(b.id) } else fb(F, false, b.hint || 'الأمان يعني: يتوقف عند الخطر، ويستمر عندما لا يوجد خطر.') };
  },
  fair(el, b) {
    const F = el.querySelector('.fb'), sel = el.querySelectorAll('.frs'), log = el.querySelector('.pclog'), BR = el.querySelector('.frb');
    const tot = () => [...sel].reduce((a, s) => a + +s.value, 0), upd = () => { const t = tot(), e = el.querySelector('.frt'); e.textContent = t; e.style.color = t > b.budget ? 'var(--bad)' : '' };
    sel.forEach(s => s.onchange = upd); if (st.done[b.id] && b.ans) sel.forEach((s, i) => s.value = b.ans[i]); upd();
    const show = ac => { BR.innerHTML = b.groups.map((g, i) => `<div class="frr"><span>${g.n}</span><i><b style="width:${ac[i]}%;background:${ac[i] >= b.goal ? 'var(--ok)' : 'var(--bad)'}"></b></i><strong>${ac[i]}%</strong></div>`).join('') };
    if (st.done[b.id]) { show(b.groups.map((g, i) => fairAcc(+sel[i].value, g.k))); fb(F, true, b.w || '') }
    el.querySelector('.go').onclick = () => { const t = tot(); if (t > b.budget) { fb(F, false, `المجموع ${t} أكبر من الميزانية ${b.budget}.`); return }
      const ac = b.groups.map((g, i) => fairAcc(+sel[i].value, g.k)), all = Math.round(b.groups.reduce((a, g, i) => a + ac[i] * g.share, 0) / b.groups.reduce((a, g) => a + g.share, 0)), mn = Math.min(...ac);
      show(ac); el.querySelector('.fro').textContent = all + '%'; el.querySelector('.frm').textContent = `${b.groups[ac.indexOf(mn)].n} ${mn}%`;
      log.insertAdjacentHTML('beforeend', `<li>${b.groups.map((g, i) => `${g.n} ${sel[i].value}`).join(' · ')} ← العامة ${all}%، الأضعف ${mn}% ${mn >= b.goal ? '✓' : '✗'}</li>`);
      if (mn >= b.goal) { el.classList.add('done'); fb(F, true, b.w || ''); star(b.id) } else fb(F, false, b.hint || `الدقة العامة ${all}% تبدو جيدة، لكن مجموعة واحدة تُظلم. من يحتاج أمثلة أكثر؟`) };
  }
});



/* ===== إضافات الأول المتوسط - الترم الأول (SPIKE Prime): mtx motor dbase csort lfol gyro para arm myb ===== */
const md360 = a => ((Math.round(a) % 360) + 360) % 360;
const CSC = { black: ['أسود', '#0f172a'], violet: ['بنفسجي', '#8b5cf6'], blue: ['أزرق', '#2563eb'], azure: ['أزرق فاتح', '#7dd3fc'], green: ['أخضر', '#16a34a'], yellow: ['أصفر', '#facc15'], red: ['أحمر', '#dc2626'], white: ['أبيض', '#ffffff'], none: ['لا لون (لا شيء أمام الحسّاس)', 'transparent'] };
const motorRun = (p0, c) => { let s;
  if (c.cmd === 'run') { const d = Math.abs(+c.n || 0) * (c.u === 'rot' ? 360 : 1); s = c.dir === 'ccw' ? -d : d }
  else { const T = md360(+c.n || 0), cw = md360(T - p0), cc = md360(p0 - T); s = c.path === 'cw' ? cw : c.path === 'ccw' ? -cc : (cw <= cc ? cw : -cc) }
  return { s: Math.round(s), end: md360(p0 + s) } };
const motorOk = (g, r, c) => r.end === g.end && (!g.dir || (g.dir === 'cw' ? r.s > 0 : r.s < 0)) && (g.trav === undefined || Math.abs(r.s) === g.trav) && (!g.cmd || g.cmd === c.cmd);
/* محاكي تتبّع الخط: مضمار بيضاوي، الروبوت يسير عكس عقارب الساعة ويتبع الحافة الداخلية (يسار الخط) */
const lfSim = (trk, p) => { const L = trk.L, Rr = trk.R, P = 2 * L + 2 * Math.PI * Rr, tw = 11.2, ls = 7, dt = .02, v = p.sp / 100 * 35, lag = .12, hold = [];
  const prj = (x, y) => { let rho, s; if (Math.abs(x) <= L / 2) { rho = Math.abs(y); s = y < 0 ? x + L / 2 : L + Math.PI * Rr + (L / 2 - x) }
    else if (x > 0) { rho = Math.hypot(x - L / 2, y); s = L + Rr * (Math.atan2(y, x - L / 2) + Math.PI / 2) }
    else { rho = Math.hypot(x + L / 2, y); let f = Math.atan2(y, x + L / 2); if (f < 0) f += 2 * Math.PI; s = 2 * L + Math.PI * Rr + Rr * (f - Math.PI / 2) }
    return { o: Rr - rho, s } };
  const refl = o => Math.round(10 + 80 * Math.max(0, Math.min(1, (Math.abs(o) - .5) / 1)));
  let x = -L / 2 + 2, y = -Rr + 1, th = 0, sv = 0, prog = 0, last = prj(x + ls, y).s, t = 0, wob = 0, n = 0, lostT = 0; const tr = [];
  while (t < (p.tmax || 60)) { const sx = x + ls * Math.cos(th), sy = y + ls * Math.sin(th), q = prj(sx, sy), r = refl(q.o);
    let ds = q.s - last; if (ds < -P / 2) ds += P; if (ds > P / 2) ds -= P; prog += ds; last = q.s;
    wob += Math.abs(q.o - 1); n++; if (n % 5 === 0) tr.push([sx, sy]);
    if (Math.abs(q.o) > 3.5) lostT += dt; else lostT = 0;
    if (lostT > .4 || prog < -10) return { ok: false, lost: true, t: Math.round(t * 10) / 10, wob: Math.round(wob / n * 10) / 10, tr, prog: Math.max(0, prog / P) };
    if (prog >= P) return { ok: true, t: Math.round(t * 10) / 10, wob: Math.round(wob / n * 10) / 10, tr, prog: 1 };
    hold.push(r); const rd = hold.length > 4 ? hold.shift() : hold[0];
    let cmd = p.mode === 'two' ? (rd < p.tg ? -p.st : p.st) : p.k * (rd - p.tg); cmd = Math.max(-100, Math.min(100, cmd));
    sv += (cmd - sv) * Math.min(1, dt / lag); const a = Math.abs(sv), fast = v, slow = v * (1 - 2 * a / 100);
    const vl = sv >= 0 ? fast : slow, vr = sv >= 0 ? slow : fast, vc = (vl + vr) / 2, w = (vr - vl) / tw;
    th += w * dt; x += vc * Math.cos(th) * dt; y += vc * Math.sin(th) * dt; t += dt }
  return { ok: false, slow: true, t: Math.round(t * 10) / 10, wob: Math.round(wob / n * 10) / 10, tr, prog: Math.min(1, prog / P) } };
const lfOk = (r, g) => r.ok && (g.time === undefined || r.t <= g.time) && (g.wob === undefined || r.wob <= g.wob);
const gyRun = (p, g) => { const y0 = p.reset ? 0 : (g.y0 || 0), W = s => s * 2, OV = s => s * s * .0036;
  const ph = p.mode === 'two' ? [[p.s1, p.a1], [p.s2, p.a2]] : [[p.s1, p.a2]]; let ang = 0, t = 0;
  ph.forEach(([s, a], i) => { const need = Math.max(0, a - y0 - ang); ang += need; t += need / W(s); if (i === ph.length - 1) ang += OV(s) });
  return { ang: Math.round(ang * 10) / 10, t: Math.round(t * 100) / 100 } };
const gyOk = (r, g) => Math.abs(r.ang - g.want) <= (g.tol ?? 2) && (g.t === undefined || r.t <= g.t);
const paraRun = (b, sk, hd) => { const S = sk.map(() => null), cs = {}; let sends = {};
  for (let pass = 0; pass < 6; pass++) { sk.forEach((s, i) => { const h = b.heads[hd[i]]; S[i] = h.msg ? (sends[h.msg] ?? null) : 0 });
    const ns = {}; sk.forEach((s, i) => { if (S[i] === null) return; let t = S[i]; s.forEach(c => { const C = b.cards[c]; cs[c] = [t, t + C.d, i]; if (C.send && (ns[C.send] === undefined || t < ns[C.send])) ns[C.send] = t; t += C.d }) });
    if (JSON.stringify(ns) === JSON.stringify(sends)) break; sends = ns }
  sk.forEach((s, i) => { if (S[i] === null) s.forEach(c => delete cs[c]) });
  const end = Math.max(0, ...Object.values(cs).map(v => v[1])); return { cs, end } };
const paraGoal = (g, r, b) => { const A = r.cs[g.a], Bc = r.cs[g.b];
  if (g.k === 'all') return b.cards.every((_, i) => r.cs[i]);
  if (g.k === 'max') return b.cards.every((_, i) => r.cs[i]) && r.end <= g.t;
  if (!A || (g.b !== undefined && !Bc)) return false;
  if (g.k === 'same') return A[0] === Bc[0];
  if (g.k === 'after') return Bc[0] >= A[1];
  if (g.k === 'during') return A[0] < Bc[1] && Bc[0] < A[1];
  if (g.k === 'at') return A[0] === g.t;
  return false };
const armFK = (b, a1, a2) => { const r = Math.PI / 180, x1 = b.l1 * Math.cos(a1 * r), y1 = b.l1 * Math.sin(a1 * r);
  return { x1, y1, x: x1 + b.l2 * Math.cos((a1 + a2) * r), y: y1 + b.l2 * Math.sin((a1 + a2) * r) } };
const MYO = { rep: ['4', 'ن', 'ط', '360 ÷ ن'], mv: ['20', 'ط', 'ن', 'ط × ن'], tn: ['90', 'ن', '360 ÷ ن', '180 − (360 ÷ ن)'] };
const myEval = (e, n, l) => ({ '4': 4, '20': 20, '90': 90, 'ن': n, 'ط': l, '360 ÷ ن': 360 / n, 'ط × ن': l * n, '180 − (360 ÷ ن)': 180 - 360 / n })[e];
const myPath = (sel, n, l) => { const R = Math.min(20, Math.round(myEval(sel.rep, n, l))), M = myEval(sel.mv, n, l), A = myEval(sel.tn, n, l); let x = 0, y = 0, h = 0; const pts = [[0, 0]];
  for (let i = 0; i < R; i++) { x += M * Math.cos(h * Math.PI / 180); y += M * Math.sin(h * Math.PI / 180); pts.push([x, y]); h -= A } return pts };
Object.assign(R, {
  mtx: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'ارسم على مصفوفة الضوء'}</h3><p>${b.q} <span class="note">اضغط على البكسل ليضيء أو ينطفئ.</span></p>
    <p class="rd mxq"></p><div class="mxw"><div><div class="mxg" role="grid" aria-label="مصفوفة الضوء 5 × 5"></div><p class="note mxc">العمود (x) من 1 إلى 5 من اليسار، والصف (y) من 1 إلى 5 من الأعلى.</p></div><div class="mxt"></div></div>
    <div class="cmd"><button class="pri chk">✓ تحقّق</button><button class="rs">⟲ أطفئ الكل</button></div><div class="fb"></div></div>`,
  motor: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج المحرّك'}</h3><p>${b.q}</p><p class="rd mtq"></p>
    <div class="mzw"><div><svg class="mts" viewBox="0 0 240 240" role="img" aria-label="قرص المحرّك"></svg></div>
    <div class="rule"><div><label><input type="radio" name="mc${b.id}" value="run" checked> شغّل المحرّك</label> <select class="mdr" aria-label="الاتجاه"><option value="cw">مع عقارب الساعة ↻</option><option value="ccw">عكس عقارب الساعة ↺</option></select> لمدة <input class="mn1" type="number" inputmode="decimal" step="any" min="0" aria-label="المقدار"> <select class="mu" aria-label="الوحدة"><option value="deg">درجة</option><option value="rot">دورة</option></select></div>
    ${b.noGo ? '' : `<div><label><input type="radio" name="mc${b.id}" value="go"> اذهب إلى الموضع</label> <input class="mn2" type="number" inputmode="numeric" min="0" max="359" step="1" aria-label="الموضع"> ° <select class="mpa" aria-label="الطريق"><option value="short">بأقصر طريق</option><option value="cw">مع عقارب الساعة</option><option value="ccw">عكس عقارب الساعة</option></select></div>`}
    <div class="cmd"><button class="pri go">▶ شغّل</button></div><ol class="pclog"></ol></div></div><div class="fb"></div></div>`,
  dbase: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'قاعدة القيادة'}</h3><p>${b.q}</p><p class="rd dbq"></p>
    <svg class="dbs" viewBox="0 0 520 200" role="img" aria-label="ساحة الحركة"></svg>
    <div class="kq dbi"></div><div class="cmd"><button class="pri go">▶ نفّذ</button></div><p class="note">${b.note || `قطر العجلة ${b.d || 5.6} سم، والمسافة بين العجلتين ${b.tw || 11.2} سم.`}</p><ol class="pclog"></ol><div class="fb"></div></div>`,
  csort: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج آلة الفرز'}</h3><p>${b.q}</p>
    <div class="mzw"><div class="rule">${b.cols.map(c => `<div><b>إذا</b> اللون = <span class="csw" style="background:${CSC[c][1]}"></span> ${CSC[c][0]} <b>فإن</b> <select class="crs" data-c="${c}" aria-label="صندوق ${CSC[c][0]}"><option value="">اختر…</option>${b.bins.map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select></div>`).join('')}
    ${b.els ? `<div><b>وإلا</b> <select class="cre" aria-label="وإلا"><option value="">اختر…</option>${b.bins.map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select></div>` : ''}</div>
    <div><svg class="css" viewBox="0 0 520 170" role="img" aria-label="سير الفرز"></svg><div class="cmd"><button class="pri go">▶ شغّل الآلة</button></div><p class="note">${b.note || ''}</p></div></div>
    <div class="trt"><table class="fst cst2"><thead><tr><th>القطعة</th><th>يقرأ الحسّاس</th><th>المطلوب</th><th>ذهبت إلى</th></tr></thead><tbody>${b.items.map(it => `<tr><td>${it.n}</td><td>${CSC[it.c][0]}</td><td>${b.bins[it.want]}</td><td class="cs1">—</td></tr>`).join('')}</tbody></table></div><div class="fb"></div></div>`,
  lfol: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اضبط متتبّع الخط'}</h3><p>${b.q}</p>
    <svg class="lfs" viewBox="0 0 520 260" role="img" aria-label="المضمار"></svg>
    <div class="mzw"><div class="rule"><div>السرعة: <select class="lsp" aria-label="السرعة">${opt(b.sp.map(v => v + '%'), (b.s0 ?? b.sp[0]) + '%')}</select></div>
    ${b.mode === 'two' ? `<div><b>إذا</b> الانعكاس &lt; <select class="ltg" aria-label="العتبة">${opt(b.tg, b.tg0 ?? b.tg[0])}</select> <b>فإن</b> وجّه يسارًا <select class="lst" aria-label="مقدار التوجيه">${opt(b.st.map(v => -v), -(b.st0 ?? b.st[0]))}</select> <b>وإلا</b> وجّه يمينًا بالمقدار نفسه</div>`
      : `<div>التوجيه = <select class="lk" aria-label="K">${opt(b.ks, b.k0 ?? b.ks[0])}</select> × (الانعكاس − <select class="ltg" aria-label="الهدف">${opt(b.tg, b.tg0 ?? b.tg[0])}</select>)</div>`}</div>
    <div><div class="cmd"><button class="pri go">▶ شغّل لفّة</button></div><p class="rd">النتيجة: <b class="lr">—</b></p><p class="note">الهدف: لفّة كاملة${b.goal.time ? ` في ${b.goal.time} ثانية أو أقل` : ''}${b.goal.wob ? `، والتمايل (بُعد الحسّاس عن الحافة) ${b.goal.wob} سم أو أقل` : ''}.</p></div></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  gyro: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'استدر بالجيروسكوب'}</h3><p>${b.q}</p>
    ${b.tasks.length > 1 ? `<div class="cmd mzt">${b.tasks.map((t, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">${t.n} <span class="ald"></span></button>`).join('')}</div>` : ''}<p class="rd gyq"></p>
    <div class="mzw"><div><svg class="gys" viewBox="0 0 240 240" role="img" aria-label="الروبوت من الأعلى"></svg></div>
    <div class="rule">${b.reset ? `<div><label class="dfm"><input type="checkbox" class="grs0"> صفّر زاوية الانحراف (yaw) قبل الدوران</label></div>` : ''}
    ${b.mode === 'two' ? `<div>1) ابدأ الدوران يمينًا بسرعة <select class="gs1" aria-label="السرعة الأولى">${opt(b.sp.map(v => v + '%'))}</select> وانتظر حتى الزاوية ≥ <select class="ga1" aria-label="زاوية التبديل">${opt(b.a1)}</select>°</div>
    <div>2) ثم أكمل بسرعة <select class="gs2" aria-label="السرعة الثانية">${opt(b.sp.map(v => v + '%'))}</select> وانتظر حتى الزاوية ≥ <select class="ga2" aria-label="زاوية التوقف">${opt(b.a2)}</select>° ثم توقّف</div>`
      : `<div>ابدأ الدوران يمينًا بسرعة <select class="gs1" aria-label="السرعة">${opt(b.sp.map(v => v + '%'))}</select> وانتظر حتى الزاوية ≥ <select class="ga2" aria-label="زاوية التوقف">${opt(b.a2)}</select>° ثم توقّف</div>`}
    <div class="cmd"><button class="pri go">▶ استدر</button></div><table class="fst gyt"><tbody><tr><th>الزاوية الحقيقية</th><td class="g1">—</td></tr><tr><th>الزمن</th><td class="g2">—</td></tr></tbody></table></div></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  para: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برامج تعمل معًا'}</h3><p>${b.q} <span class="note">اضغط على بطاقة ثم على البرنامج الذي تضعها فيه. اضغط على بطاقة داخل برنامج لترجعها.</span></p>
    <div class="pool prp"></div><div class="prs">${Array.from({ length: b.ns || 2 }, (_, i) => `<div class="prk" data-k="${i}"><select class="prh" data-k="${i}" aria-label="بداية البرنامج ${i + 1}">${b.heads.map((h, j) => `<option value="${j}">${h.n}</option>`).join('')}</select><div class="prb"></div></div>`).join('')}</div>
    <div class="cmd"><button class="pri go">▶ شغّل</button><button class="rs">⟲ ابدأ من جديد</button></div>
    <svg class="pgs" viewBox="0 0 520 140" role="img" aria-label="الخط الزمني"></svg><ul class="prg">${b.goals.map(g => `<li>${g.s} <span class="ald"></span></li>`).join('')}</ul><div class="fb"></div></div>`,
  arm: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'حرّك الذراع الآلي'}</h3><p>${b.q}</p><p class="rd arq"></p>
    <div class="mzw"><div><svg class="ars" viewBox="0 0 400 260" role="img" aria-label="الذراع"></svg></div>
    <div class="rule"><div>محرّك الكتف: اذهب إلى <select class="aa1" aria-label="زاوية الكتف">${opt(b.a1)}</select>°</div><div>محرّك المرفق: اذهب إلى <select class="aa2" aria-label="زاوية المرفق">${opt(b.a2)}</select>°</div>
    <p class="rd">موضع الملقط: <b class="arp">—</b></p><div class="cmd"><button class="pri go">▶ حرّك الذراع</button></div><p class="note">${b.note || 'زاوية الكتف تُقاس من الأرض (0° أفقيًا إلى اليمين، 90° إلى الأعلى). زاوية المرفق تُقاس من امتداد الذراع الأولى (0° = مستقيم، الموجب = ينثني إلى الأعلى).'}</p></div></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  myb: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اصنع كتلة خاصة بمدخلات'}</h3><p>${b.q}</p>
    <div class="mzw"><div class="rule"><div><b>عرّف</b> مضلع (ن = عدد الأضلاع، ط = طول الضلع)</div><div>كرّر <select class="myr" aria-label="عدد التكرار">${opt(MYO.rep)}</select> مرة</div><div>&nbsp;&nbsp;تحرّك للأمام <select class="mym" aria-label="المسافة">${opt(MYO.mv)}</select> سم</div><div>&nbsp;&nbsp;استدر يمينًا <select class="myt" aria-label="الزاوية">${opt(MYO.tn)}</select>°</div>
    <div class="cmd"><button class="pri go">▶ جرّب الاستدعاءات</button></div></div>
    <div><svg class="mys" viewBox="0 0 ${b.calls.length * 170} 190" role="img" aria-label="الرسوم"></svg><p class="kleg"><span><i style="background:#cbd5e1"></i>الشكل المطلوب</span><span><i style="background:var(--c)"></i>ما رسمه الروبوت</span></p></div></div><div class="fb"></div></div>`
});
Object.assign(B, {
  mtx(el, b) {
    const F = el.querySelector('.fb'), G = el.querySelector('.mxg'), Tg = el.querySelector('.mxt'); let t = st.done[b.id] ? b.tasks.length : 0, cur = Array.from({ length: 5 }, () => [0, 0, 0, 0, 0]);
    const mini = img => `<svg viewBox="0 0 60 60" class="mxm">${img.map((r, y) => [...r].map((v, x) => `<rect x="${x * 12 + 1}" y="${y * 12 + 1}" width="10" height="10" rx="2" fill="${v === '1' ? '#ffc928' : '#334155'}"/>`).join('')).join('')}</svg>`;
    const draw = () => { G.innerHTML = cur.map((r, y) => r.map((v, x) => `<button class="${v ? 'on' : ''}" data-x="${x}" data-y="${y}" aria-label="البكسل ${x + 1}، ${y + 1}" aria-pressed="${!!v}"></button>`).join('')).join('');
      const g = b.tasks[t]; el.querySelector('.mxq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>';
      Tg.innerHTML = g && !g.hide ? `<p class="note" style="margin:0">المطلوب:</p>${mini(g.img)}` : '' };
    draw(); if (st.done[b.id]) fb(F, true, b.w || '');
    G.onclick = e => { const x = e.target.closest('button'); if (!x) return; cur[+x.dataset.y][+x.dataset.x] ^= 1; F.textContent = ''; draw() };
    el.querySelector('.rs').onclick = () => { cur = cur.map(r => r.map(() => 0)); draw() };
    el.querySelector('.chk').onclick = () => { const g = b.tasks[t]; if (!g) return; const ok = g.img.every((r, y) => [...r].every((v, x) => +v === cur[y][x]));
      if (!ok) { const miss = g.img.reduce((a, r, y) => a + [...r].filter((v, x) => +v !== cur[y][x]).length, 0); fb(F, false, g.h || `يختلف ${miss} بكسل عن المطلوب.`); return }
      t++; cur = cur.map(r => r.map(() => 0)); draw();
      if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'رسوماتك جاهزة للموزّع!'); star(b.id) } else fb(F, true, g.w || 'صحيح! المهمة التالية.') };
  },
  motor(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.mts'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0, pos = b.tasks[0].p0, busy = false;
    const draw = (p, mark) => { const r = Math.PI / 180, g = b.tasks[Math.min(t, b.tasks.length - 1)];
      let h = `<circle cx="120" cy="120" r="100" fill="#f8fafc" stroke="#0b5fd6" stroke-width="5"/>`;
      for (let a = 0; a < 360; a += 30) h += `<line x1="${120 + Math.sin(a * r) * 92}" y1="${120 - Math.cos(a * r) * 92}" x2="${120 + Math.sin(a * r) * 100}" y2="${120 - Math.cos(a * r) * 100}" stroke="#94a3b8" stroke-width="2"/>`;
      [0, 90, 180, 270].forEach(a => h += `<text x="${120 + Math.sin(a * r) * 76}" y="${125 - Math.cos(a * r) * 76}" text-anchor="middle" font-size="15" font-weight="800" fill="#0b5fd6">${a}</text>`);
      if (t < b.tasks.length) h += `<circle cx="${120 + Math.sin(g.end * r) * 100}" cy="${120 - Math.cos(g.end * r) * 100}" r="9" fill="#16a34a"/>`;
      h += `<line x1="120" y1="120" x2="${120 + Math.sin(p * r) * 84}" y2="${120 - Math.cos(p * r) * 84}" stroke="#ea580c" stroke-width="8" stroke-linecap="round"/><circle cx="120" cy="120" r="12" fill="#0f172a"/>`;
      h += `<text x="120" y="232" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">الموضع: ${md360(p)}°${mark ? ' · ' + mark : ''}</text>`; S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.mtq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s} <small>(النقطة الخضراء = الموضع المطلوب)</small>` : '<b>أنجزت كل المهام!</b>' };
    info(); draw(pos); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { if (busy || t >= b.tasks.length) return; const g = b.tasks[t]; pos = g.p0;
      const cmd = (el.querySelector(`input[name="mc${b.id}"]:checked`) || {}).value || 'run', c = { cmd, dir: el.querySelector('.mdr').value, u: el.querySelector('.mu').value, n: cmd === 'run' ? el.querySelector('.mn1').value : (el.querySelector('.mn2') || {}).value, path: (el.querySelector('.mpa') || {}).value };
      if (c.n === '' || c.n === undefined || isNaN(+c.n)) { fb(F, false, 'اكتب رقمًا أولًا.'); return }
      const r = motorRun(g.p0, c), ok = motorOk(g, r, c), N = 40; let k = 0; busy = true;
      const step = () => { k++; draw(g.p0 + r.s * k / N, k === N ? `دار ${Math.abs(r.s)}° ${r.s > 0 ? '↻' : r.s < 0 ? '↺' : ''}` : ''); if (k < N) requestAnimationFrame(step); else done() };
      const done = () => { busy = false; log.insertAdjacentHTML('beforeend', `<li>من ${g.p0}° ${c.cmd === 'run' ? `شغّل ${c.dir === 'cw' ? '↻' : '↺'} ${c.n} ${c.u === 'rot' ? 'دورة' : 'درجة'}` : `اذهب إلى ${c.n}° (${{ short: 'أقصر طريق', cw: 'مع العقارب', ccw: 'عكس العقارب' }[c.path]})`} ← دار ${Math.abs(r.s)}° ووقف عند ${r.end}° ${ok ? '✓' : '✗'}</li>`);
        if (ok) { t++; info(); if (t < b.tasks.length) { pos = b.tasks[t].p0; setTimeout(() => draw(pos), 600) } if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'أنت تتحكّم بالمحرّك بدقة!'); star(b.id) } else fb(F, true, g.w || 'صحيح! المهمة التالية.') }
        else fb(F, false, g.h || (r.end !== g.end ? `وقف المحرّك عند ${r.end}° والمطلوب ${g.end}°.` : 'وصلت إلى الموضع الصحيح، لكن راجع شرط الاتجاه أو مقدار الدوران في المهمة.')) };
      if (Math.abs(r.s) < 1) { k = N - 1 } step() };
  },
  dbase(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.dbs'), I = el.querySelector('.dbi'), log = el.querySelector('.pclog'), d0 = b.d || 5.6, tw = b.tw || 11.2; let t = st.done[b.id] ? b.tasks.length : 0, busy = false;
    const scene = (g, x, ang) => { if (!g) { S.innerHTML = ''; return } let h = '';
      if (g.k === 'turn') { const r = Math.PI / 180, a = ang || 0; h += `<circle cx="260" cy="100" r="80" fill="none" stroke="#e2e8f0" stroke-width="2"/><path d="M260 100L260 20" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 5"/><path d="M260 100L${260 + Math.sin(g.v * r) * 90} ${100 - Math.cos(g.v * r) * 90}" stroke="#16a34a" stroke-width="4"/>
        <g transform="translate(260,100) rotate(${a})"><rect x="-22" y="-28" width="44" height="56" rx="8" fill="#ffc928"/><rect x="-16" y="-22" width="32" height="40" rx="6" fill="#f8fafc"/><rect x="-32" y="-12" width="10" height="26" rx="3" fill="#1f2937"/><rect x="22" y="-12" width="10" height="26" rx="3" fill="#1f2937"/><path d="M0 -34l-8 10h16z" fill="#ea580c"/></g>
        <text x="260" y="196" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">الهدف: ${g.v}° · دار الروبوت: ${Math.round(a)}°</text>` }
      else { const pc = 4.4, X = c => 30 + c * pc, tg = g.k === 'cal' ? null : g.v;
        h += `<rect x="20" y="70" width="480" height="70" rx="10" fill="#f1f5f9"/>`; for (let c = 0; c <= 100; c += 10) h += `<line x1="${X(c)}" y1="140" x2="${X(c)}" y2="150" stroke="#64748b" stroke-width="2"/><text x="${X(c)}" y="166" text-anchor="middle" font-size="12" fill="currentColor">${c}</text>`;
        if (tg !== null) h += `<rect x="${X(tg) - 3}" y="62" width="6" height="86" fill="#e11d48"/><text x="${X(tg)}" y="52" text-anchor="middle" font-size="14" font-weight="800" fill="#e11d48">${tg} سم</text>`;
        if (g.k === 'cal') { const R = 34, cx = 140; h += `<circle cx="${cx}" cy="105" r="${R}" fill="#1f2937"/><circle cx="${cx}" cy="105" r="${R * .55}" fill="#e2e8f0"/><line x1="${cx}" y1="105" x2="${cx}" y2="${105 - R}" stroke="#ea580c" stroke-width="4"/><text x="${cx}" y="58" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">القطر ${g.d || d0} سم</text><text x="340" y="110" text-anchor="middle" font-size="16" font-weight="800" fill="#0b5fd6">المسافة في دورة واحدة = ؟</text>` }
        else h += `<g transform="translate(${X(x || 0) + 26},105) rotate(90)"><rect x="-22" y="-28" width="44" height="56" rx="8" fill="#ffc928"/><rect x="-16" y="-22" width="32" height="40" rx="6" fill="#f8fafc"/><rect x="-32" y="-12" width="10" height="26" rx="3" fill="#1f2937"/><rect x="22" y="-12" width="10" height="26" rx="3" fill="#1f2937"/><path d="M0 -34l-8 10h16z" fill="#ea580c"/></g>` }
      S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.dbq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>';
      I.innerHTML = !g ? '' : g.k === 'cal' ? `دورة واحدة للعجلة = <input class="dbn" type="number" inputmode="decimal" step="any" aria-label="المسافة"> سم` : g.k === 'turn' ? `العجلتان تدوران عكس بعضهما، كل عجلة: <input class="dbn" type="number" inputmode="decimal" step="any" aria-label="درجات العجلة"> درجة` :
        `تحرّك للأمام <input class="dbn" type="number" inputmode="decimal" step="any" aria-label="المقدار"> <select class="dbu" aria-label="الوحدة"><option value="rot">دورة</option><option value="deg">درجة</option></select>`;
      scene(g, 0, 0) };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g || busy) return; const v = +el.querySelector('.dbn').value, D = g.d || d0, C = Math.PI * D;
      if (el.querySelector('.dbn').value === '' || isNaN(v)) { fb(F, false, 'اكتب رقمًا أولًا.'); return }
      let res, ok, txt;
      if (g.k === 'cal') { ok = Math.abs(v - C) <= .2; txt = `دورة = ${v} سم ${ok ? '✓' : '✗'}`; res = 0 }
      else if (g.k === 'turn') { res = v * D / tw; ok = Math.abs(res - g.v) <= (g.tol ?? 3); txt = `كل عجلة ${v}° ← دار الروبوت ${Math.round(res)}° ${ok ? '✓' : '✗'}` }
      else { const u = el.querySelector('.dbu').value; res = (u === 'rot' ? v : v / 360) * C; ok = Math.abs(res - g.v) <= (g.tol ?? 1); txt = `${v} ${u === 'rot' ? 'دورة' : 'درجة'} ← قطع ${Math.round(res * 10) / 10} سم ${ok ? '✓' : '✗'}` }
      const fin = () => { busy = false; log.insertAdjacentHTML('beforeend', `<li>${txt}</li>`);
        if (ok) { t++; setTimeout(info, 700); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'قاعدة القيادة تحت السيطرة!'); star(b.id) } else fb(F, true, g.w || 'دقيق! المهمة التالية.') }
        else fb(F, false, g.h || (g.k === 'cal' ? `محيط العجلة = π × القطر = 3.14 × ${D}.` : g.k === 'turn' ? `درجات العجلة = زاوية الروبوت × ${tw} ÷ ${D}.` : `المسافة = عدد الدورات × ${Math.round(C * 10) / 10} سم.`)) };
      if (g.k === 'cal') { fin(); return }
      busy = true; const N = 40; let k = 0; const step = () => { k++; scene(g, g.k === 'turn' ? 0 : Math.min(110, res * k / N), g.k === 'turn' ? res * k / N : 0); if (k < N) requestAnimationFrame(step); else fin() }; step() };
  },
  csort(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.css'), rows = el.querySelectorAll('.cst2 tbody tr'); let busy = false;
    const bx = i => 60 + i * (400 / Math.max(1, b.bins.length - 1 || 1));
    const scene = (items, k) => { let h = `<rect x="0" y="40" width="520" height="16" rx="8" fill="#334155"/><rect x="236" y="0" width="40" height="30" rx="6" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/><circle cx="256" cy="15" r="7" fill="#0f172a"/>`;
      b.bins.forEach((n, i) => { const x = b.bins.length === 1 ? 260 : 40 + i * (440 / (b.bins.length - 1)); h += `<rect x="${x - 34}" y="96" width="68" height="52" rx="6" fill="none" stroke="#0b5fd6" stroke-width="4"/><text x="${x}" y="164" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">${n}</text>` });
      (items || []).forEach(it => { if (it.c === 'none') return; h += `<rect x="${it.x - 11}" y="${it.y - 11}" width="22" height="22" rx="4" fill="${CSC[it.c][1]}" stroke="#0f172a" stroke-width="1.5"/>` }); S.innerHTML = h };
    const binX = i => b.bins.length === 1 ? 260 : 40 + i * (440 / (b.bins.length - 1));
    const pick = () => { const m = {}; el.querySelectorAll('.crs').forEach(s => m[s.dataset.c] = s.value); return m };
    const where = (m, c) => { const v = m[c]; if (v !== undefined && v !== '') return +v; const e = el.querySelector('.cre'); return e && e.value !== '' ? +e.value : -1 };
    scene([]); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { if (busy) return; const m = pick(); if (b.cols.some(c => m[c] === '')) { fb(F, false, 'اختر صندوقًا لكل لون أولًا.'); return }
      const res = b.items.map(it => where(m, it.c)), ok = res.every((r, i) => r === b.items[i].want); busy = true; F.textContent = '';
      rows.forEach(r => { r.className = ''; r.querySelector('.cs1').textContent = '—' });
      let i = 0; const one = () => { if (i >= b.items.length) { busy = false; if (ok) { el.classList.add('done'); fb(F, true, b.w || 'الآلة تفرز بلا أخطاء!'); star(b.id) } else fb(F, false, b.hint || 'بعض القطع ذهبت إلى الصندوق الخطأ. راجع القواعد في الجدول.'); return }
        const it = b.items[i], r = res[i], tx = r >= 0 ? binX(r) : 520; let k = 0; const N = 36;
        const an = () => { k++; const p = k / N, x = p < .5 ? 20 + p * 2 * 236 : 256 + (tx - 256) * (p - .5) * 2, y = p < .5 ? 30 : 30 + (r >= 0 ? 92 : 0) * (p - .5) * 2; scene([{ c: it.c, x, y }]);
          if (k < N) requestAnimationFrame(an); else { const row = rows[i]; row.querySelector('.cs1').textContent = r >= 0 ? b.bins[r] : 'تجاهلها الآلة'; row.className = r === it.want ? 'ok' : 'no'; i++; setTimeout(one, 120) } }; an() };
      one() };
  },
  lfol(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.lfs'), log = el.querySelector('.pclog'), T = b.trk, sc = 520 / (T.L + 2 * T.R + 30), cx = 260, cy = 130;
    const X = x => cx + x * sc, Y = y => cy - y * sc;
    const base = () => { const p = `M${X(-T.L / 2)} ${Y(-T.R)}H${X(T.L / 2)}A${T.R * sc} ${T.R * sc} 0 0 0 ${X(T.L / 2)} ${Y(T.R)}H${X(-T.L / 2)}A${T.R * sc} ${T.R * sc} 0 0 0 ${X(-T.L / 2)} ${Y(-T.R)}Z`;
      return `<rect width="520" height="260" fill="#ffffff"/><path d="${p}" fill="none" stroke="#0f172a" stroke-width="${2 * sc}"/><path d="M${X(-T.L / 2 + 2)} ${Y(-T.R) - 14}v28" stroke="#16a34a" stroke-width="3"/><text x="${X(-T.L / 2 + 2)}" y="${Y(-T.R) - 18}" text-anchor="middle" font-size="12" font-weight="800" fill="#16a34a">البداية ←</text>` };
    S.innerHTML = base(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const p = { mode: b.mode, sp: parseInt(el.querySelector('.lsp').value), tg: +el.querySelector('.ltg').value, k: b.mode === 'two' ? 0 : +el.querySelector('.lk').value, st: b.mode === 'two' ? -el.querySelector('.lst').value : 0, tmax: b.tmax || 60 };
      const r = lfSim(T, p), ok = lfOk(r, b.goal);
      const pts = r.tr.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`); let k = 0; const N = Math.min(60, pts.length);
      const an = () => { k++; const m = Math.round(pts.length * k / N), q = pts[Math.max(0, m - 1)] || pts[0];
        S.innerHTML = base() + `<polyline points="${pts.slice(0, m).join(' ')}" fill="none" stroke="${r.ok ? '#0b5fd6' : '#e11d48'}" stroke-width="2.5" opacity=".85"/>` + (q ? `<circle cx="${q.split(',')[0]}" cy="${q.split(',')[1]}" r="7" fill="#ffc928" stroke="#0f172a" stroke-width="2"/>` : '');
        if (k < N) requestAnimationFrame(an); else fin() };
      const fin = () => { const txt = r.ok ? `أكمل اللفّة في ${r.t} ث، والتمايل ${r.wob} سم` : r.lost ? `خرج عن الخط بعد ${r.t} ث (أكمل ${Math.round(r.prog * 100)}% من اللفّة)` : `بطيء جدًا: لم يكمل اللفّة في ${p.tmax} ث`;
        el.querySelector('.lr').textContent = txt;
        log.insertAdjacentHTML('beforeend', `<li>السرعة ${p.sp}%، ${b.mode === 'two' ? `العتبة ${p.tg}، التوجيه ±${p.st}` : `K = ${p.k}، الهدف ${p.tg}`} ← ${txt} ${ok ? '✓' : '✗'}</li>`);
        if (ok) { el.classList.add('done'); fb(F, true, b.w || 'متتبّع خط ممتاز!'); star(b.id) }
        else fb(F, false, r.ok ? (b.goal.time && r.t > b.goal.time ? 'أكمل اللفّة لكنه بطيء. هل يمكن زيادة السرعة مع ضبط آخر؟' : 'أكمل اللفّة لكنه يتمايل كثيرًا. جرّب ضبطًا أهدأ.') : r.lost ? (b.hint || 'خرج عن الخط. في المنعطف يحتاج توجيهًا أقوى، أو سرعة أقل.') : 'الروبوت بطيء جدًا.') };
      if (N) an(); else fin() };
  },
  gyro(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.gys'), log = el.querySelector('.pclog'), sol = new Set(st.done[b.id] ? b.tasks.map((_, i) => i) : []); let m = 0;
    const draw = (a, g) => { const r = Math.PI / 180; let h = `<circle cx="120" cy="120" r="96" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3"/><line x1="120" y1="120" x2="120" y2="20" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 5"/>`;
      if (g) { const w = g.want; h += `<path d="M120 120L${120 + Math.sin((w - (g.tol ?? 2)) * r) * 96} ${120 - Math.cos((w - (g.tol ?? 2)) * r) * 96}A96 96 0 0 1 ${120 + Math.sin((w + (g.tol ?? 2)) * r) * 96} ${120 - Math.cos((w + (g.tol ?? 2)) * r) * 96}Z" fill="#bbf7d0"/><line x1="120" y1="120" x2="${120 + Math.sin(w * r) * 96}" y2="${120 - Math.cos(w * r) * 96}" stroke="#16a34a" stroke-width="3"/>` }
      h += `<g transform="translate(120,120) rotate(${a})"><rect x="-26" y="-32" width="52" height="64" rx="9" fill="#ffc928"/><rect x="-19" y="-25" width="38" height="46" rx="6" fill="#f8fafc"/><rect x="-37" y="-14" width="11" height="30" rx="3" fill="#1f2937"/><rect x="26" y="-14" width="11" height="30" rx="3" fill="#1f2937"/><path d="M0 -40l-9 11h18z" fill="#ea580c"/></g>`;
      S.innerHTML = h };
    const tab = el.querySelector('.mzt');
    const info = () => { const g = b.tasks[m]; el.querySelector('.gyq').innerHTML = `${g.n}: ${g.s || `استدر ${g.want}° (± ${g.tol ?? 2})${g.t !== undefined ? ` في ${g.t} ثانية أو أقل` : ''}`}`; draw(0, g);
      if (tab) tab.querySelectorAll('button').forEach((x, i) => { x.classList.toggle('on', i === m); x.querySelector('.ald').textContent = sol.has(i) ? '✓' : '' }) };
    if (tab) tab.onclick = e => { const x = e.target.closest('[data-m]'); if (x) { m = +x.dataset.m; info() } };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[m], v = c => { const q = el.querySelector(c); return q ? parseFloat(q.value) : 0 };
      const p = { mode: b.mode, s1: v('.gs1'), a1: v('.ga1'), s2: b.mode === 'two' ? v('.gs2') : v('.gs1'), a2: v('.ga2'), reset: b.reset ? el.querySelector('.grs0').checked : true };
      if (b.mode !== 'two') p.s1 = v('.gs1');
      const r = gyRun(p, g), ok = gyOk(r, g); let k = 0; const N = 36;
      const an = () => { k++; draw(r.ang * Math.min(1, k / N), g); if (k < N) requestAnimationFrame(an); else fin() };
      const fin = () => { el.querySelector('.g1').textContent = r.ang + '°'; el.querySelector('.g2').textContent = r.t + ' ث';
        log.insertAdjacentHTML('beforeend', `<li>${g.n}: ${b.mode === 'two' ? `${p.s1}% حتى ${p.a1}° ثم ${p.s2}% حتى ${p.a2}°` : `${p.s1}% حتى ${p.a2}°`}${b.reset ? (p.reset ? ' (صُفّر)' : ' (بلا تصفير)') : ''} ← ${r.ang}° في ${r.t} ث ${ok ? '✓' : '✗'}</li>`);
        if (ok) { sol.add(m); info(); draw(r.ang, g); if (sol.size === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'دوران دقيق!'); star(b.id) } else fb(F, true, 'صحيح! جرّب المهمة الأخرى.') }
        else fb(F, false, Math.abs(r.ang - g.want) > (g.tol ?? 2) ? (r.ang > g.want ? `تجاوز الهدف بـ ${Math.round((r.ang - g.want) * 10) / 10}°. الروبوت لا يتوقف فورًا: كلما زادت السرعة زاد التجاوز.` : `لم يكمل الدوران (نقص ${Math.round((g.want - r.ang) * 10) / 10}°).${b.reset && !p.reset ? ' هل كانت قراءة الجيروسكوب صفرًا عند البداية؟' : ''}`) : 'الزاوية صحيحة لكنه بطيء. هل يمكن البدء بسرعة ثم الإبطاء قرب الهدف؟') };
      an() };
  },
  para(el, b) {
    const F = el.querySelector('.fb'), P = el.querySelector('.prp'), K = [...el.querySelectorAll('.prk')], S = el.querySelector('.pgs'), gl = [...el.querySelectorAll('.prg li')];
    let sk = K.map(() => []), sel = null; const hd = () => K.map(k => +k.querySelector('.prh').value);
    if (st.done[b.id] && b.ans) { sk = b.ans.s.map(a => a.slice()); K.forEach((k, i) => k.querySelector('.prh').value = b.ans.h[i]) }
    const card = (i, w) => { const c = b.cards[i]; return `<button class="prc ${sel === i ? 'on' : ''}" data-c="${i}" data-w="${w}" style="background:${c.c || '#0b5fd6'}">${c.n}${c.d ? ` <small>${c.d} ث</small>` : ''}</button>` };
    const draw = () => { const used = new Set(sk.flat()); P.innerHTML = b.cards.map((_, i) => used.has(i) ? '' : card(i, 'p')).join('') || '<span class="note">وُضعت كل البطاقات.</span>';
      K.forEach((k, i) => k.querySelector('.prb').innerHTML = sk[i].map(c => card(c, i)).join('') || '<span class="note">اضغط هنا لتضع البطاقة المختارة</span>') };
    const gantt = r => { const E = Math.max(1, r.end), W = 440 / E; let h = `<rect width="520" height="140" fill="#fffdf5"/>`;
      K.forEach((_, i) => { h += `<text x="6" y="${30 + i * 34}" font-size="12" font-weight="800" fill="#334155">برنامج ${i + 1}</text>` });
      Object.entries(r.cs).forEach(([c, [a, z, i]]) => { const C = b.cards[c]; h += `<rect x="${70 + a * W}" y="${16 + i * 34}" width="${Math.max(6, (z - a) * W)}" height="22" rx="5" fill="${C.c || '#0b5fd6'}"/><text x="${72 + a * W}" y="${31 + i * 34}" font-size="11" font-weight="700" fill="#fff">${C.n.slice(0, Math.max(3, Math.floor((z - a) * W / 7)))}</text>` });
      for (let s = 0; s <= E; s += Math.max(1, Math.ceil(E / 10))) h += `<line x1="${70 + s * W}" y1="${20 + K.length * 34}" x2="${70 + s * W}" y2="${26 + K.length * 34}" stroke="#64748b"/><text x="${70 + s * W}" y="${40 + K.length * 34}" text-anchor="middle" font-size="11" fill="#334155">${s}</text>`;
      h += `<text x="510" y="${40 + K.length * 34}" text-anchor="end" font-size="11" fill="#334155">ثانية</text>`; S.innerHTML = h };
    draw(); if (st.done[b.id]) { const r = paraRun(b, sk, hd()); gantt(r); fb(F, true, b.w || '') }
    P.onclick = e => { const x = e.target.closest('[data-c]'); if (!x) return; sel = sel === +x.dataset.c ? null : +x.dataset.c; draw() };
    K.forEach((k, i) => k.querySelector('.prb').onclick = e => { const x = e.target.closest('[data-c]');
      if (sel !== null) { sk.forEach((q, j) => sk[j] = q.filter(v => v !== sel)); sk[i].push(sel); sel = null; draw(); return }
      if (x) { const c = +x.dataset.c; sk[i] = sk[i].filter(v => v !== c); draw() } });
    el.querySelector('.rs').onclick = () => { sk = K.map(() => []); sel = null; draw(); S.innerHTML = ''; gl.forEach(l => l.querySelector('.ald').textContent = '') };
    el.querySelector('.go').onclick = () => { const r = paraRun(b, sk, hd()); gantt(r); let all = true;
      b.goals.forEach((g, i) => { const ok = paraGoal(g, r, b); if (!ok) all = false; gl[i].querySelector('.ald').innerHTML = ok ? '<b style="color:var(--ok)">✓</b>' : '<b style="color:var(--bad)">✗</b>' });
      if (all) { el.classList.add('done'); fb(F, true, b.w || `انتهى كل شيء في ${r.end} ثانية.`); star(b.id) } else fb(F, false, b.hint || 'بعض الشروط لم تتحقق. انظر إلى الخط الزمني.') };
  },
  arm(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.ars'), log = el.querySelector('.pclog'), a1 = el.querySelector('.aa1'), a2 = el.querySelector('.aa2'), sc = 180 / (b.l1 + b.l2 + 2); let t = st.done[b.id] ? b.tg.length : 0, cur = [b.p0 ? b.p0[0] : 90, b.p0 ? b.p0[1] : 0], busy = false;
    a1.value = cur[0]; a2.value = cur[1];
    const X = x => 200 + x * sc, Y = y => 220 - y * sc;
    const draw = (q1, q2) => { const p = armFK(b, q1, q2); let h = `<rect width="400" height="260" fill="#fffdf5"/>`;
      for (let x = -40; x <= 40; x += 5) h += `<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="220" stroke="#eef2f7"/>`; for (let y = 0; y <= 40; y += 5) h += `<line x1="0" y1="${Y(y)}" x2="400" y2="${Y(y)}" stroke="#eef2f7"/>`;
      h += `<rect x="0" y="220" width="400" height="40" fill="#e2e8f0"/>`;
      (b.obs || []).forEach(o => h += `<rect x="${X(o[0])}" y="${Y(o[1] + o[3])}" width="${o[2] * sc}" height="${o[3] * sc}" fill="#94a3b8"/>`);
      b.tg.forEach((g, i) => h += `<circle cx="${X(g.x)}" cy="${Y(g.y)}" r="${(b.tol || 2) * sc}" fill="${i < t ? '#bbf7d0' : i === t ? '#fecaca' : '#f1f5f9'}" stroke="${i === t ? '#e11d48' : '#94a3b8'}" stroke-width="2"/><text x="${X(g.x)}" y="${Y(g.y) + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1b2a">${g.n}</text>`);
      h += `<rect x="${X(0) - 26}" y="${Y(0) - 8}" width="52" height="16" rx="4" fill="#ffc928"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(p.x1)}" y2="${Y(p.y1)}" stroke="#0b5fd6" stroke-width="12" stroke-linecap="round"/><line x1="${X(p.x1)}" y1="${Y(p.y1)}" x2="${X(p.x)}" y2="${Y(p.y)}" stroke="#38bdf8" stroke-width="9" stroke-linecap="round"/><circle cx="${X(0)}" cy="${Y(0)}" r="9" fill="#0f172a"/><circle cx="${X(p.x1)}" cy="${Y(p.y1)}" r="7" fill="#0f172a"/><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="6" fill="#ea580c"/>`;
      S.innerHTML = h; el.querySelector('.arp').textContent = `x = ${Math.round(p.x)} سم، y = ${Math.round(p.y)} سم`; return p };
    const info = () => { const g = b.tg[t]; el.querySelector('.arq').innerHTML = g ? `المهمة ${t + 1} من ${b.tg.length}: ${g.s || `أوصل الملقط إلى الهدف «${g.n}» (x = ${g.x}، y = ${g.y})`}` : '<b>أنجزت كل المهام!</b>' };
    info(); draw(...cur); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { if (busy) return; const to = [+a1.value, +a2.value], fr = cur.slice(), N = 30; let k = 0; busy = true;
      const an = () => { k++; const q = [fr[0] + (to[0] - fr[0]) * k / N, fr[1] + (to[1] - fr[1]) * k / N]; const p = draw(...q); if (k < N) requestAnimationFrame(an); else fin(p) };
      const fin = p => { busy = false; cur = to; const g = b.tg[t]; if (!g) return; const d = Math.hypot(p.x - g.x, p.y - g.y), low = p.y1 < 0 || p.y < 0, ok = d <= (b.tol || 2) && !low;
        log.insertAdjacentHTML('beforeend', `<li>الكتف ${to[0]}°، المرفق ${to[1]}° ← (${Math.round(p.x)}، ${Math.round(p.y)}) ${ok ? '✓' : '✗'}</li>`);
        if (ok) { t++; info(); draw(...cur); if (t === b.tg.length) { el.classList.add('done'); fb(F, true, b.w || 'ذراعك الآلي دقيق!'); star(b.id) } else fb(F, true, g.w || 'وصل! المهمة التالية.') }
        else fb(F, false, low ? 'اصطدمت الذراع بالأرض! اختر زوايا تبقيها فوق الطاولة.' : g.h || `الملقط بعيد عن الهدف ${Math.round(d)} سم. غيّر زاوية واحدة في كل مرة وراقب.`) };
      an() };
  },
  myb(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.mys'), R0 = el.querySelector('.myr'), M0 = el.querySelector('.mym'), T0 = el.querySelector('.myt');
    if (st.done[b.id]) { R0.value = 'ن'; M0.value = 'ط'; T0.value = '360 ÷ ن' }
    const ok = { rep: 'ن', mv: 'ط', tn: '360 ÷ ن' };
    const draw = sel => { let h = ''; b.calls.forEach(([n, l], i) => { const ox = i * 170 + 85, sc = 4, tgt = myPath(ok, n, l), me = sel ? myPath(sel, n, l) : null;
        const all = tgt.concat(me || []), xs = all.map(p => p[0]), ys = all.map(p => p[1]), mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2, s = Math.min(sc, 130 / Math.max(1, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)));
        const P = pts => pts.map(([x, y]) => `${(ox + (x - mx) * s).toFixed(1)},${(85 + (y - my) * s).toFixed(1)}`).join(' ');
        h += `<rect x="${i * 170 + 4}" y="4" width="162" height="182" rx="10" fill="#fffdf5" stroke="#e2e8f0"/><polyline points="${P(tgt)}" fill="none" stroke="#cbd5e1" stroke-width="7" stroke-linejoin="round"/>${me ? `<polyline points="${P(me)}" fill="none" stroke="var(--c)" stroke-width="3" stroke-linejoin="round"/>` : ''}<text x="${ox}" y="178" text-anchor="middle" font-size="14" font-weight="800" fill="#0d1b2a">مضلع (${n}، ${l})</text>` });
      S.innerHTML = h };
    draw(st.done[b.id] ? ok : null); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const sel = { rep: R0.value, mv: M0.value, tn: T0.value }; draw(sel);
      const good = b.calls.every(([n, l]) => { const a = myPath(sel, n, l), c = myPath(ok, n, l); return a.length === c.length && a.every((p, i) => Math.hypot(p[0] - c[i][0], p[1] - c[i][1]) < .01) });
      if (good) { el.classList.add('done'); fb(F, true, b.w || 'كتلة واحدة ترسم كل المضلعات!'); star(b.id) }
      else fb(F, false, sel.rep !== 'ن' && sel.rep !== ok.rep ? 'كم ضلعًا للمضلع؟ عدد التكرار يجب أن يتغيّر مع المدخل.' : sel.mv !== 'ط' ? 'طول الضلع يجب أن يأتي من المدخل.' : 'زاوية الدوران الخارجية لمضلع منتظم = 360 ÷ عدد الأضلاع.') };
  }
});

/* ===== إضافات الأول المتوسط - الترم الثاني (SPIKE Prime): steer accel route dlog stat calib teach trade trial runs ===== */
const STV = [-100, -75, -50, -25, 0, 25, 50, 75, 100];
const r1 = v => Math.round(v * 10) / 10;
/* التوجيه: s سالب = يسار. D = ما تقطعه العجلة الخارجية بالسنتيمتر */
const stRun = (p0, s, D) => { const k = 1 - Math.abs(s) / 50, tw = 11.2, N = 60, sg = s < 0 ? 1 : -1, pts = [[p0.x, p0.y]]; let x = p0.x, y = p0.y, h = p0.h * Math.PI / 180;
  for (let i = 0; i < N; i++) { const d = D / N, dc = d * (1 + k) / 2, dh = d * (1 - k) / tw * sg; h += dh / 2; x += dc * Math.cos(h); y += dc * Math.sin(h); h += dh / 2; pts.push([x, y]) }
  return { x, y, h: ((h * 180 / Math.PI) % 360 + 360) % 360, pts, k } };
const stOk = (g, r) => { const t = stRun(g.p0, g.sol[0], g.sol[1]); let dh = Math.abs(r.h - t.h) % 360; if (dh > 180) dh = 360 - dh;
  return Math.hypot(r.x - t.x, r.y - t.y) <= (g.tol || 3) && (!g.hd || dh <= 8) };
/* التسارع: سرعة ونمط تسارع ← زمن وتجاوز وانحراف */
const ACC = ['فوري', 'متوسط', 'ناعم'], ACR = [0, .5, 1], ACO = [.0012, .0005, .0002], ACH = [.0008, .0003, .0001];
const acRun = (g, sp, a) => { const v = sp * .4; return { t: Math.round((g.D / v + ACR[a]) * 100) / 100, over: r1(sp * sp * ACO[a]), dev: r1(sp * sp * ACH[a]), v } };
const acOk = (g, r) => r.over <= g.tol && r.t <= g.T && (g.dev === undefined || r.dev <= g.dev);
/* خريطة الساحة */
const rtRun = (b, prog) => { let x = b.start.x, y = b.start.y, h = b.start.h; const pts = [[x, y]], R = 6; let hit = null;
  const bad = (px, py) => px < R || py < R || px > b.W - R || py > b.H - R ? 'حافة الساحة' : (b.obs || []).find(o => px > o[0] - R && px < o[0] + o[2] + R && py > o[1] - R && py < o[1] + o[3] + R) ? 'عائق' : null;
  for (const [c, v] of prog) { if (c === 'r') h -= v; else if (c === 'l') h += v; else { const d = c === 'f' ? v : -v, n = Math.max(1, Math.ceil(Math.abs(d) / 2));
      for (let i = 0; i < n; i++) { x += d / n * Math.cos(h * Math.PI / 180); y += d / n * Math.sin(h * Math.PI / 180); pts.push([x, y]); const w = bad(x, y); if (w) { hit = w; break } } }
    if (hit) break }
  const vis = (b.ms || []).map(m => pts.some(p => Math.hypot(p[0] - m.x, p[1] - m.y) <= (m.r || 10)));
  const B0 = b.base, home = !B0 || (x >= B0[0] && x <= B0[0] + B0[2] && y >= B0[1] && y <= B0[1] + B0[3]);
  return { pts, hit, vis, home, x, y, h } };
const rtOk = (b, r) => !r.hit && r.vis.every(v => v) && (!b.home || r.home);
/* تسجيل البيانات */
const dlF = (sg, t) => sg.base + (sg.ev || []).reduce((a, e) => a + e.h * Math.exp(-(((t - e.t) / e.w) ** 2)), 0);
const dlRun = (sg, dt, dur) => { const n = Math.round(dur / dt) + 1, s = []; for (let i = 0; i < n; i++) { const t = i * dt; s.push([r1(t), Math.round(dlF(sg, t))]) } return s };
const dlOk = (g, dt, dur) => { const n = Math.round(dur / dt) + 1, sg = g.sig, last = Math.max(...sg.ev.map(e => e.t + 2 * e.w));
  if (n > g.max) return { ok: false, why: `${n} قراءة أكثر من سعة الذاكرة (${g.max}).` };
  if (dur < last) return { ok: false, why: 'توقّف التسجيل قبل أن تنتهي كل الأحداث.' };
  const s = dlRun(sg, dt, dur), miss = sg.ev.filter(e => Math.max(...s.filter(p => Math.abs(p[0] - e.t) <= 2 * e.w).map(p => Math.abs(p[1] - sg.base)), 0) < Math.abs(e.h) * (1 - (g.tol || .15)));
  if (miss.length) return { ok: false, why: `فاتك ${miss.length === sg.ev.length ? 'الحدث' : miss.length + ' من الأحداث'}: الفاصل بين القراءات كبير فمرّت قمّة الحدث بين قراءتين.` };
  return { ok: true, n } };
/* الإحصاء */
const stCalc = (d, k, thr) => { const s = d.slice().sort((a, c) => a - c), n = d.length;
  return k === 'max' ? s[n - 1] : k === 'min' ? s[0] : k === 'range' ? s[n - 1] - s[0] : k === 'avg' ? r1(d.reduce((a, c) => a + c, 0) / n) : k === 'med' ? (n % 2 ? s[(n - 1) / 2] : r1((s[n / 2 - 1] + s[n / 2]) / 2)) : k === 'cnt' ? d.filter(v => v > thr).length : k === 'sum' ? d.reduce((a, c) => a + c, 0) : 0 };
const STK = { max: 'أكبر قيمة', min: 'أصغر قيمة', range: 'المدى (الأكبر − الأصغر)', avg: 'المتوسط (لأقرب منزلة عشرية)', med: 'الوسيط', cnt: 'عدد القراءات الأكبر من', sum: 'المجموع' };
/* المعايرة */
const caAns = g => g.k === 'mid' ? (g.b + g.w) / 2 : g.k === 'norm' ? Math.round((g.r - g.b) / (g.w - g.b) * 100) : g.k === 'raw' ? Math.round(g.b + g.n * (g.w - g.b) / 100) : g.k === 'err' ? Math.round((g.r - g.b) / (g.w - g.b) * 100) - 50 : 0;
/* التعليم بالعرض */
const teOk = (b, rec) => rec.length === b.tg.length && b.tg.every((t, i) => Math.abs(rec[i][0] - t.a) <= (b.tol || 5) && (t.g === undefined || rec[i][1] === t.g));
/* مصفوفة القرار */
const trTot = (d, w) => d.v.reduce((a, v, i) => a + v * w[i], 0);
const trBest = (b, sc) => { let bi = -1, bv = -1; b.des.forEach((d, i) => { if (sc.maxW && d.wd > sc.maxW) return; const v = trTot(d, sc.w); if (v > bv) { bv = v; bi = i } }); return bi };
/* الموثوقية */
const tiRnd = seed => { let s = seed || 11; return () => (s = (s * 16807) % 2147483647) / 2147483647 };
const tiRun = (b, on) => { const p = b.causes.map((c, i) => b.fixes.reduce((q, f, j) => on[j] && f.cut[i] !== undefined ? q * f.cut[i] : q, c.p));
  const t = b.fixes.reduce((a, f, j) => a + (on[j] ? f.dt : 0), b.t0), N = b.runs || 10, P = p.reduce((a, v) => a * (1 - v), 1), ok = Math.round(N * P), nf = N - ok;
  const sh = p.reduce((a, v) => a + v, 0) || 1, cnt = p.map(v => Math.floor(nf * v / sh)); let left = nf - cnt.reduce((a, v) => a + v, 0);
  p.map((v, i) => [nf * v / sh - cnt[i], i]).sort((a, c) => c[0] - a[0]).forEach(([, i]) => { if (left > 0) { cnt[i]++; left-- } });
  const fl = []; cnt.forEach((c, i) => { for (let k = 0; k < c; k++) fl.push(i) }); const rs = Array(N).fill(-1), rnd = tiRnd(b.seed), pos = [...Array(N).keys()].map(k => [rnd(), k]).sort((a, c) => a[0] - c[0]).map(v => v[1]);
  fl.forEach((c, k) => rs[pos[k]] = c);
  return { p, t: r1(t), rs, ok, P } };
const tiOk = (b, r) => r.ok >= b.need && r.t <= b.T;
/* جولات المسابقة */
const ruRun = (b, as) => { const used = new Set(as.filter(v => v > 0)); let pts = 0, t = used.size * b.ov; const att = {}; let clash = null;
  as.forEach((r, i) => { if (r <= 0) return; const m = b.ms[i]; pts += m.pts; t += m.t; if (m.att) { if (att[r] && att[r] !== m.att) clash = r; att[r] = att[r] || m.att } });
  return { pts, t, clash, used: used.size } };
const ruOk = (b, r) => !r.clash && r.t <= b.T && r.pts >= b.goal;
Object.assign(R, {
  steer: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'حرّك الروبوت بالتوجيه'}</h3><p>${b.q}</p><p class="rd sqq"></p>
    <svg class="sts" viewBox="0 0 ${(b.W || 120) * 4} ${(b.H || 80) * 4}" role="img" aria-label="الساحة"></svg>
    <div class="rule"><div>ابدأ التحرّك بتوجيه <select class="ssv" aria-label="قيمة التوجيه">${opt(STV, 0)}</select> لمسافة <input class="ssd" type="number" inputmode="decimal" step="any" min="0" aria-label="المسافة"> سم</div></div>
    <p class="note">التوجيه السالب يلفّ يسارًا والموجب يمينًا. المسافة هي ما تقطعه العجلة الخارجية (الأسرع). عند 50 تقف العجلة الداخلية، وعند 100 تدور عكس الخارجية فيلفّ الروبوت في مكانه.</p>
    <div class="cmd"><button class="pri go">▶ تحرّك</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  accel: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اضبط السرعة والتسارع'}</h3><p>${b.q}</p><p class="rd acq"></p>
    <svg class="acs" viewBox="0 0 520 120" role="img" aria-label="المضمار"></svg><svg class="pcg acg" viewBox="0 0 520 150" role="img" aria-label="السرعة مع الزمن"></svg>
    <div class="rule"><div>السرعة <select class="asp" aria-label="السرعة">${opt(b.sp.map(s => s + '%'), b.sp[0] + '%')}</select> · الانطلاق والوقوف <select class="aac" aria-label="التسارع">${ACC.map((a, i) => `<option value="${i}">${a}</option>`).join('')}</select></div></div>
    <div class="cmd"><button class="pri go">▶ شغّل</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  route: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'خطّط مسار المهمة'}</h3><p>${b.q}</p>
    <svg class="rts" viewBox="0 0 ${b.W * 3} ${b.H * 3}" role="img" aria-label="خريطة الساحة"></svg>
    <p class="kleg">${(b.ms || []).map(m => `<span><i style="background:#ffc928"></i>${m.n}</span>`).join('')}${b.base ? '<span><i style="background:#bbf7d0"></i>منطقة الانطلاق والعودة</span>' : ''}<span><i style="background:#475569"></i>عائق</span></p>
    <div class="rule"><div><input class="rn" type="number" inputmode="numeric" min="1" max="250" value="20" aria-label="المسافة"> سم: <button class="rf">↑ تقدّم</button> <button class="rb">↓ ارجع</button></div>
    <div>استدر في مكانه <select class="ra" aria-label="الزاوية">${opt([45, 90, 135, 180], 90)}</select>°: <button class="rr">↷ يمينًا</button> <button class="rl">↶ يسارًا</button></div></div>
    <p class="note">الشبكة كل 10 سم. اضغط على أي أمر في البرنامج لتحذفه.${b.max ? ` أقصى عدد للأوامر: ${b.max}.` : ''}</p>
    <ol class="rtp prog-list" aria-label="البرنامج"></ol><div class="cmd"><button class="pri go">▶ شغّل البرنامج</button><button class="clr">امسح البرنامج</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  dlog: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'سجّل البيانات'}</h3><p>${b.q}</p>
    ${b.tasks.length > 1 ? `<div class="cmd mzt">${b.tasks.map((g, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">${g.n}</button>`).join('')}</div>` : ''}<p class="rd dlq"></p>
    <svg class="pcg dls" viewBox="0 0 520 220" role="img" aria-label="الرسم البياني الخطي"></svg>
    <div class="rule"><div>خذ قراءة كل <select class="ddt" aria-label="الفاصل">${b.dt.map(v => `<option value="${v}">${v} ث</option>`).join('')}</select> لمدة <select class="ddu" aria-label="المدة">${b.dur.map(v => `<option value="${v}">${v} ث</option>`).join('')}</select></div></div>
    <p class="rd">عدد القراءات: <b class="dln"></b></p><div class="cmd"><button class="pri go">▶ سجّل</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  stat: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'احسب من القائمة'}</h3><p>${b.q}</p>
    <svg class="pcg sbs" viewBox="0 0 520 200" role="img" aria-label="القراءات"></svg><p class="rd">القائمة «${b.ln || 'القراءات'}»: [${b.data.join('، ')}] ${b.unit ? `<small>(${b.unit})</small>` : ''}</p>
    <div class="sbt">${b.tasks.map((g, i) => `<div class="kq">${g.s || STK[g.k] + (g.k === 'cnt' ? ' ' + g.thr : '')} = <input class="sbn" data-i="${i}" type="number" inputmode="decimal" step="any" aria-label="${(g.s || STK[g.k]).replace(/"/g, '')}"> <span class="ald"></span></div>`).join('')}</div>
    <div class="cmd"><button class="pri chk">✓ تحقّق</button></div><div class="fb"></div></div>`,
  calib: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'عاير حسّاس الضوء'}</h3><p>${b.q}</p><p class="rd caq"></p>
    <svg class="pcg cas" viewBox="0 0 520 130" role="img" aria-label="مقياس الانعكاس"></svg>
    <div class="kq">الجواب = <input class="can" type="number" inputmode="decimal" step="any" aria-label="الجواب"></div><div class="cmd"><button class="pri go">✓ تحقّق</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  teach: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'علّم الذراع بيدك'}</h3><p>${b.q}</p>
    <div class="mzw"><div><svg class="tes" viewBox="0 0 320 200" role="img" aria-label="الذراع من الأعلى"></svg></div>
    <div><div class="rule"><div>أدِر الذراع بيدك: <input class="tea" type="range" min="0" max="180" step="5" value="90" aria-label="زاوية الذراع"> <b class="tev">90°</b></div>
    <div>الماسك: <label><input type="radio" name="tg${b.id}" value="o" checked> مفتوح</label> <label><input type="radio" name="tg${b.id}" value="c"> مغلق</label></div></div>
    <div class="cmd"><button class="rec">● سجّل الموضع في القائمة</button><button class="clr">امسح القائمة</button></div>
    <p class="rd">القائمة «المواضع»: <span class="tel">[ ]</span></p><div class="cmd"><button class="pri go">▶ أعد التشغيل من القائمة</button></div></div></div>
    <ol class="prg">${b.tg.map((t, i) => `<li>${i + 1}. ${t.n} <span class="ald"></span></li>`).join('')}</ol><div class="fb"></div></div>`,
  trade: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'مصفوفة القرار'}</h3><p>${b.q}</p>
    ${b.scen.length > 1 ? `<div class="cmd mzt">${b.scen.map((s, i) => `<button data-m="${i}" class="${i ? '' : 'on'}">${s.n}</button>`).join('')}</div>` : ''}<p class="rd trq"></p>
    <div class="rule"><div>${b.crit.map((c, i) => `<label>وزن «${c}» <select class="tw" data-i="${i}" aria-label="وزن ${c}"><option value="">؟</option>${opt([0, 1, 2, 3])}</select></label>`).join(' ')}</div></div>
    <table class="fst trm"><thead><tr><th>التصميم</th>${b.crit.map(c => `<th>${c}</th>`).join('')}${b.scen.some(s => s.maxW) ? '<th>العرض</th>' : ''}<th>المجموع الموزون</th></tr></thead><tbody></tbody></table>
    <div class="kq">التصميم الذي نختاره: <select class="tch" aria-label="التصميم المختار"><option value="">؟</option>${b.des.map((d, i) => `<option value="${i}">${d.n}</option>`).join('')}</select></div>
    <div class="cmd"><button class="pri go">✓ تحقّق</button></div><div class="fb"></div></div>`,
  trial: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اختبر الموثوقية'}</h3><p>${b.q}</p>
    <div class="mzw"><div><table class="fst"><thead><tr><th>سبب الفشل</th><th>احتماله الآن</th></tr></thead><tbody class="tic"></tbody></table></div>
    <div><div class="rule">${b.fixes.map((f, i) => `<div><label><input type="checkbox" class="tif" data-i="${i}"> ${f.n} <small>(+${f.dt} ث)</small></label></div>`).join('')}</div>
    <p class="rd">زمن المهمة: <b class="tit"></b> ث (الحد ${b.T} ث)</p><div class="cmd"><button class="pri go">▶ جرّب ${b.runs || 10} مرات</button></div></div></div>
    <div class="tir" aria-live="polite"></div><div class="fb"></div></div>`,
  runs: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'خطّط جولات المسابقة'}</h3><p>${b.q}</p>
    <table class="fst"><thead><tr><th>المهمة</th><th>النقاط</th><th>الزمن</th><th>الملحق</th><th>الجولة</th></tr></thead><tbody>${b.ms.map((m, i) => `<tr><td>${m.n}</td><td>${m.pts}</td><td>${m.t} ث</td><td>${m.att || 'بلا ملحق'}</td><td><select class="rus" data-i="${i}" aria-label="جولة ${m.n}"><option value="0">لا ننفّذها</option>${Array.from({ length: b.nr || 3 }, (_, k) => `<option value="${k + 1}">الجولة ${k + 1}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>
    <p class="note">كل جولة مستخدمة تضيف ${b.ov} ث (العودة إلى القاعدة وتغيير الملحق). في الجولة الواحدة ملحق واحد فقط. الزمن الكلي ${b.T} ث.</p>
    <svg class="pcg rug" viewBox="0 0 520 90" role="img" aria-label="الخط الزمني"></svg><p class="rd">النقاط: <b class="rup">0</b> · الزمن: <b class="rut">0</b> من ${b.T} ث</p>
    <div class="cmd"><button class="pri go">✓ تحقّق من الخطة</button></div><div class="fb"></div></div>`
});
const fieldBot = (x, y, h, s = 1) => `<g transform="translate(${x},${y}) rotate(${-h + 90}) scale(${s})"><rect x="-13" y="-16" width="26" height="32" rx="5" fill="#ffc928" stroke="#0d1b2a" stroke-width="1.5"/><rect x="-9" y="-11" width="18" height="18" rx="3" fill="#f8fafc"/><rect x="-18" y="-8" width="5" height="16" rx="2" fill="#1f2937"/><rect x="13" y="-8" width="5" height="16" rx="2" fill="#1f2937"/><path d="M0 -22l-6 7h12z" fill="#ea580c"/></g>`;
Object.assign(B, {
  steer(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.sts'), log = el.querySelector('.pclog'), W = b.W || 120, H = b.H || 80, sc = 4, X = x => x * sc, Y = y => (H - y) * sc;
    let t = st.done[b.id] ? b.tasks.length : 0, busy = false;
    const draw = (path, pose) => { const g = b.tasks[Math.min(t, b.tasks.length - 1)]; let h = '';
      for (let x = 0; x <= W; x += 10) h += `<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="${H * sc}" stroke="#e2e8f0"/>`; for (let y = 0; y <= H; y += 10) h += `<line x1="0" y1="${Y(y)}" x2="${W * sc}" y2="${Y(y)}" stroke="#e2e8f0"/>`;
      if (t < b.tasks.length) { const T = stRun(g.p0, g.sol[0], g.sol[1]); h += `<circle cx="${X(T.x)}" cy="${Y(T.y)}" r="${(g.tol || 3) * sc}" fill="#16a34a" opacity=".25" stroke="#16a34a" stroke-width="3"/><text x="${X(T.x)}" y="${Y(T.y) - (g.tol || 3) * sc - 6}" text-anchor="middle" font-size="15" font-weight="800" fill="#166534">${g.tn || 'الهدف'}</text>`;
        if (g.hd) h += `<line x1="${X(T.x)}" y1="${Y(T.y)}" x2="${X(T.x + 9 * Math.cos(T.h * Math.PI / 180))}" y2="${Y(T.y + 9 * Math.sin(T.h * Math.PI / 180))}" stroke="#166534" stroke-width="4" stroke-dasharray="6 4"/>` }
      if (path) h += `<polyline points="${path.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="#0b5fd6" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
      const p = pose || (g ? g.p0 : { x: 10, y: 10, h: 90 }); h += fieldBot(X(p.x), Y(p.y), p.h, 1.2); S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.sqq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>'; draw() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { if (busy || t >= b.tasks.length) return; const g = b.tasks[t], s = +el.querySelector('.ssv').value, dv = el.querySelector('.ssd').value, D = +dv;
      if (dv === '' || isNaN(D) || D <= 0) { fb(F, false, 'اكتب المسافة أولًا.'); return } if (D > 400) { fb(F, false, 'المسافة كبيرة جدًا على هذه الساحة.'); return }
      const r = stRun(g.p0, s, D), ok = stOk(g, r); let k = 1; busy = true; F.textContent = '';
      const step = () => { const q = r.pts.slice(0, k + 1), e = q[q.length - 1], pr = q[Math.max(0, q.length - 2)], hh = k < 2 ? g.p0.h : Math.atan2(e[1] - pr[1], e[0] - pr[0]) * 180 / Math.PI;
        draw(q, { x: e[0], y: e[1], h: k >= r.pts.length - 1 ? r.h : hh }); if (k++ < r.pts.length - 1) return requestAnimationFrame(step); busy = false;
        log.insertAdjacentHTML('beforeend', `<li>توجيه ${s} لمسافة ${D} سم ← العجلة الداخلية بسرعة ${Math.round(r.k * 100)}% من الخارجية ${ok ? '✓' : '✗'}</li>`);
        if (ok) { t++; if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'تتحكّم في المنعطفات بدقة!'); star(b.id) } else fb(F, true, g.w || 'وصلت! المهمة التالية.'); setTimeout(info, 900) }
        else fb(F, false, g.h || 'لم يصل الروبوت إلى الهدف. هل المنعطف أضيق أم أوسع من اللازم؟ هل المسافة أطول أم أقصر؟') };
      step() };
  },
  accel(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.acs'), G = el.querySelector('.acg'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0, busy = false;
    const track = (g, pos, dev, over) => { const X = c => 30 + c * 440 / (g.D + 15); let h = `<rect x="10" y="30" width="500" height="60" rx="10" fill="#f1f5f9"/><rect x="${X(0) - 4}" y="26" width="4" height="68" fill="#16a34a"/><rect x="${X(g.D)}" y="22" width="5" height="76" fill="#e11d48"/>`;
      h += `<rect x="${X(g.D)}" y="30" width="${g.tol * 440 / (g.D + 15)}" height="60" fill="#e11d48" opacity=".15"/><text x="${X(g.D)}" y="16" text-anchor="middle" font-size="13" font-weight="800" fill="#e11d48">خط الوقوف (${g.D} سم)</text>`;
      h += `<g transform="translate(${X(pos)},60) rotate(${dev || 0})"><rect x="-26" y="-16" width="26" height="32" rx="5" fill="#ffc928" stroke="#0d1b2a"/><rect x="-24" y="-21" width="18" height="6" rx="2" fill="#1f2937"/><rect x="-24" y="15" width="18" height="6" rx="2" fill="#1f2937"/><path d="M6 0l-7 -6v12z" fill="#ea580c"/></g>`;
      if (over !== undefined) h += `<text x="260" y="112" text-anchor="middle" font-size="14" font-weight="800" fill="#334155">تجاوز الخط ${over} سم · انحرف ${dev}°</text>`; S.innerHTML = h };
    const graph = (r, a) => { if (!r) { G.innerHTML = ''; return } const T = Math.max(r.t, 1), sx = x => 40 + x * 460 / T, sy = v => 130 - v * 100 / 40, ra = ACR[a] / 2;
      G.innerHTML = `<line x1="40" y1="130" x2="505" y2="130" stroke="#334155"/><line x1="40" y1="20" x2="40" y2="130" stroke="#334155"/><text x="500" y="146" text-anchor="end" font-size="12" fill="#334155">الزمن ${r.t} ث</text><text x="44" y="16" font-size="12" fill="#334155">السرعة</text>
      <polyline points="${sx(0)},${sy(0)} ${sx(ra)},${sy(r.v)} ${sx(r.t - ra)},${sy(r.v)} ${sx(r.t)},${sy(0)}" fill="rgba(11,95,214,.15)" stroke="#0b5fd6" stroke-width="4" stroke-linejoin="round"/>` };
    const info = () => { const g = b.tasks[t]; el.querySelector('.acq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s} <small>(قف قبل أن تتجاوز الخط بأكثر من ${g.tol} سم، في ${g.T} ث أو أقل${g.dev !== undefined ? `، وانحراف لا يزيد على ${g.dev}°` : ''})</small>` : '<b>أنجزت كل المهام!</b>'; if (g) track(g, 0); graph() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { if (busy || t >= b.tasks.length) return; const g = b.tasks[t], sp = parseInt(el.querySelector('.asp').value), a = +el.querySelector('.aac').value, r = acRun(g, sp, a), ok = acOk(g, r);
      let k = 0; const N = 50; busy = true; F.textContent = ''; graph(r, a);
      const step = () => { k++; const f = k / N, e = f < .5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f); track(g, (g.D + r.over) * (a === 0 ? f : e), r.dev * f, k === N ? r.over : undefined); if (k < N) return requestAnimationFrame(step); busy = false;
        log.insertAdjacentHTML('beforeend', `<li>${sp}% · ${ACC[a]} ← الزمن ${r.t} ث، التجاوز ${r.over} سم، الانحراف ${r.dev}° ${ok ? '✓' : '✗'}</li>`);
        if (ok) { t++; if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'سريع ودقيق معًا!'); star(b.id) } else fb(F, true, g.w || 'ممتاز! المهمة التالية.'); setTimeout(info, 1000) }
        else fb(F, false, r.t > g.T ? 'بطيء جدًا: تجاوزت الزمن المسموح.' : r.over > g.tol ? 'وقف الروبوت بعد الخط: السرعة كبيرة أو الوقوف مفاجئ فانزلقت العجلات.' : 'انحرف الروبوت عند الانطلاق: الانطلاق المفاجئ بسرعة كبيرة يجعل العجلات تنزلق.') };
      step() };
  },
  route(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.rts'), P = el.querySelector('.rtp'), log = el.querySelector('.pclog'), sc = 3, X = x => x * sc, Y = y => (b.H - y) * sc; let prog = [], busy = false;
    const NM = { f: 'تقدّم', b: 'ارجع', r: 'استدر يمينًا', l: 'استدر يسارًا' };
    const draw = (r, k) => { let h = `<rect width="${b.W * sc}" height="${b.H * sc}" fill="#fffdf5"/>`;
      for (let x = 0; x <= b.W; x += 10) h += `<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="${b.H * sc}" stroke="#eef2f7"/>`; for (let y = 0; y <= b.H; y += 10) h += `<line x1="0" y1="${Y(y)}" x2="${b.W * sc}" y2="${Y(y)}" stroke="#eef2f7"/>`;
      if (b.base) h += `<rect x="${X(b.base[0])}" y="${Y(b.base[1] + b.base[3])}" width="${b.base[2] * sc}" height="${b.base[3] * sc}" fill="#bbf7d0" stroke="#16a34a" stroke-width="3" rx="6"/>`;
      (b.obs || []).forEach(o => h += `<rect x="${X(o[0])}" y="${Y(o[1] + o[3])}" width="${o[2] * sc}" height="${o[3] * sc}" rx="4" fill="#475569"/>${o[4] ? `<text x="${X(o[0] + o[2] / 2)}" y="${Y(o[1] + o[3] / 2) + 5}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${o[4]}</text>` : ''}`);
      (b.ms || []).forEach((m, i) => { const v = r && r.vis[i] && (!k || r.pts.slice(0, k).some(p => Math.hypot(p[0] - m.x, p[1] - m.y) <= (m.r || 10))); h += `<circle cx="${X(m.x)}" cy="${Y(m.y)}" r="${(m.r || 10) * sc}" fill="${v ? '#86efac' : '#ffc928'}" opacity=".7" stroke="${v ? '#16a34a' : '#b45309'}" stroke-width="3"/><text x="${X(m.x)}" y="${Y(m.y) + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1b2a">${m.n}</text>` });
      let pose = b.start;
      if (r) { const q = r.pts.slice(0, k || r.pts.length); h += `<polyline points="${q.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="#0b5fd6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
        const e = q[q.length - 1]; pose = { x: e[0], y: e[1], h: !k || k >= r.pts.length ? r.h : (q.length > 1 ? Math.atan2(e[1] - q[q.length - 2][1], e[0] - q[q.length - 2][0]) * 180 / Math.PI : b.start.h) }; if (r.hit && (!k || k >= r.pts.length)) h += `<circle cx="${X(e[0])}" cy="${Y(e[1])}" r="18" fill="none" stroke="#e11d48" stroke-width="4"/>` }
      h += fieldBot(X(pose.x), Y(pose.y), pose.h, .9); S.innerHTML = h };
    const list = () => { P.innerHTML = prog.map(([c, v], i) => `<li><button data-i="${i}" aria-label="احذف ${NM[c]} ${v}">${NM[c]} ${v}${c === 'f' || c === 'b' ? ' سم' : '°'} ✕</button></li>`).join('') || '<li class="note">البرنامج فارغ: أضف أوامر.</li>' };
    const add = (c) => { if (busy) return; if (b.max && prog.length >= b.max) { fb(F, false, `وصلت إلى أقصى عدد للأوامر (${b.max}).`); return } let v;
      if (c === 'f' || c === 'b') { v = Math.round(+el.querySelector('.rn').value); if (!v || v < 1 || v > 250) { fb(F, false, 'اكتب مسافة من 1 إلى 250 سم.'); return } } else v = +el.querySelector('.ra').value;
      prog.push([c, v]); F.textContent = ''; list(); draw() };
    ['f', 'b', 'r', 'l'].forEach(c => el.querySelector('.r' + c).onclick = () => add(c));
    P.onclick = e => { const x = e.target.closest('[data-i]'); if (!x || busy) return; prog.splice(+x.dataset.i, 1); list(); draw() };
    el.querySelector('.clr').onclick = () => { if (busy) return; prog = []; list(); draw(); log.innerHTML = '' };
    if (st.done[b.id] && b.ans) { prog = b.ans.map(a => a.slice()); list(); draw(rtRun(b, prog)); fb(F, true, b.w || '') } else { list(); draw() }
    el.querySelector('.go').onclick = () => { if (busy) return; if (!prog.length) { fb(F, false, 'أضف أوامر إلى البرنامج أولًا.'); return } const r = rtRun(b, prog), ok = rtOk(b, r); let k = 1; busy = true; F.textContent = '';
      const step = () => { draw(r, k); k += 2; if (k < r.pts.length + 2) return requestAnimationFrame(step); busy = false; draw(r);
        const miss = (b.ms || []).filter((m, i) => !r.vis[i]).map(m => m.n);
        log.innerHTML = `<li>${r.hit ? `اصطدم الروبوت: ${r.hit} ✗` : 'لا اصطدام ✓'}</li>${(b.ms || []).length ? `<li>${miss.length ? `لم يمرّ على: ${miss.join('، ')} ✗` : 'مرّ على كل المحطات ✓'}</li>` : ''}${b.home ? `<li>${r.home ? 'عاد إلى منطقة الانطلاق ✓' : 'لم يعد إلى منطقة الانطلاق ✗'}</li>` : ''}`;
        if (ok) { el.classList.add('done'); fb(F, true, b.w || `نجحت المهمة بـ ${prog.length} أوامر!`); star(b.id) } else fb(F, false, b.hint || 'المهمة لم تكتمل. عدّل الأوامر وجرّب مرة أخرى (استعن بالشبكة: كل مربع 10 سم).') };
      step() };
  },
  dlog(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.dls'), log = el.querySelector('.pclog'), dts = el.querySelector('.ddt'), dus = el.querySelector('.ddu'); let cur = 0; const done = b.tasks.map(() => !!st.done[b.id]);
    const n = () => el.querySelector('.dln').textContent = Math.round(+dus.value / +dts.value) + 1;
    const draw = (s, real) => { const g = b.tasks[cur], T = Math.max(...b.dur), ymax = g.ymax || 100, sx = x => 46 + x * 460 / T, sy = v => 190 - v * 170 / ymax; let h = `<line x1="46" y1="190" x2="510" y2="190" stroke="#334155"/><line x1="46" y1="16" x2="46" y2="190" stroke="#334155"/>`;
      for (let v = 0; v <= ymax; v += ymax / 4) h += `<text x="40" y="${sy(v) + 4}" text-anchor="end" font-size="11" fill="#334155">${v}</text><line x1="46" y1="${sy(v)}" x2="510" y2="${sy(v)}" stroke="#eef2f7"/>`;
      for (let x = 0; x <= T; x += T / 6) h += `<text x="${sx(x)}" y="206" text-anchor="middle" font-size="11" fill="#334155">${x}</text>`;
      h += `<text x="510" y="218" text-anchor="end" font-size="11" fill="#334155">الزمن (ث)</text><text x="50" y="12" font-size="11" fill="#334155">${g.y || 'القراءة'}</text>`;
      if (real) { let q = ''; for (let t = 0; t <= T; t += T / 400) q += `${sx(t)},${sy(dlF(g.sig, t))} `; h += `<polyline points="${q}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>` }
      if (s) { h += `<polyline points="${s.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ')}" fill="none" stroke="#0b5fd6" stroke-width="3"/>`; if (s.length <= 80) h += s.map(p => `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="3.5" fill="#ea580c"/>`).join('') }
      S.innerHTML = h };
    const info = () => { const g = b.tasks[cur]; el.querySelector('.dlq').innerHTML = `${g.s} <small>(ذاكرة الموزّع تتسع لـ ${g.max} قراءة)</small> ${done[cur] ? '✓' : ''}`; draw(null, done[cur]) };
    const tabs = el.querySelector('.mzt'); if (tabs) tabs.onclick = e => { const x = e.target.closest('[data-m]'); if (!x) return; cur = +x.dataset.m; tabs.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === x)); F.textContent = ''; info() };
    dts.onchange = dus.onchange = n; n(); info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[cur], dt = +dts.value, du = +dus.value, r = dlOk(g, dt, du), s = dlRun(g.sig, dt, Math.min(du, Math.max(...b.dur)));
      draw(s.length > g.max ? s.slice(0, g.max) : s, r.ok); log.insertAdjacentHTML('beforeend', `<li>${g.n || ''}: كل ${dt} ث لمدة ${du} ث ← ${Math.round(du / dt) + 1} قراءة ${r.ok ? '✓' : '✗'}</li>`);
      if (!r.ok) { fb(F, false, r.why); return } done[cur] = true; info();
      if (done.every(Boolean)) { el.classList.add('done'); fb(F, true, b.w || 'سجّلت كل الأحداث بذاكرة كافية!'); star(b.id) } else fb(F, true, (g.w || 'التقطت الحدث!') + ' انتقل إلى التجربة التالية.') };
  },
  stat(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.sbs'), ins = [...el.querySelectorAll('.sbn')], mx = Math.max(...b.data) * 1.15 || 1, W = 460 / b.data.length;
    const draw = (hl) => { let h = `<line x1="40" y1="180" x2="510" y2="180" stroke="#334155"/>`; b.data.forEach((v, i) => { const H = v / mx * 160; h += `<rect x="${44 + i * W + W * .15}" y="${180 - H}" width="${W * .7}" height="${H}" rx="4" fill="${typeof hl === 'function' && hl(v) ? '#ea580c' : '#0b5fd6'}"/><text x="${44 + i * W + W / 2}" y="${174 - H}" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">${v}</text><text x="${44 + i * W + W / 2}" y="196" text-anchor="middle" font-size="11" fill="#334155">${i + 1}</text>` });
      const av = stCalc(b.data, 'avg'); if (hl === 'avg') h += `<line x1="40" y1="${180 - av / mx * 160}" x2="510" y2="${180 - av / mx * 160}" stroke="#16a34a" stroke-width="3" stroke-dasharray="6 4"/>`; S.innerHTML = h };
    draw(); if (st.done[b.id]) { ins.forEach((x, i) => x.value = stCalc(b.data, b.tasks[i].k, b.tasks[i].thr)); fb(F, true, b.w || '') }
    el.querySelector('.chk').onclick = () => { let all = true, bad = 0;
      ins.forEach((x, i) => { const g = b.tasks[i], a = stCalc(b.data, g.k, g.thr), ok = x.value !== '' && Math.abs(+x.value - a) <= (g.k === 'avg' || g.k === 'med' ? .11 : .01); x.classList.toggle('ok', ok); x.classList.toggle('no', !ok && x.value !== ''); x.parentNode.querySelector('.ald').textContent = ok ? '✓' : ''; if (!ok) { all = false; bad++ } });
      draw(all ? 'avg' : null);
      if (all) { el.classList.add('done'); fb(F, true, b.w || 'حسبت كل شيء بدقة!'); star(b.id) } else fb(F, false, `${bad} من الإجابات تحتاج مراجعة. ${b.hint || 'رتّب القراءات من الأصغر إلى الأكبر لتسهل عليك.'}`) };
  },
  calib(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.cas'), I = el.querySelector('.can'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0;
    const draw = g => { if (!g) { S.innerHTML = ''; return } const X = v => 30 + v * 4.6; let h = `<defs><linearGradient id="cg${b.id.replace(/\W/g, '')}"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect x="30" y="40" width="460" height="36" rx="8" fill="url(#cg${b.id.replace(/\W/g, '')})" stroke="#94a3b8"/>`;
      for (let v = 0; v <= 100; v += 10) h += `<line x1="${X(v)}" y1="76" x2="${X(v)}" y2="84" stroke="#64748b"/><text x="${X(v)}" y="98" text-anchor="middle" font-size="11" fill="#334155">${v}</text>`;
      const mk = (v, c, txt, up) => `<path d="M${X(v)} ${up ? 38 : 78}l-7 ${up ? -10 : 10}h14z" fill="${c}"/><text x="${X(v)}" y="${up ? 22 : 120}" text-anchor="middle" font-size="12" font-weight="800" fill="${c}">${txt}</text>`;
      h += mk(g.b, '#0f172a', `الأسود ${g.b}`, 1) + mk(g.w, '#0b5fd6', `الأبيض ${g.w}`, 1); if (g.r !== undefined) h += mk(g.r, '#ea580c', `القراءة ${g.r}`, 0); S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.caq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>'; draw(g); I.value = '' };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; if (I.value === '' || isNaN(+I.value)) { fb(F, false, 'اكتب رقمًا أولًا.'); return } const a = caAns(g), ok = Math.abs(+I.value - a) <= (g.tol ?? 1);
      log.insertAdjacentHTML('beforeend', `<li>${g.s.replace(/<[^>]+>/g, '').slice(0, 60)}… ← ${I.value} ${ok ? '✓' : '✗'}</li>`);
      if (!ok) { fb(F, false, g.h || 'راجع الحساب: استعن بالمقياس، أين تقع القيمة بين الأسود والأبيض؟'); return }
      t++; info(); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'حسّاسك معايَر!'); star(b.id) } else fb(F, true, g.w || 'صحيح! المهمة التالية.') };
  },
  teach(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.tes'), A = el.querySelector('.tea'), lst = el.querySelector('.tel'), gl = [...el.querySelectorAll('.prg li')]; let rec = [], busy = false;
    const grip = () => (el.querySelector(`input[name="tg${b.id}"]:checked`) || {}).value || 'o';
    const draw = (a, g, hold) => { const r = Math.PI / 180, cx = 160, cy = 180, L = 130, ex = cx + L * Math.cos((180 - a) * r), ey = cy - L * Math.sin((180 - a) * r); let h = `<path d="M30 180A130 130 0 0 1 290 180" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="5 5"/>`;
      for (let d = 0; d <= 180; d += 30) h += `<text x="${cx + 154 * Math.cos((180 - d) * r)}" y="${cy - 154 * Math.sin((180 - d) * r) + 4}" text-anchor="middle" font-size="11" fill="#64748b">${d}°</text>`;
      b.tg.forEach((t, i) => { if (t.mk === false) return; const tx = cx + L * Math.cos((180 - t.a) * r), ty = cy - L * Math.sin((180 - t.a) * r); h += `<circle cx="${tx}" cy="${ty}" r="15" fill="${t.c || '#fde68a'}" stroke="#b45309" stroke-width="2" opacity=".8"/><text x="${tx}" y="${ty + 5}" text-anchor="middle" font-size="12" font-weight="800" fill="#0d1b2a">${i + 1}</text>` });
      h += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="#0b5fd6" stroke-width="12" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="16" fill="#38bdf8" stroke="#0f172a" stroke-width="3"/>`;
      const o = g === 'o' ? 9 : 3, ux = Math.cos((180 - a) * r), uy = -Math.sin((180 - a) * r), px = -uy, py = ux;
      h += `<line x1="${ex + px * o}" y1="${ey + py * o}" x2="${ex + px * o + ux * 14}" y2="${ey + py * o + uy * 14}" stroke="#ea580c" stroke-width="5" stroke-linecap="round"/><line x1="${ex - px * o}" y1="${ey - py * o}" x2="${ex - px * o + ux * 14}" y2="${ey - py * o + uy * 14}" stroke="#ea580c" stroke-width="5" stroke-linecap="round"/>`;
      if (hold) h += `<circle cx="${ex + ux * 8}" cy="${ey + uy * 8}" r="6" fill="#dc2626"/>`; S.innerHTML = h };
    const show = () => { lst.textContent = rec.length ? '[ ' + rec.map(p => `${p[0]}° ${p[1] === 'o' ? 'مفتوح' : 'مغلق'}`).join(' ، ') + ' ]' : '[ ]' };
    const now = () => { el.querySelector('.tev').textContent = A.value + '°'; draw(+A.value, grip()) };
    A.oninput = now; el.querySelectorAll(`input[name="tg${b.id}"]`).forEach(x => x.onchange = now);
    if (st.done[b.id]) { rec = b.tg.map(t => [t.a, t.g || 'o']); fb(F, true, b.w || '') } show(); now();
    el.querySelector('.rec').onclick = () => { if (busy) return; if (rec.length >= (b.max || 10)) { fb(F, false, 'القائمة ممتلئة.'); return } rec.push([+A.value, grip()]); show(); F.textContent = '' };
    el.querySelector('.clr').onclick = () => { if (busy) return; rec = []; show(); gl.forEach(l => l.querySelector('.ald').textContent = '') };
    el.querySelector('.go').onclick = () => { if (busy) return; if (!rec.length) { fb(F, false, 'القائمة فارغة: حرّك الذراع وسجّل المواضع أولًا.'); return } busy = true; let i = 0, a = 90, held = false; F.textContent = '';
      const next = () => { if (i >= rec.length) { busy = false; const ok = teOk(b, rec);
          gl.forEach((l, j) => { const p = rec[j], t = b.tg[j], g = p && Math.abs(p[0] - t.a) <= (b.tol || 5) && (t.g === undefined || p[1] === t.g); l.querySelector('.ald').innerHTML = g ? '<b style="color:var(--ok)">✓</b>' : '<b style="color:var(--bad)">✗</b>' });
          if (ok) { el.classList.add('done'); fb(F, true, b.w || 'تعلّم الذراع الحركة من يدك وأعادها!'); star(b.id) } else fb(F, false, rec.length !== b.tg.length ? `في القائمة ${rec.length} مواضع والمطلوب ${b.tg.length}.` : (b.hint || 'بعض المواضع لا تطابق الخطوات. امسح القائمة وسجّل من جديد.')); return }
        const [ta, tg] = rec[i], a0 = a; let k = 0; const N = 24;
        const mv = () => { k++; a = a0 + (ta - a0) * k / N; draw(a, k < N ? (i ? rec[i - 1][1] : 'o') : tg, held); if (k < N) return requestAnimationFrame(mv);
          const tt = b.tg[i]; if (tg === 'c' && tt && tt.pick && Math.abs(ta - tt.a) <= (b.tol || 5)) held = true; if (tg === 'o') held = false; draw(a, tg, held); i++; setTimeout(next, 250) };
        mv() };
      next() };
  },
  trade(el, b) {
    const F = el.querySelector('.fb'), ws = [...el.querySelectorAll('.tw')], ch = el.querySelector('.tch'), tb = el.querySelector('.trm tbody'); let cur = 0; const done = b.scen.map(() => !!st.done[b.id]), mem = b.scen.map(() => ({ w: b.crit.map(() => ''), c: '' }));
    const tab = () => { const s = b.scen[cur], w = ws.map(x => x.value === '' ? null : +x.value);
      tb.innerHTML = b.des.map((d, i) => { const out = s.maxW && d.wd > s.maxW, tot = w.every(v => v !== null) ? trTot(d, w) : '…'; return `<tr class="${out ? 'no' : ''}"><td>${d.n}</td>${d.v.map(v => `<td>${v}</td>`).join('')}${b.scen.some(z => z.maxW) ? `<td>${d.wd} سم${out ? ' ✗' : ''}</td>` : ''}<td><b>${out ? 'مستبعد' : tot}</b></td></tr>` }).join('') };
    const info = () => { const s = b.scen[cur]; el.querySelector('.trq').innerHTML = `${s.s}${s.maxW ? ` <small>(شرط: العرض لا يزيد على ${s.maxW} سم)</small>` : ''} ${done[cur] ? '✓' : ''}`; ws.forEach((x, i) => x.value = mem[cur].w[i]); ch.value = mem[cur].c; tab() };
    if (st.done[b.id]) b.scen.forEach((s, i) => { mem[i].w = s.w.map(String); mem[i].c = String(trBest(b, s)) });
    ws.forEach((x, i) => x.onchange = () => { mem[cur].w[i] = x.value; tab() }); ch.onchange = () => mem[cur].c = ch.value;
    const tabs = el.querySelector('.mzt'); if (tabs) tabs.onclick = e => { const x = e.target.closest('[data-m]'); if (!x) return; cur = +x.dataset.m; tabs.querySelectorAll('button').forEach(z => z.classList.toggle('on', z === x)); F.textContent = ''; info() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const s = b.scen[cur], w = ws.map(x => x.value);
      if (w.some(v => v === '') || ch.value === '') { fb(F, false, 'اختر كل الأوزان ثم التصميم.'); return }
      const badW = s.w.map((v, i) => +w[i] !== v ? b.crit[i] : null).filter(Boolean);
      if (badW.length) { fb(F, false, `راجع وزن: ${badW.join('، ')}. اقرأ المتطلبات مرة أخرى: الأهم = 3، المهم = 2، الأقل أهمية = 1، لا يهم = 0.`); return }
      const best = trBest(b, s); if (+ch.value !== best) { fb(F, false, s.maxW && b.des[+ch.value].wd > s.maxW ? 'هذا التصميم لا يحقّق شرط العرض، فهو مستبعد مهما كان مجموعه.' : 'الأوزان صحيحة، لكن انظر إلى عمود المجموع الموزون: أي تصميم صالح له أعلى مجموع؟'); return }
      done[cur] = true; info(); if (done.every(Boolean)) { el.classList.add('done'); fb(F, true, b.w || 'قرار هندسي مبني على المتطلبات!'); star(b.id) } else fb(F, true, 'قرار صحيح! انتقل إلى الموقف التالي.') };
  },
  trial(el, b) {
    const F = el.querySelector('.fb'), cb = [...el.querySelectorAll('.tif')], out = el.querySelector('.tir');
    const on = () => cb.map(x => x.checked), upd = () => { const r = tiRun(b, on()); el.querySelector('.tic').innerHTML = b.causes.map((c, i) => `<tr><td>${c.n}</td><td>${Math.round(r.p[i] * 100)}%</td></tr>`).join(''); el.querySelector('.tit').textContent = r.t; return r };
    cb.forEach(x => x.onchange = () => { upd(); out.innerHTML = ''; F.textContent = '' }); upd(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const r = upd(), ok = tiOk(b, r);
      out.innerHTML = `<div class="tiw">${r.rs.map((w, k) => `<span class="${w < 0 ? 'ok' : 'no'}" title="${w < 0 ? 'نجحت' : b.causes[w].n}">${k + 1}<br>${w < 0 ? '✓' : '✗'}<small>${w < 0 ? '' : b.causes[w].s || b.causes[w].n}</small></span>`).join('')}</div><p class="rd">نجحت ${r.ok} من ${r.rs.length} محاولات (المطلوب ${b.need} على الأقل) · الزمن ${r.t} ث</p>`;
      if (ok) { el.classList.add('done'); fb(F, true, b.w || 'روبوت موثوق وفي الوقت!'); star(b.id) } else fb(F, false, r.t > b.T ? 'أضفت إصلاحات كثيرة فصار الزمن أطول من المسموح. اختر الإصلاحات التي تعالج أكبر أسباب الفشل.' : 'ما زال الروبوت يفشل كثيرًا. انظر إلى سبب الفشل الأكثر تكرارًا وعالجه.') };
  },
  runs(el, b) {
    const F = el.querySelector('.fb'), ss = [...el.querySelectorAll('.rus')], G = el.querySelector('.rug'), CL = ['#0b5fd6', '#ea580c', '#16a34a', '#7c3aed'];
    const upd = () => { const as = ss.map(s => +s.value), r = ruRun(b, as); el.querySelector('.rup').textContent = r.pts; el.querySelector('.rut').textContent = r.t; const W = 500 / b.T; let x = 10, h = '';
      for (let k = 1; k <= (b.nr || 3); k++) { const m = b.ms.map((q, i) => [q, i]).filter(([q, i]) => as[i] === k); if (!m.length) continue;
        h += `<rect x="${x}" y="20" width="${b.ov * W}" height="34" fill="#cbd5e1"/>`; x += b.ov * W;
        m.forEach(([q]) => { h += `<rect x="${x}" y="20" width="${q.t * W}" height="34" fill="${CL[k - 1]}" stroke="#fff"/><text x="${x + q.t * W / 2}" y="42" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${q.n.slice(0, Math.max(2, Math.floor(q.t * W / 7)))}</text>`; x += q.t * W }) }
      h += `<line x1="${10 + b.T * W}" y1="10" x2="${10 + b.T * W}" y2="64" stroke="#e11d48" stroke-width="3"/><text x="${6 + b.T * W}" y="80" text-anchor="end" font-size="12" font-weight="800" fill="#e11d48">${b.T} ث</text>`;
      G.innerHTML = `<rect width="520" height="90" fill="#fffdf5"/>` + h; return r };
    if (st.done[b.id] && b.ans) ss.forEach((s, i) => s.value = b.ans[i]); ss.forEach(s => s.onchange = () => { upd(); F.textContent = '' }); upd(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const r = upd();
      if (r.clash) { fb(F, false, `في الجولة ${r.clash} مهام تحتاج ملحقات مختلفة. الجولة الواحدة لها ملحق واحد.`); return }
      if (r.t > b.T) { fb(F, false, `الخطة تحتاج ${r.t} ث، والوقت ${b.T} ث فقط.`); return }
      if (r.pts < b.goal) { fb(F, false, `الخطة ممكنة وتجمع ${r.pts} نقطة. هل تستطيع أن تصل إلى ${b.goal} نقطة؟ جرّب جمع المهام ذات الملحق نفسه في جولة واحدة.`); return }
      el.classList.add('done'); fb(F, true, b.w || `خطة رابحة: ${r.pts} نقطة في ${r.t} ث!`); star(b.id) };
  }
});

/* ===== إضافات الثاني المتوسط - الترم الأول (Arduino + Tinkercad + Teachable Machine): ohm rcode bb ino tm ===== */
const r2 = v => Math.round(v * 100) / 100;
/* قانون أوم: الجهد بالفولت، التيار بالملّي أمبير، المقاومة بالأوم. vf = هبوط الجهد على LED */
const ohI = (V, vf, R) => Math.max(0, (V - (vf || 0)) / R * 1000);
const ohAns = g => { const vf = g.vf || 0; return g.f === 'I' ? ohI(g.V, vf, g.R) : g.f === 'R' ? (g.V - vf) / (g.I / 1000) : g.f === 'V' ? g.I / 1000 * g.R + vf : g.f === 'P' ? g.V * g.I : 0 };
const ohOk = (g, v) => { if (g.k === 'pick') { const I = ohI(g.V, g.vf, v); return I <= g.max && I >= (g.min || 0) } const a = ohAns(g); return Math.abs(v - a) <= Math.max(g.tol ?? 0, Math.abs(a) * .03, .05) };
/* ألوان المقاومة */
const RCOL = [['أسود', '#111827'], ['بني', '#7c2d12'], ['أحمر', '#dc2626'], ['برتقالي', '#f97316'], ['أصفر', '#facc15'], ['أخضر', '#16a34a'], ['أزرق', '#2563eb'], ['بنفسجي', '#7c3aed'], ['رمادي', '#6b7280'], ['أبيض', '#f8fafc']];
const rcVal = c => (c[0] * 10 + c[1]) * 10 ** c[2];
const rcOf = v => { let m = 0; while (v >= 100) { v /= 10; m++ } return [Math.floor(v / 10), Math.round(v) % 10, m] };
/* لوحة التجارب: الفتحة ← الشبكة */
const bbNet = h => /^[a-e]\d+$/.test(h) ? 'T' + h.slice(1) : /^[f-j]\d+$/.test(h) ? 'B' + h.slice(1) : h[0] === '+' ? 'P' : h[0] === '-' ? 'N' : h;
const bbNets = (b, g, ws, press) => { const P = {}, f = x => P[x] === undefined || P[x] === x ? (P[x] = x) : (P[x] = f(P[x])), u = (x, y) => { P[f(x)] = f(y) };
  [...(g.wires || []), ...ws].forEach(([x, y]) => u(bbNet(x), bbNet(y)));
  (g.parts || []).forEach(p => { if (p.k === 'btn') { u(bbNet(p.p[0]), bbNet(p.p[1])); u(bbNet(p.p[2]), bbNet(p.p[3])); if (press) u(bbNet(p.p[0]), bbNet(p.p[2])) } });
  return h => f(bbNet(h)) };
const bbCheck = (b, g, ws) => { const n = bbNets(b, g, ws, true), o = bbNets(b, g, ws, false);
  for (const [x, y, m] of g.open || []) if (o(x) === o(y)) return { ok: false, m };
  for (const [x, y, m] of g.need || []) if (n(x) !== n(y)) return { ok: false, m };
  for (const [x, y, m] of g.not || []) if (n(x) === n(y)) return { ok: false, m };
  if (g.max && ws.length > g.max) return { ok: false, m: `استخدمت ${ws.length} أسلاك، والمطلوب ${g.max} على الأكثر.` };
  return { ok: true } };
/* ===== محاكي أردوينو: يحوّل جزءًا من لغة Arduino (C++) إلى JavaScript ويشغّله بزمن افتراضي ===== */
const INO_INT = 'int|long|byte|short|word|unsigned\\s+int|unsigned\\s+long|uint8_t|int16_t|uint16_t|uint32_t';
const INO_ALL = INO_INT + '|float|double|bool|boolean|char|String';
const inoLint = code => { const ls = code.split('\n');
  for (let i = 0; i < ls.length; i++) { const s = ls[i].replace(/\/\/.*$/, '').trim(); if (!s || s[0] === '#') continue;
    if (/[{};,:]$/.test(s) || /^}/.test(s) || /^(else|do)\b/.test(s) || /^(if|for|while|else\s+if|switch)\s*\(.*\)$/.test(s) || /^(void|int|long|float|bool|boolean|byte|String|double|char)\s+\w+\s*\([^)]*\)$/.test(s) || /[(&|+\-*/=<>]$/.test(s)) continue;
    const nx = (ls.slice(i + 1).find(x => x.replace(/\/\/.*$/, '').trim()) || '').trim(); if (/^[)&|+\-*/?:.]/.test(nx)) continue;
    return { line: i + 1, m: `السطر ${i + 1} ينقصه فاصلة منقوطة ; في نهايته: «${s.slice(0, 40)}»` } }
  const cc = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/"(\\.|[^"\\])*"/g, '""').replace(/'(\\.|[^'\\])'/g, '0');
  const o = (cc.match(/{/g) || []).length, c = (cc.match(/}/g) || []).length; if (o !== c) return { m: o > c ? `عدد الأقواس { أكثر من } بـ ${o - c}. هل نسيت إغلاق دالة أو حلقة؟` : `عدد الأقواس } أكثر من { بـ ${c - o}.` };
  const po = (cc.match(/\(/g) || []).length, pc = (cc.match(/\)/g) || []).length; if (po !== pc) return { m: 'عدد الأقواس ( لا يساوي عدد ) . راجع الأقواس في الشروط والدوال.' };
  return null };
const inoJS = src => { let c = src.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).replace(/\/\/[^\n]*/g, '');
  c = c.replace(/^\s*#include[^\n]*/gm, '').replace(/^\s*#define\s+(\w+)\s+([^\n]+)/gm, 'const $1 = $2;');
  c = c.replace(/'(\\?.)'/g, (m, ch) => JSON.stringify(ch === '\\n' ? '\n' : ch === '\\r' ? '\r' : ch === '\\t' ? '\t' : ch === '\\0' ? '' : ch.slice(-1)));
  c = inoPre2(c); c = c.replace(/\bServo\s+(\w+)\s*;/g, 'let $1 = new Servo();').replace(/\bstatic\s+/g, '').replace(/\bvolatile\s+/g, '');
  c = c.replace(new RegExp(`\\b(const\\s+)?(?:${INO_ALL})\\s+(\\w+)\\s*\\[\\s*\\w*\\s*\\]\\s*=\\s*\\{([^}]*)\\}`, 'g'), (m, k, n, v) => `${k ? 'const' : 'let'} ${n} = [${v}]`);
  c = c.replace(new RegExp(`\\b(?:${INO_ALL})\\s+(\\w+)\\s*\\[\\s*(\\w+)\\s*\\]\\s*;`, 'g'), 'let $1 = Array($2).fill(0);');
  c = c.replace(new RegExp(`\\b(?:void|${INO_ALL})\\s+(\\w+)\\s*\\(([^)]*)\\)\\s*\\{`, 'g'), (m, n, ps) => `function ${n}(${ps.split(',').map(p => (p.trim().match(/(\w+)\s*$/) || [''])[0]).filter(p => p && p !== 'void').join(', ')}) {`);
  const ints = new Set();
  c = c.replace(new RegExp(`\\b(const\\s+)?(?:${INO_INT})\\s+(\\w+)\\s*=\\s*([^;\\n{}]+);`, 'g'), (m, k, n, v) => { ints.add(n); return `${k ? 'const' : 'let'} ${n} = __i(${v});` });
  c = c.replace(new RegExp(`\\b(const\\s+)?(?:${INO_ALL})\\s+(\\w+)\\s*=`, 'g'), (m, k, n) => `${k ? 'const' : 'let'} ${n} =`);
  c = c.replace(new RegExp(`\\b(?:${INO_ALL})\\s+(\\w+(?:\\s*,\\s*\\w+)*)\\s*;`, 'g'), (m, ns) => { const isS = /^String/.test(m); return 'let ' + ns.split(',').map(n => { n = n.trim(); if (/^(int|long|byte|short|word|unsigned)/.test(m)) ints.add(n); return n + ' = ' + (isS ? '""' : '0') }).join(', ') + ';' });
  if (ints.size) { const re = new RegExp(`(^|[^=!<>\\w.])(${[...ints].join('|')})\\s*(\\+|-|\\*|\\/|%)?=(?!=)\\s*([^;\\n{}]+);`, 'gm'); c = c.replace(re, (m, pre, n, op, v) => `${pre}${n} = __i(${op ? n + ' ' + op + ' (' + v + ')' : v});`) }
  c = c.replace(/\((?:float|int|long|byte|double|unsigned\s+long)\)\s*/g, '');
  c = c.replace(/\b((?:for|while)\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*)\{/g, '$1{__g();').replace(/\b((?:for|while)\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*);/g, '$1{__g()}');
  c = c.replace(/\bdo\s*\{/g, 'do {__g();');
  return c };
const PWM = [3, 5, 6, 9, 10, 11];
const pinN = p => typeof p === 'string' && /^A\d$/.test(p) ? 14 + +p[1] : +p;
const pinS = p => p >= 14 ? 'A' + (p - 14) : String(p);
const tlLin = (a, t) => { if (!a || !a.length) return 0; if (t <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (t <= a[i][0]) { const [t0, v0] = a[i - 1], [t1, v1] = a[i]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0 || 1) } return a[a.length - 1][1] };
const inBtn = (iv, t) => (iv || []).some(([a, z]) => t >= a && t < z);
function inoRun(code, b) {
  const lint = inoLint(code); if (lint) return { err: lint.m };
  const T = b.T || 6000, inp = b.inp || {}, parts = b.parts || [], STOP = { stop: 1 };
  let now = 0, rs = 7; const ev = [], last = {}, mode = {}, ser = [], warn = new Set(); let line = '', serOn = false, rxPos = 0;
  const rx = []; (inp.rx || []).forEach(([t, s]) => [...s].forEach(ch => rx.push([t, ch.charCodeAt(0)])));
  const adv = ms => { now += ms; if (now > T) throw STOP };
  const rec = (k, p, v) => { const key = k + p; if (last[key] === v) return; last[key] = v; ev.push({ t: now, k, p, v }) };
  const part = p => parts.find(q => pinN(q.pin) === p || (q.pins || []).map(pinN).includes(p) || pinN(q.echo) === p);
  const outp = p => { if (mode[p] !== 1) warn.add('pm' + p) };
  const api = {
    HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, LED_BUILTIN: 13, A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19, PI: Math.PI,
    pinMode: (p, m) => { mode[p] = m; if (m === 1) last['m' + p] = 1 },
    digitalWrite: (p, v) => { outp(p); rec('d', p, v ? 255 : 0); adv(.004) },
    analogWrite: (p, v) => { outp(p); v = Math.max(0, Math.min(255, Math.round(v))); if (!PWM.includes(p)) { warn.add('pwm' + p); v = v < 128 ? 0 : 255 } rec('d', p, v); adv(.004) },
    digitalRead: p => { adv(.004); const q = part(p); if (q && q.k === 'btn') { const pr = inBtn((inp.btn || {})[q.pin], now); if (q.pull === 'down') return pr ? 1 : 0; if (mode[p] === 2) return pr ? 0 : 1; warn.add('fl' + p); return (rs = (rs * 9301 + 49297) % 233280) > 116640 ? 1 : 0 } if (q && q.k === 'pir') return inBtn((inp.btn || {})[q.pin], now) ? 1 : 0; return last['d' + p] ? 1 : 0 },
    analogRead: p => { adv(.1); if (p < 14) p += 14; const q = part(p); return q ? Math.max(0, Math.min(1023, Math.round(tlLin((inp.an || {})[pinS(p)], now)))) : 0 },
    delay: ms => adv(Math.max(0, +ms || 0)), delayMicroseconds: us => adv(Math.max(0, +us || 0) / 1000), millis: () => Math.floor(now), micros: () => Math.floor(now * 1000),
    tone: (p, f, d) => { rec('f', p, Math.round(f)); if (d) ev.push({ t: now + d, k: 'f', p, v: 0, late: 1 }); adv(.01) }, noTone: p => { rec('f', p, 0); adv(.01) },
    pulseIn: (p, lv) => { const q = parts.find(x => x.k === 'us' && pinN(x.echo) === p); if (!q) { adv(1000); return 0 } if (last['d' + pinN(q.trig)] === undefined) warn.add('trig'); const d = tlLin(inp.dist, now); if (d > 400) { adv(38); return 0 } const us = Math.round(d * 58.3); adv(us / 1000 + .5); return us },
    map: (x, a, z, c, d) => Math.trunc((x - a) * (d - c) / (z - a) + c), constrain: (x, a, z) => Math.min(z, Math.max(a, x)), abs: Math.abs, min: Math.min, max: Math.max, pow: Math.pow, sqrt: Math.sqrt, sq: x => x * x, round: Math.round,
    random: (a, z) => { if (z === undefined) { z = a; a = 0 } rs = (rs * 9301 + 49297) % 233280; return a + Math.floor(rs / 233280 * (z - a)) }, randomSeed: s => { rs = Math.abs(Math.floor(s)) % 233280 || 7 },
    String: (v, d) => typeof v === 'number' && d !== undefined ? v.toFixed(d) : String(v),
    __i: v => typeof v === 'number' ? Math.trunc(v) : v, __g: () => adv(.01),
    Serial: {
      begin: () => { serOn = true }, print: (v, d) => { if (!serOn) { warn.add('ser'); return } line += typeof v === 'number' ? (d !== undefined ? v.toFixed(d) : Number.isInteger(v) ? String(v) : v.toFixed(2)) : String(v); adv(.05) },
      println: (v = '', d) => { api.Serial.print(v, d); if (!serOn) return; if (ser.length < 3000) ser.push({ t: now, s: line }); line = '' },
      write: v => api.Serial.print(typeof v === 'number' ? String.fromCharCode(v) : v),
      available: () => { adv(.002); let n = 0; for (let i = rxPos; i < rx.length && rx[i][0] <= now; i++) n++; return n },
      read: () => { adv(.002); if (rxPos < rx.length && rx[rxPos][0] <= now) return String.fromCharCode(rx[rxPos++][1]); return -1 },
      readStringUntil: ch => { let s = ''; while (rxPos < rx.length && rx[rxPos][0] <= now) { const c = rx[rxPos++][1]; if (c === ch || String.fromCharCode(c) === ch) break; s += String.fromCharCode(c) } return s },
      readString: () => { let s = ''; while (rxPos < rx.length && rx[rxPos][0] <= now) s += String.fromCharCode(rx[rxPos++][1]); return s },
      parseInt: () => { let s = ''; while (rxPos < rx.length && rx[rxPos][0] <= now) { const c = rx[rxPos][1]; if (c >= 48 && c <= 57 || (!s && c === 45)) { s += String.fromCharCode(c); rxPos++ } else if (s) break; else rxPos++ } return +s || 0 }
    },
    Servo: class { attach(p) { this.p = p; mode[p] = 1 } write(a) { if (this.p === undefined) { warn.add('att'); return } this.a = Math.max(0, Math.min(180, Math.round(a))); rec('s', this.p, this.a) } read() { return this.a || 0 } },
    ...inoApi2({ adv: ms => adv(ms), rec, mode, warn, inp, now: () => now })
  };
  const names = Object.keys(api);
  let fn; try { fn = new Function(...names, '"use strict";\n' + inoJS(code) + '\n;return [typeof setup === "function" ? setup : null, typeof loop === "function" ? loop : null];') }
  catch (e) { return { err: 'المترجم لم يفهم البرنامج. راجع الأقواس { } و( ) وعلامات التنصيص " " وكتابة الكلمات.' } }
  let n = 0;
  try { const [su, lo] = fn(...names.map(k => api[k])); if (!su || !lo) return { err: !su ? 'لا توجد الدالة void setup() في البرنامج.' : 'لا توجد الدالة void loop() في البرنامج.' };
    su(); while (true) { lo(); adv(.05); if (++n > 400000) break } }
  catch (e) { if (e !== STOP) { const m = String(e && e.message || e), mm = m.match(/^(\w+) is not defined/);
      return { err: mm ? `الاسم «${mm[1]}» غير معروف. هل عرّفت المتغير قبل استخدامه؟ هل كتبت اسم الدالة بالأحرف الكبيرة والصغيرة الصحيحة (مثل digitalWrite وanalogRead)؟` : /stack/i.test(m) ? 'الدالة تستدعي نفسها بلا نهاية.' : /Assignment to constant/.test(m) ? 'حاولت تغيير قيمة ثابت (const أو #define).' : /not a function/.test(m) ? 'استدعيت شيئًا ليس دالة. راجع كتابة اسم الدالة.' : 'حدث خطأ أثناء التشغيل: ' + m.slice(0, 80) } } }
  if (line && ser.length < 3000) ser.push({ t: now, s: line, part: 1 });
  ev.sort((a, z) => a.t - z.t);
  return { ev, ser, warn: [...warn], T, mode };
}
const inoAt = (r, k, p, t) => { let v = 0; for (const e of r.ev) { if (e.t > t) break; if (e.k === k && e.p === p) v = e.v } return v };
const inoKey = key => { const k = key[0], p = pinN(key.slice(1)); return [k === 'a' ? 'd' : k, p, k] };
const inoOk = (b, r, code) => { if (r.err) return { ok: false, m: r.err };
  const pn = p => { const q = (b.parts || []).find(x => pinN(x.pin) === p || (x.pins || []).map(pinN).includes(p)); return q ? (q.n || INOP[q.k] || '') : '' };
  for (const w of r.warn) { if (/^pm\d/.test(w)) { const p = +w.slice(2); if ((b.parts || []).some(q => pinN(q.pin) === p || (q.pins || []).map(pinN).includes(p))) return { ok: false, m: `كتبت على الطرف ${p} ولم تجعله مخرجًا. أضف pinMode(${p}, OUTPUT); داخل setup، وإلا سيضيء الـ LED خافتًا جدًا.` } }
    if (/^fl/.test(w)) return { ok: false, m: `قراءة الزر على الطرف ${w.slice(2)} متذبذبة (عائمة): الزر موصول دون مقاومة. استخدم pinMode(${w.slice(2)}, INPUT_PULLUP); وتذكّر أن الضغط يعطي LOW.` };
    if (w === 'ser' && b.ser) return { ok: false, m: 'لم يظهر شيء في شاشة المنفذ التسلسلي. هل كتبت Serial.begin(9600); في setup؟' };
    if (/^pwm/.test(w)) return { ok: false, m: `الطرف ${w.slice(3)} لا يدعم analogWrite (PWM). أطراف PWM في Arduino UNO هي ~3 و~5 و~6 و~9 و~10 و~11.` };
    if (w === 'att') return { ok: false, m: 'استخدمت write قبل attach. اكتب اسم_المحرك.attach(9); في setup.' } }
  for (const q of b.req || []) if (!new RegExp(q[0]).test(code.replace(/\/\/[^\n]*/g, ''))) return { ok: false, m: q[1] };
  for (const [t, key, val, tol] of b.chk || []) { const [k, p, kk] = inoKey(key), v0 = inoAt(r, k, p, t), v = kk === 'd' ? (v0 > 0 ? 1 : 0) : v0, tl = tol ?? (kk === 's' ? 3 : kk === 'f' ? 5 : kk === 'a' ? 4 : 0);
    if (Math.abs(v - val) > tl) { const ts = `عند الثانية ${r2(t / 1000)}`, nm = pn(p);
      const m = kk === 'd' ? `${ts} كان يجب أن يكون ${nm} على الطرف ${pinS(p)} ${val ? 'مضاءً (HIGH)' : 'مطفأً (LOW)'}، لكنه كان ${v ? 'مضاءً' : 'مطفأً'}.` : kk === 'a' ? `${ts} كان يجب أن تكون قيمة PWM على الطرف ${pinS(p)} نحو ${val}، لكنها كانت ${v}.` : kk === 's' ? `${ts} كان يجب أن تكون زاوية المحرّك المؤازر ${val}°، لكنها كانت ${v}°.` : `${ts} كان يجب أن ${val ? `يصدر الطنّان نغمة ${val} Hz` : 'يكون الطنّان صامتًا'}، لكنه ${v ? `يصدر ${v} Hz` : 'كان صامتًا'}.`;
      return { ok: false, m: (b.hint ? m + ' ' + b.hint : m), t } } }
  { const x2 = inoOk2(b, r); if (x2) return x2 }
  for (const s of b.ser || []) { const re = new RegExp(s.re), n = r.ser.filter(x => re.test(x.s)).length; if (n < (s.n ?? 1)) return { ok: false, m: s.m || 'شاشة المنفذ التسلسلي لا تعرض المطلوب.' }; if (s.max !== undefined && n > s.max) return { ok: false, m: s.mx || `ظهر السطر ${n} مرة، والمطلوب ${s.max} فقط.` } }
  return { ok: true } };
const INOP = { led: 'الـ LED', rgb: 'LED الملوّن', btn: 'الزر', pot: 'المقاومة المتغيرة', ldr: 'حسّاس الضوء', buz: 'الطنّان', servo: 'المحرّك المؤازر', us: 'حسّاس المسافة', pir: 'حسّاس الحركة' };
/* ===== محاكي Teachable Machine: صور بخصائص (الفئة، الإضاءة، الخلفية، الزاوية) ونموذج أقرب جار ===== */
const tmR = s => { s = (s * 2654435761 >>> 0) % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647 };
const tmF = (n, s) => { const r = tmR(s.seed * 31 + s.c * 7 + s.L * 3 + s.G + 5), ang = c => Math.PI / 2 + 2 * Math.PI * c / n, sh = s.c < n ? [Math.cos(ang(s.c)), Math.sin(ang(s.c))] : [0, 0];
  const rot = (s.a || 0) * .25, v = [.45, 1, .85][s.L], x0 = (sh[0] * Math.cos(rot) - sh[1] * Math.sin(rot)) * v, y0 = (sh[0] * Math.sin(rot) + sh[1] * Math.cos(rot)) * v;
  const pd = 1.35, pk = s.L === 0 ? pd : 0, kd = n - 1, pb = s.G ? 1.3 : 0, pbr = s.L === 2 ? .8 : 0;
  const x = x0 + pk * Math.cos(ang(kd)) + pb * Math.cos(ang(0)) + pbr * Math.cos(ang(1 % n)) + (r() - .5) * .16, y = y0 + pk * Math.sin(ang(kd)) + pb * Math.sin(ang(0)) + pbr * Math.sin(ang(1 % n)) + (r() - .5) * .16;
  return [x, y, (s.L - 1) * 1.2, s.G * 1.2] };
const tmPred = (n, nc, train, s) => { const f = tmF(n, s), d = Array(nc).fill(Infinity);
  train.forEach(t => { const g = tmF(n, t), dd = Math.hypot(f[0] - g[0], f[1] - g[1], f[2] - g[2], f[3] - g[3]); if (dd < d[t.c]) d[t.c] = dd });
  const ex = d.map(v => v === Infinity ? 0 : Math.exp(-4 * v)), sm = ex.reduce((a, v) => a + v, 0) || 1, cf = ex.map(v => v / sm); let bi = 0; cf.forEach((v, i) => { if (v > cf[bi]) bi = i });
  return { c: bi, cf } };
const tmTest = (b, g) => { const n = b.classes.length, out = []; let k = 0;
  for (let c = 0; c < n + (g.empty ? 1 : 0); c++) for (const L of g.l || [1]) for (const G of g.g || [0]) for (const a of [-1, 1]) out.push({ c, L, G, a, seed: 900 + k++ });
  return out };
const tmEval = (b, g, train) => { const n = b.classes.length, nc = n + (b.bg ? 1 : 0), ts = tmTest(b, g), res = ts.map(s => ({ s, p: train.length ? tmPred(n, nc, train, s) : { c: -1, cf: [] } }));
  const ok = res.filter(r => r.p.c === r.s.c).length; return { res, acc: ok / res.length, ok, N: res.length } };
const tmWhy = (b, ev) => { const bad = ev.res.filter(r => r.p.c !== r.s.c), n = b.classes.length; if (!bad.length) return '';
  const cnt = f => bad.filter(f).length, all = f => ev.res.filter(f).length;
  if (cnt(r => r.s.c === n) && cnt(r => r.s.c === n) === all(r => r.s.c === n)) return b.lab && b.lab.emp ? b.lab.emp : 'النموذج يخطئ في الصور الفارغة: لا يعرف «لا شيء» فيختار فئة من فئاته. أضف أمثلة لفئة الخلفية.';
  const sc = [[r => r.s.L === 0, b.lab ? b.lab.why[0] : 'الضوء الخافت'], [r => r.s.L === 2, b.lab ? b.lab.why[1] : 'الضوء الساطع'], [r => r.s.G === 1, b.lab ? b.lab.why[2] : 'الخلفية المزدحمة']].map(([f, n]) => [cnt(f) / (all(f) || 1), n]).sort((a, z) => z[0] - a[0]);
  if (sc[0][0] >= .3) return `معظم الأخطاء في صور ${sc[0][1]}. هل درّبت النموذج على أمثلة كافية في ${sc[0][1]} لكل فئة؟`;
  return 'بعض الفئات تحتاج أمثلة أكثر وأكثر تنوعًا (زوايا وإضاءة وخلفيات مختلفة).' };
const TML = ['خافت', 'عادي', 'ساطع'], TMG = ['سادة', 'مزدحمة'];
Object.assign(R, {
  ohm: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'احسب بقانون أوم'}</h3><p>${b.q}</p><p class="rd ohq"></p>
    <svg class="ohs" viewBox="0 0 520 230" role="img" aria-label="الدائرة الكهربائية"></svg>
    <div class="kq ohin"></div><div class="cmd"><button class="pri go">✓ تحقّق</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  rcode: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اقرأ ألوان المقاومة'}</h3><p>${b.q}</p><p class="rd rcq"></p>
    <svg class="ohs rcs" viewBox="0 0 520 150" role="img" aria-label="المقاومة"></svg><div class="kq rcin"></div>
    <div class="rct">${RCOL.map((c, i) => `<span><i style="background:${c[1]}"></i>${c[0]} ${i}</span>`).join('')}</div>
    <div class="cmd"><button class="pri go">✓ تحقّق</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  bb: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'وصّل على لوحة التجارب'}</h3><p>${b.q} <span class="note">اضغط على فتحة ثم على فتحة أخرى لتضع سلكًا بينهما. اضغط على طرف سلك وضعته لتزيله.</span></p><p class="rd bbq"></p>
    <svg class="bbs" viewBox="0 0 540 350" role="img" aria-label="لوحة التجارب"></svg>
    <div class="cmd"><button class="pri go">⚡ شغّل الدائرة</button><button class="clr">امسح أسلاكي</button></div><div class="fb"></div></div>`,
  ino: b => `<div class="blk act ino ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'برمج لوحة Arduino'}</h3><p>${b.q}</p>
    ${b.scn ? `<p class="note">ما يحدث أثناء التجربة: ${b.scn}</p>` : ''}
    <div class="inow"><div class="inoc"><div class="inobar"><span>sketch.ino</span><span class="inot">Arduino UNO</span></div><textarea class="inoe" dir="ltr" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="كود Arduino"></textarea></div>
    <div class="inob"><div class="inop"></div><div class="inotm"><span class="inoclk">0.0 ث</span><i><b></b></i></div><div class="inoser" dir="ltr" aria-label="شاشة المنفذ التسلسلي"><small>Serial Monitor</small><pre></pre></div></div></div>
    <svg class="inog" viewBox="0 0 520 40" role="img" aria-label="مخطط الأطراف مع الزمن"></svg>
    <div class="cmd"><button class="pri go">⬆ ارفع وشغّل</button><button class="stp">■ أوقف</button><button class="rst">↺ الكود الأصلي</button><button class="sol" hidden>💡 اعرض حلًا</button></div><div class="fb"></div></div>`,
  tm: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'درّب نموذج Teachable Machine'}</h3><p>${b.q}</p><p class="rd tmq"></p>
    <div class="tmw"><div class="tmcam"><b>${b.lab ? b.lab.cam : '📷 الكاميرا'}</b><div class="tmprev"></div>
      <div class="rule"><div>${b.lab ? b.lab.ln : 'الإضاءة'}: ${(b.lab ? b.lab.l : TML).map((n, i) => `<label><input type="radio" name="tl${b.id}" value="${i}" ${i === 1 ? 'checked' : ''}> ${n}</label>`).join(' ')}</div><div>${b.lab ? b.lab.gn : 'الخلفية'}: ${(b.lab ? b.lab.g : TMG).map((n, i) => `<label><input type="radio" name="tg${b.id}" value="${i}" ${i === 0 ? 'checked' : ''}> ${n}</label>`).join(' ')}</div></div></div>
    <div class="tmcls"></div></div>
    <div class="cmd"><button class="pri go">🧠 درّب النموذج واختبره</button><button class="clr">امسح كل الأمثلة</button></div>
    <div class="tmlive"></div><div class="tmres"></div><div class="fb"></div></div>`
});
/* رسم مكوّنات أردوينو في المحاكي */
const inoW = (q, s) => { const p = pinN(q.pin), d = v => (s.d[p] || 0), lab = (t) => `<small>${q.n || INOP[q.k]}<br>${t}</small>`; const x2 = inoW2(q, s, lab); if (x2) return x2;
  if (q.k === 'led') { const v = d(), c = q.c || '#ef4444'; return `<div class="inopt"><svg viewBox="0 0 60 70"><circle cx="30" cy="28" r="22" fill="${c}" opacity="${v / 255 * .55}"/><path d="M18 40V26a12 12 0 0 1 24 0v14z" fill="${c}" opacity="${.25 + v / 255 * .75}" stroke="#0d1b2a" stroke-width="2"/><rect x="15" y="40" width="30" height="5" rx="1" fill="#94a3b8"/><path d="M24 45v20M36 45v14" stroke="#64748b" stroke-width="3"/></svg>${lab('الطرف ' + pinS(p))}</div>` }
  if (q.k === 'rgb') { const [r, g, bl] = q.pins.map(x => s.d[pinN(x)] || 0), m = Math.max(r, g, bl); return `<div class="inopt"><svg viewBox="0 0 60 70"><circle cx="30" cy="28" r="22" fill="rgb(${r},${g},${bl})" opacity="${m / 255 * .6}"/><path d="M18 40V26a12 12 0 0 1 24 0v14z" fill="${m ? `rgb(${r},${g},${bl})` : '#e2e8f0'}" stroke="#0d1b2a" stroke-width="2"/><rect x="15" y="40" width="30" height="5" rx="1" fill="#94a3b8"/><path d="M21 45v18M27 45v22M33 45v18M39 45v18" stroke="#64748b" stroke-width="2.5"/></svg>${lab(`R${q.pins[0]} G${q.pins[1]} B${q.pins[2]}`)}</div>` }
  if (q.k === 'btn' || q.k === 'pir') { const pr = inBtn((s.inp.btn || {})[q.pin], s.t); return `<div class="inopt"><svg viewBox="0 0 60 70">${q.k === 'btn' ? `<rect x="10" y="22" width="40" height="34" rx="4" fill="#1f2937"/><circle cx="30" cy="39" r="${pr ? 9 : 11}" fill="${pr ? '#ef4444' : '#f87171'}" stroke="#0d1b2a" stroke-width="2"/>${pr ? '<text x="30" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#e11d48">مضغوط</text>' : ''}` : `<path d="M14 56h32V34a16 16 0 0 0-32 0z" fill="#f8fafc" stroke="#0d1b2a" stroke-width="2"/>${pr ? '<text x="30" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#e11d48">حركة!</text>' : ''}`}</svg>${lab('الطرف ' + q.pin)}</div>` }
  if (q.k === 'pot' || q.k === 'ldr') { const v = Math.round(tlLin((s.inp.an || {})[q.pin], s.t)), a = -135 + v / 1023 * 270; return `<div class="inopt"><svg viewBox="0 0 60 70">${q.k === 'pot' ? `<circle cx="30" cy="34" r="20" fill="#2563eb"/><circle cx="30" cy="34" r="12" fill="#e2e8f0"/><line x1="30" y1="34" x2="${30 + 12 * Math.sin(a * Math.PI / 180)}" y2="${34 - 12 * Math.cos(a * Math.PI / 180)}" stroke="#0d1b2a" stroke-width="4" stroke-linecap="round"/>` : `<circle cx="30" cy="30" r="16" fill="#fde68a" stroke="#92400e" stroke-width="2"/><path d="M20 26h20M20 30h20M20 34h20" stroke="#b45309" stroke-width="2"/><circle cx="30" cy="30" r="26" fill="#facc15" opacity="${v / 1023 * .5}"/>`}<text x="30" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${v}</text></svg>${lab(q.pin)}</div>` }
  if (q.k === 'buz') { const f = s.f[p] || 0; return `<div class="inopt"><svg viewBox="0 0 60 70"><circle cx="30" cy="34" r="18" fill="#1f2937"/><circle cx="30" cy="34" r="4" fill="#64748b"/>${f ? '<path d="M50 22q6 12 0 24M54 16q10 18 0 36" stroke="#f59e0b" stroke-width="3" fill="none"/>' : ''}<text x="30" y="66" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${f ? f + ' Hz' : 'صامت'}</text></svg>${lab('الطرف ' + p)}</div>` }
  if (q.k === 'servo') { const a = s.s[p] || 0, r = (180 - a) * Math.PI / 180; return `<div class="inopt"><svg viewBox="0 0 60 70"><rect x="10" y="38" width="40" height="22" rx="3" fill="#2563eb"/><path d="M8 38A22 22 0 0 1 52 38" fill="none" stroke="#cbd5e1" stroke-dasharray="3 3"/><line x1="30" y1="38" x2="${30 + 22 * Math.cos(r)}" y2="${38 - 22 * Math.sin(r)}" stroke="#f8fafc" stroke-width="7" stroke-linecap="round"/><line x1="30" y1="38" x2="${30 + 22 * Math.cos(r)}" y2="${38 - 22 * Math.sin(r)}" stroke="#0d1b2a" stroke-width="2" stroke-linecap="round"/><circle cx="30" cy="38" r="4" fill="#0d1b2a"/><text x="30" y="68" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${a}°</text></svg>${lab('الطرف ' + p)}</div>` }
  if (q.k === 'us') { const dd = Math.round(tlLin(s.inp.dist, s.t)); return `<div class="inopt"><svg viewBox="0 0 60 70"><rect x="4" y="22" width="52" height="24" rx="3" fill="#0e7490"/><circle cx="17" cy="34" r="9" fill="#cbd5e1" stroke="#334155" stroke-width="2"/><circle cx="43" cy="34" r="9" fill="#cbd5e1" stroke="#334155" stroke-width="2"/><text x="30" y="64" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">${dd} سم</text></svg>${lab(`Trig ${q.trig} · Echo ${q.echo}`)}</div>` }
  return '' };
Object.assign(B, {
  ohm(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.ohs'), IN = el.querySelector('.ohin'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0;
    const draw = (g, R) => { if (!g) { S.innerHTML = ''; return } const vf = g.vf || 0, Rv = R ?? g.R, I = g.f !== 'I' && g.k !== 'pick' ? g.I : Rv ? ohI(g.V, vf, Rv) : null, burn = I > 40, lit = R !== undefined || g.k !== 'pick' ? Math.min(1, (I || 0) / 20) : 0, q = '#ea580c';
      const V = g.f === 'V' ? '?' : g.V + ' V', Rs = g.f === 'R' ? '?' : Rv ? (Rv >= 1000 ? Rv / 1000 + ' kΩ' : Rv + ' Ω') : '?', Is = g.f === 'I' ? '?' : I !== null && I !== undefined ? r2(I) + ' mA' : '?';
      let h = `<path d="M70 60H450V180H70z" fill="none" stroke="#334155" stroke-width="4" stroke-linejoin="round"/>
      <rect x="40" y="95" width="60" height="50" fill="#fffdf5"/><path d="M55 100h30M62 112h16M55 124h30M62 136h16" stroke="#0d1b2a" stroke-width="4"/><text x="40" y="120" text-anchor="end" font-size="18" font-weight="800" fill="${g.f === 'V' ? q : '#0b5fd6'}">${V}</text><text x="92" y="98" font-size="14" font-weight="800" fill="#e11d48">+</text>
      <rect x="185" y="45" width="110" height="30" fill="#fffdf5"/><path d="M185 60l8-12 14 24 14-24 14 24 14-24 14 24 14-24 14 24 9-12" fill="none" stroke="#0d1b2a" stroke-width="3.5" stroke-linejoin="round"/><text x="240" y="34" text-anchor="middle" font-size="18" font-weight="800" fill="${g.f === 'R' || g.k === 'pick' ? q : '#0b5fd6'}">R = ${Rs}</text>
      <circle cx="240" cy="180" r="24" fill="#fffdf5" stroke="#334155" stroke-width="3"/><text x="240" y="187" text-anchor="middle" font-size="20" font-weight="800" fill="#334155">A</text><text x="240" y="225" text-anchor="middle" font-size="18" font-weight="800" fill="${g.f === 'I' ? q : '#0b5fd6'}">I = ${Is}</text>`;
      if (vf) h += `<rect x="425" y="92" width="50" height="60" fill="#fffdf5"/>${lit > 0 && !burn ? `<circle cx="450" cy="120" r="${22 + lit * 14}" fill="${g.c || '#ef4444'}" opacity="${.15 + lit * .35}"/>` : ''}<path d="M434 106h32l-16 26z" fill="${burn ? '#1f2937' : lit ? (g.c || '#ef4444') : '#fecaca'}" stroke="#0d1b2a" stroke-width="2.5"/><path d="M432 134h36" stroke="#0d1b2a" stroke-width="3"/>${burn ? '<path d="M440 96l20 20M460 96l-20 20" stroke="#e11d48" stroke-width="4"/><text x="490" y="90" text-anchor="middle" font-size="13" font-weight="800" fill="#e11d48">احترق!</text>' : ''}<text x="500" y="125" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">LED</text><text x="500" y="142" text-anchor="middle" font-size="12" fill="#334155">${vf} V</text>`;
      else h += `<rect x="435" y="95" width="30" height="50" fill="#fffdf5"/><path d="M450 95v50" stroke="#334155" stroke-width="4"/>`;
      S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.ohq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>';
      IN.innerHTML = !g ? '' : g.k === 'pick' ? `اختر المقاومة: <select class="ohv" aria-label="المقاومة"><option value="">اختر…</option>${g.opts.map(v => `<option value="${v}">${v >= 1000 ? v / 1000 + ' kΩ' : v + ' Ω'}</option>`).join('')}</select>` : `${{ I: 'التيار I (mA)', R: 'المقاومة R (Ω)', V: 'الجهد V (V)', P: 'القدرة (mW)' }[g.f]} = <input class="ohv" type="number" inputmode="decimal" step="any" aria-label="الجواب">`;
      draw(g); const s = IN.querySelector('select'); if (s) s.onchange = () => draw(g, s.value ? +s.value : undefined) };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; const x = IN.querySelector('.ohv'); if (!x.value || isNaN(+x.value)) { fb(F, false, g.k === 'pick' ? 'اختر مقاومة أولًا.' : 'اكتب رقمًا أولًا.'); return }
      const v = +x.value, ok = ohOk(g, v); if (g.k === 'pick') draw(g, v);
      log.insertAdjacentHTML('beforeend', `<li>${g.k === 'pick' ? 'المقاومة ' + v + ' Ω ← التيار ' + r2(ohI(g.V, g.vf, v)) + ' mA' : 'إجابتك ' + v} ${ok ? '✓' : '✗'}</li>`);
      if (!ok) { const I = g.k === 'pick' ? ohI(g.V, g.vf, v) : 0; fb(F, false, g.k === 'pick' ? (I > g.max ? `التيار ${r2(I)} mA أكبر من ${g.max} mA: المقاومة صغيرة.` : `التيار ${r2(I)} mA أقل من ${g.min} mA: الضوء خافت جدًا، المقاومة كبيرة.`) : g.h || 'راجع الحساب. تذكّر: V = I × R، والتيار بالملّي أمبير يُقسم على 1000 ليصير أمبير.'); return }
      t++; setTimeout(info, g.k === 'pick' ? 900 : 0); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'تحسب مثل مهندس كهرباء!'); star(b.id) } else fb(F, true, g.w || 'صحيح! المهمة التالية.') };
  },
  rcode(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.rcs'), IN = el.querySelector('.rcin'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0;
    const fmt = v => v >= 1e6 ? v / 1e6 + ' MΩ' : v >= 1000 ? v / 1000 + ' kΩ' : v + ' Ω';
    const draw = c => { let h = `<line x1="20" y1="75" x2="500" y2="75" stroke="#94a3b8" stroke-width="6"/><path d="M120 40h280q24 0 24 35t-24 35H120q-24 0-24-35t24-35z" fill="#e7c9a0" stroke="#a16207" stroke-width="2"/>`;
      [150, 200, 250].forEach((x, i) => { h += `<rect x="${x}" y="41" width="20" height="68" fill="${c && c[i] !== undefined && c[i] !== null ? RCOL[c[i]][1] : '#fff'}" ${c && c[i] !== undefined && c[i] !== null ? '' : 'stroke="#94a3b8" stroke-dasharray="4 3"'}/><text x="${x + 10}" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">${['الرقم 1', 'الرقم 2', 'المضاعف'][i]}</text>` });
      h += `<rect x="350" y="41" width="16" height="68" fill="#d4a017"/><text x="358" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">الدقة ±5%</text>`; S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.rcq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s || (g.k === 'set' ? `لوّن مقاومة قيمتها <b>${fmt(g.v)}</b>.` : 'ما قيمة هذه المقاومة بالأوم؟')}` : '<b>أنجزت كل المهام!</b>';
      if (!g) { IN.innerHTML = ''; return }
      if (g.k === 'set') { IN.innerHTML = ['الحلقة 1', 'الحلقة 2', 'الحلقة 3'].map((n, i) => `${n}: <select class="rcb" data-i="${i}" aria-label="${n}"><option value="">اختر…</option>${RCOL.map((c, k) => `<option value="${k}">${c[0]}</option>`).join('')}</select>`).join(' ');
        const ss = [...IN.querySelectorAll('select')]; ss.forEach(s => s.onchange = () => draw(ss.map(x => x.value === '' ? null : +x.value))); draw([null, null, null]) }
      else { IN.innerHTML = `القيمة = <input class="rcv" type="number" inputmode="numeric" aria-label="القيمة بالأوم"> Ω`; draw(g.c) } };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; let ok, ans;
      if (g.k === 'set') { const c = [...IN.querySelectorAll('select')].map(s => s.value); if (c.some(v => v === '')) { fb(F, false, 'اختر لون الحلقات الثلاث.'); return } ans = rcVal(c.map(Number)); ok = ans === g.v }
      else { const v = IN.querySelector('input').value; if (!v) { fb(F, false, 'اكتب القيمة.'); return } ans = +v; ok = ans === rcVal(g.c) }
      log.insertAdjacentHTML('beforeend', `<li>${fmt(ans)} ${ok ? '✓' : '✗'}</li>`);
      if (!ok) { fb(F, false, g.k === 'set' ? `ألوانك تعطي ${fmt(ans)}. الحلقتان الأوليان رقمان، والثالثة عدد الأصفار بعدهما.` : 'الحلقتان الأوليان تكتبان رقمين، والثالثة تقول كم صفرًا نضيف بعدهما.'); return }
      t++; info(); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'تقرأ المقاومات بسرعة!'); star(b.id) } else fb(F, true, g.w || 'صحيح! المهمة التالية.') };
  },
  bb(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.bbs'), C = b.cols || 15, x0 = 168, P = 24; let t = st.done[b.id] ? b.tasks.length : 0, ws = [], sel = null, lit = false;
    const RW = 'abcdefghij', hy = r => r < 5 ? 92 + r * P : 92 + r * P + 24;
    const hp = h => { if (/^[a-j]\d+$/.test(h)) return [x0 + (+h.slice(1) - 1) * P, hy(RW.indexOf(h[0]))]; if (/^[+-]\d+$/.test(h)) return [x0 + (+h.slice(1) - 1) * P, h[0] === '+' ? 24 : 48]; const g = b.tasks[Math.min(t, b.tasks.length - 1)], pins = g.pins || b.pins || [], i = pins.indexOf(h); return [96, 40 + i * 34] };
    const CW = ['#e11d48', '#0b5fd6', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2'];
    const draw = () => { const g = b.tasks[Math.min(t, b.tasks.length - 1)], pins = g.pins || b.pins || [], used = new Set([...(g.wires || []).flat(), ...ws.flat(), ...(g.parts || []).flatMap(p => p.p || [p.a, p.c])]);
      let h = `<rect x="${x0 - 30}" y="6" width="${(C - 1) * P + 52}" height="338" rx="10" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/><line x1="${x0 - 14}" y1="12" x2="${x0 + (C - 1) * P + 8}" y2="12" stroke="#e11d48" stroke-width="2"/><line x1="${x0 - 14}" y1="60" x2="${x0 + (C - 1) * P + 8}" y2="60" stroke="#0b5fd6" stroke-width="2"/><text x="${x0 - 22}" y="29" text-anchor="middle" font-size="15" font-weight="800" fill="#e11d48">+</text><text x="${x0 - 22}" y="53" text-anchor="middle" font-size="16" font-weight="800" fill="#0b5fd6">−</text><rect x="${x0 - 22}" y="${hy(4) + 12}" width="${(C - 1) * P + 36}" height="${24}" fill="#e2e8f0"/>`;
      for (let k = 1; k <= C; k++) h += `<text x="${x0 + (k - 1) * P}" y="78" text-anchor="middle" font-size="10" fill="#64748b">${k}</text>`;
      [...RW].forEach((r, i) => h += `<text x="${x0 - 18}" y="${hy(i) + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">${r}</text>`);
      const hole = (id, x, y) => `<rect class="bbh${sel === id ? ' on' : ''}${used.has(id) ? ' us' : ''}" data-h="${id}" x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2"/>`;
      for (let k = 1; k <= C; k++) { [...RW].forEach((r, i) => h += hole(r + k, x0 + (k - 1) * P, hy(i))); h += hole('+' + k, x0 + (k - 1) * P, 24) + hole('-' + k, x0 + (k - 1) * P, 48) }
      h += `<rect x="6" y="14" width="108" height="${Math.max(80, pins.length * 34 + 16)}" rx="8" fill="#0f766e"/><text x="58" y="${Math.max(80, pins.length * 34 + 16) + 32}" text-anchor="middle" font-size="12" font-weight="800" fill="#0f766e">Arduino UNO</text>`;
      pins.forEach((p, i) => h += `<text x="76" y="${45 + i * 34}" text-anchor="end" font-size="13" font-weight="800" fill="#fff" direction="ltr">${p}</text>` + hole(p, 96, 40 + i * 34));
      (g.parts || []).forEach(q => { if (q.k === 'led') { const [ax, ay] = hp(q.a), [cx, cy] = hp(q.c), mx = (ax + cx) / 2, my = Math.min(ay, cy) - 26, c = q.col || '#ef4444';
          h += `<path d="M${ax} ${ay}L${mx - 5} ${my + 10}M${cx} ${cy}L${mx + 5} ${my + 10}" stroke="#64748b" stroke-width="3"/>${lit ? `<circle cx="${mx}" cy="${my}" r="22" fill="${c}" opacity=".4"/>` : ''}<path d="M${mx - 11} ${my + 12}V${my}a11 11 0 0 1 22 0v12z" fill="${c}" opacity="${lit ? 1 : .55}" stroke="#0d1b2a" stroke-width="2"/><text x="${ax}" y="${my + 2}" text-anchor="middle" font-size="12" font-weight="800" fill="#e11d48">+</text>` }
        if (q.k === 'res' || q.k === 'ldr' || q.k === 'buz') { const [ax, ay] = hp(q.p[0]), [cx, cy] = hp(q.p[1]); h += `<line x1="${ax}" y1="${ay}" x2="${cx}" y2="${cy}" stroke="#64748b" stroke-width="3"/>`;
          const mx = (ax + cx) / 2, my = (ay + cy) / 2; h += q.k === 'res' ? `<rect x="${mx - 17}" y="${my - 7}" width="34" height="14" rx="6" fill="#e7c9a0" stroke="#a16207" transform="rotate(${Math.atan2(cy - ay, cx - ax) * 180 / Math.PI} ${mx} ${my})"/><text x="${mx}" y="${my - 12}" text-anchor="middle" font-size="11" font-weight="700" fill="#92400e">${q.v || '220Ω'}</text>` : q.k === 'ldr' ? `<circle cx="${mx}" cy="${my}" r="11" fill="#fde68a" stroke="#92400e" stroke-width="2"/>` : `<circle cx="${mx}" cy="${my}" r="13" fill="#1f2937"/><text x="${mx}" y="${my - 16}" text-anchor="middle" font-size="11" font-weight="800" fill="#e11d48">+</text>` }
        if (q.k === 'btn') { const ps = q.p.map(hp), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]); h += `<rect x="${Math.min(...xs) - 8}" y="${Math.min(...ys) - 8}" width="${Math.max(...xs) - Math.min(...xs) + 16}" height="${Math.max(...ys) - Math.min(...ys) + 16}" rx="4" fill="#1f2937" opacity=".85"/><circle cx="${(Math.min(...xs) + Math.max(...xs)) / 2}" cy="${(Math.min(...ys) + Math.max(...ys)) / 2}" r="10" fill="${g.press ? '#b91c1c' : '#ef4444'}"/>` }
        if (q.k === 'pot') { const ps = q.p.map(hp); h += `<rect x="${ps[0][0] - 10}" y="${ps[0][1] - 34}" width="${ps[2][0] - ps[0][0] + 20}" height="26" rx="4" fill="#2563eb"/>${ps.map(p => `<line x1="${p[0]}" y1="${p[1]}" x2="${p[0]}" y2="${p[1] - 10}" stroke="#64748b" stroke-width="3"/>`).join('')}<circle cx="${ps[1][0]}" cy="${ps[1][1] - 21}" r="8" fill="#e2e8f0"/>` } });
      const wire = ([a, z], i, fx) => { const [ax, ay] = hp(a), [zx, zy] = hp(z), c = fx ? '#64748b' : CW[i % CW.length], my = Math.min(ay, zy) - 18 - Math.abs(ax - zx) * .08; return `<path d="M${ax} ${ay}C${ax} ${my} ${zx} ${my} ${zx} ${zy}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".9"/>` };
      (g.wires || []).forEach((w, i) => h += wire(w, i, 1)); ws.forEach((w, i) => h += wire(w, i)); S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.bbq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>'; draw() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    S.onclick = e => { const x = e.target.closest('[data-h]'); if (!x || t >= b.tasks.length) return; const id = x.dataset.h, g = b.tasks[t]; lit = false; F.textContent = '';
      const wi = ws.findIndex(w => w.includes(id)); if (!sel && wi >= 0) { ws.splice(wi, 1); draw(); return }
      if ((g.wires || []).flat().includes(id) || (g.parts || []).some(p => (p.p || [p.a, p.c]).includes(id)) || (wi >= 0 && !(/^[+-]|^[A-Z]/.test(id)))) { fb(F, false, 'هذه الفتحة مشغولة بساق قطعة أو سلك. كل فتحة تتسع لساق واحدة: اختر فتحة أخرى في الصف نفسه.'); sel = null; draw(); return }
      if (!sel) sel = id; else if (sel === id) sel = null; else { ws.push([sel, id]); sel = null } draw() };
    el.querySelector('.clr').onclick = () => { ws = []; sel = null; lit = false; F.textContent = ''; draw() };
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; const r = bbCheck(b, g, ws);
      if (!r.ok) { lit = false; draw(); fb(F, false, r.m || 'الدائرة غير مكتملة.'); return } lit = true; draw();
      setTimeout(() => { t++; ws = []; lit = false; info(); if (t === b.tasks.length) { el.classList.add('done'); star(b.id) } }, 1300);
      fb(F, true, t + 1 === b.tasks.length ? (b.w || 'دوائرك تعمل!') : (g.w || 'الدائرة تعمل! المهمة التالية.')) };
  },
  ino(el, b) {
    const F = el.querySelector('.fb'), E = el.querySelector('.inoe'), PP = el.querySelector('.inop'), SER = el.querySelector('.inoser pre'), G = el.querySelector('.inog'), CLK = el.querySelector('.inoclk'), BAR = el.querySelector('.inotm b'), SOL = el.querySelector('.sol'), K = b.id + 'c';
    let raf = 0, tries = 0; E.value = st.notes[K] ?? b.code; E.rows = Math.min(22, Math.max(8, E.value.split('\n').length + 1));
    E.oninput = () => { st.notes[K] = E.value; save() };
    E.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = E.selectionStart; E.setRangeText('  ', s, E.selectionEnd, 'end'); E.oninput() } };
    const S0 = () => ({ d: {}, s: {}, f: {}, l: {}, p: {}, t: 0, inp: b.inp || {} });
    const paint = s => { PP.innerHTML = (b.parts || []).map(q => inoW(q, s)).join('') || '<small class="note">لا توجد قطع موصولة.</small>' };
    paint(S0());
    const state = (r, t) => { const s = S0(); s.t = t; for (const e of r.ev) { if (e.t > t) break; (e.k === 'd' ? s.d : e.k === 's' ? s.s : e.k === 'l' ? s.l : e.k === 'p' ? s.p : s.f)[e.p] = e.v } return s };
    const graph = (r, t) => { const outs = (b.parts || []).flatMap(q => q.k === 'led' || q.k === 'dc' || q.k === 'buz' || q.k === 'servo' ? [[q.k === 'servo' ? 's' : q.k === 'buz' ? 'f' : 'd', pinN(q.pin), q]] : q.k === 'rgb' ? q.pins.map(p => ['d', pinN(p), q]) : []).slice(0, 6);
      if (!outs.length) { G.innerHTML = ''; G.setAttribute('viewBox', '0 0 520 4'); return } const H = 34, Tm = r.T, X = v => 70 + v / Tm * 440; G.setAttribute('viewBox', `0 0 520 ${outs.length * H + 22}`);
      let h = ''; outs.forEach(([k, p, q], i) => { const y0 = i * H + 4, mx = k === 's' ? 180 : k === 'f' ? Math.max(1, ...r.ev.filter(e => e.k === 'f' && e.p === p).map(e => e.v)) : 255, Y = v => y0 + 26 - v / mx * 24; let v = 0, pts = `70,${Y(0)}`;
        r.ev.forEach(e => { if (e.k === k && e.p === p) { pts += ` ${X(e.t)},${Y(v)} ${X(e.t)},${Y(e.v)}`; v = e.v } }); pts += ` 510,${Y(v)}`;
        h += `<text x="64" y="${y0 + 20}" text-anchor="end" font-size="11" font-weight="700" fill="currentColor">${k === 's' ? 'servo' : k === 'f' ? 'tone' : q.k === 'rgb' ? 'RGB' : q.k === 'dc' ? 'motor' : 'LED'} ${pinS(p)}</text><line x1="70" y1="${y0 + 26}" x2="510" y2="${y0 + 26}" stroke="#cbd5e1"/><polyline points="${pts}" fill="none" stroke="${q.c && q.k === 'led' ? q.c : '#0b5fd6'}" stroke-width="2.5"/>` });
      for (let s = 0; s <= Tm / 1000; s++) h += `<text x="${X(s * 1000)}" y="${outs.length * H + 18}" text-anchor="middle" font-size="10" fill="#64748b">${s}ث</text>`;
      if (t !== undefined) h += `<line x1="${X(t)}" y1="0" x2="${X(t)}" y2="${outs.length * H + 6}" stroke="#e11d48" stroke-width="2"/>`; G.innerHTML = h };
    const stop = () => { cancelAnimationFrame(raf); raf = 0 };
    el.querySelector('.stp').onclick = stop;
    el.querySelector('.rst').onclick = () => { E.value = b.code; E.oninput(); F.textContent = '' };
    SOL.onclick = () => { if (b.sol) { E.value = b.sol; E.oninput(); fb(F, true, 'هذا حلّ ممكن. اقرأه سطرًا سطرًا، ثم اضغط «ارفع وشغّل».') } };
    if (st.done[b.id]) { fb(F, true, b.w || ''); if (b.sol) SOL.hidden = false }
    el.querySelector('.go').onclick = () => { stop(); const code = E.value, r = inoRun(code, b), v = inoOk(b, r, code); SER.textContent = ''; F.textContent = '';
      if (r.err) { G.innerHTML = ''; paint(S0()); fb(F, false, '⛔ خطأ في الرفع: ' + r.err); if (++tries >= 3 && b.sol) SOL.hidden = false; return }
      const spd = b.spd || 1, Tv = r.T, t0 = performance.now(); graph(r);
      const fr = () => { const tv = Math.min(Tv, (performance.now() - t0) * spd); paint(state(r, tv)); CLK.textContent = r2(tv / 1000).toFixed(1) + ' ث'; BAR.style.width = tv / Tv * 100 + '%';
        const ls = r.ser.filter(x => x.t <= tv); SER.textContent = ls.slice(-60).map(x => x.s).join('\n'); SER.scrollTop = 1e6; graph(r, tv);
        if (tv < Tv && el.isConnected) raf = requestAnimationFrame(fr); else raf = 0 };
      fr();
      if (v.ok) { el.classList.add('done'); fb(F, true, b.w || 'البرنامج يعمل كما هو مطلوب!'); star(b.id) } else { fb(F, false, v.m); if (++tries >= 3 && b.sol) SOL.hidden = false } };
  },
  tm(el, b) {
    const F = el.querySelector('.fb'), CL = el.querySelector('.tmcls'), RES = el.querySelector('.tmres'), LV = el.querySelector('.tmlive'), PV = el.querySelector('.tmprev'), n = b.classes.length, nc = n + (b.bg ? 1 : 0);
    const names = [...b.classes.map(c => c.n), ...(b.bg ? [b.lab ? b.lab.bg : 'الخلفية (لا شيء)'] : [])], emo = [...b.classes.map(c => c.e), ''];
    let t = st.done[b.id] ? b.tasks.length : 0, tr = [], seed = 1, trained = false;
    const cond = () => [+(el.querySelector(`input[name="tl${b.id}"]:checked`) || {}).value || 0, +(el.querySelector(`input[name="tg${b.id}"]:checked`) || {}).value || 0];
    const th = (s, z = 46) => { const bg = s.G ? `<rect width="46" height="46" fill="#fde68a"/><path d="M0 8h46M0 20h46M0 32h46M0 44h46" stroke="#f97316" stroke-width="4"/><circle cx="10" cy="12" r="5" fill="#16a34a"/><rect x="30" y="26" width="10" height="14" fill="#7c3aed"/>` : '<rect width="46" height="46" fill="#e2e8f0"/>';
      return `<svg viewBox="0 0 46 46" width="${z}" height="${z}" class="tmth">${bg}${s.c < n ? `<text x="23" y="33" text-anchor="middle" font-size="26" transform="rotate(${(s.a || 0) * 15} 23 23)">${emo[s.c]}</text>` : ''}${s.L === 0 ? '<rect width="46" height="46" fill="#000" opacity=".55"/>' : s.L === 2 ? '<rect width="46" height="46" fill="#fff" opacity=".45"/>' : ''}</svg>` };
    const drawC = () => { CL.innerHTML = names.map((nm, c) => { const my = tr.filter(s => s.c === c); return `<div class="tmc"><div class="tmh"><b>${nm}</b><small>${my.length} مثال</small></div><div class="tmimgs">${my.map(s => `<button class="tmx" data-k="${tr.indexOf(s)}" aria-label="احذف المثال">${th(s, 34)}</button>`).join('') || '<small class="note">لا أمثلة بعد</small>'}</div><button class="tmrec" data-c="${c}">${b.lab ? b.lab.rec : '📷'} سجّل مثالًا${c < n ? ` (${emo[c]})` : ''}</button></div>` }).join('');
      const [L, G] = cond(); PV.innerHTML = names.map((nm, c) => th({ c, L, G, a: 0 }, 40)).join('') };
    const info = () => { const g = b.tasks[t]; el.querySelector('.tmq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>'; drawC() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelectorAll('input[type=radio]').forEach(r => r.onchange = drawC);
    CL.onclick = e => { const x = e.target.closest('.tmrec'), d = e.target.closest('.tmx'); trained = false; LV.innerHTML = '';
      if (d) { tr.splice(+d.dataset.k, 1); drawC(); return } if (!x) return; const c = +x.dataset.c, mx = b.maxPer || 12;
      if (tr.filter(s => s.c === c).length >= mx) { fb(F, false, `الحد الأقصى ${mx} أمثلة لكل فئة في هذا النشاط. احذف مثالًا (اضغط عليه) لتضيف غيره.`); return }
      const [L, G] = cond(), k = tr.filter(s => s.c === c && s.L === L && s.G === G).length; tr.push({ c, L, G, a: [0, -1, 1][k % 3], seed: seed++ }); F.textContent = ''; drawC() };
    el.querySelector('.clr').onclick = () => { tr = []; trained = false; RES.innerHTML = ''; LV.innerHTML = ''; drawC() };
    const live = () => { const [L, G] = cond(); LV.innerHTML = `<div class="rule"><div>جرّب النموذج: ${b.lab ? b.lab.try : 'ضع أمام الكاميرا'} <select class="tmo">${names.map((nm, c) => `<option value="${c}">${c < n ? emo[c] + ' ' : ''}${nm}</option>`).join('')}${b.bg ? '' : `<option value="${n}">لا شيء</option>`}</select></div></div><div class="tmbars"></div>`;
      const S = LV.querySelector('.tmo'), up = () => { const [L, G] = cond(), p = tmPred(n, nc, tr, { c: +S.value, L, G, a: 0, seed: 777 }); LV.querySelector('.tmbars').innerHTML = names.map((nm, c) => `<div class="tmbar"><span>${nm}</span><i><b style="width:${Math.round((p.cf[c] || 0) * 100)}%"></b></i><span>${Math.round((p.cf[c] || 0) * 100)}%</span></div>`).join('') };
      S.onchange = up; el.querySelectorAll('input[type=radio]').forEach(r => r.onchange = () => { drawC(); up() }); up() };
    el.querySelector('.go').onclick = () => { const g = b.tasks[Math.min(t, b.tasks.length - 1)]; if (!tr.length) { fb(F, false, 'سجّل أمثلة أولًا لكل فئة.'); return }
      const miss = names.filter((nm, c) => c < n && !tr.some(s => s.c === c)); if (miss.length) { fb(F, false, `الفئة «${miss[0]}» بلا أمثلة. كل فئة تحتاج أمثلة.`); return }
      if (g.min && names.some((nm, c) => c < n && tr.filter(s => s.c === c).length < g.min)) { fb(F, false, `المطلوب ${g.min} أمثلة على الأقل لكل فئة.`); return }
      trained = true; live(); const ev = tmEval(b, g, tr), acc = Math.round(ev.acc * 100);
      RES.innerHTML = `<p class="rd">نتيجة الاختبار على ${ev.N} ${b.lab ? b.lab.unit : 'صورة جديدة'} لم يرها النموذج: <b>${acc}%</b> صحيحة</p><div class="tmgrid">${ev.res.map(r => `<div class="${r.p.c === r.s.c ? 'ok' : 'no'}">${th(r.s, 40)}<small>${names[r.p.c] || '؟'} ${Math.round((r.p.cf[r.p.c] || 0) * 100)}%</small></div>`).join('')}</div>`;
      if (t >= b.tasks.length) return;
      if (ev.acc + 1e-9 < g.acc) { fb(F, false, `الدقة ${acc}% والمطلوب ${Math.round(g.acc * 100)}% على الأقل. ${tmWhy(b, ev)}`); return }
      t++; if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || `نموذج ممتاز: ${acc}%!`); star(b.id) } else { fb(F, true, (g.w || 'أحسنت!') + ' المهمة التالية بالأعلى.'); el.querySelector('.tmq').innerHTML = `المهمة ${t + 1} من ${b.tasks.length}: ${b.tasks[t].s}` } };
  }
});

/* ===== الثاني المتوسط - الترم الثاني: إضافات المحرّك ===== */
/* --- إضافات مفسّر Arduino: char نصّي، مصفوفات ثنائية، enum، LCD، Keypad، Stepper، محرّكات --- */
if (!String.prototype.equals) String.prototype.equals = function (x) { return String(this) === String(x) };
if (!String.prototype.toInt) String.prototype.toInt = function () { return parseInt(this, 10) || 0 };
if (!String.prototype.toFloat) String.prototype.toFloat = function () { return parseFloat(this) || 0 };
function inoPre2(c) {
  const en = [];
  c = c.replace(/\benum\s+(\w*)\s*\{([^}]*)\}\s*;/g, (m, n, body) => { if (n) en.push(n); let k = 0; return 'const ' + body.split(',').map(s => s.trim()).filter(Boolean).map(s => { const mm = s.match(/^(\w+)\s*=\s*(-?\d+)$/); if (mm) k = +mm[2]; return (mm ? mm[1] : s) + ' = ' + (k++) }).join(', ') + ';' });
  en.forEach(n => { c = c.replace(new RegExp(`\\b${n}\\s+(?=\\w+\\s*[=;,)])`, 'g'), 'int ') });
  c = c.replace(/\b(const\s+)?(?:char|int|byte|long|float|String)\s+(\w+)\s*\[\s*\w*\s*\]\s*\[\s*\w*\s*\]\s*=\s*\{([\s\S]*?)\}\s*;/g, (m, k, n, v) => `${k ? 'const' : 'let'} ${n} = [${v.replace(/\{/g, '[').replace(/\}/g, ']')}];`);
  c = c.replace(/\b((?:const\s+)?(?:int|long|byte|float|bool|boolean|double|unsigned\s+long|String))\s+(\w+\s*=\s*[^,;(){}]+(?:,\s*\w+\s*=\s*[^,;(){}]+)+);/g, (m, ty, rest) => rest.split(',').map(x => `${ty} ${x.trim()};`).join(' '));
  c = c.replace(/\bLiquidCrystal(?:_I2C)?\s+(\w+)\s*\([^)]*\)\s*;/g, 'let $1 = new LCD();');
  c = c.replace(/\bKeypad\s+(\w+)\s*=\s*Keypad\s*\(\s*makeKeymap\s*\(\s*(\w+)\s*\)[^;]*;/g, 'let $1 = new Keypad($2);');
  c = c.replace(/\bStepper\s+(\w+)\s*\(([^)]*)\)\s*;/g, 'let $1 = new Stepper($2);');
  c = c.replace(/\.length\s*\(\s*\)/g, '.length');
  c = c.replace(/\(\s*(millis|micros)\s*\(\s*\)\s*\/\s*(\w+)\s*\)/g, '(Math.trunc($1() / $2))');
  c = c.replace(/(\w+)\.trim\s*\(\s*\)\s*;/g, '$1 = $1.trim();').replace(/(\w+)\.toUpperCase\s*\(\s*\)\s*;/g, '$1 = $1.toUpperCase();').replace(/(\w+)\.toLowerCase\s*\(\s*\)\s*;/g, '$1 = $1.toLowerCase();');
  return c }
function inoApi2(X) {
  const fmt = (v, d) => typeof v === 'number' ? (d !== undefined ? v.toFixed(d) : Number.isInteger(v) ? String(v) : v.toFixed(2)) : String(v);
  class LCD { constructor() { this.r = ['                ', '                ']; this.c = 0; this.y = 0; this.on = 0 }
    _p() { X.rec('l', 0, this.r.join('\n')) }
    init() { this.on = 1; X.mode.lcd = 1 } begin() { this.on = 1; X.mode.lcd = 1 } backlight() { this.on = 1 } noBacklight() {}
    clear() { if (!X.mode.lcd) X.warn.add('lcd'); this.r = ['                ', '                ']; this.c = 0; this.y = 0; X.adv(2); this._p() }
    home() { this.c = 0; this.y = 0 }
    setCursor(c, y) { this.c = Math.max(0, Math.trunc(c)); this.y = Math.max(0, Math.min(1, Math.trunc(y))) }
    print(v, d) { if (!X.mode.lcd) X.warn.add('lcd'); const s = fmt(v, d); let row = this.r[this.y].split(''); for (const ch of s) { if (this.c < 16) row[this.c] = ch; this.c++ } this.r[this.y] = row.join(''); X.adv(.3 * s.length); this._p(); return s.length }
    write(v) { return this.print(typeof v === 'number' ? String.fromCharCode(v) : v) } }
  class Keypad { constructor(k) { this.k = k; this.i = 0 }
    getKey() { X.adv(.01); const ks = (X.inp.keys || []); if (this.i < ks.length && ks[this.i][0] <= X.now()) return ks[this.i++][1]; return 0 } }
  class Stepper { constructor(spr, ...pins) { this.spr = spr || 2048; this.p = pins[0]; this.rpm = 0; this.pos = 0; pins.forEach(p => X.mode[p] = 1); X.rec('p', this.p, 0) }
    setSpeed(r) { this.rpm = Math.max(0, +r || 0); if (this.rpm > 15 && this.spr >= 2000) X.warn.add('stfast') }
    step(n) { n = Math.trunc(+n || 0); if (!n) return; if (!this.rpm) { X.warn.add('stspd'); X.adv(1e9); return } const dt = 60000 / (this.spr * this.rpm), sg = Math.sign(n); let left = Math.abs(n);
      while (left > 0) { const k = Math.min(16, left); X.adv(k * dt); this.pos += sg * k; left -= k; X.rec('p', this.p, this.pos) } } }
  return { LCD, Keypad, Stepper, makeKeymap: k => k, NO_KEY: 0 } }
const inoAt2 = (r, k, p, t) => { let v; for (const e of r.ev) { if (e.t > t) break; if (e.k === k && e.p === p) v = e.v } return v };
const motSp = (q, get) => { const en = q.pin !== undefined ? (get(pinN(q.pin)) || 0) : 255, [a, z] = (q.pins || []).map(p => (get(pinN(p)) || 0) > 0 ? 1 : 0); return a === z ? 0 : (a ? 1 : -1) * en };
function inoOk2(b, r) {
  for (const w of r.warn) { if (w === 'stspd') return { ok: false, m: 'المحرّك الخطوي لم يتحرّك: لم تحدّد سرعته. أضف اسم_المحرك.setSpeed(10); في setup قبل step.' };
    if (w === 'lcd') return { ok: false, m: 'الشاشة لم تُهيّأ. اكتب lcd.init(); ثم lcd.backlight(); داخل setup قبل أي طباعة.' };
    if (w === 'stfast' && b.stp) return { ok: false, m: 'سرعة المحرّك الخطوي 28BYJ-48 لا تتجاوز نحو 15 دورة في الدقيقة؛ بسرعة أكبر يرتجف ولا يدور. استعمل setSpeed بين 5 و15.' } }
  const dget = t => p => { const v = inoAt2(r, 'd', p, t); return v === undefined ? 0 : v };
  for (const [t, nm, val, tol, msg] of b.mot || []) { const q = (b.parts || []).find(x => (x.k === 'mot' || x.k === 'dc') && (x.n === nm || String(x.pin) === String(nm))); if (!q) continue;
    const v = q.k === 'dc' ? dget(t)(pinN(q.pin)) : motSp(q, dget(t)), tl = tol ?? 12;
    if (Math.abs(v - val) > tl) { const ds = x => x === 0 ? 'التوقف' : `الدوران ${x > 0 ? 'إلى الأمام' : 'إلى الخلف'} بسرعة ${Math.abs(x)}`;
      return { ok: false, m: msg || `عند الثانية ${r2(t / 1000)} المطلوب من «${q.n || 'المحرّك'}»: ${ds(val)}، لكن الذي حدث: ${ds(v)}.`, t } } }
  for (const [t, val, tol, msg] of b.stp || []) { const q = (b.parts || []).find(x => x.k === 'stp'); const v = inoAt2(r, 'p', pinN(q.pins[0]), t) || 0;
    if (Math.abs(v - val) > (tol ?? 8)) return { ok: false, m: msg || `عند الثانية ${r2(t / 1000)} كان يجب أن يكون المحرّك الخطوي عند الخطوة ${val} (${r2(val / (q.spr || 2048) * 360)}°)، لكنه كان عند ${v} (${r2(v / (q.spr || 2048) * 360)}°).`, t } }
  for (const [t, row, re, msg] of b.lcd || []) { const s = (inoAt2(r, 'l', 0, t) || '                \n                ').split('\n')[row];
    if (!new RegExp(re).test(s)) return { ok: false, m: msg ? msg + ` (السطر ${row + 1} عند الثانية ${r2(t / 1000)}: «${s.trimEnd()}»)` : `عند الثانية ${r2(t / 1000)} السطر ${row + 1} في الشاشة يعرض «${s.trimEnd()}»، وهذا ليس المطلوب.`, t } }
  return null }
INOP.mot = 'محرّك DC'; INOP.dc = 'المحرّك'; INOP.stp = 'المحرّك الخطوي'; INOP.lcd = 'شاشة LCD'; INOP.kp = 'لوحة المفاتيح'; INOP.tmp = 'حسّاس الحرارة';
const KPL = [['1', '2', '3', 'A'], ['4', '5', '6', 'B'], ['7', '8', '9', 'C'], ['*', '0', '#', 'D']];
function inoW2(q, s, lab) {
  if (q.k === 'lcd') { const rows = (s.l[0] || '                \n                ').split('\n'); return `<div class="inopt inolcd"><div class="lcdx" dir="ltr">${rows.map(r => `<div>${[...r.padEnd(16).slice(0, 16)].map(ch => `<i>${ch === ' ' ? '&nbsp;' : ch.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</i>`).join('')}</div>`).join('')}</div>${lab('I2C · SDA A4 · SCL A5')}</div>` }
  if (q.k === 'kp') { const ks = (s.inp.keys || []).filter(([t]) => t <= s.t && s.t - t < 300), on = ks.length ? ks[ks.length - 1][1] : ''; return `<div class="inopt inokp"><div class="kpx" dir="ltr">${KPL.flat().map(k => `<i class="${k === on ? 'on' : ''}">${k}</i>`).join('')}</div>${lab(q.lab || '4×4')}</div>` }
  if (q.k === 'stp') { const pos = s.p[pinN(q.pins[0])] || 0, a = pos / (q.spr || 2048) * 360; return `<div class="inopt"><svg viewBox="0 0 60 70"><circle cx="30" cy="34" r="22" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><circle cx="30" cy="34" r="16" fill="#f8fafc"/><g transform="rotate(${a} 30 34)"><rect x="27" y="14" width="6" height="22" rx="3" fill="#e11d48"/></g><circle cx="30" cy="34" r="4" fill="#0d1b2a"/><text x="30" y="68" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor">${pos} خطوة</text></svg>${lab(Math.round(a) + '°')}</div>` }
  if (q.k === 'mot' || q.k === 'dc') { const v = q.k === 'dc' ? (s.d[pinN(q.pin)] || 0) : motSp(q, p => s.d[p] || 0), ang = (s.t * v / 255 * .72) % 360;
    return `<div class="inopt"><svg viewBox="0 0 60 70">${q.fan ? `<g transform="rotate(${ang} 30 32)">${[0, 120, 240].map(k => `<ellipse cx="30" cy="17" rx="6" ry="13" fill="#38bdf8" stroke="#0369a1" transform="rotate(${k} 30 32)"/>`).join('')}</g><circle cx="30" cy="32" r="5" fill="#0d1b2a"/>` : `<rect x="8" y="22" width="30" height="22" rx="4" fill="#facc15" stroke="#a16207"/><rect x="38" y="30" width="6" height="6" fill="#94a3b8"/><g transform="rotate(${ang} 50 33)"><circle cx="50" cy="33" r="9" fill="#1f2937"/><rect x="48.5" y="24" width="3" height="18" fill="#94a3b8"/></g>`}<text x="30" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="${v < 0 ? '#e11d48' : 'currentColor'}">${v === 0 ? 'متوقف' : (v > 0 ? '▲ ' : '▼ ') + Math.abs(v)}</text></svg>${lab(q.k === 'dc' ? 'عبر الترانزستور · ' + pinS(pinN(q.pin)) : `EN ${q.pin} · IN ${q.pins.join(',')}`)}</div>` }
  if (q.k === 'tmp') { const v = Math.round(tlLin((s.inp.an || {})[q.pin], s.t)), c = (v * 5000 / 1024 - 500) / 10, h = Math.max(2, Math.min(40, (c + 10) / 60 * 40)); return `<div class="inopt"><svg viewBox="0 0 60 70"><rect x="24" y="6" width="12" height="44" rx="6" fill="#f8fafc" stroke="#475569" stroke-width="2"/><rect x="27" y="${48 - h}" width="6" height="${h}" fill="#ef4444"/><circle cx="30" cy="52" r="9" fill="#ef4444" stroke="#475569" stroke-width="2"/><text x="30" y="69" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor">${v} ≈ ${c.toFixed(1)}°</text></svg>${lab(q.pin)}</div>` }
  return '' }
/* --- حاسبة المحرّك الخطوي والحرارة والسرعة --- */
const qcAns = g => { const spr = g.spr || 2048;
  switch (g.k) { case 'deg2st': return g.ang / 360 * spr; case 'st2deg': return g.st / spr * 360; case 'len2st': return g.cm * 10 / (Math.PI * g.d) * spr;
    case 'sttime': return g.st / spr * 60 / g.rpm; case 'raw2c': return (g.raw * 5 / 1024 - .5) * 100; case 'c2raw': return (g.c / 100 + .5) * 1024 / 5;
    case 'mv2c': return (g.mv - 500) / 10; case 'pwm': return g.pct * 255 / 100; case 'pct': return g.v / 255 * 100; case 'raw2v': return g.raw * 5 / 1024; case 'ms': return g.n * g.ms / 1000; case 'ib': return (g.V - .7) / g.R * 1000; case 'rpm': return g.st / (g.spr || 2048) / (g.sec / 60); default: return 0 } };
const qcOk = (g, v) => { const a = qcAns(g); return Math.abs(v - a) <= (g.tol ?? Math.max(Math.abs(a) * .02, .5)) };
const QCU = { deg2st: 'خطوة', st2deg: 'درجة', len2st: 'خطوة', sttime: 'ثانية', raw2c: '°C', c2raw: '(قراءة)', mv2c: '°C', pwm: '(قيمة PWM)', pct: '%', raw2v: 'فولت', ms: 'ثانية', ib: 'mA', rpm: 'دورة/دقيقة' };
/* --- محاكي الجسر H (L293D) لسيارة بمحرّكين --- */
const lcdRows = (ps) => { const r = [[...' '.repeat(16)], [...' '.repeat(16)]]; ps.forEach(([c, y, t]) => { let x = +c; for (const ch of String(t)) { if (x < 16) r[+y][x] = ch; x++ } }); return r.map(a => a.join('')) };
const lcdHtml = (rows, ghost) => rows.map((r, y) => `<div>${[...r.padEnd(16).slice(0, 16)].map((ch, x) => `<i class="${ghost && ghost[y][x] !== ch ? 'df' : ''}">${ch === ' ' ? '&nbsp;' : ch.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</i>`).join('')}</div>`).join('');
const HBV = [0, 100, 180, 255];
const hbSp = (i1, i2, en) => i1 === i2 ? 0 : (i1 ? 1 : -1) * en;
Object.assign(R, {
  qcalc: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'احسب'}</h3><p>${b.q}</p><p class="rd qcq"></p>
    <svg class="ohs qcs" viewBox="0 0 520 170" role="img" aria-label="رسم توضيحي"></svg>
    <div class="kq qcin"></div><div class="cmd"><button class="pri go">✓ تحقّق</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  hb: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'قُد السيارة بالجسر H'}</h3><p>${b.q}</p><p class="rd hbq"></p>
    <div class="hbw"><svg class="hbs" viewBox="0 0 300 260" role="img" aria-label="السيارة من أعلى"></svg>
    <div class="hbc">${[['المحرّك الأيسر', 0, 'IN1', 'IN2', 'EN1 (~5)'], ['المحرّك الأيمن', 1, 'IN3', 'IN4', 'EN2 (~6)']].map(([n, m, a, z, e]) => `<div class="kq hbm"><b>${n}</b><span dir="ltr">${a}</span><select class="hbi" data-i="${m * 2}" aria-label="${a}"><option value="0">LOW</option><option value="1">HIGH</option></select><span dir="ltr">${z}</span><select class="hbi" data-i="${m * 2 + 1}" aria-label="${z}"><option value="0">LOW</option><option value="1">HIGH</option></select><span dir="ltr">${e}</span><select class="hbe" data-m="${m}" aria-label="${e}">${HBV.map(v => `<option value="${v}">${v}</option>`).join('')}</select></div>`).join('')}
    <p class="note">الجدول: IN1 = HIGH وIN2 = LOW ← أمام. IN1 = LOW وIN2 = HIGH ← خلف. الاثنان متساويان ← توقف. EN يحدّد السرعة (PWM).</p></div></div>
    <div class="cmd"><button class="pri go">▶ شغّل</button></div><ol class="pclog"></ol><div class="fb"></div></div>`,
  lcdd: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'صمّم شاشة LCD'}</h3><p>${b.q}</p><p class="rd lcq"></p>
    <div class="lcw"><div><small>المطلوب</small><div class="lcdx lct0" dir="ltr"></div></div><div><small>شاشتك</small><div class="lcdx lct1" dir="ltr"></div></div></div>
    <div class="lcin" dir="ltr"></div><div class="cmd"><button class="pri go">✓ تحقّق</button></div><div class="fb"></div></div>`,
  kpad: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'كيف تعرف اللوحة أي مفتاح ضُغط؟'}</h3><p>${b.q} <span class="note">اضغط أي مفتاح في الرسم لترى الصف والعمود اللذين يتصلان.</span></p><p class="rd kpq"></p>
    <svg class="kps" viewBox="0 0 380 300" role="img" aria-label="مصفوفة لوحة المفاتيح"></svg><div class="kq kpin"></div>
    <div class="cmd"><button class="pri go">✓ تحقّق</button></div><ol class="pclog"></ol><div class="fb"></div></div>`
});
Object.assign(B, {
  qcalc(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.qcs'), IN = el.querySelector('.qcin'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0;
    const draw = (g, v) => { if (!g) { S.innerHTML = ''; return } let h = '';
      if (g.k === 'ib') { const I = v === undefined ? null : v; h += `<rect x="20" y="50" width="110" height="70" rx="8" fill="#0f766e"/><text x="75" y="90" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Arduino ${g.V}V</text><path d="M130 85H190" stroke="#334155" stroke-width="4"/><rect x="190" y="72" width="70" height="26" rx="8" fill="#e7c9a0" stroke="#a16207"/><text x="225" y="64" text-anchor="middle" font-size="14" font-weight="800" fill="#92400e">${g.R} Ω</text><path d="M260 85H330" stroke="#334155" stroke-width="4"/><path d="M330 60a26 26 0 0 1 0 52z" fill="#1f2937"/><circle cx="345" cy="86" r="34" fill="none" stroke="#1f2937" stroke-width="3"/><text x="345" y="140" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">الترانزستور (0.7 V)</text><path d="M360 60V20H470M360 112V150H470" stroke="#334155" stroke-width="4"/><rect x="440" y="30" width="60" height="40" rx="6" fill="#facc15" stroke="#a16207"/><text x="470" y="55" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1b2a">M</text><text x="225" y="125" text-anchor="middle" font-size="15" font-weight="800" fill="#ea580c">I = ${I === null ? '?' : I + ' mA'}</text>` } else if (/st|deg|rpm/.test(g.k)) { const spr = g.spr || 2048, ang = g.k === 'deg2st' ? g.ang : g.k === 'st2deg' ? g.st / spr * 360 : g.k === 'len2st' ? (g.cm * 10 / (Math.PI * g.d)) * 360 : g.st / spr * 360, a = v === undefined ? 0 : g.k === 'deg2st' || g.k === 'len2st' ? v / spr * 360 : g.k === 'st2deg' ? v : ang;
        h += `<circle cx="110" cy="85" r="62" fill="#e2e8f0" stroke="#475569" stroke-width="3"/>${[...Array(16)].map((_, i) => `<line x1="110" y1="27" x2="110" y2="35" stroke="#64748b" stroke-width="2" transform="rotate(${i * 22.5} 110 85)"/>`).join('')}<g transform="rotate(${a % 360} 110 85)"><rect x="106" y="32" width="8" height="56" rx="4" fill="#e11d48"/></g><circle cx="110" cy="85" r="8" fill="#0d1b2a"/><rect x="200" y="40" width="120" height="70" rx="8" fill="#1d4ed8"/><text x="260" y="70" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">ULN2003</text><text x="260" y="92" text-anchor="middle" font-size="12" fill="#bfdbfe">28BYJ-48</text>`;
        if (g.k === 'len2st') h += `<rect x="360" y="14" width="140" height="10" rx="4" fill="#64748b"/><circle cx="380" cy="19" r="14" fill="#94a3b8" stroke="#334155" stroke-width="2"/><text x="380" y="50" text-anchor="middle" font-size="12" font-weight="700" fill="#334155">⌀ ${g.d} مم</text><rect x="400" y="24" width="90" height="${Math.min(120, 30 + g.cm)}" fill="#fde68a" stroke="#d97706"/><text x="445" y="${Math.min(150, 70 + g.cm / 2)}" text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">${g.cm} سم</text>`;
        h += `<text x="110" y="166" text-anchor="middle" font-size="13" font-weight="700" fill="#334155">دورة كاملة = ${spr} خطوة</text>` }
      else if (/c|mv|raw2v/.test(g.k)) { const c = g.k === 'c2raw' ? g.c : g.k === 'mv2c' ? (g.mv - 500) / 10 : (g.raw * 5 / 1024 - .5) * 100, hh = Math.max(4, Math.min(120, (c + 10) / 60 * 120));
        h += `<rect x="90" y="18" width="30" height="128" rx="15" fill="#f8fafc" stroke="#475569" stroke-width="3"/><rect x="98" y="${140 - hh}" width="14" height="${hh}" fill="#ef4444"/><circle cx="105" cy="150" r="16" fill="#ef4444" stroke="#475569" stroke-width="3"/>${[0, 10, 20, 30, 40].map(k => `<text x="80" y="${144 - (k + 10) / 60 * 120}" text-anchor="end" font-size="11" fill="#64748b">${k}°</text>`).join('')}
        <rect x="200" y="50" width="60" height="40" rx="4" fill="#1f2937"/><text x="230" y="76" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">TMP36</text><path d="M215 90v40M230 90v40M245 90v40" stroke="#94a3b8" stroke-width="3"/><text x="215" y="148" text-anchor="middle" font-size="10" fill="#334155">5V</text><text x="230" y="160" text-anchor="middle" font-size="10" fill="#334155">A0</text><text x="245" y="148" text-anchor="middle" font-size="10" fill="#334155">GND</text>
        <text x="390" y="60" text-anchor="middle" font-size="14" font-weight="700" fill="#334155" direction="ltr">V = raw × 5 / 1024</text><text x="390" y="92" text-anchor="middle" font-size="14" font-weight="700" fill="#334155" direction="ltr">°C = (V − 0.5) × 100</text>` }
      else { const p = g.k === 'pwm' ? g.pct : g.k === 'pct' ? g.v / 2.55 : 50; h += `<rect x="40" y="50" width="440" height="60" fill="#f8fafc" stroke="#cbd5e1"/>${[0, 1, 2, 3].map(i => `<path d="M${40 + i * 110} 105V55h${p / 100 * 110}V105" fill="#bfdbfe" stroke="#0b5fd6" stroke-width="3"/>`).join('')}<text x="260" y="140" text-anchor="middle" font-size="14" font-weight="700" fill="#334155">نسبة التشغيل ${Math.round(p)}% ← analogWrite من 0 إلى 255</text>` }
      S.innerHTML = h };
    const info = () => { const g = b.tasks[t]; el.querySelector('.qcq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>';
      IN.innerHTML = g ? `الجواب = <input class="qcv" type="number" inputmode="decimal" step="any" aria-label="الجواب"> ${g.u || QCU[g.k] || ''}` : ''; draw(g) };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; const x = IN.querySelector('.qcv'); if (!x.value || isNaN(+x.value)) { fb(F, false, 'اكتب رقمًا أولًا.'); return }
      const v = +x.value, ok = qcOk(g, v); draw(g, v); log.insertAdjacentHTML('beforeend', `<li>إجابتك ${v} ${ok ? '✓' : '✗'}</li>`);
      if (!ok) { fb(F, false, g.h || 'راجع الحساب خطوة خطوة.'); return }
      t++; setTimeout(info, 700); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'حسابك دقيق!'); star(b.id) } else fb(F, true, g.w || `صحيح! (${r2(qcAns(g))}) المهمة التالية.`) };
  },
  hb(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.hbs'), log = el.querySelector('.pclog'); let t = st.done[b.id] ? b.tasks.length : 0, raf = 0;
    const car = (x, y, a, L, Rr, trail) => `<rect x="0" y="0" width="300" height="260" fill="#f1f5f9"/>${trail || ''}<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-30" y="-40" width="60" height="80" rx="10" fill="#0b5fd6" stroke="#0d1b2a" stroke-width="2"/><rect x="-18" y="-30" width="36" height="22" rx="4" fill="#0f766e"/><rect x="-44" y="-4" width="12" height="30" rx="3" fill="#1f2937"/><rect x="32" y="-4" width="12" height="30" rx="3" fill="#1f2937"/><path d="M0 -52l-8 10h16z" fill="#ffc928"/>
      <text x="-38" y="44" text-anchor="middle" font-size="13" font-weight="800" fill="${L < 0 ? '#e11d48' : '#16a34a'}">${L ? (L > 0 ? '▲' : '▼') : '■'}</text><text x="38" y="44" text-anchor="middle" font-size="13" font-weight="800" fill="${Rr < 0 ? '#e11d48' : '#16a34a'}">${Rr ? (Rr > 0 ? '▲' : '▼') : '■'}</text></g>`;
    const get = () => { const i = [...el.querySelectorAll('.hbi')].map(s => +s.value), e = [...el.querySelectorAll('.hbe')].map(s => +s.value); return [hbSp(i[0], i[1], e[0]), hbSp(i[2], i[3], e[1])] };
    const info = () => { const g = b.tasks[t]; el.querySelector('.hbq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>'; S.innerHTML = car(150, 140, 0, 0, 0) };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    const nm = v => v === 0 ? 'متوقف' : (v > 0 ? 'أمام ' : 'خلف ') + Math.abs(v);
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; cancelAnimationFrame(raf); const [L, Rr] = get(); let x = 150, y = 140, a = 0, k = 0, tr = '';
      const step = () => { const vl = L / 255 * 1.6, vr = Rr / 255 * 1.6, v = (vl + vr) / 2, w = (vl - vr) / 60 * 57.3; a += w; x += v * Math.sin(a * Math.PI / 180); y -= v * Math.cos(a * Math.PI / 180); x = Math.max(40, Math.min(260, x)); y = Math.max(50, Math.min(210, y));
        if (k % 4 === 0) tr += `<circle cx="${x}" cy="${y}" r="2" fill="#94a3b8"/>`; S.innerHTML = car(x, y, a, L, Rr, tr); if (++k < 90 && el.isConnected) raf = requestAnimationFrame(step) };
      step(); if (!g) return;
      const ok = Math.sign(L) === Math.sign(g.L) && Math.sign(Rr) === Math.sign(g.R) && (!g.L || Math.abs(L) >= (g.min || 100)) && (!g.R || Math.abs(Rr) >= (g.min || 100)) && (!g.slow || (Math.abs(L) < 255 && Math.abs(Rr) < 255) || (!g.L && !g.R));
      log.insertAdjacentHTML('beforeend', `<li>الأيسر: ${nm(L)}، الأيمن: ${nm(Rr)} ${ok ? '✓' : '✗'}</li>`);
      if (!ok) { fb(F, false, g.h || (Math.sign(L) !== Math.sign(g.L) ? 'راجع المحرّك الأيسر: اتجاهه أو توقفه غير مطلوب.' : Math.sign(Rr) !== Math.sign(g.R) ? 'راجع المحرّك الأيمن: اتجاهه أو توقفه غير مطلوب.' : g.slow ? 'المطلوب سرعة أقل من القصوى. اختر EN أقل من 255.' : 'السرعة ضعيفة جدًا؛ المحرّك قد لا يتغلّب على الاحتكاك. اختر EN = 100 أو أكثر.')); return }
      t++; setTimeout(() => { if (el.isConnected) { el.querySelector('.hbq').innerHTML = b.tasks[t] ? `المهمة ${t + 1} من ${b.tasks.length}: ${b.tasks[t].s}` : '<b>أنجزت كل المهام!</b>' } }, 1500);
      if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'تقود المحرّكين كمهندس!'); star(b.id) } else fb(F, true, g.w || 'صحيح! المهمة التالية.') };
  },
  lcdd(el, b) {
    const F = el.querySelector('.fb'), IN = el.querySelector('.lcin'), T0 = el.querySelector('.lct0'), T1 = el.querySelector('.lct1'); let t = st.done[b.id] ? b.tasks.length : 0;
    const vals = () => [...IN.querySelectorAll('.lcl')].map(r => [r.querySelector('.lcc').value, r.querySelector('.lcr').value, r.querySelector('.lct').value]).filter(v => v[2] !== '');
    const tgt = g => g.tgt.map(r => r.padEnd(16).slice(0, 16));
    const upd = () => { const g = b.tasks[t]; if (!g) return; T1.innerHTML = lcdHtml(lcdRows(vals()), tgt(g)) };
    const info = () => { const g = b.tasks[t]; el.querySelector('.lcq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>';
      if (!g) { IN.innerHTML = ''; return } T0.innerHTML = lcdHtml(tgt(g));
      IN.innerHTML = Array.from({ length: g.n || 3 }, (_, i) => `<div class="lcl kq"><code>lcd.setCursor(</code><select class="lcc" data-i="${i}" aria-label="العمود">${[...Array(16)].map((_, k) => `<option>${k}</option>`).join('')}</select><code>,</code><select class="lcr" data-i="${i}" aria-label="السطر"><option>0</option><option>1</option></select><code>); lcd.print("</code><input class="lct" data-i="${i}" maxlength="16" aria-label="النص"><code>");</code></div>`).join('');
      IN.querySelectorAll('select,input').forEach(x => x.oninput = upd); upd() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; const got = lcdRows(vals()), want = tgt(g);
      if (got[0] === want[0] && got[1] === want[1]) { t++; info(); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'شاشتك مطابقة تمامًا!'); star(b.id) } else fb(F, true, g.w || 'مطابقة! المهمة التالية.'); return }
      const y = got[0] !== want[0] ? 0 : 1, x = [...want[y]].findIndex((ch, i) => got[y][i] !== ch); fb(F, false, `السطر ${y} (setCursor(..., ${y})) يختلف عند العمود ${x}. تذكّر: الأعمدة من 0 إلى 15، والسطر الأول رقمه 0. الخانات المختلفة ملوّنة بالأحمر.`) };
  },
  kpad(el, b) {
    const F = el.querySelector('.fb'), S = el.querySelector('.kps'), IN = el.querySelector('.kpin'), log = el.querySelector('.pclog'), rp = b.rp || [9, 8, 7, 6], cp = b.cp || [5, 4, 3, 2]; let t = st.done[b.id] ? b.tasks.length : 0, on = null;
    const draw = () => { let h = '<rect x="0" y="0" width="380" height="300" fill="#f8fafc"/>';
      KPL.forEach((row, r) => { const y = 50 + r * 58, hot = on && on[0] === r; h += `<line x1="30" y1="${y}" x2="290" y2="${y}" stroke="${hot ? '#e11d48' : '#94a3b8'}" stroke-width="${hot ? 5 : 3}"/><text x="330" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${hot ? '#e11d48' : '#334155'}" direction="ltr">R${r + 1} → ${rp[r]}</text>` });
      KPL[0].forEach((_, c) => { const x = 60 + c * 66, hot = on && on[1] === c; h += `<line x1="${x}" y1="20" x2="${x}" y2="260" stroke="${hot ? '#0b5fd6' : '#cbd5e1'}" stroke-width="${hot ? 5 : 3}"/><text x="${x}" y="285" text-anchor="middle" font-size="14" font-weight="800" fill="${hot ? '#0b5fd6' : '#334155'}" direction="ltr">C${c + 1} → ${cp[c]}</text>` });
      KPL.forEach((row, r) => row.forEach((k, c) => { const x = 60 + c * 66, y = 50 + r * 58, hot = on && on[0] === r && on[1] === c; h += `<g class="kpk" data-r="${r}" data-c="${c}" style="cursor:pointer"><rect x="${x - 22}" y="${y - 20}" width="44" height="40" rx="8" fill="${hot ? '#ffc928' : '#1f2937'}" opacity=".92"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="800" fill="${hot ? '#0d1b2a' : '#fff'}">${k}</text></g>` }));
      S.innerHTML = h };
    S.onclick = e => { const k = e.target.closest('.kpk'); if (!k) return; on = [+k.dataset.r, +k.dataset.c]; draw() };
    const info = () => { const g = b.tasks[t]; el.querySelector('.kpq').innerHTML = g ? `المهمة ${t + 1} من ${b.tasks.length}: ${g.s}` : '<b>أنجزت كل المهام!</b>';
      IN.innerHTML = !g ? '' : g.k === 'key' ? `المفتاح هو <select class="kpk2" aria-label="المفتاح"><option value="">اختر…</option>${KPL.flat().map(k => `<option>${k}</option>`).join('')}</select>` : `طرف الصف <select class="kpr" aria-label="طرف الصف"><option value="">اختر…</option>${rp.map(p => `<option>${p}</option>`).join('')}</select> وطرف العمود <select class="kpc" aria-label="طرف العمود"><option value="">اختر…</option>${cp.map(p => `<option>${p}</option>`).join('')}</select>`; draw() };
    info(); if (st.done[b.id]) fb(F, true, b.w || '');
    el.querySelector('.go').onclick = () => { const g = b.tasks[t]; if (!g) return; let ok;
      if (g.k === 'key') { const v = IN.querySelector('.kpk2').value; if (!v) { fb(F, false, 'اختر مفتاحًا.'); return } ok = v === KPL[g.r][g.c]; log.insertAdjacentHTML('beforeend', `<li>${v} ${ok ? '✓' : '✗'}</li>`) }
      else { const r = IN.querySelector('.kpr').value, c = IN.querySelector('.kpc').value; if (!r || !c) { fb(F, false, 'اختر الطرفين.'); return } const rr = KPL.findIndex(x => x.includes(g.key)), cc = KPL[rr].indexOf(g.key); ok = +r === rp[rr] && +c === cp[cc]; log.insertAdjacentHTML('beforeend', `<li>${g.key}: الصف ${r} والعمود ${c} ${ok ? '✓' : '✗'}</li>`) }
      if (!ok) { fb(F, false, g.h || 'اضغط المفتاح في الرسم وتتبّع الخط الأحمر (الصف) والخط الأزرق (العمود).'); return }
      t++; info(); if (t === b.tasks.length) { el.classList.add('done'); fb(F, true, b.w || 'فهمت سرّ المصفوفة!'); star(b.id) } else fb(F, true, 'صحيح! المهمة التالية.') };
  }
});

/* ===== الثالث المتوسط - الترم الأول: مفسّر بايثون مصغّر وعوالم المحاكاة ===== */
/* مفسّر شجري لجزء من بايثون 3 يكفي دروس هذا الترم، مع زمن افتراضي وأجهزة افتراضية:
   روبوت الشبكة، وروبوت SPIKE Prime في ساحة، وmBot وArduino عبر المنفذ التسلسلي، والفارز، وmatplotlib */
class PyErr extends Error { constructor(type, msg, line) { super(msg); this.type = type; this.line = line } }
class PyStop extends Error {}
class PyF { constructor(v) { this.v = v } }
class PyTup { constructor(a) { this.a = a } }
class PyBytes { constructor(s) { this.s = s } }
class PyRange { constructor(a, b, s) { this.a = a; this.b = b; this.s = s } }
class PyDict { constructor() { this.m = new Map() } }
class PyFn { constructor(o) { Object.assign(this, o) } }
class PyCoro { constructor(f, sc) { this.f = f; this.sc = sc } }
class PyAw { constructor(run, n) { this.run = run; this.n = n } }
class PyMod { constructor(n, a) { this.n = n; this.a = a } }
class PyType { constructor(n, f) { this.n = n; this.f = f } }
class PyObj { constructor(cls, a) { this.cls = cls; this.a = a } }
class PyCls { constructor(n, base, d) { this.n = n; this.base = base; this.d = d } }
const clsGet = (c, n) => { for (let k = c; k instanceof PyCls; k = k.base) if (k.d.has(n)) return k.d.get(n); return undefined };
const clsChain = c => { const o = []; let k = c; while (k instanceof PyCls) { o.push(k.n); k = k.base } if (k instanceof PyType) o.push(k.n); return o };
const PYCTL = { brk: { k: 'brk' }, cnt: { k: 'cnt' } };
class PyRet { constructor(v) { this.v = v } }
const PYOPS = ['**=', '//=', '->', '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '[', ']', '{', '}', ',', ':', '.', ';', '@', '&', '|', '^', '~'];
const PYKW = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);

/* ---------- المحلّل اللفظي ---------- */
function pyTok(src) {
  src = src.replace(/\r\n?/g, '\n').replace(/\t/g, '    ') + '\n';
  const T = [], ind = [0]; let i = 0, L = 1, bol = true, dep = 0;
  const E = (m, l = L) => { throw new PyErr('SyntaxError', m, l) };
  while (i < src.length) {
    if (bol && dep === 0) { let w = 0; while (src[i] === ' ') { w++; i++ }
      if (src[i] === '\n' || src[i] === '#') { while (src[i] !== '\n') i++; i++; L++; continue }
      if (w > ind[ind.length - 1]) { if (T.length && T[T.length - 1].t !== 'NL') E('مسافة غير متوقعة'); if (!T.length || T[T.length - 2] && !(T[T.length - 2].t === 'OP' && T[T.length - 2].v === ':')) throw new PyErr('IndentationError', 'هذا السطر مُزاح إلى الداخل بلا سبب. الإزاحة تأتي فقط بعد سطر ينتهي بنقطتين : مثل if أو for أو def.', L); ind.push(w); T.push({ t: 'IND', l: L }) }
      else if (w < ind[ind.length - 1]) { while (w < ind[ind.length - 1]) { ind.pop(); T.push({ t: 'DED', l: L }) } if (w !== ind[ind.length - 1]) throw new PyErr('IndentationError', 'الإزاحة في أول هذا السطر لا تطابق الأسطر التي قبله. اجعل أسطر الكتلة الواحدة بالمسافة نفسها (4 مسافات).', L) }
      else if (T.length && T[T.length - 2] && T[T.length - 2].t === 'OP' && T[T.length - 2].v === ':' && T[T.length - 1].t === 'NL') throw new PyErr('IndentationError', 'بعد السطر الذي ينتهي بنقطتين : يجب أن يأتي سطر مُزاح إلى الداخل بأربع مسافات.', L);
      bol = false; continue }
    const c = src[i];
    if (c === '\n') { if (dep === 0) { if (T.length && T[T.length - 1].t !== 'NL') T.push({ t: 'NL', l: L }); bol = true } i++; L++; continue }
    if (c === ' ') { i++; continue }
    if (c === '#') { while (src[i] !== '\n') i++; continue }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; L++; continue }
    const rest = src.slice(i, i + 4);
    let m = /^([fFbBrR]{1,2})?(['"])/.exec(src.slice(i, i + 3));
    if (m && (!m[1] || /^(f|b|r|rb|br|fr|rf)$/i.test(m[1]))) {
      const pre = (m[1] || '').toLowerCase(), q = m[2]; i += (m[1] || '').length; const tri = src.slice(i, i + 3) === q.repeat(3); i += tri ? 3 : 1; let s = '', L0 = L;
      for (;;) { if (i >= src.length) E('نص لم يُغلق: علامة التنصيص التي فتحت النص لا تقابلها علامة تغلقه.', L0);
        const ch = src[i];
        if (!tri && ch === '\n') E('نص لم يُغلق في السطر نفسه: أضف علامة التنصيص ' + q + ' في نهاية النص.', L0);
        if (tri ? src.slice(i, i + 3) === q.repeat(3) : ch === q) { i += tri ? 3 : 1; break }
        if (ch === '\\' && !pre.includes('r')) { const n = src[i + 1]; i += 2; s += n === 'n' ? '\n' : n === 't' ? '\t' : n === '\\' ? '\\' : n === "'" ? "'" : n === '"' ? '"' : n === '0' ? '\0' : n === '\n' ? '' : n === 'r' ? '\r' : '\\' + n; if (n === '\n') L++; continue }
        if (ch === '\n') L++; s += ch; i++ }
      T.push({ t: pre.includes('f') ? 'FSTR' : pre.includes('b') ? 'BYTES' : 'STR', v: s, l: L0 }); continue }
    if (/[“”«»]/.test(c)) E('استعملت علامة تنصيص غير مقبولة (' + c + '). في بايثون استعمل علامة التنصيص الإنجليزية " أو \'.');
    if (/[،؛٫]/.test(c)) E('استعملت فاصلة عربية (' + c + '). بدّل لوحة المفاتيح إلى الإنجليزية واكتب , أو ; .');
    if (/[٠-٩]/.test(c)) E('الأرقام العربية (٠-٩) لا تُقبل في الكود. اكتب الأرقام 0-9.');
    m = /^(\d[\d_]*\.?[\d_]*([eE][+-]?\d+)?|\.\d+([eE][+-]?\d+)?)/.exec(src.slice(i, i + 40));
    if (m) { const s = m[0].replace(/_/g, ''); T.push({ t: 'NUM', v: /[.eE]/.test(s) ? new PyF(parseFloat(s)) : parseInt(s, 10), l: L }); i += m[0].length; continue }
    m = /^[A-Za-z_\u0621-\u064A][\w\u0621-\u064A]*/.exec(src.slice(i, i + 80));
    if (m) { T.push({ t: PYKW.has(m[0]) ? 'KW' : 'NAME', v: m[0], l: L }); i += m[0].length; continue }
    const op = PYOPS.find(o => src.startsWith(o, i));
    if (!op) { if (c === '!') E('العلامة ! وحدها ليست في بايثون. للنفي استعمل not، ولعدم المساواة استعمل !=.'); E('رمز غير مفهوم: ' + c) }
    if ('([{'.includes(op)) dep++; if (')]}'.includes(op)) dep = Math.max(0, dep - 1);
    T.push({ t: 'OP', v: op, l: L }); i += op.length }
  if (dep > 0) E('قوس لم يُغلق: عدد الأقواس المفتوحة ( [ { أكثر من المغلقة.', L - 1);
  if (T.length && T[T.length - 1].t !== 'NL') T.push({ t: 'NL', l: L });
  while (ind.length > 1) { ind.pop(); T.push({ t: 'DED', l: L }) }
  T.push({ t: 'EOF', l: L }); return T }

/* ---------- المحلّل النحوي ---------- */
function pyParse(src) {
  const T = pyTok(src); let p = 0;
  const pk = (o = 0) => T[p + o], nx = () => T[p++];
  const is = (t, v) => { const k = T[p]; return k.t === t && (v === undefined || k.v === v) };
  const isOp = v => is('OP', v), isKw = v => is('KW', v);
  const E = (m, l) => { throw new PyErr('SyntaxError', m, l || T[p].l) };
  const desc = k => k.t === 'NL' ? 'نهاية السطر' : k.t === 'EOF' ? 'نهاية البرنامج' : k.t === 'IND' ? 'إزاحة' : k.t === 'DED' ? 'نهاية الإزاحة' : '«' + (k.t === 'STR' ? '"' + k.v + '"' : k.v instanceof PyF ? k.v.v : k.v) + '»';
  const eat = (v, m) => { if (isOp(v)) return nx(); E(m || `كنت أتوقع «${v}» لكن وجدت ${desc(T[p])}.`) };
  const colon = (what) => { if (isOp(':')) return nx(); if (isOp('=') && what === 'if') E('في الشرط استعمل == للمقارنة. العلامة = وحدها للتخزين في متغير.'); E(`نسيت النقطتين : في نهاية سطر ${what}.`) };
  function block() { if (!is('NL')) { const ss = [simple1()]; while (isOp(';')) { nx(); if (is('NL') || is('EOF')) break; ss.push(simple1()) } if (is('NL')) nx(); else if (!is('EOF') && !is('DED')) E(`لم أفهم ${desc(T[p])} في هذا الموضع.`); return ss } nx(); if (!is('IND')) throw new PyErr('IndentationError', 'بعد السطر الذي ينتهي بنقطتين : يجب أن تُزاح الأسطر التالية إلى الداخل (4 مسافات).', T[p].l); nx(); const b = []; while (!is('DED') && !is('EOF')) b.push(...stmt()); if (is('DED')) nx(); return b }
  function stmt() { const k = pk(), l = k.l;
    if (k.t === 'IND') throw new PyErr('IndentationError', 'هذا السطر مُزاح إلى الداخل بلا سبب.', l);
    if (k.t === 'KW') {
      if (k.v === 'if') { nx(); const c = expr(); colon('if'); const b = block(); const n = { k: 'if', l, c, b, e: null }; let cur = n;
        while (isKw('elif')) { const l2 = nx().l; const c2 = expr(); colon('elif'); const b2 = block(); const m = { k: 'if', l: l2, c: c2, b: b2, e: null }; cur.e = [m]; cur = m }
        if (isKw('else')) { nx(); if (isKw('if')) E('في بايثون نكتب elif بدل else if.'); colon('else'); cur.e = block() } return [n] }
      if (k.v === 'else' || k.v === 'elif') E(`«${k.v}» بلا if قبلها، أو أن إزاحتها لا تساوي إزاحة if التي تتبعها.`);
      if (k.v === 'while') { nx(); const c = expr(); colon('while'); return [{ k: 'while', l, c, b: block() }] }
      if (k.v === 'for') { nx(); const tg = targets(); if (!isKw('in')) E('في حلقة for نكتب: for اسم in مجموعة:'); nx(); const it = exprList(); colon('for'); return [{ k: 'for', l, tg, it, b: block() }] }
      if (k.v === 'def' || (k.v === 'async' && pk(1).v === 'def')) { const as = k.v === 'async'; if (as) nx(); nx(); if (!is('NAME')) E('بعد def يأتي اسم الدالة.'); const n = nx().v; eat('(', 'بعد اسم الدالة نكتب أقواسًا ( ) فيها المعاملات.'); const ps = []; let star = null;
        while (!isOp(')')) { if (isOp('*')) { nx(); star = nx().v } else { if (!is('NAME')) E('اسم المعامل غير صحيح.'); const pn = nx().v; let d = null; if (isOp('=')) { nx(); d = expr() } ps.push([pn, d]) } if (!isOp(')')) eat(',') }
        nx(); if (isOp('->')) { nx(); expr() } colon('def'); return [{ k: 'def', l, n, ps, star, as, b: block() }] }
      if (k.v === 'try') { nx(); colon('try'); const b = block(), hs = []; let fin = null;
        while (isKw('except')) { nx(); let ty = null, nm = null; if (!isOp(':')) { ty = expr(); if (isKw('as')) { nx(); nm = nx().v } } colon('except'); hs.push({ ty, nm, b: block() }) }
        if (isKw('else')) { nx(); colon('else'); hs.els = block() }
        if (isKw('finally')) { nx(); colon('finally'); fin = block() } if (!hs.length && !fin) E('بعد try يجب أن يأتي except.'); return [{ k: 'try', l, b, hs, els: hs.els, fin }] }
      if (k.v === 'with') { nx(); const e = expr(); let nm = null; if (isKw('as')) { nx(); nm = targets() } colon('with'); return [{ k: 'with', l, e, nm, b: block() }] }
      if (k.v === 'class') { nx(); if (!is('NAME')) E('بعد class يأتي اسم الصنف، مثل: class Robot:'); const n = nx().v; let base = null; if (isOp('(')) { nx(); if (!isOp(')')) base = expr(); eat(')', 'قوس ) لم يُغلق بعد اسم الصنف الأب.') } colon('class'); return [{ k: 'class', l, n, base, b: block() }] }
    }
    const s = [simple()]; while (isOp(';')) { nx(); if (is('NL')) break; s.push(simple1()) } if (s.length > 1 && is('NL')) nx(); return s }
  function simple() { const s = simple1(); if (isOp(';')) return s; if (!is('NL') && !is('EOF')) { const k = pk(); if (k.t === 'STR' || k.t === 'NAME' || k.t === 'NUM') E(`يوجد شيء زائد في السطر: ${desc(k)}. هل نسيت فاصلة , أو علامة + أو قوسًا؟`); E(`لم أفهم ${desc(k)} في هذا الموضع.`) } if (is('NL')) nx(); return s }
  function simple1() { const k = pk(), l = k.l;
    if (k.t === 'KW') {
      if (k.v === 'pass') { nx(); return { k: 'pass', l } }
      if (k.v === 'break') { nx(); return { k: 'break', l } }
      if (k.v === 'continue') { nx(); return { k: 'cont', l } }
      if (k.v === 'return') { nx(); return { k: 'ret', l, e: is('NL') || isOp(';') ? null : exprList() } }
      if (k.v === 'global' || k.v === 'nonlocal') { nx(); const ns = [nx().v]; while (isOp(',')) { nx(); ns.push(nx().v) } return { k: 'glob', l, ns } }
      if (k.v === 'import') { nx(); const ms = []; do { if (ms.length) nx(); let n = nx().v; while (isOp('.')) { nx(); n += '.' + nx().v } let as = null; if (isKw('as')) { nx(); as = nx().v } ms.push([n, as]) } while (isOp(',')); return { k: 'imp', l, ms } }
      if (k.v === 'from') { nx(); let n = nx().v; while (isOp('.')) { nx(); n += '.' + nx().v } if (!isKw('import')) E('الصيغة: from الوحدة import الاسم'); nx(); const ns = []; if (isOp('*')) { nx(); ns.push(['*']) } else { const par = isOp('('); if (par) nx(); do { if (ns.length) nx(); if (is('NL') && par) nx(); const a = nx().v; let as = null; if (isKw('as')) { nx(); as = nx().v } ns.push([a, as]) } while (isOp(',')); if (par) eat(')') } return { k: 'from', l, n, ns } }
      if (k.v === 'del') { nx(); return { k: 'del', l, t: expr() } }
      if (k.v === 'assert') { nx(); const c = expr(); let m = null; if (isOp(',')) { nx(); m = expr() } return { k: 'assert', l, c, m } }
      if (k.v === 'raise') { nx(); return { k: 'raise', l, e: is('NL') ? null : expr() } }
    }
    if (k.t === 'NAME' && k.v === 'print' && (pk(1).t === 'STR' || pk(1).t === 'NAME' || pk(1).t === 'NUM')) E('في بايثون 3 نضع ما نطبعه بين قوسين: print("...")');
    const e = exprList();
    if (isOp('=')) { const ts = [e]; let v; while (isOp('=')) { nx(); v = exprList(); ts.push(v) } v = ts.pop(); ts.forEach(chkTarget); return { k: 'asg', l, ts, v } }
    const ao = ['+=', '-=', '*=', '/=', '//=', '%=', '**='].find(isOp);
    if (ao) { nx(); chkTarget(e); return { k: 'aug', l, t: e, op: ao.slice(0, -1), v: exprList() } }
    if (isOp(':')) { if (e.k === 'name' && ['if', 'while', 'for', 'else', 'elif', 'def'].includes(e.n.toLowerCase())) E(`الكلمة «${e.n}» تُكتب بحروف صغيرة: ${e.n.toLowerCase()}`); nx(); expr(); if (isOp('=')) { nx(); return { k: 'asg', l, ts: [e], v: exprList() } } return { k: 'pass', l } }
    return { k: 'expr', l, e } }
  function chkTarget(e) { if (e.k === 'name' || e.k === 'attr' || e.k === 'sub') return; if (e.k === 'tup' || e.k === 'list') { e.a.forEach(chkTarget); return } if (e.k === 'cmp') E('في الشرط استعمل == للمقارنة، وفي التخزين ضع اسم المتغير وحده على اليسار.'); if (e.k === 'call') E('لا يمكن التخزين في استدعاء دالة. اسم المتغير يكون على يسار = والقيمة على يمينها.'); E('الجانب الأيسر من = يجب أن يكون اسم متغير. هل كتبت المعادلة بالعكس؟ مثال صحيح: x = 5') }
  function targets() { const a = [prim()]; while (isOp(',')) { nx(); a.push(prim()) } return a.length > 1 ? { k: 'tup', a } : a[0] }
  function exprList() { const l = pk().l; const e = expr(); if (!isOp(',')) return e; const a = [e]; while (isOp(',')) { nx(); if (is('NL') || isOp('=') || isOp(')')) break; a.push(expr()) } return { k: 'tup', l, a } }
  function expr() { const l = pk().l;
    if (isKw('lambda')) { nx(); const ps = []; while (!isOp(':')) { ps.push([nx().v, null]); if (isOp(',')) nx() } nx(); const b = expr(); return { k: 'lam', l, ps, b } }
    const e = orE(); if (isKw('if') ) { nx(); const c = orE(); if (!isKw('else')) E('الصيغة: قيمة1 if شرط else قيمة2'); nx(); return { k: 'ifx', l, c, a: e, b: expr() } } return e }
  function orE() { let a = andE(); while (isKw('or')) { const l = nx().l; a = { k: 'or', l, a, b: andE() } } return a }
  function andE() { let a = notE(); while (isKw('and')) { const l = nx().l; a = { k: 'and', l, a, b: notE() } } return a }
  function notE() { if (isKw('not')) { const l = nx().l; return { k: 'not', l, a: notE() } } return cmpE() }
  function cmpE() { const l = pk().l; const a = arith(); const ops = [], vs = [a];
    for (;;) { let o = null; if (['==', '!=', '<', '>', '<=', '>='].some(isOp)) o = nx().v; else if (isKw('in')) { nx(); o = 'in' } else if (isKw('not') && pk(1).v === 'in') { nx(); nx(); o = 'not in' } else if (isKw('is')) { nx(); if (isKw('not')) { nx(); o = 'is not' } else o = 'is' } else if (isOp('=') && ops.length === 0 && false) {} if (!o) break; ops.push(o); vs.push(arith()) }
    return ops.length ? { k: 'cmp', l, ops, vs } : a }
  function arith() { let a = term(); while (isOp('+') || isOp('-')) { const t = nx(); a = { k: 'bin', l: t.l, op: t.v, a, b: term() } } return a }
  function term() { let a = unary(); while (['*', '/', '//', '%', '@'].some(isOp)) { const t = nx(); a = { k: 'bin', l: t.l, op: t.v, a, b: unary() } } return a }
  function unary() { if (isOp('-') || isOp('+')) { const t = nx(); return { k: 'neg', l: t.l, op: t.v, a: unary() } } return power() }
  function power() { const a = awaitE(); if (isOp('**')) { const t = nx(); return { k: 'bin', l: t.l, op: '**', a, b: unary() } } return a }
  function awaitE() { if (isKw('await')) { const l = nx().l; return { k: 'await', l, a: prim() } } return prim() }
  function prim() { let e = atom();
    for (;;) { const l = pk().l;
      if (isOp('(')) { nx(); const a = [], kw = []; while (!isOp(')')) { if (is('NAME') && pk(1).t === 'OP' && pk(1).v === '=') { const n = nx().v; nx(); kw.push([n, expr()]) } else if (isOp('*')) { nx(); a.push({ k: 'star', a: expr() }) } else { if (kw.length) E('المعاملات بالاسم (مثل velocity=500) تأتي بعد المعاملات العادية.'); const x = expr(); if (isKw('for')) { a.push(comp(x, ')', l)); break } a.push(x) } if (!isOp(')')) { if (!isOp(',')) E(`بين المعاملات داخل القوسين نضع فاصلة , . وجدت ${desc(pk())}.`); nx() } } eat(')'); e = { k: 'call', l, f: e, a, kw } }
      else if (isOp('[')) { nx(); const s = slice(); eat(']', 'قوس مربع ] لم يُغلق.'); e = { k: 'sub', l, o: e, i: s } }
      else if (isOp('.')) { nx(); if (!is('NAME') && !is('KW')) E('بعد النقطة يأتي اسم.'); e = { k: 'attr', l, o: e, n: nx().v } }
      else break }
    return e }
  function slice() { const l = pk().l; let a = null, b = null, c = null; if (!isOp(':')) a = exprList(); if (!isOp(':')) return a; nx(); if (!isOp(']') && !isOp(':')) b = expr(); if (isOp(':')) { nx(); if (!isOp(']')) c = expr() } return { k: 'slc', l, a, b, c } }
  function comp(x, close, l) { const fs = []; while (isKw('for')) { nx(); const tg = targets(); if (!isKw('in')) E('in'); nx(); const it = orE(); const cs = []; while (isKw('if')) { nx(); cs.push(orE()) } fs.push({ tg, it, cs }) } return { k: 'comp', l, x, fs } }
  function atom() { const k = pk(), l = k.l;
    if (k.t === 'NUM') { nx(); return { k: 'const', l, v: k.v } }
    if (k.t === 'STR' || k.t === 'FSTR') { const parts = []; while (is('STR') || is('FSTR')) { const t = nx(); parts.push(t.t === 'FSTR' ? fstr(t.v, t.l) : { k: 'const', l, v: t.v }) } return parts.length === 1 ? parts[0] : { k: 'join', l, a: parts } }
    if (k.t === 'BYTES') { nx(); return { k: 'const', l, v: new PyBytes(k.v) } }
    if (k.t === 'NAME') { nx(); return { k: 'name', l, n: k.v } }
    if (k.t === 'KW') { if (k.v === 'True' || k.v === 'False') { nx(); return { k: 'const', l, v: k.v === 'True' } } if (k.v === 'None') { nx(); return { k: 'const', l, v: null } }
      E(`الكلمة «${k.v}» محجوزة في بايثون ولا تأتي هنا${['if', 'for', 'while', 'def', 'else', 'elif'].includes(k.v) ? '. هل نسيت إغلاق قوس في السطر السابق، أو وضعت هذه الكلمة في وسط السطر؟' : '.'}`) }
    if (k.t === 'OP') {
      if (k.v === '(') { nx(); if (isOp(')')) { nx(); return { k: 'tup', l, a: [] } } const e = expr(); if (isKw('for')) { const c = comp(e, ')', l); eat(')'); c.gen = 1; return c } if (isOp(',')) { const a = [e]; while (isOp(',')) { nx(); if (isOp(')')) break; a.push(expr()) } eat(')'); return { k: 'tup', l, a } } eat(')', 'قوس ) لم يُغلق.'); return e }
      if (k.v === '[') { nx(); const a = []; while (!isOp(']')) { if (is('NL')) E('قوس مربع ] لم يُغلق.'); const x = expr(); if (isKw('for')) { const c = comp(x, ']', l); eat(']'); return c } a.push(x); if (!isOp(']')) eat(',', 'بين عناصر القائمة نضع فاصلة , .') } nx(); return { k: 'list', l, a } }
      if (k.v === '{') { nx(); const ks = [], vs = []; let set = false; while (!isOp('}')) { const a = expr(); if (isOp(':')) { nx(); ks.push(a); const vv = expr(); if (isKw('for') && ks.length === 1) { const cc = comp(vv, '}', l); cc.kx = a; eat('}'); return cc } vs.push(vv) } else { set = true; ks.push(a) } if (!isOp('}')) eat(',') } nx(); if (set) E('المجموعات set خارج منهج هذا الترم. استعمل قائمة [ ].'); return { k: 'dict', l, ks, vs } }
    }
    if (k.t === 'NL' || k.t === 'EOF') E('السطر انتهى قبل أن تكتمل الجملة. هل نسيت قيمة بعد علامة، أو قوسًا؟', k.l);
    E(`لم أفهم ${desc(k)} في هذا الموضع.`) }
  function fstr(s, l) { const parts = []; let i = 0, lit = '';
    while (i < s.length) { const c = s[i];
      if (c === '{' && s[i + 1] === '{') { lit += '{'; i += 2; continue } if (c === '}' && s[i + 1] === '}') { lit += '}'; i += 2; continue }
      if (c === '{') { if (lit) parts.push({ k: 'const', l, v: lit }); lit = ''; let d = 1, j = i + 1, q = null; while (j < s.length && d) { const ch = s[j]; if (q) { if (ch === q) q = null } else if (ch === '"' || ch === "'") q = ch; else if (ch === '{' || ch === '[' || ch === '(') d++; else if (ch === '}' || ch === ']' || ch === ')') d--; if (d) j++ }
        if (d) throw new PyErr('SyntaxError', 'في النص f"..." قوس { لم يُغلق بـ }.', l); let inner = s.slice(i + 1, j), spec = '', bd = 0, qq = null;
        for (let x = 0; x < inner.length; x++) { const ch = inner[x]; if (qq) { if (ch === qq) qq = null; continue } if (ch === '"' || ch === "'") qq = ch; else if ('([{'.includes(ch)) bd++; else if (')]}'.includes(ch)) bd--; else if (ch === ':' && bd === 0) { spec = inner.slice(x + 1); inner = inner.slice(0, x); break } else if (ch === '!' && bd === 0 && inner[x + 1] !== '=') { inner = inner.slice(0, x); break } }
        let eq = false; if (/=\s*$/.test(inner) && !/[=!<>]=\s*$/.test(inner)) { eq = inner; inner = inner.replace(/=\s*$/, '') }
        if (!inner.trim()) throw new PyErr('SyntaxError', 'في النص f"..." القوسان { } فارغان. ضع داخلهما اسم متغير.', l);
        const sub = pyParse(inner.trim()); const ex = sub[0] && sub[0].k === 'expr' ? sub[0].e : null; if (!ex) throw new PyErr('SyntaxError', 'ما داخل { } في f"..." يجب أن يكون قيمة.', l); fixL(ex, l);
        if (eq) parts.push({ k: 'const', l, v: eq }); parts.push({ k: 'fmt', l, e: ex, spec, rep: !!eq && !spec }); i = j + 1; continue }
      if (c === '}') throw new PyErr('SyntaxError', 'في النص f"..." يوجد } بلا { قبلها.', l);
      lit += c; i++ }
    if (lit) parts.push({ k: 'const', l, v: lit }); return { k: 'join', l, a: parts } }
  function fixL(n, l) { if (n && typeof n === 'object') { if (n.k) n.l = l; for (const v of Object.values(n)) if (v && typeof v === 'object') fixL(v, l) } }
  const prog = []; while (!is('EOF')) { if (is('NL')) { nx(); continue } if (is('DED')) { nx(); continue } prog.push(...stmt()) } return prog }

/* ---------- القيم والعمليات ---------- */
const pyIsN = x => typeof x === 'number' || typeof x === 'boolean' || x instanceof PyF;
const pyN = x => x instanceof PyF ? x.v : typeof x === 'boolean' ? +x : x;
const pyFl = (v) => new PyF(v);
const pyTN = x => x === null ? 'NoneType' : typeof x === 'boolean' ? 'bool' : typeof x === 'number' ? 'int' : x instanceof PyF ? 'float' : typeof x === 'string' ? 'str' : Array.isArray(x) ? 'list' : x instanceof PyTup ? 'tuple' : x instanceof PyDict ? 'dict' : x instanceof PyBytes ? 'bytes' : x instanceof PyRange ? 'range' : x instanceof PyFn || typeof x === 'function' ? 'function' : x instanceof PyMod ? 'module' : x instanceof PyType || x instanceof PyCls ? 'type' : x instanceof PyObj ? x.cls : x instanceof PyCoro ? 'coroutine' : 'object';
const PYTA = { int: 'عدد صحيح int', float: 'عدد عشري float', str: 'نص str', bool: 'قيمة منطقية bool', list: 'قائمة list', tuple: 'صف tuple', dict: 'قاموس dict', NoneType: 'None', bytes: 'بايتات bytes', function: 'دالة', module: 'وحدة', coroutine: 'دالة async', range: 'range' };
const pyTA = x => PYTA[pyTN(x)] || pyTN(x);
function pyFloatStr(v) { if (Number.isNaN(v)) return 'nan'; if (!isFinite(v)) return v > 0 ? 'inf' : '-inf'; if (Number.isInteger(v) && Math.abs(v) < 1e16) return v.toFixed(1); let s = String(v); if (/e/.test(s)) { s = s.replace(/e([+-])(\d)$/, 'e$10$2') } return s }
function pyStr(x) { return typeof x === 'string' ? x : x instanceof PyObj && x.str ? x.str() : pyRepr(x) }
function pyRepr(x, d = 0) {
  if (d > 20) return '...';
  if (x === null || x === undefined) return 'None'; if (x === true) return 'True'; if (x === false) return 'False';
  if (typeof x === 'number') return String(x); if (x instanceof PyF) return pyFloatStr(x.v);
  if (typeof x === 'string') { const q = x.includes("'") && !x.includes('"') ? '"' : "'"; return q + x.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(new RegExp(q, 'g'), '\\' + q) + q }
  if (Array.isArray(x)) return '[' + x.map(v => pyRepr(v, d + 1)).join(', ') + ']';
  if (x instanceof PyTup) return '(' + x.a.map(v => pyRepr(v, d + 1)).join(', ') + (x.a.length === 1 ? ',' : '') + ')';
  if (x instanceof PyDict) return '{' + [...x.m.values()].map(([k, v]) => pyRepr(k, d + 1) + ': ' + pyRepr(v, d + 1)).join(', ') + '}';
  if (x instanceof PyBytes) return "b'" + [...x.s].map(c => c === '\n' ? '\\n' : c === '\r' ? '\\r' : c.charCodeAt(0) > 126 || c.charCodeAt(0) < 32 ? '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0') : c).join('') + "'";
  if (x instanceof PyRange) return `range(${x.a}, ${x.b}${x.s !== 1 ? ', ' + x.s : ''})`;
  if (x instanceof PyFn) return `<function ${x.n}>`; if (typeof x === 'function') return `<built-in function ${x.pn || 'f'}>`;
  if (x instanceof PyMod) return `<module '${x.n}'>`; if (x instanceof PyType) return `<class '${x.n}'>`; if (x instanceof PyCoro) return `<coroutine object ${x.f.n}>`;
  if (x instanceof PyCls) return `<class '${x.n}'>`; if (x instanceof PyObj) return x.rep ? x.rep() : x.uc ? `<${x.uc.n} object>` : x.a.__repr ? x.a.__repr() : `<${x.cls} object>`; if (x instanceof PyAw) return `<awaitable ${x.n}>`;
  return String(x) }
const pyKey = x => { if (pyIsN(x)) return 'n' + pyN(x); if (typeof x === 'string') return 's' + x; if (x === null) return 'N'; if (x instanceof PyTup) return 't(' + x.a.map(pyKey).join(',') + ')'; if (x instanceof PyBytes) return 'b' + x.s; if (Array.isArray(x)) throw new PyErr('TypeError', 'لا يمكن استعمال قائمة مفتاحًا في القاموس.'); return 'o' + pyRepr(x) };
const dGet = (d, k) => { const e = d.m.get(pyKey(k)); return e ? e[1] : undefined };
const dSet = (d, k, v) => { const kk = pyKey(k), e = d.m.get(kk); if (e) e[1] = v; else d.m.set(kk, [k, v]) };
const pyDictOf = o => { const d = new PyDict(); for (const [k, v] of Object.entries(o)) dSet(d, k, v); return d };
function pyTruth(x) { if (x === null || x === false || x === undefined) return false; if (x === true) return true; if (typeof x === 'number') return x !== 0; if (x instanceof PyF) return x.v !== 0; if (typeof x === 'string') return x.length > 0; if (Array.isArray(x)) return x.length > 0; if (x instanceof PyTup) return x.a.length > 0; if (x instanceof PyDict) return x.m.size > 0; if (x instanceof PyBytes) return x.s.length > 0; if (x instanceof PyRange) return pyRangeLen(x) > 0; return true }
const pyRangeLen = r => Math.max(0, Math.ceil((r.b - r.a) / r.s));
function pyEq(a, b) { if (pyIsN(a) && pyIsN(b)) return pyN(a) === pyN(b); if (typeof a === 'string' || typeof b === 'string') return a === b; if (a === null || b === null) return a === b;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => pyEq(v, b[i]));
  if (a instanceof PyTup && b instanceof PyTup) return a.a.length === b.a.length && a.a.every((v, i) => pyEq(v, b.a[i]));
  if (a instanceof PyDict && b instanceof PyDict) return a.m.size === b.m.size && [...a.m.entries()].every(([k, [, v]]) => b.m.has(k) && pyEq(v, b.m.get(k)[1]));
  if (a instanceof PyBytes && b instanceof PyBytes) return a.s === b.s; return a === b }
function pyIter(x, l) {
  if (Array.isArray(x)) return x.slice(); if (x instanceof PyTup) return x.a.slice(); if (typeof x === 'string') return [...x];
  if (x instanceof PyRange) { const o = []; if (pyRangeLen(x) > 2e5) throw new PyErr('MemoryError', 'المدى كبير جدًا على المحاكي.', l); for (let i = x.a; x.s > 0 ? i < x.b : i > x.b; i += x.s) o.push(i); return o }
  if (x instanceof PyDict) return [...x.m.values()].map(e => e[0]); if (x instanceof PyBytes) return [...x.s].map(c => c.charCodeAt(0));
  if (x && x.__iter) return x.__iter(); if (x instanceof PyObj && x.a.__iter) return x.a.__iter();
  throw new PyErr('TypeError', `لا يمكن المرور على ${pyTA(x)} بحلقة for. نمرّ بـ for على قائمة أو نص أو range(...)${pyIsN(x) ? '. هل قصدت range(' + pyRepr(x) + ')؟' : '.'}`, l) }
function pyCmp(a, b, l, op) {
  if (pyIsN(a) && pyIsN(b)) { a = pyN(a); b = pyN(b); return a < b ? -1 : a > b ? 1 : 0 }
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if ((Array.isArray(a) && Array.isArray(b)) || (a instanceof PyTup && b instanceof PyTup)) { const x = a.a || a, y = b.a || b; for (let i = 0; i < Math.min(x.length, y.length); i++) { if (!pyEq(x[i], y[i])) return pyCmp(x[i], y[i], l) } return x.length - y.length }
  if ((typeof a === 'string' && pyIsN(b)) || (typeof b === 'string' && pyIsN(a))) throw new PyErr('TypeError', `لا يمكن المقارنة ${op || ''} بين نص وعدد. القيمة القادمة من input() نص دائمًا؛ حوّلها إلى عدد بـ int(...) أو float(...).`, l);
  if (a === null || b === null) throw new PyErr('TypeError', `لا يمكن المقارنة ${op || ''} مع None. هل نسيت return في الدالة؟`, l);
  throw new PyErr('TypeError', `لا يمكن المقارنة بين ${pyTA(a)} و${pyTA(b)}.`, l) }
function pyBin(op, a, b, l) {
  if (pyIsN(a) && pyIsN(b)) { const x = pyN(a), y = pyN(b), fl = a instanceof PyF || b instanceof PyF;
    switch (op) {
      case '+': return fl ? pyFl(x + y) : x + y; case '-': return fl ? pyFl(x - y) : x - y; case '*': return fl ? pyFl(x * y) : x * y;
      case '/': if (y === 0) throw new PyErr('ZeroDivisionError', 'قسمة على صفر! تأكّد أن المقسوم عليه ليس صفرًا قبل القسمة (مثلًا: إذا كان عدد القراءات صفرًا).', l); return pyFl(x / y);
      case '//': if (y === 0) throw new PyErr('ZeroDivisionError', 'قسمة على صفر!', l); return fl ? pyFl(Math.floor(x / y)) : Math.floor(x / y);
      case '%': if (y === 0) throw new PyErr('ZeroDivisionError', 'باقي القسمة على صفر!', l); { const r = x - Math.floor(x / y) * y; return fl ? pyFl(r) : r }
      case '**': { const r = Math.pow(x, y); return fl || y < 0 ? pyFl(r) : r } } }
  if (op === '+') { if (typeof a === 'string' && typeof b === 'string') return a + b; if (Array.isArray(a) && Array.isArray(b)) return a.concat(b); if (a instanceof PyTup && b instanceof PyTup) return new PyTup(a.a.concat(b.a)); if (a instanceof PyBytes && b instanceof PyBytes) return new PyBytes(a.s + b.s);
    if (typeof a === 'string' && pyIsN(b)) throw new PyErr('TypeError', `لا يمكن جمع نص مع ${pyTA(b)}. حوّل العدد إلى نص بـ str(...)، أو استعمل f-string مثل f"العدد {x}"، أو افصل بينهما بفاصلة داخل print.`, l);
    if (pyIsN(a) && typeof b === 'string') throw new PyErr('TypeError', 'لا يمكن جمع عدد مع نص. إذا كان النص رقمًا من input() فحوّله بـ int(...) أولًا.', l);
    if (typeof a === 'string' && b instanceof PyBytes || a instanceof PyBytes && typeof b === 'string') throw new PyErr('TypeError', 'لا يمكن جمع نص str مع بايتات bytes. حوّل النص بـ .encode() أو البايتات بـ .decode().', l) }
  if (op === '*') { if (typeof a === 'string' && typeof pyN(b) === 'number' && !(b instanceof PyF)) return a.repeat(Math.max(0, pyN(b))); if (typeof b === 'string' && !(a instanceof PyF) && pyIsN(a)) return b.repeat(Math.max(0, pyN(a))); if (Array.isArray(a) && pyIsN(b)) { let o = []; for (let i = 0; i < pyN(b); i++) o = o.concat(a); return o } if (Array.isArray(b) && pyIsN(a)) return pyBin('*', b, a, l) }
  if (op === '%' && typeof a === 'string') { const vs = b instanceof PyTup ? b.a.slice() : [b]; return a.replace(/%([-0-9.]*)([sdif%])/g, (m, f, t) => t === '%' ? '%' : pyFmt(vs.shift(), f + (t === 's' ? '' : t === 'i' ? 'd' : t), l)) }
  if (a === null || b === null) throw new PyErr('TypeError', `لا يمكن إجراء ${op} على None. هل نسيت return في الدالة، أو تستعمل نتيجة دالة لا تُرجع شيئًا؟`, l);
  throw new PyErr('TypeError', `لا يمكن إجراء العملية ${op} بين ${pyTA(a)} و${pyTA(b)}.`, l) }
function pyFmt(v, spec, l) {
  const m = /^(?:(.)?([<>^=]))?([+ -])?(#)?(0)?(\d+)?(,)?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec || '');
  if (!m) throw new PyErr('ValueError', `صيغة التنسيق «${spec}» غير مفهومة. أمثلة: {x:.2f} أو {x:5} أو {x:>8}.`, l);
  let [, fill, al, sign, , zero, w, comma, pr, ty] = m; let s;
  if (ty === 'f' || ty === 'F' || ty === '%' || ty === 'e') { if (!pyIsN(v)) throw new PyErr('ValueError', `الصيغة :.${pr || 6}${ty} للأعداد فقط، والقيمة ${pyRepr(v)} ${pyTA(v)}.`, l); let x = pyN(v); if (ty === '%') x *= 100; s = ty === 'e' ? x.toExponential(pr === undefined ? 6 : +pr) : x.toFixed(pr === undefined ? 6 : +pr); if (ty === '%') s += '%' }
  else if (ty === 'd') { if (v instanceof PyF) throw new PyErr('ValueError', 'الصيغة :d للأعداد الصحيحة. للعشري استعمل :.0f أو حوّله بـ int().', l); if (!pyIsN(v)) throw new PyErr('ValueError', 'الصيغة :d للأعداد فقط.', l); s = String(pyN(v)) }
  else if (pr !== undefined && pyIsN(v)) { s = String(+pyN(v).toPrecision(+pr)) } else if (pr !== undefined) s = pyStr(v).slice(0, +pr);
  else s = pyStr(v);
  if (comma) s = s.replace(/^(-?\d+)/, d => d.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  if (sign === '+' && pyIsN(v) && pyN(v) >= 0) s = '+' + s;
  if (w && s.length < +w) { const n = +w - s.length; if (zero && !al) { const neg = s[0] === '-' || s[0] === '+'; s = (neg ? s[0] : '') + '0'.repeat(n) + (neg ? s.slice(1) : s) } else { fill = fill || ' '; al = al || (pyIsN(v) ? '>' : '<'); s = al === '<' ? s + fill.repeat(n) : al === '>' ? fill.repeat(n) + s : fill.repeat(Math.floor(n / 2)) + s + fill.repeat(Math.ceil(n / 2)) } }
  return s }
function pyIdx(o, i, l) {
  if (o instanceof PyDict) { const v = dGet(o, i); if (v === undefined) throw new PyErr('KeyError', `المفتاح ${pyRepr(i)} غير موجود في القاموس. المفاتيح الموجودة: ${[...o.m.values()].slice(0, 8).map(e => pyRepr(e[0])).join('، ') || 'لا شيء'}. يمكنك استعمال .get(المفتاح, قيمة_بديلة).`, l); return v }
  const a = Array.isArray(o) ? o : o instanceof PyTup ? o.a : typeof o === 'string' ? o : o instanceof PyBytes ? o.s : o instanceof PyRange ? pyIter(o) : null;
  if (a === null) throw new PyErr('TypeError', `لا يمكن استعمال [ ] مع ${pyTA(o)}${o === null ? '. هل نسيت return في الدالة؟' : '.'}`, l);
  if (i && i.k === 'slc') { const n = a.length, st = i.c === null ? 1 : i.c; if (st === 0) throw new PyErr('ValueError', 'خطوة الشريحة لا تكون صفرًا.', l); const nm = (x, d) => x === null ? d : x < 0 ? Math.max(st < 0 ? -1 : 0, n + x) : Math.min(x, st < 0 ? n - 1 : n);
    const s = nm(i.a, st < 0 ? n - 1 : 0), e = nm(i.b, st < 0 ? -1 : n), out = []; for (let k = s; st > 0 ? k < e : k > e; k += st) out.push(a[k]);
    return typeof o === 'string' ? out.join('') : o instanceof PyBytes ? new PyBytes(out.join('')) : o instanceof PyTup ? new PyTup(out) : out }
  if (!pyIsN(i) || i instanceof PyF) throw new PyErr('TypeError', `رقم الموقع داخل [ ] يجب أن يكون عددًا صحيحًا، لا ${pyTA(i)}${i instanceof PyF ? '. حوّله بـ int(...)' : ''}.`, l);
  let k = pyN(i); if (k < 0) k += a.length;
  if (k < 0 || k >= a.length) throw new PyErr('IndexError', `الموقع ${pyN(i)} خارج ${typeof o === 'string' ? 'النص' : 'القائمة'}: فيها ${a.length} عناصر، ومواقعها من 0 إلى ${a.length - 1}.`, l);
  return o instanceof PyBytes ? a.charCodeAt(k) : a[k] }

/* ---------- الدوال المدمجة ---------- */
function pyArgN(n, a, mn, mx, l) { if (a.length < mn || a.length > mx) throw new PyErr('TypeError', `${n}() تحتاج ${mn === mx ? mn : mn + ' إلى ' + mx} من المعاملات، وأعطيتها ${a.length}.`, l) }
const pyB = (n, f) => { f.pn = n; return f };
function pyToInt(x, l) { if (typeof x === 'boolean') return +x; if (typeof x === 'number') return x; if (x instanceof PyF) { if (!isFinite(x.v)) throw new PyErr('ValueError', 'لا يمكن تحويل قيمة لانهائية إلى عدد صحيح.', l); return Math.trunc(x.v) }
  if (typeof x === 'string' || x instanceof PyBytes) { const s = (x.s ?? x).trim().replace(/_/g, ''); if (/^[+-]?\d+$/.test(s)) return parseInt(s, 10);
    throw new PyErr('ValueError', s === '' ? 'لا يمكن تحويل نص فارغ "" إلى عدد بـ int(). هل وصل السطر فارغًا؟' : /^[+-]?\d*\.\d+$/.test(s) ? `int() لا تحوّل النص "${s}" لأن فيه فاصلة عشرية. استعمل float("${s}") أو int(float(...)).` : /[٠-٩]/.test(s) ? 'أدخل الأرقام بالإنجليزية 0-9.' : `لا يمكن تحويل النص "${s.slice(0, 30)}" إلى عدد صحيح بـ int(). هل فيه حروف أو مسافات أو أكثر من رقم؟`, l) }
  throw new PyErr('TypeError', `int() لا تقبل ${pyTA(x)}${x === null ? '. هل نسيت return؟' : ''}.`, l) }
function pyToFl(x, l) { if (pyIsN(x)) return pyN(x); if (typeof x === 'string' || x instanceof PyBytes) { const s = (x.s ?? x).trim(); if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return parseFloat(s); if (/^[+-]?(inf|nan)$/i.test(s)) return parseFloat(s.replace(/inf/i, 'Infinity'));
    throw new PyErr('ValueError', s === '' ? 'لا يمكن تحويل نص فارغ "" إلى عدد بـ float().' : `لا يمكن تحويل النص "${s.slice(0, 30)}" إلى عدد بـ float(). ${/,/.test(s) ? 'فيه فاصلة: هل نسيت split(",")؟' : /:/.test(s) ? 'فيه نقطتان: افصل الاسم عن الرقم بـ split(":") أولًا.' : ''}`, l) }
  throw new PyErr('TypeError', `float() لا تقبل ${pyTA(x)}.`, l) }
function pyRound(x, n) { if (n === undefined || n === null) { const v = pyN(x), f = Math.floor(v), d = v - f; return d > .5 ? f + 1 : d < .5 ? f : (f % 2 === 0 ? f : f + 1) } const p = Math.pow(10, pyN(n)), v = pyN(x); const r = Math.round(v * p + (v >= 0 ? 1e-9 : -1e-9)) / p; return x instanceof PyF ? pyFl(r) : r }

/* ---------- المفسّر ---------- */
function pyRun(src, opt = {}) {
  const W = opt.W || { now: 0 }, T = opt.T || 10000, MAX = opt.max || 400000;
  const out = [], inp = (opt.inp || []).slice(); let steps = 0, curL = 0, inputs = 0;
  const ev = W.ev || (W.ev = []);
  const res = { out, W, err: null, steps: 0, line: 0, glob: null, inUsed: 0 };
  W.adv = W.adv || (ms => { W.now += ms }); const adv0 = W.adv;
  W.adv = ms => { if (ms <= 0) return; const lim = T - W.now; if (ms >= lim) { adv0(Math.max(0, lim)); W.now = T; throw new PyStop() } adv0(ms) };
  const print = pyB('print', (a, kw) => { const sep = kw.sep !== undefined ? pyStr(kw.sep) : ' ', end = kw.end !== undefined ? pyStr(kw.end) : '\n'; const s = a.map(pyStr).join(sep) + end; if (out.length === 0 && !out.partial) out.partial = false; emitP(s); W.adv(opt.printMs ?? 1) });
  const emitP = s => { let cur = out.partial ? out.pop() : ''; cur += s; const ps = cur.split('\n'); const last = ps.pop(); ps.forEach(p => out.push(p)); if (last !== '') { out.push(last); out.partial = true } else out.partial = false; ev.push({ t: W.now, k: 'out', n: out.length, p: out.partial }) };
  const B = {};
  const TY = (n, f) => { const t = new PyType(n, f); return t };
  B.int = TY('int', (a, kw, l) => { pyArgN('int', a, 0, 2, l); if (!a.length) return 0; if (a.length === 2) { const s = pyStr(a[0]).trim(), r = parseInt(s, pyN(a[1])); if (isNaN(r)) throw new PyErr('ValueError', `لا يمكن تحويل "${s}"`, l); return r } return pyToInt(a[0], l) });
  B.float = TY('float', (a, kw, l) => { pyArgN('float', a, 0, 1, l); return pyFl(a.length ? pyToFl(a[0], l) : 0) });
  B.str = TY('str', (a, kw, l) => a.length ? (a[0] instanceof PyBytes && a.length > 1 ? a[0].s : pyStr(a[0])) : '');
  B.bool = TY('bool', (a) => a.length ? pyTruth(a[0]) : false);
  B.list = TY('list', (a, kw, l) => a.length ? pyIter(a[0], l) : []);
  B.tuple = TY('tuple', (a, kw, l) => new PyTup(a.length ? pyIter(a[0], l) : []));
  B.dict = TY('dict', (a, kw) => { const d = new PyDict(); if (a[0] instanceof PyDict) a[0].m.forEach(([k, v]) => dSet(d, k, v)); else if (a[0]) pyIter(a[0]).forEach(p => { const q = pyIter(p); dSet(d, q[0], q[1]) }); Object.entries(kw).forEach(([k, v]) => dSet(d, k, v)); return d });
  B.bytes = TY('bytes', (a) => new PyBytes(typeof a[0] === 'string' ? a[0] : Array.isArray(a[0]) ? a[0].map(c => String.fromCharCode(pyN(c))).join('') : ''));
  B.print = print;
  B.input = pyB('input', (a, kw, l) => { const pr = a.length ? pyStr(a[0]) : ''; emitP(pr); if (!inp.length) { if (opt.noInp) throw new PyErr('RuntimeError', opt.noInp, l); throw new PyErr('EOFError', `البرنامج طلب إدخالًا (input) أكثر مما في هذه التجربة (${inputs} إدخال). هل وضعت input() داخل حلقة بلا داعٍ؟`, l) } const v = String(inp.shift()); inputs++; res.inUsed = inputs; emitP(v + '\n'); ev.push({ t: W.now, k: 'in', v }); W.adv(300); return v });
  B.len = pyB('len', (a, kw, l) => { pyArgN('len', a, 1, 1, l); const x = a[0]; if (typeof x === 'string' || Array.isArray(x)) return x.length; if (x instanceof PyTup) return x.a.length; if (x instanceof PyDict) return x.m.size; if (x instanceof PyBytes) return x.s.length; if (x instanceof PyRange) return pyRangeLen(x); throw new PyErr('TypeError', `len() لا تعمل مع ${pyTA(x)}${pyIsN(x) ? '. العدد ليس له طول؛ هل قصدت len(str(x))؟' : '.'}`, l) });
  B.range = TY('range', (a, kw, l) => { pyArgN('range', a, 1, 3, l); a.forEach(x => { if (!pyIsN(x) || x instanceof PyF) throw new PyErr('TypeError', `range() تقبل أعدادًا صحيحة فقط، وأعطيتها ${pyTA(x)}${x instanceof PyF ? '. حوّل العدد بـ int(...) أو استعمل // بدل /' : typeof x === 'string' ? '. حوّل النص بـ int(...)' : ''}.`, l) }); const [x, y, z] = a.map(pyN); if (z === 0) throw new PyErr('ValueError', 'خطوة range لا تكون صفرًا.', l); return a.length === 1 ? new PyRange(0, x, 1) : new PyRange(x, y, a.length === 3 ? z : 1) });
  B.abs = pyB('abs', (a, kw, l) => { if (!pyIsN(a[0])) throw new PyErr('TypeError', `abs() للأعداد فقط، لا ${pyTA(a[0])}.`, l); return a[0] instanceof PyF ? pyFl(Math.abs(a[0].v)) : Math.abs(pyN(a[0])) });
  const mm = (n, s) => pyB(n, (a, kw, l) => { let xs = a.length === 1 ? pyIter(a[0], l) : a; if (!xs.length) { if (kw.default !== undefined) return kw.default; throw new PyErr('ValueError', `${n}() على قائمة فارغة! تأكّد أن القائمة فيها عناصر قبل أن تحسب ${n === 'min' ? 'أصغر' : 'أكبر'} قيمة.`, l) } const key = kw.key ? (x => call(kw.key, [x], {}, l)) : (x => x); let b = xs[0], bk = key(b); for (const x of xs.slice(1)) { const k = key(x); if (pyCmp(k, bk, l) * s > 0) { b = x; bk = k } } return b });
  B.min = mm('min', -1); B.max = mm('max', 1);
  B.sum = pyB('sum', (a, kw, l) => { let s = a[1] ?? 0; for (const x of pyIter(a[0], l)) { if (!pyIsN(x)) throw new PyErr('TypeError', `sum() تجمع الأعداد فقط، ووجدت في القائمة ${pyTA(x)}: ${pyRepr(x)}. حوّل القيم إلى أعداد قبل إضافتها للقائمة.`, l); s = pyBin('+', s, x, l) } return s });
  B.round = pyB('round', (a, kw, l) => { pyArgN('round', a, 1, 2, l); if (!pyIsN(a[0])) throw new PyErr('TypeError', `round() للأعداد فقط، لا ${pyTA(a[0])}.`, l); return pyRound(a[0], a[1]) });
  B.sorted = pyB('sorted', (a, kw, l) => { const xs = pyIter(a[0], l); const key = kw.key ? (x => call(kw.key, [x], {}, l)) : (x => x); const ks = xs.map((x, i) => [key(x), i, x]); ks.sort((p, q) => pyCmp(p[0], q[0], l) || p[1] - q[1]); if (kw.reverse && pyTruth(kw.reverse)) ks.reverse(); return ks.map(k => k[2]) });
  B.reversed = pyB('reversed', (a, kw, l) => pyIter(a[0], l).reverse());
  B.enumerate = pyB('enumerate', (a, kw, l) => pyIter(a[0], l).map((x, i) => new PyTup([i + pyN(a[1] || kw.start || 0), x])));
  B.zip = pyB('zip', (a, kw, l) => { const ls = a.map(x => pyIter(x, l)); const n = Math.min(...ls.map(x => x.length)); return Array.from({ length: n }, (_, i) => new PyTup(ls.map(x => x[i]))) });
  B.type = pyB('type', (a) => { if (a[0] instanceof PyObj && a[0].uc) return a[0].uc; const n = pyTN(a[0]); return B[n] instanceof PyType ? B[n] : new PyType(n) });
  B.isinstance = pyB('isinstance', (a, kw, l) => { const ts = a[1] instanceof PyTup ? a[1].a : [a[1]], n = pyTN(a[0]); if (a[0] instanceof PyObj && a[0].uc) { const ch = clsChain(a[0].uc); return ts.some(t => t && ch.includes(t.n)) } return ts.some(t => t && (t.n === n || (t.n === 'int' && n === 'bool'))) });
  B.hasattr = pyB('hasattr', (a, kw, l) => { try { getAttr(a[0], pyStr(a[1]), l); return true } catch (e) { if (e instanceof PyErr && e.type === 'AttributeError') return false; throw e } });
  B.getattr = pyB('getattr', (a, kw, l) => { try { return getAttr(a[0], pyStr(a[1]), l) } catch (e) { if (a.length > 2 && e instanceof PyErr && e.type === 'AttributeError') return a[2]; throw e } });
  B.chr = pyB('chr', a => String.fromCharCode(pyN(a[0]))); B.ord = pyB('ord', (a, kw, l) => { if (typeof a[0] !== 'string' || a[0].length !== 1) throw new PyErr('TypeError', 'ord() تحتاج حرفًا واحدًا.', l); return a[0].charCodeAt(0) });
  B.any = pyB('any', (a, kw, l) => pyIter(a[0], l).some(pyTruth)); B.all = pyB('all', (a, kw, l) => pyIter(a[0], l).every(pyTruth));
  B.map = pyB('map', (a, kw, l) => pyIter(a[1], l).map(x => call(a[0], [x], {}, l)));
  B.filter = pyB('filter', (a, kw, l) => pyIter(a[1], l).filter(x => pyTruth(a[0] === null ? x : call(a[0], [x], {}, l))));
  B.divmod = pyB('divmod', (a, kw, l) => new PyTup([pyBin('//', a[0], a[1], l), pyBin('%', a[0], a[1], l)]));
  B.pow = pyB('pow', (a, kw, l) => pyBin('**', a[0], a[1], l));
  B.open = pyB('open', (a, kw, l) => { const fn = pyStr(a[0]), md = a[1] ? pyStr(a[1]) : 'r'; W.files = W.files || {}; if (md[0] === 'r' && W.files[fn] === undefined) throw new PyErr('FileNotFoundError', `الملف "${fn}" غير موجود.`, l); if (md[0] === 'w') W.files[fn] = ''; if (md[0] === 'a' && W.files[fn] === undefined) W.files[fn] = ''; let pos = 0;
    const f = { write: pyB('write', (b) => { if (md[0] === 'r') throw new PyErr('UnsupportedOperation', 'الملف مفتوح للقراءة فقط.', l); const s = pyStr(b[0]); W.files[fn] += s; ev.push({ t: W.now, k: 'file', n: fn }); return s.length }), read: pyB('read', () => { const r = rest(); pos = 1e9; return r.join('') }), readline: pyB('readline', () => { const r = rest(); pos++; return r[0] ?? '' }), readlines: pyB('readlines', () => { const r = rest(); pos = 1e9; return r }), close: pyB('close', () => null), __enter: () => fo, __exit: () => null, __iter: () => { const r = rest(); pos = 1e9; return r } }; const rest = () => W.files[fn].split(/(?<=\n)/).filter(Boolean).slice(pos); const fo = new PyObj('file', f); return fo });
  for (const [n, t] of [['ValueError'], ['TypeError'], ['ZeroDivisionError'], ['IndexError'], ['KeyError'], ['NameError'], ['OSError'], ['Exception'], ['RuntimeError'], ['UnicodeDecodeError'], ['KeyboardInterrupt']]) B[n] = new PyType(n, (a) => { const e = new PyErr(n, a.length ? pyStr(a[0]) : '', curL); e.user = 1; return e });
  const MODS = Object.assign({}, opt.mods || {}, stdMods(W, emitP, ev));
  const G = new Map(); res.glob = G;
  const SC = (vars, par, fn) => ({ v: vars, p: par, fn, gl: new Set() });
  const gsc = SC(G, null, null);
  function lookup(n, sc, l) {
    for (let s = sc; s; s = s.p) { if (s.fn && s.loc && s.loc.has(n) && !s.gl.has(n)) { if (s.v.has(n)) return s.v.get(n); throw new PyErr('UnboundLocalError', `المتغير «${n}» تُغيّر قيمته داخل الدالة، فصار محليًّا فيها، لكنك قرأته قبل أن تعطيه قيمة داخل الدالة. إذا قصدت المتغير العام فاكتب في أول الدالة: global ${n}`, l) } if (s.v.has(n)) return s.v.get(n); if (s.fn && s.gl.has(n)) { if (G.has(n)) return G.get(n); break } }
    if (Object.prototype.hasOwnProperty.call(B, n)) return B[n];
    let s3 = sc; while (s3 && !s3.fn) s3 = s3.p; throw new PyErr('NameError', nameHint(n) + (s3 && s3.fn && s3.fn.meth && !/لم تستورد|وحدة/.test(nameHint(n)) ? ` إذا كان «${n}» خاصية للكائن فاكتب داخل التابع self.${n}.` : ''), l) }
  function nameHint(n) { const kw = { true: 'True', false: 'False', none: 'None', Print: 'print', Input: 'input', If: 'if', Else: 'else', While: 'while', For: 'for', Def: 'def', Int: 'int', Str: 'str', Len: 'len', Range: 'range', Elif: 'elif', Return: 'return', printf: 'print', echo: 'print', elseif: 'elif', Import: 'import', Await: 'await' };
    if (kw[n]) return `الاسم «${n}» غير معروف. بايثون يفرّق بين الحروف الكبيرة والصغيرة: اكتب ${kw[n]}.`;
    if (MODS[n] || ['math', 'time', 'random', 'serial'].includes(n)) return `«${n}» وحدة (مكتبة) لم تستوردها. أضف في أول البرنامج: import ${n}`;
    const from = { light_matrix: 'hub', port: 'hub', sound: 'hub', button: 'hub', motion_sensor: 'hub', light: 'hub' }; if (from[n]) return `«${n}» لم تستورده. أضف في أول البرنامج: from hub import ${n}`;
    if (['sleep', 'sqrt', 'pi', 'randint'].includes(n)) return `«${n}» دالة داخل وحدة. اكتب ${n === 'sleep' ? 'time.sleep' : n === 'randint' ? 'random.randint' : 'math.' + n} بعد import ${n === 'sleep' ? 'time' : n === 'randint' ? 'random' : 'math'}، أو استوردها: from ${n === 'sleep' ? 'time' : n === 'randint' ? 'random' : 'math'} import ${n}`;
    if (['plt', 'pyplot'].includes(n)) return 'لم تستورد الرسم. أضف: import matplotlib.pyplot as plt';
    if (/[\u0621-\u064A]/.test(n)) return `الاسم «${n}» غير معرّف. إذا كان نصًّا فضعه بين علامتي تنصيص "${n}".`;
    return `الاسم «${n}» غير معرّف. هل كتبته بشكل صحيح؟ أم استعملته قبل أن تعطيه قيمة؟ (إذا كان نصًّا فضعه بين علامتي تنصيص "${n}")` }
  function assign(t, v, sc, l) {
    if (t.k === 'name') { if (sc.fn && sc.gl.has(t.n)) G.set(t.n, v); else sc.v.set(t.n, v); return }
    if (t.k === 'tup' || t.k === 'list') { const vs = pyIter(v, l); if (vs.length !== t.a.length) throw new PyErr('ValueError', `عدد المتغيرات على اليسار (${t.a.length}) لا يساوي عدد القيم (${vs.length}).${typeof v === 'string' ? ' هل نسيت split؟' : ''}`, l); t.a.forEach((x, i) => assign(x, vs[i], sc, l)); return }
    if (t.k === 'sub') { const o = ev_(t.o, sc); if (t.i && t.i.k === 'slc') throw new PyErr('TypeError', 'التخزين في شريحة غير مدعوم في المحاكي.', l); const i = ev_(t.i, sc);
      if (Array.isArray(o)) { if (!pyIsN(i) || i instanceof PyF) throw new PyErr('TypeError', 'الموقع يجب أن يكون عددًا صحيحًا.', l); let k = pyN(i); if (k < 0) k += o.length; if (k < 0 || k >= o.length) throw new PyErr('IndexError', `الموقع ${pyN(i)} خارج القائمة (فيها ${o.length} عناصر). لإضافة عنصر جديد استعمل .append(...)`, l); o[k] = v; return }
      if (o instanceof PyDict) { dSet(o, i, v); return } if (typeof o === 'string') throw new PyErr('TypeError', 'النصوص في بايثون لا تتغيّر حرفًا حرفًا. كوّن نصًّا جديدًا بدلًا من ذلك.', l); if (o instanceof PyTup) throw new PyErr('TypeError', 'الصف tuple لا يتغيّر بعد إنشائه. استعمل قائمة [ ].', l); throw new PyErr('TypeError', `لا يمكن التخزين بـ [ ] في ${pyTA(o)}.`, l) }
    if (t.k === 'attr') { const o = ev_(t.o, sc); if (o instanceof PyCls) { o.d.set(t.n, v); return } if (o instanceof PyObj) { if (o.a.__set) { o.a.__set(t.n, v, l); return } o.a[t.n] = v; return } throw new PyErr('AttributeError', `لا يمكن تغيير الخاصية ${t.n}.`, l) } }
  const bindM = (f, o, l) => { if (!f.ps.length || f.star && !f.ps.length) throw new PyErr('TypeError', `التابع ${f.n}() في الصنف يجب أن يكون أول معاملاته self، هكذا: def ${f.n}(self${f.ps.length ? ', ...' : ''}):`, l); const g = pyB(f.n, (a, kw, l2) => call(f, [o, ...a], kw, l2)); g.bound = f; return g };
  function getAttr(o, n, l) {
    if (o instanceof PyObj && o.uc) { if (Object.prototype.hasOwnProperty.call(o.a, n)) return o.a[n]; const v = clsGet(o.uc, n); if (v !== undefined) return v instanceof PyFn ? bindM(v, o, l) : v; if (n === '__class__') return o.uc; const near = Object.keys(o.a).concat([...o.uc.d.keys()]).filter(k => k.toLowerCase() === n.toLowerCase()); throw new PyErr('AttributeError', `الكائن من الصنف ${o.uc.n} ليس فيه «${n}».${near.length ? ' هل قصدت ' + near[0] + '؟' : ' هل أنشأته في __init__ بـ self.' + n + ' = ...؟'}`, l) }
    if (o instanceof PyCls) { const v = clsGet(o, n); if (v !== undefined) return v; if (n === '__name__') return o.n; throw new PyErr('AttributeError', `الصنف ${o.n} ليس فيه «${n}».`, l) }
    if (o instanceof PyMod) { if (n in o.a) return o.a[n]; throw new PyErr('AttributeError', `الوحدة ${o.n} ليس فيها «${n}».${o.hint ? ' ' + o.hint(n) : ''}`, l) }
    if (o instanceof PyObj) { if (o.a.__get) { const v = o.a.__get(n, l); if (v !== undefined) return v } if (n in o.a) return o.a[n]; throw new PyErr('AttributeError', `${o.cls} ليس فيه «${n}».`, l) }
    if (o instanceof PyType && o.n === 'str' && n === 'join') return pyB('join', (a) => a[1] ? pyIter(a[1]).join(a[0]) : '');
    const m = pyMeth(o, n, l, call); if (m) return m;
    if (o === null) throw new PyErr('AttributeError', `لا يمكن استعمال .${n} مع None. القيمة التي قبل النقطة None؛ هل نسيت return في الدالة، أو خزّنت نتيجة دالة مثل .sort() التي لا تُرجع شيئًا؟`, l);
    throw new PyErr('AttributeError', `${pyTA(o)} ليس فيه الدالة أو الخاصية «${n}».${typeof o === 'string' && n === 'append' ? ' النص لا يُضاف إليه؛ استعمل + أو قائمة.' : Array.isArray(o) && ['split', 'strip', 'decode'].includes(n) ? ' هذه دالة للنصوص، والقيمة قائمة.' : o instanceof PyBytes && ['split', 'strip'].includes(n) === false ? ' حوّل البايتات إلى نص بـ .decode() أولًا.' : ''}`, l) }
  function call(f, a, kw, l) {
    if (++steps > MAX) throw new PyErr('Timeout', 'البرنامج لا يتوقف (عدد خطوات هائل). هل في حلقة while شرط لا يصبح خطأ أبدًا؟', l);
    if (f instanceof PyFn) { const vars = new Map(), sc = SC(vars, f.cl, f); sc.loc = f.loc; sc.gl = f.gl;
      const ps = f.ps, o1 = f.meth && a[0] instanceof PyObj ? 1 : 0; if (a.length > ps.length && !f.star) throw new PyErr('TypeError', `${o1 ? 'التابع' : 'الدالة'} ${f.n}() ${o1 ? 'يأخذ' : 'تأخذ'} ${ps.length - o1} من المعاملات${o1 ? ' (بعد self)' : ''}، وأعطيته ${a.length - o1}.${o1 && ps.length === 0 ? ' أضف self أول معامل.' : ''}`, l);
      ps.forEach(([pn, d], i) => { if (i < a.length) vars.set(pn, a[i]); else if (pn in kw) vars.set(pn, kw[pn]); else if (d !== null) vars.set(pn, f.dv[i]); else throw new PyErr('TypeError', o1 ? `التابع ${f.n}() يحتاج المعامل «${pn}» ولم تعطه قيمته.${f.n === '__init__' ? ' عند إنشاء الكائن مرّر القيم بين القوسين، مثل ' + (f.cls ? f.cls.n : 'Robot') + '(...).' : ''}` : `الدالة ${f.n}() تحتاج المعامل «${pn}» ولم تعطها قيمته. عرّفتها بـ ${ps.length} معاملات، واستدعيتها بـ ${a.length}.`, l) });
      Object.keys(kw).forEach(k => { if (!ps.some(p => p[0] === k)) throw new PyErr('TypeError', `الدالة ${f.n}() ليس فيها معامل اسمه «${k}».`, l) });
      if (f.star) vars.set(f.star, new PyTup(a.slice(ps.length)));
      if (f.as) return new PyCoro(f, sc);
      return runBody(f, sc, l) }
    if (f instanceof PyCls) { if (clsChain(f).some(n => B[n] instanceof PyType && /Error|Exception/.test(n))) { const e = new PyErr(f.n, a.length ? pyStr(a[0]) : '', curL); e.user = 1; e.cls = f; return e }
      const o = new PyObj(f.n, Object.create(null)); o.uc = f; const ini = clsGet(f, '__init__');
      if (ini instanceof PyFn) { const r = call(ini, [o, ...a], kw, l); if (r !== null) throw new PyErr('TypeError', '__init__ لا تُرجع قيمة بـ return.', l) } else if (a.length || Object.keys(kw).length) throw new PyErr('TypeError', `الصنف ${f.n} ليس فيه __init__، فلا يأخذ معاملات عند الإنشاء. أضف: def __init__(self, ...):`, l);
      const sm = clsGet(f, '__str__'), rm = clsGet(f, '__repr__'); if (sm instanceof PyFn || rm instanceof PyFn) o.str = () => { const v = call(sm || rm, [o], {}, l); if (typeof v !== 'string') throw new PyErr('TypeError', '__str__ يجب أن تُرجع نصًّا بـ return.', l); return v }; if (rm instanceof PyFn) o.rep = () => pyStr(call(rm, [o], {}, l));
      return o }
    if (f instanceof PyType) { if (!f.f) throw new PyErr('TypeError', 'لا يمكن استدعاء هذا النوع.', l); return f.f(a, kw, l) }
    if (typeof f === 'function') { const r = f(a, kw, l); return r === undefined ? null : r }
    if (f instanceof PyObj && f.a.__call) return f.a.__call(a, kw, l);
    throw new PyErr('TypeError', `${pyRepr(f).slice(0, 30)} (${pyTA(f)}) ليس دالة فلا يمكن استدعاؤه بالأقواس ( ).${typeof f === 'string' ? ' هل استعملت اسم متغير نصّي نفسه اسمًا لدالة؟' : ''}`, l) }
  function runBody(f, sc, l) { try { execB(f.b, sc) } catch (e) { if (e instanceof PyRet) return e.v; if (e === PYCTL.brk || e === PYCTL.cnt) throw new PyErr('SyntaxError', 'break أو continue خارج حلقة.', l); throw e } return null }
  function runCoro(c, l) { if (!(c instanceof PyCoro)) throw new PyErr('TypeError', 'runloop.run() تحتاج استدعاء دالة async مثل: runloop.run(main())', l); if (c.done) throw new PyErr('RuntimeError', 'لا يمكن تشغيل الدالة نفسها مرتين بالاستدعاء نفسه.', l); c.done = 1; return runBody(c.f, c.sc, l) }
  const awaitV = (v, l) => { if (v instanceof PyAw) return v.run(); if (v instanceof PyCoro) return runCoro(v, l); throw new PyErr('TypeError', `await تأتي قبل أوامر الحركة والانتظار وما يحتاج وقتًا فقط${pyIsN(v) ? '، وهذه قيمة عددية تُقرأ فورًا فلا تحتاج await' : ''}.`, l) };
  const awaitEx = (v, l, e) => { if (v instanceof PyAw) { if (v.bg) return v.bg(); if (opt.strictAw !== false) throw new PyErr('SyntaxError', `نسيت await قبل ${v.n}. أوامر الحركة والانتظار في SPIKE تحتاج await، وإلا لا ينتظر البرنامج انتهاءها.`, l); return v.run() } if (v instanceof PyCoro) { throw new PyErr('RuntimeWarning', `استدعيت الدالة ${v.f.n}() ولم يحدث شيء، لأنها async. شغّلها بـ ${v.f.n === 'main' ? 'runloop.run(main())' : 'await ' + v.f.n + '()'}.`, l) } return v };
  function ev_(e, sc) {
    if (++steps > MAX) throw new PyErr('Timeout', 'البرنامج لا يتوقف (عدد خطوات هائل). هل في حلقة while شرط لا يصبح خطأ أبدًا؟ أو نسيت تحديث المتغير داخل الحلقة؟', e.l);
    switch (e.k) {
      case 'const': return e.v;
      case 'name': return lookup(e.n, sc, e.l);
      case 'join': return e.a.map(x => x.k === 'fmt' ? (() => { const v = ev_(x.e, sc); return x.rep ? pyRepr(v) : x.spec ? pyFmt(v, x.spec, x.l) : pyStr(v) })() : ev_(x, sc)).join('');
      case 'bin': { const a = ev_(e.a, sc), b = ev_(e.b, sc); return pyBin(e.op, a, b, e.l) }
      case 'neg': { const a = ev_(e.a, sc); if (!pyIsN(a)) throw new PyErr('TypeError', `لا يمكن وضع ${e.op} قبل ${pyTA(a)}.`, e.l); if (e.op === '+') return a; return a instanceof PyF ? pyFl(-a.v) : -pyN(a) }
      case 'not': return !pyTruth(ev_(e.a, sc));
      case 'and': { const a = ev_(e.a, sc); return pyTruth(a) ? ev_(e.b, sc) : a }
      case 'or': { const a = ev_(e.a, sc); return pyTruth(a) ? a : ev_(e.b, sc) }
      case 'ifx': return pyTruth(ev_(e.c, sc)) ? ev_(e.a, sc) : ev_(e.b, sc);
      case 'cmp': { let a = ev_(e.vs[0], sc); for (let i = 0; i < e.ops.length; i++) { const b = ev_(e.vs[i + 1], sc), o = e.ops[i]; let r;
        if (o === '==') r = pyEq(a, b); else if (o === '!=') r = !pyEq(a, b); else if (o === 'is') r = a === b || (a === null && b === null) || (typeof a === 'boolean' && a === b); else if (o === 'is not') r = !(a === b);
        else if (o === 'in' || o === 'not in') { let h; if (typeof b === 'string') { if (typeof a !== 'string') throw new PyErr('TypeError', 'للبحث داخل نص يجب أن يكون المبحوث عنه نصًّا.', e.l); h = b.includes(a) } else if (b instanceof PyDict) h = b.m.has(pyKey(a)); else if (b instanceof PyBytes) h = b.s.includes(a instanceof PyBytes ? a.s : String.fromCharCode(pyN(a))); else h = pyIter(b, e.l).some(x => pyEq(x, a)); r = o === 'in' ? h : !h }
        else { const c = pyCmp(a, b, e.l, o); r = o === '<' ? c < 0 : o === '>' ? c > 0 : o === '<=' ? c <= 0 : c >= 0 }
        if (!r) return false; a = b } return true }
      case 'call': { if (e.f.k === 'name' && e.f.n === 'super' && !e.a.length) { let s2 = sc; while (s2 && !s2.fn) s2 = s2.p; const fn = s2 && s2.fn; if (!fn || !fn.cls) throw new PyErr('SyntaxError', 'super() تُستعمل داخل تابع في صنف فقط.', e.l); const self = lookup(fn.ps[0][0], sc, e.l), bs = fn.cls.base;
          return new PyObj('super', { __get: (n, l) => { const v = bs instanceof PyCls ? clsGet(bs, n) : undefined; if (v === undefined) { if (n === '__init__') return pyB('__init__', () => null); throw new PyErr('AttributeError', `الصنف الأب ليس فيه «${n}».`, l) } return v instanceof PyFn ? bindM(v, self, l) : v } }) }
        const f = ev_(e.f, sc); const a = []; for (const x of e.a) { if (x.k === 'star') a.push(...pyIter(ev_(x.a, sc), e.l)); else a.push(ev_(x, sc)) } const kw = {}; for (const [n, x] of e.kw) kw[n] = ev_(x, sc); curL = e.l; return call(f, a, kw, e.l) }
      case 'attr': return getAttr(ev_(e.o, sc), e.n, e.l);
      case 'sub': { const o = ev_(e.o, sc); const i = e.i && e.i.k === 'slc' ? { k: 'slc', a: e.i.a ? pyN(ev_(e.i.a, sc)) : null, b: e.i.b ? pyN(ev_(e.i.b, sc)) : null, c: e.i.c ? pyN(ev_(e.i.c, sc)) : null } : ev_(e.i, sc); return pyIdx(o, i, e.l) }
      case 'list': return e.a.map(x => ev_(x, sc));
      case 'tup': return new PyTup(e.a.map(x => ev_(x, sc)));
      case 'dict': { const d = new PyDict(); e.ks.forEach((k, i) => dSet(d, ev_(k, sc), ev_(e.vs[i], sc))); return d }
      case 'comp': { const o = []; const sc2 = SC(new Map(), sc, sc.fn); sc2.loc = null; sc2.gl = sc.gl;
        const go = (i) => { if (i === e.fs.length) { o.push(ev_(e.x, sc2)); return } const f = e.fs[i]; for (const v of pyIter(ev_(f.it, sc2), e.l)) { assign(f.tg, v, sc2, e.l); if (f.cs.every(c => pyTruth(ev_(c, sc2)))) go(i + 1) } };
        if (e.kx) { const d = new PyDict(); const go2 = (i) => { if (i === e.fs.length) { dSet(d, ev_(e.kx, sc2), ev_(e.x, sc2)); return } const f = e.fs[i]; for (const v of pyIter(ev_(f.it, sc2), e.l)) { assign(f.tg, v, sc2, e.l); if (f.cs.every(c => pyTruth(ev_(c, sc2)))) go2(i + 1) } }; go2(0); return d }
        go(0); return o }
      case 'lam': return new PyFn({ n: 'lambda', ps: e.ps, dv: [], b: [{ k: 'ret', l: e.l, e: e.b }], cl: sc, loc: new Set(e.ps.map(p => p[0])), gl: new Set() });
      case 'await': { if (!sc.fn || !sc.fn.as) throw new PyErr('SyntaxError', 'await تُستعمل داخل دالة async def فقط. ضع الكود داخل async def main(): ثم شغّلها بـ runloop.run(main()).', e.l); return awaitV(ev_(e.a, sc), e.l) }
      case 'slc': throw new PyErr('SyntaxError', 'النقطتان : في غير موضعها.', e.l);
    }
    throw new PyErr('SyntaxError', 'تعبير غير مدعوم: ' + e.k, e.l) }
  function assigned(b, set, gl) { for (const s of b) { if (!s) continue; if (s.k === 'asg') s.ts.forEach(t => tn(t, set)); else if (s.k === 'aug') tn(s.t, set); else if (s.k === 'for') { tn(s.tg, set); assigned(s.b, set, gl) } else if (s.k === 'if') { assigned(s.b, set, gl); if (s.e) assigned(s.e, set, gl) } else if (s.k === 'while') assigned(s.b, set, gl); else if (s.k === 'def' || s.k === 'class') set.add(s.n); else if (s.k === 'glob') s.ns.forEach(n => gl.add(n)); else if (s.k === 'imp') s.ms.forEach(([n, as]) => set.add(as || n.split('.')[0])); else if (s.k === 'from') s.ns.forEach(([n, as]) => n !== '*' && set.add(as || n)); else if (s.k === 'try') { assigned(s.b, set, gl); s.hs.forEach(h => { if (h.nm) set.add(h.nm); assigned(h.b, set, gl) }); if (s.fin) assigned(s.fin, set, gl); if (s.els) assigned(s.els, set, gl) } else if (s.k === 'with') { if (s.nm) tn(s.nm, set); assigned(s.b, set, gl) } } }
  function tn(t, set) { if (t.k === 'name') set.add(t.n); else if (t.k === 'tup' || t.k === 'list') t.a.forEach(x => tn(x, set)) }
  function importMod(n, l) { if (n === 'matplotlib') return new PyMod('matplotlib', { pyplot: MODS['matplotlib.pyplot'] }); const m = MODS[n]; if (!m) { const sug = { Serial: 'serial', pyserial: 'serial', Math: 'math', Time: 'time', spike: 'hub', Hub: 'hub', mbot: 'serial' }; throw new PyErr('ModuleNotFoundError', `لا توجد وحدة باسم «${n}»${sug[n] ? '. هل قصدت ' + sug[n] + '؟' : ' في هذا النشاط.'}${n === 'mblock' || n === 'cyberpi' ? ' لوحة mBot الأصلية (mCore) لا تشغّل بايثون مباشرة؛ نتحكم فيها من بايثون على الحاسب عبر المنفذ التسلسلي.' : ''}`, l) } return m }
  function execB(b, sc) { for (const s of b) exec(s, sc) }
  function exec(s, sc) {
    if (++steps > MAX) throw new PyErr('Timeout', 'البرنامج لا يتوقف (عدد خطوات هائل). هل في حلقة while شرط لا يصبح خطأ أبدًا؟ إذا كانت حلقة while True مقصودة، فضع داخلها انتظارًا (sleep).', s.l);
    curL = s.l; res.line = s.l;
    switch (s.k) {
      case 'expr': { const v = ev_(s.e, sc); if (s.e.k === 'call' || s.e.k === 'await') { if (s.e.k !== 'await') awaitEx(v, s.l, s.e) } else if (s.e.k === 'cmp' && s.e.ops[0] === '==' ) throw new PyErr('SyntaxWarning', 'هذا السطر مقارنة == لا تفعل شيئًا. للتخزين في متغير استعمل = واحدة.', s.l); else if (s.e.k === 'name' || s.e.k === 'attr') { if (v instanceof PyFn || typeof v === 'function') throw new PyErr('SyntaxWarning', `كتبت اسم الدالة بلا أقواس، فلم تُستدعَ. اكتب ${s.e.n || s.e.n}() بالأقواس.`, s.l) } return }
      case 'asg': { const v = ev_(s.v, sc); if (v instanceof PyAw) throw new PyErr('SyntaxError', `نسيت await قبل ${v.n}.`, s.l); s.ts.forEach(t => assign(t, v, sc, s.l)); return }
      case 'aug': { let cur; if (s.t.k === 'name') cur = lookup(s.t.n, sc, s.l); else cur = ev_(s.t, sc); const v = pyBin(s.op, cur, ev_(s.v, sc), s.l); if (Array.isArray(cur) && s.op === '+') { cur.length = 0; cur.push(...v); return } assign(s.t, v, sc, s.l); return }
      case 'pass': return;
      case 'if': if (pyTruth(ev_(s.c, sc))) execB(s.b, sc); else if (s.e) execB(s.e, sc); return;
      case 'while': { let n = 0; while (pyTruth(ev_(s.c, sc))) { n++; try { execB(s.b, sc) } catch (e) { if (e === PYCTL.brk) break; if (e === PYCTL.cnt) continue; throw e } } return }
      case 'for': { const it = pyIter(ev_(s.it, sc), s.l); for (const v of it) { assign(s.tg, v, sc, s.l); try { execB(s.b, sc) } catch (e) { if (e === PYCTL.brk) break; if (e === PYCTL.cnt) continue; throw e } } return }
      case 'break': throw PYCTL.brk; case 'cont': throw PYCTL.cnt;
      case 'ret': if (!sc.fn) throw new PyErr('SyntaxError', 'return تأتي داخل دالة def فقط.', s.l); throw new PyRet(s.e ? ev_(s.e, sc) : null);
      case 'def': { const loc = new Set(s.ps.map(p => p[0])), gl = new Set(); if (s.star) loc.add(s.star); assigned(s.b, loc, gl); gl.forEach(n => loc.delete(n)); const f = new PyFn({ n: s.n, ps: s.ps, star: s.star, dv: s.ps.map(p => p[1] ? ev_(p[1], sc) : null), b: s.b, cl: sc, as: s.as, loc, gl, l: s.l }); assign({ k: 'name', n: s.n }, f, sc, s.l); return }
      case 'class': { const base = s.base ? ev_(s.base, sc) : null; if (base !== null && !(base instanceof PyCls) && !(base instanceof PyType && /Error|Exception/.test(base.n))) throw new PyErr('TypeError', 'الصنف الأب بين القوسين يجب أن يكون صنفًا عرّفته قبل هذا السطر، مثل class SpikeBot(Robot):', s.l);
        const csc = SC(new Map(), sc, null); execB(s.b, csc); const c = new PyCls(s.n, base, csc.v); csc.v.forEach(v => { if (v instanceof PyFn) { v.cl = sc; v.meth = 1; v.cls = c } }); assign({ k: 'name', n: s.n }, c, sc, s.l); return }
      case 'glob': s.ns.forEach(n => sc.gl.add(n)); return;
      case 'imp': for (const [n, as] of s.ms) { const m = importMod(n, s.l); if (as) assign({ k: 'name', n: as }, m, sc, s.l); else { const top = n.split('.')[0]; assign({ k: 'name', n: top }, n.includes('.') ? importMod(top, s.l) : m, sc, s.l) } } W.adv(opt.impMs ?? 0); return;
      case 'from': { const m = importMod(s.n, s.l); for (const [n, as] of s.ns) { if (n === '*') { Object.entries(m.a).forEach(([k, v]) => assign({ k: 'name', n: k }, v, sc, s.l)); continue } if (!(n in m.a)) throw new PyErr('ImportError', `الوحدة ${s.n} ليس فيها «${n}».${m.hint ? ' ' + m.hint(n) : ''}`, s.l); assign({ k: 'name', n: as || n }, m.a[n], sc, s.l) } return }
      case 'try': { try { execB(s.b, sc) } catch (e) { if (!(e instanceof PyErr) || e.type === 'Timeout' || e.type === 'SyntaxError') throw e; const h = s.hs.find(h => { if (!h.ty) return true; const tv = ev_(h.ty, sc); const ts = tv instanceof PyTup ? tv.a : [tv]; return ts.some(t => t && (t.n === e.type || t.n === 'Exception' || (e.cls && clsChain(e.cls).includes(t.n)) || (t.n === 'OSError' && /Serial|OSError/.test(e.type)) || (t.n === 'ValueError' && e.type === 'UnicodeDecodeError'))) }); if (!h) throw e; if (h.nm) sc.v.set(h.nm, pyStr(e.message)); execB(h.b, sc); return } finally { if (s.fin) execB(s.fin, sc) } if (s.els) execB(s.els, sc); return }
      case 'with': { const o = ev_(s.e, sc); const v = o instanceof PyObj && o.a.__enter ? o.a.__enter() : o; if (s.nm) assign(s.nm, v, sc, s.l); try { execB(s.b, sc) } finally { if (o instanceof PyObj && o.a.__exit) o.a.__exit() } return }
      case 'del': { const t = s.t; if (t.k === 'sub') { const o = ev_(t.o, sc), i = ev_(t.i, sc); if (Array.isArray(o)) { let k = pyN(i); if (k < 0) k += o.length; if (k < 0 || k >= o.length) throw new PyErr('IndexError', 'الموقع خارج القائمة.', s.l); o.splice(k, 1) } else if (o instanceof PyDict) { if (!o.m.delete(pyKey(i))) throw new PyErr('KeyError', `المفتاح ${pyRepr(i)} غير موجود.`, s.l) } } else if (t.k === 'name') sc.v.delete(t.n); return }
      case 'assert': if (!pyTruth(ev_(s.c, sc))) throw new PyErr('AssertionError', s.m ? pyStr(ev_(s.m, sc)) : 'الشرط في assert لم يتحقّق.', s.l); return;
      case 'raise': { const v = s.e ? ev_(s.e, sc) : null; if (v instanceof PyErr) { v.line = s.l; throw v } if (v instanceof PyType) { const e = new PyErr(v.n, '', s.l); e.user = 1; throw e } if (v instanceof PyCls) { const e = call(v, [], {}, s.l); if (e instanceof PyErr) { e.line = s.l; throw e } } throw new PyErr('RuntimeError', pyStr(v), s.l) }
    }
    throw new PyErr('SyntaxError', 'جملة غير مدعومة', s.l) }
  res.call = (n, a) => { const f = G.get(n); if (!f) throw new PyErr('NameError', `لم تعرّف الدالة ${n}().`, 0); const r = call(f, a, {}, f.l || 0); return r instanceof PyCoro ? runCoro(r, 0) : r };
  res.callFn = call;
  res.ev = src => { const p = pyParse(src); const last = p.pop(); execB(p, gsc); if (!last) return null; if (last.k !== 'expr') { exec(last, gsc); return null } return ev_(last.e, gsc) };
  try { if (opt._fix) opt._fix({ callFn: call, runCoro }); const prog = pyParse(src); res.ast = prog; execB(prog, gsc); if (opt.after) opt.after(res) }
  catch (e) { if (e instanceof PyStop) { res.stopped = 1 } else if (e instanceof PyErr) { res.err = e; if (!e.line) e.line = curL } else if (e === PYCTL.brk || e === PYCTL.cnt) { res.err = new PyErr('SyntaxError', 'break أو continue خارج حلقة.', curL) } else if (e instanceof PyRet) { res.err = new PyErr('SyntaxError', 'return خارج دالة.', curL) } else { res.err = new PyErr('InternalError', 'خطأ داخلي في المحاكي: ' + (e && e.message), curL); res.err.js = e } }
  W.adv = adv0; res.steps = steps; res.T = Math.min(T, Math.max(W.now, 1)); res.TT = T;
  return res }
const pyErrTxt = (e) => { const AR = { SyntaxError: 'خطأ في الكتابة', IndentationError: 'خطأ في الإزاحة', NameError: 'اسم غير معروف', TypeError: 'نوع غير مناسب', ValueError: 'قيمة غير مناسبة', ZeroDivisionError: 'قسمة على صفر', IndexError: 'موقع خارج الحدود', KeyError: 'مفتاح غير موجود', AttributeError: 'خاصية غير موجودة', Timeout: 'حلقة لا تنتهي', EOFError: 'لا يوجد إدخال', ModuleNotFoundError: 'وحدة غير موجودة', JSONDecodeError: 'JSON غير صحيح', FileNotFoundError: 'الملف غير موجود', AttributeError2: '', ImportError: 'خطأ في الاستيراد', UnboundLocalError: 'متغير محلي بلا قيمة', OSError: 'خطأ في الجهاز', SerialException: 'خطأ في المنفذ', RuntimeWarning: 'تنبيه', SyntaxWarning: 'تنبيه', UnicodeDecodeError: 'بيانات مشوّهة', AssertionError: 'اختبار لم ينجح' };
  return `${e.type}${AR[e.type] ? ' (' + AR[e.type] + ')' : ''}${e.line ? ' في السطر ' + e.line : ''}: ${e.message || (e.user ? 'رفع البرنامج هذا الخطأ بنفسه (raise).' : '')}` };

/* ---------- الوحدات القياسية: math وtime وrandom وmatplotlib ---------- */
function stdMods(W, emitP, ev) {
  const f = v => pyFl(v), n1 = (nm, fn) => pyB(nm, (a, kw, l) => { if (!pyIsN(a[0])) throw new PyErr('TypeError', `math.${nm}() تحتاج عددًا، لا ${pyTA(a[0])}.`, l); return fn(...a.map(pyN), l) });
  const math = new PyMod('math', { pi: f(Math.PI), e: f(Math.E), inf: f(Infinity), sqrt: n1('sqrt', (x, l) => { if (x < 0) throw new PyErr('ValueError', 'لا يوجد جذر تربيعي لعدد سالب.', l); return f(Math.sqrt(x)) }), floor: n1('floor', x => Math.floor(x)), ceil: n1('ceil', x => Math.ceil(x)), sin: n1('sin', x => f(Math.sin(x))), cos: n1('cos', x => f(Math.cos(x))), tan: n1('tan', x => f(Math.tan(x))), atan2: n1('atan2', (y, x) => f(Math.atan2(y, x))), radians: n1('radians', x => f(x * Math.PI / 180)), degrees: n1('degrees', x => f(x * 180 / Math.PI)), hypot: n1('hypot', (...a) => f(Math.hypot(...a.filter(x => typeof x === 'number')))), dist: pyB('dist', (a, kw, l) => { const p = pyIter(a[0], l).map(pyN), q = pyIter(a[1], l).map(pyN); return f(Math.hypot(...p.map((v, i) => v - q[i]))) }), fabs: n1('fabs', x => f(Math.abs(x))), log: n1('log', x => f(Math.log(x))), exp: n1('exp', x => f(Math.exp(x))), isclose: pyB('isclose', a => Math.abs(pyN(a[0]) - pyN(a[1])) < 1e-9) });
  const time = new PyMod('time', { sleep: pyB('sleep', (a, kw, l) => { if (!pyIsN(a[0])) throw new PyErr('TypeError', `time.sleep() تحتاج عددًا بالثواني، لا ${pyTA(a[0])}.`, l); const s = pyN(a[0]); if (s > 30) throw new PyErr('ValueError', `time.sleep(${s}) انتظار ${s} ثانية! الوحدة بالثواني وليست بالمللي ثانية. هل قصدت time.sleep(${s / 1000})؟`, l); W.adv(Math.max(0, s * 1000)); return null }), time: pyB('time', () => f(1700000000 + W.now / 1000)), monotonic: pyB('monotonic', () => f(W.now / 1000)), ticks_ms: pyB('ticks_ms', () => Math.round(W.now)) });
  let seed = W.seed || 42; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 };
  const random = new PyMod('random', { random: pyB('random', () => f(rnd())), randint: pyB('randint', (a) => Math.floor(rnd() * (pyN(a[1]) - pyN(a[0]) + 1)) + pyN(a[0])), choice: pyB('choice', (a, kw, l) => { const xs = pyIter(a[0], l); if (!xs.length) throw new PyErr('IndexError', 'random.choice على قائمة فارغة.', l); return xs[Math.floor(rnd() * xs.length)] }), uniform: pyB('uniform', a => f(pyN(a[0]) + rnd() * (pyN(a[1]) - pyN(a[0])))), shuffle: pyB('shuffle', a => { const x = a[0]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[x[i], x[j]] = [x[j], x[i]] } return null }), seed: pyB('seed', a => { seed = pyN(a[0]) || 1; return null }) });
  const fig = () => W.fig || (W.fig = { s: [], t: '', xl: '', yl: '', hl: [] });
  const nums = (x, l) => pyIter(x, l).map(v => { if (!pyIsN(v)) throw new PyErr('TypeError', `الرسم يحتاج أعدادًا، ووجدت ${pyTA(v)}: ${pyRepr(v)}. حوّل القراءات إلى أعداد.`, l); return pyN(v) });
  const plt = new PyMod('matplotlib.pyplot', {
    plot: pyB('plot', (a, kw, l) => { const ys = nums(a.length > 1 && typeof a[1] !== 'string' ? a[1] : a[0], l), xs = a.length > 1 && typeof a[1] !== 'string' ? nums(a[0], l) : ys.map((_, i) => i); if (xs.length !== ys.length) throw new PyErr('ValueError', `طول قائمة x (${xs.length}) لا يساوي طول قائمة y (${ys.length}).`, l); fig().s.push({ k: 'line', xs, ys, lb: kw.label ? pyStr(kw.label) : '', c: kw.color ? pyStr(kw.color) : null }); return null }),
    scatter: pyB('scatter', (a, kw, l) => { const xs = nums(a[0], l), ys = nums(a[1], l); if (xs.length !== ys.length) throw new PyErr('ValueError', 'طول x لا يساوي طول y.', l); const c = kw.c !== undefined ? (Array.isArray(kw.c) ? kw.c.map(pyStr) : pyStr(kw.c)) : kw.color ? pyStr(kw.color) : null; fig().s.push({ k: 'sc', xs, ys, c, lb: kw.label ? pyStr(kw.label) : '' }); return null }),
    bar: pyB('bar', (a, kw, l) => { const xs = pyIter(a[0], l).map(pyStr), ys = nums(a[1], l); fig().s.push({ k: 'bar', xs, ys, c: kw.color ? pyStr(kw.color) : null }); return null }),
    title: pyB('title', a => { fig().t = pyStr(a[0]); return null }), xlabel: pyB('xlabel', a => { fig().xl = pyStr(a[0]); return null }), ylabel: pyB('ylabel', a => { fig().yl = pyStr(a[0]); return null }),
    axhline: pyB('axhline', (a, kw) => { fig().hl.push(pyN(a[0] ?? kw.y ?? 0)); return null }), legend: pyB('legend', () => { fig().lg = 1; return null }), grid: pyB('grid', () => null), figure: pyB('figure', () => null), xticks: pyB('xticks', () => null), ylim: pyB('ylim', a => { fig().yr = [pyN(a[0]), pyN(a[1])]; return null }),
    show: pyB('show', () => { const F = fig(); if (!F.s.length) return null; ev.push({ t: W.now, k: 'fig', f: JSON.parse(JSON.stringify(F)) }); W.shown = (W.shown || 0) + 1; W.lastFig = F; W.fig = null; return null }),
    savefig: pyB('savefig', () => { const F = fig(); ev.push({ t: W.now, k: 'fig', f: JSON.parse(JSON.stringify(F)) }); W.shown = (W.shown || 0) + 1; W.lastFig = F; return null })
  });
  const csv = new PyMod('csv', {});
  const jd = (x, ea, ind, d, l) => { const nl = ind !== null ? '\n' + ' '.repeat(ind * (d + 1)) : '', ce = ind !== null ? '\n' + ' '.repeat(ind * d) : '', sep = ind !== null ? ',' : ', ';
    if (x === null) return 'null'; if (x === true) return 'true'; if (x === false) return 'false'; if (typeof x === 'number') return String(x); if (x instanceof PyF) return pyFloatStr(x.v);
    if (typeof x === 'string') return '"' + x.replace(/[\\"\u0000-\u001f]|[^\u0000-\u007f]/g, c => c === '"' ? '\\"' : c === '\\' ? '\\\\' : c === '\n' ? '\\n' : c === '\r' ? '\\r' : c === '\t' ? '\\t' : (!ea && c.charCodeAt(0) > 127) ? c : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + '"';
    if (Array.isArray(x) || x instanceof PyTup) { const a = Array.isArray(x) ? x : x.a; return a.length ? '[' + nl + a.map(v => jd(v, ea, ind, d + 1, l)).join(sep + nl) + ce + ']' : '[]' }
    if (x instanceof PyDict) { const e = [...x.m.values()]; return e.length ? '{' + nl + e.map(([k, v]) => jd(typeof k === 'string' ? k : pyStr(k), ea, ind, d + 1, l) + ': ' + jd(v, ea, ind, d + 1, l)).join(sep + nl) + ce + '}' : '{}' }
    throw new PyErr('TypeError', `لا يمكن تحويل ${pyTA(x)} إلى JSON. JSON يقبل القواميس والقوائم والنصوص والأعداد وTrue/False/None فقط.`, l) };
  const jl = (s, l) => { let i = 0; const ws = () => { while (/\s/.test(s[i] || '')) i++ }, bad = () => { throw new PyErr('JSONDecodeError', `النص ليس JSON صحيحًا عند الحرف ${i + 1}. تذكّر: JSON يستعمل علامات التنصيص المزدوجة " وtrue/false/null بحروف صغيرة.`, l) };
    const val = () => { ws(); const c = s[i];
      if (c === '{') { i++; const d = new PyDict(); ws(); if (s[i] === '}') { i++; return d } for (;;) { ws(); if (s[i] !== '"') bad(); const k = str(); ws(); if (s[i] !== ':') bad(); i++; dSet(d, k, val()); ws(); if (s[i] === ',') { i++; continue } if (s[i] === '}') { i++; return d } bad() } }
      if (c === '[') { i++; const a = []; ws(); if (s[i] === ']') { i++; return a } for (;;) { a.push(val()); ws(); if (s[i] === ',') { i++; continue } if (s[i] === ']') { i++; return a } bad() } }
      if (c === '"') return str();
      const m = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(s.slice(i)); if (m) { i += m[0].length; return m[1] || m[2] ? pyFl(parseFloat(m[0])) : parseInt(m[0], 10) }
      for (const [w, v] of [['true', true], ['false', false], ['null', null]]) if (s.startsWith(w, i)) { i += w.length; return v } bad() };
    const str = () => { i++; let o = ''; while (i < s.length && s[i] !== '"') { if (s[i] === '\\') { i++; const e = s[i]; if (e === 'u') { o += String.fromCharCode(parseInt(s.substr(i + 1, 4), 16)); i += 4 } else o += { n: '\n', t: '\t', r: '\r' }[e] || e } else o += s[i]; i++ } if (s[i] !== '"') bad(); i++; return o };
    const v = val(); ws(); if (i < s.length) bad(); return v };
  const json = new PyMod('json', { dumps: pyB('dumps', (a, kw, l) => jd(a[0], kw.ensure_ascii === undefined ? true : pyTruth(kw.ensure_ascii), kw.indent === undefined || kw.indent === null ? null : pyN(kw.indent), 0, l)),
    loads: pyB('loads', (a, kw, l) => { const s = a[0] instanceof PyBytes ? a[0].s : a[0]; if (typeof s !== 'string') throw new PyErr('TypeError', `json.loads() تحتاج نصًّا، لا ${pyTA(s)}.`, l); return jl(s, l) }),
    dump: pyB('dump', (a, kw, l) => { const f = a[1]; if (!(f instanceof PyObj) || !f.a.write) throw new PyErr('TypeError', 'json.dump(البيانات, الملف): المعامل الثاني ملف مفتوح للكتابة.', l); f.a.write([jd(a[0], kw.ensure_ascii === undefined ? true : pyTruth(kw.ensure_ascii), kw.indent === undefined || kw.indent === null ? null : pyN(kw.indent), 0, l)], {}, l); return null }),
    load: pyB('load', (a, kw, l) => { const f = a[0]; if (!(f instanceof PyObj) || !f.a.read) throw new PyErr('TypeError', 'json.load(الملف): المعامل ملف مفتوح للقراءة.', l); return jl(f.a.read([], {}, l), l) }) });
  return { math, time, random, json, 'matplotlib.pyplot': plt }
}

/* ---------- دوال النصوص والقوائم والقواميس ---------- */
function pyMeth(o, n, l, call) {
  const M = (f) => pyB(n, f);
  if (typeof o === 'string') {
    const t = { upper: () => o.toUpperCase(), splitlines: () => o.split(/\r?\n/).filter((x, i, a) => !(i === a.length - 1 && x === '')), lower: () => o.toLowerCase(), title: () => o.replace(/\b\w/g, c => c.toUpperCase()), capitalize: () => o.charAt(0).toUpperCase() + o.slice(1).toLowerCase(),
      strip: (a) => a[0] ? o.replace(new RegExp(`^[${pyEsc(a[0])}]+|[${pyEsc(a[0])}]+$`, 'g'), '') : o.trim(), lstrip: () => o.replace(/^\s+/, ''), rstrip: () => o.replace(/\s+$/, ''),
      split: (a, kw, l) => { const sp = a[0] ?? kw.sep ?? null, mx = a[1] !== undefined ? pyN(a[1]) : -1; if (sp === null) return o.trim() === '' ? [] : o.trim().split(/\s+/); if (typeof sp !== 'string') throw new PyErr('TypeError', 'split() تأخذ نصًّا فاصلًا مثل split(",").', l); if (sp === '') throw new PyErr('ValueError', 'الفاصل في split لا يكون نصًّا فارغًا.', l); const ps = o.split(sp); if (mx >= 0 && ps.length > mx + 1) return [...ps.slice(0, mx), ps.slice(mx).join(sp)]; return ps },
      replace: a => o.split(pyStr(a[0])).join(pyStr(a[1])), startswith: a => o.startsWith(pyStr(a[0])), endswith: a => o.endsWith(pyStr(a[0])), find: a => o.indexOf(pyStr(a[0])), index: (a, kw, l) => { const i = o.indexOf(pyStr(a[0])); if (i < 0) throw new PyErr('ValueError', `النص ${pyRepr(a[0])} غير موجود.`, l); return i }, count: a => o.split(pyStr(a[0])).length - 1,
      isdigit: () => /^\d+$/.test(o), isalpha: () => /^[^\W\d_]+$/u.test(o), isnumeric: () => /^\d+$/.test(o), isspace: () => /^\s+$/.test(o), isupper: () => o === o.toUpperCase() && /[A-Z]/.test(o), islower: () => o === o.toLowerCase() && /[a-z]/.test(o),
      join: (a, kw, l) => pyIter(a[0], l).map(x => { if (typeof x !== 'string') throw new PyErr('TypeError', `join() تجمع نصوصًا فقط، ووجدت ${pyTA(x)}. حوّل كل عنصر بـ str().`, l); return x }).join(o),
      encode: () => new PyBytes(unescape(encodeURIComponent(o))), zfill: a => o.padStart(pyN(a[0]), '0'), center: a => pyFmt(o, '^' + pyN(a[0])), ljust: a => o.padEnd(pyN(a[0])), rjust: a => o.padStart(pyN(a[0])),
      format: (a, kw, l) => { let k = 0; return o.replace(/\{\{|\}\}|\{([^{}:]*)(?::([^{}]*))?\}/g, (m, nm, sp) => { if (m === '{{') return '{'; if (m === '}}') return '}'; const v = nm === '' || nm === undefined ? a[k++] : /^\d+$/.test(nm) ? a[+nm] : kw[nm]; if (v === undefined) throw new PyErr('IndexError', 'عدد { } في format أكثر من القيم.', l); return sp ? pyFmt(v, sp, l) : pyStr(v) }) } };
    if (t[n]) return M(t[n]) }
  if (Array.isArray(o)) {
    const t = { append: (a, kw, l) => { if (a.length !== 1) throw new PyErr('TypeError', `append() تضيف عنصرًا واحدًا، وأعطيتها ${a.length}. لإضافة أكثر استعملها أكثر من مرة أو استعمل extend([...]).`, l); o.push(a[0]); return null }, extend: (a, kw, l) => { o.push(...pyIter(a[0], l)); return null }, insert: a => { o.splice(pyN(a[0]), 0, a[1]); return null },
      pop: (a, kw, l) => { if (!o.length) throw new PyErr('IndexError', 'pop() من قائمة فارغة.', l); let i = a.length ? pyN(a[0]) : o.length - 1; if (i < 0) i += o.length; if (i < 0 || i >= o.length) throw new PyErr('IndexError', 'موقع pop خارج القائمة.', l); return o.splice(i, 1)[0] },
      remove: (a, kw, l) => { const i = o.findIndex(x => pyEq(x, a[0])); if (i < 0) throw new PyErr('ValueError', `العنصر ${pyRepr(a[0])} غير موجود في القائمة.`, l); o.splice(i, 1); return null },
      index: (a, kw, l) => { const i = o.findIndex(x => pyEq(x, a[0])); if (i < 0) throw new PyErr('ValueError', `العنصر ${pyRepr(a[0])} غير موجود في القائمة.`, l); return i }, count: a => o.filter(x => pyEq(x, a[0])).length,
      sort: (a, kw, l) => { const key = kw.key ? (x => call(kw.key, [x], {}, l)) : (x => x); const ks = o.map((x, i) => [key(x), i, x]); ks.sort((p, q) => pyCmp(p[0], q[0], l) || p[1] - q[1]); if (kw.reverse && pyTruth(kw.reverse)) ks.reverse(); ks.forEach((k, i) => o[i] = k[2]); return null },
      reverse: () => { o.reverse(); return null }, clear: () => { o.length = 0; return null }, copy: () => o.slice() };
    if (t[n]) return M(t[n]) }
  if (o instanceof PyTup) { const t = { index: (a, kw, l) => { const i = o.a.findIndex(x => pyEq(x, a[0])); if (i < 0) throw new PyErr('ValueError', 'غير موجود.', l); return i }, count: a => o.a.filter(x => pyEq(x, a[0])).length }; if (t[n]) return M(t[n]) }
  if (o instanceof PyDict) {
    const t = { get: a => { const v = dGet(o, a[0]); return v === undefined ? (a[1] ?? null) : v }, keys: () => [...o.m.values()].map(e => e[0]), values: () => [...o.m.values()].map(e => e[1]), items: () => [...o.m.values()].map(e => new PyTup([e[0], e[1]])),
      pop: (a, kw, l) => { const k = pyKey(a[0]), e = o.m.get(k); if (!e) { if (a.length > 1) return a[1]; throw new PyErr('KeyError', `المفتاح ${pyRepr(a[0])} غير موجود.`, l) } o.m.delete(k); return e[1] }, update: a => { a[0].m.forEach(([k, v]) => dSet(o, k, v)); return null }, setdefault: a => { const v = dGet(o, a[0]); if (v !== undefined) return v; dSet(o, a[0], a[1] ?? null); return a[1] ?? null }, clear: () => { o.m.clear(); return null }, copy: () => { const d = new PyDict(); o.m.forEach(([k, v]) => dSet(d, k, v)); return d } };
    if (t[n]) return M(t[n]) }
  if (o instanceof PyBytes) {
    const t = { decode: (a, kw, l) => { if (/[\x80-\xff]/.test(o.s)) { try { return decodeURIComponent(escape(o.s)) } catch (e) { throw new PyErr('UnicodeDecodeError', 'وصلت بايتات مشوّهة لا تُقرأ نصًّا. السبب الأشيع: سرعة المنفذ في بايثون (baudrate) لا تساوي السرعة في Serial.begin(...) على اللوحة.', l) } } return o.s },
      strip: () => new PyBytes(o.s.trim()), split: (a, kw, l) => { if (typeof a[0] === 'string') throw new PyErr('TypeError', `لا يمكن تقسيم بايتات bytes بفاصل نصّي ${pyRepr(a[0])}. حوّل البايتات إلى نص أولًا: line = ser.readline().decode().strip()`, l); return o.s.split(a[0] ? a[0].s : /\s+/).map(x => new PyBytes(x)) }, startswith: (a, kw, l) => { if (typeof a[0] === 'string') throw new PyErr('TypeError', 'حوّل البايتات إلى نص بـ .decode() قبل startswith.', l); return o.s.startsWith(a[0].s) } };
    if (t[n]) return M(t[n]) }
  if (pyIsN(o)) { if (n === 'is_integer' && o instanceof PyF) return M(() => Number.isInteger(o.v)); if (n === 'real') return o }
  return null }
const pyEsc = s => String(s).replace(/[\\\]^-]/g, '\\$&');

/* ================== عوالم المحاكاة ================== */
/* روبوت الشبكة: from robot import * */
const GDIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], GCH = { '^': 0, '>': 1, 'v': 2, '<': 3 };
function gridWorld(b) {
  const rows = b.grid.map(r => r.split('')), H = rows.length, Wd = rows[0].length; let x = 0, y = 0, d = 1; const coins = new Set();
  rows.forEach((r, j) => r.forEach((c, i) => { if (GCH[c] !== undefined) { x = i; y = j; d = GCH[c] } if (c === 'c') coins.add(i + ',' + j) }));
  const W = { now: 0, ev: [], g: { x, y, d, got: 0, coins: new Set(coins), moves: 0, crash: 0 }, rows, H, Wd, kind: 'grid' };
  const g = W.g, ms = b.ms || 400, wall = (i, j) => i < 0 || j < 0 || i >= Wd || j >= H || rows[j][i] === '#';
  const pe = () => W.ev.push({ t: W.now, k: 'g', x: g.x, y: g.y, d: g.d, got: g.got, cs: [...g.coins] });
  pe();
  const A = (n, f) => pyB(n, (a, kw, l) => { const r = f(a, l); W.adv(ms); pe(); return r === undefined ? null : r });
  const Q = (n, f) => pyB(n, (a, kw, l) => { W.adv(20); return f(a, l) });
  const api = {
    move: A('move', (a, l) => { const [dx, dy] = GDIR[g.d]; const n = a.length ? pyN(a[0]) : 1; for (let k = 0; k < n; k++) { if (wall(g.x + dx, g.y + dy)) { g.crash = 1; W.ev.push({ t: W.now, k: 'crash' }); throw new PyErr('RobotCrash', `اصطدم الروبوت بجدار! تحقّق من الطريق قبل move()، مثلًا بـ if front_is_clear():`, l) } g.x += dx; g.y += dy; g.moves++; if (n > 1) { W.adv(ms); pe() } } }),
    turn_left: A('turn_left', () => { g.d = (g.d + 3) % 4 }), turn_right: A('turn_right', () => { g.d = (g.d + 1) % 4 }),
    front_is_clear: Q('front_is_clear', () => !wall(g.x + GDIR[g.d][0], g.y + GDIR[g.d][1])),
    right_is_clear: Q('right_is_clear', () => { const e = GDIR[(g.d + 1) % 4]; return !wall(g.x + e[0], g.y + e[1]) }),
    left_is_clear: Q('left_is_clear', () => { const e = GDIR[(g.d + 3) % 4]; return !wall(g.x + e[0], g.y + e[1]) }),
    at_goal: Q('at_goal', () => rows[g.y][g.x] === 'G'), on_coin: Q('on_coin', () => g.coins.has(g.x + ',' + g.y)),
    pick: A('pick', (a, l) => { const k = g.x + ',' + g.y; if (!g.coins.has(k)) throw new PyErr('RobotError', 'لا توجد قطعة نقدية هنا لالتقاطها. تحقّق أولًا بـ if on_coin():', l); g.coins.delete(k); g.got++ }),
    coins: Q('coins', () => g.got) };
  return { W, mods: { robot: new PyMod('robot', api) } } }

/* ساحة الروبوت المتحرّك (SPIKE Prime وmBot) */
function arenaInit(b, kind) {
  const A = b.arena || {}, s = A.start || [20, 40, 0];
  const W = { now: 0, ev: [], kind, A: { w: A.w || 120, h: A.h || 80, walls: A.walls || [], zones: A.zones || [], obs: A.obs || [] }, r: { x: s[0], y: s[1], h: s[2] || 0, vl: 0, vr: 0 }, hit: 0, path: [], track: kind === 'mbot' ? 11.5 : 11.2, rad: kind === 'mbot' ? 8 : 8, minD: 1e9, lastPe: -1e9, mx: null, stalls: 0 };
  W.ev.push({ t: 0, k: 'pose', x: W.r.x, y: W.r.y, h: W.r.h });
  const obsAt = t => W.A.obs.filter(o => t >= (o[4] ?? 0) && t < (o[5] ?? 1e12)).map(o => o.slice(0, 4));
  W.rects = () => [...W.A.walls, ...obsAt(W.now)];
  const coll = (x, y) => { const R = W.rad; if (x < R || y < R || x > W.A.w - R || y > W.A.h - R) return 1; return W.rects().some(([a, c, w, h]) => { const px = Math.max(a, Math.min(x, a + w)), py = Math.max(c, Math.min(y, c + h)); return Math.hypot(x - px, y - py) < R }) };
  W.ray = (ox, oy, h, max) => { const dx = Math.cos(h * Math.PI / 180), dy = Math.sin(h * Math.PI / 180); let best = max;
    const segs = [[0, 0, W.A.w, W.A.h], ...W.rects()]; segs.forEach(([a, c, w, hh], k) => { const xs = [a, a + w], ys = [c, c + hh];
      xs.forEach(X => { if (Math.abs(dx) < 1e-9) return; const t = (X - ox) / dx; if (t <= 0) return; const Y = oy + t * dy; if (Y >= c - 1e-6 && Y <= c + hh + 1e-6 && t < best) best = t });
      ys.forEach(Y => { if (Math.abs(dy) < 1e-9) return; const t = (Y - oy) / dy; if (t <= 0) return; const X = ox + t * dx; if (X >= a - 1e-6 && X <= a + w + 1e-6 && t < best) best = t }) }); return best };
  W.front = () => { const r = W.r, h = r.h * Math.PI / 180; return [r.x + Math.cos(h) * 6, r.y + Math.sin(h) * 6] };
  W.dist = () => { const [fx, fy] = W.front(); return W.ray(fx, fy, W.r.h, 500) };
  W.floor = (off = 5) => { const r = W.r, h = r.h * Math.PI / 180, x = r.x + Math.cos(h) * off, y = r.y + Math.sin(h) * off; let c = 'white'; for (const z of W.A.zones) if (x >= z[0] && x <= z[0] + z[2] && y >= z[1] && y <= z[1] + z[3]) c = z[4]; return c };
  W.adv = ms => { const r = W.r; let left = ms; while (left > 1e-9) { const dt = Math.min(10, left); left -= dt; W.now += dt;
      if (r.vl || r.vr) { const v = (r.vl + r.vr) / 2, w = (r.vl - r.vr) / W.track, h = r.h * Math.PI / 180, s = dt / 1000; const nh = h + w * s, nx = r.x + v * Math.cos(h + w * s / 2) * s, ny = r.y + v * Math.sin(h + w * s / 2) * s;
        if (coll(nx, ny)) { if (!W.hit) { W.hit = { t: W.now, x: r.x, y: r.y }; W.ev.push({ t: W.now, k: 'hit' }) } r.vl = r.vr = 0; if (W.onHit) W.onHit() } else { r.x = nx; r.y = ny; r.h = ((nh * 180 / Math.PI) % 360 + 540) % 360 - 180 } }
      const d = W.dist(); if (d < W.minD) W.minD = d;
      if (W.now - W.lastPe >= 40) { W.lastPe = W.now; W.ev.push({ t: W.now, k: 'pose', x: r.x, y: r.y, h: r.h }) } }
    W.ev.push({ t: W.now, k: 'pose', x: r.x, y: r.y, h: r.h }); if (W.tick) W.tick() };
  return W }
/* SPIKE Prime: الوحدات hub وmotor وmotor_pair وrunloop والحسّاسات */
const SPC = { BLACK: 0, MAGENTA: 1, PURPLE: 2, BLUE: 3, AZURE: 4, TURQUOISE: 5, GREEN: 6, YELLOW: 7, ORANGE: 8, RED: 9, WHITE: 10, UNKNOWN: -1 };
const SPCN = { black: 0, magenta: 1, purple: 2, blue: 3, azure: 4, green: 6, yellow: 7, orange: 8, red: 9, white: 10 };
const SPIMG = { IMAGE_HEART: '0101011111111110111000100', IMAGE_HAPPY: '1101111011000001000101110', IMAGE_SAD: '1101111011000000111010001', IMAGE_YES: '0000000001000101010000100', IMAGE_NO: '1000101010001000101010001', IMAGE_ARROW_N: '0010001110101010010000100', IMAGE_ARROW_S: '0010000100101010111000100', IMAGE_ARROW_E: '0010000010111110001000100', IMAGE_ARROW_W: '0010001000111110100000100', IMAGE_SMILE: '0000000000000001000101110', IMAGE_SQUARE: '1111110001100011000111111', IMAGE_TRIANGLE: '0000000100010101111100000', IMAGE_TARGET: '0010001010100010101000100', IMAGE_SKULL: '0111010101111110111001110', IMAGE_SURPRISED: '0101000000001000101000100', IMAGE_CONFUSED: '0000001010000000101010101', IMAGE_ASLEEP: '0000011011000000111000000', IMAGE_DIAMOND: '0010001010100010101000100', IMAGE_CHESSBOARD: '0101010101010101010101010', IMAGE_GO_RIGHT: '0010000110111110011000100', IMAGE_GO_LEFT: '0010001100111110110000100', IMAGE_CLOCK12: '0010000100001000000000000' };
function spikeWorld(b) {
  const W = arenaInit(b, 'spike'), P = Object.assign({ A: 'left', B: 'right' }, b.ports || {}), PN = ['A', 'B', 'C', 'D', 'E', 'F'];
  const items = (b.items || []).map(x => Object.assign({}, x)); W.items = items; W.ii = 0; W.gate = 0; W.mot = {}; W.sorted = [];
  const port = new PyMod('port', Object.fromEntries(PN.map((p, i) => [p, i])));
  const pp = (v, l, need, fn) => { if (!pyIsN(v) || v instanceof PyF || pyN(v) < 0 || pyN(v) > 5) throw new PyErr('TypeError', `${fn}() تحتاج منفذًا مثل port.A، لا ${pyRepr(v)}.`, l); const n = PN[pyN(v)], d = P[n]; if (!need.includes(d)) { const has = Object.entries(P).filter(([k, t]) => need.includes(t)).map(([k]) => 'port.' + k); throw new PyErr('OSError', `[Errno 19] ENODEV: لا يوجد ${need.includes('dist') ? 'حسّاس مسافة' : need.includes('color') ? 'حسّاس ألوان' : need.includes('force') ? 'حسّاس قوة' : 'محرّك'} موصول بالمنفذ port.${n}.${has.length ? ' الموصول في هذا النموذج: ' + has.join(' و') + '.' : ''}`, l) } return n };
  const mxSet = v => { W.mx = v; W.ev.push({ t: W.now, k: 'mx', v }) };
  const aw = (n, f, bg) => pyB(n, (a, kw, l) => { const w = new PyAw(() => { const r = f(a, kw, l); return r === undefined ? 0 : r }, n); if (bg) w.bg = () => { bg(a, kw, l); return null }; return w });
  const spd = (v, l) => { const x = pyN(v); if (Math.abs(x) > 1110) W.ev.push({ t: W.now, k: 'warn', m: 'vmax' }); return Math.max(-1110, Math.min(1110, x)) };
  const deg2cm = d => d / 360 * 17.6;
  let pair = null;
  const wheels = (st, v) => { st = Math.max(-100, Math.min(100, st)); let l = v, r = v; if (st > 0) r = v * (1 - st / 50); else if (st < 0) l = v * (1 + st / 50); return [l, r] };
  const drive = (lv, rv, ms) => { W.r.vl = deg2cm(lv); W.r.vr = deg2cm(rv); W.ev.push({ t: W.now, k: 'wh', l: lv, r: rv }); if (ms !== undefined) { const h0 = W.hit; W.adv(ms); W.r.vl = W.r.vr = 0; W.ev.push({ t: W.now, k: 'wh', l: 0, r: 0 }) } };
  const needPair = (pr, l) => { if (!pair) throw new PyErr('RuntimeError', 'لم تُعرّف زوج المحرّكات. أضف قبل الحركة: motor_pair.pair(motor_pair.PAIR_1, port.A, port.B)', l); if (pyN(pr) !== pair.id) throw new PyErr('RuntimeError', 'هذا الزوج لم يُعرّف. استعمل motor_pair.PAIR_1 الذي عرّفته بـ pair().', l) };
  const vel = (kw, a, i) => kw.velocity !== undefined ? pyN(kw.velocity) : a[i] !== undefined ? pyN(a[i]) : 360;
  const motor_pair = new PyMod('motor_pair', { PAIR_1: 0, PAIR_2: 1, PAIR_3: 2,
    pair: pyB('pair', (a, kw, l) => { const L = pp(a[1], l, ['left', 'right', 'motor'], 'motor_pair.pair'), R = pp(a[2], l, ['left', 'right', 'motor'], 'motor_pair.pair'); if (P[L] !== 'left' || P[R] !== 'right') throw new PyErr('RuntimeError', `في هذا الروبوت المحرّك الأيسر على port.${Object.keys(P).find(k => P[k] === 'left')} والأيمن على port.${Object.keys(P).find(k => P[k] === 'right')}. الترتيب في pair: الأيسر ثم الأيمن.`, l); pair = { id: pyN(a[0]) }; return null }),
    unpair: pyB('unpair', () => { pair = null; return null }),
    move: pyB('move', (a, kw, l) => { needPair(a[0], l); const [lv, rv] = wheels(pyN(a[1] ?? 0), spd(vel(kw, a, 2), l)); drive(lv, rv); return null }),
    move_tank: pyB('move_tank', (a, kw, l) => { needPair(a[0], l); drive(spd(a[1], l), spd(a[2], l)); return null }),
    stop: pyB('stop', (a, kw, l) => { needPair(a[0], l); drive(0, 0); return null }),
    move_for_degrees: aw('motor_pair.move_for_degrees', (a, kw, l) => { needPair(a[0], l); const dg = pyN(a[1]), st = pyN(a[2] ?? kw.steering ?? 0), v = Math.abs(spd(vel(kw, a, 3), l)); if (!v) return; let [lv, rv] = wheels(st, v); const sg = Math.sign(dg) || 1; lv *= sg; rv *= sg; const mx = Math.max(Math.abs(lv), Math.abs(rv)); drive(lv, rv, Math.abs(dg) / mx * 1000) }),
    move_for_time: aw('motor_pair.move_for_time', (a, kw, l) => { needPair(a[0], l); const [lv, rv] = wheels(pyN(a[2] ?? kw.steering ?? 0), spd(vel(kw, a, 3), l)); drive(lv, rv, pyN(a[1])) }),
    move_tank_for_degrees: aw('motor_pair.move_tank_for_degrees', (a, kw, l) => { needPair(a[0], l); const dg = Math.abs(pyN(a[1])), lv = spd(a[2], l), rv = spd(a[3], l), mx = Math.max(Math.abs(lv), Math.abs(rv)); if (!mx) return; drive(lv, rv, dg / mx * 1000) }),
    move_tank_for_time: aw('motor_pair.move_tank_for_time', (a, kw, l) => { needPair(a[0], l); drive(spd(a[1], l), spd(a[2], l), pyN(a[3])) }) });
  const mpos = n => W.mot[n] || (W.mot[n] = { a: 0 });
  const motEv = n => W.ev.push({ t: W.now, k: 'mot', p: n, a: mpos(n).a });
  const turnMot = (n, deg, v) => { const m = mpos(n), T = Math.abs(deg) / Math.max(1, Math.abs(v)) * 1000, st = 8; const a0 = m.a; for (let k = 1; k <= st; k++) { W.adv(T / st); m.a = a0 + deg * k / st; motEv(n) } if (P[n] === 'pusher' && Math.abs(deg) >= 180) pushItem() };
  const pushItem = () => { const it = items[W.ii]; if (!it) { W.ev.push({ t: W.now, k: 'push0' }); return } const bin = (b.bins || []).reduce((best, bn) => Math.abs(((W.gate - bn[0]) % 360 + 540) % 360 - 180) < Math.abs(((W.gate - best[0]) % 360 + 540) % 360 - 180) ? bn : best, (b.bins || [[0, '?']])[0]); W.sorted.push({ i: W.ii, to: bin[1], ok: bin[1] === it.lab }); W.ev.push({ t: W.now, k: 'drop', i: W.ii, to: bin[1], ok: bin[1] === it.lab }); W.ii++; W.adv(400) };
  const motor = new PyMod('motor', { READY: 0, RUNNING: 1, STALLED: 2,
    run_for_degrees: aw('motor.run_for_degrees', (a, kw, l) => { const n = pp(a[0], l, ['motor', 'gate', 'pusher', 'left', 'right'], 'motor.run_for_degrees'); const v = spd(vel(kw, a, 2), l); turnMot(n, pyN(a[1]) * Math.sign(v || 1), v) }),
    run_for_time: aw('motor.run_for_time', (a, kw, l) => { const n = pp(a[0], l, ['motor', 'gate', 'pusher', 'left', 'right'], 'motor.run_for_time'); const v = spd(vel(kw, a, 2), l); turnMot(n, v * pyN(a[1]) / 1000, v) }),
    run_to_absolute_position: aw('motor.run_to_absolute_position', (a, kw, l) => { const n = pp(a[0], l, ['motor', 'gate', 'pusher'], 'motor.run_to_absolute_position'); const tg = pyN(a[1]), v = spd(vel(kw, a, 2), l); const m = mpos(n), cur = ((m.a % 360) + 540) % 360 - 180; let d = (((tg - cur) % 360) + 540) % 360 - 180; turnMot(n, d, v); if (P[n] === 'gate') { W.gate = ((m.a % 360) + 540) % 360 - 180 } }),
    run: pyB('run', (a, kw, l) => { const n = pp(a[0], l, ['motor', 'left', 'right'], 'motor.run'); W.ev.push({ t: W.now, k: 'motrun', p: n, v: pyN(a[1]) }); return null }),
    stop: pyB('stop', (a, kw, l) => { pp(a[0], l, ['motor', 'left', 'right', 'gate', 'pusher'], 'motor.stop'); return null }),
    relative_position: pyB('relative_position', (a, kw, l) => Math.round(mpos(pp(a[0], l, ['motor', 'gate', 'pusher', 'left', 'right'], 'motor.relative_position')).a)),
    absolute_position: pyB('absolute_position', (a, kw, l) => { const m = mpos(pp(a[0], l, ['motor', 'gate', 'pusher', 'left', 'right'], 'motor.absolute_position')); return Math.round(((m.a % 360) + 540) % 360 - 180) }),
    reset_relative_position: pyB('reset_relative_position', (a, kw, l) => { mpos(pp(a[0], l, ['motor', 'gate', 'pusher', 'left', 'right'], 'motor.reset_relative_position')).a = pyN(a[1] || 0); return null }) });
  const light_matrix = new PyMod('light_matrix', Object.assign({}, Object.fromEntries(Object.keys(SPIMG).map((k, i) => [k, 'IMG:' + k])), {
    write: aw('light_matrix.write', (a, kw, l) => { const s = pyStr(a[0]); mxSet(s); W.adv(Math.min(4000, 120 * s.length)) }, (a) => mxSet(pyStr(a[0]))),
    show_image: pyB('show_image', (a, kw, l) => { const v = a[0]; if (typeof v !== 'string' || !v.startsWith('IMG:')) throw new PyErr('TypeError', 'show_image() تأخذ صورة جاهزة مثل light_matrix.IMAGE_HAPPY.', l); mxSet(v); return null }),
    clear: pyB('clear', () => { mxSet(''); return null }), set_pixel: pyB('set_pixel', (a) => { let cur = typeof W.mx === 'string' && W.mx.startsWith('PX:') ? W.mx.slice(3).split('') : '0'.repeat(25).split(''); cur[pyN(a[1]) * 5 + pyN(a[0])] = pyN(a[2] ?? 100) > 0 ? '1' : '0'; mxSet('PX:' + cur.join('')); return null }) }));
  light_matrix.a.write.pn = 'write';
  const sound = new PyMod('sound', { beep: aw('sound.beep', (a, kw) => { W.ev.push({ t: W.now, k: 'beep', f: pyN(a[0] ?? 440) }); W.adv(pyN(a[1] ?? 500)) }, (a) => W.ev.push({ t: W.now, k: 'beep', f: pyN(a[0] ?? 440) })), stop: pyB('stop', () => null) });
  const btn = new PyMod('button', { LEFT: 1, RIGHT: 2, pressed: pyB('pressed', (a) => { const pr = (b.inp && b.inp.btn) || []; return pr.some(([t0, t1, w]) => W.now >= t0 && W.now < t1 && (w === undefined || w === pyN(a[0]))) ? 1 : 0 }) });
  const motion_sensor = new PyMod('motion_sensor', { tilt_angles: pyB('tilt_angles', () => new PyTup([Math.round(-W.r.h * 10), 0, 0])), reset_yaw: pyB('reset_yaw', () => { W.yaw0 = W.r.h; return null }) });
  const hub = new PyMod('hub', { port, light_matrix, sound, button: btn, motion_sensor, light: new PyMod('light', { color: pyB('color', () => null) }) });
  hub.hint = n => n === 'motor' || n === 'motor_pair' ? `${n} وحدة مستقلة: اكتب import ${n}` : '';
  const distance_sensor = new PyMod('distance_sensor', { distance: pyB('distance', (a, kw, l) => { pp(a[0], l, ['dist'], 'distance_sensor.distance'); W.adv(5); const d = W.dist() * 10; return d > 2000 || d < 40 ? -1 : Math.round(d) }) });
  const RGBI = { white: [1000, 1000, 1000, 1000], black: [40, 40, 40, 45], red: [900, 160, 140, 410], green: [140, 700, 220, 360], blue: [120, 220, 820, 390], yellow: [960, 880, 260, 700], orange: [960, 450, 150, 520], magenta: [800, 150, 600, 520], azure: [300, 700, 950, 650], purple: [400, 150, 700, 420] };
  const REFL = { white: 96, black: 8, red: 55, green: 30, blue: 26, yellow: 85, orange: 66, magenta: 50, azure: 60, purple: 30 };
  const curItem = () => P.C === 'color' && b.items ? items[W.ii] : null;
  const colSense = () => { if (b.items) { const it = items[W.ii]; return it ? it : null } return W.floor() };
  const color_sensor = new PyMod('color_sensor', {
    color: pyB('color', (a, kw, l) => { pp(a[0], l, ['color'], 'color_sensor.color'); W.adv(5); const c = colSense(); if (c === null) return -1; if (typeof c === 'object') return SPCN[c.c] ?? -1; return SPCN[c] ?? -1 }),
    reflection: pyB('reflection', (a, kw, l) => { pp(a[0], l, ['color'], 'color_sensor.reflection'); W.adv(5); if (!b.items) { const r = W.r, h = r.h * Math.PI / 180, cx = r.x + Math.cos(h) * (b.sOff || 5), cy = r.y + Math.sin(h) * (b.sOff || 5); let sm = 0, n = 0; for (let dx = -1; dx <= 1; dx += .5) for (let dy = -1; dy <= 1; dy += .5) { let c = 'white'; for (const z of W.A.zones) if (cx + dx >= z[0] && cx + dx <= z[0] + z[2] && cy + dy >= z[1] && cy + dy <= z[1] + z[3]) c = z[4]; sm += REFL[c] ?? 50; n++ } return Math.round(sm / n) } const c = colSense(); if (c === null) return 0; return REFL[typeof c === 'object' ? c.c : c] ?? 50 }),
    rgbi: pyB('rgbi', (a, kw, l) => { pp(a[0], l, ['color'], 'color_sensor.rgbi'); W.adv(5); const c = colSense(); if (c === null) return new PyTup([12, 10, 9, 8]); if (typeof c === 'object') return new PyTup(c.rgbi.slice()); return new PyTup(RGBI[c] || [500, 500, 500, 500]) }) });
  const force_sensor = new PyMod('force_sensor', { pressed: pyB('pressed', (a, kw, l) => { pp(a[0], l, ['force'], 'force_sensor.pressed'); W.adv(2); return ((b.inp && b.inp.force) || []).some(([t0, t1]) => W.now >= t0 && W.now < t1) }), force: pyB('force', (a, kw, l) => { pp(a[0], l, ['force'], 'force_sensor.force'); return ((b.inp && b.inp.force) || []).some(([t0, t1]) => W.now >= t0 && W.now < t1) ? 60 : 0 }) });
  const runloop = new PyMod('runloop', { run: null, sleep_ms: aw('runloop.sleep_ms', (a, kw, l) => { if (!pyIsN(a[0])) throw new PyErr('TypeError', 'sleep_ms() تحتاج عددًا بالمللي ثانية.', l); W.adv(pyN(a[0])) }), until: aw('runloop.until', (a, kw, l) => { let n = 0; while (!pyTruth(W.callFn(a[0], [], {}, l))) { W.adv(10); if (++n > 1e5) break } }) });
  const color = new PyMod('color', Object.assign({}, SPC));
  return { W, mods: { hub, motor, motor_pair, runloop, distance_sensor, color_sensor, force_sensor, color, 'hub.port': port, 'hub.light_matrix': light_matrix }, fix: R => { runloop.a.run = pyB('run', (a, kw, l) => { W.callFn = R.callFn; return R.runCoro(a[0], l) }) } } }

/* المنفذ التسلسلي: pyserial مع mBot أو Arduino افتراضي */
function serialWorld(b) {
  const kind = b.dev, W = kind === 'mbot' ? arenaInit(b, 'mbot') : { now: 0, ev: [], kind: 'ard' }; if (kind === 'ard') W.adv = ms => { W.now += ms; if (W.tick) W.tick() };
  const PORT = b.port || 'COM3', BAUD = b.baud || (kind === 'mbot' ? 115200 : 9600), BOOT = b.boot ?? 2000;
  W.ard = { led: 0, servo: 90, tone: 0, lcd: '', fan: 0, pump: 0 }; W.tx = []; W.rxq = []; W.open = 0; W.lost = 0;
  const sched = (b.rx || []).map(([t, s]) => ({ t, s })); let rxi = 0, buf = '', tbuf = '';
  const now = () => W.now;
  const pull = () => { while (rxi < sched.length && sched[rxi].t + (W.t0 || 0) <= W.now) { W.rxq.push(sched[rxi].s + '\r\n'); rxi++ } };
  const reply = (s, dt = 25) => { const at = W.now + dt; sched.splice(rxi, 0, { t: at - (W.t0 || 0), s }); sched.sort((p, q) => p.t - q.t) };
  const sp = 255;
  const cmd = (line) => { const c = line.trim(); W.ev.push({ t: W.now, k: 'cmd', s: c }); W.tx.push({ t: W.now, s: c });
    if (kind === 'mbot') { const m = /^([FBLRS])\s*(-?\d+)?$/i.exec(c), r = W.r; if (m) { const k = m[1].toUpperCase(), s = Math.max(0, Math.min(255, m[2] === undefined ? 150 : +m[2])), v = s / 255 * 30; if (k === 'F') { r.vl = r.vr = v } else if (k === 'B') { r.vl = r.vr = -v } else if (k === 'L') { r.vl = -v * .55; r.vr = v * .55 } else if (k === 'R') { r.vl = v * .55; r.vr = -v * .55 } else { r.vl = r.vr = 0 } W.ev.push({ t: W.now, k: 'wh', l: r.vl, r: r.vr }); return }
      if (/^D\??$/i.test(c)) { const d = W.dist(); reply('D:' + Math.min(400, Math.round(d))); return }
      if (/^N\??$/i.test(c)) { const L = W.floor(3) === 'black' ? 0 : 1; reply('N:' + (L ? 3 : 0)); return }
      if (/^T\s*\d+/i.test(c)) { W.ev.push({ t: W.now, k: 'beep', f: +c.replace(/\D/g, '') }); return }
      if (/^LED\s/i.test(c)) { W.ev.push({ t: W.now, k: 'rgb', v: c.slice(4) }); return }
      W.ev.push({ t: W.now, k: 'bad', s: c }); return }
    const m = /^([LSBPFW])\s*(-?\d+)$/i.exec(c);
    if (m) { const k = m[1].toUpperCase(), v = +m[2]; if (k === 'L') W.ard.led = v ? 1 : 0; else if (k === 'S') W.ard.servo = Math.max(0, Math.min(180, v)); else if (k === 'B') W.ard.tone = v; else if (k === 'P') W.ard.pwm = Math.max(0, Math.min(255, v)); else if (k === 'F') W.ard.fan = v ? 1 : 0; else if (k === 'W') W.ard.pump = v ? 1 : 0; W.ev.push({ t: W.now, k: 'ard', v: Object.assign({}, W.ard) }); if (b.echo) reply('OK ' + c, 10); return }
    if (/^R\??$/i.test(c) && b.onR) { reply(b.onR(W), 20); return }
    W.ev.push({ t: W.now, k: 'bad', s: c }) };
  const ser = (a, kw, l) => { const pn = a[0] ?? kw.port, bd = pyN(a[1] ?? kw.baudrate ?? 9600), to = kw.timeout !== undefined ? (kw.timeout === null ? null : pyN(kw.timeout)) : (a[2] !== undefined ? pyN(a[2]) : null);
    if (typeof pn !== 'string') throw new PyErr('TypeError', 'اسم المنفذ نص بين علامتي تنصيص، مثل "COM3".', l);
    if (pn !== PORT) throw new PyErr('SerialException', `لا يمكن فتح المنفذ '${pn}'. اللوحة في هذه التجربة على '${PORT}'. على جهازك تعرف اسم المنفذ من Thonny أو من «إدارة الأجهزة» في Windows (COM3، COM4...) أو /dev/ttyUSB0 في Linux.`, l);
    if (W.open && !b.reopen) throw new PyErr('SerialException', `المنفذ '${pn}' مفتوح ومشغول. يُفتح المنفذ مرة واحدة في أول البرنامج. وعلى جهازك أغلق شاشة المنفذ التسلسلي في Arduino IDE أو mBlock قبل تشغيل بايثون.`, l);
    W.open = 1; W.t0 = W.now + BOOT; W.bad = bd !== BAUD; W.ev.push({ t: W.now, k: 'open', p: pn, b: bd }); if (W.bad) W.ev.push({ t: W.now, k: 'warn', m: 'baud' });
    const rd = (l2) => { pull(); if (W.rxq.length) { W.adv(2); return W.rxq.shift() } const lim = to === null ? Infinity : to * 1000; let waited = 0;
      while (!W.rxq.length) { const nx = rxi < sched.length ? sched[rxi].t + (W.t0 || 0) - W.now : Infinity; if (nx === Infinity && to === null) throw new PyErr('SerialTimeout', 'البرنامج ينتظر سطرًا من اللوحة إلى الأبد، ولن يصل شيء. هل أرسلت السؤال (مثل D?) قبل readline()؟ أو ضع timeout=1 عند فتح المنفذ.', l2); const step = Math.min(nx, lim - waited); if (step === Infinity) { W.adv(1e9); break } if (waited + Math.max(step, 0) >= lim && nx > lim - waited) { W.adv(Math.max(0, lim - waited)); return '' } W.adv(Math.max(step, 1)); waited += Math.max(step, 1); pull() }
      return W.rxq.shift() };
    const garble = s => s.split('').map(c => c === '\n' ? '\n' : String.fromCharCode(0x80 + (c.charCodeAt(0) * 7) % 120)).join('');
    const S = { baudrate: bd, port: pn, is_open: true,
      write: pyB('write', (x, k2, l2) => { const d = x[0]; if (typeof d === 'string') throw new PyErr('TypeError', `ser.write() ترسل بايتات bytes لا نصًّا str. اكتب ser.write(b"${d.replace(/\n/g, '\\n')}") أو ser.write(${pyRepr(d)}.encode()).`, l2); if (!(d instanceof PyBytes)) throw new PyErr('TypeError', `ser.write() ترسل بايتات، لا ${pyTA(d)}. حوّل العدد إلى نص ثم إلى بايتات: ser.write(str(x).encode())`, l2);
        W.ev.push({ t: W.now, k: 'tx', s: d.s }); if (W.now < W.t0) { W.lost++; W.ev.push({ t: W.now, k: 'lost', s: d.s }); W.adv(1); return d.s.length } if (W.bad) { W.adv(1); return d.s.length }
        tbuf += d.s; let i; while ((i = tbuf.indexOf('\n')) >= 0) { cmd(tbuf.slice(0, i)); tbuf = tbuf.slice(i + 1) } W.adv(Math.max(1, d.s.length * 10000 / BAUD)); return d.s.length }),
      readline: pyB('readline', (x, k2, l2) => { const s = rd(l2); return new PyBytes(W.bad && s ? garble(s) : s) }),
      read_all: pyB('read_all', () => { pull(); const s = W.rxq.join(''); W.rxq = []; return new PyBytes(s) }),
      reset_input_buffer: pyB('reset_input_buffer', () => { pull(); W.rxq = []; return null }), flush: pyB('flush', () => null),
      close: pyB('close', () => { W.open = 0; S.is_open = false; W.ev.push({ t: W.now, k: 'close' }); if (kind === 'mbot') { W.r.vl = W.r.vr = 0 } return null }),
      __get: (n) => { if (n === 'in_waiting') { pull(); return W.rxq.join('').length } }, __enter: () => so, __exit: () => { W.open = 0 } };
    W.pend = () => tbuf; const so = new PyObj('Serial', S); return so };
  const serial = new PyMod('serial', { Serial: pyB('Serial', ser), SerialException: new PyType('SerialException'), SerialTimeoutException: new PyType('SerialTimeout') });
  serial.hint = n => n === 'serial' ? 'استعمل serial.Serial(...)' : '';
  return { W, mods: { serial } } }

/* تشغيل نشاط بايثون كاملًا: يبني العالم ثم المفسّر ثم يُرجع النتيجة */
function pyWorld(b, run) {
  const bb = Object.assign({}, b, run || {});
  let w = null; if (bb.dev === 'grid') w = gridWorld(bb); else if (bb.dev === 'spike') w = spikeWorld(bb); else if (bb.dev === 'mbot' || bb.dev === 'ard') w = serialWorld(bb); else w = { W: { now: 0, ev: [], kind: 'con' }, mods: {} };
  if (bb.files) w.W.files = Object.assign({}, bb.files);
  return [w, bb] }
function pyExec(code, b, run) {
  const [w, bb] = pyWorld(b, run); const W = w.W;
  const R = pyRun(code, { W, T: bb.T || 10000, inp: bb.inp || [], mods: w.mods, after: null, max: bb.max, printMs: bb.dev === 'spike' || bb.dev === 'mbot' || bb.dev === 'ard' ? 1 : 1, _fix: w.fix });
  return R }

/* ---------- فحص نشاط بايثون ---------- */
const pyJ = v => Array.isArray(v) ? v.map(pyJ) : typeof v === 'number' && !Number.isInteger(v) ? new PyF(v) : v && typeof v === 'object' && v.tup ? new PyTup(v.tup.map(pyJ)) : v && typeof v === 'object' && v.d ? (() => { const d = new PyDict(); Object.entries(v.d).forEach(([k, x]) => dSet(d, k, pyJ(x))); return d })() : v;
const pyNear = (a, b, tol = 1e-6) => { if (pyIsN(a) && pyIsN(b)) return Math.abs(pyN(a) - pyN(b)) <= tol; if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => pyNear(x, b[i], tol)); if (a instanceof PyTup && b instanceof PyTup) return pyNear(a.a, b.a, tol); if (a instanceof PyDict && b instanceof PyDict) return a.m.size === b.m.size && [...a.m.entries()].every(([k, [, v]]) => b.m.has(k) && pyNear(v, b.m.get(k)[1], tol)); return pyEq(a, b) };
function pyRunAll(code, b) {
  const runs = b.runs && b.runs.length ? b.runs : [{}]; let last = null;
  for (let i = 0; i < runs.length; i++) { const run = runs[i], [w, bb] = pyWorld(b, run), W = w.W;
    const r = pyRun(code, { W, T: bb.T || 10000, inp: Array.isArray(bb.inp) ? bb.inp : [], mods: w.mods, max: bb.max, _fix: w.fix }); r.b = bb; r.ri = i; r.code = code;
    const v = pyOk(bb, r, code); r.v = v; last = r;
    if (!v.ok) { if (runs.length > 1) v.m = `${run.n || 'التجربة ' + (i + 1)}${bb.inp && bb.inp.length ? ' (الإدخال: ' + bb.inp.join('، ') + ')' : ''}: ${v.m}`; return r } }
  return last }
function pyOk(b, r, code) {
  const W = r.W, out = r.out.join('\n'), bad = m => ({ ok: false, m });
  if (r.err) return bad('⛔ ' + pyErrTxt(r.err));
  const C = b.chk || [];
  for (const c of C) if (c[0] === 'code' && !new RegExp(c[1]).test(code)) return bad(c[2]);
  for (const c of C) if (c[0] === 'ncode' && new RegExp(c[1]).test(code)) return bad(c[2]);
  if (W.lost && !b.lostOk) return bad(`أُرسل ${W.lost} أمر قبل أن تجهز اللوحة، فضاع. عند فتح المنفذ تُعيد لوحة Arduino (وmBot) تشغيل نفسها، وتحتاج نحو ثانيتين. أضف time.sleep(2) بعد فتح المنفذ مباشرة.`);
  if (W.pend && W.pend() && !b.nlOk) return bad(`الأمر "${W.pend()}" لم يُنفّذ لأنه بلا \\n في آخره. اللوحة تقرأ الأمر حتى نهاية السطر، فاكتب مثلًا b"F150\\n".`);
  if (W.bad && W.tx && W.tx.length === 0 && W.ev.some(e => e.k === 'tx') && !b.badOk) return bad('اللوحة لم تفهم أي أمر: سرعة المنفذ (baudrate) في بايثون لا تساوي سرعة Serial.begin في كود اللوحة.');
  for (const c of C) { const [k] = c; let ok = true, m = c[c.length - 1];
    if (k === 'code' || k === 'ncode') continue;
    if (k === 'out') ok = new RegExp(c[1], 'm').test(out);
    else if (k === 'nout') ok = !new RegExp(c[1], 'm').test(out);
    else if (k === 'outn') ok = (out.match(new RegExp(c[1], 'gm')) || []).length === c[2];
    else if (k === 'lines') { const g = r.out.map(s => s.replace(/\s+$/, '')), w = c[1]; ok = g.length === w.length && w.every((x, i) => x === g[i]); if (!ok && !c[2]) { const i = w.findIndex((x, i) => x !== g[i]); m = i < 0 ? `عدد الأسطر المطبوعة ${g.length} والمطلوب ${w.length}.` : `السطر ${i + 1} من المخرجات: المطلوب «${w[i]}» لكن برنامجك طبع «${g[i] ?? 'لا شيء'}».` } }
    else if (k === 'var') { const v = r.glob.get(c[1]); ok = v !== undefined && pyNear(v, pyJ(c[2]), c[4] ?? 1e-6); if (!ok && !c[3]) m = v === undefined ? `لم تعرّف المتغير ${c[1]}.` : `قيمة ${c[1]} في نهاية البرنامج ${pyRepr(v)}، والمتوقّع ${pyRepr(pyJ(c[2]))}.` }
    else if (k === 'fn') { let v; try { if (!r.glob.has(c[1])) return bad(`لم تعرّف الدالة ${c[1]}(). اكتب def ${c[1]}(...):`); v = r.call(c[1], c[2].map(pyJ)) } catch (e) { return bad(e instanceof PyErr ? `عند اختبار ${c[1]}(${c[2].map(x => pyRepr(pyJ(x))).join(', ')}): ${pyErrTxt(e)}` : 'خطأ في اختبار الدالة.') }
      ok = pyNear(v, pyJ(c[3]), c[5] ?? 1e-6); if (!ok) m = `${c[4] ? c[4] + ' ' : ''}اختبرت ${c[1]}(${c[2].map(x => pyRepr(pyJ(x))).join(', ')}) فأرجعت ${pyRepr(v)}، والمتوقّع ${pyRepr(pyJ(c[3]))}.${v === null ? ' هل نسيت return؟ الطباعة print ليست إرجاعًا.' : ''}` }
    else if (k === 'ev') { let v; try { v = r.ev(c[1]) } catch (e) { return bad(e instanceof PyErr ? `${c[3] ? c[3] + ' ' : ''}عند اختبار ${c[1]}: ${pyErrTxt(e)}` : 'خطأ في الاختبار.') } ok = pyNear(v, pyJ(c[2]), c[4] ?? 1e-6); if (!ok) m = `${c[3] ? c[3] + ' ' : ''}اختبرت ${c[1]} فكانت النتيجة ${pyRepr(v)}، والمتوقّع ${pyRepr(pyJ(c[2]))}.` }
    else if (k === 'evok') { try { r.ev(c[1]); ok = false } catch (e) { ok = e instanceof PyErr && (!c[2] || e.type === c[2]) } }
    else if (k === 'motany') ok = W.ev.some(e => e.k === 'mot' && e.p === c[1] && Math.abs(e.a - c[2]) < 3);
    else if (k === 'motend') ok = W.mot && W.mot[c[1]] ? Math.abs(W.mot[c[1]].a - c[2]) < 3 : c[2] === 0;
    else if (k === 'goal') ok = W.rows[W.g.y][W.g.x] === 'G';
    else if (k === 'coins') ok = W.g.got >= c[1];
    else if (k === 'nohit') { ok = !W.hit; }
    else if (k === 'pos') ok = Math.hypot(W.r.x - c[1], W.r.y - c[2]) <= c[3];
    else if (k === 'head') ok = Math.abs(((W.r.h - c[1]) % 360 + 540) % 360 - 180) <= c[2];
    else if (k === 'zone') ok = W.floor(0) === c[1];
    else if (k === 'stop') { const d = W.dist(); ok = !W.hit && d >= c[1] && d <= c[2] && !W.r.vl && !W.r.vr; if (!ok && W.hit) m = 'اصطدم الروبوت! ' + m }
    else if (k === 'moved') ok = Math.hypot(W.r.x - (b.arena.start[0]), W.r.y - b.arena.start[1]) >= c[1];
    else if (k === 'sees') ok = W.floor() === c[1];
    else if (k === 't0move') { const e = W.ev.find(e => e.k === 'wh' && (e.l || e.r)); ok = !e || e.t >= c[1] }
    else if (k === 'waited') { ok = W.ev.some(e => e.k === 'wh' && !e.l && !e.r && W.ev.some(f => f.k === 'wh' && (f.l || f.r) && f.t > e.t + c[1])) }
    else if (k === 'still') ok = !W.r.vl && !W.r.vr;
    else if (k === 'mx') ok = W.mx !== null && new RegExp(c[1]).test(W.mx);
    else if (k === 'mxany') ok = W.ev.some(e => e.k === 'mx' && new RegExp(c[1]).test(e.v));
    else if (k === 'tx') ok = (W.tx || []).some(e => new RegExp(c[1]).test(e.s));
    else if (k === 'ntx') ok = !(W.tx || []).some(e => new RegExp(c[1]).test(e.s));
    else if (k === 'ard') ok = W.ard && W.ard[c[1]] === c[2];
    else if (k === 'ardat') { const e = W.ev.filter(e => e.k === 'ard' && e.t <= c[1] + (W.t0 || 0)).pop(); const v = e ? e.v[c[2]] : W.ard0 ? W.ard0[c[2]] : 0; ok = (v ?? 0) === c[3] }
    else if (k === 'txn') ok = (W.tx || []).filter(e => new RegExp(c[1]).test(e.s)).length === c[2];
    else if (k === 'everard') ok = W.ev.some(e => e.k === 'ard' && e.v[c[1]] === c[2]);
    else if (k === 'sorted') { const n = W.sorted.length, g = W.sorted.filter(x => x.ok).length, need = c[2] ?? W.items.length; ok = n >= need && g / Math.max(1, n) >= c[1]; if (!ok && !c[3]) m = n < need ? `فُرزت ${n} قطعة فقط من ${need}. هل يدفع البرنامج كل قطعة بالمحرّك الدافع؟` : `فُرزت ${g} من ${n} قطعة في مكانها الصحيح (${Math.round(g / n * 100)}%).` }
    else if (k === 'fig') ok = !!W.lastFig && (!c[1] || W.lastFig.s.some(s => s.k === c[1]));
    else if (k === 'end') ok = !r.stopped;
    else if (k === 'time') ok = W.now <= c[1];
    else if (k === 'beep') ok = W.ev.some(e => e.k === 'beep');
    else if (k === 'file') ok = !!(W.files && W.files[c[1]] !== undefined && new RegExp(c[2], 'm').test(W.files[c[1]]));
    else if (k === 'nfile') ok = !(W.files && W.files[c[1]] !== undefined && new RegExp(c[2], 'm').test(W.files[c[1]]));
    else if (k === 'steps') ok = (W.g ? W.g.moves : 0) <= c[1];
    else if (k === 'inp') ok = r.inUsed === c[1];
    if (!ok) return bad(m) }
  if (W.hit && !C.some(c => c[0] === 'hitok')) return bad('اصطدم الروبوت بجدار أو عائق! راجع المسافات أو أوقفه قبل العائق.');
  return { ok: true } }

/* ---------- رسم العوالم ---------- */
const PYCOL = { white: '#ffffff', black: '#111827', red: '#ef4444', green: '#22c55e', blue: '#3b82f6', yellow: '#facc15', orange: '#fb923c', magenta: '#d946ef', azure: '#38bdf8', purple: '#8b5cf6' };
const pyAt = (r, t) => { const s = { pose: null, g: null, mx: null, mot: {}, out: 0, cmd: [], tx: [], ard: null, drops: [], fig: null, hit: 0, beep: 0, wh: null, inN: 0, path: [], lost: 0 };
  for (const e of r.W.ev) { if (e.t > t) break; const k = e.k;
    if (k === 'pose') { s.pose = e; if (!s.path.length || Math.hypot(s.path[s.path.length - 1][0] - e.x, s.path[s.path.length - 1][1] - e.y) > 1.5) s.path.push([e.x, e.y]) } else if (k === 'g') s.g = e; else if (k === 'mx') s.mx = e.v; else if (k === 'mot') s.mot[e.p] = e.a; else if (k === 'out') s.out = e.n; else if (k === 'cmd') s.cmd.push(e); else if (k === 'tx') s.tx.push(e); else if (k === 'ard') s.ard = e.v; else if (k === 'drop') s.drops.push(e); else if (k === 'fig') s.fig = e.f; else if (k === 'hit') s.hit = 1; else if (k === 'beep') s.beep = e.t; else if (k === 'wh') s.wh = e; else if (k === 'lost') s.lost++ }
  return s };
const pyMxSvg = v => { let px = null; if (typeof v === 'string' && v.startsWith('IMG:')) px = SPIMG[v.slice(4)] || ''; else if (typeof v === 'string' && v.startsWith('PX:')) px = v.slice(3);
  const cell = (on, i) => `<rect x="${4 + (i % 5) * 14}" y="${4 + Math.floor(i / 5) * 14}" width="11" height="11" rx="2" fill="${on ? '#fde047' : '#334155'}"/>`;
  if (px !== null) return `<svg viewBox="0 0 78 78" class="pymx"><rect width="78" height="78" rx="8" fill="#0f172a"/>${[...px.padEnd(25, '0')].map((c, i) => cell(c === '1', i)).join('')}</svg>`;
  return `<svg viewBox="0 0 78 78" class="pymx"><rect width="78" height="78" rx="8" fill="#0f172a"/>${[...Array(25)].map((_, i) => cell(0, i)).join('')}${v ? `<text x="39" y="47" text-anchor="middle" font-size="${v.length > 4 ? 14 : 22}" font-weight="800" fill="#fde047" direction="ltr" font-family="ui-monospace,monospace">${String(v).slice(0, 6).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>` : ''}</svg>` };
function pyArena(b, r, s) { const A = r.W.A, sc = 520 / A.w, H = A.h * sc, X = x => x * sc, Y = y => y * sc; let h = `<rect width="520" height="${H}" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/>`;
  for (let x = 10; x < A.w; x += 10) h += `<line x1="${X(x)}" y1="0" x2="${X(x)}" y2="${H}" stroke="#e2e8f0"/>`; for (let y = 10; y < A.h; y += 10) h += `<line x1="0" y1="${Y(y)}" x2="520" y2="${Y(y)}" stroke="#e2e8f0"/>`;
  A.zones.forEach(z => h += `<rect x="${X(z[0])}" y="${Y(z[1])}" width="${X(z[2])}" height="${Y(z[3])}" fill="${PYCOL[z[4]] || z[4]}" opacity=".85"/>`);
  A.walls.forEach(w => h += `<rect x="${X(w[0])}" y="${Y(w[1])}" width="${X(w[2])}" height="${Y(w[3])}" fill="#64748b" stroke="#334155" stroke-width="2"/>`);
  const tt = s.t ?? 0; A.obs.forEach(o => { if (tt >= (o[4] ?? 0) && tt < (o[5] ?? 1e12)) h += `<rect x="${X(o[0])}" y="${Y(o[1])}" width="${X(o[2])}" height="${Y(o[3])}" rx="4" fill="#f97316" stroke="#9a3412" stroke-width="2"/><text x="${X(o[0] + o[2] / 2)}" y="${Y(o[1] + o[3] / 2) + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">عائق</text>` });
  if (b.goal) h += `<circle cx="${X(b.goal[0])}" cy="${Y(b.goal[1])}" r="${X(b.goal[2] || 6)}" fill="none" stroke="#16a34a" stroke-width="3" stroke-dasharray="6 4"/>`;
  if (s.path.length > 1) h += `<polyline points="${s.path.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="#0b5fd6" stroke-width="2.5" stroke-dasharray="5 4" opacity=".7"/>`;
  const p = s.pose || { x: A.w / 2, y: A.h / 2, h: 0 }, R = (r.W.rad || 8) * sc, mb = r.W.kind === 'mbot';
  const hh = p.h * Math.PI / 180, fx = p.x + Math.cos(hh) * 6, fy = p.y + Math.sin(hh) * 6;
  if (b.ray !== false && (mb || (b.ports && Object.values(b.ports).includes('dist')))) { const sv = r.W.now; r.W.now = tt; const d = r.W.ray(fx, fy, p.h, 500); r.W.now = sv; h += `<line x1="${X(fx)}" y1="${Y(fy)}" x2="${X(fx + Math.cos(hh) * d)}" y2="${Y(fy + Math.sin(hh) * d)}" stroke="#e11d48" stroke-width="1.5" stroke-dasharray="3 3"/><text x="${X(fx + Math.cos(hh) * d / 2)}" y="${Y(fy + Math.sin(hh) * d / 2) - 6}" font-size="12" font-weight="800" fill="#e11d48" text-anchor="middle" direction="ltr">${mb ? Math.round(d) + ' cm' : (d * 10 > 2000 ? '-1' : Math.round(d * 10) + ' mm')}</text>` }
  h += `<g transform="translate(${X(p.x)},${Y(p.y)}) rotate(${p.h})">${mb ? `<rect x="${-R}" y="${-R * .8}" width="${2 * R}" height="${1.6 * R}" rx="${R * .3}" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="2"/><rect x="${-R * .6}" y="${-R * 1.05}" width="${R * .9}" height="${R * .3}" rx="2" fill="#1f2937"/><rect x="${-R * .6}" y="${R * .75}" width="${R * .9}" height="${R * .3}" rx="2" fill="#1f2937"/><circle cx="${R * .75}" cy="${-R * .3}" r="${R * .22}" fill="#e2e8f0" stroke="#334155"/><circle cx="${R * .75}" cy="${R * .3}" r="${R * .22}" fill="#e2e8f0" stroke="#334155"/>` : `<rect x="${-R}" y="${-R * .85}" width="${2 * R}" height="${1.7 * R}" rx="${R * .35}" fill="#fde047" stroke="#a16207" stroke-width="2"/><rect x="${-R * .55}" y="${-R * 1.1}" width="${R * 1.1}" height="${R * .35}" rx="2" fill="#0f172a"/><rect x="${-R * .55}" y="${R * .75}" width="${R * 1.1}" height="${R * .35}" rx="2" fill="#0f172a"/><rect x="${-R * .5}" y="${-R * .5}" width="${R}" height="${R}" rx="3" fill="#f8fafc" stroke="#475569"/>`}<path d="M${R * .95} 0l${-R * .45} ${-R * .3}v${R * .6}z" fill="#e11d48"/></g>`;
  if (s.hit) h += `<text x="${X(p.x)}" y="${Y(p.y) - R - 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#e11d48">💥 اصطدام</text>`;
  return `<svg class="pyar" viewBox="0 0 520 ${H}" role="img" aria-label="ساحة الروبوت">${h}</svg>` }
function pyGrid(b, r, s) { const W = r.W, cs = Math.min(56, Math.floor(520 / W.Wd)), w = cs * W.Wd, H = cs * W.H; let h = '';
  const g = s.g || W.ev[0];
  W.rows.forEach((row, j) => row.forEach((c, i) => { h += `<rect x="${i * cs}" y="${j * cs}" width="${cs}" height="${cs}" fill="${c === '#' ? '#475569' : (i + j) % 2 ? '#f1f5f9' : '#f8fafc'}" stroke="#cbd5e1"/>`; if (c === 'G') h += `<text x="${(i + .5) * cs}" y="${(j + .5) * cs + cs * .18}" text-anchor="middle" font-size="${cs * .55}">🏁</text>` }));
  (g.cs || []).forEach(k => { const [i, j] = k.split(',').map(Number); h += `<circle cx="${(i + .5) * cs}" cy="${(j + .5) * cs}" r="${cs * .18}" fill="#facc15" stroke="#a16207" stroke-width="2"/>` });
  h += `<g transform="translate(${(g.x + .5) * cs},${(g.y + .5) * cs}) rotate(${g.d * 90 - 90})"><rect x="${-cs * .33}" y="${-cs * .3}" width="${cs * .66}" height="${cs * .6}" rx="${cs * .12}" fill="#0b5fd6" stroke="#0d1b2a" stroke-width="2"/><path d="M${cs * .38} 0l${-cs * .2} ${-cs * .16}v${cs * .32}z" fill="#ffc928"/><circle cx="${cs * .08}" cy="${-cs * .1}" r="${cs * .06}" fill="#fff"/><circle cx="${cs * .08}" cy="${cs * .1}" r="${cs * .06}" fill="#fff"/></g>`;
  if (s.crash) h += `<text x="${(g.x + .5) * cs}" y="${g.y * cs + 14}" text-anchor="middle" font-size="16">💥</text>`;
  return `<svg class="pyar" viewBox="0 0 ${w} ${H}" style="max-width:${w}px" role="img" aria-label="شبكة الروبوت">${h}</svg>${W.g.got !== undefined && W.rows.some(r => r.includes('c')) ? `<small class="note">القطع الملتقطة: ${g.got || 0}</small>` : ''}` }
function pyArd(b, r, s) { const a = s.ard || { led: 0, servo: 90, tone: 0 }, sa = (90 - a.servo) ;
  return `<svg class="pyar" viewBox="0 0 520 150" role="img" aria-label="لوحة Arduino"><rect x="10" y="20" width="200" height="120" rx="10" fill="#0f766e" stroke="#115e59" stroke-width="3"/><rect x="0" y="40" width="34" height="26" rx="3" fill="#94a3b8"/><text x="120" y="90" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="sans-serif">UNO</text><rect x="60" y="26" width="140" height="10" fill="#1f2937"/>
  <text x="34" y="128" font-size="11" fill="#e2e8f0" font-family="monospace" direction="ltr">USB ${r.W.open || s.tx.length ? '● ' + (b.port || 'COM3') : '○'}</text>
  <g transform="translate(270,70)">${a.led ? '<circle r="26" fill="#ef4444" opacity=".3"/>' : ''}<path d="M-12 14V-6a12 12 0 0 1 24 0v20z" fill="#ef4444" opacity="${a.led ? 1 : .35}" stroke="#0d1b2a" stroke-width="2"/><text y="46" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">LED 13</text></g>
  ${b.servo ? `<g transform="translate(370,80)"><rect x="-26" y="-12" width="52" height="28" rx="4" fill="#2563eb"/><g transform="rotate(${-sa} 0 -12)"><rect x="-3" y="-52" width="6" height="42" rx="3" fill="#f8fafc" stroke="#334155"/></g><circle cy="-12" r="7" fill="#f8fafc" stroke="#334155"/><text y="38" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor" direction="ltr">servo ${a.servo}°</text></g>` : ''}
  ${b.fan ? `<g transform="translate(${b.servo ? 450 : 370},70)"><circle r="24" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>${[0, 120, 240].map(d => `<ellipse rx="6" ry="18" fill="#0284c7" transform="rotate(${d + (a.fan ? (s.t || 0) * .9 : 0)}) translate(0,-10)"/>`).join('')}<circle r="4" fill="#0f172a"/><text y="44" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">مروحة ${a.fan ? 'تعمل' : 'متوقفة'}</text></g>` : ''}
  ${b.pump ? `<g transform="translate(${b.fan ? 470 : 370},70)"><rect x="-16" y="-22" width="32" height="34" rx="5" fill="#16a34a" opacity="${a.pump ? 1 : .4}"/>${a.pump ? '<path d="M0 14q-6 10 0 16q6-6 0-16z" fill="#38bdf8"/>' : ''}<text y="44" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">مضخة ${a.pump ? 'تعمل' : 'متوقفة'}</text></g>` : ''}
  ${b.buz ? `<g transform="translate(460,70)"><circle r="20" fill="#1f2937"/><circle r="6" fill="#475569"/><text y="44" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor" direction="ltr">${a.tone ? '♪ ' + a.tone + 'Hz' : 'buzzer'}</text></g>` : ''}</svg>` }
function pySort(b, r, s) { const W = r.W, its = W.items, n = its.length, cur = s.drops.length; let h = '';
  (b.bins || []).forEach((bn, i) => { const x = 60 + i * 150; h += `<rect x="${x}" y="120" width="120" height="70" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/><text x="${x + 60}" y="208" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">${bn[2] || bn[1]} (${bn[0]}°)</text>`;
    s.drops.filter(d => d.to === bn[1]).forEach((d, k) => { const it = its[d.i]; h += `<rect x="${x + 8 + (k % 5) * 22}" y="${168 - Math.floor(k / 5) * 22}" width="18" height="18" rx="3" fill="${PYCOL[it.c] || it.c}" stroke="${d.ok ? '#16a34a' : '#e11d48'}" stroke-width="3"/>` }) });
  const g = s.mot[Object.keys(b.ports || {}).find(k => b.ports[k] === 'gate')] || 0;
  h += `<rect x="20" y="40" width="480" height="16" rx="8" fill="#334155"/><g transform="translate(260,48) rotate(${g})"><rect x="-4" y="0" width="8" height="70" rx="3" fill="#f97316"/></g><circle cx="260" cy="48" r="8" fill="#0f172a"/>`;
  its.slice(cur, cur + 4).forEach((it, k) => h += `<rect x="${236 - k * 50}" y="14" width="34" height="26" rx="4" fill="${PYCOL[it.c] || it.c}" stroke="#0d1b2a" stroke-width="2"/>${k === 0 ? '<text x="253" y="10" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">تحت الحسّاس</text>' : ''}`);
  h += `<text x="500" y="30" text-anchor="end" font-size="12" font-weight="700" fill="currentColor">متبقّي: ${n - cur}</text>`;
  return `<svg class="pyar" viewBox="0 0 520 220" role="img" aria-label="الفارز">${h}</svg>` }
function pyFig(f) { if (!f) return ''; const all = f.s.flatMap(s => s.k === 'bar' ? [[0, 0], ...s.ys.map((y, i) => [i, y])] : s.xs.map((x, i) => [x, s.ys[i]])); const xs = all.map(p => p[0]), ys = all.map(p => p[1]).concat(f.hl);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = f.yr ? f.yr[0] : Math.min(0, ...ys), y1 = f.yr ? f.yr[1] : Math.max(...ys); if (x1 === x0) x1 = x0 + 1; if (y1 === y0) y1 = y0 + 1; const bar = f.s.find(s => s.k === 'bar');
  const L = 54, Rr = 500, T = 34, Bt = 210, X = x => bar ? L + (x + .5) * (Rr - L) / bar.xs.length : L + (x - x0) / (x1 - x0) * (Rr - L), Y = y => Bt - (y - y0) / (y1 - y0) * (Bt - T), CC = ['#0b5fd6', '#ea580c', '#16a34a', '#7c3aed', '#e11d48'];
  let h = `<rect width="520" height="250" fill="#fff"/><line x1="${L}" y1="${Bt}" x2="${Rr}" y2="${Bt}" stroke="#334155"/><line x1="${L}" y1="${T}" x2="${L}" y2="${Bt}" stroke="#334155"/>`;
  for (let k = 0; k <= 4; k++) { const v = y0 + (y1 - y0) * k / 4; h += `<line x1="${L}" y1="${Y(v)}" x2="${Rr}" y2="${Y(v)}" stroke="#e2e8f0"/><text x="${L - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="#334155">${+v.toFixed(1)}</text>` }
  f.hl.forEach(v => h += `<line x1="${L}" y1="${Y(v)}" x2="${Rr}" y2="${Y(v)}" stroke="#e11d48" stroke-dasharray="6 4" stroke-width="2"/>`);
  f.s.forEach((s, i) => { const c = s.c && /^[#a-z]/.test(s.c) && typeof s.c === 'string' ? (PYCOL[s.c] || s.c) : CC[i % 5];
    if (s.k === 'line') h += `<polyline points="${s.xs.map((x, j) => X(x) + ',' + Y(s.ys[j])).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5"/>` + (s.xs.length < 40 ? s.xs.map((x, j) => `<circle cx="${X(x)}" cy="${Y(s.ys[j])}" r="3" fill="${c}"/>`).join('') : '');
    if (s.k === 'sc') h += s.xs.map((x, j) => `<circle cx="${X(x)}" cy="${Y(s.ys[j])}" r="5" fill="${Array.isArray(s.c) ? (PYCOL[s.c[j]] || s.c[j]) : c}" stroke="#0d1b2a" opacity=".85"/>`).join('');
    if (s.k === 'bar') { const bw = (Rr - L) / s.xs.length * .6; h += s.xs.map((x, j) => `<rect x="${X(j) - bw / 2}" y="${Math.min(Y(s.ys[j]), Y(0))}" width="${bw}" height="${Math.abs(Y(0) - Y(s.ys[j]))}" fill="${c}"/><text x="${X(j)}" y="${Bt + 16}" font-size="12" text-anchor="middle" fill="#334155">${x}</text>`).join('') } });
  if (!bar) for (let k = 0; k <= 4; k++) { const v = x0 + (x1 - x0) * k / 4; h += `<text x="${X(v)}" y="${Bt + 16}" font-size="11" text-anchor="middle" fill="#334155">${+v.toFixed(1)}</text>` }
  const e = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  h += `<text x="277" y="20" text-anchor="middle" font-size="15" font-weight="800" fill="#0d1b2a">${e(f.t)}</text><text x="277" y="240" text-anchor="middle" font-size="12" fill="#334155">${e(f.xl)}</text><text x="14" y="122" text-anchor="middle" font-size="12" fill="#334155" transform="rotate(-90 14 122)">${e(f.yl)}</text>`;
  return `<figure class="pyfig"><svg viewBox="0 0 520 250" role="img" aria-label="الرسم البياني">${h}</svg><figcaption class="note">نافذة matplotlib</figcaption></figure>` }
function pyView(b, r, s) {
  const k = r ? r.W.kind : b.dev; if (!r) return '';
  let h = '';
  if (k === 'grid') h = pyGrid(b, r, s);
  else if (k === 'spike') h = (b.items ? pySort(b, r, s) : pyArena(b, r, s)) + `<div class="pyhub">${pyMxSvg(s.mx)}<small>شاشة الموزّع${s.beep && s.t - s.beep < 500 ? ' 🔊' : ''}</small>${Object.entries(b.ports || {}).filter(([p, t]) => t === 'motor').map(([p]) => `<span class="pymot" style="--a:${s.mot[p] || 0}deg"><i></i>${p}: ${Math.round(s.mot[p] || 0)}°</span>`).join('')}</div>`;
  else if (k === 'mbot') h = pyArena(b, r, s);
  else if (k === 'ard') h = pyArd(b, r, s);
  if (k === 'mbot' || k === 'ard') { const cm = s.tx.slice(-6); h += `<div class="pytx" dir="ltr"><small>بايثون ← اللوحة</small>${cm.map(e => `<code class="${r.W.ev.some(x => x.k === 'lost' && x.t === e.t) ? 'lost' : r.W.ev.some(x => x.k === 'bad' && Math.abs(x.t - e.t) < 2) ? 'bad' : ''}">${pyRepr(new PyBytes(e.s))}</code>`).join('') || '<em>لا شيء بعد</em>'}</div>` }
  if (r.W.files && (s.t ?? 0) >= r.T - 1) h += Object.entries(r.W.files).map(([n, c]) => { const ls = c.split('\n'); return `<div class="pyfile" dir="ltr"><small>📄 ${n.replace(/</g, '&lt;')} · ${ls.filter(Boolean).length} lines</small><pre>${ls.slice(0, 10).join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;')}${ls.length > 11 ? '\n…' : ''}</pre></div>` }).join('');
  if (s.fig) h += pyFig(s.fig);
  return h }

/* ---------- كتلة نشاط بايثون ---------- */
Object.assign(R, {
  py: b => `<div class="blk act ino pyb ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'اكتب برنامج بايثون'}</h3><p>${b.q}</p>
    ${b.scn ? `<p class="note">${b.scn}</p>` : ''}${b.runs && b.runs.some(x => x.inp) ? `<p class="note">سيُجرَّب برنامجك ${b.runs.length} مرات، وفي كل مرة يُدخل المستخدم: ${b.runs.map(x => '<code>' + (x.inp || []).join(' ثم ') + '</code>').join(' · ')}</p>` : b.inp && b.inp.length ? `<p class="note">ما سيكتبه المستخدم عند كل input(): ${b.inp.map(x => '<code>' + x + '</code>').join(' ثم ')}</p>` : ''}
    <div class="inow pyw"><div class="inoc pyc"><div class="inobar"><span>${b.file || 'main.py'}</span><span class="inot">${{ spike: 'SPIKE Prime · Python', mbot: 'Python ← mBot', ard: 'Python ← Arduino', grid: 'Python · روبوت الشبكة' }[b.dev] || 'Python 3'}</span></div><div class="pyed"><pre class="pyln" aria-hidden="true"></pre><textarea class="inoe" dir="ltr" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="كود بايثون"></textarea></div></div>
    <div class="inob"><div class="pyv"></div><div class="inotm"><span class="inoclk">0.0 ث</span><i><b></b></i></div><div class="inoser pysh" dir="ltr" aria-label="نافذة المخرجات"><small>Shell</small><pre></pre></div></div></div>
    <div class="cmd"><button class="pri go">▶ شغّل</button><button class="stp">■ أوقف</button><button class="rst">↺ الكود الأصلي</button><button class="sol" hidden>💡 اعرض حلًا</button></div><div class="fb"></div></div>`,
  pyo: b => `<div class="blk act ${st.done[b.id] ? 'done' : ''}" data-a="${b.id}"><h3>${b.title || 'توقّع المخرجات'}</h3><p>${b.q || 'ماذا يطبع هذا البرنامج؟'}</p><pre class="code" dir="ltr">${b.code.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>
    <div class="opts">${b.o.map((o, i) => `<button data-i="${i}"><pre dir="ltr">${String(o).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre></button>`).join('')}</div><div class="inoser pysh pyoo" dir="ltr" hidden><small>Shell</small><pre></pre></div><div class="fb"></div></div>`
});
Object.assign(B, {
  py(el, b) {
    const F = el.querySelector('.fb'), E = el.querySelector('.inoe'), LN = el.querySelector('.pyln'), V = el.querySelector('.pyv'), SH = el.querySelector('.pysh pre'), CLK = el.querySelector('.inoclk'), BAR = el.querySelector('.inotm b'), SOL = el.querySelector('.sol'), K = b.id + 'c';
    let raf = 0, tries = 0; E.value = st.notes[K] ?? b.code;
    const lines = (bad) => { const n = E.value.split('\n').length; LN.innerHTML = Array.from({ length: n }, (_, i) => i + 1 === bad ? `<b>${i + 1}</b>` : i + 1).join('\n'); E.rows = Math.min(24, Math.max(8, n + 1)) };
    lines(); E.oninput = () => { st.notes[K] = E.value; save(); lines() }; E.onscroll = () => { LN.scrollTop = E.scrollTop };
    E.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = E.selectionStart; E.setRangeText('    ', s, E.selectionEnd, 'end'); E.oninput() }
      if (e.key === 'Enter') { const s = E.selectionStart, ln = E.value.slice(0, s).split('\n').pop(), ind = ln.match(/^ */)[0] + (/:\s*$/.test(ln) ? '    ' : ''); e.preventDefault(); E.setRangeText('\n' + ind, s, E.selectionEnd, 'end'); E.oninput() } };
    const pre = () => { const [w] = pyWorld(b, (b.runs || [])[0]); const r = { W: w.W, out: [] }; return r };
    const draw = (r, t) => { const s = pyAt(r, t); s.t = t; s.crash = r.W.g && r.W.g.crash && t >= r.T; V.innerHTML = pyView(b, r, s); SH.textContent = r.out.slice(0, s.out).join('\n') + (r.err && t >= r.T ? (s.out ? '\n' : '') + 'Traceback: ' + r.err.type + (r.err.line ? ' (line ' + r.err.line + ')' : '') : ''); SH.scrollTop = 1e6 };
    try { draw(pre(), 0) } catch (e) { V.innerHTML = '' }
    if (!b.dev && !b.view) V.hidden = true;
    const stop = () => { cancelAnimationFrame(raf); raf = 0 };
    el.querySelector('.stp').onclick = stop;
    el.querySelector('.rst').onclick = () => { E.value = b.code; E.oninput(); F.textContent = '' };
    SOL.onclick = () => { if (b.sol) { E.value = b.sol; E.oninput(); fb(F, true, 'هذا حلّ ممكن. اقرأه سطرًا سطرًا، ثم اضغط «شغّل».') } };
    if (st.done[b.id]) { fb(F, true, b.w || ''); if (b.sol) SOL.hidden = false }
    el.querySelector('.go').onclick = () => { stop(); const code = E.value; let r; try { r = pyRunAll(code, b) } catch (e) { fb(F, false, 'خطأ داخلي في المحاكي.'); console.error(e); return } const v = r.v; F.textContent = ''; lines(r.err ? r.err.line : 0);
      if (V.hidden && (r.W.lastFig || r.W.files)) V.hidden = false;
      const spd = b.spd || (r.W.kind === 'con' ? 50 : 1), Tv = Math.max(1, r.T), t0 = performance.now(), fast = r.W.kind === 'con' && !r.W.lastFig;
      const fr = () => { const tv = fast ? Tv : Math.min(Tv, (performance.now() - t0) * spd); draw(r, tv); CLK.textContent = (tv / 1000).toFixed(1) + ' ث'; BAR.style.width = tv / Tv * 100 + '%'; if (tv < Tv && el.isConnected) raf = requestAnimationFrame(fr); else raf = 0 };
      fr();
      if (v.ok) { el.classList.add('done'); fb(F, true, b.w || 'برنامجك يعمل كما هو مطلوب!'); star(b.id) } else { fb(F, false, v.m); if (++tries >= 3 && b.sol) SOL.hidden = false } };
  },
  pyo(el, b) { const F = el.querySelector('.fb'), O = el.querySelector('.pyoo'), r = pyRun(b.code, { inp: b.inp || [] }), got = (r.out.join('\n') + (r.err ? '\n' + r.err.type : '')).replace(/^\n/, ''), ans = b.o.findIndex(o => String(o) === got);
    const show = () => { O.hidden = false; O.querySelector('pre').textContent = r.out.join('\n') + (r.err ? (r.out.length ? '\n' : '') + 'Traceback … ' + r.err.type + ': ' + pyErrTxt(r.err) : '') };
    if (st.done[b.id]) { show(); fb(F, true, b.w || ''); el.querySelector(`.opts button[data-i="${ans}"]`)?.classList.add('ok') }
    el.querySelector('.opts').onclick = e => { const x = e.target.closest('button'); if (!x) return; const i = +x.dataset.i; el.querySelectorAll('.opts button').forEach(z => z.classList.remove('ok', 'no'));
      if (i === ans) { x.classList.add('ok'); show(); el.classList.add('done'); fb(F, true, b.w || 'توقّع صحيح! هذا ما طبعه بايثون فعلًا.'); star(b.id) } else { x.classList.add('no'); fb(F, false, b.h || 'تتبّع البرنامج سطرًا سطرًا، واكتب قيمة كل متغير على ورقة.') } } }
});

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
