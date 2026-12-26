// devine-tete.js — Jeu Devine-tête (équipes, inclinaison du téléphone)

/* ---------- devine-tête ---------- */
let dtTick=null,mot=null,armed=true,calib=null,hasMotion=false,dtLast=0,dtShown=0,sm=null,beyond=0,calS=[];
function dtTeams(){const ps=shuffle(P().map((_,i)=>i)),t=[];for(let k=0;k+1<ps.length;k+=2)t.push([ps[k],ps[k+1]]);if(ps.length%2)t.length?t[t.length-1].push(ps[ps.length-1]):t.push([ps[0]]);return t}
function dtSetup(){const o=S.dt||{};S.dt={ph:"setup",inv:o.inv??LS.get("dq-dt-inv",false),kind:o.kind||"mix",dur:o.dur||60,laps:o.laps||2,teams:(o.teams&&o.teams.flat().length===P().length&&Math.max(...o.teams.flat())<P().length)?o.teams:dtTeams()}}
function dtWords(){const D2=DATA.dt,w=S.dt.kind==="films"?D2.films:S.dt.kind==="persos"?D2.persos:D2.films.concat(D2.persos);return fresh("dt",w.map((_,i)=>i),i=>hid(w[i])).reverse().map(i=>w[i])}
function dtTurn(){const T2=S.dt,team=T2.teams[T2.t];const g=team[T2.r%team.length];return{team,g,others:team.filter(x=>x!==g)}}
function dtNextWord(){const T2=S.dt;if(!T2.pool.length)T2.pool=dtWords();T2.word=T2.pool.pop();dtShown=performance.now();markSeen("dt",[T2.word],w=>hid(w))}
function dtStop(){clearInterval(dtTick);dtTick=null;$("dt").classList.remove("full","ok","ko")}
function dtCount(){
  const T2=S.dt;T2.ph="count";T2.cd=3;draw();
  clearInterval(dtTick);dtTick=setInterval(()=>{T2.cd--;if(T2.cd<=0){clearInterval(dtTick);dtPlay()}else draw()},1000);
}
function dtPlay(){
  const T2=S.dt;T2.ph="play";T2.left=T2.dur;T2.found=[];T2.passed=[];dtNextWord();calib=null;calS=[];sm=null;armed=true;beyond=0;dtLast=0;draw();
  dtTick=setInterval(()=>{T2.left--;if(T2.left<=0){dtEndTurn()}else{const b=document.querySelector(".dtbar i");if(b)b.style.width=(T2.left/T2.dur*100)+"%";const t=document.querySelector(".dtbar b");if(t)t.textContent=T2.left+" s"}},1000);
}
function dtAct(ok){
  const T2=S.dt,now=performance.now();if(T2.ph!=="play")return;
  /* anti double-déclenchement : un mot doit rester affiché un instant avant de compter */
  if(now-dtLast<900||now-dtShown<600)return;dtLast=now;
  (ok?T2.found:T2.passed).push(T2.word);play(ok?"good":"bad");
  const el=$("dt");el.classList.remove("ok","ko");void el.offsetWidth;el.classList.add(ok?"ok":"ko");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("ok","ko"),350);
  dtNextWord();draw();
}
function dtEndTurn(){
  const T2=S.dt;clearInterval(dtTick);dtTick=null;
  T2.sc[T2.t]+=T2.found.length;T2.ph="turnEnd";$("dt").classList.remove("full","ok","ko");draw();scrollTo(0,0);
}
function dtAdvance(){
  const T2=S.dt;T2.t++;if(T2.t>=T2.teams.length){T2.t=0;T2.r++}
  if(T2.r>=T2.laps){T2.ph="end";draw();setTimeout(()=>boom(true),300);return}
  T2.ph="ready";draw();scrollTo(0,0);
}
async function dtAskMotion(){
  try{if(typeof DeviceMotionEvent!=="undefined"&&typeof DeviceMotionEvent.requestPermission==="function")await DeviceMotionEvent.requestPermission()}catch(e){}
  if(!mot){mot=e=>{
    const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;hasMotion=true;
    if(S.scr!=="dt"||!S.dt||S.dt.ph!=="play")return;
    /* z > 0 : écran vers le ciel (norme web). Safari iOS donne le signe inverse. */
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    const sg=(ios?-1:1)*(S.dt.inv?-1:1);
    const n=Math.hypot(a.x,a.y,a.z)||1,v=sg*Math.asin(Math.max(-1,Math.min(1,a.z/n)))*57.3;
    sm=sm==null?v:sm*.7+v*.3; /* lissage : ignore les secousses */
    const now=performance.now();
    /* calibrage sur la position de départ (téléphone sur le front) */
    if(calib==null){calS.push(sm);if(calS.length>=8){const c=calS.slice().sort((x,y)=>x-y);calib=c[c.length>>1]}return}
    const dv=sm-calib;
    if(!armed){if(Math.abs(dv)<20){armed=true;beyond=0}return}
    const dir=dv<-35?1:dv>35?-1:0;
    if(!dir||now-dtLast<900||now-dtShown<600){beyond=0;return}
    /* l'inclinaison doit être tenue un court instant */
    if(!beyond){beyond=now;return}
    if(now-beyond>160){armed=false;beyond=0;dtAct(dir>0)}
  };addEventListener("devicemotion",mot)}
}
function drawDt(){
  show("dt");const T2=S.dt,b=$("dtb"),el=$("dt");
  el.classList.toggle("full",T2.ph==="count"||T2.ph==="play");
  const tn=k=>T2.teams[k].map(i=>`${ava(i)}${esc(P()[i])}`).join(" & ");
  const board=T2.sc?`<ol class="isc">${T2.teams.map((_,k)=>({k,s:T2.sc[k]})).sort((a,c)=>c.s-a.s).map(x=>`<li><span>Équipe ${x.k+1} · ${tn(x.k)}</span><span>${x.s}</span></li>`).join("")}</ol>`:"";
  if(T2.ph==="setup"){
    b.innerHTML=`<h2>Devine-tête</h2><p class="lead">Un joueur met le téléphone sur son front, à l'horizontale, écran vers les autres. Son partenaire lui fait deviner le mot affiché, sans le dire ni le mimer avec les lèvres. Un maximum de mots avant la fin du temps !</p>
<div class="howto"><div class="y"><span>⬇️</span>Penche la tête vers le bas : trouvé !</div><div class="n"><span>⬆️</span>Penche la tête vers le haut : je passe</div></div>
<h3 class="sec">Les équipes</h3><div class="teams">${T2.teams.map((t,k)=>`<div><small>Équipe ${k+1}</small>${tn(k)}</div>`).join("")}</div><div class="acts" style="margin-top:8px"><button data-a="shuf">Mélanger les équipes 🔀</button></div>
<div class="opts" style="margin-top:14px"><div><h3>Mots à deviner</h3><div class="seg" data-o="kind">${[["films","Films"],["persos","Personnages"],["mix","Mélange"]].map(([k,t])=>`<button data-v="${k}" class="${T2.kind===k?"on":""}">${t}</button>`).join("")}</div></div>
<div><h3>Temps par manche</h3><div class="seg" data-o="dur">${[45,60,90].map(n=>`<button data-v="${n}" class="${T2.dur===n?"on":""}">${n} s</button>`).join("")}</div></div>
<div><h3>Sens de l'inclinaison</h3><div class="seg" data-o="inv"><button data-v="0" class="${!T2.inv?"on":""}">Normal</button><button data-v="1" class="${T2.inv?"on":""}">Inversé<small>si haut et bas sont échangés sur ton téléphone</small></button></div></div>
<div><h3>Passages par équipe</h3><div class="seg" data-o="laps">${[2,4,6].map(n=>`<button data-v="${n}" class="${T2.laps===n?"on":""}">${n}</button>`).join("")}</div></div></div>
<div class="acts"><button class="main" data-a="start">Commencer ✦</button><button data-a="modes">← Changer de mode</button></div>`;
    return;
  }
  if(T2.ph==="ready"){
    const {g,others}=dtTurn();
    b.innerHTML=`<p class="lead">Passage ${T2.r+1} / ${T2.laps}</p><h2>Équipe ${T2.t+1}</h2><div class="role">${ava(g)}<b>${esc(P()[g])}</b> met le téléphone sur son front.<br>${others.map(i=>`${ava(i)}<b>${esc(P()[i])}</b>`).join(" & ")} fait deviner.</div>
<p class="lead">Tourne le téléphone à l'horizontale, écran vers ton équipe. ⬇️ vers le bas = trouvé · ⬆️ vers le haut = je passe. Les autres joueurs peuvent aussi toucher les boutons.</p>
<div class="acts"><button class="main" data-a="go">C'est parti ! (${T2.dur} s)</button></div>${board}`;
    return;
  }
  if(T2.ph==="count"){b.innerHTML=`<div class="dtw"><p class="lead">Téléphone sur le front !</p><div class="cd">${T2.cd}</div></div>`;return}
  if(T2.ph==="play"){
    b.innerHTML=`<div class="dtbar"><span>✓ ${T2.found.length}</span><div><i style="width:${T2.left/T2.dur*100}%"></i></div><b>${T2.left} s</b></div><div class="dtw"><div class="w">${esc(T2.word)}</div></div>${hasMotion&&!T2.btns?'<div class="acts" style="margin:0"><button data-a="btns" style="opacity:.75">Inclinaison active · afficher les boutons</button></div>':'<div class="zones"><button class="n" data-a="no">⬆️ Passer</button><button class="y" data-a="yes">Trouvé ✓</button></div>'}`;
    return;
  }
  if(T2.ph==="turnEnd"){
    const {g}=dtTurn();
    b.innerHTML=`<h2>Temps écoulé !</h2><div class="big reveal">${T2.found.length} trouvé${T2.found.length>1?"s":""}</div><p class="lead">pour ${ava(g)}${esc(P()[g])} et l'équipe ${T2.t+1}</p><div class="got"><div><b>✓ Trouvés</b><ul>${T2.found.map(w=>`<li>${esc(w)}</li>`).join("")||"<li>aucun</li>"}</ul></div><div><b>⬆️ Passés</b><ul>${T2.passed.map(w=>`<li>${esc(w)}</li>`).join("")||"<li>aucun</li>"}</ul></div></div><div class="acts"><button class="main" data-a="next">Équipe suivante ✦</button></div>${board}`;
    return;
  }
  if(T2.ph==="end"){
    const best=Math.max(...T2.sc),win=T2.teams.map((_,k)=>k).filter(k=>T2.sc[k]===best);
    b.innerHTML=`<h2>${win.length>1?"Égalité !":"L'équipe gagnante est…"}</h2><div class="big reveal">${win.map(k=>tn(k)).join("<br>")}</div><p class="lead">${best} mot${best>1?"s":""} trouvé${best>1?"s":""}</p>${board}<div class="acts"><button class="main" data-a="restart">Rejouer ✦</button><button data-a="setup">Options et équipes</button><button data-a="modes">Changer de mode</button></div>`;
  }
}
$("dtb").addEventListener("click",async e=>{
  const T2=S.dt,bt=e.target.closest("button");if(!bt||bt.disabled)return;
  const seg=bt.closest(".seg");if(seg){const o=seg.dataset.o;T2[o]=o==="kind"?bt.dataset.v:o==="inv"?bt.dataset.v==="1":+bt.dataset.v;if(o==="inv")LS.set("dq-dt-inv",T2.inv);draw();return}
  const a=bt.dataset.a;
  if(a==="shuf"){T2.teams=dtTeams();draw()}
  else if(a==="modes"){dtStop();go("modes")}
  else if(a==="setup"){T2.ph="setup";draw()}
  else if(a==="start"||a==="restart"){Object.assign(T2,{ph:"ready",t:0,r:0,sc:T2.teams.map(()=>0),pool:dtWords()});draw();scrollTo(0,0)}
  else if(a==="go"){await dtAskMotion();dtCount()}
  else if(a==="btns"){T2.btns=true;draw()}
  else if(a==="yes")dtAct(true);
  else if(a==="no")dtAct(false);
  else if(a==="next")dtAdvance();
});
addEventListener("keydown",e=>{if(S.scr!=="dt"||S.dt?.ph!=="play")return;if(e.key==="ArrowDown"){e.preventDefault();dtAct(true)}else if(e.key==="ArrowRight"||e.key==="ArrowUp"){e.preventDefault();dtAct(false)}});
