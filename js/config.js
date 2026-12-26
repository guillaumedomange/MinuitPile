// config.js — Constantes du jeu : niveaux, catégories, couleurs des joueurs, petits outils

const LV=[
{n:"Débutant(e)",d:"Les grands classiques, sans pression",t:0},
{n:"Medium",d:"Un peu plus corsé",t:0},
{n:"Pro",d:"Plus dur · 15 s chrono",t:15},
{n:"Expert(e)",d:"Films pointus · 10 s chrono",t:10},
{n:"Mort subite",d:"Une erreur et c'est fini · de plus en plus dur",t:0,sd:1}];
const LVN=["Débutant","Medium","Pro","Expert"];
const CATS={
tp:{
heros:["👑 Princesses & héros", "Elsa, Ariel, Vaiana…"],
mechants:["😈 Méchants", "Ursula, Jafar, Hadès…"],
pixar:["🤠 Pixar", "Toy Story, Coco, Vice-Versa…"],
classiques:["📽️ Grands classiques", "Peter Pan, Dumbo, Robin des Bois…"],
acolytes:["🐶 Acolytes & animaux", "Olaf, Mushu, Stitch…"],
pouvoirs:["✨ Pouvoirs & magie", "Dons, vœux et sortilèges"],
lieux:["🗺️ Mondes & voyages", "Arendelle, Agrabah, Zootopie…"],
bouffe:["🍝 Festins & gourmandises", "Ratatouille, beignets, thé fou…"],
musique:["🎤 Chansons", "Karaoké et comédies musicales"],
absurde:["🤪 Absurde", "Les dilemmes les plus bêtes"]},
qz:{
heros:["👑 Princesses & héros", "Elsa, Mulan, Hercule…"],
mechants:["😈 Méchants", "Scar, Ursula, Maléfique…"],
acolytes:["🐶 Acolytes & animaux", "Olaf, Stitch, Mushu…"],
pixar:["🤠 Pixar", "Toy Story, Coco, WALL-E…"],
classiques:["📽️ Grands classiques", "Bambi, Peter Pan, Dumbo…"],
annees90:["🦁 Les années 90", "Le Roi Lion, Aladdin, Mulan…"],
recents:["❄️ Films récents", "De Raiponce à Zootopie 2"],
musique:["🎤 Chansons", "Qui chante quoi, et dans quel film ?"],
objets:["🪄 Objets & magie", "Lampe, pantoufle, sortilèges…"],
lieux:["🗺️ Mondes & lieux", "Où se passe l'histoire ?"],
parcs:["🎢 Parcs Disney", "Attractions, châteaux, secrets"],
coulisses:["🎬 Coulisses & dates", "Walt, Mickey et le studio"]}};
/* couleur de chaque catégorie (menu, questions, salon) */
const CATC={heros:"#ff9ccb",mechants:"#b99cff",acolytes:"#ffab7a",pixar:"#6fe0a8",classiques:"#ecd9a6",annees90:"#ffc34d",recents:"#7fd8ff",musique:"#ff8fa0",objets:"#5fe3d6",lieux:"#a9e06b",parcs:"#ff9d80",coulisses:"#c9d1ee",pouvoirs:"#d7a6ff",bouffe:"#ffb36b",absurde:"#f58ae8"};
const KIND={qcm:"Question",emoji:"Devine le film",perso:"Qui suis-je ?",vf:"Vrai ou faux ?",ordre:"Remets dans l'ordre"};
const COL=["#ffd15c","#5b8cff","#ff6fa8","#3fd29a","#b48cff","#ff9f5c","#7ee0ff","#c7f464","#ff7ad9","#f2f2f2","#f2545b","#c98a5a"];
const COLN=["Jaune","Bleu","Rose","Vert","Violet","Orange","Bleu ciel","Citron","Magenta","Blanc","Rouge","Caramel"];
const LENS={qz:[10,20,50,80,100,0],tp:[10,20,50,80,100,0]};
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
