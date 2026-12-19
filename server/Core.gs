/*
 * منطق المنصة المشترك: يعمل كما هو داخل Google Apps Script (الخادم الحقيقي)
 * وداخل المتصفح في وضع التجربة. لا يعرف شيئًا عن Sheets أو localStorage،
 * بل يستخدم db و env اللذين يمرّرهما كل طرف.
 *
 * db:  rows(table) → مصفوفة كائنات · insert(table,obj) · update(table,obj) · remove(table,obj)
 * env: now() · uid() · hash(text) · sign(text) · saveFile(meta,base64) → fileId · readFile(fileId) → {mime,data}
 */
var TABLES = {
  Settings: ['key', 'value'],
  Staff: ['id', 'role', 'username', 'name', 'salt', 'hash', 'active', 'createdAt'],
  Classes: ['id', 'name', 'lib', 'teacherId', 'openTo', 'pass', 'createdAt'],
  Students: ['id', 'name', 'classId', 'code', 'note', 'active', 'createdAt'],
  Progress: ['studentId', 'lesson', 'score', 'stars', 'tries', 'updatedAt'],
  Projects: ['studentId', 'lesson', 'status', 'stars', 'fileId', 'fileName', 'mime', 'submittedAt', 'reviewedAt', 'comment']
};
var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var TOKEN_HOURS = 12;

function createApi(db, env, ANSWERS, LIBS) {
  function fail(msg) { var e = new Error(msg); e.userFacing = true; throw e; }
  function libOf(k) { for (var i = 0; i < LIBS.length; i++) if (LIBS[i].k === k) return LIBS[i]; return null; }
  function setting(k, d) { var r = db.rows('Settings').filter(function (x) { return x.key === k; })[0]; return r ? r.value : d; }
  function setSetting(k, v) {
    var r = db.rows('Settings').filter(function (x) { return x.key === k; })[0];
    if (r) { r.value = v; db.update('Settings', r); } else db.insert('Settings', { key: k, value: v });
  }
  function truthy(v) { return v === true || v === 'TRUE' || v === 'true' || v === 1 || v === '1'; }
  function num(v, d) { var n = Number(v); return isNaN(n) || v === '' ? d : n; }
  function clean(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 80); }

  /* ---------- الرموز (token) ---------- */
  function b64(s) { return env.b64(s); }
  function makeToken(p) { p.exp = env.now() + TOKEN_HOURS * 3600e3; var body = b64(JSON.stringify(p)); return body + '.' + env.sign(body); }
  function readToken(t) {
    if (!t || String(t).indexOf('.') < 0) fail('انتهت الجلسة، سجّل الدخول من جديد');
    var parts = String(t).split('.');
    if (env.sign(parts[0]) !== parts[1]) fail('انتهت الجلسة، سجّل الدخول من جديد');
    var p = JSON.parse(env.unb64(parts[0]));
    if (p.exp < env.now()) fail('انتهت الجلسة، سجّل الدخول من جديد');
    return p;
  }
  function pwHash(salt, pw) { return env.hash(salt + '|' + pw); }

  /* ---------- قواعد الفتح ---------- */
  function progressOf(sid) {
    var m = {};
    db.rows('Progress').forEach(function (r) { if (r.studentId === sid) m[r.lesson] = { score: num(r.score, 0), stars: num(r.stars, 0), tries: num(r.tries, 0) }; });
    return m;
  }
  function projectsOf(sid) {
    var m = {};
    db.rows('Projects').forEach(function (r) { if (r.studentId === sid) m[r.lesson] = { status: r.status, stars: num(r.stars, 0), comment: r.comment || '', fileName: r.fileName || '' }; });
    return m;
  }
  function classOf(id) { return db.rows('Classes').filter(function (c) { return c.id === id; })[0]; }
  function passOf(cls) { return num(cls.pass, num(setting('defaultPass', 70), 70)); }
  function passed(lib, i, prog, proj, pass) {
    var l = lib.lessons[i], key = lib.k + '/' + l.f;
    if (l.proj) return proj[key] && proj[key].status === 'ok';
    if (!l.n) return true;
    return prog[key] && prog[key].score >= pass;
  }
  function lessonStatus(cls, lib, i, prog, proj) {
    var pass = passOf(cls), key = lib.k + '/' + lib.lessons[i].f;
    if (passed(lib, i, prog, proj, pass)) return 'done';
    if (i > num(cls.openTo, 0)) return 'closed';
    if (i > 0 && !passed(lib, i - 1, prog, proj, pass)) return 'lock';
    if (lib.lessons[i].proj && proj[key] && proj[key].status === 'pending') return 'pend';
    return 'cur';
  }
  function lessonIndex(lib, f) { for (var i = 0; i < lib.lessons.length; i++) if (lib.lessons[i].f === f) return i; return -1; }

  /* ---------- الجلسات والصلاحيات ---------- */
  function staffById(id) { return db.rows('Staff').filter(function (s) { return s.id === id; })[0]; }
  function studentById(id) { return db.rows('Students').filter(function (s) { return s.id === id; })[0]; }
  function requireStaff(sess) { if (sess.role !== 'admin' && sess.role !== 'teacher') fail('غير مسموح'); var s = staffById(sess.uid); if (!s || !truthy(s.active)) fail('الحساب موقوف'); return s; }
  function requireAdmin(sess) { var s = requireStaff(sess); if (s.role !== 'admin') fail('هذه الصلاحية للأدمن فقط'); return s; }
  function myClasses(staff) { return db.rows('Classes').filter(function (c) { return staff.role === 'admin' || c.teacherId === staff.id; }); }
  function canClass(staff, classId) { var c = classOf(classId); if (!c || (staff.role !== 'admin' && c.teacherId !== staff.id)) fail('هذا الفصل ليس من فصولك'); return c; }
  function newCode() {
    var used = {}; db.rows('Students').forEach(function (s) { used[s.code] = 1; });
    for (var t = 0; t < 50; t++) { var c = ''; for (var i = 0; i < 5; i++) c += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length)); if (!used[c]) return c; }
    fail('تعذّر إنشاء كود');
  }

  function studentState(st) {
    var cls = classOf(st.classId); if (!cls) fail('فصلك غير موجود، راجع المعلم');
    var lib = libOf(cls.lib); if (!lib) fail('كتب هذا الصف غير متاحة بعد');
    var teacher = staffById(cls.teacherId);
    return {
      user: { role: 'student', id: st.id, name: st.name, note: st.note || '' },
      cls: { id: cls.id, name: cls.name, lib: cls.lib, openTo: num(cls.openTo, 0), pass: passOf(cls), teacher: teacher ? teacher.name : '' },
      progress: progressOf(st.id), projects: projectsOf(st.id), school: setting('schoolName', '')
    };
  }
  function classSummary(c) {
    var lib = libOf(c.lib), studs = db.rows('Students').filter(function (s) { return s.classId === c.id && truthy(s.active); });
    var prog = db.rows('Progress'), projs = db.rows('Projects'), done = 0, pend = 0;
    studs.forEach(function (s) {
      var p = {}, q = {};
      prog.forEach(function (r) { if (r.studentId === s.id) p[r.lesson] = { score: num(r.score, 0) }; });
      projs.forEach(function (r) { if (r.studentId === s.id) { q[r.lesson] = { status: r.status }; if (r.status === 'pending') pend++; } });
      if (lib) lib.lessons.forEach(function (l, i) { if (passed(lib, i, p, q, passOf(c))) done++; });
    });
    var t = staffById(c.teacherId);
    return { id: c.id, name: c.name, lib: c.lib, teacherId: c.teacherId, teacher: t ? t.name : '', openTo: num(c.openTo, 0), pass: passOf(c), students: studs.length, pct: lib && studs.length ? Math.round(done / studs.length / lib.lessons.length * 100) : 0, pending: pend };
  }

  /* ---------- الأوامر ---------- */
  var A = {};
  A.ping = function () { return { ok: true, school: setting('schoolName', ''), demo: !!env.demo }; };

  A.login = function (q) {
    if (q.kind === 'student') {
      var code = clean(q.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
      var st = db.rows('Students').filter(function (s) { return String(s.code).toUpperCase() === code && truthy(s.active); })[0];
      if (!st) fail('الكود غير صحيح، اسأل معلمك');
      var state = studentState(st);
      state.token = makeToken({ uid: st.id, role: 'student' });
      return state;
    }
    var u = clean(q.username, 40).toLowerCase();
    var s = db.rows('Staff').filter(function (x) { return String(x.username).toLowerCase() === u; })[0];
    if (!s || !truthy(s.active) || pwHash(s.salt, String(q.password || '')) !== s.hash) fail('اسم المستخدم أو كلمة المرور غير صحيحة');
    return { token: makeToken({ uid: s.id, role: s.role }), user: { role: s.role, id: s.id, name: s.name, username: s.username }, school: setting('schoolName', '') };
  };

  /* الطالب */
  A.me = function (q, sess) {
    if (sess.role !== 'student') { var s = requireStaff(sess); return { user: { role: s.role, id: s.id, name: s.name, username: s.username }, school: setting('schoolName', '') }; }
    var st = studentById(sess.uid); if (!st || !truthy(st.active)) fail('الحساب موقوف'); return studentState(st);
  };
  A.grade = function (q, sess) {
    if (sess.role !== 'student') fail('التقييم للطلاب');
    var st = studentById(sess.uid); if (!st || !truthy(st.active)) fail('الحساب موقوف');
    var cls = classOf(st.classId), lib = libOf(cls.lib), i = lessonIndex(lib, q.lesson);
    if (i < 0 || lib.lessons[i].proj) fail('درس غير موجود');
    var prog = progressOf(st.id), proj = projectsOf(st.id), s = lessonStatus(cls, lib, i, prog, proj);
    if (s === 'lock') fail('اجتز تقييم الدرس السابق أولًا');
    if (s === 'closed') fail('هذا الدرس لم يفتحه المعلم بعد');
    var key = lib.k + '/' + q.lesson, keyAns = ANSWERS[key] || [], need = Math.min(5, keyAns.length);
    var idx = Object.keys(q.answers || {}).map(Number).filter(function (k, j, a) { return k >= 0 && k < keyAns.length && a.indexOf(k) === j; });
    if (idx.length < need) fail('أجب عن كل الأسئلة');
    var wrong = idx.filter(function (k) { return Number(q.answers[k]) !== keyAns[k]; });
    var score = Math.round((idx.length - wrong.length) / idx.length * 100), pass = passOf(cls);
    var stars = score >= 90 ? 3 : score >= 80 ? 2 : score >= pass ? 1 : 0;
    var row = db.rows('Progress').filter(function (r) { return r.studentId === st.id && r.lesson === key; })[0];
    if (row) { row.score = Math.max(num(row.score, 0), score); row.stars = Math.max(num(row.stars, 0), stars); row.tries = num(row.tries, 0) + 1; row.updatedAt = env.now(); db.update('Progress', row); }
    else db.insert('Progress', { studentId: st.id, lesson: key, score: score, stars: stars, tries: 1, updatedAt: env.now() });
    var out = studentState(st); out.result = { score: score, stars: stars, wrong: wrong, passed: score >= pass };
    return out;
  };
  A.submitProject = function (q, sess) {
    if (sess.role !== 'student') fail('التسليم للطلاب');
    var st = studentById(sess.uid), cls = classOf(st.classId), lib = libOf(cls.lib), i = lessonIndex(lib, q.lesson);
    if (i < 0 || !lib.lessons[i].proj) fail('مشروع غير موجود');
    var s = lessonStatus(cls, lib, i, progressOf(st.id), projectsOf(st.id));
    if (s !== 'cur') fail(s === 'pend' ? 'سلّمت المشروع، ينتظر المعلم' : 'المشروع غير متاح الآن');
    var key = lib.k + '/' + q.lesson, fileId = '', fname = '', mime = '';
    if (q.file && q.file.data) {
      mime = clean(q.file.mime, 60); if (!/^(image|video)\//.test(mime)) fail('ارفع صورة أو فيديو فقط');
      fname = clean(cls.name + ' - ' + st.name + ' - ' + q.lesson + '.' + (mime.split('/')[1] || 'bin'), 120);
      fileId = env.saveFile({ name: fname, mime: mime }, q.file.data);
    }
    var row = db.rows('Projects').filter(function (r) { return r.studentId === st.id && r.lesson === key; })[0];
    var v = { studentId: st.id, lesson: key, status: 'pending', stars: 0, fileId: fileId, fileName: fname, mime: mime, submittedAt: env.now(), reviewedAt: '', comment: clean(q.comment, 300) };
    if (row) { for (var k in v) row[k] = v[k]; db.update('Projects', row); } else db.insert('Projects', v);
    return studentState(st);
  };

  /* المعلم والأدمن */
  A.classes = function (q, sess) { var s = requireStaff(sess); return { classes: myClasses(s).map(classSummary) }; };
  A.classData = function (q, sess) {
    var s = requireStaff(sess), c = canClass(s, q.classId), prog = db.rows('Progress'), projs = db.rows('Projects');
    var studs = db.rows('Students').filter(function (x) { return x.classId === c.id; }).map(function (x) {
      var p = {}, j = {};
      prog.forEach(function (r) { if (r.studentId === x.id) p[r.lesson] = { score: num(r.score, 0), stars: num(r.stars, 0), tries: num(r.tries, 0), at: r.updatedAt }; });
      projs.forEach(function (r) { if (r.studentId === x.id) j[r.lesson] = { status: r.status, stars: num(r.stars, 0), fileId: r.fileId, fileName: r.fileName, mime: r.mime, at: r.submittedAt, comment: r.comment || '' }; });
      return { id: x.id, name: x.name, code: x.code, note: x.note || '', active: truthy(x.active), progress: p, projects: j };
    });
    return { cls: classSummary(c), students: studs };
  };
  A.setClass = function (q, sess) {
    var s = requireStaff(sess), c = canClass(s, q.classId), lib = libOf(c.lib);
    if (q.openTo != null) c.openTo = Math.max(-1, Math.min(lib.lessons.length - 1, Math.round(num(q.openTo, 0))));
    if (q.pass != null) c.pass = Math.max(30, Math.min(100, Math.round(num(q.pass, 70))));
    db.update('Classes', c); return A.classData(q, sess);
  };
  A.addStudents = function (q, sess) {
    var s = requireStaff(sess), c = canClass(s, q.classId);
    var names = (q.names || []).map(function (n) { return clean(n, 60); }).filter(Boolean).slice(0, 60);
    if (!names.length) fail('اكتب اسمًا واحدًا على الأقل');
    names.forEach(function (n) { db.insert('Students', { id: env.uid(), name: n, classId: c.id, code: newCode(), note: '', active: true, createdAt: env.now() }); });
    return A.classData(q, sess);
  };
  A.updateStudent = function (q, sess) {
    var s = requireStaff(sess), st = studentById(q.studentId); if (!st) fail('الطالب غير موجود');
    canClass(s, st.classId);
    if (q.name != null) st.name = clean(q.name, 60) || st.name;
    if (q.note != null) st.note = clean(q.note, 300);
    if (q.active != null) st.active = !!q.active;
    if (q.newCode) st.code = newCode();
    if (q.moveTo) { canClass(s, q.moveTo); st.classId = q.moveTo; }
    db.update('Students', st); return A.classData({ classId: q.classId || st.classId }, sess);
  };
  A.removeStudent = function (q, sess) {
    var s = requireStaff(sess), st = studentById(q.studentId); if (!st) fail('الطالب غير موجود');
    canClass(s, st.classId);
    db.rows('Progress').filter(function (r) { return r.studentId === st.id; }).forEach(function (r) { db.remove('Progress', r); });
    db.rows('Projects').filter(function (r) { return r.studentId === st.id; }).forEach(function (r) { db.remove('Projects', r); });
    db.remove('Students', st); return A.classData({ classId: st.classId }, sess);
  };
  A.resetLesson = function (q, sess) {
    var s = requireStaff(sess), st = studentById(q.studentId); if (!st) fail('الطالب غير موجود');
    canClass(s, st.classId);
    db.rows('Progress').filter(function (r) { return r.studentId === st.id && r.lesson === q.lesson; }).forEach(function (r) { db.remove('Progress', r); });
    db.rows('Projects').filter(function (r) { return r.studentId === st.id && r.lesson === q.lesson; }).forEach(function (r) { db.remove('Projects', r); });
    return A.classData({ classId: st.classId }, sess);
  };
  A.reviewProject = function (q, sess) {
    var s = requireStaff(sess), st = studentById(q.studentId); if (!st) fail('الطالب غير موجود');
    canClass(s, st.classId);
    var row = db.rows('Projects').filter(function (r) { return r.studentId === st.id && r.lesson === q.lesson; })[0];
    if (!row) fail('لا يوجد تسليم');
    var k = Math.round(num(q.stars, 0));
    row.status = k > 0 ? 'ok' : 'returned'; row.stars = Math.max(0, Math.min(3, k)); row.reviewedAt = env.now(); row.comment = clean(q.comment, 300);
    db.update('Projects', row); return A.classData({ classId: st.classId }, sess);
  };
  A.projectFile = function (q, sess) {
    var s = requireStaff(sess), row = db.rows('Projects').filter(function (r) { return r.fileId === q.fileId; })[0];
    if (!row || !q.fileId) fail('الملف غير موجود');
    canClass(s, studentById(row.studentId).classId);
    return env.readFile(q.fileId);
  };
  A.changePassword = function (q, sess) {
    var s = requireStaff(sess);
    if (pwHash(s.salt, String(q.old || '')) !== s.hash) fail('كلمة المرور الحالية غير صحيحة');
    if (String(q.password || '').length < 6) fail('كلمة المرور 6 أحرف على الأقل');
    s.salt = env.uid(); s.hash = pwHash(s.salt, String(q.password)); db.update('Staff', s); return { ok: true };
  };

  /* الأدمن فقط */
  A.adminData = function (q, sess) {
    requireAdmin(sess);
    var settings = {}; db.rows('Settings').forEach(function (r) { if (!/secret|folder/i.test(r.key)) settings[r.key] = r.value; });
    return {
      staff: db.rows('Staff').map(function (x) { return { id: x.id, role: x.role, username: x.username, name: x.name, active: truthy(x.active) }; }),
      classes: db.rows('Classes').map(classSummary), settings: settings,
      counts: { students: db.rows('Students').filter(function (x) { return truthy(x.active); }).length }
    };
  };
  A.saveStaff = function (q, sess) {
    var me = requireAdmin(sess), u = clean(q.username, 40).toLowerCase().replace(/\s+/g, '');
    if (!u || !/^[a-z0-9._-]+$/.test(u)) fail('اسم المستخدم بالإنجليزية والأرقام فقط');
    if (db.rows('Staff').some(function (x) { return x.username === u && x.id !== q.id; })) fail('اسم المستخدم مستخدم من قبل');
    var row = q.id ? staffById(q.id) : null;
    if (!row) {
      if (String(q.password || '').length < 6) fail('كلمة المرور 6 أحرف على الأقل');
      row = { id: env.uid(), role: q.role === 'admin' ? 'admin' : 'teacher', username: u, name: clean(q.name, 60) || u, salt: env.uid(), hash: '', active: true, createdAt: env.now() };
      row.hash = pwHash(row.salt, String(q.password)); db.insert('Staff', row);
    } else {
      row.username = u; row.name = clean(q.name, 60) || row.name;
      if (q.role && row.id !== me.id) row.role = q.role === 'admin' ? 'admin' : 'teacher';
      if (q.active != null && row.id !== me.id) row.active = !!q.active;
      if (q.password) { if (String(q.password).length < 6) fail('كلمة المرور 6 أحرف على الأقل'); row.salt = env.uid(); row.hash = pwHash(row.salt, String(q.password)); }
      db.update('Staff', row);
    }
    return A.adminData(q, sess);
  };
  A.saveClass = function (q, sess) {
    requireAdmin(sess);
    if (!libOf(q.lib)) fail('اختر الصف والترم');
    var name = clean(q.name, 40); if (!name) fail('اكتب اسم الفصل');
    var t = staffById(q.teacherId); if (!t) fail('اختر المعلم');
    var row = q.id ? classOf(q.id) : null;
    if (!row) db.insert('Classes', { id: env.uid(), name: name, lib: q.lib, teacherId: t.id, openTo: 0, pass: '', createdAt: env.now() });
    else { if (row.lib !== q.lib) row.openTo = 0; row.name = name; row.lib = q.lib; row.teacherId = t.id; db.update('Classes', row); }
    return A.adminData(q, sess);
  };
  A.deleteClass = function (q, sess) {
    requireAdmin(sess); var c = classOf(q.classId); if (!c) fail('الفصل غير موجود');
    if (db.rows('Students').some(function (s) { return s.classId === c.id; })) fail('انقل طلاب الفصل أو احذفهم أولًا');
    db.remove('Classes', c); return A.adminData(q, sess);
  };
  A.saveSettings = function (q, sess) {
    requireAdmin(sess);
    if (q.schoolName != null) setSetting('schoolName', clean(q.schoolName, 80));
    if (q.defaultPass != null) setSetting('defaultPass', Math.max(30, Math.min(100, Math.round(num(q.defaultPass, 70)))));
    return A.adminData(q, sess);
  };

  var WRITES = { grade: 1, submitProject: 1, setClass: 1, addStudents: 1, updateStudent: 1, removeStudent: 1, resetLesson: 1, reviewProject: 1, changePassword: 1, saveStaff: 1, saveClass: 1, deleteClass: 1, saveSettings: 1 };
  return {
    isWrite: function (a) { return !!WRITES[a]; },
    handle: function (q) {
      var f = A[q.action]; if (!f) fail('أمر غير معروف');
      var sess = q.action === 'login' || q.action === 'ping' ? null : readToken(q.token);
      return f(q, sess);
    }
  };
}
