/* Hosted only: no bearer tokens, no remote writes, no form replacement while editing. */
(function(root){"use strict";
 var button=document.getElementById("player-sync-refresh"),label=document.getElementById("player-sync-status"),bar=document.getElementById("player-sync-bar");
 if(!button||!label||!bar)return;
 var store=root.PlayerStore31,dirty=false,busy=false,sequence=0,timeout=null;
 function cached(){try{var s=store.loadForSync();return s.syncMeta?" · dernière lecture : "+s.syncMeta.readAt:" · aucune copie vérifiée"}catch(e){return " · stockage inaccessible"}}
 function status(msg){label.textContent=msg+cached()}
 function bridge(){return root.google&&root.google.script&&root.google.script.run}
 function finish(token,msg){if(token!==sequence||!busy)return false;root.clearTimeout(timeout);busy=false;button.disabled=false;status(msg);return true}
 function refresh(){
  if(busy||dirty)return;
  if(!bridge()){status("Mode local — passerelle Google absente");return}
  busy=true;button.disabled=true;var token=++sequence;status("Lecture distante en cours");
  timeout=root.setTimeout(function(){if(token===sequence){finish(token,"Lecture non confirmée — copie locale");sequence++}},30000);
  try{bridge().withFailureHandler(function(){finish(token,"Lecture refusée ou indisponible — copie locale")}).withSuccessHandler(function(payload){
   if(token!==sequence||!busy)return;
   if(dirty){finish(token,"Saisie en cours — actualisation reportée");return}
   try{store.applyCloudSnapshot(payload);root.PlayerUI31.render();finish(token,"Progressions distantes vérifiées")}catch(e){finish(token,"Synchronisation bloquée — vérification locale requise")}
  }).getPlayerSnapshot()}catch(e){finish(token,"Passerelle indisponible — copie locale")}
 }
 root.PlayerSyncBrowser31={formRendered:function(){dirty=false},refresh:refresh};
 document.addEventListener("input",function(e){if(e.target&&e.target.form)dirty=true},true);
 document.addEventListener("change",function(e){if(e.target&&e.target.form)dirty=true},true);
 button.onclick=function(){if(dirty){status("Enregistre ou annule ta saisie avant d’actualiser");return}refresh()};
 status("Lecture privée — initialisation");refresh();
 root.setInterval(function(){if(!document.hidden&&!dirty&&!busy)refresh()},120000);
})(window);
