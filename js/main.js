// main.js — Démarrage : chargement des questions puis premier affichage

async function start(){
  try{const r=await fetch("data/questions.json");DATA=await r.json();$("loading").hidden=true}
  catch(err){$("loading").textContent="Impossible de charger les questions. Recharge la page.";return}
  const salle=new URLSearchParams(location.search).get("salle");
  if(salle&&/^[A-Za-z0-9]{4,8}$/.test(salle)){ON.joinCode=salle.toUpperCase();ON.view={scr:"join"};S.scr="online"}
  else if(S.scr==="online")S.scr="modes";
  draw();startT();
}
start();
