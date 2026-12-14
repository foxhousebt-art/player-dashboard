/* Build private Apps Script HTML from the same three renderers. No personal data. */
function build(read){
 var ui=read("v31/ui.js");
 ["avatar","reading","sport"].forEach(function(name){var path="v31/assets/"+name+".svg",uri="data:image/svg+xml,"+encodeURIComponent(read(path)).replace(/'/g,"%27");ui=ui.split(path).join(uri)});
 var scripts=[read("v31/compat.js"),read("v31/core.js"),read("v31/sync.js"),read("v31/storage.js"),ui,read("v31/sync-browser.js")];
 scripts.forEach(function(s){if(/<\/script/i.test(s)||/<\?/.test(s))throw Error("Unexpected HTML delimiter")});
 var css=read("v31/ui.css")+"\n"+read("v31/ps4_safe.css");
 if(/<\/style/i.test(css)||/<\?/.test(css))throw Error("Unexpected CSS delimiter");
 return '<!doctype html>\n<html lang="fr"><head><base target="_top"><meta charset="utf-8"><style>'+css+'\n#player-sync-bar{padding:10px;display:block;font:14px Arial,sans-serif;background:#effcff;border-bottom:1px solid #00aabb}#player-sync-refresh{margin-right:12px;padding:8px}#player-sync-status{overflow-wrap:break-word}</style></head><body data-view="<?= view ?>"><div id="player-sync-bar"><button type="button" id="player-sync-refresh">Actualiser les progressions</button><span id="player-sync-status" role="status" aria-live="polite">Initialisation privée</span></div><main id="player-app"></main>'+scripts.map(function(s){return "<script>\n"+s+"\n</script>"}).join("\n")+'</body></html>\n';
}
if(typeof module==="object"&&module.exports){module.exports=build;if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=path.resolve(__dirname,"../..");const page=build(p=>fs.readFileSync(path.join(root,p),"utf8"));const file=path.join(root,"v31/apps-script/Page.html");if(process.argv.includes("--check")){if(fs.readFileSync(file,"utf8")!==page)throw Error("Page.html is stale")}else fs.writeFileSync(file,page)}}
