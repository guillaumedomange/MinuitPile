// decor.js — Décor de l'écran d'accueil : des objets de contes dessinés pour le jeu, autour du titre

const DECO=["lampe","rose","pantoufle","pomme","couronne","crochet","ballons","guitare","flocon","carrosse","poisson","coquillage","theiere","montre","arc","baguette","livre","bateau","lanterne","champignon"];
/* place les objets en quinconce sur tout l'écran, sauf là où se trouvent le titre, les boutons et le château */
function deco(){
  const box=$("deco");box.innerHTML="";
  if(S.scr!=="splash")return;
  const W=document.documentElement.clientWidth,H=Math.max(innerHeight,Math.ceil($("splash").getBoundingClientRect().bottom+scrollY));
  box.style.height=H+"px";
  const pas=W<600?70:104,cols=Math.max(4,Math.round(W/pas)),rows=Math.max(5,Math.round(H/pas)),cw=W/cols,ch=H/rows,t=Math.min(cw,ch)*.8;
  const libre=[...$("splash").children,$("aud")].map(e=>e.getBoundingClientRect()).filter(r=>r.width).map(r=>({l:r.left-6,r:r.right+6,t:r.top+scrollY-10,b:r.bottom+scrollY+10}));
  /* le château (assets/images/chateau.svg, 320 de haut) reste dégagé : rien devant lui ni devant le lac */
  const sc=$("castle").getBoundingClientRect(),k=Math.max(sc.width/1600,sc.height/320),bas=H-320*k;
  libre.push({l:W/2-125*k,r:W/2+125*k,t:bas+25*k,b:H},{l:0,r:W,t:bas+150*k,b:H});
  let suite=[],h="";
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const cx=(x+.5+(y%2?.22:-.22))*cw,cy=(y+.5)*ch,m=t/2;
    if(cx-m<2||cx+m>W-2||libre.some(r=>cx+m>r.l&&cx-m<r.r&&cy+m>r.t&&cy-m<r.b))continue;
    if(!suite.length)suite=shuffle(DECO);
    h+=`<svg style="left:${cx-m}px;top:${cy-m}px;width:${t}px;height:${t}px;rotate:${(Math.random()*30-15).toFixed(0)}deg;animation-delay:-${(Math.random()*6).toFixed(1)}s"><use href="assets/images/objets.svg#${suite.pop()}"/></svg>`;
  }
  box.innerHTML=h;
}
{let w=0,t=null;const plusTard=()=>{clearTimeout(t);t=setTimeout(deco,120)};
addEventListener("resize",()=>{if(innerWidth!==w){w=innerWidth;plusTard()}}); /* pas à chaque défilement (barre d'adresse des téléphones) */
if(window.ResizeObserver){const o=new ResizeObserver(plusTard);[...$("splash").children].forEach(e=>o.observe(e))}}
