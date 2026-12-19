// en-ligne.js — Partie en ligne : salon avec QR code, chacun joue sur son téléphone (Quiz et Imposteur)

/* ---------- partie en ligne (QR code) ---------- */
/* L'hôte garde tout l'état de la partie et envoie à chaque téléphone ce qu'il doit voir.
   Les téléphones envoient seulement leurs actions (réponse, vote…). Connexion directe via PeerJS. */
const ON={role:null,peer:null,code:null,host:null,H:null,view:null,tick:null,cd:null,lock:null,lastScr:"",joinCode:null};
const PEER_OPT=()=>LS.get("dq-peer-server",undefined)||undefined; /* serveur PeerJS perso (tests) : laisser vide = serveur public */
const onPid=()=>{let id=LS.get("dq-pid",null);if(!id){id=Math.random().toString(36).slice(2,10);LS.set("dq-pid",id)}return id};
const roomId=c=>"disneyquiz-room-"+c.toLowerCase();
const onURL=()=>location.origin+location.pathname+"?salle="+ON.code;
const WHAT=k=>k==="films"?"film":k==="persos"?"personnage":"film ou personnage";
function onOK(){return typeof RTCPeerConnection!=="undefined"&&typeof Peer!=="undefined"}
function onWake(){try{navigator.wakeLock?.request("screen").then(l=>ON.lock=l).catch(()=>{})}catch(e){}}
function onErr(msg){ON.view={scr:"error",msg};S.scr="online";draw()}
function onLeave(){
  try{ON.peer&&ON.peer.destroy()}catch(e){}
  clearInterval(ON.tick);clearInterval(ON.cd);try{ON.lock&&ON.lock.release()}catch(e){}
  const wasGuest=ON.role!=="host";Object.assign(ON,{role:null,peer:null,host:null,H:null,view:null,lastScr:""});
  if(location.search)history.replaceState(null,"",location.pathname);
  go(wasGuest&&!P().filter(Boolean).length?"splash":"modes");
}
/* ----- côté hôte ----- */
function onHost(){
  if(!onOK())return onErr("Le jeu en ligne ne marche pas ici. Ouvre DisneyQuiz depuis ton site (adresse en github.io).");
  const a="ABCDEFGHJKMNPQRSTUVWXYZ23456789";ON.code=Array.from({length:5},()=>a[Math.random()*a.length|0]).join("");
  ON.role="host";ON.H={ready:false,players:[{pid:onPid(),name:P()[0]||"Hôte",on:true}],g:null,sc:{},set:{game:"qz",lvl:0,cat:"tout",n:10,kind:"films",hard:false}};
  S.scr="online";onPush();onWake();
  const peer=new Peer(roomId(ON.code),PEER_OPT());ON.peer=peer;
  peer.on("open",()=>{ON.H.ready=true;onPush()});
  peer.on("error",e=>{if(e.type==="unavailable-id"){peer.destroy();onHost()}else if(e.type!=="peer-unavailable")onErr("Connexion au serveur impossible ("+e.type+"). Vérifie ta connexion internet et réessaie.")});
  peer.on("disconnected",()=>{try{peer.reconnect()}catch(e){}});
  peer.on("connection",c=>{
    c.on("data",m=>onHostMsg(c,m));
    c.on("close",()=>{const p=ON.H&&ON.H.players.find(x=>x.conn===c);if(p){p.on=false;p.conn=null;onCheck();onPush()}});
  });
  clearInterval(ON.tick);ON.tick=setInterval(()=>{const g=ON.H&&ON.H.g;if(g&&g.type==="qz"&&!g.done&&g.deadline&&Date.now()>g.deadline)qzNext(g.pos)},500);
}
function onHostMsg(c,m){
  const H=ON.H;if(!H||!m)return;
  if(m.t==="hello"){
    const name=String(m.name||"").trim().slice(0,20)||"Joueur";
    let p=H.players.find(x=>x.pid===m.pid);
    if(!p){if(H.players.length>=12){c.send({t:"view",v:{scr:"error",msg:"La partie est pleine (12 joueurs maximum)."}});return}p={pid:String(m.pid),name,on:true};H.players.push(p)}
    p.conn=c;p.on=true;p.name=name;onPush();return;
  }
  const i=H.players.findIndex(x=>x.conn===c);if(i>0)onAct(i,m);
}
function onSend(m){if(ON.role==="host")onAct(0,m);else if(ON.host&&ON.host.open)ON.host.send(m)}
function onPush(){
  const H=ON.H;if(!H)return;
  H.players.forEach((p,i)=>{const v=viewFor(i);if(i===0){ON.view=v;if(S.scr==="online")onRender()}else if(p.conn&&p.on){try{p.conn.send({t:"view",v})}catch(e){}}});
}
const onlineIds=()=>ON.H.players.map((p,i)=>p.on?i:-1).filter(i=>i>=0);
function onAct(i,m){
  const H=ON.H,g=H.g,st=H.set;
  if(i===0){
    if(m.t==="set"&&!g){if(["game","kind","cat"].includes(m.k))st[m.k]=String(m.v);else if(m.k==="hard")st.hard=!!m.v;else st[m.k]=+m.v;return onPush()}
    if(m.t==="start"&&!g)return st.game==="qz"?qzStart():impStart2();
    if(m.t==="lobby"){H.g=null;return onPush()}
    if(m.t==="again"&&g){H.g=null;return g.type==="qz"?qzStart():impStart2()}
    if(m.t==="skip"&&g&&g.type==="qz"&&!g.done)return qzNext(g.pos);
    if(m.t==="force"&&g&&g.type==="imp"&&g.ph==="role"){g.ph="talk";return onPush()}
    if(m.t==="tovote"&&g&&g.type==="imp"&&g.ph==="talk"){g.ph="vote";return onPush()}
    if(m.t==="again-talk"&&g&&g.type==="imp"&&g.ph==="talk"){g.first=(g.first+1)%g.ids.length;return onPush()}
    if(m.t==="endvote"&&g&&g.type==="imp"&&g.ph==="vote")return impTally();
  }
  if(!g)return;
  if(g.type==="qz"&&m.t==="ans"&&!g.done&&g.ids.includes(i)&&g.ans[i]==null){
    const q=DATA.qz[g.order[g.pos]],perm=g.opts[g.pos];let v=m.v;
    if(q.t==="vf")v=!!v;
    else if(q.t==="ordre"){if(!Array.isArray(v)||v.length!==4||new Set(v).size!==4||v.some(j=>!(j>=0&&j<4)))return;v=v.map(j=>perm[j])}
    else{if(!(v>=0&&v<4))return;v=perm[v]}
    g.ans[i]=v;onPush();onCheck();return;
  }
  if(g.type==="imp"&&g.ids.includes(i)){
    if(m.t==="ready"&&g.ph==="role"){g.ready[i]=true;onPush();return onCheck()}
    if(m.t==="vote"&&g.ph==="vote"&&g.ids.includes(+m.v)&&+m.v!==i){g.votes[i]=+m.v;onPush();return onCheck()}
    if(m.t==="guess"&&g.ph==="last"&&i!==g.bad){g.guess=!!m.v;g.ph="end";impScore2();return onPush()}
  }
}
/* passe à la suite quand tous les joueurs encore connectés ont répondu */
function onCheck(){
  const H=ON.H,g=H&&H.g;if(!g)return;
  const live=g.ids.filter(k=>H.players[k].on);
  if(g.type==="qz"&&!g.done&&live.every(k=>g.ans[k]!=null)){const pos=g.pos;setTimeout(()=>qzNext(pos),900)}
  if(g.type==="imp"&&g.ph==="role"&&live.every(k=>g.ready[k])){g.ph="talk";onPush()}
  if(g.type==="imp"&&g.ph==="vote"&&live.every(k=>g.votes[k]!=null))impTally();
}
function qzStart(){
  const H=ON.H,st=H.set,ids=onlineIds();
  let pool=DATA.qz.map((q,i)=>i).filter(i=>DATA.qz[i].l===st.lvl+1&&(st.cat==="tout"||DATA.qz[i].c===st.cat));
  const order=shuffle(pool).slice(0,st.n);
  H.g={type:"qz",ids,order,opts:order.map(()=>shuffle([0,1,2,3])),pos:0,ans:{},hist:[],lvl:st.lvl,cat:st.cat,deadline:0,done:false};
  qzArm();onPush();
}
function qzArm(){const g=ON.H.g,t=LV[g.lvl].t||0;g.deadline=t?Date.now()+t*1000+800:0}
function qzNext(pos){
  const g=ON.H.g;if(!g||g.type!=="qz"||g.done||g.pos!==pos)return;
  g.ids.forEach(k=>{if(g.ans[k]==null)g.ans[k]=-1});
  g.hist.push({i:g.order[g.pos],r:{...g.ans}});g.pos++;g.ans={};
  if(g.pos>=g.order.length){g.done=true;g.stamp=Date.now()}else qzArm();
  onPush();
}
function impStart2(){
  const H=ON.H,st=H.set,ids=onlineIds();if(ids.length<3)return;
  const list=st.kind==="mix"?DATA.imp.films.concat(DATA.imp.persos):DATA.imp[st.kind];
  const pair=shuffle(list[Math.random()*list.length|0]);
  H.g={type:"imp",ids,word:pair[0],fake:pair[1],bad:ids[Math.random()*ids.length|0],hard:st.hard,kind:st.kind,ph:"role",ready:{},votes:{},first:Math.random()*ids.length|0,pick:null,guess:null,tally:null};
  onPush();
}
function impTally(){
  const g=ON.H.g;if(g.ph!=="vote")return;
  const t={};Object.values(g.votes).forEach(k=>t[k]=(t[k]||0)+1);g.tally=t;
  const max=Math.max(0,...Object.values(t)),top=Object.keys(t).filter(k=>t[k]===max).map(Number);
  g.pick=top.length===1?top[0]:-1;
  if(g.pick===g.bad)g.ph="last";else{g.ph="end";impScore2()}
  onPush();
}
function impScore2(){
  const H=ON.H,g=H.g;if(g.scored)return;g.scored=true;
  const add=(k,n)=>{const pid=H.players[k].pid;H.sc[pid]=(H.sc[pid]||0)+n};
  if(g.pick!==g.bad||g.guess)add(g.bad,2);else g.ids.forEach(k=>{if(k!==g.bad)add(k,1)});
}
function viewFor(i){
  const H=ON.H,g=H.g,ps=H.players,nm=k=>ps[k].name;
  const base={code:ON.code,ready:H.ready,me:i,host:i===0,set:H.set,players:ps.map((p,k)=>({k,n:p.name,on:p.on,sc:H.sc[p.pid]||0}))};
  if(!g)return {...base,scr:"lobby"};
  const inG=g.ids.includes(i);
  if(g.type==="qz"){
    if(g.done){
      const rk=g.ids.map(k=>({k,n:nm(k),s:g.hist.filter(h=>right(DATA.qz[h.i],h.r[k])).length})).sort((a,b)=>b.s-a.s);
      const mine=inG?g.hist.map(h=>{const q=DATA.qz[h.i];return {q:q.q,kind:q.t,ok:right(q,h.r[i]),a:txt(q,h.r[i]),sol:sol(q)}}):[];
      return {...base,scr:"qzend",rk,mine,total:g.order.length,inG,lvl:g.lvl,cat:g.cat};
    }
    const q=DATA.qz[g.order[g.pos]],perm=g.opts[g.pos],lab=[q.a].concat(q.w||[]);
    const opts=q.t==="vf"?null:q.t==="ordre"?perm.map(k=>q.items[k].n):perm.map(k=>lab[k]);
    return {...base,scr:"qz",inG,kind:q.t,text:q.q,cat:q.c,opts,n:g.pos+1,total:g.order.length,done:g.ans[i]!=null,cnt:Object.keys(g.ans).length,need:g.ids.length,left:g.deadline?Math.max(0,Math.round((g.deadline-Date.now())/1000)):0,lvl:g.lvl};
  }
  const what=WHAT(g.kind);
  if(g.ph==="role")return {...base,scr:"imp-role",inG,word:!inG?null:i===g.bad?(g.hard?null:g.fake):g.word,evil:inG&&i===g.bad&&g.hard,what,ready:!!g.ready[i],cnt:Object.keys(g.ready).length,need:g.ids.length};
  if(g.ph==="talk")return {...base,scr:"imp-talk",what,order:g.ids.map((_,k)=>g.ids[(g.first+k)%g.ids.length]).map(k=>({k,n:nm(k)}))};
  if(g.ph==="vote")return {...base,scr:"imp-vote",inG,cands:g.ids.filter(k=>k!==i).map(k=>({k,n:nm(k)})),voted:g.votes[i]??null,cnt:Object.keys(g.votes).length,need:g.ids.length};
  if(g.ph==="last")return {...base,scr:"imp-last",isBad:i===g.bad,inG,bad:nm(g.bad),badK:g.bad,what};
  return {...base,scr:"imp-end",caught:g.pick===g.bad,guess:g.guess,pick:g.pick,pickN:g.pick>=0?nm(g.pick):null,bad:nm(g.bad),badK:g.bad,word:g.word,fake:g.hard?null:g.fake,what,tally:g.ids.map(k=>({k,n:nm(k),v:(g.tally&&g.tally[k])||0}))};
}
/* ----- côté invité ----- */
function onJoin(code,name){
  if(!onOK())return onErr("Le jeu en ligne ne marche pas sur ce navigateur.");
  ON.role="guest";ON.myName=name;ON.code=code.toUpperCase();ON.view={scr:"connecting"};onRender();onWake();
  const peer=new Peer(PEER_OPT());ON.peer=peer;
  peer.on("open",()=>{
    const c=peer.connect(roomId(ON.code),{reliable:true});ON.host=c;
    c.on("open",()=>{c.send({t:"hello",pid:onPid(),name})});
    c.on("data",m=>{if(m&&m.t==="view"){ON.view=m.v;onRender()}});
    c.on("close",()=>{if(ON.role==="guest"){ON.view={scr:"lost"};onRender()}});
  });
  peer.on("error",e=>onErr(e.type==="peer-unavailable"?"Partie introuvable. Vérifie le code (5 lettres), et que l'hôte a bien laissé son salon ouvert.":"Connexion impossible ("+e.type+"). Vérifie ta connexion internet."));
}
/* ----- affichage commun (hôte et invités) ----- */
let onSel=null,onKey="";
function onRender(){
  show("online");const v=ON.view||{scr:"connecting"},b=$("onb");
  const key=v.scr+"|"+(v.n||"");if(key!==onKey){onKey=key;onSel=null}
  clearInterval(ON.cd);
  const who=(k,n)=>`${dot(k)}${esc(n)}`;
  const plist=v.players?`<div class="chips" style="justify-content:center;margin:10px 0">${v.players.map(p=>`<span class="chip"${p.on?"":' style="opacity:.45"'}>${who(p.k,p.n)}${p.k===0?" 👑":""}</span>`).join("")}</div>`:"";
  const board=v.players&&v.players.some(p=>p.sc)?`<h3 class="sec">Scores de l'Imposteur</h3><ol class="isc">${v.players.slice().sort((a,c)=>c.sc-a.sc).map(p=>`<li><span>${who(p.k,p.n)}</span><span>${p.sc} pt${p.sc>1?"s":""}</span></li>`).join("")}</ol>`:"";
  const wait=t=>`<p class="lead">${t}</p><div class="drum"><i></i><i></i><i></i></div>`;
  const first=v.scr!==ON.lastScr;ON.lastScr=v.scr;
  if(v.scr==="joincode"){
    b.innerHTML=`<h2>Rejoindre une partie</h2><p class="lead">Demande le code à 5 lettres à la personne qui a créé la partie (il s'affiche dans son salon).</p><form id="onjf"><label class="lbl" for="oncode">Code de la partie</label><div class="pl"><input id="oncode" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" value="${esc(ON.joinCode||"")}"></div><label class="lbl" for="onname">Ton prénom</label><div class="pl"><input id="onname" maxlength="20" placeholder="Ton prénom" value="${esc(P()[0]||"")}"></div><p class="err" id="onerr" hidden></p><div class="acts"><button class="main" type="submit">Rejoindre ✦</button></div></form>`;
    return;
  }
  if(v.scr==="join"){
    b.innerHTML=`<h2>Rejoindre la partie</h2><p class="lead">Code de la partie : <b>${esc(ON.joinCode||"")}</b></p><form id="onjf"><div class="pl"><input id="onname" maxlength="20" placeholder="Ton prénom" value="${esc(P()[0]||"")}" aria-label="Ton prénom"></div><div class="acts"><button class="main" type="submit">Rejoindre ✦</button></div></form>`;
    return;
  }
  if(v.scr==="connecting"){b.innerHTML=`<h2>Connexion…</h2>${wait("Connexion à la partie en cours.")}`;return}
  if(v.scr==="error"){b.innerHTML=`<h2>Oups</h2><p class="lead">${esc(v.msg)}</p><div class="acts">${ON.role==="guest"?'<button class="main" data-a="retry">Réessayer avec un code</button>':""}<button${ON.role==="guest"?"":' class="main"'} data-a="leave">Retour</button></div>`;return}
  if(v.scr==="lost"){b.innerHTML=`<h2>Connexion perdue</h2><p class="lead">L'hôte a quitté la partie ou la connexion a été coupée.</p><div class="acts"><button class="main" data-a="rejoin">Se reconnecter</button><button data-a="leave">Quitter</button></div>`;return}
  if(v.scr==="lobby"){
    const st=v.set,seg=(k,opts)=>`<div class="seg" data-o="${k}">${opts.map(([val,t])=>`<button data-v="${val}" class="${String(st[k])===String(val)?"on":""}">${t}</button>`).join("")}</div>`;
    let h=`<h2>Salon de jeu</h2>`;
    if(v.host){
      h+=v.ready?`<p class="lead">Les autres joueurs scannent ce QR code avec l'appareil photo de leur téléphone.</p><div class="qrbox">${onQR()}</div><p class="lead" style="margin-top:10px">Pas à côté de toi ? Envoie-leur le lien, ou donne-leur le code à taper dans « Rejoindre une partie » :<br><b class="code">${esc(v.code)}</b></p><div class="acts" style="margin-top:6px"><button data-a="share">📤 Partager le lien</button><button data-a="copycode">Copier le code</button></div><p class="shared" id="shared"></p>`:wait("Création de la partie…");
      h+=`<h3 class="sec">Joueurs (${v.players.filter(p=>p.on).length})</h3>${plist}`;
      h+=`<div class="opts"><div><h3>Jeu</h3>${seg("game",[["qz","Quiz Disney"],["imp","L'Imposteur"]])}</div>`;
      if(st.game==="qz")h+=`<div><h3>Niveau</h3>${seg("lvl",LV.slice(0,4).map((l,k)=>[k,l.n]))}</div><div><h3>Catégorie</h3>${seg("cat",[["tout","Toutes"]].concat(Object.entries(CATS.qz).map(([k,c])=>[k,c[0]])))}</div><div><h3>Questions</h3>${seg("n",[[10,"10"],[20,"20"],[50,"50"]])}</div>`;
      else h+=`<div><h3>Mots secrets</h3>${seg("kind",[["films","Films"],["persos","Personnages"],["mix","Mélange"]])}</div><div><h3>L'imposteur…</h3>${seg("hard",[["false","reçoit un mot proche"],["true","ne reçoit aucun mot"]])}</div>`;
      const n=v.players.filter(p=>p.on).length,okN=st.game==="qz"?n>=1:n>=3;
      h+=`</div><div class="acts"><button class="main" data-a="start" ${okN&&v.ready?"":"disabled"}>Lancer la partie ✦</button></div>${okN?"":`<p class="lead">Il faut au moins 3 joueurs connectés pour l'Imposteur.</p>`}`;
    }else h+=`<p class="lead">Tu es dans la partie <b>${esc(v.code)}</b> !</p>${plist}${wait("En attente que l'hôte lance la partie…")}`;
    b.innerHTML=h+board;return;
  }
  if(v.scr==="qz"){
    const hostBar=v.host?`<div class="acts"><button data-a="skip">Passer à la question suivante</button><button data-a="lobby">Arrêter la partie</button></div>`:"";
    const top=`<div class="bar"><span>${esc(LV[v.lvl].n)} · ${esc(CATS.qz[v.cat][0])}</span><span>Question ${v.n} / ${v.total}</span></div><div class="prog"><i style="width:${(v.n-1)/v.total*100}%"></i></div>${v.left?`<div class="timer"><div><i id="ontb" style="width:${v.left/LV[v.lvl].t*100}%"></i></div><b id="ontt">${v.left} s</b></div>`:""}`;
    if(!v.inG){b.innerHTML=top+wait("Partie en cours : tu joueras à la prochaine !")+hostBar;return}
    if(v.done){b.innerHTML=top+`<div class="qcard"><span class="kind">Réponse envoyée ✓</span><p>On attend les autres…</p></div><p class="lead">${v.cnt} / ${v.need} ont répondu</p>`+hostBar;onCount(v);return}
    let ans="",cls="ans";
    if(v.kind==="vf"){cls+=" vf";ans=[true,false].map(x=>`<button class="an${onSel===x?" sel":""}" data-v="${x}">${x?"Vrai":"Faux"}</button>`).join("")}
    else if(v.kind==="ordre"){cls+=" ordre";const s=Array.isArray(onSel)?onSel:[];ans=v.opts.map((o,j)=>{const r=s.indexOf(j);return `<button class="an${r>=0?" rk":""}" data-v="${j}"><i>${r>=0?r+1:""}</i>${esc(o)}</button>`}).join("")}
    else ans=v.opts.map((o,j)=>`<button class="an${onSel===j?" sel":""}" data-v="${j}"><i>${"ABCD"[j]}</i>${esc(o)}</button>`).join("");
    const ok=v.kind==="ordre"?Array.isArray(onSel)&&onSel.length===4:onSel!=null;
    b.innerHTML=top+`<div class="qcard"><span class="kind">${KIND[v.kind]}</span><p class="${v.kind==="emoji"?"emo":""}">${esc(v.text)}</p></div><div class="${cls}" id="onans">${ans}</div><div class="acts">${v.kind==="ordre"&&Array.isArray(onSel)&&onSel.length?'<button data-a="reset">Recommencer l\'ordre</button>':""}<button class="main" data-a="send" ${ok?"":"disabled"}>Valider ✓</button></div><p class="lead">${v.cnt} / ${v.need} ont répondu</p>`+hostBar;
    onCount(v);return;
  }
  if(v.scr==="qzend"){
    const best=v.rk.length?v.rk[0].s:0,top=v.rk.filter(x=>x.s===best),mineS=v.rk.find(x=>x.k===v.me);
    let h=`<h2>${top.length>1?"Égalité !":"Et le gagnant est…"}</h2><div class="big reveal">${top.map(x=>esc(x.n)).join(" & ")}</div>`;
    if(mineS)h+=`<p class="lead">Ton score : <b>${mineS.s} / ${v.total}</b></p>`;
    h+=`<div class="podium">${v.rk.map(x=>{const r=v.rk.findIndex(y=>y.s===x.s)+1;return `<div class="pod${r===1?" first":""}"><span class="rk">${r}</span><div><div class="nm">${who(x.k,x.n)}</div><div class="bar2"><i style="width:${x.s/v.total*100}%;background:${COL[x.k%10]}"></i></div></div><span class="pt">${x.s} / ${v.total}</span></div>`}).join("")}</div>`;
    if(v.mine.length)h+=`<h3 class="sec">Tes réponses</h3><ol class="hist">${v.mine.map((x,k)=>`<li><div class="qn">${k+1}. ${esc(KIND[x.kind])} — ${esc(x.q)}</div><div class="ra">Réponse : ${esc(x.sol)}</div><div class="chips"><span class="chip ${x.ok?"ok":"ko"}">${x.ok?"✓ Bonne réponse":"✗ "+esc(x.a)}</span></div></li>`).join("")}</ol>`;
    h+=v.host?`<div class="acts"><button class="main" data-a="again">Rejouer</button><button data-a="lobby">Retour au salon</button></div>`:`<p class="lead">L'hôte peut relancer une partie.</p>`;
    b.innerHTML=h;
    if(first){const win=top.some(x=>x.k===v.me);play(win?"good":"bad");setTimeout(()=>boom(win),200)}
    return;
  }
  if(v.scr==="imp-role"){
    if(!v.inG){b.innerHTML=wait("Manche en cours : tu joueras à la prochaine !");return}
    const card=v.evil?`<div class="secret evil"><small>Chut…</small><b>Tu es l'imposteur !</b></div><p class="lead">Écoute bien les autres et fais semblant de connaître le ${v.what}.</p>`:`<div class="secret"><small>Ton ${v.what} secret</small><b>${esc(v.word)}</b></div><p class="lead">Retiens-le bien et ne le montre à personne.</p>`;
    b.innerHTML=`<h2>Ton rôle</h2>`+(onSel==="show"?card+(v.ready?"":`<div class="acts"><button class="main" data-a="ready">C'est retenu ✓</button></div>`):`<p class="lead">Cache ton écran, puis touche le bouton pour découvrir ton ${v.what}.</p><div class="acts"><button class="main" data-a="reveal">Voir mon rôle 👀</button></div>`)+(v.ready?`<p class="lead">Prêt ✓ — ${v.cnt} / ${v.need} joueurs prêts</p>`:"")+(v.host?`<div class="acts"><button data-a="force">Tout le monde est prêt</button></div>`:"");
    return;
  }
  if(v.scr==="imp-talk"){
    b.innerHTML=`<h2>À vous de parler !</h2><p class="lead">Chacun à son tour dit <b>un mot ou une courte phrase</b> sur son ${v.what}, sans le nommer.</p><ol class="order">${v.order.map((x,k)=>`<li><span>${k+1}.</span>${who(x.k,x.n)}</li>`).join("")}</ol>`+(v.host?`<div class="acts"><button data-a="again-talk">Encore un tour</button><button class="main" data-a="tovote">Passer au vote 🗳️</button></div>`:`<p class="lead">L'hôte lancera le vote.</p>`);
    return;
  }
  if(v.scr==="imp-vote"){
    if(!v.inG){b.innerHTML=wait("Vote en cours…");return}
    b.innerHTML=`<h2>Qui est l'imposteur ?</h2><p class="lead">Vote en secret sur ton téléphone. Tu peux changer d'avis tant que tout le monde n'a pas voté.</p><div class="vote">${v.cands.map(x=>`<button data-p="${x.k}" class="${v.voted===x.k?"on":""}">${who(x.k,x.n)}</button>`).join("")}</div><p class="lead">${v.cnt} / ${v.need} ont voté</p>`+(v.host?`<div class="acts"><button data-a="endvote">Arrêter le vote</button></div>`:"");
    return;
  }
  if(v.scr==="imp-last"){
    b.innerHTML=`<h2>Démasqué·e !</h2><div class="pass">${who(v.badK,v.bad)}</div>`+(v.isBad?`<p class="lead">Dernière chance : dis à voix haute le ${v.what} des autres. Ce sont eux qui diront si tu as trouvé.</p>`:`<p class="lead">était bien l'imposteur ! Dernière chance : ${esc(v.bad)} doit deviner votre ${v.what} à voix haute.</p><div class="acts"><button data-a="g1">Trouvé ! 😈</button><button class="main" data-a="g0">Raté !</button></div>`);
    return;
  }
  if(v.scr==="imp-end"){
    const evil=!v.caught||v.guess,t=v.pick<0?"Égalité au vote…":!v.caught?`Raté ! ${esc(v.pickN)} était innocent·e…`:v.guess?"L'imposteur a deviné le mot !":"Bravo, l'imposteur est démasqué !";
    b.innerHTML=`<h2>${t}</h2><div class="big reveal">${evil?"Victoire de l'imposteur":"Victoire du groupe"}</div><p class="lead">L'imposteur était ${who(v.badK,v.bad)}.</p><div class="words"><div><small>Le ${v.what} du groupe</small><b>${esc(v.word)}</b></div><div><small>Celui de l'imposteur</small><b>${v.fake?esc(v.fake):"aucun mot"}</b></div></div><h3 class="sec">Votes</h3><ol class="isc">${v.tally.map(x=>`<li><span>${who(x.k,x.n)}</span><span>${x.v} vote${x.v>1?"s":""}</span></li>`).join("")}</ol>`+(v.host?`<div class="acts"><button class="main" data-a="again">Nouvelle manche ✦</button><button data-a="lobby">Retour au salon</button></div>`:"")+board;
    if(first){const iWin=evil?v.me===v.badK:v.me!==v.badK;play(iWin?"good":"bad");setTimeout(()=>boom(false),200)}
    return;
  }
}
function onCount(v){
  if(!v.left)return;let l=v.left;const t=LV[v.lvl].t;
  ON.cd=setInterval(()=>{l=Math.max(0,l-1);const bi=$("ontb"),bt=$("ontt");if(bi)bi.style.width=l/t*100+"%";if(bt)bt.textContent=l+" s";if(!l)clearInterval(ON.cd)},1000);
}
function onQR(){
  try{const q=qrcode(0,"M");q.addData(onURL());q.make();return q.createSvgTag({cellSize:6,margin:2,scalable:true})}catch(e){return "<p>QR code indisponible</p>"}
}
$("onb").addEventListener("submit",e=>{e.preventDefault();
  const c=$("oncode")?$("oncode").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,""):ON.joinCode,n=$("onname").value.trim(),er=$("onerr");
  const bad=!c||c.length<4?"Tape le code de la partie (5 lettres).":!n?"Écris ton prénom.":"";
  if(er){er.textContent=bad;er.hidden=!bad}if(bad)return;
  ON.joinCode=c;if(!P()[0]){S.players=[n];LS.set("dq-players",S.players)}onJoin(c,n)});
$("onb").addEventListener("input",e=>{if(e.target.id==="oncode"){const v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(v!==e.target.value)e.target.value=v}});
function onShared(t){const el=$("shared");if(el){el.textContent=t;clearTimeout(el._t);el._t=setTimeout(()=>el.textContent="",3000)}}
async function onCopy(txt,msg){try{await navigator.clipboard.writeText(txt);onShared(msg)}catch(e){onShared("Code : "+ON.code)}}
$("onb").addEventListener("click",e=>{
  const bt=e.target.closest("button");if(!bt||bt.disabled||bt.closest("form"))return;
  const v=ON.view||{};
  const seg=bt.closest(".seg");if(seg){onSend({t:"set",k:seg.dataset.o,v:seg.dataset.o==="hard"?bt.dataset.v==="true":bt.dataset.v});return}
  if(bt.dataset.p!=null){onSend({t:"vote",v:+bt.dataset.p});return}
  if(bt.dataset.v!=null&&v.scr==="qz"){
    const x=bt.dataset.v;
    if(v.kind==="vf")onSel=x==="true";
    else if(v.kind==="ordre"){const a=Array.isArray(onSel)?onSel.slice():[],j=+x,k=a.indexOf(j);if(k>=0)a.splice(k,1);else if(a.length<4)a.push(j);onSel=a}
    else onSel=+x;
    return onRender();
  }
  const a=bt.dataset.a;
  if(a==="send"){onSend({t:"ans",v:onSel});onSel=null}
  else if(a==="reset"){onSel=[];onRender()}
  else if(a==="reveal"){onSel="show";onRender()}
  else if(a==="ready")onSend({t:"ready"});
  else if(a==="g1"||a==="g0")onSend({t:"guess",v:a==="g1"});
  else if(a==="share"){const url=onURL(),text=`Rejoins ma partie DisneyQuiz ! Code : ${ON.code}`;
    if(navigator.share){navigator.share({title:"DisneyQuiz",text,url}).catch(()=>{})}else onCopy(text+"\n"+url,"Lien copié ! Colle-le dans ta conversation.")}
  else if(a==="copycode")onCopy(ON.code,"Code copié !");
  else if(a==="retry"){try{ON.peer&&ON.peer.destroy()}catch(e){}ON.role=null;ON.peer=null;onJoinScreen()}
  else if(a==="leave")onLeave();
  else if(a==="rejoin"){const n=ON.myName||P()[0]||"Joueur";try{ON.peer&&ON.peer.destroy()}catch(e){}onJoin(ON.code,n)}
  else if(a)onSend({t:a});
});
$("onhost").addEventListener("click",()=>{onHost()});
function onJoinScreen(){ON.view={scr:"joincode"};S.scr="online";draw();scrollTo(0,0);setTimeout(()=>{const c=$("oncode");if(c&&!c.value)c.focus()},50)}
$("joinbtn").addEventListener("click",onJoinScreen);
$("onjoin2").addEventListener("click",onJoinScreen);
