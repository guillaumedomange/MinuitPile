// effets.js — Animations : confettis, paillettes, secousses

const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
function boom(big){if(calm||!window.confetti)return;const c=["#ffd15c","#ff6fa8","#5b8cff","#3fd29a","#ffffff"];
  if(big){const end=Date.now()+1600;(function f(){confetti({particleCount:6,angle:60,spread:60,origin:{x:0,y:.7},colors:c});confetti({particleCount:6,angle:120,spread:60,origin:{x:1,y:.7},colors:c});if(Date.now()<end)requestAnimationFrame(f)})()}
  else confetti({particleCount:90,spread:80,origin:{y:.6},colors:c})}
function sparkle(el){if(calm||!el)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  for(let k=0;k<14;k++){const s=document.createElement("i");s.className="spark";const a=Math.random()*6.283,d=50+Math.random()*80;
  s.style.left=cx+"px";s.style.top=cy+"px";s.style.setProperty("--x",Math.cos(a)*d+"px");s.style.setProperty("--y",Math.sin(a)*d+"px");
  s.style.animationDelay=Math.random()*.15+"s";document.body.appendChild(s);setTimeout(()=>s.remove(),1200)}}
function anim(el,c){if(!el)return;el.classList.remove(c);void el.offsetWidth;el.classList.add(c)}
let lastKey="",fx=null;
