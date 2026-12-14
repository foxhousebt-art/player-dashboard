/* PLAYER V3.1 — stockage local isolé, sans endpoint cloud tant que non vérifié. */
(function(root){"use strict";
var KEY="PLAYER_V31_DEVELOPMENT_STATE",Core=root.PlayerCore31;
function state(){try{var x=JSON.parse(localStorage.getItem(KEY)||"null");return x&&typeof x==="object"?Object.assign(Core.empty(),x):Core.empty()}catch(e){return Core.empty()}}
function loadForSync(){var raw=localStorage.getItem(KEY);if(raw===null)return Core.empty();var x=JSON.parse(raw);if(!x||typeof x!=="object"||Array.isArray(x)||!x.entries||typeof x.entries!=="object"||Array.isArray(x.entries))throw Error("Cache local invalide : sauvegarder avant arbitrage");return Object.assign(Core.empty(),x)}
function applyCloudSnapshot(payload){if(!root.PlayerSync31)throw Error("Moteur SYNC absent");return save(root.PlayerSync31.apply(loadForSync(),payload))}
function save(s){localStorage.setItem(KEY,JSON.stringify(s));return s}
function saveDay(data){var errors=Core.validate(data);if(errors.length)throw Error(errors.join(", "));var s=state(),before=s.entries[data.date]||{};s.entries[data.date]=Object.assign({},before,data,{entryId:"day:"+data.date,updatedAt:new Date().toISOString()});return save(s)}
function deleteDay(date){var s=state();delete s.entries[date];return save(s)}
function upsert(collection,id,item){var s=state(),rows=s[collection]||[],index=-1;for(var i=0;i<rows.length;i++)if(rows[i][id]===item[id])index=i;if(!item[id])throw Error(id+" manquant");if(index<0)rows.push(item);else rows[index]=Object.assign({},rows[index],item);s[collection]=rows;return save(s)}
function applyLearningSnapshot(catalogRows,progressRows,settingsRows){return save(Core.learningSnapshot(state(),catalogRows,progressRows,settingsRows))}
function addLesson(x){return upsert("learningProgress","eventId",x)}
function applyJarvisSnapshot(taskRows,manifest,events){return save(Core.jarvisSnapshot(state(),taskRows,manifest,events))}
function addMovement(x){return upsert("financeMovements","transactionId",x)}
function addFeedback(x){return upsert("adviceFeedback","adviceId",x)}
root.PlayerStore31={key:KEY,load:state,loadForSync:loadForSync,applyCloudSnapshot:applyCloudSnapshot,save:save,saveDay:saveDay,deleteDay:deleteDay,applyLearningSnapshot:applyLearningSnapshot,addLesson:addLesson,applyJarvisSnapshot:applyJarvisSnapshot,addMovement:addMovement,addFeedback:addFeedback,isCloudConnected:function(){return false}};
})(window);