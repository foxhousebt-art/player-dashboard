/* PLAYER SYNC 1.0 — authoritative read-only curriculum/JES import. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory(require("./core.js"));else root.PlayerSync31=factory(root.PlayerCore31)})(this,function(Core){"use strict";
var ID="1fAZ5vRVl7Kp8EcJResyie4KfhYz8NvlWhFoTgKSKHLI",TITLE="PLAYER V3.1 — DEVELOPPEMENT ISOLE — 2026-12-07";
var HEAD={LearningCatalog:"catalogId subject moduleId chapterId itemType title weight prerequisiteIds catalogVersion enabled",LearningProgress:"eventId catalogId subject status mastery validatedAt source durationMinutes updatedAt",SettingsV3:"key value type updatedAt",JarvisTasks:"taskId moduleId title weight status validatedAt source updatedAt",JarvisModules:"moduleId label moduleWeight",SyncEvents:"eventId eventType objectId source payloadJson createdAt processedAt status error"};
var COURSES={maths:["1.1",109,566],electronics:["1.2",60,335],programming:["1.2",89,596]};
function need(ok,msg){if(!ok)throw Error(msg)}
function emptyCell(v){return v===null||typeof v==="undefined"||v===""}
function canon(v){if(v===null||typeof v!=="object")return JSON.stringify(v);if(Array.isArray(v))return "["+v.map(canon).join(",")+"]";return "{"+Object.keys(v).sort().map(function(k){return JSON.stringify(k)+":"+canon(v[k])}).join(",")+"}"}
function same(a,b){return canon(a)===canon(b)}
function prefix(a,b,label){need(Array.isArray(a)&&Array.isArray(b)&&a.length<=b.length&&a.every(function(x,i){return same(x,b[i])}),"Conflit historique : "+label)}
function table(name,rows){var h=HEAD[name].split(" "),seen=Object.create(null);need(Array.isArray(rows)&&same(rows[0],h)&&rows.length<=10000,"Table invalide : "+name);return rows.slice(1).map(function(row){need(Array.isArray(row)&&row.length<=h.length,"Ligne invalide : "+name);var r=h.map(function(k,i){var v=row[i];need(emptyCell(v)||typeof v==="string"||typeof v==="boolean"||(typeof v==="number"&&isFinite(v)),"Cellule invalide : "+name);return emptyCell(v)?null:v});if(name==="SettingsV3"&&r.every(emptyCell))return r;need(typeof r[0]==="string"&&r[0].trim()===r[0]&&r[0]&&!seen[r[0]],"Clé absente ou doublon : "+name);seen[r[0]]=true;return r})}
function decode(s){need(s&&s.schema==="player-sync/1"&&s.environment==="development"&&s.spreadsheetId===ID&&s.title===TITLE&&typeof s.readAt==="string"&&!isNaN(Date.parse(s.readAt)),"Source ou version non autorisée");need(s.tables&&typeof s.tables==="object","Tables absentes");var t={};Object.keys(HEAD).forEach(function(k){t[k]=[HEAD[k].split(" ")].concat(table(k,s.tables[k]))});return t}
function apply(state,snapshot){var t=decode(snapshot),settings=Object.create(null);
 t.SettingsV3.slice(1).forEach(function(r){if(r[0]!==null)settings[r[0]]=r});
 function manifest(k){var r=settings[k];need(r&&r[2]==="json"&&typeof r[1]==="string","Manifeste absent : "+k);return JSON.parse(r[1])}
 Object.keys(COURSES).forEach(function(k){var x=COURSES[k],m=manifest("curriculumManifest."+k),rows=t.LearningCatalog.slice(1).filter(function(r){return r[1]===k});need(m&&m.status==="validated"&&m.version===x[0]&&m.chapterCount===x[1]&&m.totalWeight===x[2]&&m.weightedItemType==="chapter"&&rows.length===x[1]&&rows.every(function(r){return r[4]==="chapter"&&r[8]===x[0]&&r[9]===true&&typeof r[6]==="number"&&r[6]>0})&&rows.reduce(function(n,r){return n+r[6]},0)===x[2],"Référentiel non conforme : "+k)});
 need(t.LearningCatalog.length===259,"Catalogue hors périmètre");
 var jm=manifest("jarvisManifest"),je=manifest("jarvisEvents");need(jm&&jm.status==="validated"&&jm.version==="1.2"&&jm.taskCount===117&&t.JarvisTasks.length===118&&t.JarvisTasks.slice(1).every(function(r){return typeof r[3]==="number"&&r[3]>0})&&t.JarvisTasks.slice(1).reduce(function(n,r){return n+r[3]},0)===183,"Inventaire JARVIS non conforme");
 need(t.JarvisModules.length===8&&Core.modules.every(function(m){return t.JarvisModules.slice(1).some(function(r){return r[0]===m[0]&&r[2]===m[2]})}),"Pondérations JARVIS non conformes");
 var next=Core.learningSnapshot(state,t.LearningCatalog,t.LearningProgress,t.SettingsV3);next=Core.jarvisSnapshot(next,t.JarvisTasks,jm,je);
 Object.keys(COURSES).forEach(function(k){need(Core.course(k,next).known,"Progression inconnue : "+k)});need(Core.jarvis(next).known,"JARVIS inconnu");
 var le=Object.create(null),jv=Object.create(null),journal=Object.create(null),latest=Object.create(null);
 next.learningProgress.forEach(function(e){le[e.eventId]=e});
 next.jarvisEvents.forEach(function(e){need(!le[e.eventId],"Identifiant partagé entre domaines");jv[e.eventId]=e;latest[e.taskId]=e});
 next.jarvisTasks.forEach(function(task){need(!latest[task.taskId]||latest[task.taskId].status===task.status,"Projection JARVIS incohérente")});
 t.SyncEvents.slice(1).forEach(function(r){journal[r[0]]=r;need(r[7]==="TEST_ONLY"||r[7]==="PROCESSED","Journal non résolu");if(r[7]==="TEST_ONLY"){need(!le[r[0]]&&!jv[r[0]],"Test projeté dans les acquis");return}
 need(r[1]==="ppl_progress"&&/^PPL-[a-f0-9]{64}$/.test(r[0])&&typeof r[4]==="string","Événement traité invalide");var p=JSON.parse(r[4]),e=p.domain==="jarvis"?jv[r[0]]:le[r[0]];need(e&&p.objectId===r[2]&&p.status===e.status&&p.source===e.source&&typeof p.evidenceRef==="string"&&p.evidenceRef.length>0,"Projection absente ou contradictoire");if(p.domain==="jarvis"){need(e.taskId===p.objectId&&e.previousStatus===p.expectedStatus&&same(e.evidenceIds,p.evidenceIds||[])&&e.testedVersion===p.testedVersion&&e.validatedAt===(p.status==="validated"?p.validatedAt:null)&&e.xp===null&&e.durationMinutes===null,"Projection JES contradictoire");if(e.status==="validated")need(e.source==="jes_verified"&&e.testedVersion&&e.validatedAt&&e.evidenceIds.length,"Preuve JES absente")}else{need(COURSES[p.domain]&&e.subject===p.domain&&e.catalogId===p.objectId&&e.validatedAt===(p.status==="validated"?p.validatedAt:null)&&e.durationMinutes===null,"Projection pédagogique contradictoire")}});
 Object.keys(le).concat(Object.keys(jv)).forEach(function(id){if(/^PPL-[a-f0-9]{64}$/.test(id))need(journal[id]&&journal[id][7]==="PROCESSED","Événement orphelin : "+id)});
 if(state.learningCatalog&&state.learningCatalog.length)need(same(state.learningCatalog,next.learningCatalog),"Conflit catalogue local : arbitrage requis");
 prefix(state.learningProgress||[],next.learningProgress,"cours");prefix(state.jarvisEvents||[],next.jarvisEvents,"JARVIS");
 if(state.jarvisTasks&&state.jarvisTasks.length){need(state.jarvisTasks.length===next.jarvisTasks.length&&state.jarvisTasks.every(function(a,i){var b=next.jarvisTasks[i];return a.taskId===b.taskId&&a.moduleId===b.moduleId&&a.title===b.title&&a.weight===b.weight}),"Conflit inventaire JARVIS")}
 if(state.syncMeta){need(state.syncMeta.schema==="player-sync/1"&&state.syncMeta.spreadsheetId===ID&&Date.parse(snapshot.readAt)>=Date.parse(state.syncMeta.readAt),"Copie distante obsolète ou source différente");prefix(state.syncMeta.journal||[],t.SyncEvents.slice(1),"journal")}
 next.syncMeta={schema:"player-sync/1",spreadsheetId:ID,readAt:snapshot.readAt,journal:t.SyncEvents.slice(1)};return next;
}
return {apply:apply,ID:ID,TITLE:TITLE,HEAD:HEAD};
});
