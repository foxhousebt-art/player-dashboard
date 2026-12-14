/* Synthetic fixtures only, no personal data. */
const assert=require("node:assert/strict"),Core=require("../core.js"),Sync=require("../sync.js");
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const tables={};Object.keys(Sync.HEAD).forEach(k=>tables[k]=[Sync.HEAD[k].split(" ")]);
 const add=(k,...r)=>tables[k].push(r);
 [["maths","1.1",109,566],["electronics","1.2",60,335],["programming","1.2",89,596]].forEach(([k,v,n,w])=>{
  for(let i=0;i<n;i++)add("LearningCatalog",k+i,k,"M",k+i,"chapter","Chapter "+i,i===0?w-n+1:1,JSON.stringify(i===0?[]:[k+(i-1)]),v,true);
  add("SettingsV3","curriculumManifest."+k,JSON.stringify({status:"validated",version:v,chapterCount:n,totalWeight:w,weightedItemType:"chapter"}),"json",null)
 });
 tables.SettingsV3.splice(2,0,[]);
 const counts=[19,28,11,12,17,10,20],weights=[34,53,13,18,25,16,24];
 const mods=Core.modules.map(([id,label,w],i)=>{const ids=[];add("JarvisModules",id,label,w);for(let n=0;n<counts[i];n++){const task=id+n;ids.push(task);add("JarvisTasks",task,id,"Task",n===0?weights[i]-counts[i]+1:1,"planned",null,null,null)}return {moduleId:id,moduleWeight:w,taskCount:counts[i],totalTaskWeight:weights[i],taskIds:ids}});
 add("SettingsV3","jarvisManifest",JSON.stringify({status:"validated",version:"1.2",taskCount:117,modules:mods}),"json",null);
 add("SettingsV3","jarvisEvents","[]","json",null);
 add("SyncEvents","test","connectivity_test","sandbox","test","{}","2026-12-14",null,"TEST_ONLY",null);
 return {schema:"player-sync/1",environment:"development",spreadsheetId:Sync.ID,title:Sync.TITLE,readAt:"2026-12-14T11:00:00.000Z",tables}
}
module.exports=fixture;
const snap=fixture(),state=Core.empty();state.entries["2026-12-14"]={date:"2026-12-14",pages:15};state.financeMovements=[{transactionId:"local",amount:10}];
const result=Sync.apply(state,snap);assert.deepEqual(result.entries,state.entries);assert.deepEqual(result.financeMovements,state.financeMovements);assert.equal(Core.progress(result,"2026-12-14").total,15);assert.equal(Core.course("maths",result).percent,0);assert.equal(Core.jarvis(result).percent,0);assert.deepEqual(Sync.apply(result,snap),result);
function rejects(change,base=state){let s=clone(snap);change(s);assert.throws(()=>Sync.apply(base,s))}
rejects(s=>s.spreadsheetId="production");rejects(s=>s.title="wrong");rejects(s=>s.schema="unknown");
rejects(s=>s.tables.LearningCatalog.pop());rejects(s=>s.tables.LearningCatalog.push(s.tables.LearningCatalog[1]));
rejects(s=>s.tables.SettingsV3.push([null,"value"]));rejects(s=>s.tables.SettingsV3.push(s.tables.SettingsV3[1]));
rejects(s=>s.tables.JarvisTasks.pop());rejects(s=>s.tables.JarvisModules[1][2]=30);
rejects(s=>s.tables.SyncEvents.push(s.tables.SyncEvents[1]));rejects(s=>s.tables.SyncEvents[1][7]="FAILED");
rejects(s=>s.tables.SyncEvents[1][7]="PROCESSED");rejects(s=>s.tables.LearningProgress.push(["PPL-"+"a".repeat(64),"maths0","maths","validated",null,null,"teacher_validation",null,null]));
rejects(s=>s.readAt="2026-12-13T11:00:00.000Z",result);
const validated=clone(snap),id="PPL-"+"a".repeat(64);validated.tables.LearningProgress.push([id,"maths0","maths","validated",null,"2026-12-14","teacher_validation",null,"2026-12-14"]);
const payload={domain:"maths",objectId:"maths0",status:"validated",source:"teacher_validation",evidenceRef:"synthetic",validatedAt:"2026-12-14"};
validated.tables.SyncEvents.push([id,"ppl_progress","maths0","PPL-1.0",JSON.stringify(payload),"2026-12-14","2026-12-14","PROCESSED",null]);const withEvent=Sync.apply(result,validated);assert.ok(Core.course("maths",withEvent).percent>0);assert.equal(Core.progress(withEvent,"2026-12-14").total,15);assert.deepEqual(Sync.apply(withEvent,validated),withEvent);assert.throws(()=>Sync.apply(withEvent,snap),/Conflit/);
const conflict=clone(validated);conflict.tables.LearningProgress[1][5]="2026-12-13";assert.throws(()=>Sync.apply(withEvent,conflict));
const jar=clone(validated),jid="PPL-"+"b".repeat(64),task=jar.tables.JarvisTasks[1],proof={eventId:jid,taskId:task[0],moduleId:task[1],previousStatus:"planned",status:"validated",source:"jes_verified",date:"2026-12-14",validatedAt:"2026-12-14",testedVersion:"synthetic",evidenceIds:["proof"],durationMinutes:null,xp:null};task[4]="validated";task[5]=proof.validatedAt;task[6]=proof.source;jar.tables.SettingsV3.find(r=>r[0]==="jarvisEvents")[1]=JSON.stringify([proof]);jar.tables.SyncEvents.push([jid,"ppl_progress",task[0],"PPL-1.0",JSON.stringify({domain:"jarvis",objectId:task[0],status:"validated",source:proof.source,evidenceRef:"synthetic",expectedStatus:"planned",testedVersion:proof.testedVersion,evidenceIds:proof.evidenceIds,validatedAt:proof.validatedAt}),null,null,"PROCESSED",null]);const jres=Sync.apply(withEvent,jar);assert.ok(Core.jarvis(jres).percent>0);assert.deepEqual(Sync.apply(jres,jar),jres);const missing=clone(jar);missing.tables.SettingsV3.find(r=>r[0]==="jarvisEvents")[1]="[]";assert.throws(()=>Sync.apply(withEvent,missing));
const localConflict=clone(state);localConflict.learningProgress=[{eventId:"local-only"}];assert.throws(()=>Sync.apply(localConflict,snap),/Conflit/);
console.log("PASS sync: approved manifests, atomic candidate, local state preserved, append-only conflict checks, PPL projection, no invented XP");
