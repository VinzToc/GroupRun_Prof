/* biblio-partage.js — module commun « Partager / Proposer à la bibliothèque VinZ'Neuron ».
   Fichier identique dans toutes les applis (autonome : styles et notifications inclus).
   Les modèles partagés sont TOUJOURS des fichiers .json sans aucune donnée d'élève :
   { app:'<id>', type:'modele', v:1, nom, desc, …contenu propre à l'appli…, biblio?:{titre,activite,niveau,auteur,desc} }
   Utilisation :
     BIBP.partager({app:'tabatimer', appNom:'TabaTimer', prefixe:'TabaTimer', activite:'Fractionné', nom:'…', desc:'…', resume:'2 séries', fichier:{…}});
     BIBP.depuisLien(o=>{…importer l'objet JSON déjà parsé…});   // ouverture via …/<Appli>/#modele=<adresse vinztoc.github.io>
   Envoi direct : relais Google Apps Script (adresse lue dans vinzneuron/bibliotheque/relais.json) → ticket « proposition »,
   publié seulement après validation manuelle. Repli : feuille de partage du téléphone ou e-mail. */
const BIBP=(()=>{
const BASE=(document.currentScript&&document.currentScript.src||location.href).replace(/[^\/]*$/,'');
const SITE='https://vinztoc.github.io/vinzneuron/bibliotheque.html',MAIL='vinzneuron@gmail.com',SUR=/^https:\/\/vinztoc\.github\.io\//;
const RELAIS='https://vinztoc.github.io/vinzneuron/bibliotheque/relais.json',MAXC=60000;
const NIVEAUX=['Cycle 3','Cycle 4','Lycée GT','Lycée Pro','Tous niveaux','AS-UNSS'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>String(s||'modele').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,60)||'modele';
const relais=async()=>{try{const r=await fetch(RELAIS,{cache:'no-cache'});return r.ok?(await r.json()).url||null:null}catch{return null}};
const lsGet=()=>{try{return JSON.parse(localStorage.getItem('biblio:auteur')||'{}')}catch{return{}}};
const lsSet=v=>{try{localStorage.setItem('biblio:auteur',JSON.stringify(v))}catch{}};
function css(){if(document.getElementById('bibp-css'))return;const s=document.createElement('style');s.id='bibp-css';
 s.textContent=`.bibp-ov{position:fixed;inset:0;z-index:99999;background:rgba(10,15,30,.62);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.bibp-b{background:#fff;color:#1b2333;border-radius:18px;max-width:460px;width:100%;max-height:92vh;overflow:auto;padding:20px 20px 16px;box-shadow:0 20px 60px rgba(0,0,0,.35);text-align:left}
.bibp-b h2{text-transform:none;letter-spacing:normal;font-family:inherit;margin:0 0 6px;font-size:1.2rem;line-height:1.25}.bibp-b p{margin:0 0 10px;font-size:.88rem;color:#475069;line-height:1.4}
.bibp-b label{display:block;font-size:.8rem;font-weight:700;color:#475069;margin:8px 0 0}
.bibp-b input:not([type=checkbox]),.bibp-b select,.bibp-b textarea{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:16px;margin-top:4px;padding:9px 11px;border:1.5px solid #cfd6e4;border-radius:10px;background:#fff;color:#1b2333}
.bibp-b .g{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:420px){.bibp-b .g{grid-template-columns:1fr}}
.bibp-b .ck{display:flex;gap:8px;align-items:flex-start;font-weight:500;font-size:.84rem;margin-top:12px}.bibp-b .ck input{width:auto;flex:none;margin:3px 0 0}
.bibp-b button,.bibp-b a.bt{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;font:inherit;font-weight:700;font-size:.95rem;padding:12px 14px;margin-top:8px;border:0;border-radius:12px;background:#1d4ed8;color:#fff;cursor:pointer}
.bibp-b .alt{background:#eef1f8;color:#1b2333}.bibp-b .row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.bibp-b .row>*{margin-top:0!important}
.bibp-t{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100000;background:#1b2333;color:#fff;padding:11px 16px;border-radius:12px;font:600 .9rem system-ui,sans-serif;max-width:92vw;box-shadow:0 8px 28px rgba(0,0,0,.35)}`;
 document.head.append(s)}
function toast(t){css();document.querySelectorAll('.bibp-t').forEach(x=>x.remove());const d=document.createElement('div');d.className='bibp-t';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),5200)}
function dl(nom,txt,type='application/json'){const u=URL.createObjectURL(new Blob([txt],{type})),a=document.createElement('a');a.href=u;a.download=nom;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}
const ouvrir=h=>{css();const o=document.createElement('div');o.className='bibp-ov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML=h;document.body.append(o);return o};
const nomF=c=>`${c.prefixe||c.appNom||c.app}_${slug(c.fichier?.biblio?.titre||c.nom)}.json`;
const txt=c=>JSON.stringify(c.fichier,null,1);
async function envoyer(c){const f=nomF(c),t=txt(c),fi=new File([t],f,{type:'application/json'});
 if(navigator.canShare?.({files:[fi]})){try{await navigator.share({files:[fi],title:`${c.appNom} – ${c.nom}`});return}catch(e){if(e.name=='AbortError')return}}
 dl(f,t);setTimeout(()=>{location.href=`mailto:?subject=${encodeURIComponent(c.appNom+' – '+c.nom)}&body=${encodeURIComponent('Fichier '+f+' à joindre (il vient d\'être téléchargé).')}`},400);toast('Fichier téléchargé : joins-le à ton message')}
/* QR code : bibliothèque chargée à la demande (biblio-qr.js, même dossier) */
let _qr=null;const qrLib=()=>window.QRX?Promise.resolve():(_qr=_qr||new Promise((ok,ko)=>{const e=document.createElement('script');e.src=BASE+'biblio-qr.js';e.onload=ok;e.onerror=()=>{_qr=null;ko(Error('module QR indisponible hors ligne'))};document.head.append(e)}));
const qrAfficher=async c=>{try{await qrLib();QRX.afficher(c.fichier,{titre:`QR code · ${c.nom}`,aide:`À scanner avec ${c.appNom} (bouton « 📷 Scanner un QR »).`})}catch(e){toast(e.message)}};
const scanner=async cb=>{try{await qrLib();QRX.scanner('Scanner un QR code',o=>{try{cb(o)}catch(e){toast('QR code non reconnu : '+e.message)}})}catch(e){toast(e.message)}};
/* Fenêtre « Partager » */
function partager(c){const o=ouvrir(`<div class="bibp-b"><h2>Partager « ${esc(c.nom)} »</h2><p>${c.resume?esc(c.resume)+' · ':''}fichier .json sans aucune donnée d'élève</p>
 <button type="button" data-a="qr">▦ Afficher un QR code (à scanner dans l'appli)</button><button type="button" class="alt" data-a="dl">⬇ Télécharger le fichier</button><button type="button" class="alt" data-a="en">📤 Envoyer (mail, ENT, messagerie…)</button>
 ${c.biblio===false?'':`<button type="button" class="alt" data-a="bi">📚 Proposer à la bibliothèque VinZ'Neuron</button>`}
 <div class="row">${c.biblio===false?'':`<a class="bt alt" href="${SITE}?app=${encodeURIComponent(c.app)}" target="_blank" rel="noopener">Voir la bibliothèque ↗</a>`}<button type="button" class="alt" data-a="x">Fermer</button></div></div>`);
 const fin=()=>o.remove(),q=a=>o.querySelector(`[data-a=${a}]`);o.onclick=e=>{if(e.target==o)fin()};
 q('dl').onclick=()=>{dl(nomF(c),txt(c));fin()};q('qr').onclick=()=>{fin();qrAfficher(c)};q('en').onclick=()=>{fin();envoyer(c)};q('x').onclick=fin;if(q('bi'))q('bi').onclick=()=>{fin();proposer(c)}}
/* Fiche de proposition */
function proposer(c){const P=lsGet();
 const o=ouvrir(`<form class="bibp-b"><h2>📚 Proposer à la bibliothèque</h2><p>Ton modèle sera vérifié puis publié sur le site VinZ'Neuron, avec ton nom, pour que les collègues puissent l'utiliser. Le fichier ne contient que les réglages : aucune donnée d'élève ni de classe.</p>
 <label>Titre<input id="bt" required maxlength="70" value="${esc(c.nom)}"></label>
 <div class="g"><label>Activité<input id="bc" required maxlength="40" value="${esc(c.activite||'')}"></label><label>Niveau<select id="bn">${NIVEAUX.map(n=>`<option ${n==(P.niveau||'Lycée GT')?'selected':''}>${n}</option>`).join('')}</select></label></div>
 <label>Nom à afficher<input id="ba" required maxlength="40" value="${esc(P.auteur||'')}" placeholder="Prénom N."></label>
 <label>Présentation (1 à 2 phrases)<textarea id="bd" rows="2" maxlength="300" required>${esc(c.desc||'')}</textarea></label>
 <input id="bp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
 <label class="ck"><input type="checkbox" required> J'accepte qu'il soit librement réutilisé et modifié par d'autres enseignants.</label>
 <button>Envoyer ma proposition</button><button type="button" class="alt" id="bx">Annuler</button>
 <p style="margin-top:10px;font-size:.78rem">La proposition part directement à la bibliothèque. Si l'envoi est impossible, l'appli passe par ta messagerie.</p></form>`);
 const fin=()=>o.remove();o.querySelector('#bx').onclick=fin;
 o.querySelector('form').onsubmit=async e=>{e.preventDefault();const v=id=>o.querySelector('#'+id).value.trim();if(v('bp'))return;
  const bi={titre:v('bt'),activite:v('bc'),niveau:v('bn'),auteur:v('ba'),desc:v('bd')};lsSet({auteur:bi.auteur,niveau:bi.niveau});
  const cc={...c,nom:bi.titre,fichier:{...c.fichier,nom:bi.titre,desc:bi.desc,biblio:bi}},f=nomF(cc),t=txt(cc);fin();
  if(t.length>MAXC){toast('Modèle trop volumineux pour l\'envoi direct (max 60 000 caractères) : envoie-le par e-mail');dl(f,t);return}
  const corps=`Bonjour,\n\nJe propose le modèle joint pour la bibliothèque VinZ'Neuron.\n\nAppli : ${c.appNom}\nTitre : ${bi.titre}\nActivité : ${bi.activite}\nNiveau : ${bi.niveau}\nPrésentation : ${bi.desc}\nNom à afficher : ${bi.auteur}\nFichier : ${f}\n\nFichier exporté par l'appli : aucune donnée d'élève ni de classe.\n☑ J'accepte qu'il soit librement réutilisé et modifié.\n\nMerci !`;
  const sujet=`Bibliothèque VinZ'Neuron – proposition de modèle ${c.appNom} : ${bi.titre}`,fi=new File([t],f,{type:'application/json'});
  const url=await relais();
  if(url){toast('Envoi de ta proposition…');try{const r=await(await fetch(url,{method:'POST',body:JSON.stringify({app:c.app,licence:true,origine:document.title,fiche:bi,fichier:{nom:f,contenu:t}})})).json();
   if(!r.ok)throw Error(r.erreur||'refus');toast(`✅ Proposition envoyée${r.numero?' (n° '+r.numero+')':''} : elle sera publiée après vérification`);return}catch(er){toast('Envoi direct impossible ('+er.message+') : passage par e-mail')}}
  if(navigator.canShare?.({files:[fi]})){try{await navigator.share({files:[fi],title:sujet,text:`À envoyer à ${MAIL}\n\n`+corps});toast('Proposition prête ✔ Envoie-la à '+MAIL);return}catch(er){if(er.name=='AbortError')return}}
  dl(f,t);setTimeout(()=>{location.href=`mailto:${MAIL}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps+'\n\n(Pense à joindre le fichier '+f+', qui vient d\'être téléchargé.)')}`},400);
  toast('Fichier téléchargé : joins-le à l\'e-mail qui s\'ouvre')}}
/* Import par lien depuis la bibliothèque (#modele=…) : adresse limitée à vinztoc.github.io, JSON uniquement */
async function depuisLien(traiter){const m=/[#&]modele=([^&]+)/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname+location.search);
 try{const u=decodeURIComponent(m[1]);if(!SUR.test(u)||!/\.json(\?|$)/i.test(u))throw Error('adresse non autorisée');const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error('fichier introuvable');
  const t=await r.text();if(t.length>500000)throw Error('fichier trop volumineux');await traiter(JSON.parse(t))}
 catch(e){toast('Modèle de la bibliothèque illisible : '+e.message)}}
return{SITE,NIVEAUX,partager,proposer,depuisLien,toast,dl,nomF,scanner,qrLib}})();
