/*
 * خادم منصة منهج الروبوتات (Google Apps Script)
 * يُلصق هذا الملف مع Core.gs و Answers.gs داخل مشروع Apps Script المرتبط بجدول Google Sheets.
 * الخطوات كاملة في «دليل التركيب».
 */

/* ---------- 1) شغّل هذه الدالة مرة واحدة من المحرّر ---------- */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABLES).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var cols = TABLES[name];
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#0b5fd6').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(2, 1, sh.getMaxRows() - 1, cols.length).setNumberFormat('@'); // نص، حتى لا تتحوّل الأكواد إلى أرقام
  });
  var first = ss.getSheetByName('Sheet1') || ss.getSheetByName('ورقة1');
  if (first && ss.getSheets().length > 1) ss.deleteSheet(first);

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!props.getProperty('FOLDER')) {
    var folder = DriveApp.createFolder('منصة الروبوتات - تسليمات المشاريع');
    props.setProperty('FOLDER', folder.getId());
  }
  var db = sheetDb();
  if (!db.rows('Staff').some(function (s) { return s.role === 'admin'; })) {
    var pw = Math.random().toString(36).slice(2, 10);
    var salt = Utilities.getUuid();
    db.insert('Staff', { id: Utilities.getUuid(), role: 'admin', username: 'admin', name: 'مدير المنصة', salt: salt, hash: serverEnv().hash(salt + '|' + pw), active: true, createdAt: Date.now() });
    db.insert('Settings', { key: 'defaultPass', value: 70 });
    db.insert('Settings', { key: 'schoolName', value: '' });
    Logger.log('تم التجهيز. حساب الأدمن:  اسم المستخدم: admin   كلمة المرور: ' + pw + '   (غيّرها بعد أول دخول)');
  } else Logger.log('الجداول جاهزة، وحساب الأدمن موجود من قبل.');
}

/* ---------- 2) نقطة الاتصال التي يكلّمها الموقع ---------- */
function doPost(e) {
  var q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return out({ error: 'طلب غير صالح' }); }
  var api = createApi(sheetDb(), serverEnv(), ANSWERS, LIBS);
  var lock = null;
  try {
    if (api.isWrite(q.action)) { lock = LockService.getScriptLock(); lock.waitLock(25000); }
    return out({ ok: true, data: api.handle(q) });
  } catch (err) {
    return out({ error: err.userFacing ? err.message : 'حدث خطأ في الخادم، حاول مرة أخرى' , detail: err.userFacing ? undefined : String(err) });
  } finally { if (lock) lock.releaseLock(); }
}
function doGet() { return out({ ok: true, data: { ping: 'منصة منهج الروبوتات تعمل' } }); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- قاعدة البيانات فوق Google Sheets ---------- */
function sheetDb() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), cache = {};
  function load(t) {
    if (cache[t]) return cache[t];
    var sh = ss.getSheetByName(t); if (!sh) throw new Error('الجدول ' + t + ' غير موجود، شغّل setup');
    var cols = TABLES[t], n = sh.getLastRow() - 1;
    var vals = n > 0 ? sh.getRange(2, 1, n, cols.length).getValues() : [];
    var rows = [];
    vals.forEach(function (v, i) {
      if (v.every(function (x) { return x === ''; })) return;
      var o = { _r: i + 2 }; cols.forEach(function (c, j) { o[c] = v[j]; }); rows.push(o);
    });
    return (cache[t] = { sh: sh, cols: cols, rows: rows });
  }
  function vec(T, o) { return T.cols.map(function (c) { var v = o[c]; return v == null ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }); }
  return {
    rows: function (t) { return load(t).rows.slice(); },
    insert: function (t, o) { var T = load(t); T.sh.appendRow(vec(T, o)); o._r = T.sh.getLastRow(); T.rows.push(o); },
    update: function (t, o) { var T = load(t); T.sh.getRange(o._r, 1, 1, T.cols.length).setValues([vec(T, o)]); },
    remove: function (t, o) {
      var T = load(t); T.sh.deleteRow(o._r);
      T.rows = T.rows.filter(function (r) { return r !== o; });
      T.rows.forEach(function (r) { if (r._r > o._r) r._r--; });
    }
  };
}

/* ---------- أدوات الخادم ---------- */
function sha(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function serverEnv() {
  var props = PropertiesService.getScriptProperties(), secret = props.getProperty('SECRET');
  return {
    now: function () { return Date.now(); },
    uid: function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 16); },
    hash: function (s) { for (var i = 0; i < 300; i++) s = sha(s); return s; },
    sign: function (s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret, Utilities.Charset.UTF_8)); },
    b64: function (s) { return Utilities.base64EncodeWebSafe(s, Utilities.Charset.UTF_8); },
    unb64: function (s) { return Utilities.newBlob(Utilities.base64DecodeWebSafe(s)).getDataAsString('UTF-8'); },
    saveFile: function (meta, data) {
      var bytes = Utilities.base64Decode(data);
      if (bytes.length > 20 * 1024 * 1024) { var e = new Error('الملف أكبر من 20 ميجا'); e.userFacing = true; throw e; }
      var f = DriveApp.getFolderById(props.getProperty('FOLDER')).createFile(Utilities.newBlob(bytes, meta.mime, meta.name));
      return f.getId();
    },
    readFile: function (id) { var b = DriveApp.getFileById(id).getBlob(); return { mime: b.getContentType(), name: b.getName(), data: Utilities.base64Encode(b.getBytes()) }; }
  };
}
