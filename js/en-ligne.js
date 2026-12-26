// en-ligne.js — Partie en ligne : salon avec QR code, chacun joue sur son téléphone (Quiz, Mort subite et Imposteur)

/* ---------- partie en ligne (QR code) ---------- */
/* L'hôte garde tout l'état de la partie et envoie à chaque téléphone ce qu'il doit voir.
   Les téléphones envoient seulement leurs actions (réponse, vote…).
   Les messages passent par un relais public (MQTT sur WebSocket) : ça marche entre réseaux
   différents (4G, Wi-Fi…), et on se reconnecte tout seul si l'appli passe en arrière-plan. */
const ON={role:null,cli:null,code:null,H:null,view:null,tick:null,cd:null,lock:null,lastScr:"",joinCode:null,seq:0,lastHost:0,away:false,end:0,endK:""};
const BROKERS=["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt","wss://test.mosquitto.org:8081"];
const CODEA="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/* la 1re lettre du code dit quel relais l'hôte utilise, pour que les invités aillent au même */
const brokerOf=c=>CODEA.indexOf(c[0])%BROKERS.length;
const TOP=c=>"disneyquiz/v2/"+c;
/* identifiant du joueur : propre à l'onglet (deux onglets = deux joueurs), gardé si on recharge.
   Aussi gardé en mémoire (ON.pid) : certains navigateurs ouverts par un scanner de QR code bloquent sessionStorage. */
const onPid=()=>{if(ON.pid)return ON.pid;let id=null;try{id=sessionStorage.getItem("dq-pid")}catch(e){}if(!id){id=Math.random().toString(36).slice(2,10);try{sessionStorage.setItem("dq-pid",id)}catch(e){}}return ON.pid=id};
const onURL=()=>location.origin+location.pathname+"?salle="+ON.code;
const WHAT=k=>k==="films"?"film":k==="persos"?"personnage":"film ou personnage";
function onOK(){return typeof mqtt!=="undefined"&&typeof WebSocket!=="undefined"}
function onWake(){try{navigator.wakeLock?.request("screen").then(l=>ON.lock=l).catch(()=>{})}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&ON.role)onWake()});
/* nouvelle vue reçue : on note l'heure de fin du chrono sur CE téléphone, pour que redessiner l'écran ne le relance pas */
function onView(v){
  const k=[v.scr,v.g,v.n].join("|"),e=v.ms!=null?Date.now()+v.ms:v.left?Date.now()+v.left*1000:0;
  ON.end=e&&ON.end&&k===ON.endK?Math.min(ON.end,e):e;ON.endK=k;ON.view=v;
}
const onLeft=()=>Math.max(0,Math.ceil((ON.end-Date.now())/1000));
function onErr(msg){ON.view={scr:"error",msg};S.scr="online";draw()}
function mqConnect(url){
  return new Promise((res,rej)=>{
    let c;try{c=mqtt.connect(LS.get("dq-broker",null)||url,{clientId:"dq_"+onPid()+"_"+Math.random().toString(36).slice(2,6),keepalive:20,reconnectPeriod:2000,connectTimeout:7000,clean:true})}catch(e){return rej(e)}
    const t=setTimeout(()=>{try{c.end(true)}catch(e){}rej(new Error("timeout"))},8000);
    c.once("connect",()=>{clearTimeout(t);res(c)});c.on("error",()=>{});
  });
}
function onClose(){try{ON.cli&&ON.cli.end(true)}catch(e){}ON.cli=null;clearInterval(ON.tick);clearInterval(ON.cd)}
function onLeave(){
  if(ON.role==="host"&&ON.H&&ON.cli)ON.H.players.forEach((p,i)=>{if(i>0)mqPub(p.pid,{t:"closed"})});
  setTimeout(onClose,300);try{ON.lock&&ON.lock.release()}catch(e){}
  const wasGuest=ON.role!=="host";Object.assign(ON,{role:null,H:null,view:null,lastScr:"",seq:0,away:false});
  if(location.search)history.replaceState(null,"",location.pathname);
  go(wasGuest&&!P().filter(Boolean).length?"splash":"modes");
}
const mqPub=(pid,o)=>{try{ON.cli&&ON.cli.publish(TOP(ON.code)+"/p/"+pid,JSON.stringify(o),{qos:1})}catch(e){}};
/* ----- côté hôte ----- */
async function onHost(){
  if(!onOK())return onErr("Le jeu en ligne ne marche pas ici. Ouvre Minuit Pile depuis ton site (adresse en github.io).");
  onClose();ON.role="host";ON.code=null;
  ON.H={ready:false,seq:0,players:[{pid:onPid(),name:P()[0]||"Hôte",on:true,...look(0)}],g:null,sc:{},set:{game:"qz",lvl:0,cat:"tout",n:10,kind:"films",hard:false}};
  S.scr="online";onPush();onWake();
  let cli=null,b=-1;
  for(let k=0;k<BROKERS.length&&!cli;k++){try{cli=await mqConnect(BROKERS[k]);b=k}catch(e){}}
  if(ON.role!=="host"){cli&&cli.end(true);return}
  if(!cli)return onErr("Impossible de joindre le serveur de jeu. Vérifie ta connexion internet et réessaie.");
  let code;do{code=Array.from({length:5},()=>CODEA[Math.random()*CODEA.length|0]).join("")}while(brokerOf(code)!==b);
  ON.code=code;ON.cli=cli;
  cli.subscribe(TOP(code)+"/h",{qos:1});
  cli.on("message",(t,buf)=>{let m;try{m=JSON.parse(buf.toString())}catch(e){return}onHostMsg(m)});
  cli.on("connect",()=>{ON.H&&onPush()}); /* après une reconnexion : tout le monde reçoit l'état à jour */
  cli.on("offline",()=>{if(S.scr==="online")onRender()});
  ON.H.ready=true;onPush();
  clearInterval(ON.tick);ON.tick=setInterval(()=>{
    const H=ON.H;if(!H)return;const g=H.g;
    if(g&&g.type==="qz"&&!g.done&&g.deadline&&Date.now()>g.deadline)qzNext(g.pos);
    let ch=false;H.players.forEach((p,i)=>{if(i>0&&p.on&&Date.now()-(p.seen||0)>20000){p.on=false;ch=true}});
    if(ch){onCheck();onPush()}
  },1000);
}
function onHostMsg(m){
  const H=ON.H;if(!H||!m||!m.from)return;
  const pid=String(m.from).slice(0,20);let i=H.players.findIndex(x=>x.pid===pid);
  if(m.t==="hello"){
    const name=String(m.name||"").trim().slice(0,20)||"Joueur";
    if(i<0){if(H.players.length>=12){mqPub(pid,{t:"view",v:{scr:"error",msg:"La partie est pleine (12 joueurs maximum).",seq:-1}});return}H.players.push({pid,name,on:true,seen:Date.now()});i=H.players.length-1}
    const p=H.players[i];p.name=name;p.on=true;p.seen=Date.now();
    /* avatar demandé par le joueur ; déjà pris (ou ancien jeu sans avatar) : on lui en donne un libre */
    Object.assign(p,lookOu(m.look||(AVA[p.a]?p:null),H.players.filter(x=>x!==p&&AVA[x.a])));onPush();return;
  }
  if(i<0){mqPub(pid,{t:"who"});return}
  const p=H.players[i];p.seen=Date.now();
  if(!p.on){p.on=true;onPush();return}
  if(m.t==="ping"){if(m.seq!==p.seq)sendView(i);else mqPub(pid,{t:"pong"});return}
  if(i>0)onAct(i,m);
}
function sendView(i){const H=ON.H,p=H.players[i],v=viewFor(i);v.seq=p.seq=++H.seq;mqPub(p.pid,{t:"view",v})}
function onSend(m){if(ON.role==="host")onAct(0,m);else gSend(m)}
function onPush(){
  const H=ON.H;if(!H)return;
  H.players.forEach((p,i)=>{if(i===0){onView(viewFor(0));if(S.scr==="online")onRender()}else if(ON.cli)sendView(i)});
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
  if(g.type==="qz"&&m.t==="ans"&&!g.done&&!g.show&&(g.alive||g.ids).includes(i)&&g.ans[i]==null){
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
  const live=(g.alive||g.ids).filter(k=>H.players[k].on);
  if(g.type==="qz"&&!g.done&&!g.show&&live.every(k=>g.ans[k]!=null)){const pos=g.pos;setTimeout(()=>{if(H.g===g)g.sd?sdEnd(pos):qzNext(pos)},900)}
  if(g.type==="imp"&&g.ph==="role"&&live.every(k=>g.ready[k])){g.ph="talk";onPush()}
  if(g.type==="imp"&&g.ph==="vote"&&live.every(k=>g.votes[k]!=null))impTally();
}
function qzStart(){
  const H=ON.H,st=H.set,ids=onlineIds();
  if(st.lvl===4)return sdStart(ids);
  let pool=DATA.qz.map((q,i)=>i).filter(i=>DATA.qz[i].l===st.lvl+1&&(st.cat==="tout"||DATA.qz[i].c===st.cat));
  let order=fresh("qz",pool,FK.qz).slice(0,st.n);markSeen("qz",order,FK.qz);order=shuffle(order);
  H.g={type:"qz",id:Date.now(),ids,order,opts:order.map(()=>shuffle([0,1,2,3])),pos:0,ans:{},hist:[],lvl:st.lvl,cat:st.cat,deadline:0,done:false};
  qzArm();onPush();
}
/* chrono de la question en cours (0 = pas de chrono) ; 800 ms de marge pour le temps de trajet des messages */
const qzT=g=>g.sd?sdTime(sdLvl(g.pos)):LV[g.lvl].t||0;
function qzArm(){const g=ON.H.g,t=qzT(g);g.deadline=t?Date.now()+t*1000+800:0}
function qzNext(pos){
  const g=ON.H.g;if(!g||g.type!=="qz"||g.done||g.pos!==pos)return;
  if(g.sd)return g.show?sdGo():sdEnd(pos);
  g.ids.forEach(k=>{if(g.ans[k]==null)g.ans[k]=-1});
  g.hist.push({i:g.order[g.pos],r:{...g.ans}});g.pos++;g.ans={};
  if(g.pos>=g.order.length){g.done=true;g.stamp=Date.now()}else qzArm();
  onPush();
}
/* ----- mort subite : même question pour tous, une erreur (ou pas de réponse) = éliminé ----- */
function sdStart(ids){
  const H=ON.H,cat=H.set.cat,pools=sdPools(DATA.qz.map((q,i)=>i).filter(i=>cat==="tout"||DATA.qz[i].c===cat));
  H.g={type:"qz",sd:true,id:Date.now(),ids,alive:ids.slice(),pools,order:[],opts:[],pos:0,ans:{},hist:[],lvl:4,cat,deadline:0,done:false,show:false,fell:[]};
  sdDeal();onPush();
}
function sdDeal(){
  const g=ON.H.g,q=sdTake(g.pools,sdLvl(g.pos));if(q==null)return false;
  g.order.push(q);g.opts.push(shuffle([0,1,2,3]));g.ans={};g.show=false;qzArm();return true;
}
const sdOver=g=>!g.alive.length||(g.ids.length>1&&g.alive.length<=1);
/* fin d'une question : on montre la bonne réponse et les éliminés pendant quelques secondes */
function sdEnd(pos){
  const g=ON.H&&ON.H.g;if(!g||!g.sd||g.done||g.show||g.pos!==pos)return;
  const q=DATA.qz[g.order[pos]];g.alive.forEach(k=>{if(g.ans[k]==null)g.ans[k]=-1});
  g.hist.push({i:g.order[pos],r:{...g.ans}});
  g.fell=g.alive.filter(k=>!right(q,g.ans[k]));g.alive=g.alive.filter(k=>!g.fell.includes(k));
  g.show=true;g.deadline=Date.now()+5000;onPush();
}
function sdGo(){
  const g=ON.H.g;
  if(!sdOver(g)){g.pos++;if(sdDeal())return onPush()}
  g.done=true;g.show=false;onPush();
}
function impStart2(){
  const H=ON.H,st=H.set,ids=onlineIds();if(ids.length<3)return;
  const pair=pickPair(st.kind);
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
  const base={code:ON.code,ready:H.ready,me:i,host:i===0,set:H.set,players:ps.map((p,k)=>({k,n:p.name,a:p.a,c:p.c,on:p.on,sc:H.sc[p.pid]||0}))};
  if(!g)return {...base,scr:"lobby"};
  const inG=g.ids.includes(i);
  if(g.type==="qz"){
    if(g.done){
      const rk=g.ids.map(k=>({k,n:nm(k),s:g.hist.filter(h=>right(DATA.qz[h.i],h.r[k])).length})).sort((a,b)=>b.s-a.s);
      const mine=inG?g.hist.filter(h=>h.r[i]!=null).map(h=>{const q=DATA.qz[h.i];return {q:q.q,kind:q.t,ok:right(q,h.r[i]),a:txt(q,h.r[i]),sol:sol(q)}}):[];
      return {...base,scr:"qzend",rk,mine,sd:!!g.sd,total:g.hist.length,inG,lvl:g.lvl,cat:g.cat};
    }
    const q=DATA.qz[g.order[g.pos]],perm=g.opts[g.pos],lab=[q.a].concat(q.w||[]);
    const sd=g.sd?{sd:true,d:sdLvl(g.pos),out:inG&&!g.alive.includes(i),vies:g.ids.map(k=>({k,n:nm(k),al:g.alive.includes(k)}))}:{};
    if(g.show)return {...base,...sd,scr:"sdshow",g:g.id,inG,kind:q.t,text:q.q,cat:q.c,lvl:g.lvl,n:g.pos+1,sol:sol(q),a:g.ans[i]!=null?txt(q,g.ans[i]):null,ok:g.ans[i]!=null&&right(q,g.ans[i]),fell:g.fell.map(nm),over:sdOver(g)};
    const ms=g.deadline?Math.max(0,g.deadline-800-Date.now()):null;
    const opts=q.t==="vf"?null:q.t==="ordre"?perm.map(k=>q.items[k].n):perm.map(k=>lab[k]);
    return {...base,...sd,scr:"qz",g:g.id,ms,t:qzT(g),inG,kind:q.t,text:q.q,cat:q.c,opts,n:g.pos+1,total:g.order.length,done:g.ans[i]!=null,cnt:Object.keys(g.ans).length,need:(g.alive||g.ids).length,left:ms?Math.ceil(ms/1000):0,lvl:g.lvl};
  }
  const what=WHAT(g.kind);
  if(g.ph==="role")return {...base,scr:"imp-role",inG,word:!inG?null:i===g.bad?(g.hard?null:g.fake):g.word,evil:inG&&i===g.bad&&g.hard,what,ready:!!g.ready[i],cnt:Object.keys(g.ready).length,need:g.ids.length};
  if(g.ph==="talk")return {...base,scr:"imp-talk",what,order:g.ids.map((_,k)=>g.ids[(g.first+k)%g.ids.length]).map(k=>({k,n:nm(k)}))};
  if(g.ph==="vote")return {...base,scr:"imp-vote",inG,cands:g.ids.filter(k=>k!==i).map(k=>({k,n:nm(k)})),voted:g.votes[i]??null,cnt:Object.keys(g.votes).length,need:g.ids.length};
  if(g.ph==="last")return {...base,scr:"imp-last",isBad:i===g.bad,inG,bad:nm(g.bad),badK:g.bad,what};
  return {...base,scr:"imp-end",caught:g.pick===g.bad,guess:g.guess,pick:g.pick,pickN:g.pick>=0?nm(g.pick):null,bad:nm(g.bad),badK:g.bad,word:g.word,fake:g.hard?null:g.fake,what,tally:g.ids.map(k=>({k,n:nm(k),v:(g.tally&&g.tally[k])||0}))};
}
/* ----- côté invité ----- */
function gSend(m){try{ON.cli&&ON.cli.publish(TOP(ON.code)+"/h",JSON.stringify({...m,from:onPid()}),{qos:1})}catch(e){}}
const gHello=()=>gSend({t:"hello",name:ON.myName,look:look(0)});
async function onJoin(code,name){
  if(!onOK())return onErr("Le jeu en ligne ne marche pas sur ce navigateur.");
  code=code.toUpperCase();if(CODEA.indexOf(code[0])<0)return onErr("Ce code n'existe pas. Vérifie les 5 lettres.");
  onClose();ON.role="guest";ON.myName=name;ON.code=code;ON.seq=0;ON.away=false;ON.view={scr:"connecting"};onRender();onWake();
  let cli;try{cli=await mqConnect(BROKERS[brokerOf(code)])}catch(e){return onErr("Impossible de joindre le serveur de jeu. Vérifie ta connexion internet et réessaie.")}
  if(ON.role!=="guest"||ON.code!==code){cli.end(true);return}
  ON.cli=cli;ON.lastHost=Date.now();
  cli.subscribe(TOP(code)+"/p/"+onPid(),{qos:1});
  cli.on("message",(t,buf)=>{
    let m;try{m=JSON.parse(buf.toString())}catch(e){return}
    ON.lastHost=Date.now();if(ON.away){ON.away=false;onRender()}
    if(m.t==="view"){ON.seq=m.v.seq;onView(m.v);onRender()}
    else if(m.t==="who")gHello();
    else if(m.t==="closed"){onClose();ON.view={scr:"lost",closed:true};onRender()}
  });
  cli.on("connect",()=>{if(ON.seq)gSend({t:"ping",seq:-1})}); /* reconnexion : on redemande l'état */
  const t0=Date.now();gHello();
  clearInterval(ON.tick);ON.tick=setInterval(()=>{
    if(!ON.seq){
      if(Date.now()-t0>15000){onClose();onErr("Partie introuvable. Vérifie le code (5 lettres) et que l'hôte a bien laissé son salon ouvert.")}
      else gHello();
      return;
    }
    gSend({t:"ping",seq:ON.seq});
    const away=Date.now()-ON.lastHost>9000;if(away!==ON.away){ON.away=away;onRender()}
  },2500);
}
/* ----- affichage commun (hôte et invités) ----- */
let onSel=null,onKey="";
function onRender(){
  onRender0();
  const st=ON.view&&ON.view.scr,b=$("onb");
  if(["connecting","error","lost","join","joincode"].includes(st)||!b)return;
  const down=ON.role==="guest"?ON.away:ON.role==="host"&&ON.cli&&!ON.cli.connected;
  if(down)b.insertAdjacentHTML("afterbegin",`<p class="netwarn">${ON.role==="guest"?"Connexion avec l'hôte perdue… reconnexion automatique en cours.":"Connexion au serveur perdue… reconnexion automatique en cours."}</p>`);
}
function onRender0(){
  show("online");const v=ON.view||{scr:"connecting"},b=$("onb");
  const key=v.scr+"|"+(v.n||"");if(key!==onKey){onKey=key;onSel=null}
  clearInterval(ON.cd);
  const lk=k=>{const p=v.players&&v.players[k];return p&&AVA[p.a]&&COL[p.c]?p:{a:k%AVA.length,c:k%COL.length}};
  const who=(k,n)=>`${avatar(lk(k))}${esc(n)}`;
  const moi=`<button type="button" class="avb" data-look aria-label="Changer mon avatar">${ava(0)}</button>`;
  const chg='<div class="acts" style="margin:6px 0 14px"><button data-a="look">Changer mon avatar</button></div>';
  if(LK&&!["join","joincode","lobby"].includes(v.scr))closeLook();
  const plist=v.players?`<div class="chips" style="justify-content:center;margin:10px 0">${v.players.map(p=>`<span class="chip"${p.on?"":' style="opacity:.45"'}>${who(p.k,p.n)}${p.k===0?" 👑":""}</span>`).join("")}</div>`:"";
  const board=v.players&&v.players.some(p=>p.sc)?`<h3 class="sec">Scores de l'Imposteur</h3><ol class="isc">${v.players.slice().sort((a,c)=>c.sc-a.sc).map(p=>`<li><span>${who(p.k,p.n)}</span><span>${p.sc} pt${p.sc>1?"s":""}</span></li>`).join("")}</ol>`:"";
  const wait=t=>`<p class="lead">${t}</p><div class="drum"><i></i><i></i><i></i></div>`;
  const first=v.scr!==ON.lastScr;ON.lastScr=v.scr;
  if(v.scr==="joincode"){
    b.innerHTML=`<h2>Rejoindre une partie</h2><p class="lead">Demande le code à 5 lettres à la personne qui a créé la partie (il s'affiche dans son salon).</p><form id="onjf"><label class="lbl" for="oncode">Code de la partie</label><div class="pl"><input id="oncode" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" value="${esc(ON.joinCode||"")}"></div><label class="lbl" for="onname">Ton prénom</label><div class="pl">${moi}<input id="onname" maxlength="20" placeholder="Ton prénom" value="${esc(P()[0]||"")}"></div><p class="err" id="onerr" hidden></p><div class="acts"><button class="main" type="submit">Rejoindre ✦</button></div></form>`;
    return;
  }
  if(v.scr==="join"){
    b.innerHTML=`<h2>Rejoindre la partie</h2><p class="lead">Code de la partie : <b>${esc(ON.joinCode||"")}</b></p><form id="onjf"><div class="pl">${moi}<input id="onname" maxlength="20" placeholder="Ton prénom" value="${esc(P()[0]||"")}" aria-label="Ton prénom"></div><div class="acts"><button class="main" type="submit">Rejoindre ✦</button></div></form>`;
    return;
  }
  if(v.scr==="connecting"){b.innerHTML=`<h2>Connexion…</h2>${wait("Connexion à la partie en cours.")}`;return}
  if(v.scr==="error"){b.innerHTML=`<h2>Oups</h2><p class="lead">${esc(v.msg)}</p><div class="acts">${ON.role==="guest"?'<button class="main" data-a="retry">Réessayer avec un code</button>':""}<button${ON.role==="guest"?"":' class="main"'} data-a="leave">Retour</button></div>`;return}
  if(v.scr==="lost"){b.innerHTML=`<h2>${v.closed?"Partie terminée":"Connexion perdue"}</h2><p class="lead">${v.closed?"L'hôte a fermé la partie.":"L'hôte a quitté la partie ou la connexion a été coupée."}</p><div class="acts"><button class="main" data-a="rejoin">Se reconnecter</button><button data-a="leave">Quitter</button></div>`;return}
  if(v.scr==="lobby"){
    const st=v.set,seg=(k,opts)=>`<div class="seg" data-o="${k}">${opts.map(([val,t])=>`<button data-v="${val}" class="${String(st[k])===String(val)?"on":""}"${k==="cat"&&CATC[val]?` style="--c:${CATC[val]}"`:""}>${t}</button>`).join("")}</div>`;
    let h=`<h2>Salon de jeu</h2>`;
    if(v.host){
      h+=v.ready?`<p class="lead">Les autres joueurs scannent ce QR code avec l'appareil photo de leur téléphone.</p><div class="qrbox">${onQR()}</div><p class="lead" style="margin-top:10px">Pas à côté de toi ? Envoie-leur le lien, ou donne-leur le code à taper dans « Rejoindre une partie » :<br><b class="code">${esc(v.code)}</b></p><div class="acts" style="margin-top:6px"><button data-a="share">📤 Partager</button><button data-a="copylink">🔗 Copier le lien</button><button data-a="copycode">Copier le code</button></div><p class="shared" id="shared"></p>`:wait("Création de la partie…");
      h+=`<h3 class="sec">Joueurs (${v.players.filter(p=>p.on).length})</h3>${plist}${chg}`;
      h+=`<div class="opts"><div><h3>Jeu</h3>${seg("game",[["qz","Quiz Disney"],["imp","L'Imposteur"]])}</div>`;
      if(st.game==="qz")h+=`<div><h3>Niveau</h3>${seg("lvl",LV.map((l,k)=>[k,l.n]))}</div><div><h3>Catégorie</h3>${seg("cat",[["tout","Toutes"]].concat(Object.entries(CATS.qz).map(([k,c])=>[k,c[0]])))}</div>${st.lvl===4?`<p class="lead" style="margin:0">Tout le monde a la même question. Une erreur et tu es éliminé·e : le dernier en vie gagne ! De plus en plus dur, avec un chrono à partir de la question 11.</p>`:`<div><h3>Questions</h3>${seg("n",[[10,"10"],[20,"20"],[50,"50"]])}</div>`}`;
      else h+=`<div><h3>Mots secrets</h3>${seg("kind",[["films","Films"],["persos","Personnages"],["mix","Mélange"]])}</div><div><h3>L'imposteur…</h3>${seg("hard",[["false","reçoit un mot proche"],["true","ne reçoit aucun mot"]])}</div>`;
      const n=v.players.filter(p=>p.on).length,okN=st.game==="qz"?n>=1:n>=3;
      h+=`</div><div class="acts"><button class="main" data-a="start" ${okN&&v.ready?"":"disabled"}>Lancer la partie ✦</button></div>${okN?"":`<p class="lead">Il faut au moins 3 joueurs connectés pour l'Imposteur.</p>`}`;
    }else h+=`<p class="lead">Tu es dans la partie <b>${esc(v.code)}</b> !</p>${plist}${chg}${wait("En attente que l'hôte lance la partie…")}`;
    b.innerHTML=h+board;return;
  }
  if(v.scr==="qz"||v.scr==="sdshow"){
    const show=v.scr==="sdshow",vies=v.sd&&v.vies.length>1?`<div class="alive" style="margin:0 0 14px">${v.vies.map(x=>`<span class="${x.al?"":"dead"}">${x.al?avatar(lk(x.k)):"☠️ "}${esc(x.n)}</span>`).join("")}</div>`:"";
    const hostBar=v.host?`${v.sd&&!show?'<p class="lead" style="margin-bottom:0">Passer élimine ceux qui n\'ont pas encore répondu.</p>':""}<div class="acts"><button data-a="skip">${show?(v.over?"Voir les résultats":"Question suivante"):v.sd?"Passer":"Passer à la question suivante"}</button><button data-a="lobby">Arrêter la partie</button></div>`:"";
    const top=`<div class="bar"><span>${esc(LV[v.lvl].n)}${v.sd?" · niveau "+esc(LVN[v.d-1]):""} · ${esc(CATS.qz[v.cat][0])}</span><span>Question ${v.n}${v.sd?"":" / "+v.total}</span></div><div class="prog"><i style="width:${v.sd?v.d/4*100:(v.n-1)/v.total*100}%"></i></div>${!show&&ON.end?`<div class="timer"><div><i id="ontb" style="width:${onLeft()/(v.t||LV[v.lvl].t)*100}%"></i></div><b id="ontt">${onLeft()} s</b></div>`:""}${vies}`;
    if(show){
      const moi2=!v.inG||v.a==null?"":v.ok?"Bien joué, tu restes en vie !":"Éliminé·e…",f=v.fell;
      const t=moi2||(f.length?`${f.map(esc).join(", ")} ${f.length>1?"tombent":"tombe"} !`:"Tout le monde survit !");
      b.innerHTML=top+`<h2>${t}</h2><div class="qcard" style="--c:${CATC[v.cat]}"><span class="kind">Bonne réponse</span><p class="${v.kind==="emoji"?"emo":""}">${esc(v.text)}</p></div><p class="lead"><b>${esc(v.sol)}</b></p>${v.a!=null&&!v.ok?`<p class="lead">Ta réponse : ${esc(v.a)}</p>`:""}${moi2&&v.vies.length>1?`<p class="lead">${f.length?(f.length>1?"Éliminés : ":"Éliminé·e : ")+f.map(esc).join(", "):"Personne n'est éliminé."}</p>`:""}<p class="lead">${v.over?"Place aux résultats…":"La suite arrive…"}</p>`+hostBar;
      if(first){if(v.a!=null)play(v.ok?"good":"bad");scrollTo(0,0)}
      return;
    }
    if(v.out){b.innerHTML=top+`<div class="qcard" style="--c:${CATC[v.cat]}"><span class="kind">${KIND[v.kind]}</span><p class="${v.kind==="emoji"?"emo":""}">${esc(v.text)}</p></div><p class="lead">Tu es éliminé·e, mais tu peux suivre la fin de la partie.<br>${v.cnt} / ${v.need} ont répondu</p>`+hostBar;onCount(v);return}
    if(!v.inG){b.innerHTML=top+wait("Partie en cours : tu joueras à la prochaine !")+hostBar;return}
    if(v.done){b.innerHTML=top+`<div class="qcard" style="--c:${CATC[v.cat]}"><span class="kind">Réponse envoyée ✓</span><p>On attend les autres…</p></div><p class="lead">${v.cnt} / ${v.need} ont répondu</p>`+hostBar;onCount(v);return}
    let ans="",cls="ans";
    if(v.kind==="vf"){cls+=" vf";ans=[true,false].map(x=>`<button class="an${onSel===x?" sel":""}" data-v="${x}">${x?"Vrai":"Faux"}</button>`).join("")}
    else if(v.kind==="ordre"){cls+=" ordre";const s=Array.isArray(onSel)?onSel:[];ans=v.opts.map((o,j)=>{const r=s.indexOf(j);return `<button class="an${r>=0?" rk":""}" data-v="${j}"><i>${r>=0?r+1:""}</i>${esc(o)}</button>`}).join("")}
    else ans=v.opts.map((o,j)=>`<button class="an${onSel===j?" sel":""}" data-v="${j}"><i>${"ABCD"[j]}</i>${esc(o)}</button>`).join("");
    const ok=v.kind==="ordre"?Array.isArray(onSel)&&onSel.length===4:onSel!=null;
    b.innerHTML=top+`<div class="qcard" style="--c:${CATC[v.cat]}"><span class="kind">${KIND[v.kind]}</span><p class="${v.kind==="emoji"?"emo":""}">${esc(v.text)}</p></div><div class="${cls}" id="onans">${ans}</div><div class="acts">${v.kind==="ordre"&&Array.isArray(onSel)&&onSel.length?'<button data-a="reset">Recommencer l\'ordre</button>':""}<button class="main" data-a="send" ${ok?"":"disabled"}>Valider ✓</button></div><p class="lead">${v.cnt} / ${v.need} ont répondu</p>`+hostBar;
    onCount(v);return;
  }
  if(v.scr==="qzend"){
    const best=v.rk.length?v.rk[0].s:0,top=v.rk.filter(x=>x.s===best),mineS=v.rk.find(x=>x.k===v.me);
    let h=`<h2>${top.length>1?"Égalité !":"Et le gagnant est…"}</h2><div class="gagne reveal">${top.map(x=>avatar(lk(x.k))).join("")}</div><div class="big reveal">${top.map(x=>esc(x.n)).join(" & ")}</div>`;
    if(mineS)h+=`<p class="lead">${v.sd?`Tu as tenu <b>${mineS.s} question${mineS.s>1?"s":""}</b>`:`Ton score : <b>${mineS.s} / ${v.total}</b>`}</p>`;
    h+=`<div class="podium">${v.rk.map(x=>{const r=v.rk.findIndex(y=>y.s===x.s)+1;return `<div class="pod${r===1?" first":""}"><span class="rk">${r}</span><div><div class="nm">${who(x.k,x.n)}</div><div class="bar2"><i style="width:${v.total?x.s/v.total*100:0}%;background:${COL[lk(x.k).c]}"></i></div></div><span class="pt">${x.s}${v.sd?"":" / "+v.total}</span></div>`}).join("")}</div>`;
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
  if(!ON.end)return;let old=onLeft();const t=v.t||LV[v.lvl].t;
  ON.cd=setInterval(()=>{const l=onLeft();if(l===old)return;old=l;const bi=$("ontb"),bt=$("ontt");if(bi)bi.style.width=l/t*100+"%";if(bt)bt.textContent=l+" s";if(!l)clearInterval(ON.cd)},200);
}
/* marge blanche de 4 cases tout autour (4 × 6 = 24) : la norme des QR codes, sans elle certains téléphones ne le lisent pas */
function onQR(){
  try{const q=qrcode(0,"M");q.addData(onURL());q.make();return q.createSvgTag({cellSize:6,margin:24,scalable:true})}catch(e){return "<p>QR code indisponible</p>"}
}
$("onb").addEventListener("submit",e=>{e.preventDefault();
  const c=$("oncode")?$("oncode").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,""):ON.joinCode,n=$("onname").value.trim(),er=$("onerr");
  const bad=!c||c.length<4?"Tape le code de la partie (5 lettres).":!n?"Écris ton prénom.":"";
  if(er){er.textContent=bad;er.hidden=!bad}if(bad)return;
  ON.joinCode=c;if(!P()[0]){S.players=[n];LS.set("dq-players",S.players)}onJoin(c,n)});
$("onb").addEventListener("input",e=>{if(e.target.id==="oncode"){const v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(v!==e.target.value)e.target.value=v}});
function onShared(t){const el=$("shared");if(el){el.textContent=t;clearTimeout(el._t);el._t=setTimeout(()=>el.textContent="",3000)}}
async function onCopy(txt,msg){try{await navigator.clipboard.writeText(txt);onShared(msg)}catch(e){onShared("À copier : "+txt)}}
$("onb").addEventListener("click",e=>{
  const bt=e.target.closest("button");if(!bt||bt.disabled)return;
  /* avant de rejoindre : on change juste le bouton, pour garder ce qui est déjà tapé */
  if(bt.dataset.look!=null)return openLook("",look(0),[],l=>{S.looks[0]=l;saveLooks();if(bt.isConnected)bt.innerHTML=ava(0)});
  if(bt.closest("form"))return;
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
  else if(a==="share"){const url=onURL(),text=`Rejoins ma partie Minuit Pile ! Code : ${ON.code}`;
    if(navigator.share){navigator.share({title:"Minuit Pile",text,url}).catch(()=>{})}else onCopy(text+"\n"+url,"Lien copié ! Colle-le dans ta conversation.")}
  else if(a==="copycode")onCopy(ON.code,"Code copié !");
  else if(a==="copylink")onCopy(onURL(),"Lien copié ! Colle-le dans ta conversation.");
  else if(a==="retry"){onClose();ON.role=null;onJoinScreen()}
  else if(a==="look"){const p=v.players[v.me];
    openLook("",{a:p.a,c:p.c},v.players.filter(x=>x!==p),l=>{S.looks[0]=l;saveLooks();
      if(ON.role==="host"&&ON.H){Object.assign(ON.H.players[0],lookOu(l,ON.H.players.slice(1)));onPush()}else if(ON.role==="guest")gHello()})}
  else if(a==="leave")onLeave();
  else if(a==="rejoin"){const n=ON.myName||P()[0]||"Joueur";onJoin(ON.code,n)}
  else if(a)onSend({t:a});
});
$("onhost").addEventListener("click",()=>{onHost()});
function onJoinScreen(){ON.view={scr:"joincode"};S.scr="online";draw();scrollTo(0,0);setTimeout(()=>{const c=$("oncode");if(c&&!c.value)c.focus()},50)}
$("joinbtn").addEventListener("click",onJoinScreen);
$("onjoin2").addEventListener("click",onJoinScreen);
