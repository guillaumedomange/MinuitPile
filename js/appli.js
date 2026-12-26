// appli.js — Appli installable (PWA) : bouton Installer et mode hors connexion

/* ---------- appli installable (PWA) ---------- */
let instEvt=null;
const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();instEvt=e;$("install").hidden=standalone()});
addEventListener("appinstalled",()=>{instEvt=null;$("install").hidden=true});
$("install").addEventListener("click",async()=>{if(!instEvt)return;instEvt.prompt();try{await instEvt.userChoice}catch(e){}instEvt=null;$("install").hidden=true});
{const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);$("ioshint").hidden=!(ios&&!standalone())}
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){
  const sw=navigator.serviceWorker;let deja=!!sw.controller,attente=null;
  sw.register("sw.js").then(r=>document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})})).catch(()=>{});
  /* nouvelle version prête : on recharge, mais seulement sur l'accueil pour ne jamais couper une partie */
  const maj=()=>{if(S.scr==="splash"){clearInterval(attente);location.reload()}};
  sw.addEventListener("controllerchange",()=>{if(!deja){deja=true;return}if(!attente){attente=setInterval(maj,1000);maj()}});
}
