/* course.js — moteur commun GroupRun (prof & élève). Aucune dépendance.
   Un coureur : {id,nom,prenom,classe,gid,gnom,couleur,duree(s),vitesse(km/h), st, si, S:[séries], since, recEnd}
   États (st) : idle (pas parti) · run (court, bleu) · pause (jaune) · recup (récupération entre séries, violet)
                ready (récup terminée, attend le départ, vert) · stop (arrêté, rouge)
   Une série : {laps, plots, t (ms couru, pauses exclues), marks:[[distance m, temps ms, 't'|'p']], fin} */
(function(){
const now=()=>Date.now();
const pad=n=>String(n).padStart(2,'0');
function fmt(ms,dec){ms=Math.max(0,ms||0);const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;
 let o=(h?h+':'+pad(m):m)+':'+pad(x);if(dec)o+=','+Math.floor(ms%1000/100);return o}
/* « 12 » = 12 min ; « 12:30 » = 12 min 30 s ; « 1:30 » … */
function parseDur(v){v=String(v??'').trim().replace(',','.');if(!v)return 0;
 if(v.includes(':')){const p=v.split(':').map(x=>parseFloat(x)||0);return Math.round(p.reduce((a,b)=>a*60+b,0))}
 const n=parseFloat(v);return isFinite(n)&&n>0?Math.round(n*60):0}
const durTxt=s=>s?fmt(s*1000):'';
const lapTxt=ms=>{if(!isFinite(ms)||ms<=0)return'—';const s=Math.round(ms/1000);return s<60?s+'″':Math.floor(s/60)+'′'+pad(s%60)+'″'};
const nf=(x,d=1)=>(isFinite(x)?x:0).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const mTxt=m=>Math.round(m).toLocaleString('fr-FR')+' m';
const kmh=(m,ms)=>ms>0?m/(ms/1000)*3.6:0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const heure=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const COUL=['#2f9bff','#ff8a1f','#3ddc84','#c040ff','#ff4d6d','#ffd23f','#22d3ee','#a3e635'];
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

const plotsTour=P=>P.plot>0?Math.max(1,Math.round(P.piste/P.plot)):0;
const serie=()=>({laps:0,plots:0,t:0,marks:[],fin:false});
const runner=o=>Object.assign({st:'idle',si:0,S:[serie()],since:0,recEnd:0},o);
const cur=r=>r.S[r.si];
const el=(r,t=now())=>cur(r).t+(r.st==='run'?t-r.since:0);
const dist=(s,P)=>s.laps*P.piste+s.plots*P.plot;

/* ── actions ── */
function start(r,t){if(r.st==='idle'||r.st==='ready'){r.st='run';r.since=t;return true}return false}
function pause(r,t){if(r.st==='run'){const s=cur(r);s.t+=t-r.since;s.np=(s.np||0)+1;r.st='pause';return true}return false}
function resume(r,t){if(r.st==='pause'){r.st='run';r.since=t;return true}return false}
/* Termine la série en cours → récupération (s'il reste des séries) ou arrêt définitif */
function endSerie(r,P,t,exact){if(r.st!=='run'&&r.st!=='pause')return false;const s=cur(r);
 if(r.st==='run')s.t+=t-r.since;if(exact!=null)s.t=exact;s.fin=true;
 if(r.si<(P.series||1)-1){r.st='recup';r.recEnd=t+(P.recup||0)*1000}else r.st='stop';return true}
function nextSerie(r,t,go){r.si++;r.S.push(serie());r.st=go?'run':'ready';r.since=t}
/* Annule un arrêt par erreur : la tuile repasse en pause */
function rouvrir(r){if(r.st==='stop'){cur(r).fin=false;r.st='pause';return true}return false}
function plus(r,P,t){const s=cur(r);s.laps++;s.plots=0;s.marks.push([dist(s,P),el(r,t),'t'])}
function plot(r,P,t){const s=cur(r),n=plotsTour(P);if(!n)return;s.plots++;if(s.plots>=n){s.plots=0;s.laps++;s.marks.push([dist(s,P),el(r,t),'t'])}else s.marks.push([dist(s,P),el(r,t),'p'])}
/* « − » annule le dernier ajout (plot s'il y en a, sinon un tour) */
function moins(r,P){const s=cur(r);if(s.plots>0)s.plots--;else if(s.laps>0)s.laps--;else return;
 const d=dist(s,P);while(s.marks.length&&s.marks[s.marks.length-1][0]>d)s.marks.pop()}
/* Avance automatique : fin de durée, fin de récupération. opt.attendre=true : la récup ne se termine pas seule (départ commun piloté par le chrono général) */
function tick(r,P,t,opt){opt=opt||{};const ev=[];
 if(r.st==='run'&&r.duree>0){const s=cur(r),lim=r.duree*1000;if(s.t+t-r.since>=lim){const te=r.since+(lim-s.t);endSerie(r,P,te,lim);ev.push(r.st==='stop'?'fin':'serie')}}
 if(r.st==='recup'&&!opt.attendre&&t>=r.recEnd){nextSerie(r,r.recEnd,!!opt.auto);ev.push(opt.auto?'go':'pret')}
 return ev}

/* ── analyse ── */
const tours=s=>{const T=s.marks.filter(m=>m[2]==='t');return T.map((m,i)=>m[1]-(i?T[i-1][1]:0))};
const cibleTour=(r,P)=>r.vitesse>0?P.piste/(r.vitesse/3.6)*1000:0;
const cibleDist=r=>r.vitesse>0&&r.duree>0?r.vitesse/3.6*r.duree:0;
/* Avance (+) ou retard (−) en ms au dernier passage compté, par rapport à la vitesse-objectif */
function avance(r,P,s){s=s||cur(r);if(!(r.vitesse>0)||!s.marks.length)return null;const m=s.marks[s.marks.length-1];return m[0]/(r.vitesse/3.6)*1000-m[1]}
function bilan(r,s,P){const d=dist(s,P),v=kmh(d,s.t),o={d,v,ms:s.t,tours:s.laps,plots:s.plots,ecart:null};const tol=P.tol>=0?P.tol:5;
 if(r.vitesse>0)o.ecart=(v-r.vitesse)/r.vitesse*100;
 const dOk=!(r.duree>0)||s.t>=r.duree*1000-1500;
 if(!s.fin&&r.st!=='stop'){o.code='na';o.txt='En cours'}
 else if(!dOk){o.code='ko';o.txt='Durée non atteinte'}
 else if(r.vitesse>0){o.code=Math.abs(o.ecart)<=tol?'ok':o.ecart>0?'plus':'moins';o.txt={ok:'Projet respecté',plus:'Trop rapide',moins:'Trop lent'}[o.code]}
 else if(r.duree>0){o.code='ok';o.txt='Durée tenue'}
 else{o.code='na';o.txt='Sans objectif'}
 return o}
/* Verdict en direct (pendant la course) */
/* Temps du tour en cours (depuis le dernier tour compté) */
const tourEnCours=(r,s,t)=>{const T=s.marks.filter(m=>m[2]==='t');return el(r,t)-(T.length?T[T.length-1][1]:0)};
/* o.retour (ms) : après ce délai sans nouveau passage, on revient au rappel « tour cible · tour en cours » */
function direct(r,P,t,o){const s=cur(r),tol=P.tol>=0?P.tol:5,run=r.st==='run'||r.st==='pause';
 const rappel=()=>{const tc=tourEnCours(r,s,t),T=tours(s);return{code:'',txt:r.vitesse>0?'🎯 Tour cible '+lapTxt(cibleTour(r,P))+' · en cours '+lapTxt(tc):T.length?'Dernier tour '+lapTxt(T[T.length-1])+' · en cours '+lapTxt(tc):'Tour en cours '+lapTxt(tc)}};
 if(r.st==='idle')return{code:'',txt:r.vitesse>0?'Tour cible '+lapTxt(cibleTour(r,P)):'Prêt'};
 if(r.st==='ready')return{code:'',txt:'Récup terminée · touchez pour partir'};
 if(s.fin||r.st==='stop'){const b=bilan(r,s,P);return{code:b.code,txt:(b.code==='ok'?'✅ ':b.code==='na'?'':'⚠️ ')+b.txt+(b.ecart!=null&&['ok','plus','moins'].includes(b.code)?' ('+(b.ecart>0?'+':'')+nf(b.ecart,0)+' %)':'')}}
 const a=avance(r,P,s);if(a==null)return run?rappel():{code:'',txt:'En course'};
 if(o&&o.retour&&el(r,t)-s.marks[s.marks.length-1][1]>o.retour)return rappel();
 const cT=cibleTour(r,P),lim=cT*tol/100,sec=Math.round(Math.abs(a)/1000);
 if(Math.abs(a)<=Math.max(lim,1500))return{code:'ok',txt:'✅ Dans le rythme'};
 return a>0?{code:'plus',txt:'⏩ '+sec+' s d\'avance'}:{code:'moins',txt:'⏪ '+sec+' s de retard'}}
/* Ligne d'enregistrement (même format pour le prof et l'élève → feuille « grouprun ») */
function ligne(r,s,i,P,x){const b=bilan(r,s,P);return Object.assign({Date:x.date||today(),Heure:x.heure||heure(),'Séance':P.nom||'',Groupe:r.gnom||'',
 'Série':(P.series||1)>1?(i+1)+'/'+P.series:'Unique','Piste (m)':P.piste,'Durée':fmt(s.t),'Durée (s)':Math.round(s.t/1000),Tours:s.laps,Plots:s.plots,
 'Distance (m)':Math.round(b.d),'Arrêts':s.np||0,'Vitesse (km/h)':Math.round(b.v*10)/10,'Obj. durée':durTxt(r.duree)||'—','Obj. vitesse (km/h)':r.vitesse>0?r.vitesse:'—',
 'Écart vitesse (%)':b.ecart!=null?Math.round(b.ecart*10)/10:'—','Respect du projet':b.txt},x.extra||{})}

/* ── tuile ── h = {tap(r), long(r), moins(r), plus(r), plot(r)} ; renvoie {el, up(t)} */
const ST={idle:'Prêt',run:'Course',pause:'Pause',recup:'Récup',ready:'Départ !',stop:'Arrêt'};
function tile(r,P,h,xl,opt){const d=document.createElement('div');d.className='rt'+(xl?' xl':'');d.style.setProperty('--gc',r.couleur||'#888');
 const np=plotsTour(P);
 d.innerHTML=`<div class="h"><div class="nm">${esc(r.prenom)} ${esc((r.nom||'').toUpperCase())}<small>${esc(r.gnom||'')}${r.classe?' · '+esc(r.classe):''}</small></div><span class="st"></span></div>
 <div class="ch"><b>0:00</b><span></span></div>
 <div class="dd"><span class="lp"></span><span class="ds"></span></div>
 <div class="vv"><span class="vm"></span><span class="ob"></span></div>
 <div class="pg"><i></i></div><div class="pj"></div>
 <div class="bt"><button type="button" data-a="m" aria-label="Retirer le dernier tour ou plot">−</button><button type="button" data-a="p" aria-label="Ajouter un tour">+ Tour</button>${np?`<button type="button" data-a="q" aria-label="Ajouter un plot">Plot<small></small></button>`:`<button type="button" data-a="q" disabled>—</button>`}</div>`;
 const q=s=>d.querySelector(s),E={st:q('.st'),ch:q('.ch b'),cs:q('.ch span'),lp:q('.lp'),ds:q('.ds'),vm:q('.vm'),ob:q('.ob'),pg:q('.pg i'),pj:q('.pj'),pq:q('[data-a=q] small')};
 let tm=0,fired=false,sx=0,sy=0;
 const clear=()=>{clearTimeout(tm);tm=0;d.classList.remove('hold')};
 d.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;fired=false;sx=e.clientX;sy=e.clientY;d.classList.add('hold');
  tm=setTimeout(()=>{fired=true;clear();try{navigator.vibrate&&navigator.vibrate([60,40,60])}catch(x){}h.long(r)},650)});
 d.addEventListener('pointermove',e=>{if(tm&&Math.hypot(e.clientX-sx,e.clientY-sy)>14)clear()});
 d.addEventListener('pointerup',e=>{if(e.target.closest('button'))return;const was=!!tm;clear();if(was&&!fired){try{navigator.vibrate&&navigator.vibrate(25)}catch(x){}h.tap(r)}});
 d.addEventListener('pointercancel',clear);d.addEventListener('pointerleave',clear);d.addEventListener('contextmenu',e=>e.preventDefault());
 d.querySelectorAll('button').forEach(b=>{b.addEventListener('pointerdown',e=>e.stopPropagation());
  b.addEventListener('click',e=>{e.stopPropagation();try{navigator.vibrate&&navigator.vibrate(15)}catch(x){}({m:h.moins,p:h.plus,q:h.plot})[b.dataset.a](r)})});
 function up(t){t=t||now();const s=cur(r),e=el(r,t);d.classList.remove('idle','run','pause','recup','ready','stop');d.classList.add(r.st);
  const ns=P.series||1;E.st.textContent=ST[r.st]+(ns>1?' · S'+(r.si+1)+'/'+ns:'');
  if(r.st==='recup'){E.ch.textContent=fmt(r.recEnd-t+999);E.cs.textContent='récup · S'+(r.si+1)+' : '+fmt(s.t)}
  else{E.ch.textContent=fmt(e);E.cs.textContent=r.duree>0?(r.st==='stop'||s.fin?'/ '+durTxt(r.duree):'reste '+fmt(r.duree*1000-e+999)):''}
  E.lp.textContent=s.laps+' tour'+(s.laps>1?'s':'')+(s.plots?' + '+s.plots+' plot'+(s.plots>1?'s':''):'');
  const ds=dist(s,P);E.ds.textContent=mTxt(ds);
  const v=kmh(ds,r.st==='recup'||s.fin?s.t:e);E.vm.textContent=ds?nf(v)+' km/h':'— km/h';
  const cd=cibleDist(r);E.ob.textContent=(r.vitesse>0?'obj '+nf(r.vitesse)+' km/h':'')+(cd?' · '+mTxt(cd):r.duree>0&&!(r.vitesse>0)?'obj '+durTxt(r.duree):'');
  const pr=r.duree>0?Math.min(1,e/(r.duree*1000)):cd?Math.min(1,ds/cd):0;E.pg.style.width=(r.st==='recup'?100:pr*100)+'%';
  const dv=direct(r,P,t,opt);E.pj.className='pj '+(dv.code||'');E.pj.textContent=dv.txt;
  if(E.pq)E.pq.textContent=s.plots+'/'+np}
 return{el:d,up,flash(){d.classList.remove('flash');void d.offsetWidth;d.classList.add('flash')}}}

/* ── QR code élève → prof ──
   Texte : « GROUPRUN1 » + JSON {d:date,h:heure,s:séance,p:piste,pl:plot,tol,n:nb séries,
   c:[[nom,prénom,classe,observateur,durée obj (s),vitesse obj,[[n° série (0…),temps (s),tours,plots],…]],…]} */
const QRP='GROUPRUN1';
const qrEncode=o=>QRP+JSON.stringify(o);
function qrDecode(t){t=String(t||'').trim();if(!t.startsWith(QRP))return null;try{const o=JSON.parse(t.slice(QRP.length));return o&&Array.isArray(o.c)?o:null}catch(e){return null}}
function makeQR(text){const q=qrcode(0,'L');qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];q.addData(text);q.make();return q}
function drawQR(cv,text,box){const q=makeQR(text),n=q.getModuleCount(),m=Math.max(1,Math.floor(box/(n+8))),T=m*(n+8);cv.width=cv.height=T;const x=cv.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,T,T);x.fillStyle='#0a1428';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))x.fillRect((c+4)*m,(r+4)*m,m,m)}

/* ── sons, écran allumé, toast ── */
let AC=null;
function bip(f,n,dur){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
 for(let i=0;i<(n||1);i++){const o=AC.createOscillator(),g=AC.createGain(),t0=AC.currentTime+i*((dur||.15)+.08);o.frequency.value=f||880;o.type='square';
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.25,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+(dur||.15));o.connect(g).connect(AC.destination);o.start(t0);o.stop(t0+(dur||.15)+.02)}}catch(e){}}
let WL=null,wlOn=false;
async function eveil(on){wlOn=on;try{if(on&&!WL&&navigator.wakeLock){WL=await navigator.wakeLock.request('screen');WL.addEventListener('release',()=>{WL=null})}else if(!on&&WL){await WL.release();WL=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&wlOn)eveil(true)});
function toast(t,err){let x=document.getElementById('toast');if(!x){x=document.createElement('div');x.id='toast';x.setAttribute('role','status');document.body.appendChild(x)}
 x.textContent=t;x.className=err?'e':'';void x.offsetWidth;x.classList.add('on');clearTimeout(x._t);x._t=setTimeout(()=>x.classList.remove('on'),2600)}
function tabs(){const B=[...document.querySelectorAll('nav button')];B.forEach(b=>b.onclick=()=>aller(b.dataset.t))}
function aller(id){document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('act',s.id===id));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('act',b.dataset.t===id));scrollTo(0,0);document.dispatchEvent(new CustomEvent('onglet',{detail:id}))}

window.RP={now,fmt,parseDur,durTxt,lapTxt,nf,mTxt,kmh,esc,uid,today,heure,COUL,ls,plotsTour,serie,runner,cur,el,dist,
 qrEncode,qrDecode,drawQR,start,pause,resume,endSerie,nextSerie,rouvrir,plus,plot,moins,tick,tours,cibleTour,cibleDist,avance,bilan,direct,ligne,tile,bip,eveil,toast,tabs,aller,ST};
})();
