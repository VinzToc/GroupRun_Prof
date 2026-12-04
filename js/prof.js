/* GroupRun Prof — suivi des courses d'un groupe ou d'une classe. Données : feuille « grouprun » de Mes Apps EPS (mode lignes). */
(function(){
const APP='grouprun',$=id=>document.getElementById(id),{esc,nf,fmt,durTxt,parseDur,lapTxt,mTxt,toast}=RP;
const K={cfg:'grouprun_prof',run:'grouprun_course',hist:'grouprun_hist'};
let sDate=RP.today(),ELEVES=[],cfg=RP.ls.get(K.cfg,{projets:[],pid:'',classe:''}),race=RP.ls.get(K.run,null),hist=RP.ls.get(K.hist,[]),T=[];

/* ───────── projets ───────── */
function projetDefaut(nom){return{id:RP.uid(),nom:nom||'Course en durée',piste:200,plot:20,tol:5,depart:'commun',temps:'commun',duree:720,arret:'individuel',format:'unique',series:3,recup:120,vit:true,
 groupes:[{id:RP.uid(),nom:'Groupe 1',couleur:RP.COUL[0],vitesse:9,duree:600},{id:RP.uid(),nom:'Groupe 2',couleur:RP.COUL[1],vitesse:11,duree:720},{id:RP.uid(),nom:'Groupe 3',couleur:RP.COUL[2],vitesse:13,duree:720}],aff:{}}}
if(!cfg.projets.length){cfg.projets.push(projetDefaut());cfg.pid=cfg.projets[0].id}
const PJ=()=>cfg.projets.find(p=>p.id===cfg.pid)||cfg.projets[0];
const saveCfg=()=>RP.ls.set(K.cfg,cfg);
const nSeries=P=>P.format==='series'?Math.max(2,P.series|0):1;
const objG=(P,g)=>({duree:P.temps==='commun'?P.duree:P.temps==='individuel'?(g&&g.duree)||0:0,vitesse:P.vit!==false&&g&&g.vitesse||0});
const dateLongue=d=>{const x=new Date(d+'T12:00:00');return isNaN(x)?'':x.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
function titreSeance(){$('tSeance').textContent='Séance du '+dateLongue(sDate)}
$('pDate').addEventListener('change',()=>{sDate=$('pDate').value||RP.today();titreSeance()});

function drawPj(){const P=PJ();
 $('selPj').innerHTML=cfg.projets.map(p=>`<option value="${p.id}"${p.id===P.id?' selected':''}>${esc(p.nom)}</option>`).join('');
 $('pDate').value=sDate;titreSeance();$('pVit').checked=P.vit!==false;
 $('pNom').value=P.nom;$('pPiste').value=P.piste;$('pPlot').value=P.plot;$('pTol').value=P.tol;$('pDuree').value=durTxt(P.duree);$('pSeries').value=P.series;$('pRecup').value=durTxt(P.recup);
 document.querySelectorAll('.seg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.classList.toggle('on',P[s.dataset.k]===b.dataset.v)));
 hints();drawG();drawAff()}
function hints(){const P=PJ(),n=RP.plotsTour(P);
 $('hPlot').textContent=n?`${n} plots par tour de ${P.piste} m (un plot tous les ${P.plot} m) : le bouton « Plot » de chaque tuile ajoute ${P.plot} m.`:'Sans plots : seuls les tours complets sont comptés.';
 $('hDep').textContent=P.depart==='commun'?'Tous partent ensemble avec ▶ Départ, ou groupe par groupe avec ▶ Départ du groupe.':'Touchez une tuile pour faire partir un coureur, ou utilisez ▶ Départ / ▶ Départ du groupe pour un départ collectif.';
 $('wDuree').hidden=P.temps!=='commun';$('wSeries').hidden=P.format!=='series';
 $('hArr').textContent=P.arret==='commun'?(P.temps==='commun'&&P.depart==='commun'?'Tous les chronos s\'arrêtent ensemble à la fin de la durée commune (ou avec ⏹ Arrêt général).':'Le bouton ⏹ Arrêt général arrête tous les chronos en même temps.')
  :'Chaque chrono s\'arrête seul à la fin de sa durée, ou par un appui long sur la tuile.'}
function lirePj(){const P=PJ();P.nom=$('pNom').value.trim()||'Séance';P.piste=Math.max(10,+$('pPiste').value||200);P.plot=Math.max(0,+$('pPlot').value||0);
 P.tol=Math.max(0,+$('pTol').value||0);P.duree=parseDur($('pDuree').value)||P.duree;P.series=Math.max(2,+$('pSeries').value||3);P.recup=parseDur($('pRecup').value);
 saveCfg();$('selPj').options[$('selPj').selectedIndex].textContent=P.nom;hints();drawGcalc()}
['pNom','pPiste','pPlot','pTol','pDuree','pSeries','pRecup'].forEach(i=>$(i).addEventListener('change',lirePj));
document.querySelectorAll('.seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;PJ()[s.dataset.k]=b.dataset.v;saveCfg();drawPj()}));
$('selPj').onchange=()=>{cfg.pid=$('selPj').value;saveCfg();drawPj()};
$('pVit').onchange=()=>{PJ().vit=$('pVit').checked;saveCfg();drawG()};
$('bPjNew').onclick=()=>{const p=projetDefaut('Nouvelle séance');cfg.projets.push(p);cfg.pid=p.id;saveCfg();drawPj();$('pNom').select()};
$('bPjDup').onclick=()=>{const p=JSON.parse(JSON.stringify(PJ()));p.id=RP.uid();p.nom+=' (copie)';cfg.projets.push(p);cfg.pid=p.id;saveCfg();drawPj()};
$('bPjDel').onclick=()=>{if(cfg.projets.length<2)return toast('Il faut garder au moins une séance.',1);if(!confirm('Supprimer la séance « '+PJ().nom+' » ?'))return;
 cfg.projets=cfg.projets.filter(p=>p.id!==cfg.pid);cfg.pid=cfg.projets[0].id;saveCfg();drawPj()};


/* ───────── modèles de projet de course (.json, partage et bibliothèque VinZ'Neuron) ───────── */
const ENUM=(v,L,d)=>L.includes(v)?v:d,NB=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.min(b,Math.max(a,v)):d};
function projetDepuisModele(o){const q=o&&o.projet;if(!o||o.app!=='grouprun'||!q||typeof q!=='object')throw Error("ce n'est pas un modèle GroupRun");
 const d=projetDefaut(String(q.nom||o.nom||'Projet importé').slice(0,60));
 Object.assign(d,{piste:NB(q.piste,10,5000,200),plot:NB(q.plot,0,1000,20),tol:NB(q.tol,0,50,5),depart:ENUM(q.depart,['commun','separe'],'commun'),temps:ENUM(q.temps,['commun','individuel','libre'],'commun'),
  duree:NB(q.duree,0,36000,720),arret:ENUM(q.arret,['commun','individuel'],'individuel'),format:ENUM(q.format,['unique','series'],'unique'),series:NB(q.series,2,20,3),recup:NB(q.recup,0,3600,120),vit:q.vit!==false,aff:{}});
 const G=(Array.isArray(q.groupes)?q.groupes:[]).slice(0,8).map((g,i)=>({id:RP.uid(),nom:String(g&&g.nom||'Groupe '+(i+1)).slice(0,30),couleur:/^#[0-9a-f]{6}$/i.test(g&&g.couleur)?g.couleur:RP.COUL[i%RP.COUL.length],vitesse:NB(g&&g.vitesse,0,40,0),duree:NB(g&&g.duree,0,36000,0)}));
 if(G.length)d.groupes=G;return d}
function modeleDepuisProjet(P){const q={nom:P.nom,piste:P.piste,plot:P.plot,tol:P.tol,depart:P.depart,temps:P.temps,duree:P.duree,arret:P.arret,format:P.format,series:P.series,recup:P.recup,vit:P.vit!==false,
  groupes:P.groupes.map(g=>({nom:g.nom,couleur:g.couleur,vitesse:g.vitesse,duree:g.duree}))};
 return{app:'grouprun',type:'modele',v:1,nom:P.nom,desc:'',projet:q}}
const resumePj=P=>`${P.piste} m · ${P.format==='series'?nSeries(P)+' séries':'course unique'} · ${P.groupes.length} groupe${P.groupes.length>1?'s':''}`;
function importerPj(o){const p=projetDepuisModele(o);cfg.projets.push(p);cfg.pid=p.id;saveCfg();drawPj();toast('Projet « '+p.nom+' » importé ✔')}
$('bPjShare').onclick=()=>{lirePj();const P=PJ(),m=modeleDepuisProjet(P);BIBP.partager({app:'grouprun',appNom:'GroupRun',prefixe:'GroupRun',activite:'Course',nom:P.nom,desc:'',resume:resumePj(P),fichier:m})};
$('bPjImp').onclick=()=>$('inPj').click();
$('inPj').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{importerPj(JSON.parse(await f.text()))}catch(er){toast('Fichier illisible : '+er.message,1)}};
$('bPjScan').onclick=()=>BIBP.scanner(importerPj);
BIBP.depuisLien(importerPj);

/* ───────── groupes ───────── */
function calcG(P,g){const o=objG(P,g),out=[];
 if(o.vitesse>0){const tt=RP.cibleTour(o,P);out.push(`Tour <b>${lapTxt(tt)}</b>`);const np=RP.plotsTour(P);if(np)out.push(`Plot <b>${nf(tt/np/1000,1)} s</b>`)}
 if(o.vitesse>0&&o.duree>0){const d=o.vitesse/3.6*o.duree,tr=Math.floor(d/P.piste),pl=P.plot>0?Math.round((d-tr*P.piste)/P.plot):0;out.push(`Distance cible <b>${mTxt(d)}</b> (${tr} tours${pl?' + '+pl+' plots':''})`)}
 if(o.duree>0)out.push(`Durée <b>${durTxt(o.duree)}</b>`);
 return out.join('<span>·</span>')||'Aucun objectif : course libre.'}
function drawG(){const P=PJ();
 $('lstG').innerHTML=P.groupes.map((g,i)=>`<div class="grp" style="--gc:${g.couleur}" data-i="${i}">
  <div class="gh"><input type="color" value="${g.couleur}" data-f="couleur" aria-label="Couleur"><input type="text" value="${esc(g.nom)}" data-f="nom" maxlength="30" aria-label="Nom du groupe"><button class="btn r sm" data-x="${i}" aria-label="Supprimer le groupe">🗑</button></div>
  ${P.vit!==false||P.temps==='individuel'?`<div class="fg">${P.vit!==false?`<label>Vitesse (km/h)<input type="number" step="0.5" min="0" inputmode="decimal" value="${g.vitesse||''}" data-f="vitesse" placeholder="vide = aucune"></label>`:''}
  ${P.temps==='individuel'?`<label>Durée (min)<input type="text" inputmode="decimal" value="${durTxt(g.duree)}" data-f="duree" placeholder="ex. 12,5"></label>`:''}</div>`:''}
  <div class="calc" data-c="${i}">${calcG(P,g)}</div></div>`).join('')||'<div class="empty">Aucun groupe : tous les élèves courent sans objectif.</div>';
 $('hGrp').textContent=(P.temps==='individuel'?'Durée en minutes : 12 ou 12,5 (= 12 min 30 s), ou 12:30. ':'')+'Les repères (temps au tour, au plot, distance cible) sont calculés automatiquement.'}
function drawGcalc(){const P=PJ();P.groupes.forEach((g,i)=>{const c=document.querySelector(`[data-c="${i}"]`);if(c)c.innerHTML=calcG(P,g)})}
$('lstG').addEventListener('change',e=>{const f=e.target.dataset.f,w=e.target.closest('.grp');if(!f||!w)return;const g=PJ().groupes[+w.dataset.i];
 g[f]=f==='duree'?parseDur(e.target.value):f==='vitesse'?Math.max(0,parseFloat(String(e.target.value).replace(',','.'))||0):e.target.value;
 if(f==='couleur')w.style.setProperty('--gc',g.couleur);saveCfg();drawGcalc();if(f!=='vitesse'&&f!=='duree')drawAff()});
$('lstG').addEventListener('input',e=>{if(e.target.dataset.f==='couleur')e.target.closest('.grp').style.setProperty('--gc',e.target.value)});
$('lstG').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const P=PJ(),g=P.groupes[+b.dataset.x];
 if(!confirm('Supprimer « '+g.nom+' » ? Ses élèves passeront « sans groupe ».'))return;P.groupes.splice(+b.dataset.x,1);
 for(const k in P.aff)if(P.aff[k]===g.id)delete P.aff[k];saveCfg();drawG();drawAff()});
$('bGAdd').onclick=()=>{const P=PJ(),n=P.groupes.length;P.groupes.push({id:RP.uid(),nom:'Groupe '+(n+1),couleur:RP.COUL[n%RP.COUL.length],vitesse:0,duree:0});saveCfg();drawG();drawAff()};

/* ───────── élèves ───────── */
const elevesClasse=()=>{const c=cfg.classe;return ELEVES.filter(e=>!c||e.classe===c||(e.groupes||[]).includes(c)).sort((a,b)=>(a.nom+a.prenom).localeCompare(b.nom+b.prenom,'fr'))};
async function chargerEleves(quiet){try{ELEVES=await EPS.all()}catch(e){ELEVES=[]}
 const C=new Set(),G=new Set();ELEVES.forEach(e=>{if(e.classe)C.add(e.classe);(Array.isArray(e.groupes)?e.groupes:[]).forEach(g=>G.add(g))});
 const s=(a)=>[...a].sort((x,y)=>x.localeCompare(y,'fr',{numeric:true}));
 if(cfg.classe&&!C.has(cfg.classe)&&!G.has(cfg.classe))cfg.classe='';
 $('selCl').innerHTML=`<option value="">— Tous les élèves (${ELEVES.length}) —</option>`+(C.size?`<optgroup label="Classes">${s(C).map(c=>`<option${c===cfg.classe?' selected':''}>${esc(c)}</option>`).join('')}</optgroup>`:'')
  +(G.size?`<optgroup label="Groupes d'enseignement">${s(G).map(c=>`<option${c===cfg.classe?' selected':''}>${esc(c)}</option>`).join('')}</optgroup>`:'');
 $('msgEl').textContent=ELEVES.length?(quiet?'':`✅ ${ELEVES.length} élève(s) récupéré(s) depuis Mes Apps EPS.`):'⚠️ Aucun élève sur cet appareil : ouvrez Mes Apps EPS pour importer le fichier Pronote, ou chargez ici le fichier .xlsx / .csv de Mes Apps EPS.';
 drawAff()}
$('selCl').onchange=()=>{cfg.classe=$('selCl').value;saveCfg();drawAff()};
$('bSync').onclick=()=>chargerEleves(false);
$('bFile').onclick=()=>$('inFile').click();
$('inFile').onchange=async()=>{const f=$('inFile').files[0];if(!f)return;try{const r=await EPS.importFile(f);toast(`✅ ${(r.add||0)+(r.upd||0)} élève(s) chargé(s)`);await chargerEleves(true)}catch(e){toast('❌ '+(e.message||e),1)}$('inFile').value=''};
function drawAff(){const P=PJ(),L=elevesClasse(),G=P.groupes;
 $('nbEl').textContent=L.length+' élève'+(L.length>1?'s':'');$('affVide').hidden=!!L.length;
 const opt=v=>`<option value="">Sans groupe</option>`+G.map(g=>`<option value="${g.id}"${v===g.id?' selected':''}>${esc(g.nom)}</option>`).join('')+`<option value="abs"${v==='abs'?' selected':''}>🚫 Absent / dispensé</option>`;
 $('lstAff').innerHTML=L.map(e=>{const v=P.aff[e.id]||'',g=G.find(x=>x.id===v);return`<div data-id="${esc(e.id)}" style="--gc:${g?g.couleur:'transparent'}" class="${v==='abs'?'abs':''}"><div class="an"><b>${esc(e.nom.toUpperCase())}</b><small>${esc(e.prenom)}</small></div><select aria-label="Groupe de ${esc(e.prenom)}">${opt(v)}</select></div>`}).join('');
 $('selTous').innerHTML='<option value="-">Affecter tous à…</option>'+opt('-').replace(' selected','');
 const n=L.filter(e=>P.aff[e.id]!=='abs').length;$('bPrep').textContent=`🚦 Préparer la course (${n} coureur${n>1?'s':''})`;$('bPrep').disabled=!n}
$('lstAff').addEventListener('change',e=>{const w=e.target.closest('[data-id]');if(!w)return;const P=PJ(),v=e.target.value;if(v)P.aff[w.dataset.id]=v;else delete P.aff[w.dataset.id];saveCfg();drawAff()});
$('selTous').onchange=()=>{const v=$('selTous').value;if(v==='-')return;const P=PJ();elevesClasse().forEach(e=>{if(v)P.aff[e.id]=v;else delete P.aff[e.id]});saveCfg();drawAff()};

/* ───────── course ───────── */
$('bPrep').onclick=()=>{lirePj();const P=PJ();
 if(race&&!race.fin&&race.runners.some(r=>r.st!=='idle')&&!confirm('Une course est en cours. La remplacer par une nouvelle ?'))return;
 const Pc={nom:P.nom,piste:P.piste,plot:P.plot,tol:P.tol,depart:P.depart,temps:P.temps,duree:P.duree,arret:P.arret,series:nSeries(P),recup:P.recup};
 const sans={id:'',nom:'Sans groupe',couleur:'#8a94a8',vitesse:0,duree:0};
 const runners=[];[...P.groupes,sans].forEach(g=>elevesClasse().filter(e=>(P.aff[e.id]||'')===g.id).forEach(e=>{const o=objG(P,g.id?g:null);
  runners.push(RP.runner({id:e.id,nom:e.nom,prenom:e.prenom,classe:e.classe,gid:g.id,gnom:g.nom,couleur:g.couleur,duree:o.duree,vitesse:o.vitesse}))}));
 if(!runners.length)return toast('Aucun coureur.',1);
 race={id:RP.uid(),date:sDate,heure:RP.heure(),classe:cfg.classe||'Tous',P:Pc,runners,G:RP.runner({id:'G',duree:Pc.depart==='commun'&&Pc.temps==='commun'?Pc.duree:0}),fin:false};
 saveRace();buildTiles();RP.aller('tRun')};
const saveRace=()=>RP.ls.set(K.run,race);
let GD=[];
function buildTiles(){const w=$('tiles');w.innerHTML='';T=[];GD=[];$('runVide').hidden=!!race;$('runOn').hidden=!race;if(!race)return;const P=race.P,gs=[];
 race.runners.forEach(r=>{let g=gs.find(x=>x.gid===r.gid);if(!g)gs.push(g={gid:r.gid,nom:r.gnom,couleur:r.couleur,L:[],r});g.L.push(r)});
 const H={tap,long,moins:r=>{RP.moins(r,P);act(r)},plus:r=>{if(r.st==='idle')return toast('Le coureur n\'est pas parti.',1);RP.plus(r,P,RP.now());act(r)},plot:r=>{if(r.st==='idle')return toast('Le coureur n\'est pas parti.',1);RP.plot(r,P,RP.now());act(r)}};
 gs.forEach(g=>{const o=g.r,t=document.createElement('div');t.className='gt';
  t.innerHTML=`<span class="dot" style="background:${g.couleur}"></span>${esc(g.nom)} <button class="btn g sm" data-gd hidden>▶ Départ du groupe</button><small style="flex-basis:100%">${g.L.length} coureur${g.L.length>1?'s':''}${o.vitesse>0?' · '+nf(o.vitesse)+' km/h · tour '+lapTxt(RP.cibleTour(o,P)):''}${o.duree>0?' · '+durTxt(o.duree):''}${RP.cibleDist(o)?' · cible '+mTxt(RP.cibleDist(o)):''}</small>`;
  const box=document.createElement('div');box.className='tiles';w.append(t,box);GD.push({b:t.querySelector('[data-gd]'),L:g.L});
  t.querySelector('[data-gd]').onclick=()=>depart(g.L);
  g.L.forEach(r=>{const x=RP.tile(r,P,H,false,{retour:10000});x.r=r;T.push(x);box.appendChild(x.el)})});
 refresh()}
const tileOf=r=>T.find(x=>x.r===r);
function act(r){saveRace();const x=tileOf(r);x&&x.up();bar()}
function tap(r){const t=RP.now(),P=race.P,G=race.G;
 if(r.st==='idle'||r.st==='ready'){if(P.depart==='commun'&&G.st!=='run')return toast('Départ commun : utilisez ▶ Départ ou ▶ Départ du groupe');
  RP.start(r,t);if(G.st==='idle'||G.st==='ready')RP.start(G,t);RP.bip(990,1);RP.eveil(true)}
 else if(r.st==='run')RP.pause(r,t);
 else if(r.st==='pause')RP.resume(r,t);
 else if(r.st==='recup')return toast('Récupération en cours · appui long pour la passer');
 else if(r.st==='stop')return toast('Course arrêtée · appui long pour la reprendre');
 act(r)}
function long(r){const t=RP.now(),P=race.P;
 if(r.st==='run'||r.st==='pause'){RP.endSerie(r,P,t);RP.bip(520,2);tileOf(r).flash()}
 else if(r.st==='stop'){if(!confirm('Reprendre la course de '+r.prenom+' ? (la tuile repasse en pause)'))return;RP.rouvrir(r);race.fin=false;if(race.G.st==='stop')race.G.st='pause'}
 else if(r.st==='recup'){RP.nextSerie(r,t,false)}
 else return;act(r)}
/* Départ collectif : toute la classe (bouton du bandeau) ou un groupe (bouton du groupe) */
function depart(L){const t=RP.now(),G=race.G;let n=0;if(G.st==='idle'||G.st==='ready')RP.start(G,t);
 L.forEach(r=>{if(RP.start(r,t))n++});if(!n)return;RP.bip(990,3,.12);RP.eveil(true);saveRace();refresh()}
$('bGo').onclick=()=>depart(race.runners);
$('bPause').onclick=()=>{const t=RP.now(),G=race.G;
 if(G.st==='run'){RP.pause(G,t);race.runners.forEach(r=>RP.pause(r,t))}else if(G.st==='pause'){RP.resume(G,t);race.runners.forEach(r=>{if(r.si===G.si)RP.resume(r,t)})}
 saveRace();refresh()};
$('bStop').onclick=()=>{if(!confirm('Arrêter tous les chronos de la série en cours ? (les élèves non partis seront marqués arrêtés)'))return;const t=RP.now();arretTous(t);RP.bip(520,3);saveRace();refresh()};
function arretTous(t){const P=race.P,G=race.G;race.runners.forEach(r=>{if(r.st==='run'||r.st==='pause')RP.endSerie(r,P,t);else if(r.st==='idle'||r.st==='ready')r.st='stop'});
 if(G.st==='run'||G.st==='pause'||G.st==='idle'||G.st==='ready'){if(G.st==='idle'||G.st==='ready'){G.st='pause'}RP.endSerie(G,P,t);syncRecup()}}
/* départ commun : les coureurs en récupération se calent sur la récup du chrono général */
function syncRecup(){const G=race.G;if(race.P.depart!=='commun'||G.st!=='recup')return;race.runners.forEach(r=>{if(r.st==='recup'&&r.si===G.si)r.recEnd=G.recEnd})}
$('bReset').onclick=()=>{if(!confirm('Recommencer la course depuis le début ? Les temps et tours actuels seront effacés.'))return;
 race.runners=race.runners.map(r=>RP.runner({id:r.id,nom:r.nom,prenom:r.prenom,classe:r.classe,gid:r.gid,gnom:r.gnom,couleur:r.couleur,duree:r.duree,vitesse:r.vitesse}));
 race.G=RP.runner({id:'G',duree:race.G.duree});race.fin=false;race.id=RP.uid();race.heure=RP.heure();saveRace();buildTiles()};
$('bRes').onclick=()=>{selRace=race.id;RP.aller('tRes')};

function boucle(){if(!race||race.fin)return;const t=RP.now(),P=race.P,G=race.G,com=P.depart==='commun';let ch=false;
 race.runners.forEach(r=>{const ev=RP.tick(r,P,t,{attendre:com&&r.si>=G.si,auto:com});
  if(ev.length){ch=true;const x=tileOf(r);x&&x.flash();ev.includes('fin')||ev.includes('serie')?RP.bip(660,2):RP.bip(990,ev.includes('go')?3:1)}});
 if(G.st==='run'){const cours=race.runners.filter(r=>r.si===G.si&&(r.st==='run'||r.st==='pause'||r.st==='idle'||r.st==='ready'));
  if(G.duree>0&&RP.el(G,t)>=G.duree*1000){const te=G.since+(G.duree*1000-RP.cur(G).t);RP.endSerie(G,P,te,G.duree*1000);
   if(P.arret==='commun')race.runners.forEach(r=>{if(r.si===G.si&&(r.st==='run'||r.st==='pause'))RP.endSerie(r,P,te)});syncRecup();RP.bip(660,3);ch=true}
  else if(!cours.length){RP.endSerie(G,P,t);syncRecup();ch=true}}
 if(G.st==='recup'&&t>=G.recEnd){RP.nextSerie(G,G.recEnd,com);
  if(com)race.runners.forEach(r=>{if((r.st==='recup'||r.st==='ready')&&r.si===G.si-1)RP.nextSerie(r,G.recEnd,true)});RP.bip(990,3,.12);ch=true}
 if(G.st==='ready'&&race.runners.some(r=>r.si===G.si&&r.st==='run'))RP.start(G,t);
 if(race.runners.every(r=>r.st==='stop')){G.st='stop';race.fin=true;ch=true;finCourse()}
 if(ch)saveRace();refresh(t)}
function finCourse(){RP.bip(880,4,.2);RP.eveil(false);archiver(race);toast('🏁 Course terminée !');selRace=race.id}
function archiver(rc){const c=JSON.parse(JSON.stringify(rc));hist=hist.filter(h=>h.id!==c.id);hist.unshift(c);hist=hist.slice(0,40);RP.ls.set(K.hist,hist)}
let lastSave=0;
function refresh(t){t=t||RP.now();if(!race)return;T.forEach(x=>x.up(t));bar(t);if(t-lastSave>3000){lastSave=t;saveRace()}}
function bar(t){t=t||RP.now();const G=race.G,P=race.P,R=race.runners,com=P.depart==='commun';
 $('gChr').textContent=G.st==='recup'?fmt(G.recEnd-t+999):G.duree>0&&G.st!=='stop'?fmt(Math.max(0,G.duree*1000-RP.el(G,t))+999):fmt(RP.el(G,t));
 const nRun=R.filter(r=>r.st==='run').length;
 $('gInfo').textContent=(G.st==='recup'?'Récupération · ':G.duree>0&&G.st!=='stop'?'Restant · ':'')+(P.series>1?'Série '+(G.si+1)+'/'+P.series+' · ':'')+nRun+'/'+R.length+' en course';
 const att=r=>r.st==='idle'||r.st==='ready';$('bGo').hidden=!R.some(att);$('bGo').textContent=R.every(att)?'▶ Départ':'▶ Partir les autres';
 GD.forEach(x=>x.b.hidden=!x.L.some(att));
 $('bPause').hidden=!(G.st==='run'||G.st==='pause');$('bPause').textContent=G.st==='pause'?'▶ Reprise':'⏸ Pause';
 $('bStop').hidden=race.fin||G.st==='recup';$('bRes').hidden=!race.fin;
 $('bStop').textContent='⏹ Tout arrêter';$('bStop').title=P.arret==='commun'?'Arrêt général':'Arrêter tous les chronos'}
setInterval(boucle,200);

/* ───────── résultats ───────── */
let selRace=null;
function courses(){const L=[...hist];if(race&&!race.fin&&race.runners.some(r=>r.st!=='idle'))L.unshift(race);return L}
function drawRes(){const L=courses();$('resVide').hidden=!!L.length;$('resOn').hidden=!L.length;$('selHist').hidden=!L.length;if(!L.length)return;
 if(!L.some(c=>c.id===selRace))selRace=L[0].id;const c=L.find(x=>x.id===selRace),P=c.P;
 $('selHist').innerHTML=L.map(x=>`<option value="${x.id}"${x.id===selRace?' selected':''}>${x.fin?'':'🔴 En cours · '}${x.date.split('-').reverse().join('/')} ${x.heure} · ${esc(x.P.nom)} · ${esc(x.classe)}</option>`).join('');
 const rows=[],gs={};
 c.runners.forEach(r=>r.S.forEach((s,i)=>{if(!s.fin&&!s.t)return;const b=RP.bilan(Object.assign({},r,{st:s.fin?'stop':r.st}),s,P);rows.push({r,s,i,b});
  const g=gs[r.gnom]=gs[r.gnom]||{nom:r.gnom,couleur:r.couleur,n:0,v:0,d:0,ok:0,obj:r.vitesse>0||r.duree>0};g.n++;g.v+=b.v;g.d+=b.d;if(b.code==='ok')g.ok++}));
 $('resStats').innerHTML=Object.values(gs).map(g=>`<div style="--gc:${g.couleur}"><b>${esc(g.nom)}</b><span>${g.n} course${g.n>1?'s':''} · V moy ${nf(g.v/g.n)} km/h · ${mTxt(g.d/g.n)} en moyenne</span>${g.obj?`<span>Projet respecté : <b style="display:inline;color:var(--tx)">${g.ok}/${g.n}</b> (${Math.round(g.ok/g.n*100)} %)</span>`:''}</div>`).join('');
 $('resTb').innerHTML=rows.map(({r,s,i,b})=>`<tr><td><b>${esc(r.nom.toUpperCase())}</b> ${esc(r.prenom)}</td><td><span class="dot" style="background:${r.couleur}"></span> ${esc(r.gnom)}</td><td>${P.series>1?(i+1)+'/'+P.series:'—'}</td>
  <td class="n">${fmt(s.t)}</td><td class="n">${s.laps}${s.plots?' +'+s.plots+'p':''}</td><td class="n">${mTxt(b.d)}</td><td class="n"><b>${nf(b.v)}</b></td>
  <td>${[r.vitesse>0?nf(r.vitesse)+' km/h':'',r.duree>0?durTxt(r.duree):''].filter(Boolean).join(' · ')||'—'}</td><td class="n">${b.ecart!=null?(b.ecart>0?'+':'')+nf(b.ecart,0)+' %':'—'}</td><td><span class="v ${b.code}">${esc(b.txt)}</span></td></tr>`).join('')||'<tr><td colspan="10" class="empty">Aucune série terminée.</td></tr>';
 $('msgRes').textContent=c.saved?'✅ Déjà enregistrée dans Mes Apps EPS le '+c.saved+'.':'';$('bHDel').hidden=!c.fin}
$('selHist').onchange=()=>{selRace=$('selHist').value;drawRes()};
const courseSel=()=>courses().find(x=>x.id===selRace);
async function enregistrer(c){const P=c.P;let n=0,ko=0;const ids=new Set();
 for(const r of c.runners)for(let i=0;i<r.S.length;i++){const s=r.S[i];if(!s.fin)continue;
  try{await EPS.addLigne(APP,r.id,RP.ligne(Object.assign({},r,{st:'stop'}),s,i,P,{date:c.date,heure:c.heure,extra:{Source:'Prof'}}));n++;ids.add(r.id)}catch(e){ko++}}
 return{n,ko,ids:[...ids]}}
$('bSave').onclick=async()=>{const c=courseSel();if(!c)return;const r=await enregistrer(c);
 if(r.n){c.saved=new Date().toLocaleString('fr-FR');if(c===race)saveRace();else{archiver(c)}}
 $('msgRes').textContent=r.n?`✅ ${r.n} série(s) enregistrée(s) dans Mes Apps EPS (feuille « ${APP} »)${r.ko?` · ⚠️ ${r.ko} élève(s) introuvable(s) dans la base`:''}.`:'⚠️ Rien à enregistrer (aucune série terminée, ou élèves absents de la base de cet appareil).'};
$('bXlsx').onclick=async()=>{const c=courseSel();if(!c)return;try{const r=await enregistrer(c);if(!r.ids.length)throw new Error('Aucune série terminée à exporter.');
  EPS.downloadXLSX(await EPS.exportXLSX({ids:r.ids,apps:[APP]}),`GroupRun_${(c.classe||'').replace(/[^\w-]+/g,'_')}_${c.date}.xlsx`);toast('📤 Fichier exporté')}catch(e){toast('❌ '+(e.message||e),1)}};
$('bHDel').onclick=()=>{const c=courseSel();if(!c||!confirm('Supprimer cette course de l\'historique ? (les données déjà enregistrées dans Mes Apps EPS sont conservées)'))return;hist=hist.filter(h=>h.id!==c.id);RP.ls.set(K.hist,hist);selRace=null;drawRes()};

/* ───────── réception des QR codes élèves ───────── */
const KR='grouprun_recus';let recus=RP.ls.get(KR,[]);
function trouve(L,nom,prenom,classe){const n=EPS.norm,a=L.filter(e=>n(e.nom)===n(nom)&&n(e.prenom)===n(prenom)),b=a.length?a:L.filter(e=>n(e.nom)===n(prenom)&&n(e.prenom)===n(nom));
 if(b.length>1&&classe){const c=b.filter(e=>n(e.classe)===n(classe));if(c.length===1)return c[0]}return b.length===1?b[0]:null}
async function recevoir(txt){const o=RP.qrDecode(txt);if(!o)return{warn:1,t:'❌ Ce n\'est pas un QR code GroupRun Élève'};
 const L=await EPS.all(),P={nom:o.s||'Binôme',piste:+o.p||200,plot:+o.pl||0,tol:o.tol>=0?+o.tol:5,series:+o.n||1},msg=[];let warn=0;
 for(const c of o.c){const[nom,prenom,classe,obs,duree,vitesse,ser]=c,e=trouve(L,nom,prenom,classe),r={nom,prenom,classe,gnom:'Binôme',duree:+duree||0,vitesse:+vitesse||0,st:'stop'};let n=0,neuf=0;
  for(const[i,t,laps,plots]of ser||[]){const s={laps,plots,t:t*1000,marks:[],fin:true},lg=RP.ligne(r,s,i,P,{date:o.d,heure:o.h,extra:{Observateur:obs||'',Source:'Élève (QR)'}}),k=[nom,prenom,o.d,o.h,i].join('|').toLowerCase();
   if(e)await EPS.addLigne(APP,e.id,lg);n++;
   if(!recus.some(x=>x.k===k)){neuf++;recus.unshift({k,id:e?e.id:'',nom,prenom,classe:e?e.classe:classe,date:o.d,heure:o.h,serie:lg['Série'],duree:lg['Durée'],d:lg['Distance (m)'],v:lg['Vitesse (km/h)'],txt:lg['Respect du projet'],obs:obs||''})}}
  if(!e){warn=1;msg.push('⚠️ '+prenom+' '+nom.toUpperCase()+' introuvable dans la base')}else msg.push((neuf?'✅ ':'↺ déjà reçu · ')+prenom+' '+nom.toUpperCase()+(n>1?' ('+n+' séries)':''))}
 recus=recus.slice(0,300);RP.ls.set(KR,recus);drawRec();
 const lg=document.createElement('div');lg.textContent=msg.join(' · ');$('scanLog').prepend(lg);RP.bip(warn?520:1200,warn?2:1,.1);return{warn,t:msg.join('\n')}}
function drawRec(){$('recVide').hidden=!!recus.length;$('recOn').hidden=!recus.length;
 $('recTb').innerHTML=recus.map(x=>`<tr><td${x.id?'':' class="ko" title="Élève absent de la base de cet appareil : non enregistré"'}><b>${esc(String(x.nom).toUpperCase())}</b> ${esc(x.prenom)}${x.id?'':' ⚠️'}<br><small class="mut">${esc(x.classe||'')}</small></td><td>${esc((x.date||'').split('-').reverse().join('/'))} ${esc(x.heure||'')}</td><td>${esc(x.serie)}</td>
  <td class="n">${esc(x.duree)}</td><td class="n">${mTxt(x.d)}</td><td class="n"><b>${nf(x.v)}</b></td><td>${esc(x.txt)}</td><td>${esc(x.obs)}</td></tr>`).join('')}
$('bRecX').onclick=async()=>{const ids=[...new Set(recus.map(x=>x.id).filter(Boolean))];if(!ids.length)return toast('Aucun élève reconnu à exporter.',1);
 try{EPS.downloadXLSX(await EPS.exportXLSX({ids,apps:[APP]}),`GroupRun_eleves_${RP.today()}.xlsx`);toast('📤 Fichier exporté')}catch(e){toast('❌ '+(e.message||e),1)}};
$('bRecDel').onclick=()=>{if(!confirm('Vider la liste ? (les résultats restent enregistrés dans Mes Apps EPS)'))return;recus=[];RP.ls.set(KR,recus);drawRec()};
/* lecteur caméra : détecteur natif si disponible, sinon jsQR */
let stream=null,scanOn=false,lastTxt='',lastT=0,detector=null;
async function scanner(){if(scanOn)return;
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})}catch(e){return toast('Caméra indisponible : '+e.message,1)}
 try{const tr=stream.getVideoTracks()[0],cap=tr.getCapabilities?tr.getCapabilities():{};if(cap.focusMode&&cap.focusMode.includes('continuous'))await tr.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
 const v=$('vid');v.srcObject=stream;await v.play();$('scan').classList.add('on');$('scanLog').innerHTML='';scanOn=true;
 try{detector=('BarcodeDetector' in window)?new BarcodeDetector({formats:['qr_code']}):null}catch(e){detector=null}
 const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
 const lire=async()=>{if(detector){try{const r=await detector.detect(v);if(r&&r.length&&r[0].rawValue)return r[0].rawValue;return null}catch(e){detector=null}}
  const s=Math.min(1,1024/v.videoWidth);cv.width=Math.round(v.videoWidth*s);cv.height=Math.round(v.videoHeight*s);cx.drawImage(v,0,0,cv.width,cv.height);
  const r=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'attemptBoth'});return r&&r.data};
 const tick=async()=>{if(!scanOn)return;
  if(v.videoWidth){const txt=await lire();
   if(scanOn&&txt&&(txt!==lastTxt||Date.now()-lastT>4000)){lastTxt=txt;lastT=Date.now();let m;try{m=await recevoir(txt)}catch(e){m={warn:1,t:'❌ '+(e.message||e)}}
    const f=$('flash');f.textContent=m.t;f.classList.toggle('warn',!!m.warn);f.hidden=false;try{navigator.vibrate&&navigator.vibrate(m.warn?[200,100,200]:60)}catch(e){}clearTimeout(f._t);f._t=setTimeout(()=>f.hidden=true,m.warn?5000:2500)}}
  if(scanOn)setTimeout(tick,detector?90:150)};tick()}
function fermeScan(){scanOn=false;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$('vid').srcObject=null;$('scan').classList.remove('on')}
$('bScan').onclick=scanner;$('scanX').onclick=fermeScan;document.addEventListener('visibilitychange',()=>{if(document.hidden)fermeScan()});
window.GR_recevoir=recevoir; /* tests */

document.addEventListener('onglet',e=>{if(e.detail==='tRes'){drawRes();drawRec()}if(e.detail==='tRun')refresh()});
RP.tabs();drawPj();chargerEleves(true);buildTiles();
if(race&&!race.fin&&race.runners.some(r=>r.st==='run'))RP.eveil(true);
window.addEventListener('beforeunload',()=>race&&saveRace());
/* ───────── effacements ───────── */
$('bRaz').onclick=()=>{const P=PJ();if(!confirm('Effacer le formulaire ?\n\nLa séance « '+P.nom+' » revient aux réglages par défaut : piste, départs, temps, séries, groupes, objectifs et répartition des élèves.'))return;
 const n=projetDefaut('Nouvelle séance');n.id=P.id;Object.keys(P).forEach(k=>delete P[k]);Object.assign(P,n);sDate=RP.today();cfg.classe='';saveCfg();chargerEleves(true);drawPj();scrollTo(0,0);toast('🧹 Formulaire effacé')};
$('bWipe').onclick=async()=>{if(!confirm('Effacer toutes les données de GroupRun Prof sur cet appareil ?\n\n• séances, groupes et répartitions\n• course en cours et historique des courses\n• résultats reçus par QR code\n\nLa liste des élèves de Mes Apps EPS n\'est pas touchée.'))return;
 const aussi=confirm('Supprimer AUSSI les résultats GroupRun déjà enregistrés dans Mes Apps EPS (feuille « grouprun ») ?\n\nOK = les supprimer aussi\nAnnuler = les garder');
 race=null;T=[];RP.eveil(false);[K.cfg,K.run,K.hist,KR].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
 let n=0;if(aussi){try{n=await EPS.delExtTous([APP])}catch(e){}}
 toast('🗑 Données effacées'+(aussi?' (feuille « grouprun » : '+n+' élève'+(n>1?'s':'')+')':''));setTimeout(()=>location.reload(),1200)};
})();
