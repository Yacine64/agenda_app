{
const $=i=>document.getElementById(i),T={cours:'Cours',salle:'Salle',travail:'Travail',projet:'Projets'},H=68;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const monday=s=>plus(s,-((day(s).getDay()+6)%7)),min=t=>+t.slice(0,2)*60+ +t.slice(3,5),hm=m=>p2(m/60|0)+':'+p2(m%60);
const F=(s,o)=>day(s).toLocaleDateString('fr-FR',o),kind=e=>T[e.type]?e.type:'projet';
const okD=/^\d{4}-\d\d-\d\d$/,okT=/^\d\d:\d\d$/;
const now=()=>{const d=new Date;return{d:iso(d),m:d.getHours()*60+d.getMinutes()}};
let evs=[],loaded=false,cur=now().d,week=monday(cur),view='',off=new Set,editing=null,undoFn,tm;
const byTime=(a,b)=>(a.date+(a.start||'')).localeCompare(b.date+(b.start||''))||a.id.localeCompare(b.id);
const when=e=>e.start?e.start+'–'+e.end:'Journée';
function card(e,style=''){return `<button class="ev ${e.done?'done':''}" data-id="${esc(e.id)}" style="background:var(--${kind(e)});${style}">`}
function lanes(list){let out=[],grp=[],end=-1;const flush=()=>{const n=Math.max(...grp.map(g=>g.l))+1;grp.forEach(g=>g.n=n);out.push(...grp);grp=[]};
 for(const e of list){const s=min(e.start),f=min(e.end);if(grp.length&&s>=end){flush();end=-1}let l=0;while(grp.some(g=>g.l===l&&g.f>s))l++;grp.push({e,s,f,l});end=Math.max(end,f)}
 if(grp.length)flush();return out}
const go=d=>{cur=d;week=monday(d);draw()};
function setView(v){view=v;try{localStorage.setItem('agenda.vue',v)}catch(e){}draw()}
try{view=localStorage.getItem('agenda.vue')||''}catch(e){}
if(!['jour','semaine','liste'].includes(view))view=innerWidth<700?'jour':'semaine';
function draw(){
 const one=view==='jour',all=[...Array(7)].map((_,i)=>plus(week,i)),days=one?[cur]:all,n=now(),first=days[0],last=days.at(-1),same=first.slice(0,7)===last.slice(0,7);
 $('title').textContent=one?F(cur,{weekday:'long',day:'numeric',month:'long'}):(same?day(first).getDate():F(first,{day:'numeric',month:'short'}))+' – '+F(last,{day:'numeric',month:same?'long':'short',year:'numeric'});
 for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.v===view);
 $('prev').setAttribute('aria-label',one?'Jour précédent':'Semaine précédente');$('fwd').setAttribute('aria-label',one?'Jour suivant':'Semaine suivante');
 const nx=evs.find(e=>!e.done&&e.start&&(e.date>n.d||e.date===n.d&&min(e.end)>n.m));
 $('next').textContent=!loaded?'\u00a0':nx?(nx.date===n.d&&min(nx.start)<=n.m?'En cours : ':'Prochain : ')+nx.title+', '+(nx.date===n.d?'aujourd’hui':F(nx.date,{weekday:'long',day:'numeric',month:'long'}))+' à '+nx.start:'Aucun événement à venir';
 $('cats').innerHTML=Object.entries(T).map(([k,v])=>`<button id="c-${k}" data-k="${k}" aria-pressed="${!off.has(k)}" style="background:var(--${k})">${v}</button>`).join('');
 const act=document.activeElement?.dataset?.id;
 const vis=evs.filter(e=>e.date>=first&&e.date<=last&&!off.has(kind(e)));
 if(loaded)$('msg').textContent=vis.length?'':off.size?'Rien dans les catégories affichées.':one?'Rien de prévu ce jour-là.':'Rien de prévu cette semaine.';
 if(view!=='liste'){
  const tv=vis.filter(e=>e.start),lo=Math.min(8,...tv.map(e=>min(e.start)/60|0)),hi=Math.max(19,...tv.map(e=>Math.ceil(min(e.end)/60)));
  const head=d=>`<button class="dh ${d===n.d?'now':''}" data-go="${d}" ${one&&d===cur?'aria-current="date"':''} aria-label="${F(d,{weekday:'long',day:'numeric',month:'long'})}">${F(d,{weekday:'short'})}<b>${day(d).getDate()}</b></button>`;
  let h=(one?`<div class="strip">${all.map(head).join('')}</div>`:'')+`<div class="grid ${one?'g1':'g7'}">`+(one?'':'<div class="dh"></div>'+days.map(head).join(''));
  if(vis.some(e=>!e.start))h+='<div class="all"></div>'+days.map(d=>'<div class="all">'+vis.filter(e=>e.date===d&&!e.start).map(e=>card(e)+`<b>${esc(e.title)}</b></button>`).join('')+'</div>').join('');
  h+=`<div class="hrs" style="height:${(hi-lo)*H}px">`+[...Array(hi-lo)].map((_,i)=>`<span style="top:${i*H}px">${lo+i}<i> h</i></span>`).join('')+'</div>';
  h+=days.map(d=>`<div class="col ${d===n.d?'now':''}" data-d="${d}" data-lo="${lo}">`+lanes(tv.filter(e=>e.date===d)).map(({e,s,f,l,n})=>card(e,`top:${(s/60-lo)*H}px;height:${Math.max(24,(f-s)/60*H)}px;left:${l/n*100}%;width:${100/n}%`)+`<b>${esc(e.title)}</b>${f-s>=45||one?`<span>${esc(when(e)+(e.place?' · '+e.place:''))}</span>`:''}</button>`).join('')+(d===n.d&&n.m>=lo*60&&n.m<=hi*60?`<div class="line" style="top:${(n.m/60-lo)*H}px"></div>`:'')+'</div>').join('');
  $('view').innerHTML=h+'</div>';
 }else $('view').innerHTML='<div class="list">'+days.map(d=>{const l=vis.filter(e=>e.date===d);return `<section><h2 class="${d===n.d?'now':''}">${F(d,{weekday:'long',day:'numeric',month:'long'})}</h2>${l.map(e=>card(e)+`<span>${esc(when(e))}</span><b>${esc(e.title)}</b>${e.place?`<small>${esc(e.place)}</small>`:''}</button>`).join('')||'<p>Rien de prévu</p>'}</section>`}).join('')+'</div>';
 if(act)[...document.querySelectorAll('.ev')].find(b=>b.dataset.id===act)?.focus({preventScroll:true});
}
const read=()=>({title:$('f-title').value.trim(),type:$('f-type').value,date:$('f-date').value,start:$('f-all').checked?'':$('f-start').value,end:$('f-all').checked?'':$('f-end').value,place:$('f-place').value.trim(),note:$('f-note').value.trim(),done:$('f-done').checked});
function fill(e){for(const k of['title','type','date','start','end','place','note'])$('f-'+k).value=e[k]??'';$('f-all').checked=!e.start;$('f-done').checked=!!e.done;sync()}
function sync(){const a=$('f-all').checked;for(const k of['start','end']){$('f-'+k).disabled=a;$('f-'+k).required=!a}check()}
function check(){const v=read();let w='';if(v.start&&v.end&&v.date){if(v.end<=v.start)w='La fin doit être après le début.';else{const c=evs.filter(e=>e.id!==editing&&e.date===v.date&&e.start&&e.start<v.end&&e.end>v.start);if(c.length)w='Chevauche : '+c.map(e=>e.title+' ('+when(e)+')').join(', ')}}$('warn').textContent=w;return v}
function open(e,id){editing=id;$('dt').textContent=id?'Modifier l’événement':'Nouvel événement';$('del').hidden=!id;$('del').style.display=id?'':'none';fill(e);if(!$('dlg').open)$('dlg').showModal();$('dt').focus()}
function blank(date,s=18*60){open({title:'',type:'projet',date,start:hm(s),end:hm(Math.min(s+60,1439))},null);$('f-title').focus()}
function toast(t,fn){clearTimeout(tm);$('tt').textContent=t;undoFn=fn;$('undo').hidden=!fn;$('undo').style.display=fn?'':'none';$('toast').hidden=false;tm=setTimeout(()=>$('toast').hidden=true,8000)}
const strip=({id,...r})=>r,ref=id=>({set:v=>push(id,v),update:v=>push(id,{...strip(evs.find(e=>e.id===id)||{id}),...v}),delete:()=>push(id,null)});
async function run(fn,ok,undo){try{await fn();toast(ok,undo&&(()=>run(undo,'Action annulée')));return true}catch(e){console.error(e);toast('Non enregistré : le stockage du téléphone est refusé.');return false}}
$('f-type').innerHTML=Object.entries(T).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('form').oninput=sync;
$('form').onsubmit=async ev=>{ev.preventDefault();const v=check();if(!v.title||v.start&&v.end<=v.start)return;$('save').disabled=true;
 const id=editing,old=evs.find(e=>e.id===id),nid=id||'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 const ok=await run(()=>id?ref(id).update(v):ref(nid).set(v),id?'Modification enregistrée':'Événement ajouté',()=>id?ref(id).set(strip(old)):ref(nid).delete());
 $('save').disabled=false;if(ok){$('dlg').close();go(v.date)}else $('warn').textContent='Non enregistré. Réessaie.'};
$('del').onclick=async()=>{const id=editing,old=evs.find(e=>e.id===id);if(old&&await run(()=>ref(id).delete(),'« '+old.title+' » supprimé',()=>ref(id).set(strip(old))))$('dlg').close()};
let seen=null;
function peek(e){seen=e.id;$('pt').textContent=e.title;$('pw').textContent=F(e.date,{weekday:'long',day:'numeric',month:'long'})+', '+(e.start?when(e):'toute la journée');$('pp').textContent=e.place||'';$('pn').textContent=e.note||'';$('ok').textContent=e.done?'Remettre à faire':'C’est fait';$('ok').className=e.done?'':'big';$('peek').showModal();$('pt').focus()}
$('ok').onclick=async()=>{const e=evs.find(x=>x.id===seen);$('peek').close();if(!e)return;const id=e.id,was=!!e.done;await run(()=>ref(id).update({done:!was}),was?'Remis à faire':'« '+e.title+' » est fait',()=>ref(id).update({done:was}))};
$('edit').onclick=()=>{const e=evs.find(x=>x.id===seen);$('peek').close();if(e)open(e,e.id)};
$('shut').onclick=()=>$('peek').close();$('peek').onclick=e=>{if(e.target===$('peek'))$('peek').close()};
$('cancel').onclick=()=>$('dlg').close();
$('undo').onclick=()=>{$('toast').hidden=true;undoFn?.()};
$('add').onclick=()=>{const t=now().d;blank(view==='jour'?cur:t>=week&&t<=plus(week,6)?t:week)};
const step=s=>go(plus(cur,s*(view==='jour'?1:7)));
$('prev').onclick=()=>step(-1);$('fwd').onclick=()=>step(1);$('today').onclick=()=>go(now().d);
$('views').onclick=e=>{if(e.target.dataset.v)setView(e.target.dataset.v)};
let tx=0,ty=0;$('view').addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
$('view').addEventListener('touchend',e=>{const x=e.changedTouches[0].clientX-tx,y=e.changedTouches[0].clientY-ty;if(Math.abs(x)>70&&Math.abs(x)>2*Math.abs(y))step(x<0?1:-1)},{passive:true});
$('cats').onclick=e=>{const k=e.target.dataset.k;if(k){off.has(k)?off.delete(k):off.add(k);draw();$('c-'+k).focus()}};
$('view').onclick=e=>{const g=e.target.closest('[data-go]');if(g){cur=g.dataset.go;setView('jour');return}const b=e.target.closest('.ev'),c=e.target.closest('.col');if(b){const x=evs.find(v=>v.id===b.dataset.id);if(x)peek(x)}else if(c){const m=(+c.dataset.lo+(e.clientY-c.getBoundingClientRect().top)/H)*60;blank(c.dataset.d,Math.floor(m/30)*30)}};
let wide=innerWidth;addEventListener('resize',()=>{if(innerWidth!==wide){wide=innerWidth;draw()}});
setInterval(draw,60000);

// Données : fichier events.json d'un dépôt GitHub privé. "base" = dernière version lue, "ops" = changements pas encore envoyés.
const K='agenda.v1',S={repo:'',token:'',base:{},ops:[],...JSON.parse(localStorage.getItem(K)||'{}')};
const keep=()=>localStorage.setItem(K,JSON.stringify(S));
const apply=(b,ops)=>{const o={...b};for(const p of ops)p.v?o[p.id]=p.v:delete o[p.id];return o};
const enc=t=>{let b='';for(const c of new TextEncoder().encode(t))b+=String.fromCharCode(c);return btoa(b)},dec=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,'')),c=>c.charCodeAt(0)));
function refresh(){loaded=true;evs=Object.entries(apply(S.base,S.ops)).map(([id,v])=>({...v,id})).filter(e=>okD.test(e.date)).map(e=>okT.test(e.start)&&okT.test(e.end)?e:{...e,start:'',end:''}).sort(byTime);draw()}
function push(id,v){S.ops.push({n:Date.now()+Math.random(),id,v});try{keep()}catch(e){S.ops.pop();throw e}refresh();pull()}
async function api(method,body){const r=await fetch('https://api.github.com/repos/'+S.repo+'/contents/events.json',{method,cache:'no-store',headers:{Authorization:'Bearer '+S.token,Accept:'application/vnd.github+json'},body:body&&JSON.stringify(body)});if(!r.ok)throw Object.assign(Error('GitHub '+r.status),{status:r.status});return r.json()}
let busy=null,again=false;
const state=t=>$('sync').textContent=t;
function pull(){if(!S.token)return Promise.resolve();if(busy){again=true;return busy}
 return busy=(async()=>{state('Synchronisation…');try{
  for(let i=0;;i++){const f=await api('GET'),remote=JSON.parse(dec(f.content)).events,sent=[...S.ops];
   if(sent.length){const next=apply(remote,sent);try{await api('PUT',{message:'Mise à jour depuis le téléphone',content:enc(JSON.stringify({events:next},null,1)+'\n'),sha:f.sha})}catch(e){if((e.status===409||e.status===422)&&i<4)continue;throw e}
    S.base=next;const done=new Set(sent.map(p=>p.n));S.ops=S.ops.filter(p=>!done.has(p.n))}else S.base=remote;
   keep();refresh();break}
  state('À jour, '+hm(now().m));return null}
 catch(e){console.error(e);const w=S.ops.length?' · '+S.ops.length+' à envoyer':'';
  if(e.status===401){state('Jeton expiré'+w);setup('Le jeton n’est plus valable. Crée-en un nouveau : tes changements sont gardés.')}else state((e.status===403||e.status===404?'Accès refusé':e.status?'Erreur GitHub':'Hors ligne')+w);return e}
 finally{busy=null;if(again){again=false;setTimeout(pull)}}})()}
function setup(msg=''){$('setup').hidden=false;$('body').hidden=true;$('add').hidden=true;$('serr').textContent=msg;$('s-repo').value=S.repo||(location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]+'/agenda_data':'')}
function show(){$('setup').hidden=true;$('body').hidden=false;$('add').hidden=false;refresh()}
$('sform').onsubmit=async ev=>{ev.preventDefault();const old={repo:S.repo,token:S.token};S.repo=$('s-repo').value.trim();S.token=$('s-token').value.trim();$('go').disabled=true;$('serr').textContent='';
 if(busy)await busy;const e=await pull();$('go').disabled=false;
 if(e){Object.assign(S,old);$('serr').textContent=e.status===401?'Jeton refusé. Vérifie que tu l’as copié en entier.':e.status===404||e.status===403?'Agenda introuvable. Vérifie le nom du dépôt, et que le jeton donne accès à agenda_data avec « Contents » en lecture et écriture.':e.status?'GitHub a répondu par une erreur. Réessaie dans un instant.':'Pas de connexion, ou agenda illisible. Réessaie.';return}
 $('s-token').value='';keep();navigator.storage?.persist?.();show()};
$('sync').onclick=()=>pull();
addEventListener('online',()=>pull());document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();pull()}});
setInterval(()=>{if(!document.hidden)pull()},300000);
if(S.token){show();pull()}else setup();
navigator.serviceWorker?.register('sw.js').catch(console.error);
}
