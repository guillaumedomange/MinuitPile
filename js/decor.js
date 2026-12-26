// decor.js — Décor de l'écran d'accueil : étoiles dorées et lanternes volantes autour du titre

const ETOILE='<path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z" fill="#ffd98a"/>';
const LANTERNE='<circle cx="12" cy="13" r="12" fill="#ffb84d" opacity=".16"/><path d="M6.500 6Q12 2 17.500 6L16 19.500H8Z" fill="#ffc266"/><path d="M9.500 8Q12 6 14.500 8L14 19.500H10Z" fill="#ffe9ad"/><rect x="7.500" y="19" width="9" height="1.800" rx=".9" fill="#c9793a"/>';
/* sème les étoiles et les lanternes, sauf là où se trouvent le titre, les boutons et le château */
function deco(){
  const box=$("deco");box.innerHTML="";
  if(S.scr!=="splash")return;
  const W=document.documentElement.clientWidth,H=Math.max(innerHeight,Math.ceil($("splash").getBoundingClientRect().bottom+scrollY));
  box.style.height=H+"px";
  const libre=[...$("splash").children,$("aud")].map(e=>e.getBoundingClientRect()).filter(r=>r.width).map(r=>({l:r.left-4,r:r.right+4,t:r.top+scrollY-4,b:r.bottom+scrollY+4}));
  /* le château (assets/images/chateau.svg, 320 de haut) reste dégagé : rien devant lui ni devant le lac */
  const sc=$("castle").getBoundingClientRect(),k=Math.max(sc.width/1600,sc.height/320),bas=H-320*k;
  libre.push({l:W/2-125*k,r:W/2+125*k,t:bas+15*k,b:H},{l:0,r:W,t:bas+190*k,b:H});
  let h="";
  const pose=(n,min,max,cls,dessin)=>{ /* essaie des places au hasard, sans chevauchement */
    for(let i=0,e=0;i<n&&e<400;e++){
      const t=min+Math.random()*(max-min),x=4+Math.random()*(W-t-8),y=4+Math.random()*(H-t-8),m=t*.7+10;
      if(libre.some(r=>x+t>r.l&&x<r.r&&y+t>r.t&&y<r.b))continue;
      libre.push({l:x-m,r:x+t+m,t:y-m,b:y+t+m});i++;
      h+=`<svg class="${cls}" viewBox="0 0 24 24" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${t.toFixed(0)}px;height:${t.toFixed(0)}px;animation-delay:-${(Math.random()*7).toFixed(1)}s">${dessin}</svg>`;
    }
  };
  const large=W>=600;
  pose(large?12:6,large?30:24,large?54:38,"lant",LANTERNE);
  pose(large?26:12,8,large?20:16,"eto",ETOILE);
  box.innerHTML=h;
}
{let w=0,t=null;const plusTard=()=>{clearTimeout(t);t=setTimeout(deco,120)};
addEventListener("resize",()=>{if(innerWidth!==w){w=innerWidth;plusTard()}}); /* pas à chaque défilement (barre d'adresse des téléphones) */
if(window.ResizeObserver){const o=new ResizeObserver(plusTard);[...$("splash").children].forEach(e=>o.observe(e))}}
