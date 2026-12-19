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
pages.forEach((p, pi) => (p.blocks || []).forEach((b, bi) => { if (['mcq', 'tf', 'sort', 'order', 'match', 'grid', 'label', 'stage', 'rgb', 'sense', 'rules', 'train', 'trace', 'xy', 'remote', 'logic', 'conf', 'pix'].includes(b.t)) { b.id = pi + '-' + bi; acts.push(b.id) } }));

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
