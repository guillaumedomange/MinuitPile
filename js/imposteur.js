// imposteur.js — Jeu de l'Imposteur

/* ---------- l'imposteur ---------- */
function impStart(){
  const I=S.imp,np=P().length,list=I.kind==="mix"?DATA.imp.films.concat(DATA.imp.persos):DATA.imp[I.kind];
  const pair=shuffle(list[Math.random()*list.length|0]);
  Object.assign(I,{ph:"deal",word:pair[0],fake:pair[1],bad:Math.random()*np|0,k:0,seen:false,first:Math.random()*np|0,pick:null,guess:null,done:false});
  draw();scrollTo(0,0);
}
function impScore(){
  const I=S.imp;if(I.done)return;I.done=true;
  const caught=I.pick===I.bad;
  if(!caught||I.guess)S.isc[I.bad]+=2;else P().forEach((p,i)=>{if(i!==I.bad)S.isc[i]+=1});
  const evilWins=!caught||I.guess;
  play(evilWins?"bad":"good");setTimeout(()=>boom(false),200);
}
function drawImp(){
  show("imp");const I=S.imp,np=P().length,b=$("impb");
  const what=I.kind==="films"?"film":I.kind==="persos"?"personnage":"film ou personnage";
  const board=S.isc&&S.isc.some(x=>x)?`<h3 class="sec">Scores</h3><ol class="isc">${P().map((p,i)=>({p,i,s:S.isc[i]})).sort((a,c)=>c.s-a.s).map(x=>`<li><span>${dot(x.i)}${esc(x.p)}</span><span>${x.s} pt${x.s>1?"s":""}</span></li>`).join("")}</ol>`:"";
  if(I.ph==="setup"){
    b.innerHTML=`<h2>L'Imposteur</h2><p class="lead">Tout le monde reçoit le même ${what} en secret… sauf l'imposteur. Chacun le décrit à tour de rôle sans le nommer, puis vous votez pour démasquer l'intrus.</p>
<div class="opts"><div><h3>Mots secrets</h3><div class="seg" data-o="kind">${[["films","Films"],["persos","Personnages"],["mix","Mélange"]].map(([k,t])=>`<button data-v="${k}" class="${I.kind===k?"on":""}">${t}</button>`).join("")}</div></div>
<div><h3>L'imposteur…</h3><div class="seg" data-o="hard"><button data-v="0" class="${!I.hard?"on":""}">reçoit un mot proche<small>il ne sait pas qu'il est l'imposteur</small></button><button data-v="1" class="${I.hard?"on":""}">ne reçoit aucun mot<small>il sait qu'il doit bluffer</small></button></div></div></div>
<div class="acts"><button class="main" data-a="go">Commencer la manche ✦</button><button data-a="modes">← Changer de mode</button></div>${board}`;
    return;
  }
  if(I.ph==="deal"){
    const i=I.k,evil=i===I.bad;
    if(!I.seen)b.innerHTML=`<p class="lead">Joueur ${i+1} sur ${np}</p><div class="pass">${dot(i)}Passe le téléphone à ${esc(P()[i])}</div><p class="lead">Les autres, ne regardez pas l'écran !</p><div class="acts"><button class="main" data-a="see">Je suis ${esc(P()[i])}, voir mon mot 👀</button></div>`;
    else b.innerHTML=`<div class="pass">${dot(i)}${esc(P()[i])}</div>`+(evil&&I.hard?`<div class="secret evil"><small>Chut…</small><b>Tu es l'imposteur !</b></div><p class="lead">Écoute bien les autres et fais semblant de connaître le ${what}.</p>`:`<div class="secret"><small>Ton ${what} secret</small><b>${esc(evil?I.fake:I.word)}</b></div><p class="lead">Retiens-le bien et ne le dis à personne.</p>`)+`<div class="acts"><button class="main" data-a="hide">C'est retenu, cacher ✓</button></div>`;
    return;
  }
  if(I.ph==="talk"){
    const ord=P().map((_,k)=>(I.first+k)%np);
    b.innerHTML=`<h2>À vous de parler !</h2><p class="lead">Chacun à son tour dit <b>un mot ou une courte phrase</b> sur son ${what}, sans jamais le nommer. Pas trop précis, sinon l'imposteur devine… pas trop vague, sinon on te soupçonne !</p><ol class="order">${ord.map((i,k)=>`<li><span>${k+1}.</span>${dot(i)}${esc(P()[i])}</li>`).join("")}</ol><div class="acts"><button data-a="again">Encore un tour de parole</button><button class="main" data-a="vote">Passer au vote 🗳️</button></div>`;
    return;
  }
  if(I.ph==="vote"){
    b.innerHTML=`<h2>Qui est l'imposteur ?</h2><p class="lead">Discutez, votez à main levée, puis touchez le joueur désigné par le groupe.</p><div class="vote">${P().map((p,i)=>`<button data-p="${i}" class="${I.pick===i?"on":""}">${dot(i)}${esc(p)}</button>`).join("")}</div><div class="acts"><button class="main" data-a="accuse" ${I.pick==null?"disabled":""}>Démasquer ${I.pick==null?"":esc(P()[I.pick])} ☠️</button></div>`;
    return;
  }
  if(I.ph==="last"){
    b.innerHTML=`<h2>Démasqué·e !</h2><div class="pass">${dot(I.bad)}${esc(P()[I.bad])}</div><p class="lead">était bien l'imposteur. Dernière chance : ${esc(P()[I.bad])}, quel était le ${what} des autres ? Dis-le à voix haute.</p><div class="acts"><button data-a="g1">Trouvé ! 😈</button><button class="main" data-a="g0">Raté !</button></div>`;
    return;
  }
  if(I.ph==="end"){
    const caught=I.pick===I.bad,evil=!caught||I.guess;
    const t=!caught?`Raté ! ${esc(P()[I.pick])} était innocent·e…`:I.guess?"L'imposteur a deviné le mot !":"Bravo, l'imposteur est démasqué !";
    b.innerHTML=`<h2>${t}</h2><div class="big reveal">${evil?"Victoire de l'imposteur":"Victoire du groupe"}</div><p class="lead">L'imposteur était ${dot(I.bad)}<b>${esc(P()[I.bad])}</b>. ${evil?"+2 points pour lui·elle.":"+1 point pour chaque autre joueur."}</p><div class="words"><div><small>Le ${what} du groupe</small><b>${esc(I.word)}</b></div><div><small>Celui de l'imposteur</small><b>${I.hard?"aucun mot":esc(I.fake)}</b></div></div><div class="acts"><button class="main" data-a="go">Nouvelle manche ✦</button><button data-a="setup">Options</button><button data-a="modes">Changer de mode</button></div>${board}`;
  }
}
$("impb").addEventListener("click",e=>{
  const I=S.imp,bt=e.target.closest("button");if(!bt||bt.disabled)return;
  const seg=bt.closest(".seg");if(seg){const o=seg.dataset.o;I[o]=o==="hard"?bt.dataset.v==="1":bt.dataset.v;draw();return}
  if(bt.dataset.p!=null){I.pick=+bt.dataset.p;draw();return}
  const a=bt.dataset.a;
  if(a==="go")impStart();
  else if(a==="modes")go("modes");
  else if(a==="setup"){I.ph="setup";draw()}
  else if(a==="see"){I.seen=true;draw()}
  else if(a==="hide"){I.seen=false;I.k++;if(I.k>=P().length)I.ph="talk";draw();scrollTo(0,0)}
  else if(a==="again"){I.first=(I.first+1)%P().length;draw()}
  else if(a==="vote"){I.ph="vote";draw()}
  else if(a==="accuse"){if(I.pick===I.bad)I.ph="last";else{I.ph="end";impScore()}draw();scrollTo(0,0)}
  else if(a==="g1"||a==="g0"){I.guess=a==="g1";I.ph="end";impScore();draw()}
});
