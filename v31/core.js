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
function course(subject,s){var catalog=(s.learningCatalog||[]).filter(function(x){return x.subject===subject&&x.enabled!==false}),last={},total=0,completed=0,next=null;
 uniqueRows(s.learningProgress||[],"eventId").forEach(function(e){if(e.catalogId)last[e.catalogId]=e.status});
 catalog.forEach(function(u){var w=Math.max(0,num(u.weight));total+=w;if(last[u.catalogId]==="validated")completed+=w;else if(!next)next=u.title});
 var manifest=(s.curriculumManifests||{})[subject],complete=!!(manifest&&manifest.status==="validated"&&catalog.length&&manifest.version===catalog[0].catalogVersion&&catalog.every(function(u){return u.catalogVersion===manifest.version})&&(!present(manifest.totalWeight)||Number(manifest.totalWeight)===total));return {known:complete,percent:complete&&total>0?Math.round(completed/total*1000)/10:null,next:next,total:total,completed:completed}};
function jarvis(s){var tasks=uniqueRows(s.jarvisTasks||[],"taskId"),results=[],known=true,weighted=0;
 MODULES.forEach(function(m){var set=tasks.filter(function(t){return t.moduleId===m[0]}),total=0,done=0;set.forEach(function(t){var w=Math.max(0,num(t.weight));total+=w;if(t.status==="validated")done+=w});var p=total>0?100*done/total:null;if(p===null)known=false;else weighted+=p*m[2]/100;results.push({id:m[0],label:m[1],percent:p,weight:m[2]})});
 known=known&&s.jarvisManifestValidated===true;return {known:known,percent:known?Math.round(weighted*10)/10:null,modules:results}};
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
var api={settings:SETTINGS,modules:MODULES,empty:empty,now:dateNow,level:threshold,nutrition:nutrition,course:course,jarvis:jarvis,finance:finance,progress:progress,advice:advice,validate:validate};
if(typeof module!=="undefined"&&module.exports)module.exports=api;root.PlayerCore31=api;
})(typeof window!=="undefined"?window:typeof global!=="undefined"?global:this);
