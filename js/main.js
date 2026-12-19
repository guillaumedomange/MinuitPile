// main.js — Démarrage : chargement des questions puis premier affichage

async function start(){
  try{const r=await fetch("data/questions.json");DATA=await r.json();$("loading").hidden=true}
  catch(err){$("loading").textContent="Impossible de charger les questions. Recharge la page.";return}
  draw();startT();
}
start();
