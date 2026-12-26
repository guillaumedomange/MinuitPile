// affichage.js — Affichage des écrans : accueil, joueurs, modes, menu, partie, résultats

/* ---------- affichage ---------- */
function show(s){for(const x of["splash","hello","modes","menu","game","recap","imp","dt","online","scores"])$(x).hidden=x!==s;$("hdr").hidden=s==="splash";$("back").hidden=$("topbar").hidden=s==="splash"}
function names(){return P().map((n,i)=>`${ava(i)}<b>${esc(n)}</b>`).join(" · ")}
function drawScores(){
  show("scores");
  const b=LS.get("dq-best",[]).slice(0,10),d=LS.get("dq-sd",[]).slice(0,10);
  const liste=(titre,l,pts)=>l.length?`<h3>${titre}</h3><ol>${l.map(r=>`<li><b>${esc(r.n)}</b> — ${pts(r)}</li>`).join("")}</ol>`:"";
  $("lb").innerHTML=(liste("✨ Meilleurs scores au quiz",b,r=>`${esc(r.s)}/${esc(r.t)} <span>(${esc(r.l)} · ${esc(r.c)})</span>`)
    +liste("☠️ Records en mort subite",d,r=>`${esc(r.s)} d'affilée <span>(${esc(r.c)})</span>`)
    ||"<p>Aucun score pour l'instant. Joue une partie de Quiz pour voir tes résultats ici !</p>")
    +'<p class="hint">Les scores sont gardés sur cet appareil.</p>';
}
function drawHello(){
  show("hello");
  $("plist").innerHTML=P().map((n,i)=>`<div class="pl"><button type="button" class="avb" data-look="${i}" aria-label="Changer l'avatar du joueur ${i+1}">${ava(i)}</button><input id="p${i}" data-i="${i}" maxlength="20" placeholder="Prénom du joueur ${i+1}" value="${esc(n)}" aria-label="Prénom du joueur ${i+1}">${P().length>1?`<button type="button" data-x="${i}" aria-label="Retirer ce joueur">×</button>`:""}</div>`).join("");
  $("addp").hidden=P().length>=10;
}
function draw(){
  $("tagline").textContent=S.scr==="play"||S.scr==="recap"?(S.mode==="tp"?"Tu préfères… · pas le droit de répondre « les deux » !":"Quiz · 1 point par bonne réponse"):"Es-tu un(e) vrai(e) fan de Disney ?";
  if(S.scr==="splash"){show("splash");return deco()}
  $("deco").innerHTML="";
  if(S.scr==="hello")return drawHello();
  if(S.scr==="scores")return drawScores();
  const multi=P().length>1;
  if(S.scr==="modes"){
    show("modes");$("hi1").innerHTML=(multi?"Joueurs : ":"Joueur : ")+names();
    $("tpdesc").textContent=`${DATA.tp.length} dilemmes Disney. Pas de bonne réponse${multi?" : découvrez votre compatibilité à la fin.":", juste tes choix."}`;
    $("dtmode").disabled=P().length<2;$("dtdesc").textContent=P().length<2?"Il faut au moins 2 joueurs : ajoute des prénoms pour débloquer ce jeu.":"Par équipes de deux : téléphone sur le front, ton partenaire te fait deviner un maximum de films et de personnages.";
    $("immode").disabled=P().length<3;$("imdesc").textContent=P().length<3?"Il faut au moins 3 joueurs : ajoute des prénoms pour débloquer ce jeu.":"Tout le monde reçoit le même film ou personnage en secret, sauf l'imposteur. Démasquez-le !";
    $("qzdesc").textContent=`${DATA.qz.length} questions : choix multiples, vrai ou faux, émojis, qui suis-je et ordre de sortie. 1 point par bonne réponse.`;
    return;
  }
  if(S.scr==="menu"){
    show("menu");$("hi2").innerHTML=names();
    const qz=S.mode==="qz";$("lvlbox").hidden=!qz;
    $("lvls").innerHTML=LV.map((l,i)=>`<button class="lvl${l.sd?" sd":""}${i===S.lvl?" on":""}" data-l="${i}">${l.sd?'<span class="sk" aria-hidden="true">☠️</span>':""}<b>${l.n}</b><span>${l.d}</span></button>`).join("");
    const L=LENS[S.mode];if(!L.includes(S.len))S.len=L[0];$("len").hidden=qz&&S.lvl===4;
    $("len").innerHTML=(qz&&multi?"Questions par joueur : ":"Nombre de questions : ")+L.map(n=>`<button data-n="${n}" class="${n===S.len?"on":""}">${n||"Toutes"}</button>`).join("");
    $("cath").textContent=qz?"2. Choisis ta catégorie":"Choisis ta catégorie";
    const cnt=c=>{const n=pool(c).length;if(qz&&S.lvl===4)return n;if(qz&&multi)return Math.min(S.len||1e9,Math.floor(n/P().length));return S.len?Math.min(n,S.len):n};
    $("cats").innerHTML=`<button class="cat all" data-c="tout"><b>Toutes les catégories</b><span>${cnt("tout")} questions ${qz&&multi?"par joueur":"mélangées"}</span></button>`+
      Object.entries(CATS[S.mode]).map(([k,v])=>{const c=cnt(k);return `<button class="cat" data-c="${k}" style="--c:${CATC[k]}"><b>${v[0]}</b><span>${v[1]}</span>${qz&&multi&&S.lvl!==4&&c<S.len?`<span class="vu">${c} q. par joueur</span>`:""}</button>`}).join("");
    return;
  }
  if(S.scr==="recap")return drawRecap();
  if(S.scr==="imp")return drawImp();
  if(S.scr==="dt")return drawDt();
  if(S.scr==="online")return onRender();
  drawGame();
}
function drawGame(){
  show("game");
  if(S.pos>=ROUNDS()){S.scr="recap";return draw()}
  const qz=S.mode==="qz",q=D()[S.order[K()]],multi=P().length>1;
  const sd=SD();
  $("where").innerHTML=sd?`☠️ <b>Mort subite</b> · niveau ${LVN[q.l-1]} · ${esc(CATS.qz[q.c][0])}`:`${qz?esc(LV[S.lvl].n)+" · ":""}${esc(CATS[S.mode][q.c][0])}`;
  $("count").textContent=sd?(multi?`Tour ${S.pos+1}`:`Question ${S.pos+1}`):`${SPLIT()?"Tour":"Question"} ${S.pos+1} / ${ROUNDS()}`;
  const pts=qz?S.hist.filter(h=>right(D()[h.i],h.r)).length:0;
  $("score").hidden=!qz||multi;$("score").textContent=`${pts} pt${pts>1?"s":""}`;
  $("pg").style.width=sd?(SDL()/4*100)+"%":(S.pos/ROUNDS()*100)+"%";
  $("turn").hidden=!multi;
  if(multi)$("turn").innerHTML=`${ava(S.turn)}Au tour de ${esc(P()[S.turn])} <small>${sd?`(${S.alive.filter(Boolean).length} en vie)`:`(${S.turn+1}/${P().length})`}</small>`;
  let al=$("alive");if(!al){al=document.createElement("div");al.id="alive";al.className="alive";$("turn").after(al)}
  al.hidden=!(sd&&multi);if(sd&&multi)al.innerHTML=P().map((p,i)=>`<span class="${S.alive[i]?"":"dead"}">${S.alive[i]?ava(i):"☠️ "}${esc(p)}</span>`).join("");
  drawTimer();
  $("tpbox").hidden=qz;$("qzbox").hidden=!qz;
  const fb=$("fb");fb.hidden=true;
  const solo=S.shown?S.hist[S.hist.length-1].r:undefined;
  if(qz){
    const o=S.opts[K()];
    $("qq").style.setProperty("--c",CATC[q.c]);$("qq").innerHTML=`<span class="kind">${KIND[q.t]}</span><p class="${q.t==="emoji"?"emo":""}">${esc(q.q)}</p>`;
    const box=$("ans");box.className="ans"+(q.t==="vf"?" vf":q.t==="ordre"?" ordre":"");
    if(q.t==="vf"){
      box.innerHTML=[true,false].map(v=>{let c="";if(S.shown)c=v===q.a?" good":v===solo?" bad":" dim";else if(S.sel===v)c=" sel";return `<button class="an${c}" data-v="${v}">${v?"Vrai":"Faux"}</button>`}).join("");
    }else if(q.t==="ordre"){
      const sel=Array.isArray(S.sel)?S.sel:[];
      box.innerHTML=o.map(k=>{const r=S.shown?k:sel.indexOf(k);return `<button class="an${r>=0?" rk":""}" data-v="${k}"><i>${r>=0?r+1:""}</i>${esc(q.items[k].n)}${S.shown?` (${q.items[k].y})`:""}</button>`}).join("");
    }else{
      const lab=[q.a].concat(q.w);
      box.innerHTML=o.map((k,j)=>{let c="";if(S.shown)c=k===0?" good":k===solo?" bad":" dim";else if(S.sel===k)c=" sel";return `<button class="an${c}" data-v="${k}"><i>${"ABCD"[j]}</i>${esc(lab[k])}</button>`}).join("");
    }
    if(S.shown){
      const ok=right(q,solo);fb.hidden=false;fb.className="fb "+(ok?"ok":"ko");
      const who=multi?P()[S.turn]+" : ":"";
      fb.textContent=sd?(ok?`${who}bonne réponse, tu restes en vie !`:`☠️ ${who}éliminé(e) ! ${solo===-1?"Temps écoulé. ":""}Réponse : ${sol(q)}`):ok?"Bonne réponse ! +1 point":solo===-1?`Temps écoulé ! Réponse : ${sol(q)}`:`Raté ! Réponse : ${sol(q)}`;
    }
  }else{
    $("A").innerHTML=`<small>Tu préfères…</small>${esc(q.a)}`;
    $("B").innerHTML=`<small>…ou bien</small>${esc(q.b)}`;
    const cl=k=>S.sel==null?"":S.sel===k?" sel":" off";
    $("A").className="opt a"+cl(1);$("B").className="opt b"+cl(2);
  }
  const isOrd=qz&&q.t==="ordre";
  $("ok").hidden=S.shown;$("ok").disabled=!ready();
  $("ok").textContent=multi&&S.turn<P().length-1?"Valider et passer au joueur suivant ✓":"Valider ✓";
  $("reset").hidden=!isOrd||S.shown||!(S.sel&&S.sel.length);
  $("next").hidden=!S.shown;
  if(sd&&S.shown){const last=P().length===1?!S.alive[0]:S.alive.filter(Boolean).length<=1&&!S.alive.slice(S.turn+1).some(Boolean);$("next").textContent=last?"Voir les résultats ☠️":multi&&S.alive.slice(S.turn+1).some(Boolean)?"Joueur suivant ✦":"Question suivante ✦"}else $("next").textContent="Question suivante ✦";
  $("skip").hidden=S.shown||S.turn>0||sd;
  const key=S.pos+"-"+S.turn;
  if(key!==lastKey){lastKey=key;anim(qz?$("qq"):$("tpbox"),"enter");if(multi)anim($("turn"),"enter")}
  if(fx==="answer"&&qz&&S.shown){fx=null;
    if(right(q,solo)){play("good");sparkle($("ans").querySelector(".good"));anim($("score"),"bump")}
    else{play("bad");anim($("ans").querySelector(".bad")||$("ans"),"shake")}}
}
function drawRecap(){
  show("recap");stopT();
  const qz=S.mode==="qz",multi=P().length>1,cn=S.cat==="tout"?"Toutes les catégories":CATS[S.mode][S.cat][0];
  const nq=qz&&multi?Math.ceil(S.hist.length/P().length):S.hist.length;
  $("rwhere").textContent=SD()?`☠️ Mort subite · ${cn}`:qz?`${LV[S.lvl].n} · ${cn} · ${nq} question${nq>1?"s":""}${multi?" par joueur":""}`:`${cn} · ${S.hist.length} dilemme${S.hist.length>1?"s":""}`;
  const n=S.hist.length;let h="";
  if(!n){$("rtitle").textContent="Partie terminée";$("rbody").innerHTML="<p>Aucune question jouée.</p>";return}
  if(qz){
    const sd=SD();
    const sc=P().map((p,i)=>{const m=S.hist.filter(x=>x.who===i);return {i,n:p,t:m.length,s:m.filter(x=>right(DATA.qz[x.i],x.r)).length,al:sd&&S.alive[i]}}).sort((a,b)=>(b.al-a.al)||(b.s-a.s));
    if(sd&&multi){
      const top=sc.filter(x=>x.al).length===1?[sc[0]]:sc.filter(x=>x.s===sc[0].s);
      $("rtitle").textContent=!S.revealed?"Le dernier survivant est…":top.length>1?"Égalité !":"Le dernier survivant est…";
      if(!S.revealed){$("rbody").innerHTML='<div class="drum" aria-label="Suspense…"><i></i><i></i><i></i></div>';
        setTimeout(()=>{S.revealed=true;fx="win";if(S.scr==="recap")draw()},calm?0:2200);return}
      h+=`<div class="gagne reveal">${top.map(x=>ava(x.i)).join("")}</div><div class="big reveal">${top.map(x=>esc(x.n)).join(" & ")}</div>`;
      h+=`<div class="podium">${sc.map((x,k)=>`<div class="pod${top.includes(x)?" first":""}"><span class="rk">${k+1}</span><div><div class="nm">${ava(x.i)}${esc(x.n)}</div><div class="sub" style="margin:2px 0 0;font-size:14px">${x.al?"Survivant·e":"☠️ Éliminé(e) à sa question "+x.t}</div></div><span class="pt">${x.s} ✓</span></div>`).join("")}</div>`;
    }else if(sd){
      const s=sc[0].s,nm=P()[0];if(!S.revealed){S.revealed=true;if(s>=20)fx="big";else if(s>=10)fx="win"}
      $("rtitle").textContent="☠️ Mort subite";
      h+=`<div class="big reveal">${s}</div><p style="font-weight:800;margin:0">${esc(s===1?"bonne réponse avant de tomber.":"bonnes réponses d'affilée avant de tomber.")} ${esc(s>=20?`Incroyable ${nm}, tu es une légende !`:s>=10?`Bravo ${nm}, quelle résistance !`:s>=5?`Pas mal ${nm} !`:`Aïe ${nm}, retente ta chance !`)}</p><p class="sub">Niveau atteint : ${LVN[SDL()-1]}</p>`;
    }else if(multi){
      const top=sc.filter(x=>x.s===sc[0].s);
      $("rtitle").textContent=!S.revealed?"Et le gagnant est…":top.length>1?"Égalité !":"Et le gagnant est…";
      if(!S.revealed){$("rbody").innerHTML='<div class="drum" aria-label="Suspense…"><i></i><i></i><i></i></div>';
        setTimeout(()=>{S.revealed=true;fx="win";if(S.scr==="recap")draw()},calm?0:2200);return}
      h+=`<div class="gagne reveal">${top.map(x=>ava(x.i)).join("")}</div><div class="big reveal">${top.map(x=>esc(x.n)).join(" & ")}</div>`;
      h+=`<div class="podium">${sc.map((x,k)=>{const rk=sc.findIndex(y=>y.s===x.s)+1;return `<div class="pod${rk===1?" first":""}"><span class="rk">${rk}</span><div><div class="nm">${ava(x.i)}${esc(x.n)}</div><div class="bar2"><i style="width:${x.t?x.s/x.t*100:0}%;background:${colOf(x.i)}"></i></div></div><span class="pt">${x.s} / ${x.t}</span></div>`}).join("")}</div>`;
    }else{
      const s=sc[0].s,p=s/n,nm=P()[0];if(!S.revealed){S.revealed=true;if(p===1)fx="big";else if(p>=.75)fx="win"}
      $("rtitle").textContent="Ton score";
      h+=`<div class="big reveal">${s} / ${n}</div><p style="font-weight:800;margin:0">${esc(p===1?`Sans faute, ${nm} ! Tu es une vraie légende Disney.`:p>=.75?`Bravo ${nm}, tu connais tes classiques !`:p>=.5?`Pas mal ${nm}, encore un petit marathon Disney et c'est gagné.`:`Aïe ${nm}… il est temps de revoir quelques films !`)}</p>`;
    }
    h+=`<h3 class="sec">Historique des réponses</h3><ol class="hist">${S.hist.map((x,k)=>{const q=DATA.qz[x.i];return `<li><div class="qn">${k+1}. ${esc(KIND[q.t])} — ${esc(q.q)}</div><div class="ra">Réponse : ${esc(sol(q))}</div><div class="chips">${(()=>{const ok=right(q,x.r);return `<span class="chip ${ok?"ok":"ko"}">${ava(x.who)}${ok?"✓":"✗"} ${esc(P()[x.who])}${ok?"":" — "+esc(txt(q,x.r))}</span>`})()}</div></li>`}).join("")}</ol>`;
    if(!S.saved&&sd){S.saved=true;const b=LS.get("dq-sd",[]);sc.forEach(x=>b.push({n:x.n,s:x.s,c:cn}));b.sort((a,c)=>c.s-a.s);LS.set("dq-sd",b.slice(0,20))}
    if(!S.saved){S.saved=true;const b=LS.get("dq-best",[]);sc.forEach(x=>x.t&&b.push({n:x.n,s:x.s,t:x.t,l:LV[S.lvl].n,c:cn,r:x.s/x.t}));b.sort((a,c)=>c.r-a.r||c.s-a.s);LS.set("dq-best",b.slice(0,20))}
  }else{
    if(multi){
      const pairs=[];for(let a=0;a<P().length;a++)for(let b=a+1;b<P().length;b++){let both=0,same=0;S.hist.forEach(x=>{const u=x.r[a],v=x.r[b];if(u>0&&v>0){both++;if(u===v)same++}});pairs.push({a,b,p:both?Math.round(same/both*100):0})}
      pairs.sort((x,y)=>y.p-x.p);
      $("rtitle").textContent="Compatibilité Disney";
      if(!S.revealed){S.revealed=true;if(pairs[0].p>=80)fx="win"}
      if(pairs.length===1){const x=pairs[0];h+=`<div class="big reveal">${x.p} %</div><p style="font-weight:800;margin:0">${esc(P()[x.a])} & ${esc(P()[x.b])} : ${x.p>=80?"âmes sœurs Disney !":x.p>=60?"une belle équipe.":x.p>=40?"vous vous complétez.":"le jour et la nuit !"}</p>`}
      else h+=`<div class="podium">${pairs.map((x,k)=>`<div class="pod${k===0?" first":""}"><span class="rk">${k+1}</span><div><div class="nm">${ava(x.a)}${esc(P()[x.a])} & ${ava(x.b)}${esc(P()[x.b])}</div><div class="bar2"><i style="width:${x.p}%;background:var(--gold)"></i></div></div><span class="pt">${x.p} %</span></div>`).join("")}</div>`;
    }else{
      $("rtitle").textContent="Tes choix";
      const a=S.hist.filter(x=>x.r[0]===1).length,b=S.hist.filter(x=>x.r[0]===2).length;
      h+=`<div class="stats">${[[a+b,"choix faits"],[a,"à gauche"],[b,"à droite"]].map(([v,t])=>`<div><b>${v}</b><span>${t}</span></div>`).join("")}</div>`;
    }
    h+=`<h3 class="sec">Tous les choix</h3><ol class="hist">${S.hist.map((x,k)=>{const q=DATA.tp[x.i],w=v=>P().map((p,i)=>x.r[i]===v?`<span class="chip">${ava(i)}${esc(p)}</span>`:"").join("")||'<span class="chip">personne</span>';return `<li><div class="qn">${k+1}. Tu préfères…</div><div class="cmp"><div class="ca"><b>${esc(q.a)}</b><div class="chips">${w(1)}</div></div><div class="cb"><b>${esc(q.b)}</b><div class="chips">${w(2)}</div></div></div></li>`}).join("")}</ol>`;
  }
  $("rbody").innerHTML=h;
  $("rbody").querySelectorAll(".pod").forEach((e,k)=>e.style.animationDelay=k*.12+"s");
  if(fx==="win"||fx==="big"){const b=fx==="big"||(qz&&multi);fx=null;setTimeout(()=>boom(b),150)}
}
