// navigation.js — Bouton Retour et fenêtre de confirmation

/* ---------- bouton retour ---------- */
let confYes=null;
function ask(msg,yes){$("conft").textContent=msg;confYes=yes;$("conf").hidden=false;$("confn").focus()}
function closeAsk(){$("conf").hidden=true;confYes=null}
function back(){
  const sc=S.scr;
  if(sc==="online"){if(ON.role&&ON.view&&!["error","lost"].includes(ON.view.scr))return ask("Quitter la partie en ligne ?",onLeave);return onLeave()}
  if(sc==="hello"||sc==="scores")return go("splash");
  if(sc==="modes")return go("hello");
  if(sc==="menu"||sc==="recap")return go(sc==="menu"?"modes":"menu");
  if(sc==="play")return ask("Quitter la partie ?",()=>go("menu"));
  if(sc==="imp"){const I=S.imp;
    if(I.ph==="setup")return go("modes");
    if(I.ph==="end"){I.ph="setup";return draw()}
    return ask("Quitter la manche ?",()=>{I.ph="setup";draw();scrollTo(0,0)})}
  if(sc==="dt"){const T2=S.dt;
    if(T2.ph==="setup"){dtStop();return go("modes")}
    if(T2.ph==="end"||(T2.ph==="ready"&&T2.t===0&&T2.r===0)){T2.ph="setup";return draw()}
    return ask("Quitter la partie de Devine-tête ?",()=>{dtStop();T2.ph="setup";draw();scrollTo(0,0)})}
}
$("back").addEventListener("click",back);
$("confn").addEventListener("click",closeAsk);
$("confy").addEventListener("click",()=>{const f=confYes;closeAsk();f&&f()});
addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(LK)closeLook();else if(!$("conf").hidden)closeAsk();else if(S.scr!=="splash"&&!(e.target&&e.target.tagName==="INPUT"))back()});
