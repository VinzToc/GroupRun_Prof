/* Envoi d'une course GroupRun (historique daté) vers SuiviProf : colonne « 📲 Bilan d'application »
   Critères par élève (toutes séries cumulées) : distance courue, temps total, vitesse moyenne, nombre d'arrêts (+ projet respecté). */
(function(){
function bilanEleve(r,P){const S=r.S.filter(s=>s.fin||s.t);if(!S.length)return null;let d=0,t=0,np=0,ok=0,obj=r.vitesse>0||r.duree>0;
 S.forEach((s,i)=>{const b=RP.bilan(Object.assign({},r,{st:'stop'}),s,P);d+=b.d;t+=s.t;np+=s.np||0;if(b.code==='ok')ok++});
 const v=RP.kmh(d,t),it=[['Distance',RP.mTxt(d)],['Temps total',RP.fmt(t)],['Vitesse moy.',RP.nf(v)+' km/h'],['Arrêts',String(np),np?'ko':'ok']];
 if(obj)it.push(['Projet',`${ok}/${S.length}`,ok===S.length?'ok':'ko']);
 const det=S.map((s,i)=>{const b=RP.bilan(Object.assign({},r,{st:'stop'}),s,P);return`${S.length>1?'Série '+(i+1)+' : ':''}${RP.fmt(s.t)} · ${RP.mTxt(b.d)} · ${RP.nf(b.v)} km/h${s.np?' · '+s.np+' arrêt(s)':''} · ${b.txt}`});
 if(r.vitesse>0||r.duree>0)det.unshift('Objectif : '+[r.vitesse>0?RP.nf(r.vitesse)+' km/h':'',r.duree>0?RP.durTxt(r.duree):''].filter(Boolean).join(' · '));
 return{it,x:det.join('\n')}}
function envoyer(c){const P=c.P,rows=[];
 c.runners.forEach(r=>{const v=bilanEleve(r,P);if(v)rows.push({e:{id:r.id,nom:r.nom,prenom:r.prenom,classe:r.classe||c.classe},v})});
 SPSend.open({app:'grouprun',appn:'GroupRun',ic:'🏃‍♂️',date:c.date,key:c.id,nom:'GroupRun · '+(P.nom||'Course'),show:4,rows,done:m=>{const x=document.getElementById('msgRes');if(x)x.textContent=m;RP.toast&&RP.toast(m)}})}
window.spGroupRun=()=>{const L=GR.courses().filter(c=>c.runners.some(r=>r.S.some(s=>s.fin)));
 SPSend.pick({titre:'📤 Envoyer une course vers SuiviProf',list:L.map(c=>({lab:`${SPSend.frD(c.date)} ${c.heure||''} · ${c.P.nom||'Course'} · ${c.classe||''}`,
  sub:`${c.runners.filter(r=>r.S.some(s=>s.fin)).length} élève(s) avec au moins une série terminée`,go:()=>envoyer(c)}))});
 const s=document.getElementById('spl'),cur=L.findIndex(c=>c.id===GR.sel());if(s&&cur>=0){s.value=cur;s.dispatchEvent(new Event('change'))}};
document.getElementById('bSps')?.addEventListener('click',()=>spGroupRun());
SPSend.auto(()=>spGroupRun());
})();
