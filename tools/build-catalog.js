// يجمع الكتب في books/ ويستخرج فهرس الدروس وأسئلة التقييم
const fs=require('fs'),vm=require('vm'),path=require('path');
const SRC=process.argv[2], G3T1=process.argv[3], OUT=process.argv[4];
const libs=[
 ['g3t1',3,1,G3T1],['g3t2',3,2,SRC+'/مكتبة الصف الثالث - الترم الثاني'],
 ['g4t1',4,1,SRC+'/مكتبة الصف الرابع - الترم الأول'],['g4t2',4,2,SRC+'/مكتبة الصف الرابع - الترم الثاني'],
 ['g5t1',5,1,SRC+'/مكتبة الصف الخامس - الترم الأول'],['g5t2',5,2,SRC+'/مكتبة الصف الخامس - الترم الثاني'],
 ['g6t1',6,1,SRC+'/مكتبة الصف السادس - الترم الأول'],['g6t2',6,2,SRC+'/مكتبة الصف السادس - الترم الثاني'],
 ['g7t1',7,1,SRC+'/مكتبة الأول المتوسط - الترم الأول'],['g7t2',7,2,SRC+'/مكتبة الأول المتوسط - الترم الثاني'],
 ['g8t1',8,1,SRC+'/مكتبة الثاني المتوسط - الترم الأول'],['g8t2',8,2,SRC+'/مكتبة الثاني المتوسط - الترم الثاني'],
 ['g9t1',9,1,SRC+'/مكتبة الثالث المتوسط - الترم الأول'],['g9t2',9,2,SRC+'/مكتبة الثالث المتوسط - الترم الثاني']];
const order=['p0','u1l1','u1l2','u1l3','p1','u2l1','u2l2','u2l3','p2','u3l1','u3l2','u3l3','p3','u4l1','u4l2','u4l3','p4','p5'];
const cat={libs:[]},ans={};
for(const [k,g,t,dir] of libs){
  const dst=path.join(OUT,'books',k);fs.mkdirSync(dst,{recursive:true});
  for(const f of fs.readdirSync(dir)){if(!/\.(html|js|css)$/.test(f))continue;let s=fs.readFileSync(path.join(dir,f),'utf8');
    if(/\.html$/.test(f)&&f!=='index.html')s=s.replace('</body>','<script src="../embed.js"></script>\n</body>');
    fs.writeFileSync(path.join(dst,f),s);}
  const lib={k,grade:g,term:t,stage:g>=7?'m':'p',lessons:[]};
  for(const f of order){const h=fs.readFileSync(path.join(dir,f+'.html'),'utf8');
    const m=h.match(/<script>\s*(window\.LESSON[\s\S]*?)<\/script>/);const w={};vm.runInNewContext(m[1],{window:w});const L=w.LESSON;
    const qs=[],as=[];
    for(const p of L.pages)for(const b of p.blocks){
      if(b.t==='mcq'&&Array.isArray(b.o)&&typeof b.a==='number'){qs.push({q:b.q,o:b.o});as.push(b.a);}
      if(b.t==='tf'&&b.items)for(const it of b.items){const q=it.s||it.q||it[0];const a=it.a??it[1];if(typeof q!=='string'||typeof a!=='boolean')continue;qs.push({q,o:['صح','خطأ']});as.push(a?0:1);}
    }
    const proj=/^p[1-4]$/.test(f);
    lib.lessons.push({f,title:L.title,unit:L.unit,period:L.period,color:L.color||'#0b5fd6',badge:L.badge,proj,qs:proj?[]:qs});
    if(!proj)ans[k+'/'+f]=as;
  }
  cat.libs.push(lib);
}
fs.writeFileSync(path.join(OUT,'catalog.js'),'/* فهرس الدروس — يُولَّد آليًا من الكتب (tools/build-catalog.js) */\nwindow.CATALOG='+JSON.stringify(cat)+';\n');
fs.writeFileSync(path.join(OUT,'demo/answers.js'),'window.DEMO_ANSWERS='+JSON.stringify(ans)+';\n');
const meta=cat.libs.map(l=>({k:l.k,grade:l.grade,term:l.term,lessons:l.lessons.map(x=>({f:x.f,proj:x.proj,n:x.qs.length}))}));
fs.writeFileSync(path.join(OUT,'server/Answers.gs'),'/* مفاتيح الإجابات وترتيب الدروس — يُولَّد آليًا، لا تعدّله يدويًا */\nvar ANSWERS = '+JSON.stringify(ans)+';\nvar LIBS = '+JSON.stringify(meta)+';\n');
for(const l of cat.libs)console.log(l.k,l.lessons.map(x=>x.proj?'P':x.qs.length).join(' '));
