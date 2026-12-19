// etat.js — Sauvegarde locale, données chargées et état de la partie

const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let DATA={tp:[],qz:[]},tick=null;
let S={scr:"splash",players:LS.get("dq-players",[""]),mode:"tp",lvl:0,len:0};
const P=()=>S.players;
const SD=()=>S.mode==="qz"&&S.lvl===4;
const SDL=()=>Math.min(4,1+Math.floor((S.pos||0)/5));
const T=()=>S.mode!=="qz"?0:SD()?(SDL()>=4?10:SDL()>=3?15:0):LV[S.lvl].t;
const D=()=>DATA[S.mode];
const dot=i=>`<span class="dot" style="background:${COL[i%6]}"></span>`;
const SPLIT=()=>S.mode==="qz"&&P().length>1;
const K=()=>SD()?S.k:SPLIT()?S.pos*P().length+S.turn:S.pos;
const ROUNDS=()=>SD()?Infinity:SPLIT()?S.order.length/P().length:S.order.length;
const pool=cat=>D().map((q,i)=>i).filter(i=>(S.mode==="tp"||SD()||D()[i].l===S.lvl+1)&&(cat==="tout"||D()[i].c===cat));
