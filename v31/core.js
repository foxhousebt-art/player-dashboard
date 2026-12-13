/* PLAYER V3.1 — moteur isolé, sans dépendance au code PS4 historique. */
(function(root){
"use strict";
var SETTINGS={income:1950,fixed:170,livret:200,insuranceMin:300,insuranceTarget:400,insuranceBonus:500,checkingMin:200,checkingBonus:350,foodFuelReference:600,readingGoal:10,sportGoal:4};
var MODULES=[["architecture","Architecture",20],["ai_voice","IA / Voix",25],["vision","Vision",15],["memory","Mémoire",10],["automation","Automatisation",15],["home","Maison",5],["integration","Intégration",10]];
function empty(){return {entries:{},learningCatalog:[],learningProgress:[],jarvisTasks:[],financeMovements:[],adviceFeedback:[],financeMonths:{},settings:{},curriculumManifests:{},jarvisManifestValidated:false}}
function num(v){var z=Number(v);return v===null||v===""||!isFinite(z)?0:z}
function present(v){return v!==null&&v!==""&&typeof v!=="undefined"}
function dateNow(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function threshold(x){x=Math.max(0,num(x));var l=1,used=0,needed;while(l<100){needed=120+10*(l-1);if(x<used+needed)break;used+=needed;l++}needed=l===100?0:120+10*(l-1);return {level:l,total:x,current:x-used,next:needed,progress:l===100?100:Math.round((x-used)*100/needed)}}
function nutrition(e){if(!e||!present(e.meals)||!present(e.water))return null;return Math.round(100*(.7*Math.min(1,num(e.meals)/3)+.3*Math.min(1,num(e.water)/1)))}
function uniqueRows(rows,id){var map={},ids=[];(rows||[]).forEach(function(r){if(r&&r[id]){if(!Object.prototype.hasOwnProperty.call(map,r[id]))ids.push(r[id]);map[r[id]]=r}});return ids.map(function(k){return map[k]})}
function course(subject,s){
 var manifest=(s.curriculumManifests||{})[subject],catalog=(s.learningCatalog||[]).filter(function(x){return x.subject===subject&&x.enabled!==false&&(!manifest||!manifest.weightedItemType||x.itemType===manifest.weightedItemType)}),last=Object.create(null),seen=Object.create(null),total=0,completed=0,next=null,current=null,review=null,valid=true;
 uniqueRows(s.learningProgress||[],"eventId").forEach(function(e){if(e.catalogId&&(!e.subject||e.subject===subject))last[e.catalogId]=e.status});
 catalog.forEach(function(u){var w=Number(u.weight);if(!u.catalogId||seen[u.catalogId]||!isFinite(w)||w<=0){valid=false;return}seen[u.catalogId]=true;total+=w;if(last[u.catalogId]==="validated")completed+=w;else {if(!next)next=u.title;if(!current&&last[u.catalogId]==="in_progress")current=u.title;if(!review&&last[u.catalogId]==="to_review")review=u.title}});
 var complete=!!(valid&&manifest&&manifest.status==="validated"&&catalog.length&&manifest.version===catalog[0].catalogVersion&&catalog.every(function(u){return u.catalogVersion===manifest.version})&&(!present(manifest.totalWeight)||Number(manifest.totalWeight)===total)&&(!present(manifest.chapterCount)||Number(manifest.chapterCount)===catalog.length));
 return {known:complete,percent:complete&&total>0?Math.round(completed/total*10000)/100:null,next:next,current:current,review:review,total:total,completed:completed};
}
/* Convert an authoritative, complete Sheets snapshot. No network or XP side effects.
   The caller must authenticate the data source and handle conflicts before saving. */
function learningSnapshot(s,catalogRows,progressRows,settingsRows){
 function records(rows,required){if(!Array.isArray(rows)||!rows.length)throw Error("En-têtes absents");var header=rows[0];required.forEach(function(k){if(header.indexOf(k)<0)throw Error("Colonne manquante: "+k)});return rows.slice(1).filter(function(row){return row.some(present)}).map(function(row){var out=Object.create(null);required.forEach(function(k){var v=row[header.indexOf(k)];out[k]=present(v)?v:null});return out})}
 var catalog=records(catalogRows,["catalogId","subject","moduleId","chapterId","itemType","title","weight","prerequisiteIds","catalogVersion","enabled"]),events=records(progressRows,["eventId","catalogId","subject","status","mastery","validatedAt","source","durationMinutes","updatedAt"]),settings=records(settingsRows,["key","value","type","updatedAt"]),manifests=Object.create(null),ids=Object.create(null),eventIds=Object.create(null);
 catalog.forEach(function(r){if(!r.catalogId||ids[r.catalogId]||!r.subject||!r.title||!r.catalogVersion||!present(r.weight)||!isFinite(Number(r.weight))||Number(r.weight)<=0)throw Error("Catalogue invalide: "+r.catalogId);if(r.enabled!==true&&r.enabled!==false)throw Error("enabled non booléen");r.weight=Number(r.weight);r.catalogVersion=String(r.catalogVersion);r.prerequisiteIds=r.prerequisiteIds===null?[]:JSON.parse(r.prerequisiteIds);if(!Array.isArray(r.prerequisiteIds))throw Error("Prérequis invalides");ids[r.catalogId]=r});
 catalog.forEach(function(r){r.prerequisiteIds.forEach(function(id){if(!ids[id]||ids[id].subject!==r.subject)throw Error("Prérequis inconnu: "+id)})});
 var visiting=Object.create(null),visited=Object.create(null);function visit(id){if(visiting[id])throw Error("Dépendance circulaire: "+id);if(visited[id])return;visiting[id]=true;ids[id].prerequisiteIds.forEach(visit);delete visiting[id];visited[id]=true}catalog.forEach(function(r){visit(r.catalogId)});
 events.forEach(function(r){if(!r.eventId||eventIds[r.eventId]||!ids[r.catalogId]||ids[r.catalogId].subject!==r.subject||["validated","in_progress","planned","to_review"].indexOf(r.status)<0)throw Error("Événement invalide: "+r.eventId);if(r.durationMinutes!==null&&(!isFinite(Number(r.durationMinutes))||Number(r.durationMinutes)<0))throw Error("Durée invalide");eventIds[r.eventId]=true});
 settings.forEach(function(r){if(typeof r.key==="string"&&r.key.indexOf("curriculumManifest.")===0){var subject=r.key.slice("curriculumManifest.".length);if(manifests[subject]||r.type!=="json")throw Error("Manifeste invalide: "+subject);var m=JSON.parse(r.value);if(!m||typeof m.version!=="string"||!present(m.totalWeight)||!isFinite(Number(m.totalWeight))||Number(m.totalWeight)<=0)throw Error("Manifeste incomplet: "+subject);manifests[subject]=m}});
 var nextState=Object.assign(empty(),s||{},{learningCatalog:catalog,learningProgress:events,curriculumManifests:manifests});
 Object.keys(manifests).forEach(function(subject){if(manifests[subject].status==="validated"&&!course(subject,nextState).known)throw Error("Catalogue incomplet ou incohérent: "+subject)});
 return nextState;
}
function jarvis(s){
 var tasks=s.jarvisTasks||[],manifest=s.jarvisManifest,results=[],known=!!(manifest&&manifest.status==="validated"&&manifest.version==="1.2"),weighted=0,seen=Object.create(null),engaged=0;
 var allowed=["planned","in_progress","implemented","testing","blocked","validated","regression","to_revalidate"];
 tasks.forEach(function(t){if(!t.taskId||seen[t.taskId]||!MODULES.some(function(m){return m[0]===t.moduleId})||!isFinite(Number(t.weight))||Number(t.weight)<=0||allowed.indexOf(t.status)<0)known=false;seen[t.taskId]=true;if(t.status!=="planned")engaged++;if(t.status==="validated"&&(!t.validatedAt||!t.source))known=false});
 if(!manifest||manifest.taskCount!==tasks.length||!Array.isArray(manifest.modules)||manifest.modules.length!==7)known=false;
 MODULES.forEach(function(m){var set=tasks.filter(function(t){return t.moduleId===m[0]}),total=0,done=0;set.forEach(function(t){var w=Number(t.weight);total+=w;if(t.status==="validated")done+=w});var expected=manifest&&manifest.modules&&manifest.modules.filter(function(x){return x.moduleId===m[0]});if(!expected||expected.length!==1||expected[0].moduleWeight!==m[2]||expected[0].taskCount!==set.length||expected[0].totalTaskWeight!==total||!Array.isArray(expected[0].taskIds)||expected[0].taskIds.length!==set.length||set.some(function(t){return expected[0].taskIds.indexOf(t.taskId)<0})||!total)known=false;var p=total>0?100*done/total:null;if(p!==null)weighted+=p*m[2]/100;results.push({id:m[0],label:m[1],percent:p,weight:m[2]})});
 if(!known)results.forEach(function(m){m.percent=null});
 return {known:known,percent:known?Math.round(weighted*100)/100:null,engagedPercent:known?Math.round(engaged/tasks.length*10000)/100:null,modules:results};
}
function jarvisSnapshot(s,taskRows,manifest,events){
 var header=["taskId","moduleId","title","weight","status","validatedAt","source","updatedAt"];if(!Array.isArray(taskRows)||!taskRows.length||header.some(function(k,i){return taskRows[0][i]!==k}))throw Error("Colonnes JarvisTasks invalides");
 var tasks=taskRows.slice(1).map(function(row){var t={};header.forEach(function(k,i){t[k]=present(row[i])?row[i]:null});return t});
 if(!Array.isArray(events))throw Error("Historique JARVIS absent");var ids=Object.create(null),latest=Object.create(null);
 events.forEach(function(e){if(!e.eventId||ids[e.eventId]||!tasks.some(function(t){return t.taskId===e.taskId&&t.moduleId===e.moduleId})||!Array.isArray(e.evidenceIds))throw Error("Événement JARVIS invalide");ids[e.eventId]=true;latest[e.taskId]=e});
 tasks.forEach(function(t){var e=latest[t.taskId];if(t.status!=="planned"&&(!e||e.status!==t.status))throw Error("Statut sans événement: "+t.taskId);if(t.status==="validated"&&(!e||!e.testedVersion||!e.evidenceIds.length||!e.validatedAt||e.validatedAt!==t.validatedAt))throw Error("Preuves de validation absentes: "+t.taskId)});
 var out=Object.assign(empty(),s||{},{jarvisTasks:tasks,jarvisManifest:manifest,jarvisEvents:events,jarvisManifestValidated:true});if(!jarvis(out).known)throw Error("Manifeste JARVIS incomplet");return out;
}
function finance(s,day){
 var opt=Object.assign({},SETTINGS,s.settings||{}),month=day.slice(0,7),monthly=(s.financeMonths||{})[month]||{},spent=0,hasExpenses=false;
 // Never allow stale V3.0 settings to restore superseded targets.
 opt.insuranceMin=SETTINGS.insuranceMin;opt.insuranceTarget=SETTINGS.insuranceTarget;opt.insuranceBonus=SETTINGS.insuranceBonus;opt.checkingMin=SETTINGS.checkingMin;opt.checkingBonus=SETTINGS.checkingBonus;
 var salaryKnown=present(monthly.salary)&&isFinite(Number(monthly.salary))&&Number(monthly.salary)>=0;
 var income=salaryKnown?Number(monthly.salary):SETTINGS.income;
 var reserve=present(monthly.reserve)&&isFinite(Number(monthly.reserve))?Math.max(opt.checkingMin,Number(monthly.reserve)):opt.checkingMin;
 Object.keys(s.entries||{}).forEach(function(k){if(k.slice(0,7)===month&&k<=day){var e=s.entries[k];["groceries","fuel","pleasure","other"].forEach(function(key){if(present(e[key])){hasExpenses=true;spent+=num(e[key])}})}});
 var movements=uniqueRows(s.financeMovements||[],"transactionId").filter(function(m){return String(m.date||"").slice(0,7)===month&&m.date<=day}),av=null,current=null,latest="";
 movements.forEach(function(m){if(!present(m.amount)||!isFinite(Number(m.amount)))return;if(m.kind==="insurance_deposit")av=(av===null?0:av)+num(m.amount);if(m.kind==="checking_balance"&&m.date>=latest){current=num(m.amount);latest=m.date}});
 function money(x){return Math.round(x*100)/100}
 var available=income-opt.fixed-opt.livret,variable=available-opt.insuranceMin-opt.checkingMin;
 var days=new Date(Number(day.slice(0,4)),Number(day.slice(5,7)),0).getDate(),daysLeft=Math.max(1,days-Number(day.slice(8,10))+1);
 var residual=available-spent,projectedAv=Math.max(0,residual-reserve),projectedChecking=residual-projectedAv;
 var closed=monthly.closed===true&&Number(day.slice(8,10))===days&&salaryKnown&&av!==null&&current!==null;
 return {income:income,salaryKnown:salaryKnown,fixed:opt.fixed,livret:opt.livret,insuranceMin:opt.insuranceMin,insuranceTarget:opt.insuranceTarget,checkingMin:opt.checkingMin,insuranceBonus:opt.insuranceBonus,checkingBonus:opt.checkingBonus,reserve:reserve,variableCeiling:money(variable),spent:hasExpenses?money(spent):null,remaining:hasExpenses?money(variable-spent):null,perDay:hasExpenses?money((variable-spent)/daysLeft):null,availableAfterFixed:money(available),scenarioInsurance:hasExpenses?money(projectedAv):null,scenarioChecking:hasExpenses?money(projectedChecking):null,actualInsurance:av===null?null:money(av),actualChecking:current,closed:closed,insuranceBonusReached:closed&&av>=opt.insuranceBonus,checkingBonusReached:closed&&current>=opt.checkingBonus};
}
function monday(d){var x=new Date(d+"T12:00:00");x.setDate(x.getDate()-((x.getDay()+6)%7));return dateIso(x)}
function dateIso(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function progress(s,today){var xp={reading:0,sport:0,maths:0,electronics:0,programming:0},weeks={};
 Object.keys(s.entries||{}).forEach(function(date){if(date>today)return;var e=s.entries[date];xp.reading+=Math.max(0,num(e.pages));if(e.sport===true){xp.sport+=40;var w=monday(date);weeks[w]=(weeks[w]||0)+1}["maths","electronics","programming"].forEach(function(k){if(present(e[k+"Minutes"]))xp[k]+=Math.floor(Math.max(0,num(e[k+"Minutes"]))/30)*20})});
 var bonus=0,penalty=0;
 Object.keys(weeks).forEach(function(w){var sun=new Date(w+"T12:00:00");sun.setDate(sun.getDate()+6);if(dateIso(sun)<=today){var count=weeks[w];bonus+=count>=7?120:count===6?80:count===5?60:count>=4?40:0;if(count<4)penalty+=40}});
 var total=Math.max(0,xp.reading+xp.sport+xp.maths+xp.electronics+xp.programming+bonus-penalty);
 return {xp:xp,bonus:bonus,penalty:penalty,total:total,level:threshold(total)}}
function advice(s,day,mode){var f=finance(s,day),e=(s.entries||{})[day],score=nutrition(e),reviews=(s.learningProgress||[]).filter(function(x){return x.status==="to_review"}),days=Object.keys(s.entries||{}).filter(function(x){return x<=day}).length;
 var confidence=days>=21?"forte":days>=7?"hebdomadaire":days>=4?"prudente":"observation";
 if(f.remaining!==null&&f.remaining<0)return {domain:"finance",confidence:confidence,text:"Budget variable dépassé : réévaluer les dépenses pour protéger les réserves de 300 € et 200 €."};
 if(mode==="methode"){return {domain:"cours",confidence:confidence,text:reviews.length?"Une notion est à revoir. Privilégier un exercice ciblé au prochain créneau disponible.":"Aucune difficulté répétée confirmée. Continuer les cours librement, sans échéance quotidienne."}};
 if(score!==null&&score<80)return {domain:"nutrition",confidence:confidence,text:num(e.meals)/3<num(e.water)?"Travailler en priorité la conformité des repas.":"Travailler en priorité l'hydratation."};
 return {domain:mode==="priorite"?"priorité":"organisation",confidence:confidence,text:"Pas d'urgence démontrée. Les cours restent libres et ne subissent aucune pénalité pour une pause."}};
function validate(e){var errors=[];if(!e||!/^\d{4}-\d{2}-\d{2}$/.test(e.date||""))errors.push("date invalide");["pages","sportMinutes","mathsMinutes","electronicsMinutes","programmingMinutes","meals","water","groceries","fuel","pleasure","other","jarvisMinutes"].forEach(function(k){if(present(e[k])&&(!isFinite(Number(e[k]))||Number(e[k])<0))errors.push(k+" invalide")});if(present(e.meals)&&(Number(e.meals)>3||Math.floor(Number(e.meals))!==Number(e.meals)))errors.push("repas hors intervalle 0–3");return errors}
var api={settings:SETTINGS,modules:MODULES,empty:empty,now:dateNow,level:threshold,nutrition:nutrition,course:course,learningSnapshot:learningSnapshot,jarvis:jarvis,jarvisSnapshot:jarvisSnapshot,finance:finance,progress:progress,advice:advice,validate:validate};
if(typeof module!=="undefined"&&module.exports)module.exports=api;root.PlayerCore31=api;
})(typeof window!=="undefined"?window:typeof global!=="undefined"?global:this);
