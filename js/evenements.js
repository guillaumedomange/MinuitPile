// evenements.js — Clics, clavier et boutons

/* ---------- événements ---------- */
$("plist").addEventListener("input",e=>{const i=e.target.dataset.i;if(i!=null){S.players[+i]=e.target.value;LS.set("dq-players",S.players)}});
$("plist").addEventListener("click",e=>{const {x,look:k}=e.target.closest("button")?.dataset||{};
  if(x!=null){S.players.splice(+x,1);S.looks.splice(+x,1);LS.set("dq-players",S.players);saveLooks();drawHello()}
  if(k!=null)openLook(P()[k].trim(),look(+k),P().map((_,i)=>look(i)).filter((_,i)=>i!==+k),l=>{S.looks[k]=l;saveLooks();drawHello();$("plist").querySelector(`[data-look="${k}"]`).focus()})});
$("addp").addEventListener("click",()=>{if(P().length<10){S.players.push("");drawHello();$("p"+(P().length-1)).focus()}});
$("hf").addEventListener("submit",e=>{e.preventDefault();const ps=P().map(n=>n.trim()).filter(Boolean);$("herr").hidden=!!ps.length;if(!ps.length)return;S.looks=P().map((_,i)=>look(i)).filter((_,i)=>P()[i].trim());saveLooks();S.players=ps;S.isc=null;LS.set("dq-players",ps);go("modes")});
$("chg").addEventListener("click",()=>go("hello"));
$("play").addEventListener("click",()=>go("hello"));
$("scbtn").addEventListener("click",()=>go("scores"));
document.querySelector(".modes").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;if(b.dataset.m==="dt"){dtSetup();go("dt");return}if(b.dataset.m==="im"){S.imp={ph:"setup",kind:S.imp?.kind||"films",hard:!!S.imp?.hard};if(!S.isc||S.isc.length!==P().length)S.isc=P().map(()=>0);go("imp");return}S.mode=b.dataset.m;go("menu")});
$("tomodes").addEventListener("click",()=>go("modes"));
$("lvls").addEventListener("click",e=>{const b=e.target.closest("button");if(b){S.lvl=+b.dataset.l;draw()}});
$("len").addEventListener("click",e=>{const b=e.target.closest("button");if(b){S.len=+b.dataset.n;draw()}});
$("cats").addEventListener("click",e=>{const b=e.target.closest("button");if(b){deal(b.dataset.c);draw();startT();scrollTo(0,0)}});
$("A").addEventListener("click",()=>select(1));
$("B").addEventListener("click",()=>select(2));
$("ans").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const v=b.dataset.v;select(v==="true"?true:v==="false"?false:+v)});
$("ok").addEventListener("click",()=>{if(ready())commit(S.sel)});
$("reset").addEventListener("click",()=>{S.sel=[];draw()});
$("next").addEventListener("click",next);
$("skip").addEventListener("click",skip);
$("end").addEventListener("click",()=>go("recap"));
$("tomenu").addEventListener("click",()=>go("menu"));
$("rmenu").addEventListener("click",()=>go("menu"));
$("again").addEventListener("click",()=>{deal(S.cat);draw();startT();scrollTo(0,0)});
addEventListener("keydown",e=>{
  if(S.scr!=="play"||e.target.tagName==="INPUT")return;
  if(e.key==="Enter"){if(S.shown)next();else if(ready())commit(S.sel);return}
  if(S.shown)return;
  const q=D()[S.order[K()]];
  if(S.mode==="tp"){if(e.key==="ArrowLeft")select(1);else if(e.key==="ArrowRight")select(2);return}
  const k="abcd1234".indexOf(e.key.toLowerCase());if(k<0)return;
  if(q.t==="vf"){if(k%4<2)select(k%4===0)}else select(S.opts[K()][k%4]);
});
{const old=LS.get("dq-mute",false);musOff=LS.get("dq-mus-off",old);sfxOff=LS.get("dq-sfx-off",old)}drawSnd();
$("mus").addEventListener("click",e=>{e.stopPropagation();musOff=!musOff;LS.set("dq-mus-off",musOff);drawSnd();music()});
$("sfx").addEventListener("click",e=>{e.stopPropagation();sfxOff=!sfxOff;LS.set("dq-sfx-off",sfxOff);drawSnd();if(!sfxOff)play("good")});
addEventListener("pointerdown",music,true);addEventListener("keydown",music,true);
document.addEventListener("visibilitychange",music);
$("sky").innerHTML=Array.from({length:80},()=>`<i class="star" style="left:${Math.random()*100}%;top:${Math.random()*70}%;animation-delay:${Math.random()*3}s"></i>`).join("");
