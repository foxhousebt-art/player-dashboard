/* Private development gateway. No write methods. */
var PLAYER_ID_="1fAZ5vRVl7Kp8EcJResyie4KfhYz8NvlWhFoTgKSKHLI";
var PLAYER_TITLE_="PLAYER V3.1 — DEVELOPPEMENT ISOLE — 2026-12-07";
var PLAYER_TABLES_=[["LearningCatalog",3101003,10],["LearningProgress",3101004,9],["SettingsV3",3101002,4],["JarvisTasks",3101005,8],["JarvisModules",3101009,3],["SyncEvents",3101008,9]];
function ownerOnly_(){
 var owner=String(PropertiesService.getScriptProperties().getProperty("PLAYER_OWNER_EMAIL")||"").trim().toLowerCase();
 var active=String(Session.getActiveUser().getEmail()||"").trim().toLowerCase();
 var effective=String(Session.getEffectiveUser().getEmail()||"").trim().toLowerCase();
 if(!owner||!active||active!==owner||effective!==owner)throw new Error("Accès PLAYER refusé.");
}
function doGet(e){
 ownerOnly_();var view=e&&e.parameter&&e.parameter.view||"desktop";
 if(["desktop","mobile","ps4"].indexOf(view)<0)throw new Error("Vue inconnue.");
 var page=HtmlService.createTemplateFromFile("Page");page.view=view;
 return page.evaluate().setTitle("PLAYER V3.1 — développement privé").addMetaTag("viewport","width=device-width, initial-scale=1");
}
function readOnce_(){
 var meta=Sheets.Spreadsheets.get(PLAYER_ID_,{fields:"spreadsheetId,properties(title,timeZone),sheets(properties(sheetId,title,gridProperties(rowCount,columnCount)))"});
 if(meta.spreadsheetId!==PLAYER_ID_||meta.properties.title!==PLAYER_TITLE_||meta.properties.timeZone!=="Europe/Paris")throw new Error("Destination non conforme.");
 var ranges=PLAYER_TABLES_.map(function(t){
  var hits=meta.sheets.filter(function(s){return s.properties.title===t[0]&&s.properties.sheetId===t[1]});
  if(hits.length!==1)throw new Error("Table non conforme.");
  var grid=hits[0].properties.gridProperties;
  if(!grid||grid.rowCount<1||grid.rowCount>10000||grid.columnCount<t[2])throw new Error("Taille de grille non autorisée.");
  return t[0]+"!A1:"+String.fromCharCode(64+t[2])+grid.rowCount;
 });
 var result=Sheets.Spreadsheets.Values.batchGet(PLAYER_ID_,{ranges:ranges,majorDimension:"ROWS",valueRenderOption:"UNFORMATTED_VALUE",dateTimeRenderOption:"FORMATTED_STRING"});
 if(result.spreadsheetId!==PLAYER_ID_||!result.valueRanges||result.valueRanges.length!==PLAYER_TABLES_.length)throw new Error("Lecture incomplète.");
 var tables={};
 PLAYER_TABLES_.forEach(function(t,i){var r=result.valueRanges[i];if(!r||String(r.range).split("!")[0].replace(/^'|'$/g,"")!==t[0]||!Array.isArray(r.values)||!r.values.length)throw new Error("Table manquante.");tables[t[0]]=r.values;});
 return tables;
}
function getPlayerSnapshot(){
 ownerOnly_();
 var a=readOnce_(),b=readOnce_();
 if(JSON.stringify(a)!==JSON.stringify(b))throw new Error("Données en cours de modification : actualiser plus tard.");
 // Keep physical rows and transmit only approved manifest values.
 b.SettingsV3=b.SettingsV3.map(function(r,i){if(!i||!r.length||!r[0]||["curriculumManifest.maths","curriculumManifest.electronics","curriculumManifest.programming","jarvisManifest","jarvisEvents"].indexOf(r[0])>=0)return r;return [r[0],null,r[2]||null,null]});
 return {schema:"player-sync/1",environment:"development",spreadsheetId:PLAYER_ID_,title:PLAYER_TITLE_,readAt:new Date().toISOString(),tables:b};
}
