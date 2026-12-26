// quiz-logique.js — Règles du Quiz et du Tu préfères : réponses, tirage des questions, chrono, mort subite

/* ---------- réponses ---------- */
function right(q,r){if(r==null||r===-1)return false;if(q.t==="vf")return r===q.a;if(q.t==="ordre")return r.join()==="0,1,2,3";return r===0}
function txt(q,r){
  if(r===-1||r==null)return "temps écoulé";
  if(q.t==="vf")return r?"Vrai":"Faux";
  if(q.t==="ordre")return r.map(k=>q.items[k].n).join(" → ");
  return r===0?q.a:q.w[r-1];
}
function sol(q){if(q.t==="vf")return q.a?"Vrai":"Faux";if(q.t==="ordre")return q.items.map(x=>`${x.n} (${x.y})`).join(" → ");return q.a}

/* ---------- partie ---------- */
/* mort subite : questions rangées par niveau, puis tirage au niveau d (ou au plus proche s'il n'en reste plus) */
function sdPools(ids){const p={1:[],2:[],3:[],4:[]};fresh("qz",ids,FK.qz).reverse().forEach(i=>p[DATA.qz[i].l].push(i));return p}
function sdTake(pools,d){
  const x=[d,d-1,d-2,d-3,d+1,d+2,d+3].find(x=>pools[x]&&pools[x].length);if(!x)return null;
  const q=pools[x].pop();markSeen("qz",[q],FK.qz);return q;
}
function sdPick(){
  const q=sdTake(S.pools,SDL());if(q==null)return false;
  S.order.push(q);S.opts.push(shuffle([0,1,2,3]));S.k=S.order.length-1;return true;
}
function deal(cat){
  if(SD()){const pools=sdPools(pool(cat));
    Object.assign(S,{scr:"play",cat,order:[],opts:[],pools,k:0,alive:P().map(()=>true),pos:0,turn:0,cur:[],sel:null,shown:false,hist:[],saved:false,revealed:false});
    sdPick();S.left=T();return}
  let order=fresh(S.mode,pool(cat),FK[S.mode]);const np=P().length;
  if(SPLIT()){const per=Math.max(1,Math.min(S.len||1e9,Math.floor(order.length/np)));order=order.slice(0,per*np)}else if(S.len)order=order.slice(0,S.len);
  markSeen(S.mode,order,FK[S.mode]);order=shuffle(order);
  Object.assign(S,{scr:"play",cat,order,opts:order.map(()=>shuffle([0,1,2,3])),pos:0,turn:0,cur:[],sel:null,shown:false,hist:[],left:T(),saved:false,revealed:false});
}
function stopT(){clearInterval(tick);tick=null}
function startT(){stopT();if(S.scr!=="play"||!T()||S.shown)return;tick=setInterval(()=>{S.left--;if(S.left<=0){stopT();commit(-1)}else drawTimer()},1000)}
function drawTimer(){const t=T();$("timer").hidden=!t||S.shown;if(t){$("tb").style.width=(S.left/t*100)+"%";$("tt").textContent=S.left+" s"}}
function select(v){
  if(S.scr!=="play"||S.shown)return;
  const q=D()[S.order[K()]];
  if(S.mode==="qz"&&q.t==="ordre"){
    const a=Array.isArray(S.sel)?S.sel.slice():[];const k=a.indexOf(v);
    if(k>=0)a.splice(k,1);else if(a.length<4)a.push(v);
    S.sel=a;
  }else S.sel=v;
  draw();
}
function ready(){const q=D()[S.order[K()]];if(S.sel==null)return false;if(S.mode==="qz"&&q.t==="ordre")return S.sel.length===4;return true}
function commit(v){
  if(S.scr!=="play"||S.shown)return;
  stopT();
  S.sel=null;
  if(SD()){S.hist.push({i:S.order[K()],who:S.turn,r:v});if(!right(D()[S.order[K()]],v))S.alive[S.turn]=false;S.shown=true;fx="answer";draw();return}
  if(S.mode==="qz")S.hist.push({i:S.order[K()],who:S.turn,r:v});else S.cur[S.turn]=v;
  if(S.turn<P().length-1){S.turn++;S.left=T();draw();startT();return}
  if(S.mode==="tp")S.hist.push({i:S.order[S.pos],r:S.cur.slice()});
  if(P().length===1){S.shown=true;fx="answer";draw()}else next();
}
function sdNext(){
  let j=-1;for(let t=S.turn+1;t<P().length;t++)if(S.alive[t]){j=t;break}
  if(j<0){const n=S.alive.filter(Boolean).length;if(n===0||(P().length>1&&n<=1)){go("recap");return}
    S.pos++;j=S.alive.indexOf(true)}
  S.turn=j;S.sel=null;S.shown=false;
  if(!sdPick()){go("recap");return}
  S.left=T();draw();startT();scrollTo(0,0);
}
function next(){if(SD())return sdNext();S.pos++;S.turn=0;S.cur=[];S.sel=null;S.shown=false;S.left=T();draw();startT();scrollTo(0,0)}
function skip(){S.pos++;S.turn=0;S.cur=[];S.sel=null;S.shown=false;S.left=T();draw();startT()}
function go(scr){stopT();S.scr=scr;draw();scrollTo(0,0)}
