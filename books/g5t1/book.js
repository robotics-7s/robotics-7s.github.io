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
pages.forEach((p, pi) => (p.blocks || []).forEach((b, bi) => { if (['mcq', 'tf', 'sort', 'order', 'match', 'grid', 'label', 'stage', 'rgb', 'sense', 'rules', 'train', 'trace', 'xy', 'remote', 'logic', 'conf', 'pix', 'pen', 'lst', 'chart', 'drive', 'voice', 'pctl', 'fsm', 'bits', 'relay', 'tree', 'knn'].includes(b.t)) { b.id = pi + '-' + bi; acts.push(b.id) } }));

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
