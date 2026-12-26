// avatars.js — Avatars des joueurs : dessins originaux, choix de l'avatar et de la couleur

/* ---------- dessins (100 × 100, aucun personnage existant) ---------- */
const yeux=(a,b,y,r=5)=>[a,b].map(x=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#1a1440" stroke="none"/><circle cx="${x+1.6}" cy="${y-1.8}" r="${r*.34}" fill="#fff" stroke="none"/>`).join("");
const joues=(a,b,y)=>[a,b].map(x=>`<ellipse cx="${x}" cy="${y}" rx="5.5" ry="3.5" fill="#ff8fb0" stroke="none"/>`).join("");
const trait=d=>`<path d="${d}" fill="none"/>`;
const AVA=[
["Chat",`<path d="M22 46L22 16 42 29H58L78 16 78 46Q84 82 50 82 16 82 22 46Z" fill="#f4a24c"/><path d="M28 34V25l8 6ZM72 34V25l-8 6Z" fill="#ffd0c2" stroke="none"/><path d="M45 28l5 10 5-10" fill="#c9762a" stroke="none"/>${yeux(37,63,52)}<path d="M46 60h8l-4 5Z" fill="#ff6f8f"/>${trait("M50 65q-4 6-9 3M50 65q4 6 9 3M12 56l14 3M12 68l14-3M88 56l-14 3M88 68l-14-3")}`],
["Renard",`<path d="M18 14L42 32H58L82 14Q88 42 78 58L50 86 22 58Q12 42 18 14Z" fill="#f06a35"/><path d="M20 55Q36 50 50 66 64 50 80 55L50 86Z" fill="#fff3e4"/><path d="M24 25l10 8-8 8ZM76 25l-10 8 8 8Z" fill="#5a2a22" stroke="none"/>${yeux(37,63,48)}<ellipse cx="50" cy="80" rx="6" ry="5" fill="#1a1440"/>`],
["Lapin",`<path d="M34 44Q18 6 32 6 44 8 46 40ZM66 44Q82 6 68 6 56 8 54 40Z" fill="#f7f2ff"/><path d="M36 34Q28 14 33 14 39 16 41 34ZM64 34Q72 14 67 14 61 16 59 34Z" fill="#ffb3cb" stroke="none"/><ellipse cx="50" cy="61" rx="29" ry="26" fill="#f7f2ff"/>${yeux(39,61,57)}${joues(31,69,67)}<path d="M46 64h8l-4 5Z" fill="#ff7da0"/><path d="M45 73h10v8H45Z" fill="#fff"/>${trait("M50 69v12M40 72q5 3 10-3 5 6 10 3")}`],
["Ours",`<circle cx="25" cy="31" r="10" fill="#a8683c"/><circle cx="75" cy="31" r="10" fill="#a8683c"/><path d="M50 20Q82 20 82 54 82 84 50 84 18 84 18 54 18 20 50 20Z" fill="#a8683c"/><ellipse cx="50" cy="65" rx="16" ry="13" fill="#f0cfa6"/>${yeux(36,64,47)}<ellipse cx="50" cy="59" rx="6" ry="4.500" fill="#1a1440"/>${trait("M50 63v5M43 70q7 5 14 0")}`],
["Panda",`<path d="M20 38Q10 20 26 18 36 18 38 26ZM80 38Q90 20 74 18 64 18 62 26Z" fill="#2c2752"/><ellipse cx="50" cy="54" rx="34" ry="31" fill="#fff"/><ellipse cx="35" cy="51" rx="9" ry="11" fill="#2c2752" transform="rotate(25 35 51)"/><ellipse cx="65" cy="51" rx="9" ry="11" fill="#2c2752" transform="rotate(-25 65 51)"/><circle cx="37" cy="50" r="3.500" fill="#fff" stroke="none"/><circle cx="63" cy="50" r="3.500" fill="#fff" stroke="none"/><ellipse cx="50" cy="64" rx="5.500" ry="4" fill="#1a1440"/>${trait("M50 68q-3 6-9 4M50 68q3 6 9 4")}`],
["Lion",`<path d="M50 6l10 9 13-4 4 13 13 5-3 13 8 11-9 10 1 13-13 3-7 11-12-4-10 7-9-7-12 3-6-11-13-4 2-13-8-10 8-11-3-13 13-5 4-13 13 4Z" fill="#b5582a"/><ellipse cx="50" cy="53" rx="27" ry="26" fill="#ffc65c"/>${yeux(39,61,48)}<path d="M44 57h12l-6 7Z" fill="#7a3420"/>${trait("M50 64v4M40 68q5 5 10 0 5 5 10 0")}`],
["Grenouille",`<circle cx="31" cy="31" r="15" fill="#7ad15a"/><circle cx="69" cy="31" r="15" fill="#7ad15a"/><ellipse cx="50" cy="58" rx="37" ry="26" fill="#7ad15a"/><path d="M20 42Q50 26 80 42" fill="#7ad15a" stroke="none"/><circle cx="31" cy="30" r="9" fill="#fff"/><circle cx="69" cy="30" r="9" fill="#fff"/>${yeux(32,68,31,4.5)}${joues(24,76,62)}${trait("M30 62Q50 80 70 62M46 50v1M54 50v1")}`],
["Hibou",`<path d="M20 14Q34 24 50 22 66 24 80 14 88 40 82 62 74 86 50 86 26 86 18 62 12 40 20 14Z" fill="#8a6bd1"/><path d="M34 66Q50 56 66 66 64 82 50 82 36 82 34 66Z" fill="#d9c8ff"/><circle cx="35" cy="44" r="14" fill="#fff"/><circle cx="65" cy="44" r="14" fill="#fff"/>${yeux(37,63,45,6.5)}<path d="M44 53h12l-6 11Z" fill="#ffb53d"/>${trait("M42 73l3 3 3-3M52 73l3 3 3-3")}`],
["Pingouin",`<path d="M50 12Q84 12 84 52 84 86 50 86 16 86 16 52 16 12 50 12Z" fill="#33407f"/><path d="M50 40Q40 26 29 36 22 46 26 62 32 82 50 82 68 82 74 62 78 46 71 36 60 26 50 40Z" fill="#fff"/>${yeux(38,62,48)}${joues(32,68,60)}<path d="M41 56Q50 50 59 56 55 66 50 66 45 66 41 56Z" fill="#ffa63d"/>`],
["Pieuvre",`<path d="M20 48Q20 14 50 14 80 14 80 48 80 60 86 68 90 78 80 78 72 78 70 70 70 86 60 86 52 86 50 74 48 86 40 86 30 86 30 70 28 78 20 78 10 78 14 68 20 60 20 48Z" fill="#ff7f9f"/><circle cx="36" cy="26" r="4" fill="#ffb8c8" stroke="none"/><circle cx="48" cy="21" r="2.500" fill="#ffb8c8" stroke="none"/>${yeux(39,61,46,6)}${trait("M43 58q7 6 14 0")}`],
["Licorne",`<path d="M50 2L58 30H42Z" fill="#ffd15c"/><path d="M24 40L20 18 38 28ZM76 40L80 18 62 28Z" fill="#fff"/><path d="M50 24Q78 24 76 50 74 86 50 86 26 86 24 50 22 24 50 24Z" fill="#fff"/><path d="M50 22Q34 20 27 34 18 40 22 54 34 50 36 42 48 44 50 34 60 44 68 36 62 22 50 22Z" fill="#b48cff"/><path d="M33 70Q50 60 67 70 66 86 50 86 34 86 33 70Z" fill="#ffc4da"/>${yeux(38,62,56)}${trait("M43 74v1M57 74v1M44 80q6 3 12 0")}`],
["Dragon",`<path d="M28 32L20 8 42 24ZM72 32L80 8 58 24Z" fill="#ffd98a"/><path d="M18 44L6 38 10 56 20 60ZM82 44L94 38 90 56 80 60Z" fill="#1f9c86"/><path d="M50 18Q80 20 80 48 80 86 50 86 20 86 20 48 20 20 50 18Z" fill="#35c9a5"/><path d="M50 18l7 10-7 9-7-9Z" fill="#ffd98a"/><path d="M28 68Q50 54 72 68 68 86 50 86 32 86 28 68Z" fill="#b6f2dc"/>${yeux(37,63,48,5.5)}${trait("M43 68v1M57 68v1M38 76q12 6 24 0")}<path d="M42 78l3 5 3-4Z" fill="#fff" stroke-width="2"/>`],
["Fantôme",`<path d="M20 84V46Q20 12 50 12 80 12 80 46V84L70 76 60 86 50 77 40 86 30 76Z" fill="#f3efff"/>${yeux(39,61,44,6)}${joues(30,70,55)}<ellipse cx="50" cy="59" rx="5" ry="6.500" fill="#5b4a9a"/>`],
["Robot",`<path d="M50 22V10" fill="none"/><circle cx="50" cy="9" r="5" fill="#ff6f8f"/><rect x="8" y="42" width="12" height="20" rx="4" fill="#8894c4"/><rect x="80" y="42" width="12" height="20" rx="4" fill="#8894c4"/><rect x="18" y="22" width="64" height="60" rx="15" fill="#c9d3f3"/><rect x="26" y="33" width="48" height="24" rx="11" fill="#1f2a66"/><circle cx="39" cy="45" r="5" fill="#7ff0ff" stroke="none"/><circle cx="61" cy="45" r="5" fill="#7ff0ff" stroke="none"/><path d="M36 66h28v8H36Z" fill="#fff"/>${trait("M45 66v8M55 66v8")}`],
["Étoile",`<path d="M50 6Q55 6 58 14L64 31 83 33Q93 35 86 43L73 55 78 74Q80 86 69 81L50 71 31 81Q20 86 22 74L27 55 14 43Q7 35 17 33L36 31 42 14Q45 6 50 6Z" fill="#ffd84f"/>${yeux(41,59,45)}${joues(34,66,54)}${trait("M44 55q6 6 12 0")}`],
["Citrouille",`<path d="M48 24Q46 12 56 8L62 13Q54 16 55 24Z" fill="#4fa45a"/><path d="M50 24Q88 16 88 53 88 84 60 82 50 86 40 82 12 84 12 53 12 16 50 24Z" fill="#ff8d33"/><path d="M50 24Q34 40 40 82M50 24Q66 40 60 82" fill="none" stroke="#c95f17"/><path d="M27 50l8-12 8 12ZM57 50l8-12 8 12Z" fill="#3b1c3f"/><path d="M26 60Q50 68 74 60 68 77 50 77 32 77 26 60Z" fill="#3b1c3f"/><path d="M42 65h7v5h-7ZM54 71h7v5h-7Z" fill="#ffd84f" stroke="none"/>`]
];
document.body.insertAdjacentHTML("beforeend",`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${AVA.map((x,i)=>`<symbol id="av${i}" viewBox="0 0 100 100"><g stroke="#1a1440" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${x[1]}</g></symbol>`).join("")}</svg>`);

/* ---------- avatar {a: dessin, c: couleur} de chaque joueur, même ordre que S.players ---------- */
S.looks=LS.get("dq-looks",[]);if(!Array.isArray(S.looks))S.looks=[];
const saveLooks=()=>LS.set("dq-looks",S.looks);
/* garde la valeur voulue si elle existe et que personne ne l'a, sinon en tire une libre */
const libreOu=(v,n,pris)=>Number.isInteger(v)&&v>=0&&v<n&&!pris.includes(v)?v:shuffle([...Array(n).keys()].filter(x=>!pris.includes(x)))[0]??0;
const lookOu=(l,autres)=>({a:libreOu(l?.a,AVA.length,autres.map(x=>x.a)),c:libreOu(l?.c,COL.length,autres.map(x=>x.c))});
function look(i){
  const l=S.looks[i];
  if(!l||!AVA[l.a]||!COL[l.c]){S.looks[i]=lookOu(l,S.looks.filter((x,k)=>x&&k!==i));saveLooks()}
  return S.looks[i];
}
const avatar=l=>`<span class="av" style="--c:${COL[l.c]}" aria-hidden="true"><svg><use href="#av${l.a}"/></svg></span>`;
const ava=i=>avatar(look(i));
const colOf=i=>COL[look(i).c];

/* ---------- fenêtre de choix ---------- */
let LK=null; /* {l: choix actuel, pris: avatars des autres, fin: appelé à la fermeture} */
function openLook(nom,l,pris,fin){LK={l:{...l},pris,fin,de:document.activeElement};$("lookt").textContent=nom?`Avatar de ${nom}`:"Choisis ton avatar";drawLook();$("look").hidden=false;$("lookok").focus({preventScroll:true})}
function closeLook(){if(!LK)return;const {l,fin,de}=LK;LK=null;$("look").hidden=true;fin(l);if(de&&de.isConnected)de.focus()}
function drawLook(){
  const {l,pris}=LK,bt=(k,i,nom,html)=>{const p=pris.some(x=>x[k]===i);return `<button type="button" data-k="${k}" data-v="${i}" class="${l[k]===i?"on":""}" aria-pressed="${l[k]===i}" aria-label="${nom}${p?" (déjà pris)":""}"${p?" disabled":""}${k==="c"?` style="--c:${COL[i]}"`:""}>${html}</button>`};
  $("lookp").innerHTML=avatar(l);
  $("looka").innerHTML=AVA.map((x,i)=>bt("a",i,x[0],`<svg aria-hidden="true"><use href="#av${i}"/></svg>`)).join("");
  $("lookc").innerHTML=COL.map((x,i)=>bt("c",i,COLN[i],"")).join("");
}
$("look").addEventListener("click",e=>{
  if(e.target.id==="look")return closeLook();
  const b=e.target.closest("button");if(!b||b.disabled)return;
  if(b.id==="lookok")return closeLook();
  const k=b.dataset.k,v=b.dataset.v;LK.l[k]=+v;drawLook();
  $("look").querySelector(`[data-k="${k}"][data-v="${v}"]`).focus({preventScroll:true});
});
