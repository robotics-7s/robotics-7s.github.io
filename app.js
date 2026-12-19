/* واجهة منصة منهج الروبوتات */
{
const CAT = window.CATALOG, CFG = window.CONFIG || {};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GRADE = { 3: 'الثالث', 4: 'الرابع', 5: 'الخامس', 6: 'السادس', 7: 'الأول المتوسط', 8: 'الثاني المتوسط', 9: 'الثالث المتوسط' };
const GCOL = { 3: '#ea580c', 4: '#0b5fd6', 5: '#16a34a', 6: '#7c3aed', 7: '#0891b2', 8: '#0e7490', 9: '#155e75' };
const UC = ['#0b5fd6', '#ea580c', '#16a34a', '#7c3aed', '#0891b2'];
const libOf = k => CAT.libs.find(l => l.k === k);
const libName = l => l ? `الصف ${GRADE[l.grade]}${l.grade < 7 ? ' الابتدائي' : ''} · الترم ${l.term === 1 ? 'الأول' : 'الثاني'}` : '';
const stageOf = l => l && l.grade >= 7 ? 'm' : 'p';
const hasMiddle = CAT.libs.some(l => l.grade >= 7);
const TK = 'rplat-token';

/* ---------- الاتصال بالخادم ---------- */
let busyN = 0;
function busy(d) { busyN += d; $('#busy').classList.toggle('on', busyN > 0); }
async function api(action, q = {}) {
  q = { ...q, action, token: S.token };
  busy(1);
  try {
    let r;
    if (CFG.API_URL) {
      const res = await fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(q), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
      r = await res.json();
    } else r = await window.DEMO_API(q);
    if (r.error) { if (/الجلسة/.test(r.error)) logout(true); throw new Error(r.error); }
    return r.data;
  } catch (e) {
    toast(e.message && !/fetch|network/i.test(e.message) ? e.message : 'تعذّر الاتصال، تأكّد من الإنترنت');
    throw e;
  } finally { busy(-1); }
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3000); }

/* ---------- الحالة ---------- */
const S = { token: null, user: null, st: null, view: 'gate', staff: {} };
try { S.token = localStorage.getItem(TK) } catch (e) {}
function setToken(t) { S.token = t; try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK) } catch (e) {} }
function logout(silent) { setToken(null); S.user = S.st = null; S.staff = {}; go(location.hash.replace('#', '') || 'gate'); if (!silent) toast('خرجت من حسابك'); }
function go(v) { S.view = v; render(); scrollTo(0, 0); }

/* ---------- رسومات ---------- */
const mbot = `<svg class="robot" viewBox="0 0 200 150" aria-hidden="true"><rect x="40" y="30" width="120" height="80" rx="20" fill="#fff" stroke="#0b5fd6" stroke-width="5"/><rect x="56" y="46" width="88" height="40" rx="12" fill="#10203a"/><circle cx="82" cy="66" r="9" fill="#ffc928"/><circle cx="118" cy="66" r="9" fill="#ffc928"/><path d="M88 78q12 7 24 0" stroke="#ffc928" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="95" y="6" width="10" height="24" rx="5" fill="#0b5fd6"/><circle cx="100" cy="6" r="8" fill="#ffc928"/><rect x="20" y="56" width="20" height="34" rx="9" fill="#ffc928"/><rect x="160" y="56" width="20" height="34" rx="9" fill="#ffc928"/><circle cx="72" cy="118" r="17" fill="#10203a"/><circle cx="128" cy="118" r="17" fill="#10203a"/><circle cx="72" cy="118" r="6" fill="#fff"/><circle cx="128" cy="118" r="6" fill="#fff"/></svg>`;
const bigBot = `<svg viewBox="0 0 400 260" aria-hidden="true"><rect x="20" y="214" width="360" height="12" rx="6" fill="#ffffff30"/><rect x="110" y="70" width="180" height="120" rx="26" fill="#fff"/><rect x="132" y="94" width="136" height="62" rx="18" fill="#10203a"/><circle cx="172" cy="125" r="13" fill="#ffc928"/><circle cx="228" cy="125" r="13" fill="#ffc928"/><path d="M180 146q20 10 40 0" stroke="#ffc928" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="194" y="34" width="12" height="36" rx="6" fill="#fff"/><circle cx="200" cy="30" r="12" fill="#ffc928"/><rect x="80" y="108" width="30" height="50" rx="12" fill="#ffc928"/><rect x="290" y="108" width="30" height="50" rx="12" fill="#ffc928"/><circle cx="150" cy="200" r="22" fill="#10203a"/><circle cx="250" cy="200" r="22" fill="#10203a"/><circle cx="150" cy="200" r="8" fill="#fff"/><circle cx="250" cy="200" r="8" fill="#fff"/><g fill="#ffc928"><path d="M52 60l5 12 13 2-10 8 3 13-11-7-11 7 3-13-10-8 13-2z"/><path d="M338 40l4 9 10 1-8 6 2 10-8-5-9 5 3-10-8-6 10-1z"/></g></svg>`;
const hub = (w = '') => `<svg class="hub" ${w} viewBox="0 0 240 200" aria-hidden="true"><g fill="none" stroke="#22d3ee" stroke-width="2" opacity=".55"><path d="M0 40h40v30h30M240 160h-40v-30h-30M0 170h60v-20M240 30h-60v20"/></g><rect x="60" y="40" width="120" height="120" rx="22" fill="#e6f6ff"/><rect x="74" y="54" width="92" height="62" rx="10" fill="#0a1630"/><g fill="#22d3ee">${[0, 1, 2, 3, 4].map(i => [0, 1, 2].map(j => `<rect x="${86 + i * 14}" y="${62 + j * 16}" width="9" height="9" rx="2" opacity="${(i + j) % 2 ? 1 : .35}"/>`).join('')).join('')}</g><circle cx="120" cy="138" r="12" fill="#ffc928"/><g fill="#0a1630"><rect x="50" y="62" width="10" height="16" rx="3"/><rect x="50" y="122" width="10" height="16" rx="3"/><rect x="180" y="62" width="10" height="16" rx="3"/><rect x="180" y="122" width="10" height="16" rx="3"/></g></svg>`;

/* ---------- البوابة ---------- */
function gate() {
  return `<div id="gate">
  <a class="door p" href="#primary"><h2>المرحلة الابتدائية</h2><p>من الصف الثالث إلى السادس. نبرمج mBot ونكتشف عالم الروبوتات.</p>${bigBot}<span class="go">ادخل يا بطل ←</span></a>
  <a class="door m" href="#middle">${hasMiddle ? '' : '<span class="soon">الكتب قيد الإعداد</span>'}<h2>المرحلة المتوسطة</h2><p>هندسة حقيقية وذكاء اصطناعي مع <span dir="ltr">SPIKE Prime · Arduino · Python</span></p>${hub()}<span class="go">تسجيل الدخول ←</span></a>
  <div class="gatefoot"><b>منهج الروبوتات والذكاء الاصطناعي${S.school ? ' · ' + esc(S.school) : ''}</b><a href="#staff" class="sec" style="padding:10px 16px;border-radius:12px;text-decoration:none;font-weight:700">دخول المعلمين والإدارة</a></div></div>`;
}
const demoBox = kind => CFG.API_URL ? '' : `<div class="demo">وضع التجربة: بيانات وهمية داخل متصفحك. جرّب مباشرة:<div class="row">${kind === 'staff'
  ? `<button type="button" class="sec mini" data-demo="admin|admin123">الأدمن</button><button type="button" class="sec mini" data-demo="teacher|1234">معلم</button>`
  : kind === 'p' ? `<button type="button" class="sec mini" data-demo="AHMD4">أحمد (رابع)</button><button type="button" class="sec mini" data-demo="SARA3">سارة (ثالث)</button><button type="button" class="sec mini" data-demo="OMAR6">عمر (سادس)</button>`
  : `<button type="button" class="sec mini" data-demo="AHMD4">جرّب بكود طالب</button>`}</div></div>`;
function loginP() {
  return `<div class="login p">${[[8, 12, 160], [70, 20, 120], [20, 70, 200], [80, 78, 140]].map(([x, y, w]) => `<i class="cloud" style="left:${x}%;top:${y}%;width:${w}px;height:${w / 3}px"></i>`).join('')}
  <a href="#" class="back sec" style="display:inline-flex;align-items:center;padding:0 14px;border-radius:12px;text-decoration:none;font-weight:700">→ رجوع</a>
  <form class="box" id="slogin" style="margin-top:80px">${mbot}<h1>أهلًا بك يا بطل!</h1>
  <label for="code" style="text-align:center">اكتب الكود الذي أعطاك إياه معلمك</label>
  <input id="code" class="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" dir="ltr" inputmode="text">
  <p class="err" id="lerr"></p><button class="pri">يلّا نبدأ!</button>${demoBox('p')}</form></div>`;
}
function loginM() {
  return `<div class="login m"><a href="#" class="back" style="display:inline-flex;align-items:center;padding:0 14px;border-radius:12px;text-decoration:none;font-weight:700">→ رجوع</a>
  <form class="box" id="slogin">${hub('style="width:130px;display:block;margin:0 auto 8px"')}<h1>تسجيل الدخول</h1><p class="mut" style="margin:0">المرحلة المتوسطة · SPIKE Prime · Arduino · Python</p>
  <label for="code">كود الطالب</label><input id="code" class="code" maxlength="8" autocomplete="off" spellcheck="false" dir="ltr">
  <p class="err" id="lerr"></p><button class="pri">دخول</button>${demoBox('m')}</form></div>`;
}
function loginS() {
  return `<div class="login s"><a href="#" class="back sec" style="display:inline-flex;align-items:center;padding:0 14px;border-radius:12px;text-decoration:none;font-weight:700">→ رجوع</a>
  <form class="box" id="tlogin"><h1>دخول المعلمين والإدارة</h1><p class="mut" style="margin:0">تابع فصولك، وافتح الدروس، واعتمد المشاريع.</p>
  <label for="tu">اسم المستخدم</label><input id="tu" dir="ltr" autocomplete="username" autocapitalize="none">
  <label for="tp">كلمة المرور</label><input id="tp" type="password" dir="ltr" autocomplete="current-password">
  <p class="err" id="lerr"></p><button class="pri">دخول</button>${demoBox('staff')}</form></div>`;
}
async function studentLogin(code) {
  try { const d = await api('login', { kind: 'student', code }); setToken(d.token); S.st = d; S.user = d.user; history.replaceState(null, '', location.pathname); go('student'); }
  catch (e) { const el = $('#lerr'); if (el) el.textContent = e.message; }
}
async function staffLogin(username, password) {
  try { const d = await api('login', { kind: 'staff', username, password }); setToken(d.token); S.user = d.user; S.school = d.school; history.replaceState(null, '', location.pathname); await staffHome(); }
  catch (e) { const el = $('#lerr'); if (el) el.textContent = e.message; }
}

/* ---------- الطالب ---------- */
function passedL(st, lib, i) {
  const l = lib.lessons[i], key = lib.k + '/' + l.f;
  if (l.proj) return st.projects[key]?.status === 'ok';
  if (!l.qs.length) return true;
  return (st.progress[key]?.score ?? 0) >= st.cls.pass;
}
function statusL(st, lib, i) {
  const key = lib.k + '/' + lib.lessons[i].f;
  if (passedL(st, lib, i)) return 'done';
  if (i > st.cls.openTo) return 'closed';
  if (i > 0 && !passedL(st, lib, i - 1)) return 'lock';
  if (lib.lessons[i].proj && st.projects[key]?.status === 'pending') return 'pend';
  if (lib.lessons[i].proj && st.projects[key]?.status === 'returned') return 'ret';
  return 'cur';
}
const unitsOf = lib => { const u = []; lib.lessons.forEach((l, i) => { let g = u.find(x => x.k === l.unit); if (!g) u.push(g = { k: l.unit, items: [] }); g.items.push(i); }); return u; };
function theme(lib) {
  const st = stageOf(lib);
  document.body.className = st === 'm' ? 'stage-m' : '';
  document.documentElement.style.setProperty('--g', lib ? GCOL[lib.grade] : '#0b5fd6');
}
function topbar(extra) { return `<header class="top"><div class="wrap"><span class="logo">منهج الروبوتات</span>${extra}<button data-act="out">خروج</button></div></header>`; }
function student() {
  const st = S.st, lib = libOf(st.cls.lib); theme(lib);
  const L = lib.lessons, total = L.length, done = L.filter((_, i) => passedL(st, lib, i)).length;
  const ci = L.findIndex((_, i) => !passedL(st, lib, i)), cur = L[ci], ns = ci >= 0 ? statusL(st, lib, ci) : 'done';
  const stars = Object.values(st.progress).reduce((a, r) => a + (r.stars || 0), 0) + Object.values(st.projects).reduce((a, r) => a + (r.status === 'ok' ? r.stars || 0 : 0), 0);
  const nextCard = ci < 0 ? `<small>مبروك!</small><h2>أنهيت كل دروس الترم 🏆</h2>`
    : ns === 'closed' ? `<small>الدرس التالي</small><h2>${esc(cur.title)}</h2><p>لم يفتحه معلمك بعد. سيُفتح في الحصة القادمة.</p>`
    : ns === 'pend' ? `<small>مشروع الوحدة</small><h2>${esc(cur.title)}</h2><p>سلّمت مشروعك، وينتظر اعتماد معلمك.</p>`
    : `<small>${cur.proj ? 'مشروع الوحدة' : 'درسك الآن'} · ${esc(cur.period)}</small><h2>${esc(cur.title)}</h2><button class="pri" data-open="${ci}" style="width:100%">ابدأ ←</button>`;
  return `${topbar(`<span class="pill st">★ ${stars}</span><span class="pill">${esc(st.user.name)} · ${esc(st.cls.name)}</span>`)}
  <div class="band"><div class="wrap"><div><p style="margin:0;opacity:.85">${esc(libName(lib))}</p><h1>أهلًا يا ${esc(st.user.name.split(' ')[0])}!</h1>
    <p style="margin:0">أنهيت ${done} من ${total} حصة</p><div class="prog"><i style="width:${done / total * 100}%"></i></div>
    <p style="margin:0;opacity:.85">كل درس له تقييم قصير. إذا حصلت على ${st.cls.pass}% أو أكثر يُفتح الدرس الذي بعده.</p>
    ${st.user.note ? `<div class="note"><b>رسالة من معلمك:</b> ${esc(st.user.note)}</div>` : ''}</div>
    <div class="next">${nextCard}</div></div></div>
  <div class="wrap units">${unitsOf(lib).map((u, k) => `<section class="unit" style="--uc:${UC[k % 5]}"><h3><span></span>${esc(u.k)}</h3><div class="path">${u.items.map(i => tile(st, lib, i)).join('')}</div></section>`).join('')}</div>`;
}
function tile(st, lib, i) {
  const l = lib.lessons[i], s = statusL(st, lib, i), key = lib.k + '/' + l.f, r = st.progress[key], p = st.projects[key];
  const sc = l.proj ? (p?.stars || 0) : (r?.stars || 0);
  const lab = s === 'done' ? `<span class="stars">${'★'.repeat(sc)}${'☆'.repeat(3 - sc)}</span> ${l.proj ? 'اعتمده المعلم' : l.qs.length ? (r?.score ?? 0) + '%' : 'تم'}`
    : s === 'cur' ? (l.proj ? 'سلّم مشروعك ←' : r ? `حاول مرة أخرى (${r.score}%) ←` : 'ابدأ ←')
    : s === 'pend' ? 'ينتظر اعتماد المعلم' : s === 'ret' ? 'أعاده المعلم للتحسين ←' : s === 'lock' ? '🔒 أكمل الدرس السابق أولًا' : '🔒 لم يفتحه المعلم بعد';
  return `<button class="ls ${s} ${l.proj ? 'proj' : ''}" ${s === 'lock' || s === 'closed' ? 'aria-disabled="true"' : ''} data-open="${i}"><small>${esc(l.period)}${l.proj ? ' · مشروع' : ''}</small><b>${esc(l.title)}</b><span class="stt">${lab}</span></button>`;
}
function openLesson(i) {
  const lib = libOf(S.st.cls.lib), s = statusL(S.st, lib, i);
  if (s === 'lock') return toast('اجتز تقييم الدرس السابق أولًا 🔒');
  if (s === 'closed') return toast('هذا الدرس لم يفتحه معلمك بعد');
  const l = lib.lessons[i];
  S.les = { i, tab: 'book', ...pickQs(l), ans: {}, result: null };
  go('lesson');
}
function pickQs(l) {
  const idx = l.qs.map((_, k) => k), qs = [], ord = {};
  while (idx.length && qs.length < 5) qs.push(idx.splice(Math.floor(Math.random() * idx.length), 1)[0]);
  /* نخلط ترتيب الاختيارات (عدا صح/خطأ) لأن بعض الكتب تحفظ الإجابة الصحيحة أولًا */
  qs.forEach(k => { const o = l.qs[k].o.map((_, j) => j); if (o.length > 2) for (let i = o.length - 1; i > 0; i--) { const r = Math.floor(Math.random() * (i + 1)); [o[i], o[r]] = [o[r], o[i]]; } ord[k] = o; });
  return { qs, ord };
}
function lesson() {
  const st = S.st, lib = libOf(st.cls.lib), Ls = S.les, l = lib.lessons[Ls.i], key = lib.k + '/' + l.f, s = statusL(st, lib, Ls.i);
  theme(lib);
  const head = `<div class="lhead" style="--lc:${l.color}"><div class="wrap"><p style="margin:0;opacity:.9">${esc(l.unit)} · ${esc(l.period)}</p><h1>${esc(l.title)}</h1>
    <div class="ltabs"><button data-lt="book" class="${Ls.tab === 'book' ? 'on' : ''}">📖 كتاب الدرس</button><button data-lt="quiz" class="${Ls.tab === 'quiz' ? 'on' : ''}">${l.proj ? '📤 تسليم المشروع' : '✅ تقييم الدرس'}</button><button data-act="home" style="margin-inline-start:auto">→ دروسي</button></div></div></div>`;
  if (Ls.tab === 'book') return topbar('') + head + `<iframe class="bookf" src="books/${lib.k}/${l.f}.html" title="كتاب ${esc(l.title)}"></iframe>`;
  if (l.proj) {
    const p = st.projects[key];
    return topbar('') + head + `<div class="quiz"><div class="q"><h2>مشروع الوحدة</h2>
      <p>نفّذ المشروع مع مجموعتك كما في الكتاب، ثم صوّر الروبوت وهو يعمل وسلّم.</p>
      ${s === 'pend' ? `<p class="tag w">سلّمت المشروع، ينتظر اعتماد معلمك</p>` : s === 'done' ? `<p class="tag g">اعتمد معلمك مشروعك ★ ${p?.stars || 0}</p>${p?.comment ? `<div class="note">${esc(p.comment)}</div>` : ''}` : `
      ${s === 'ret' ? `<div class="note"><b>أعاده معلمك للتحسين:</b> ${esc(p?.comment || 'حسّن المشروع وسلّمه مرة أخرى')}</div>` : ''}
      <form id="pform"><label for="pf">صورة أو فيديو قصير للمشروع</label><input type="file" id="pf" accept="image/*,video/*" style="padding:10px">
      <label for="pc">اكتب جملة عن مشروعك (اختياري)</label><input id="pc" maxlength="300" autocomplete="off">
      <p class="err" id="perr"></p><button class="pri">سلّم المشروع</button></form>`}</div></div>`;
  }
  let body;
  if (Ls.result) {
    const R = Ls.result, nx = lib.lessons[Ls.i + 1];
    body = `<div class="res ${R.passed ? 'pass' : 'fail'}"><div class="big">${R.score}%</div><h2>${R.passed ? 'أحسنت! اجتزت التقييم' : 'قربت! حاول مرة أخرى'}</h2>
      ${R.passed ? `<div class="stars">${'★'.repeat(R.stars)}${'☆'.repeat(3 - R.stars)}</div><p>${nx ? (statusL(st, lib, Ls.i + 1) === 'closed' ? 'الدرس التالي يفتحه معلمك في الحصة القادمة.' : 'فُتح لك: ' + esc(nx.title)) : 'أنهيت الترم!'}</p>`
        : `<p>تحتاج ${st.cls.pass}% لفتح الدرس التالي. الأسئلة المعلّمة بالأحمر إجاباتها غير صحيحة. ارجع لكتاب الدرس ثم حاول بأسئلة جديدة.</p>`}
      <div class="row" style="justify-content:center">${R.passed ? `<button class="ylw" data-act="home">رجوع لدروسي</button>${nx && statusL(st, lib, Ls.i + 1) === 'cur' ? `<button style="background:#fff;color:var(--ok)" data-open="${Ls.i + 1}">الدرس التالي ←</button>` : ''}` : `<button class="ylw" data-act="retry">حاول بأسئلة جديدة</button><button style="background:#ffffff30;color:#fff" data-lt="book">افتح الكتاب</button>`}</div></div>`;
  } else {
    const r = st.progress[key];
    body = `<div><h2>تقييم الدرس</h2><p class="mut" style="margin:0">${Ls.qs.length} ${Ls.qs.length > 2 ? 'أسئلة' : 'سؤال'} · النجاح ${st.cls.pass}% · ${r ? 'المحاولة رقم ' + (r.tries + 1) + ' · أفضل نتيجة ' + r.score + '%' : 'المحاولة الأولى'}</p></div>`;
  }
  return topbar('') + head + `<div class="quiz">${body}
    ${Ls.qs.map((qi, k) => { const q = l.qs[qi], w = Ls.result && !Ls.result.passed && Ls.result.wrong.includes(qi); return `<div class="q ${w ? 'wrong' : ''}"><p>${k + 1}. ${esc(q.q)}</p><div class="opts">${(Ls.ord[qi] || q.o.map((_, j) => j)).map(j => `<button data-qi="${qi}" data-o="${j}" class="${Ls.ans[qi] === j ? 'on' : ''}" ${Ls.result ? 'disabled' : ''}>${esc(q.o[j])}</button>`).join('')}</div></div>`; }).join('')}
    ${Ls.result ? '' : `<p class="err" id="qerr"></p><button class="pri" data-act="grade" style="justify-self:start;min-width:220px">صحّح إجاباتي</button>`}</div>`;
}
async function grade(btn) {
  const Ls = S.les; if (Object.keys(Ls.ans).length < Ls.qs.length) { $('#qerr').textContent = 'أجب عن كل الأسئلة أولًا'; return; }
  btn.disabled = true;
  try { const d = await api('grade', { lesson: libOf(S.st.cls.lib).lessons[Ls.i].f, answers: Ls.ans }); Ls.result = d.result; S.st = { ...S.st, ...d }; render(); scrollTo(0, 0); }
  catch (e) { btn.disabled = false; }
}
async function readFile(f) {
  if (/^image\//.test(f.type)) {
    const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { mime: 'image/jpeg', data: c.toDataURL('image/jpeg', .85).split(',')[1] };
  }
  if (f.size > 20 * 1024 * 1024) throw new Error('الفيديو أكبر من 20 ميجا، صوّر فيديو أقصر');
  const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
  return { mime: f.type || 'video/mp4', data };
}
async function submitProject(form) {
  const f = $('#pf').files[0], b = form.querySelector('button');
  if (!f) { $('#perr').textContent = 'اختر صورة أو فيديو للمشروع'; return; }
  b.disabled = true; b.textContent = 'جارٍ الرفع…';
  try { const file = await readFile(f); const d = await api('submitProject', { lesson: libOf(S.st.cls.lib).lessons[S.les.i].f, file, comment: $('#pc').value }); S.st = { ...S.st, ...d }; toast('وصل مشروعك لمعلمك 🎉'); go('student'); }
  catch (e) { $('#perr') && ($('#perr').textContent = e.message); b.disabled = false; b.textContent = 'سلّم المشروع'; }
}

/* ---------- المعلم والأدمن ---------- */
async function staffHome() {
  const d = await api('classes'); S.staff.classes = d.classes;
  S.staff.cid = S.staff.cid && d.classes.some(c => c.id === S.staff.cid) ? S.staff.cid : d.classes[0]?.id;
  S.staff.tab = S.staff.tab || (S.user.role === 'admin' ? 'school' : 'over');
  if (S.staff.cid) await loadClass(); else S.staff.cd = null;
  if (S.user.role === 'admin') S.staff.ad = await api('adminData');
  go('staff');
}
async function loadClass() { S.staff.cd = await api('classData', { classId: S.staff.cid }); }
const isAdmin = () => S.user?.role === 'admin';
function staff() {
  theme(null);
  const T = S.staff, cd = T.cd, tab = T.tab;
  const ctabs = [['over', 'نظرة عامة'], ['grid', 'جدول التقدّم'], ['lessons', 'الدروس والفتح'], ['proj', 'المشاريع'], ['studs', 'الطلاب والأكواد']];
  const atabs = [['school', 'المدرسة'], ['teachers', 'المعلمون'], ['classes', 'الفصول'], ['settings', 'الإعدادات']];
  const pend = cd ? cd.students.reduce((a, s) => a + Object.values(s.projects).filter(p => p.status === 'pending').length, 0) : 0;
  const cls = T.classes || [];
  return `${topbar(`${cls.length ? `<label class="pill" style="margin:0;display:flex;gap:8px;align-items:center">الفصل <select id="cls">${cls.map(c => `<option value="${esc(c.id)}" ${c.id === T.cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : ''}<span class="pill">${esc(S.user.name)}${isAdmin() ? ' · أدمن' : ''}</span>`)}
  <nav class="tt"><div class="wrap">${isAdmin() ? atabs.map(([k, n]) => `<button data-tt="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('') + '<span class="sep"></span>' : ''}${cd ? ctabs.map(([k, n]) => `<button data-tt="${k}" class="${tab === k ? 'on' : ''}">${n}${k === 'proj' && pend ? ` <span class="tag w">${pend}</span>` : ''}</button>`).join('') : ''}<button data-tt="account" class="${tab === 'account' ? 'on' : ''}">حسابي</button></div></nav>
  <div class="wrap tview">${(!cd && ['over', 'grid', 'lessons', 'proj', 'studs'].includes(tab) ? TV.none : TV[tab] || TV.none)()}</div>`;
}
const TV = {};
const lessonsOf = cd => libOf(cd.cls.lib).lessons;
const passS = (cd, s, l) => { const k = cd.cls.lib + '/' + l.f; return l.proj ? s.projects[k]?.status === 'ok' : !l.qs.length || (s.progress[k]?.score ?? 0) >= cd.cls.pass; };
const curS = (cd, s) => { const L = lessonsOf(cd); const i = L.findIndex(l => !passS(cd, s, l)); return i < 0 ? L.length : i; };
const doneS = (cd, s) => lessonsOf(cd).filter(l => passS(cd, s, l)).length;
const starsS = s => Object.values(s.progress).reduce((a, r) => a + (r.stars || 0), 0) + Object.values(s.projects).reduce((a, r) => a + (r.status === 'ok' ? r.stars : 0), 0);
TV.none = () => `<div class="panel"><h2>لا توجد فصول بعد</h2><p>${isAdmin() ? 'أنشئ فصلًا من تبويب «الفصول» واختر له معلمًا وصفًا.' : 'اطلب من الأدمن أن يربطك بفصل.'}</p></div>`;
TV.over = () => {
  const cd = S.staff.cd, L = lessonsOf(cd), ss = cd.students.filter(s => s.active), n = ss.length;
  const avg = n ? Math.round(ss.reduce((a, s) => a + doneS(cd, s), 0) / n / L.length * 100) : 0;
  const stuck = ss.filter(s => { const i = curS(cd, s); const r = L[i] && s.progress[cd.cls.lib + '/' + L[i].f]; return r && r.score < cd.cls.pass; });
  const behind = ss.filter(s => curS(cd, s) < Math.min(cd.cls.openTo, L.length) - 1);
  const pend = ss.filter(s => Object.values(s.projects).some(p => p.status === 'pending'));
  const top3 = ss.slice().sort((a, b) => starsS(b) - starsS(a)).slice(0, 5);
  const dist = L.map((l, i) => ss.filter(s => curS(cd, s) === i).length), mx = Math.max(1, ...dist);
  return `<div><h1>فصل ${esc(cd.cls.name)}: ${avg}% من الترم مكتمل</h1><p class="mut" style="margin:0">${esc(libName(libOf(cd.cls.lib)))} · المعلم: ${esc(cd.cls.teacher)}</p></div>
  <div class="kpis"><div class="kpi">الطلاب<b>${n}</b></div><div class="kpi">مفتوح حتى<b>${cd.cls.openTo + 1}/${L.length}</b>${esc(L[cd.cls.openTo]?.title || 'لا شيء')}</div>
  <div class="kpi alert">لم يجتازوا تقييمًا<b>${stuck.length}</b>${stuck.map(s => esc(s.name.split(' ')[0])).join('، ') || 'لا أحد'}</div>
  <div class="kpi alert">مشاريع تنتظرك<b>${pend.length}</b>${pend.length ? '<button class="sec mini" data-tt="proj">راجعها</button>' : ''}</div></div>
  <div class="panel"><h2>أين يقف الطلاب الآن؟</h2><div class="bars">${L.map((l, i) => i <= cd.cls.openTo + 1 ? `<div><span class="t">${esc(l.title)}</span><span class="b"><i style="width:${dist[i] / mx * 100}%;${i > cd.cls.openTo ? 'background:var(--line)' : ''}"></i></span><b>${dist[i]}</b></div>` : '').join('')}</div></div>
  <div class="grid2"><div class="panel"><h2>متأخرون عن الفصل</h2>${behind.length ? behind.map(s => `<div class="lrow"><span>${esc(s.name)}<br><small class="mut">عند: ${esc(L[curS(cd, s)]?.title || '')}</small></span><button class="sec mini" data-note="${esc(s.id)}">رسالة تشجيع</button></div>`).join('') : '<p>لا أحد متأخر. ممتاز!</p>'}</div>
  <div class="panel"><h2>أبطال النجوم</h2>${top3.length ? top3.map((s, k) => `<div class="lrow"><span><b>${k + 1}.</b> ${esc(s.name)}</span><span class="stars">★ ${starsS(s)}</span></div>`).join('') : '<p>لا طلاب بعد.</p>'}</div></div>`;
};
TV.grid = () => {
  const cd = S.staff.cd, L = lessonsOf(cd);
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h2>جدول التقدّم: فصل ${esc(cd.cls.name)}</h2><button class="sec mini" data-act="csv">تنزيل Excel (CSV)</button></div><div class="scroll"><table class="heat"><thead><tr><th>الطالب</th>${L.map(l => `<th class="v">${esc(l.title)}</th>`).join('')}<th>★</th></tr></thead><tbody>
  ${cd.students.map(s => `<tr><td>${esc(s.name)}</td>${L.map(l => { const k = cd.cls.lib + '/' + l.f, r = s.progress[k], p = s.projects[k]; let c = 's0', t = ''; if (l.proj) { if (p?.status === 'ok') { c = 's' + (p.stars || 1); t = '✓' } else if (p?.status === 'pending') { c = 'sp'; t = '…' } } else if (r) { c = r.score >= cd.cls.pass ? 's' + Math.max(1, r.stars) : 'sf'; t = r.score } return `<td class="c"><span class="${c}" title="${r ? 'محاولات: ' + r.tries : ''}">${t}</span></td>` }).join('')}<td><b>${starsS(s)}</b></td></tr>`).join('')}
  </tbody></table></div><div class="legend"><span><i class="s3"></i>3 نجوم</span><span><i class="s2"></i>نجمتان</span><span><i class="s1"></i>نجمة</span><span><i class="sf"></i>أقل من ${cd.cls.pass}%</span><span><i class="sp"></i>مشروع ينتظرك</span><span><i class="s0"></i>لم يبدأ</span></div></div>`;
};
TV.lessons = () => {
  const cd = S.staff.cd, L = lessonsOf(cd);
  return `<div class="grid2"><div class="panel"><h2>نسبة النجاح لهذا الفصل</h2><div class="passv" id="pv">${cd.cls.pass}%</div><input type="range" id="pass" min="30" max="100" step="5" value="${cd.cls.pass}" aria-label="نسبة النجاح"><p class="mut small">الطالب يعيد التقييم بأسئلة مختارة عشوائيًا من بنك أسئلة الدرس.</p></div>
  <div class="panel"><h2>فتح الدروس حسب الجدول</h2><p>الطلاب لا يتجاوزون آخر حصة فتحتها، حتى لو أنهوا ما قبلها.</p><div class="row"><button class="pri" data-act="opennext">افتح الحصة التالية</button><button class="sec" data-act="closelast">أغلق آخر حصة</button></div></div></div>
  <div class="panel"><h2>حصص ${esc(libName(libOf(cd.cls.lib)))}</h2>${L.map((l, i) => `<div class="lrow"><span><small class="mut">${esc(l.period)}</small> <b>${esc(l.title)}</b> ${l.proj ? '<span class="tag w">مشروع يعتمده المعلم</span>' : `<small class="mut">· ${l.qs.length} سؤال في البنك</small>`} <a class="small" href="books/${cd.cls.lib}/${l.f}.html" target="_blank" rel="noopener">افتح الكتاب</a></span><button class="sw ${i <= cd.cls.openTo ? 'on' : ''}" data-sw="${i}" aria-label="فتح ${esc(l.title)}" aria-pressed="${i <= cd.cls.openTo}"></button></div>`).join('')}</div>`;
};
TV.proj = () => {
  const cd = S.staff.cd, L = lessonsOf(cd), list = [], done = [];
  cd.students.forEach(s => L.forEach(l => { const p = s.projects[cd.cls.lib + '/' + l.f]; if (p?.status === 'pending') list.push([s, l, p]); else if (p) done.push([s, l, p]); }));
  return `<div class="panel"><h2>مشاريع تنتظر اعتمادك</h2>${list.length ? list.map(([s, l, p]) => `<div class="lrow"><span><b>${esc(s.name)}</b> · ${esc(l.title)}<br>${p.comment ? `<small>«${esc(p.comment)}»</small><br>` : ''}${p.fileId ? `<button class="sec mini" data-file="${esc(p.fileId)}">شاهد الملف</button>` : '<small class="mut">بلا ملف</small>'}</span><span class="row">${[1, 2, 3].map(k => `<button class="sec mini" data-ap="${esc(s.id)}|${esc(l.f)}|${k}" aria-label="اعتماد بـ ${k} نجوم">${'★'.repeat(k)}</button>`).join('')}<button class="dang mini" data-ap="${esc(s.id)}|${esc(l.f)}|0">يعيده</button></span></div>`).join('') : '<p>لا توجد مشاريع جديدة.</p>'}
  <p class="mut small">اعتماد المشروع بالنجوم يفتح للطالب الحصة التالية. «يعيده» يرجعه للطالب ليحسّنه مع ملاحظتك.</p></div>
  ${done.length ? `<div class="panel"><h2>مشاريع سابقة</h2>${done.map(([s, l, p]) => `<div class="lrow"><span>${esc(s.name)} · ${esc(l.title)}</span><span>${p.status === 'ok' ? `<span class="stars">${'★'.repeat(p.stars)}</span>` : '<span class="tag w">أُعيد</span>'} ${p.fileId ? `<button class="sec mini" data-file="${esc(p.fileId)}">الملف</button>` : ''}</span></div>`).join('')}</div>` : ''}`;
};
TV.studs = () => {
  const cd = S.staff.cd, L = lessonsOf(cd), others = (S.staff.classes || []).filter(c => c.id !== cd.cls.id);
  return `<div class="panel"><h2>إضافة طلاب إلى فصل ${esc(cd.cls.name)}</h2><form id="addf"><label for="nn">اكتب كل اسم في سطر</label><textarea id="nn" placeholder="أحمد سالم&#10;ليان خالد"></textarea><button class="pri" style="margin-top:10px">إضافة وإنشاء الأكواد</button></form><p class="mut small">نحفظ الاسم والفصل فقط، بلا بريد إلكتروني ولا بيانات شخصية. كل طالب يأخذ كودًا من 5 حروف وأرقام.</p></div>
  <div class="panel"><div class="row" style="justify-content:space-between"><h2>الطلاب والأكواد (${cd.students.length})</h2><span class="row"><button class="sec mini" data-act="cards">طباعة بطاقات الدخول</button><button class="sec mini" data-act="csv">تنزيل CSV</button></span></div>
  <table class="stack"><thead><tr><th>الطالب</th><th>الكود</th><th>الإنجاز</th><th>إجراءات</th></tr></thead><tbody>
  ${cd.students.map(s => `<tr${s.active ? '' : ' style="opacity:.5"'}><td><b>${esc(s.name)}</b>${s.note ? `<br><small class="mut">رسالة: ${esc(s.note)}</small>` : ''}</td><td><span class="code">${esc(s.code)}</span></td><td>${doneS(cd, s)} / ${L.length}</td><td><span class="row"><button class="sec mini" data-note="${esc(s.id)}">رسالة</button><button class="sec mini" data-edit="${esc(s.id)}">تعديل</button></span></td></tr>`).join('')}</tbody></table></div>`;
};
TV.account = () => `<div class="panel" style="max-width:560px"><h2>حسابي</h2><p>${esc(S.user.name)} · <span class="code">${esc(S.user.username)}</span></p><form id="pwf"><label for="op">كلمة المرور الحالية</label><input id="op" type="password" dir="ltr" autocomplete="current-password"><label for="np">كلمة المرور الجديدة (6 أحرف على الأقل)</label><input id="np" type="password" dir="ltr" autocomplete="new-password"><p class="err" id="pwerr"></p><button class="pri">تغيير كلمة المرور</button></form></div>`;
TV.school = () => {
  const A = S.staff.ad, cs = A.classes, total = cs.reduce((a, c) => a + c.students, 0);
  const avg = total ? Math.round(cs.reduce((a, c) => a + c.pct * c.students, 0) / total) : 0;
  return `<div><h1>${esc(A.settings.schoolName || 'المدرسة')}: ${avg}% متوسط الإنجاز</h1><p class="mut" style="margin:0">لوحة الأدمن. تتحكم في المعلمين والفصول والإعدادات، وتفتح أي فصل من القائمة بالأعلى.</p></div>
  <div class="kpis"><div class="kpi">الطلاب<b>${total}</b></div><div class="kpi">الفصول<b>${cs.length}</b></div><div class="kpi">المعلمون<b>${A.staff.filter(s => s.active).length}</b></div><div class="kpi alert">مشاريع تنتظر<b>${cs.reduce((a, c) => a + c.pending, 0)}</b></div></div>
  <div class="panel"><h2>الفصول حسب الإنجاز</h2><div class="bars">${cs.slice().sort((a, b) => b.pct - a.pct).map(c => `<div><span class="t">${esc(c.name)} · ${esc(c.teacher)}</span><span class="b"><i style="width:${c.pct}%;background:${GCOL[libOf(c.lib)?.grade] || 'var(--b)'}"></i></span><b>${c.pct}%</b></div>`).join('') || '<p>لا فصول بعد.</p>'}</div></div>`;
};
TV.teachers = () => {
  const A = S.staff.ad;
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h2>المعلمون والحسابات</h2><button class="pri mini" data-staff="">إضافة معلم</button></div>
  <table class="stack"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الصلاحية</th><th>الفصول</th><th></th></tr></thead><tbody>
  ${A.staff.map(t => `<tr${t.active ? '' : ' style="opacity:.5"'}><td><b>${esc(t.name)}</b></td><td><span class="code">${esc(t.username)}</span></td><td>${t.role === 'admin' ? '<span class="tag g">أدمن</span>' : '<span class="tag n">معلم</span>'}${t.active ? '' : ' <span class="tag w">موقوف</span>'}</td><td>${A.classes.filter(c => c.teacherId === t.id).map(c => esc(c.name)).join('، ') || '—'}</td><td><button class="sec mini" data-staff="${esc(t.id)}">تعديل</button></td></tr>`).join('')}</tbody></table></div>`;
};
TV.classes = () => {
  const A = S.staff.ad;
  return `<div class="panel"><div class="row" style="justify-content:space-between"><h2>الفصول</h2><button class="pri mini" data-cls="">إنشاء فصل</button></div>
  <table class="stack"><thead><tr><th>الفصل</th><th>الصف والترم</th><th>المعلم</th><th>الطلاب</th><th>الإنجاز</th><th></th></tr></thead><tbody>
  ${A.classes.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(libName(libOf(c.lib)))}</td><td>${esc(c.teacher)}</td><td>${c.students}</td><td>${c.pct}%</td><td><span class="row"><button class="sec mini" data-cls="${esc(c.id)}">تعديل</button><button class="sec mini" data-enter="${esc(c.id)}">افتح الفصل</button></span></td></tr>`).join('')}</tbody></table>
  <p class="mut small">في بداية الترم الثاني عدّل الفصل واختر «الترم الثاني»، أو أنشئ فصلًا جديدًا وانقل الطلاب إليه.</p></div>`;
};
TV.settings = () => {
  const st = S.staff.ad.settings;
  return `<div class="panel" style="max-width:640px"><h2>إعدادات المنصة</h2><form id="setf"><label for="sn">اسم المدرسة (يظهر في الصفحة الرئيسية)</label><input id="sn" value="${esc(st.schoolName || '')}" maxlength="80">
  <label for="dp">نسبة النجاح الافتراضية للفصول الجديدة</label><input id="dp" type="number" min="30" max="100" step="5" value="${esc(st.defaultPass ?? 70)}" dir="ltr">
  <p class="err" id="serr"></p><button class="pri">حفظ</button></form></div>
  <div class="panel" style="max-width:640px"><h2>الكتب المتاحة على المنصة</h2>${CAT.libs.map(l => `<div class="lrow"><span>${esc(libName(l))}</span><span class="tag ${l.grade >= 7 ? 'n' : 'g'}">${l.lessons.length} حصة</span></div>`).join('')}<p class="mut small">كتب المرحلة المتوسطة تُضاف إلى مجلد books وتُحدَّث القائمة، بلا أي تغيير في الخادم سوى ملف الإجابات.</p></div>
  <div class="panel" style="max-width:640px"><h2>البيانات</h2><p>كل البيانات محفوظة في جدول Google Sheets الخاص بك (تبويبات Staff وClasses وStudents وProgress وProjects)، وصور المشاريع في مجلد على Google Drive. تقدر تفتح الجدول وتعدّل أي شيء بنفسك.</p>${CFG.API_URL ? '' : '<button class="dang" data-act="reset">إعادة البيانات التجريبية</button>'}</div>`;
};

/* ---------- نوافذ صغيرة ---------- */
function modal(html, onSubmit) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<form class="panel">${html}<p class="err" id="merr"></p><div class="row"><button class="pri">حفظ</button><button type="button" class="sec" data-x>إلغاء</button></div></form>`;
  document.body.append(m); const f = m.querySelector('form'); f.querySelector('input,select,textarea')?.focus();
  const close = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); });
  m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  f.addEventListener('submit', async e => { e.preventDefault(); const b = f.querySelector('.pri'); b.disabled = true; try { await onSubmit(f); close(); } catch (err) { f.querySelector('#merr').textContent = err.message; b.disabled = false; } });
  return m;
}
const stuOf = id => S.staff.cd.students.find(s => s.id === id);
function noteModal(id) {
  const s = stuOf(id);
  modal(`<h2>رسالة إلى ${esc(s.name)}</h2><label for="mn">تظهر له في أعلى صفحته (اتركها فارغة لحذفها)</label><input id="mn" value="${esc(s.note)}" maxlength="300">`, async f => { S.staff.cd = await api('updateStudent', { studentId: id, classId: S.staff.cid, note: f.querySelector('#mn').value }); render(); toast('ستظهر الرسالة للطالب'); });
}
function editStudent(id) {
  const s = stuOf(id), L = lessonsOf(S.staff.cd), others = (S.staff.classes || []).filter(c => c.id !== S.staff.cid && c.lib === S.staff.cd.cls.lib);
  const tried = L.filter(l => s.progress[S.staff.cd.cls.lib + '/' + l.f] || s.projects[S.staff.cd.cls.lib + '/' + l.f]);
  const m = modal(`<h2>تعديل: ${esc(s.name)}</h2><label for="en">الاسم</label><input id="en" value="${esc(s.name)}" maxlength="60">
    <label><input type="checkbox" id="ea" ${s.active ? 'checked' : ''} style="width:auto;min-height:0"> الحساب مفعّل</label>
    <label><input type="checkbox" id="ec" style="width:auto;min-height:0"> أنشئ كودًا جديدًا (الكود الحالي <span class="code">${esc(s.code)}</span> يتوقف)</label>
    ${others.length ? `<label for="em">نقل إلى فصل آخر</label><select id="em"><option value="">—</option>${others.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>` : ''}
    ${tried.length ? `<label for="er">مسح محاولات درس ليعيده من جديد</label><select id="er"><option value="">—</option>${tried.map(l => `<option value="${esc(S.staff.cd.cls.lib + '/' + l.f)}">${esc(l.title)}</option>`).join('')}</select>` : ''}
    <p><button type="button" class="dang mini" id="edel">حذف الطالب نهائيًا</button></p>`, async f => {
      const q = { studentId: id, classId: S.staff.cid, name: f.querySelector('#en').value, active: f.querySelector('#ea').checked, newCode: f.querySelector('#ec').checked };
      const mv = f.querySelector('#em')?.value; if (mv) q.moveTo = mv;
      const rl = f.querySelector('#er')?.value; if (rl) await api('resetLesson', { studentId: id, lesson: rl });
      S.staff.cd = await api('updateStudent', q); if (mv) await staffHome(); else render();
    });
  m.querySelector('#edel').addEventListener('click', async e => {
    const b = e.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'اضغط مرة أخرى للتأكيد: سيُحذف كل تقدّمه'; return; }
    S.staff.cd = await api('removeStudent', { studentId: id }); m.remove(); render(); toast('حُذف الطالب');
  });
}
function staffModal(id) {
  const t = id ? S.staff.ad.staff.find(x => x.id === id) : null, self = t && t.id === S.user.id;
  modal(`<h2>${t ? 'تعديل حساب' : 'إضافة معلم'}</h2><label for="sn2">الاسم</label><input id="sn2" value="${esc(t?.name || '')}" maxlength="60">
    <label for="su">اسم المستخدم (إنجليزي)</label><input id="su" dir="ltr" value="${esc(t?.username || '')}" autocapitalize="none">
    <label for="sp">${t ? 'كلمة مرور جديدة (اتركها فارغة لعدم التغيير)' : 'كلمة المرور'}</label><input id="sp" dir="ltr" type="text" autocomplete="off">
    ${self ? '' : `<label for="sr">الصلاحية</label><select id="sr"><option value="teacher">معلم: يرى فصوله فقط</option><option value="admin" ${t?.role === 'admin' ? 'selected' : ''}>أدمن: يتحكم في كل شيء</option></select>
    ${t ? `<label><input type="checkbox" id="sa" ${t.active ? 'checked' : ''} style="width:auto;min-height:0"> الحساب مفعّل</label>` : ''}`}`, async f => {
      S.staff.ad = await api('saveStaff', { id: t?.id, name: f.querySelector('#sn2').value, username: f.querySelector('#su').value, password: f.querySelector('#sp').value, role: f.querySelector('#sr')?.value, active: f.querySelector('#sa') ? f.querySelector('#sa').checked : undefined });
      render(); toast('حُفظ الحساب');
    });
}
function classModal(id) {
  const A = S.staff.ad, c = id ? A.classes.find(x => x.id === id) : null;
  const m = modal(`<h2>${c ? 'تعديل فصل' : 'إنشاء فصل'}</h2><label for="cn">اسم الفصل</label><input id="cn" value="${esc(c?.name || '')}" placeholder="مثال: 4/أ" maxlength="40">
    <label for="cl">الصف والترم</label><select id="cl">${CAT.libs.map(l => `<option value="${l.k}" ${c?.lib === l.k ? 'selected' : ''}>${esc(libName(l))}</option>`).join('')}</select>
    <label for="ct">المعلم</label><select id="ct">${A.staff.filter(t => t.active).map(t => `<option value="${esc(t.id)}" ${c?.teacherId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
    ${c ? `<p class="mut small">تغيير الصف أو الترم يعيد فتح الدروس من الحصة الأولى، والتقدّم السابق يبقى محفوظًا.</p><p><button type="button" class="dang mini" id="cdel">حذف الفصل</button></p>` : ''}`, async f => {
      S.staff.ad = await api('saveClass', { id: c?.id, name: f.querySelector('#cn').value, lib: f.querySelector('#cl').value, teacherId: f.querySelector('#ct').value });
      const d = await api('classes'); S.staff.classes = d.classes; if (!S.staff.cid && d.classes[0]) { S.staff.cid = d.classes[0].id; await loadClass(); }
      render(); toast('حُفظ الفصل');
    });
  m.querySelector('#cdel')?.addEventListener('click', async () => {
    try { S.staff.ad = await api('deleteClass', { classId: c.id }); m.remove(); if (S.staff.cid === c.id) S.staff.cid = null; await staffHome(); } catch (e) { m.querySelector('#merr').textContent = e.message; }
  });
}
async function showFile(fileId) {
  const d = await api('projectFile', { fileId });
  const bin = atob(d.data), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u8], { type: d.mime }));
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="panel"><h2>${esc(d.name || 'ملف المشروع')}</h2>${/^video/.test(d.mime) ? `<video class="media" controls src="${url}"></video>` : `<img class="media" alt="صورة المشروع" src="${url}">`}<button class="sec" data-x>إغلاق</button></div>`;
  document.body.append(m); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) { m.remove(); URL.revokeObjectURL(url); } });
}
function csv() {
  const cd = S.staff.cd, L = lessonsOf(cd), q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['الطالب', 'الكود', ...L.map(l => l.title), 'النجوم'], ...cd.students.map(s => [s.name, s.code, ...L.map(l => { const k = cd.cls.lib + '/' + l.f; return l.proj ? (s.projects[k]?.status === 'ok' ? '★' + s.projects[k].stars : s.projects[k]?.status === 'pending' ? 'ينتظر' : '') : (s.progress[k]?.score ?? '') }), starsS(s)])];
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `تقدم-فصل-${cd.cls.name.replace(/[\\/]/g, '-')}.csv`; document.body.append(a); a.click(); a.remove();
}
function cards() {
  const cd = S.staff.cd, p = document.createElement('div'); p.className = 'modal'; p.innerHTML = `<div class="panel" style="width:min(900px,100%)"><div class="row noprint" style="justify-content:space-between"><h2>بطاقات الدخول: فصل ${esc(cd.cls.name)}</h2><span class="row"><button class="pri mini" data-p>اطبع</button><button class="sec mini" data-x>إغلاق</button></span></div>
    <div id="printarea"><div class="cards">${cd.students.filter(s => s.active).map(s => `<div class="ccard"><b>${esc(s.name)}</b><small class="mut">فصل ${esc(cd.cls.name)} · كود الدخول</small><div class="code">${esc(s.code)}</div><small class="mut">ادخل من الصفحة الرئيسية للمنصة</small></div>`).join('')}</div></div></div>`;
  document.body.append(p); p.addEventListener('click', e => { if (e.target === p || e.target.closest('[data-x]')) p.remove(); if (e.target.closest('[data-p]')) try { print() } catch (err) { toast('الطباعة غير متاحة هنا') } });
}

/* ---------- العرض والأحداث ---------- */
function render() {
  const v = S.view;
  if (v !== 'student' && v !== 'lesson' && v !== 'staff') { document.body.className = ''; document.documentElement.style.setProperty('--g', '#0b5fd6'); }
  $('#app').innerHTML = v === 'primary' ? loginP() : v === 'middle' ? loginM() : v === 'staffLogin' ? loginS() : v === 'student' ? student() : v === 'lesson' ? lesson() : v === 'staff' ? staff() : gate();
  if (v === 'primary' || v === 'middle') $('#code')?.focus();
}
function route() {
  if (S.user) return;
  const h = location.hash.slice(1);
  go(h === 'primary' ? 'primary' : h === 'middle' ? 'middle' : h === 'staff' ? 'staffLogin' : 'gate');
}
addEventListener('hashchange', route);
addEventListener('message', e => { if (e.data && e.data.rbook === 'end' && S.view === 'lesson') { S.les.tab = 'quiz'; render(); scrollTo(0, 0); } });

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.closest('.modal')) return;
  const d = b.dataset;
  try {
    if (d.demo) { const [u, p] = d.demo.split('|'); if (p) staffLogin(u, p); else studentLogin(u); return; }
    if (d.open !== undefined) return openLesson(+d.open);
    if (d.lt) { S.les.tab = d.lt; render(); return; }
    if (d.qi !== undefined) { S.les.ans[+d.qi] = +d.o; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (d.tt) { S.staff.tab = d.tt; render(); scrollTo(0, 0); return; }
    if (d.sw !== undefined) { const i = +d.sw, c = S.staff.cd.cls; S.staff.cd = await api('setClass', { classId: c.id, openTo: i <= c.openTo ? i - 1 : i }); render(); toast(`الطلاب يصلون حتى: ${lessonsOf(S.staff.cd)[S.staff.cd.cls.openTo]?.title || 'لا شيء مفتوح'}`); return; }
    if (d.ap) {
      const [id, f, k] = d.ap.split('|'); let comment = '';
      if (+k === 0) { modal(`<h2>إعادة المشروع للطالب</h2><label for="rc">ملاحظتك ليحسّن المشروع</label><input id="rc" maxlength="300">`, async fm => { S.staff.cd = await api('reviewProject', { studentId: id, lesson: S.staff.cd.cls.lib + '/' + f, stars: 0, comment: fm.querySelector('#rc').value }); render(); toast('رجع المشروع للطالب'); }); return; }
      S.staff.cd = await api('reviewProject', { studentId: id, lesson: S.staff.cd.cls.lib + '/' + f, stars: +k, comment }); render(); toast(`اعتمدت المشروع ★${k}`); return;
    }
    if (d.note) return noteModal(d.note);
    if (d.edit) return editStudent(d.edit);
    if (d.staff !== undefined) return staffModal(d.staff);
    if (d.cls !== undefined) return classModal(d.cls);
    if (d.enter) { S.staff.cid = d.enter; await loadClass(); S.staff.tab = 'over'; render(); return; }
    if (d.file) return showFile(d.file);
    const a = d.act;
    if (a === 'out') logout();
    else if (a === 'home') { S.view = 'student'; render(); scrollTo(0, 0); try { const r = await api('me'); S.st = { ...S.st, ...r }; render(); } catch (err) {} }
    else if (a === 'grade') grade(b);
    else if (a === 'retry') { const l = libOf(S.st.cls.lib).lessons[S.les.i]; Object.assign(S.les, { ...pickQs(l), ans: {}, result: null }); render(); scrollTo(0, 0); }
    else if (a === 'opennext' || a === 'closelast') { const c = S.staff.cd.cls; S.staff.cd = await api('setClass', { classId: c.id, openTo: c.openTo + (a === 'opennext' ? 1 : -1) }); render(); }
    else if (a === 'csv') csv();
    else if (a === 'cards') cards();
    else if (a === 'reset') { window.DEMO_RESET(); logout(true); toast('رجعت البيانات التجريبية'); }
  } catch (err) { /* الرسالة ظهرت في toast */ }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (f.closest('.modal')) return; e.preventDefault();
  try {
    if (f.id === 'slogin') studentLogin($('#code').value);
    else if (f.id === 'tlogin') staffLogin($('#tu').value, $('#tp').value);
    else if (f.id === 'pform') submitProject(f);
    else if (f.id === 'addf') { const names = $('#nn').value.split(/\n+/).map(x => x.trim()).filter(Boolean); if (!names.length) return; S.staff.cd = await api('addStudents', { classId: S.staff.cid, names }); render(); toast(`أُضيف ${names.length} وأُنشئت الأكواد`); }
    else if (f.id === 'pwf') { try { await api('changePassword', { old: $('#op').value, password: $('#np').value }); toast('تغيّرت كلمة المرور'); f.reset(); } catch (err) { $('#pwerr').textContent = err.message; } }
    else if (f.id === 'setf') { S.staff.ad = await api('saveSettings', { schoolName: $('#sn').value, defaultPass: $('#dp').value }); S.school = S.staff.ad.settings.schoolName; toast('حُفظت الإعدادات'); render(); }
  } catch (err) {}
});
document.addEventListener('input', e => { if (e.target.id === 'pass') $('#pv').textContent = e.target.value + '%'; });
document.addEventListener('change', async e => {
  try {
    if (e.target.id === 'cls') { S.staff.cid = e.target.value; await loadClass(); if (!['over', 'grid', 'lessons', 'proj', 'studs'].includes(S.staff.tab)) S.staff.tab = 'over'; render(); }
    if (e.target.id === 'pass') { S.staff.cd = await api('setClass', { classId: S.staff.cid, pass: +e.target.value }); render(); toast('حُفظت نسبة النجاح'); }
  } catch (err) {}
});

/* ---------- البداية ---------- */
(async () => {
  try { const p = await api('ping'); S.school = p.school; } catch (e) {}
  if (S.token) {
    try { const d = await api('me'); if (d.user.role === 'student') { S.st = d; S.user = d.user; go('student'); } else { S.user = d.user; S.school = d.school; await staffHome(); } return; }
    catch (e) { setToken(null); }
  }
  route();
})();
}
