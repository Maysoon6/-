import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {getDatabase,ref,onValue,set,update,remove,runTransaction} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js';
const $=s=>document.querySelector(s),app=$('#app'),ls=localStorage;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const get=(k,d)=>{try{return JSON.parse(ls[k])??d}catch{return d}},put=(k,v)=>ls[k]=JSON.stringify(v);
const day=(d=new Date())=>d.toLocaleDateString('en-CA'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const rand=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
let cfg=get('cfg'),me=ls.me,data={},tab='worship',db,offset=0,start=Date.now(),lastBeep=0,ready=false;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
const parse=t=>Object.fromEntries([...t.matchAll(/(\w+)["']?\s*:\s*["']([^"']+)["']/g)].map(m=>[m[1],m[2]]));
let shared=null;try{const r=await fetch('config.txt',{cache:'no-store'});if(r.ok){const f=parse(await r.text());if(f.apiKey&&f.databaseURL)shared=f}}catch{}
if(shared&&!cfg?.p)cfg=null;
if(location.hash.startsWith('#join=')){try{cfg=JSON.parse(atob(location.hash.slice(6)));put('cfg',cfg);history.replaceState(0,'',location.pathname)}catch{}}
const other=()=>me==='a'?'b':'a',nm=u=>esc(data.users?.[u]?.name||(u===me?'أنا':'صديقتي'));
const R=p=>ref(db,`rooms/${cfg.room}/${p}`),now=()=>Date.now()+offset;
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(e.t);e.t=setTimeout(()=>e.hidden=true,6000)}
function alarm(t){toast(t);navigator.vibrate?.([400,200,400,200,600]);try{const a=new AudioContext();[0,.3,.6].forEach(d=>{const o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start(a.currentTime+d);o.stop(a.currentTime+d+.2)})}catch{}}
function push(title){fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic:`injaz-${cfg.room}-${other()}`,title,message:'افتحي رفيقة الإنجاز',priority:5,click:location.origin+location.pathname})}).then(r=>toast(r.ok?'وصل النداء للإرسال':'لم يُرسل الإشعار')).catch(()=>toast('تعذر إرسال الإشعار'))}
function ask(html,ok){const d=$('#dlg');d.innerHTML=`<form method="dialog">${html}<div class="row"><button class="g" value="ok">حفظ</button><button value="no" formnovalidate>إلغاء</button></div></form>`;d.returnValue='';d.onclose=()=>d.returnValue==='ok'&&ok(Object.fromEntries(new FormData(d.firstChild)));d.showModal()}

function setup(){
 if(!cfg&&shared){app.innerHTML=`<h1>رفيقة الإنجاز</h1><div class="card"><input id="n" placeholder="اسمك"><input id="pw" type="password" placeholder="كلمة سرّنا (8 أحرف أو أكثر)"><div class="row"><button class="g" data-a="enter" data-v="a">أنا صاحبة المساحة</button><button class="g" data-a="enter" data-v="b">أنا المدعوة</button></div></div>`;return}
 if(!cfg){app.innerHTML=`<h1>رفيقة الإنجاز</h1><div class="card">الصقي إعدادات Firebase (الخطوات في ملف الدليل)<textarea id="c" rows="9" dir="ltr"></textarea><button class="g" data-a="cfg">إنشاء مساحتنا</button></div>`;return}
 app.innerHTML=`<h1>من أنتِ؟</h1><div class="card"><input id="n" placeholder="اسمك"><div class="row"><button class="g" data-a="who" data-v="a">أنا صاحبة المساحة</button><button class="g" data-a="who" data-v="b">أنا المدعوة</button></div></div>`}

async function boot(){
 if(!cfg||!me)return setup();
 try{const f=initializeApp(cfg.fb);await signInAnonymously(getAuth(f));db=getDatabase(f)}catch(e){app.innerHTML=`<div class="card">تعذر الاتصال: ${esc(e.message)}<br><button data-a="reset">إعادة الإعداد</button></div>`;return}
 if(ls.newName){set(R(`users/${me}/name`),ls.newName);ls.removeItem('newName')}
 onValue(ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0);
 onValue(R(''),s=>{data=s.val()||{};const c=data.call?.[me],m=data.msg?.[me];
  if(c>start){start=c;alarm(`${data.users?.[other()]?.name||'صديقتك'} تناديكِ`)}
  if(m&&m.at>start){start=m.at;toast(m.text);navigator.vibrate?.(200)}
  ready=true;render()},e=>app.textContent='لا يوجد إذن: راجعي قواعد قاعدة البيانات. '+e.message)}

const pages=()=>({worship:'العبادات',habits:'العادات',tasks:'المهام',...data.pages});
const items=()=>[...Object.entries(data.items||{}),...Object.entries(get('private',{}))];
const key=i=>i.repeat==='once'?'once':day();
const count=(id,i,u)=>i.private?get('pd',{})[key(i)]?.[id]||0:data.done?.[key(i)]?.[id]?.[u]||0;
const active=(u,d)=>Object.values(data.done?.[d]||{}).some(x=>x[u])||Object.values(data.done?.once||{}).some(x=>data.stamp?.[u]?.[d]);
function streak(u){let n=0,d=new Date();if(!active(u,day(d)))d.setDate(d.getDate()-1);while(active(u,day(d))){n++;d.setDate(d.getDate()-1)}return n}

function list(){
 const l=items().filter(([,i])=>i.page===tab);
 return `<div class="row"><h2 class="sp">${esc(pages()[tab])}</h2><button class="g" data-a="add">إضافة</button></div>`+
 (l.map(([id,i])=>{const c=count(id,i,me),o=count(id,i,other());return `<div class="card ${c>=i.target?'done':''}"><div class="row"><b class="sp">${esc(i.name)}</b><button data-a="del" data-v="${id}" aria-label="حذف">✕</button></div>${i.text?`<div style="white-space:pre-wrap">${esc(i.text)}</div>`:''}<div class="row"><button class="g" data-a="inc" data-v="${id}">${i.target>1?`سبّحي ${c} / ${i.target}`:c?'تم ✓':'أنجزت'}</button><button data-a="zero" data-v="${id}">تصفير</button><small>${i.private?'خاصة بكِ':`${nm(other())}: ${o} / ${i.target}`}</small></div></div>`}).join('')||'<div class="card">الصفحة فارغة. أضيفي أول عنصر.</div>')+
 (data.pages?.[tab]?`<button data-a="delpage">حذف هذه الصفحة</button>`:'')}

function session(){const s=data.session,left=s?Math.max(0,s.end-now()):0,f=Math.ceil(left/1000);
 return `<h2>جلسة الإنجاز</h2><div class="card"><div class="big" id="clock">${String(f/60|0).padStart(2,'0')}:${String(f%60).padStart(2,'0')}</div>
 <div class="row">${[15,25,45,60].map(m=>`<button data-a="go" data-v="${m}">${m} دقيقة</button>`).join('')}<button data-a="go" data-v="0">مدة أخرى</button><button data-a="stop">إنهاء</button></div></div>
 <div class="card">${['a','b'].map(u=>`<div>${nm(u)}: ${left?({in:'في الجلسة',away:'غادرت الصفحة'}[data.status?.[u]]||'لم تنضم'):'لا توجد جلسة'}</div>`).join('')}<button class="g" data-a="join">انضمام</button><br><small>وضع الالتزام: الخروج من الصفحة أو قفل الشاشة يظهر كمغادرة.</small></div>
 <div class="card"><button data-a="call">مكالمة صديقتي</button> <button data-a="setcall">اختيار التطبيق</button></div>`}

function together(){const m=data.month,n=m?Math.floor((new Date(day())-new Date(m))/864e5)+1:0;
 const stat=u=>{let t=0,d=0;if(m)for(const[k,v]of Object.entries(data.done||{}))if(k>=m){const c=Object.values(v).filter(x=>x[u]).length;t+=c;if(c)d++}return `${nm(u)}: سلسلة ${streak(u)} يوم، ${d} أيام نشطة، ${t} إنجازاً هذا الشهر`};
 return `<h2>نحن معاً</h2><div class="card"><div class="big">${m?(n>30?'اكتمل شهرنا':'اليوم '+n):'شهرنا'}</div><div>${stat('a')}</div><div>${stat('b')}</div><button data-a="month">بدء شهر جديد</button></div>
 <div class="card"><button class="g" data-a="ring">ناديها</button> ${['💪 أنتِ قدها','🌸 فخورة بكِ','🤲 دعواتك','⭐ ما شاء الله','☕ استراحة؟'].map(t=>`<button data-a="msg" data-v="${t}">${t}</button>`).join(' ')}</div>
 <div class="card"><b>ختمتنا: ${Object.keys(data.juz||{}).length} / 30 جزءاً محجوزاً</b><div class="juz">${Array.from({length:30},(_,i)=>{const j=data.juz?.[i+1];return `<button data-a="juz" data-v="${i+1}" class="${j?.done?'g':''}">${i+1}<br><small>${j?nm(j.u):''}</small></button>`}).join('')}</div><small>ضغطة للحجز، وثانية للإتمام، وثالثة للإلغاء.</small><br><button data-a="khatma">ختمة جديدة</button></div>
 <div class="card"><button data-a="invite">نسخ رابط الدعوة</button> <button data-a="notify">تفعيل رنين المناداة</button></div>`}

function render(){if(!ready)return;
 app.innerHTML=tab==='session'?session():tab==='us'?together():list();
 $('#nav').innerHTML=Object.entries({...pages(),session:'الجلسة',us:'معاً','+':'+ صفحة'}).map(([k,v])=>`<button data-a="tab" data-v="${esc(k)}" class="${k===tab?'on':''}">${esc(v)}</button>`).join('')}

function bump(id,v){const i=Object.fromEntries(items())[id];
 if(i.private){const p=get('pd',{}),k=key(i);p[k]??={};p[k][id]=v?Math.min((p[k][id]||0)+1,i.target):0;put('pd',p);render()}
 else{runTransaction(R(`done/${key(i)}/${id}/${me}`),c=>v?Math.min((c||0)+1,i.target):null);if(v)set(R(`stamp/${me}/${day()}`),1)}
 navigator.vibrate?.(v&&count(id,i,me)+1>=i.target?[80,50,80]:30)}
const links={'واتساب':['https://wa.me/','رقمها مع رمز الدولة بدون +'],'إنستغرام':['https://ig.me/m/','اسم المستخدم'],'ماسنجر':['https://m.me/','اسم المستخدم'],'تيليجرام':['https://t.me/','اسم المستخدم']};
function setCall(){ask(`<h2>تطبيق المكالمة</h2><select name="app">${Object.keys(links).map(k=>`<option>${k}</option>`)}</select><input name="id" required dir="ltr" placeholder="رقم واتساب أو اسم المستخدم"><small>واتساب: رقمها مع رمز الدولة. الباقي: اسم المستخدم. ستفتح المحادثة ومنها زر الاتصال.</small>`,f=>put('callApp',f))}

const A={
 async enter(v){const pw=$('#pw').value.trim();if(pw.length<8)return toast('كلمة السر 8 أحرف على الأقل');
  const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pw));
  cfg={fb:shared,room:[...new Uint8Array(h)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join(''),p:1};put('cfg',cfg);A.who(v)},
 cfg(){const fb=Object.fromEntries([...$('#c').value.matchAll(/(\w+)["']?\s*:\s*["']([^"']+)["']/g)].map(m=>[m[1],m[2]]));
  if(!fb.apiKey||!fb.databaseURL)return toast('ينقص apiKey أو databaseURL');cfg={fb,room:rand()};put('cfg',cfg);setup()},
 who(v){ls.newName=$('#n').value.trim()||'رفيقتي';me=ls.me=v;app.textContent='جارٍ الاتصال…';boot()},
 reset(){ls.clear();location.reload()},
 tab(v){if(v==='+'){const n=prompt('اسم الصفحة الجديدة');if(n){const id='p'+uid();set(R('pages/'+id),n);tab=id}}else tab=v;render()},
 add(){const page=tab;ask(`<h2>عنصر جديد</h2><input name="name" required placeholder="الاسم (ذكر، رقية، عادة، مهمة)"><textarea name="text" placeholder="النص (اختياري)"></textarea>العدد<input name="target" type="number" min="1" value="1"><select name="repeat"><option value="daily">يتكرر كل يوم</option><option value="once">مرة واحدة</option></select><select name="vis"><option value="">مشتركة</option><option value="1">خاصة بي (على هذا الهاتف)</option></select>`,f=>{const i={page,name:f.name,text:f.text,target:Math.max(1,+f.target||1),repeat:f.repeat};if(f.vis){put('private',{...get('private',{}),[uid()]:{...i,private:true}});render()}else set(R('items/'+uid()),i)})},
 del(v){if(!confirm('حذف العنصر؟'))return;const p=get('private',{});if(p[v]){delete p[v];put('private',p);render()}else remove(R('items/'+v))},
 delpage(){if(confirm('حذف الصفحة؟')){remove(R('pages/'+tab));tab='worship';render()}},
 inc:v=>bump(v,true),zero:v=>bump(v,false),
 go(v){const m=+v||+prompt('كم دقيقة؟');if(m>0){update(R(''),{session:{end:now()+m*6e4},status:{[me]:'in'}});push('بدأت جلسة إنجاز، انضمي')}},
 join(){set(R('status/'+me),'in')},stop(){remove(R('session'));remove(R('status'))},
 call(){const c=get('callApp');if(!c)return setCall();window.open(links[c.app][0]+encodeURIComponent(c.id.replace(/^[@+]/,'')),'_blank')},setcall:setCall,
 ring(){set(R('call/'+other()),now());push('صديقتك تناديكِ')},
 msg(v){set(R('msg/'+other()),{text:v,at:now()});push(v)},
 month(){if(confirm('يبدأ شهر جديد من اليوم؟'))set(R('month'),day())},
 juz(v){const j=data.juz?.[v],r=R('juz/'+v);if(!j)set(r,{u:me});else if(j.u!==me)toast('هذا الجزء مع صديقتك');else if(!j.done)update(r,{done:true});else remove(r)},
 khatma(){if(confirm('مسح كل الأجزاء وبدء ختمة جديدة؟'))remove(R('juz'))},
 invite(){const l=location.origin+location.pathname+'#join='+btoa(JSON.stringify(cfg));navigator.clipboard.writeText(l).then(()=>toast('نُسخ الرابط، أرسليه لصديقتك فقط')).catch(()=>prompt('انسخي الرابط',l))},
 notify(){const t=`injaz-${cfg.room}-${me}`;ask(`<h2>رنين المناداة</h2>ثبّتي تطبيق ntfy، اضغطي + وانسخي هذا الموضوع:<input readonly dir="ltr" value="${t}" onfocus="this.select()">`,()=>{})}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b.dataset.v)});
document.addEventListener('visibilitychange',()=>{if(db&&data.session?.end>now()&&data.status?.[me])set(R('status/'+me),document.hidden?'away':'in')});
setInterval(()=>{const s=data.session;if(!s)return;const f=Math.max(0,Math.ceil((s.end-now())/1000)),c=$('#clock');if(c)c.textContent=String(f/60|0).padStart(2,'0')+':'+String(f%60).padStart(2,'0');if(!f&&lastBeep!==s.end&&now()-s.end<5000){lastBeep=s.end;alarm('انتهت الجلسة، أحسنتما');render()}},1000);
boot();
