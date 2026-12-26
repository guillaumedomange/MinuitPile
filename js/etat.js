// etat.js — Sauvegarde locale, données chargées et état de la partie

const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let DATA={tp:[],qz:[]},tick=null;
/* ---------- variété : ce qui a été vu récemment repasse en dernier ---------- */
const hid=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h*33)^t.charCodeAt(i))>>>0;return h.toString(36)};
const FK={
  qz:i=>{const q=DATA.qz[i];return hid(q.q+"|"+(q.a!=null?q.a:q.items.map(x=>x.n).join()))},
  tp:i=>hid(DATA.tp[i].a+"|"+DATA.tp[i].b)};
function fresh(k,ids,idf){const s=LS.get("dq-seen-"+k,{});return shuffle(ids).sort((a,b)=>(s[idf(a)]||0)-(s[idf(b)]||0))}
function markSeen(k,ids,idf){
  const s=LS.get("dq-seen-"+k,{});let c=LS.get("dq-seenc-"+k,0);ids.forEach(i=>{s[idf(i)]=++c});
  const e=Object.entries(s);if(e.length>2000){e.sort((a,b)=>a[1]-b[1]).slice(0,e.length-2000).forEach(([x])=>delete s[x])}
  LS.set("dq-seen-"+k,s);LS.set("dq-seenc-"+k,c);
}
function pickPair(kind){
  const list=kind==="mix"?DATA.imp.films.concat(DATA.imp.persos):DATA.imp[kind],idf=i=>hid(list[i].join("|"));
  const i=fresh("imp",list.map((_,k)=>k),idf)[0];markSeen("imp",[i],idf);return shuffle(list[i]);
}

let S={scr:"splash",players:LS.get("dq-players",[""]),mode:"tp",lvl:0,len:0};
const P=()=>S.players;
const SD=()=>S.mode==="qz"&&S.lvl===4;
/* mort subite : niveau (1 à 4) selon le nombre de questions passées, et chrono de ce niveau */
const sdLvl=pos=>Math.min(4,1+Math.floor((pos||0)/5));
const sdTime=d=>d>=4?10:d>=3?15:0;
const SDL=()=>sdLvl(S.pos);
const T=()=>S.mode!=="qz"?0:SD()?sdTime(SDL()):LV[S.lvl].t;
const D=()=>DATA[S.mode];
const SPLIT=()=>S.mode==="qz"&&P().length>1;
const K=()=>SD()?S.k:SPLIT()?S.pos*P().length+S.turn:S.pos;
const ROUNDS=()=>SD()?Infinity:SPLIT()?S.order.length/P().length:S.order.length;
const pool=cat=>D().map((q,i)=>i).filter(i=>(S.mode==="tp"||SD()||D()[i].l===S.lvl+1)&&(cat==="tout"||D()[i].c===cat));
