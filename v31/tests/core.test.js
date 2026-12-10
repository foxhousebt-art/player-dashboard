/* node v31/tests/core.test.js — assertions for V3.1 core.
   Explicitly run before shipping; presence on GitHub alone is NOT a passed test. */
const assert=require("node:assert/strict");
const Core=require("../core.js");
const day="2026-12-10";
const state=Core.empty();
assert.equal(Core.level(0).level,1);
assert.equal(Core.level(120).level,2);
assert.equal(Core.level(60390).level,100);
assert.equal(Core.nutrition({meals:3,water:1}),100);
assert.equal(Core.nutrition({meals:2,water:.8}),71);
assert.equal(Core.nutrition({meals:null,water:1}),null);
assert.equal(Core.finance(state,day).variableCeiling,880);
assert.equal(Core.finance(state,day).actualChecking,null);
assert.equal(Core.course("programming",state).percent,null);
state.entries[day]={date:day,pages:15,sport:true,mathsMinutes:29,electronicsMinutes:30,programmingMinutes:60,meals:3,water:1,groceries:25,pleasure:12};
const p=Core.progress(state,day);
assert.equal(p.xp.reading,15);
assert.equal(p.xp.sport,40);
assert.equal(p.xp.maths,0);
assert.equal(p.xp.electronics,20);
assert.equal(p.xp.programming,40);
assert.equal(Core.finance(state,day).spent,37);
state.learningCatalog=[{catalogId:"P1",subject:"programming",title:"Python",weight:5,catalogVersion:"1"},{catalogId:"P2",subject:"programming",title:"Projet",weight:95,catalogVersion:"1"}];
state.learningProgress=[{eventId:"E1",catalogId:"P1",status:"validated"},{eventId:"E1",catalogId:"P1",status:"validated"}];
assert.equal(Core.course("programming",state).percent,null); // partial or unverified curricula must not show a percentage
state.curriculumManifests.programming={status:"validated",version:"1",totalWeight:100};
assert.equal(Core.course("programming",state).percent,5);
assert.ok(!/retard|obligation quotidienne/i.test(Core.advice(state,day,"methode").text));
assert.equal(Core.validate({date:day,meals:4}).length>0,true);
assert.equal(Core.validate({date:day,groceries:-1}).length>0,true);
assert.equal(Core.validate({date:day}).length,0);
state.financeMovements=[{transactionId:"A",date:day,kind:"insurance_deposit",amount:701},{transactionId:"C",date:day,kind:"checking_balance",amount:351}];
assert.equal(Core.finance(state,day).insuranceBonusReached,true);
assert.equal(Core.finance(state,day).checkingBonusReached,true);
assert.equal(Core.jarvis(state).known,false);
console.log("PASS V3.1 core: finance, nutrition, XP, curricular progress, unique events, JARVIS and date validation");