// audio.js — Musique de fond et bruitages (boutons couper/activer)

const SND={good:new Audio("assets/audio/bonne.mp3"),bad:new Audio("assets/audio/mauvaise.mp3")};
for(const a of Object.values(SND))a.preload="auto";
let musOff=false,sfxOff=false;
const MUS=new Audio("assets/audio/musique.mp3");MUS.loop=true;MUS.preload="auto";const MV=.35;MUS.volume=MV;
let duckT=null;
function music(){if(musOff||document.hidden){MUS.pause();return}if(MUS.paused)MUS.play().catch(()=>{})}
function play(k){if(sfxOff)return;const a=SND[k];try{a.currentTime=0;a.play().catch(()=>{})}catch(e){}
  MUS.volume=MV*.35;clearTimeout(duckT);duckT=setTimeout(()=>{MUS.volume=MV},k==="bad"?2200:1600)}
function drawSnd(){for(const[id,off,on,offT]of[["mus",musOff,"Couper la musique","Activer la musique"],["sfx",sfxOff,"Couper les bruitages","Activer les bruitages"]]){const b=document.getElementById(id),t=off?offT:on;b.classList.toggle("off",off);b.setAttribute("aria-label",t);b.title=t;b.setAttribute("aria-pressed",String(!off))}}
