import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {getDatabase,ref,onValue,set,update,remove,runTransaction} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js';
const $=s=>document.querySelector(s),app=$('#app'),ls=localStorage;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{return JSON.parse(ls[k])??d}catch{return d}},put=(k,v)=>{ls[k]=JSON.stringify(v);if(db&&(k==='private'||k==='pd'))set(R(`stamp/mine/${me}/${k}`),ls[k])};
const day=(d=new Date())=>d.toLocaleDateString('en-CA'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const rand=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
let cfg=get('cfg'),me=ls.me,data={},tab='today',db,offset=0,start=Date.now(),lastBeep=0,ready=false;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
const parse=t=>Object.fromEntries([...t.matchAll(/(\w+)["']?\s*:\s*["']([^"']+)["']/g)].map(m=>[m[1],m[2]]));
let shared=null;try{const r=await fetch('config.txt',{cache:'no-store'});if(r.ok){const f=parse(await r.text());if(f.apiKey&&f.databaseURL)shared=f}}catch{}
if(cfg?.p!==3)cfg=null;
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('');
let myUid='';
const members=()=>Object.entries(data.members||{}),nm=u=>esc(data.members?.[u]?.name||'عضوة'),canEdit=()=>!data.locked||!!data.admins?.[myUid];
const R=p=>ref(db,`rooms/${cfg.room}/${p}`),now=()=>Date.now()+offset;
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(e.t);e.t=setTimeout(()=>e.hidden=true,6000)}
function alarm(t){toast(t);navigator.vibrate?.([400,200,400,200,600]);try{const a=new AudioContext();[0,.3,.6].forEach(d=>{const o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start(a.currentTime+d);o.stop(a.currentTime+d+.2)})}catch{}}
function push(title,to='all'){fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:`injaz-${cfg.room}-${to}`,title,message:'افتحي رَواحٌ',priority:5,click:location.origin+location.pathname})}).then(r=>toast(r.ok?'وصل النداء للإرسال':'لم يُرسل الإشعار')).catch(()=>toast('تعذر إرسال الإشعار'))}
function ask(html,ok){const d=$('#dlg');d.innerHTML=`<form method="dialog">${html}<div class="row"><button class="g" value="ok">حفظ</button><button value="no" formnovalidate>إلغاء</button></div></form>`;d.returnValue='';d.onclose=()=>d.returnValue==='ok'&&ok(Object.fromEntries(new FormData(d.firstChild)));d.showModal()}

function setup(){
 if(!shared){app.innerHTML='<div class="card">ملف config.txt غير موجود أو ناقص.</div>';return}
 app.innerHTML=`<h1>رَواحٌ</h1><div class="card"><input id="n" placeholder="اسمك (استخدميه نفسه دائماً)"><input id="pin" type="password" placeholder="رقمك السري الخاص (4 أو أكثر)"><input id="pw" type="password" placeholder="كلمة سر الحلقة (8 أحرف أو أكثر)"><input id="ad" type="password" placeholder="كلمة المشرفة (اختيارية)"><button class="g" data-a="enter">دخول</button><br><small>المشرفة: اكتبي كلمة المشرفة. العضوات: اتركنها فارغة.</small></div>`}

async function boot(){
 if(!cfg||!me)return setup();
 try{const f=initializeApp(cfg.fb),c=await signInAnonymously(getAuth(f));myUid=c.user.uid;db=getDatabase(f)}catch(e){app.innerHTML=`<div class="card">تعذر الاتصال: ${esc(e.message)}<br><button data-a="reset">إعادة المحاولة</button></div>`;return}
 if(cfg.admin){await set(ref(db,'secrets/'+cfg.room),cfg.admin).catch(()=>{});
  try{await set(R('admins/'+myUid),cfg.admin);await set(R('locked'),true)}catch{toast('كلمة المشرفة غير صحيحة')}}
 if(cfg.pin){const old=await new Promise(r=>onValue(R(`members/${me}/pin`),s=>r(s.val()),{onlyOnce:true}));
  if(old&&old!==cfg.pin){ls.removeItem('cfg');ls.removeItem('me');app.innerHTML='<div class="card">رقمك السري غير صحيح<br><button data-a="retry">إعادة المحاولة</button></div>';return}
  await set(R(`members/${me}/pin`),cfg.pin)}
 await set(R(`members/${me}/name`),ls.myName);
 onValue(ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0);
 onValue(R(''),s=>{data=s.val()||{};
  if(!data.members?.[me]&&ready){ls.removeItem('me');location.reload();return}
  for(const c of [data.call?.[me],data.call?.all])if(c&&c.at>start&&c.by!==me){start=c.at;alarm(`${data.members?.[c.by]?.name||'عضوة'} تناديكِ`)}
  const m=data.msg;if(m&&m.at>start&&m.by!==me){start=m.at;toast(`${data.members?.[m.by]?.name||''}: ${m.text}`)}
  for(const k of ['private','pd']){const v=data.stamp?.mine?.[me]?.[k];if(v)ls[k]=v}
  ready=true;render()},e=>app.textContent='راجعي قواعد قاعدة البيانات: '+e.message)}

const pages=()=>({worship:'العبادات',habits:'العادات',tasks:'مسعى',...data.pages});
const items=()=>[...Object.entries(data.items||{}),...Object.entries(get('private',{}))];
const key=i=>i.repeat==='once'?'once':day();
const count=(id,i,u)=>i.private?get('pd',{})[key(i)]?.[id]||0:data.done?.[key(i)]?.[id]?.[u]||0;
const active=(u,d)=>Object.values(data.done?.[d]||{}).some(x=>x[u])||Object.values(data.done?.once||{}).some(x=>data.stamp?.[u]?.[d]);
function streak(u){let n=0,d=new Date();if(!active(u,day(d)))d.setDate(d.getDate()-1);while(active(u,day(d))){n++;d.setDate(d.getDate()-1)}return n}

let tod='';
const clockTod=()=>{const h=new Date().getHours();return h>=4&&h<11?'rise':h>=11&&h<16?'day':h>=16&&h<19?'set':'night'};
const SKY={rise:['#bfe6c4','#ffe9a3','#5aa7a0','صباح الخير'],day:['#7cc6f2','#d9f1ff','#2f86b8','طاب نهارك'],set:['#8d6cc4','#ffb08a','#7a5a93','مساء الخير'],night:['#0d1436','#2a3566','#13254a','مساء الخير']};
function flower(x,y,r,p){const k=.45+.55*p;return `<g transform="translate(${x} ${y})"><path d="M0 0v${r*2.4}" stroke="#3f8f5a" stroke-width="3"/>${p>0?`<g transform="scale(${k})">${[0,60,120,180,240,300].map(a=>`<ellipse cy="${-r*.7}" rx="${r*(.2+.25*p)}" ry="${r*.75}" fill="#ec7fa8" transform="rotate(${a*(.25+.75*p)-(1-p)*112})"/>`).join('')}${p>=1?`<circle r="${r*.4}" fill="#ffd86b"/>`:''}</g>`:`<path d="M0 ${-r}Q${r*.8} 0 0 ${r*.4}Q${-r*.8} 0 0 ${-r}" fill="#d9779a"/>`}</g>`}
const part=([id,i])=>Math.min(count(id,i,me)/i.target,1);
const blooms=()=>[...items().map(h=>({id:h[0],act:'inc',name:h[1].name,p:part(h),t:`${count(h[0],h[1],me)} / ${h[1].target}`})),{id:'',act:'addrec',name:'الورد',p:recs(me,day()).length?1:0,t:recs(me,day()).length?'تم ✓':'سجّلي'},{id:'',act:'drink',name:'كوب الماء',p:Math.min(glass()/8,1),t:`${glass()} / 8`}];
const isDone=([id,i])=>count(id,i,me)>=i.target;
function scene(hab){const t=tod||clockTod(),[a,b,sea]=SKY[t],n=t==='night',y={rise:112,day:45,set:118}[t];
 return `<svg class="scene" viewBox="0 0 360 230" role="img" aria-label="بستان على البحر"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="360" height="230" fill="url(#sk)"/>
 ${n?Array.from({length:24},(_,i)=>`<circle cx="${(i*67)%350+5}" cy="${(i*29)%90+6}" r="${i%3?1:1.8}" fill="#fff"/>`).join('')+'<path d="M292 24a22 22 0 1 0 22 34a18 18 0 1 1-22-34" fill="#ffe9ad"/>':`<circle class="sun" cx="260" cy="${y}" r="24" fill="${t==='set'?'#ff8a5c':'#ffe066'}"/>`}
 <rect y="128" width="360" height="102" fill="${sea}"/><path class="wave" d="M-20 145q15-6 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" fill="none" stroke="#fff6" stroke-width="2"/>
 <g class="boat"><path d="M92 146h56l-10 14h-36z" fill="#8a4b32"/><path d="M119 92v54h30z" fill="#fff4e6"/><path d="M115 104v42H92z" fill="#ffd9e4"/></g>
 <path d="M0 188Q80 150 170 184T360 172V230H0z" fill="${n?'#1f4a3a':'#7fbf6a'}"/><path d="M0 208Q120 184 230 208T360 200V230H0z" fill="${n?'#17392d':'#5fa556'}"/>
 <g transform="translate(272 126)"><path d="M0 18h60v52H0zM42 0h18v18H42z" fill="#d9ab7c"/><path d="M46 2v14M51 2v14M56 2v14" stroke="#7a5136" stroke-width="2"/>${[8,26].map(x=>`<path d="M${x} 46v-12q6-8 12 0v12z" fill="${n?'#ffd866':'#6b4a3a'}"/>`).join('')}</g>
 <path d="M34 200Q44 160 38 126" stroke="#8a6240" stroke-width="7" fill="none"/><g class="palm" fill="#2f7d4f"><path d="M38 126q-26-16-36 8q18-12 36-8M38 126q-10-30-34-22q22 2 34 22M38 126q10-32 36-22q-24 2-36 22M38 126q28-14 38 12q-18-14-38-12"/></g>
 ${hab.slice(-12).map((h,i)=>`<g data-a="${h.act}" data-v="${h.id}" style="cursor:pointer">${flower(22+i*29,204+(i%2)*9,9,h.p)}</g>`).join('')}</svg>`}
function home(){const t=tod||clockTod(),all=items(),hab=all.filter(([,i])=>i.page==='habits'),tasks=all.filter(x=>x[1].page==='tasks'&&!isDone(x)).slice(0,3),f=o=>new Intl.DateTimeFormat(o,{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
 return `<div class="hero">${scene(blooms())}<div class="hello"><b><span>${SKY[t][3]}</span> ${esc(ls.myName||nm(me))}</b><small>${f(ls.lang==='en'?'en-GB':'ar-EG-u-nu-latn')}<br>${f(ls.lang==='en'?'en-u-ca-islamic-umalqura':'ar-SA-u-ca-islamic-umalqura-nu-latn')}</small></div></div>
 <div class="row times">${Object.entries({rise:'الشروق',day:'النهار',set:'الغروب',night:'الليل'}).map(([k,v])=>`<button data-a="tod" data-v="${k}" class="${k===t?'g':''}">${v}</button>`).join('')}</div>
 <h2>سعي اليوم</h2><div class="grid three">${blooms().map(b=>`<button class="card" data-a="${b.act}" data-v="${b.id}"><svg viewBox="-20 -20 40 56" width="48">${flower(0,0,14,b.p)}</svg><br>${esc(b.name)}<br><small>${b.t}</small></button>`).join('')}</div><button data-a="undrink">تراجع عن كوب ماء</button>
 <h2>الأذكار</h2>${adhkar()}
 <h2>أقسامنا</h2><div class="grid">${Object.entries(pages()).filter(([k])=>k!=='habits').map(([k,n])=>{const l=all.filter(x=>x[1].page===k),d=l.filter(isDone).length,p=l.length?Math.round(d/l.length*100):0;return `<button class="card" data-a="tab" data-v="${esc(k)}"><span class="ring" style="--p:${p}"><i>${p}%</i></span><br>${esc(n)}</button>`}).join('')}</div>
 <h2>أهم 3 في مسعى</h2>${tasks.map(([id,i])=>`<div class="card row"><span class="sp">${esc(i.name)}</span><button class="g" data-a="inc" data-v="${id}">أنجزت</button></div>`).join('')||'<div class="card">لا مهام متبقية</div>'}<h2>أقرب المواعيد</h2>${appts().filter(x=>x[2]>=day()).slice(0,3).map(([,a,d])=>`<div class="card">${esc(a.name)}<br><small>${d} ${esc(a.time)}</small></div>`).join('')||'<div class="card">لا مواعيد</div>'}`}
const more=()=>`<h2>المزيد</h2><div class="grid">${Object.entries({...pages(),session:'جلسة الإنجاز',us:'معاً',goals:'أهدافي',cal:'المواعيد',year:'حديقة السنة',wird:'الورد القرآني'}).map(([k,v])=>`<button class="card" data-a="tab" data-v="${esc(k)}">${esc(v)}</button>`).join('')}</div>`;

const glass=()=>data.stamp?.water?.[me]?.[day()]||0;
const dhikr=g=>items().filter(([,i])=>i.page==='worship'&&i.grp===g);
const adhkar=()=>`<div class="grid">${[['am','أذكار الصباح'],['pm','أذكار المساء']].map(([g,n])=>{const l=dhikr(g),p=l.length?Math.round(l.filter(isDone).length/l.length*100):0;return `<button class="card" data-a="play" data-v="${g}"><span class="ring" style="--p:${p}"><i>${p}%</i></span><br>${n}</button>`}).join('')}</div>`;
let pg='am',px=0;
function player(){const l=dhikr(pg),d=$('#dlg');d.onclose=null;if(!l.length){toast('أضيفي الأذكار من زر + في العبادات واختاري وقتها');return d.open&&d.close()}
 px=(px+l.length)%l.length;const[id,i]=l[px],c=count(id,i,me);
 d.innerHTML=`<div style="text-align:center"><small>${px+1} من ${l.length}</small><h2>${esc(i.name)}</h2><p style="white-space:pre-wrap;font-size:20px">${esc(i.text)}</p><button class="g count" data-a="tasbih" data-v="${id}">${c} / ${i.target}</button><div class="row" style="justify-content:center"><button data-a="step" data-v="-1">السابق</button><button data-a="step" data-v="1">التالي</button><button data-a="shut">إغلاق</button></div></div>`;if(!d.open)d.showModal()}
const goals=()=>Object.entries(data.stamp?.goals?.[me]||{});
function goalsPage(){return `<div class="row"><h2 class="sp">أهدافي</h2><button class="g" data-a="addgoal">هدف جديد</button></div>${goals().map(([id,g])=>{const st=g.steps||[],t=st.length||g.target,v=st.length?st.filter(x=>x.d).length:g.val||0,p=Math.round(Math.min(v/t,1)*100),left=g.due?Math.ceil((new Date(g.due)-new Date(day()))/864e5):null;
 return `<div class="card"><b>${esc(g.name)}</b><br><small>${esc(g.why)}</small><div class="bar"><span style="width:${p}%"></span></div><small>${p}%${left===null?'':` · باقي ${left} يوم`}</small>${st.map((x,n)=>`<div><button data-a="gstep" data-v="${id}|${n}" class="${x.d?'g':''}">${x.d?'✓ ':''}${esc(x.t)}</button></div>`).join('')}<div class="row">${st.length?'':`<button class="g" data-a="gplus" data-v="${id}">+1 (${v}/${t})</button>`}<button data-a="gdel" data-v="${id}">حذف</button></div></div>`}).join('')||'<div class="card">لا أهداف بعد</div>'}`}
const nextOf=a=>{let d=new Date(a.date+'T12:00');const t=day();while(a.rep&&day(d)<t){a.rep==='w'?d.setDate(d.getDate()+7):a.rep==='m'?d.setMonth(d.getMonth()+1):d.setFullYear(d.getFullYear()+1)}return day(d)};
const appts=()=>Object.entries(data.stamp?.appts||{}).map(([id,a])=>[id,a,nextOf(a)]).sort((a,b)=>a[2].localeCompare(b[2]));
function calPage(){const n=new Date(),y=n.getFullYear(),m=n.getMonth(),l=appts(),has=new Set(l.map(x=>x[2]));
 return `<div class="row"><h2 class="sp">المواعيد</h2><button class="g" data-a="addappt">موعد جديد</button></div><div class="card cal">${['أحد','إثن','ثلا','أرب','خمي','جمع','سبت'].map(x=>`<small>${x}</small>`).join('')}${'<i></i>'.repeat(new Date(y,m,1).getDay())}${Array.from({length:new Date(y,m+1,0).getDate()},(_,k)=>{const d=day(new Date(y,m,k+1));return `<button data-a="addappt" data-v="${d}" class="${has.has(d)?'g':''}">${k+1}</button>`}).join('')}</div><h2>المناسبات</h2><div class="card">${events().map(([d,n])=>`<div class="row"><span class="sp">${n}</span><small>${d}</small></div>`).join('')}<small>حسابية وقد تختلف مع الرؤية</small></div>${l.map(([id,a,d])=>`<div class="card row"><span class="sp">${esc(a.name)}<br><small>${d} ${esc(a.time)}</small></span><button data-a="adel" data-v="${id}">حذف</button></div>`).join('')}`}

const DID={r:'قرأت',m:'راجعت',l:'سمعت',t:'ثبّت'},recs=(u,d)=>Object.entries(data.stamp?.wird?.[u]?.rec?.[d]||{});
const sum=r=>r.from?(r.to-r.from+1)*r.reps:0;
const line=r=>`${Object.keys(r.acts).map(k=>DID[k]).join(' و')} ${esc(r.what)}${r.from?`، ص ${r.from}${r.to>r.from?' إلى '+r.to:''}`:''}${r.reps>1?`، ${r.reps} مرات`:''}`;
const total=l=>{const n=l.reduce((t,[,r])=>t+sum(r),0);return n?`<small>المجموع مع التكرار: ${n} صفحة</small>`:''};
function wirdPage(){const t=recs(me,day()),old=Object.keys(data.stamp?.wird?.[me]?.rec||{}).filter(d=>d<day()).sort().reverse().slice(0,14),fr=members().filter(([u])=>u!==me);
 return `<h2>الورد القرآني</h2><button class="g" style="width:100%;font-size:20px;padding:14px" data-a="addrec">سجّلي وردك</button>
 <div class="card"><b>اليوم</b>${t.map(([id,r])=>`<div class="row"><span class="sp">${line(r)}</span><button data-a="delrec" data-v="${id}" aria-label="حذف">✕</button></div>`).join('')||'<div>لم تسجلي بعد</div>'}${total(t)}</div>
 ${fr.map(([u])=>`<div class="card"><b>${nm(u)} اليوم</b>${recs(u,day()).map(([,r])=>`<div>${line(r)}</div>`).join('')||'<div>لم تسجل بعد</div>'}</div>`).join('')}
 <div class="card"><b>ذكّريها</b><input id="wmsg" value="لا تنسي وردك 🤍"><input id="wtime" type="time" aria-label="وقت التذكير"><small>اتركي الوقت فارغاً للإرسال الآن.</small><br><button class="g" data-a="remind">أرسلي التذكير</button></div>
 ${old.length?'<h2>الأيام السابقة</h2>':''}${old.map(d=>`<div class="card"><b>${d}</b>${recs(me,d).map(([,r])=>`<div>${line(r)}</div>`).join('')}${total(recs(me,d))}</div>`).join('')}`}
let par='';
function card([id,i]){const c=count(id,i,me),o=members().filter(([u])=>count(id,i,u)>=i.target).length,subs=items().filter(x=>x[1].parent===id);
 return `<div class="card ${c>=i.target?'done':''}"><div class="row"><b class="sp">${esc(i.name)}</b>${i.private||canEdit()?`<button data-a="del" data-v="${id}" aria-label="حذف">✕</button>`:''}</div>${i.text?`<div style="white-space:pre-wrap">${esc(i.text)}</div>`:''}<div class="row"><button class="g" data-a="inc" data-v="${id}">${i.target>1?`عدّي ${c} / ${i.target}`:c?'تم ✓':'أنجزت'}</button><button data-a="zero" data-v="${id}">تصفير</button><small>${i.private?'خاصة بكِ':`أتمّها: ${o} من ${members().length}`}</small></div>
 ${subs.length?`<small>المندرجة: ${subs.filter(isDone).length} من ${subs.length}</small><div class="subs">${subs.map(card).join('')}</div>`:''}${i.parent?'':`<button data-a="sub" data-v="${id}">+ مهمة تحتها</button>`}</div>`}

function list(){const l=items().filter(([,i])=>i.page===tab&&!i.parent);
 return `<div class="row"><h2 class="sp">${esc(pages()[tab])}</h2><button class="g" data-a="add">إضافة</button></div>`+(l.map(card).join('')||'<div class="card">الصفحة فارغة. أضيفي أول عنصر.</div>')+(data.pages?.[tab]&&canEdit()?`<button data-a="delpage">حذف هذه الصفحة</button>`:'')}

function session(){const s=data.session,left=s?Math.max(0,s.end-now()):0,f=Math.ceil(left/1000);
 return `<h2>جلسة الإنجاز</h2><div class="card"><div class="big" id="clock">${String(f/60|0).padStart(2,'0')}:${String(f%60).padStart(2,'0')}</div>
 <div class="row">${[15,25,45,60].map(m=>`<button data-a="go" data-v="${m}">${m} دقيقة</button>`).join('')}<button data-a="go" data-v="0">مدة أخرى</button><button data-a="stop">إنهاء</button></div></div>
 <div class="card">${members().map(([u])=>`<div>${nm(u)}: ${left?({in:'في الجلسة',away:'غادرت الصفحة'}[data.status?.[u]]||'لم تنضم'):'لا توجد جلسة'}</div>`).join('')}<button class="g" data-a="join">انضمام</button><br><small>الخروج من الصفحة أو قفل الشاشة يظهر كمغادرة.</small></div>`}

let who='';
function monthPage(){const m=data.month,btn=canEdit()?'<button data-a="month">بدء شهر جديد</button>':'';
 if(!m)return `<h2>شهرنا</h2><div class="card">لم يبدأ شهرنا بعد. ${btn}</div>`;
 const u=data.members?.[who]?who:me,g=data.stamp?.grid?.[m]?.[u]||{},today=Math.round((new Date(day())-new Date(m))/864e5)+1,cols=[...Object.entries(pages()),['wird','الورد']];
 return `<h2>شهرنا</h2><div class="row">${members().map(([id])=>`<button data-a="see" data-v="${id}" class="${id===u?'g':''}">${nm(id)}</button>`).join('')}</div>
 <div class="card month"><div class="scroll"><table><tr><th class="side">اليوم</th>${cols.map(([,n])=>`<th class="tag">${esc(n)}</th>`).join('')}</tr>
 ${Array.from({length:30},(_,k)=>{const d=k+1;const dd=new Date(m+'T12:00');dd.setDate(dd.getDate()+k);const auto=recs(u,day(dd)).length?1:undefined,val=p=>g[d]?.[p]??(p==='wird'?auto:undefined);return `<tr class="${cols.every(([p])=>val(p)===1)?'all':''}"><th class="side ${d===today?'today':''}">${d}</th>${cols.map(([p,n])=>{const v=val(p);return `<td><button data-a="mark" data-v="${d}|${esc(p)}" ${u===me?'':'disabled'} aria-label="${esc(n)} ${d}" class="hx ${v===1?'on':''}">${v===1?'♥':v===0?'✗':'♡'}</button></td>`}).join('')}</tr>`}).join('')}</table></div></div>
 <small>ضغطة ♥، وثانية ✗، وثالثة تمسح.</small> ${btn}`}
const HJ={'9-1':'أول رمضان','10-1':'عيد الفطر','12-9':'يوم عرفة','12-10':'عيد الأضحى','1-1':'رأس السنة الهجرية'};
function events(){const f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',day:'numeric'}),out=[],d=new Date();d.setHours(12);
 for(let k=0;k<385;k++){const p=Object.fromEntries(f.formatToParts(d).map(x=>[x.type,x.value])),n=HJ[p.month+'-'+p.day];if(n)out.push([day(d),n]);d.setDate(d.getDate()+1)}return out}
let yr=new Date().getFullYear();
const doneOn=d=>items().filter(([id,i])=>i.private?get('pd',{})[i.repeat==='once'?'once':d]?.[id]>=i.target:data.done?.[d]?.[id]?.[me]>=i.target);
function yearPage(){const daily=items().filter(x=>x[1].repeat!=='once').length;let full=0,total=0;
 const ms=Array.from({length:12},(_,m)=>`<div class="card"><b>${new Intl.DateTimeFormat(ls.lang==='en'?'en':'ar-EG-u-nu-latn',{month:'long'}).format(new Date(yr,m,1))}</b><div class="yg">${Array.from({length:new Date(yr,m+1,0).getDate()},(_,k)=>{const d=day(new Date(yr,m,k+1)),n=doneOn(d).length,all=daily&&n>=daily;total+=n;if(all)full++;return `<button data-a="see_day" data-v="${d}" aria-label="${d}" class="${all?'fl':''}" style="--a:${n?Math.min(20+n/(daily||1)*80,100):0}%">${all?'✿':''}</button>`}).join('')}</div></div>`).join('');
 return `<div class="row"><h2 class="sp">حديقة السنة ${yr}</h2><button data-a="year" data-v="-1">السابقة</button><button data-a="year" data-v="1">التالية</button></div><div class="card">الورود: ${total} · الأيام الكاملة: ${full}</div>${ms}`}
const EN=Object.fromEntries(`اليوم=Today|مسعى=Tasks|شهرنا=Our month|المزيد=More|العبادات=Worship|العادات=Habits|الجلسة=Session|جلسة الإنجاز=Focus session|معاً=Together|أهدافي=My goals|المواعيد=Appointments|حديقة السنة=Year garden|صباح الخير=Good morning|طاب نهارك=Good day|مساء الخير=Good evening|الشروق=Sunrise|النهار=Day|الغروب=Sunset|الليل=Night|ورود اليوم=Today's flowers|الأذكار=Adhkar|أذكار الصباح=Morning adhkar|أذكار المساء=Evening adhkar|كوب الماء=Water cup|تراجع=Undo|أقسامنا=Our sections|أهم 3 مهام=Top 3 tasks|أقرب المواعيد=Coming up|لا مواعيد=No appointments|لا مهام متبقية=No tasks left|أنجزت=Done|تم ✓=Done ✓|تصفير=Reset|إضافة=Add|حفظ=Save|إلغاء=Cancel|إغلاق=Close|السابق=Previous|التالي=Next|حذف=Delete|انضمام=Join|إنهاء=End|مدة أخرى=Custom|ناديها=Call her|ناديهن جميعاً=Call everyone|اتصال=Phone|حساب الاتصال بي=My call account|الخروج من الحلقة=Leave circle|تفعيل رنين المناداة=Enable ringing|نحن معاً=Us together|بدء شهر جديد=Start new month|الصوم=Fasting|الصلاة=Prayer|القرآن=Quran|فجر=Fajr|ظهر=Dhuhr|عصر=Asr|مغرب=Maghrib|عشاء=Isha|ملاحظات=Notes|كتابة ملاحظة=Write a note|ضغطة ✓، وثانية ✗، وثالثة تمسح.=Tap: ✓, again: ✗, again: clear.|هدف جديد=New goal|موعد جديد=New appointment|السابقة=Previous|التالية=Next|المناسبات=Occasions|حسابية وقد تختلف مع الرؤية=Calculated; may differ from moon sighting|أول رمضان=Start of Ramadan|عيد الفطر=Eid al-Fitr|يوم عرفة=Day of Arafah|عيد الأضحى=Eid al-Adha|رأس السنة الهجرية=Islamic New Year|عنصر جديد=New item|ماذا نضيف؟=What to add?|صفحة جديدة=New page|كل عادة وهدف=Habits and goals|يتكرر كل يوم=Daily|مرة واحدة=Once|مشتركة=Shared|خاصة بي=Private (this phone)|أحد=Sun|إثن=Mon|ثلا=Tue|أرب=Wed|خمي=Thu|جمع=Fri|سبت=Sat`.split('|').map(x=>x.split('=')));
function tr(n){if(ls.lang!=='en')return;const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let t;t=w.nextNode();){const k=t.nodeValue.trim();if(EN[k])t.nodeValue=t.nodeValue.replace(k,EN[k])}}
new MutationObserver(()=>['#app','#nav','#dlg'].forEach(q=>tr($(q)))).observe(document.body,{childList:true,subtree:true});
delete ls.lang;
const dirSet=()=>{document.documentElement.dir=ls.lang==='en'?'ltr':'rtl';document.documentElement.lang=ls.lang||'ar'};dirSet();

function together(){const m=data.month,n=m?Math.floor((new Date(day())-new Date(m))/864e5)+1:0;
 const stat=u=>{let t=0,d=0;if(m)for(const[k,v]of Object.entries(data.done||{}))if(k>=m){const c=Object.values(v).filter(x=>x[u]).length;t+=c;if(c)d++}return `${nm(u)}: سلسلة ${streak(u)} يوم، ${d} أيام نشطة، ${t} إنجازاً هذا الشهر`};
 return `<h2>نحن معاً</h2><div class="card">${members().map(([u])=>`<div>${stat(u)}</div>`).join('')}</div>
 <div class="card"><button class="g" data-a="ring" data-v="all">ناديهن جميعاً</button> ${['💪 أنتِ قدها','🌸 فخورة بكِ','🤲 دعواتك','⭐ ما شاء الله','☕ استراحة؟'].map(t=>`<button data-a="msg" data-v="${t}">${t}</button>`).join(' ')}</div>
 <div class="card"><h2>العضوات (${members().length})</h2>${members().filter(([u])=>u!==me).map(([u])=>`<div class="row"><span class="sp">${nm(u)}</span><button data-a="ring" data-v="${u}">ناديها</button><button data-a="call" data-v="${u}">اتصال</button>${data.locked&&canEdit()?`<button data-a="kick" data-v="${u}">حذف</button>`:''}</div>`).join('')}<button data-a="setcall">حساب الاتصال بي</button></div>
 <div class="card"><button data-a="logout">الخروج من الحلقة</button> <button data-a="notify">تفعيل رنين المناداة</button></div>`}

function render(){if(!ready)return;
 document.body.style.background=`linear-gradient(color-mix(in srgb,${SKY[tod||clockTod()][2]} 42%,var(--bg)),var(--bg)) top/100% 700px no-repeat,var(--bg)`;
 const sx=$('.scroll')?.scrollLeft,typed=[...app.querySelectorAll('input[id]')].map(e=>[e.id,e.value]),at=document.activeElement?.id;app.innerHTML=tab==='today'?home():tab==='more'?more():tab==='goals'?goalsPage():tab==='cal'?calPage():tab==='year'?yearPage():tab==='wird'?wirdPage():tab==='session'?session():tab==='us'?together():tab==='month'?monthPage():list();
 for(const[id,v]of typed){const e=document.getElementById(id);if(e)e.value=v}if(at&&app.querySelector('#'+at))app.querySelector('#'+at).focus();
 if(sx!==undefined&&$('.scroll'))$('.scroll').scrollLeft=sx;
 $('#nav').innerHTML=[['today','اليوم'],['tasks','مسعى'],['+','+'],['month','شهرنا'],['more','المزيد']].map(([k,v])=>k==='+'?'<button class="plus" data-a="plus" aria-label="إضافة">+</button>':`<button data-a="tab" data-v="${k}" class="${k===tab?'on':''}">${v}</button>`).join('')}

function bump(id,v){const i=Object.fromEntries(items())[id];
 if(i.private){const p=get('pd',{}),k=key(i);p[k]??={};p[k][id]=v?Math.min((p[k][id]||0)+1,i.target):0;put('pd',p);render()}
 else{runTransaction(R(`done/${key(i)}/${id}/${me}`),c=>v?Math.min((c||0)+1,i.target):null);if(v)set(R(`stamp/${me}/${day()}`),1)}
 navigator.vibrate?.(v&&count(id,i,me)+1>=i.target?[80,50,80]:30)}
const links={'واتساب':['https://wa.me/','رقمها مع رمز الدولة بدون +'],'إنستغرام':['https://ig.me/m/','اسم المستخدم'],'ماسنجر':['https://m.me/','اسم المستخدم'],'تيليجرام':['https://t.me/','اسم المستخدم']};
function setCall(){ask(`<h2>تطبيق المكالمة</h2><select name="app">${Object.keys(links).map(k=>`<option>${k}</option>`)}</select><input name="id" required dir="ltr" placeholder="رقم واتساب أو اسم المستخدم"><small>واتساب: رقمها مع رمز الدولة. الباقي: اسم المستخدم. ستفتح المحادثة ومنها زر الاتصال.</small>`,f=>set(R(`members/${me}/call`),f))}

const A={
 async enter(){const n=$('#n').value.trim(),pw=$('#pw').value.trim(),ad=$('#ad').value.trim();
  const pin=$('#pin').value.trim();if(!n||pin.length<4||pw.length<8||(ad&&ad.length<8))return toast('اسمك، ورقمك السري 4 على الأقل، وكلمة الحلقة 8 على الأقل');
  const room=await sha(pw);cfg={fb:shared,room,p:3,pin:await sha(n+pin),admin:ad?await sha(room+ad):''};put('cfg',cfg);ls.myName=n;me=ls.me=await sha(n);app.textContent='جارٍ الاتصال…';boot()},
 retry(){location.reload()},
 logout(){ls.removeItem('private');ls.removeItem('pd');ls.removeItem('cfg');ls.removeItem('me');location.reload()},
 kick(v){if(confirm('حذف العضوة؟'))remove(R('members/'+v))},
 theme(){const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=ls.theme=t},
 reset(){ls.removeItem('cfg');location.reload()},
 tab(v){if(v==='+')return ask('<h2>صفحة جديدة</h2><input name="n" required maxlength="30" placeholder="سمّيها كما تحبين">',f=>{const n=f.n.trim();if(n){const id='p'+uid();tab=id;set(R('pages/'+id),n)}});tab=v;render()},
 drink(){set(R(`stamp/water/${me}/${day()}`),glass()+1);navigator.vibrate?.(30)},undrink(){set(R(`stamp/water/${me}/${day()}`),Math.max(0,glass()-1))},
 play(v){pg=v;const l=dhikr(v);px=Math.max(0,l.findIndex(x=>!isDone(x)));player()},step(v){px+=+v;player()},shut(){$('#dlg').close()},
 tasbih(v){const i=Object.fromEntries(items())[v],last=count(v,i,me)+1>=i.target;bump(v,true);setTimeout(()=>{if(last)px++;player()},last?500:150)},
 addgoal(){ask('<h2>هدف جديد</h2><input name="name" required placeholder="الهدف"><input name="why" placeholder="لماذا يهمني"><textarea name="steps" placeholder="خطوات، كل خطوة في سطر (اختياري)"></textarea>أو رقم تصلين إليه<input name="target" type="number" min="1" value="10">موعد الإنجاز<input name="due" type="date">',f=>set(R(`stamp/goals/${me}/${uid()}`),{name:f.name,why:f.why,due:f.due,target:Math.max(1,+f.target||1),val:0,steps:f.steps.split('\n').filter(x=>x.trim()).map(t=>({t:t.trim(),d:false}))}))},
 gstep(v){const[id,n]=v.split('|');set(R(`stamp/goals/${me}/${id}/steps/${n}/d`),!data.stamp.goals[me][id].steps[n].d)},
 gplus(v){set(R(`stamp/goals/${me}/${v}/val`),(data.stamp.goals[me][v].val||0)+1)},gdel(v){if(confirm('حذف الهدف؟'))remove(R(`stamp/goals/${me}/${v}`))},
 addappt(v){ask(`<h2>موعد جديد</h2><input name="name" required placeholder="الموعد"><input name="date" type="date" required value="${v||day()}"><input name="time" type="time"><select name="rep"><option value="">مرة واحدة</option><option value="w">أسبوعياً</option><option value="m">شهرياً</option><option value="y">سنوياً</option></select>`,f=>set(R('stamp/appts/'+uid()),{name:f.name,date:f.date,time:f.time,rep:f.rep}))},
 adel(v){if(confirm('حذف الموعد؟'))remove(R('stamp/appts/'+v))},
 lang(){ls.lang=ls.lang==='en'?'ar':'en';dirSet();render()},year(v){yr+=+v;render()},
 see_day(v){const l=doneOn(v);toast(v+': '+(l.map(x=>x[1].name).join('، ')||'—'))},
 sub(v){par=v;A.add()},
 addrec(){ask(`<h2>سجّلي وردك</h2><div class="row">${Object.entries(DID).map(([k,n])=>`<label><input type="checkbox" name="${k}" style="width:auto"> ${n}</label>`).join('')}</div><input name="what" placeholder="السورة">من صفحة<input name="from" type="number" min="1" max="604">إلى صفحة<input name="to" type="number" min="1" max="604">عدد مرات التكرار<input name="reps" type="number" min="1" value="1">`,f=>{const acts=Object.fromEntries(Object.keys(DID).filter(k=>f[k]).map(k=>[k,true])),what=f.what.trim(),from=+f.from||+f.to||0,to=+f.to||from;
  if(!Object.keys(acts).length||(!what&&!from))return toast('اختاري ماذا فعلتِ، واكتبي السورة أو الصفحة');
  set(R(`stamp/wird/${me}/rec/${day()}/${uid()}`),{acts,what,from:Math.min(from,to),to:Math.max(from,to),reps:Math.max(1,+f.reps||1)})})},
 delrec(v){if(confirm('حذف السجل؟'))remove(R(`stamp/wird/${me}/rec/${day()}/${v}`))},
 remind(){const t=$('#wtime').value,text=$('#wmsg').value.trim()||'تذكير بالورد',to=members().filter(([u])=>u!==me);if(!to.length)return toast('لم تدخل صديقتك بعد');
  let delay;if(t){const d=new Date(day()+'T'+t);if(d<=new Date())d.setDate(d.getDate()+1);delay=String(Math.floor(d/1000))}
  Promise.all(to.map(([u])=>fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:`injaz-${cfg.room}-${u}`,title:'رَواحٌ',message:text,priority:5,delay})}))).then(r=>toast(r.every(x=>x.ok)?(t?'تمت جدولة التذكير':'أُرسل التذكير'):'لم يُرسل التذكير')).catch(()=>toast('تعذر الإرسال'))},
 tod(v){tod=v;render()},
 plus(){ask(`<h2>ماذا نضيف؟</h2><select name="p">${Object.entries(pages()).map(([k,n])=>`<option value="${esc(k)}" ${k===tab?'selected':''}>${esc(n)}</option>`).join('')}${canEdit()?'<option value="+">صفحة جديدة</option>':''}</select>`,f=>setTimeout(()=>{if(f.p==='+')A.tab('+');else{tab=f.p;render();A.add()}},50))},
 add(){const page=tab,parent=par,pgrp=data.items?.[par]?.grp||get('private',{})[par]?.grp||'';par='';ask(`<h2>عنصر جديد</h2><input name="name" required placeholder="الاسم (ذكر، رقية، عادة، مهمة)"><textarea name="text" placeholder="النص (اختياري)"></textarea>العدد<input name="target" type="number" min="1" value="1">${page==='worship'?'<select name="grp"><option value="">ذكر أو عبادة عامة</option><option value="am">أذكار الصباح</option><option value="pm">أذكار المساء</option></select>':''}<select name="repeat"><option value="daily">يتكرر كل يوم</option><option value="once">مرة واحدة</option></select><select name="vis">${canEdit()?'<option value="">مشتركة</option>':''}<option value="1">خاصة بي</option></select>`,f=>{const i={page,name:f.name,text:f.text,target:Math.max(1,+f.target||1),repeat:f.repeat,grp:f.grp||pgrp,parent};if(f.vis){put('private',{...get('private',{}),[uid()]:{...i,private:true}});render()}else set(R('items/'+uid()),i)})},
 del(v){if(!confirm('حذف العنصر؟'))return;const p=get('private',{});for(const[k,i]of items())if(k===v||i.parent===v){if(p[k]){delete p[k];put('private',p)}else remove(R('items/'+k))}render()},
 delpage(){if(confirm('حذف الصفحة؟')){remove(R('pages/'+tab));tab='worship';render()}},
 inc:v=>bump(v,true),zero:v=>bump(v,false),
 go(v){const m=+v||+prompt('كم دقيقة؟');if(m>0){update(R(''),{session:{end:now()+m*6e4},status:{[me]:'in'}});push('بدأت جلسة إنجاز، انضمي')}},
 join(){set(R('status/'+me),'in')},stop(){remove(R('session'));remove(R('status'))},
 call(v){const c=data.members?.[v]?.call;if(!c)return toast('لم تضف حساب الاتصال بعد');window.open(links[c.app][0]+encodeURIComponent(c.id.replace(/^[@+]/,'')),'_blank')},setcall:setCall,
 ring(v){set(R('call/'+v),{by:me,at:now()});push('لديكِ نداء',v)},
 msg(v){set(R('msg'),{text:v,by:me,at:now()});push(v)},
 month(){if(confirm('يبدأ شهر جديد من اليوم؟'))set(R('month'),day())},
 see(v){who=v;render()},
 mark(v){const[d,p]=v.split('|'),r=R(`stamp/grid/${data.month}/${me}/${d}/${p}`),c=data.stamp?.grid?.[data.month]?.[me]?.[d]?.[p];set(r,c===1?0:c===0?null:1)},
 notify(){ask(`<h2>رنين المناداة</h2>ثبّتي ntfy واشتركي في الموضوعين:<input readonly dir="ltr" value="injaz-${cfg.room}-${me}" onfocus="this.select()"><input readonly dir="ltr" value="injaz-${cfg.room}-all" onfocus="this.select()">`,()=>{})}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b.dataset.v)});
document.addEventListener('visibilitychange',()=>{if(db&&data.session?.end>now()&&data.status?.[me])set(R('status/'+me),document.hidden?'away':'in')});
setInterval(()=>{const s=data.session;if(!s)return;const f=Math.max(0,Math.ceil((s.end-now())/1000)),c=$('#clock');if(c)c.textContent=String(f/60|0).padStart(2,'0')+':'+String(f%60).padStart(2,'0');if(!f&&lastBeep!==s.end&&now()-s.end<5000){lastBeep=s.end;alarm('انتهت الجلسة، أحسنتما');render()}},1000);
boot();
