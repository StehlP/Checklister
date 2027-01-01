/* ===== COCKPIT 3D (WebGL2, sans dépendance) =====
   Charge G120_cockpit_3d.js à la demande (puis G120_exterieur_3d.js), affiche l'avion et place les zones 2D du profil sur le modèle.
   Repère X-Plane en mètres : x = droite, y = haut, z = arrière. */
"use strict";
const Cockpit3D=(function(){
const DATA_FILE="G120_cockpit_3d.js",EXT_FILE="G120_exterieur_3d.js";
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>{const l=len(a)||1;return a.map(v=>v/l);};
const lim=(lo,hi,v)=>Math.max(lo,Math.min(hi,v));

/* ---------- Correspondance image 2D -> modèle 3D ----------
   Points de calage relevés sur Grob120_cockpit.png (coordonnées dans une image ramenée à 2379×1568) et sur le modèle.
   Dans chaque région : transformation affine + correction locale par les points voisins. */
const IMG_W=2379,IMG_H=1568;
const REGIONS=/*REGIONS*/[
{"name":"tableau","box":[60,150,2325,905],"surface":true,"pts":[[459,310,-0.3888,0.6602,-0.268],[633,310,-0.2946,0.6602,-0.268],[808,310,-0.2022,0.6602,-0.268],[949,310,-0.1282,0.6602,-0.268],[633,481,-0.2904,0.5696,-0.268],[733,404,-0.2426,0.6113,-0.268],[999,635,-0.0953,0.491,-0.268],[866,519,-0.1679,0.5515,-0.268],[309,344,-0.4617,0.6432,-0.268],[356,370,-0.4383,0.6297,-0.268],[245,404,-0.4932,0.6138,-0.268],[277,404,-0.4758,0.6138,-0.268],[309,404,-0.4589,0.6138,-0.268],[245,463,-0.49,0.5802,-0.268],[277,463,-0.4734,0.5802,-0.268],[309,463,-0.4564,0.5802,-0.268],[341,463,-0.4397,0.5802,-0.268],[374,463,-0.4242,0.5802,-0.268],[406,463,-0.4075,0.5802,-0.268],[438,463,-0.3912,0.5802,-0.268],[471,463,-0.3743,0.5802,-0.268],[503,463,-0.3569,0.5802,-0.268],[245,522,-0.4858,0.5504,-0.268],[277,522,-0.4695,0.5504,-0.268],[309,522,-0.4525,0.5504,-0.268],[341,522,-0.4362,0.5504,-0.268],[374,522,-0.4199,0.5504,-0.268],[406,522,-0.404,0.5504,-0.268],[438,522,-0.387,0.5504,-0.268],[471,522,-0.3707,0.5504,-0.268],[503,522,-0.3551,0.5504,-0.268],[245,581,-0.4829,0.5207,-0.268],[277,581,-0.4666,0.5207,-0.268],[309,581,-0.4507,0.5207,-0.268],[341,581,-0.4348,0.5207,-0.268],[374,581,-0.4196,0.5207,-0.268],[406,581,-0.4033,0.5207,-0.268],[438,581,-0.387,0.5207,-0.268],[471,581,-0.3696,0.5207,-0.268],[503,581,-0.3541,0.5207,-0.268],[245,639,-0.4829,0.4899,-0.268],[277,639,-0.4504,0.4899,-0.268],[309,639,-0.4666,0.4899,-0.268],[341,639,-0.4334,0.4899,-0.268],[374,639,-0.4167,0.4899,-0.268],[406,639,-0.4004,0.4899,-0.268],[438,639,-0.3845,0.4899,-0.268],[471,639,-0.3682,0.4899,-0.268],[503,639,-0.3512,0.4899,-0.268],[536,639,-0.3353,0.4899,-0.268],[568,639,-0.3194,0.4899,-0.268],[277,699,-0.4624,0.4587,-0.268],[309,699,-0.4461,0.4587,-0.268],[341,699,-0.4305,0.4587,-0.268],[374,699,-0.4143,0.4587,-0.268],[406,699,-0.398,0.4587,-0.268],[438,699,-0.3817,0.4587,-0.268],[471,699,-0.3661,0.4587,-0.268],[503,699,-0.3498,0.4587,-0.268],[536,699,-0.3335,0.4587,-0.268],[568,699,-0.3173,0.4587,-0.268],[650,602,-0.2783,0.5072,-0.268],[650,695,-0.2765,0.4619,-0.268],[841,691,-0.1817,0.4569,-0.268],[963,691,-0.1194,0.4573,-0.268],[920,703,-0.1417,0.4516,-0.268],[751,711,-0.2256,0.4463,-0.268],[456,820,-0.3679,0.4038,-0.268],[347,784,-0.4252,0.4204,-0.268],[565,857,-0.3102,0.3833,-0.268],[1091,241,-0.0627,0.6943,-0.268],[1120,241,-0.045,0.6943,-0.268],[1149,241,-0.0269,0.6943,-0.268],[1178,241,-0.0092,0.6943,-0.268],[1207,241,0.0089,0.6943,-0.268],[1236,241,0.0265,0.6943,-0.268],[1264,241,0.0446,0.6943,-0.268],[1293,241,0.0623,0.6943,-0.268],[1091,265,-0.0627,0.6809,-0.268],[1120,265,-0.045,0.6809,-0.268],[1149,265,-0.0269,0.6809,-0.268],[1178,265,-0.0092,0.6809,-0.268],[1207,265,0.0089,0.6809,-0.268],[1236,265,0.0265,0.6809,-0.268],[1264,265,0.0446,0.6809,-0.268],[1293,265,0.0623,0.6809,-0.268],[1091,289,-0.0627,0.6674,-0.268],[1120,289,-0.045,0.6674,-0.268],[1149,289,-0.0269,0.6674,-0.268],[1178,289,-0.0092,0.6674,-0.268],[1207,289,0.0089,0.6674,-0.268],[1236,289,0.0265,0.6674,-0.268],[1264,289,0.0446,0.6674,-0.268],[1293,289,0.0623,0.6674,-0.268],[952,225,-0.1257,0.7028,-0.268],[1061,348,-0.0704,0.6373,-0.268],[1324,348,0.0694,0.6373,-0.268],[1125,326,-0.0361,0.6494,-0.268],[1150,326,-0.023,0.6494,-0.268],[1175,326,-0.0099,0.6494,-0.268],[1209,326,0.0089,0.6494,-0.268],[1234,326,0.0219,0.6494,-0.268],[1260,326,0.0354,0.6494,-0.268],[1285,326,0.0485,0.6494,-0.268],[1324,326,0.0687,0.6497,-0.268],[1099,326,-0.0503,0.6494,-0.268],[1099,362,-0.0503,0.6299,-0.268],[1191,432,0.0021,0.5906,-0.268],[1191,565,0.0021,0.5219,-0.268],[1064,480,-0.0722,0.5665,-0.268],[1319,480,0.0704,0.5662,-0.268],[1064,611,-0.0722,0.4982,-0.268],[1319,611,0.0704,0.4982,-0.268],[1067,413,-0.069,0.6115,-0.268],[1067,440,-0.069,0.5956,-0.268],[1067,546,-0.069,0.5418,-0.268],[1067,573,-0.069,0.5258,-0.268],[1324,413,0.0701,0.6027,-0.268],[1324,546,0.0701,0.5347,-0.268],[1129,493,-0.034,0.5605,-0.268],[1262,493,0.0382,0.5605,-0.268],[1129,623,-0.034,0.4915,-0.268],[1262,623,0.0383,0.4917,-0.268],[1060,701,-0.0708,0.452,-0.268],[1087,701,-0.0562,0.452,-0.268],[1115,701,-0.0422,0.452,-0.268],[1143,701,-0.0281,0.452,-0.268],[1170,701,-0.0139,0.452,-0.268],[1206,701,0.0037,0.452,-0.268],[1234,701,0.0176,0.452,-0.268],[1262,701,0.0315,0.452,-0.268],[1297,701,0.056,0.452,-0.268],[1324,701,0.0692,0.452,-0.268],[1060,655,-0.0714,0.4764,-0.268],[1060,674,-0.0714,0.4654,-0.268],[1097,650,-0.0535,0.4797,-0.268],[1097,667,-0.0535,0.4716,-0.268],[1083,677,-0.06,0.4667,-0.268],[1111,677,-0.0463,0.4667,-0.268],[1297,655,0.0564,0.4765,-0.268],[1324,655,0.0697,0.4765,-0.268],[1297,674,0.0564,0.4655,-0.268],[1324,674,0.0697,0.4655,-0.268],[1203,666,0.005,0.472,-0.268],[1431,240,0.1335,0.6955,-0.268],[1377,291,0.1032,0.6658,-0.268],[1486,495,0.1648,0.5604,-0.268],[1431,308,0.1347,0.6566,-0.268],[1398,337,0.1149,0.6418,-0.268],[1464,337,0.1527,0.6418,-0.268],[1449,437,0.145,0.5971,-0.268],[1398,450,0.1147,0.5829,-0.268],[1398,542,0.1156,0.5373,-0.268],[1431,542,0.1336,0.5373,-0.268],[1463,542,0.151,0.5373,-0.268],[1583,310,0.2083,0.6605,-0.268],[1756,310,0.3018,0.6605,-0.268],[1929,310,0.3942,0.6605,-0.268],[2048,310,0.4586,0.6605,-0.268],[1583,481,0.2048,0.5692,-0.268],[1756,481,0.2982,0.5696,-0.268],[1929,481,0.3885,0.5727,-0.268],[2120,414,0.4922,0.6096,-0.268],[2048,414,0.4536,0.6081,-0.268],[2048,518,0.4497,0.5536,-0.268],[2120,516,0.4933,0.5496,-0.268],[1431,652,0.1283,0.4938,-0.268],[1583,653,0.2044,0.483,-0.268],[1756,623,0.2922,0.498,-0.268],[1756,640,0.2932,0.4881,-0.268],[1693,687,0.2573,0.467,-0.268],[1756,690,0.2901,0.467,-0.268],[1929,652,0.38,0.4845,-0.268],[1688,534,0.2632,0.5424,-0.268],[1825,534,0.3328,0.5424,-0.268],[564,534,-0.3253,0.5424,-0.268],[702,534,-0.2557,0.5424,-0.268],[751,367,-0.2315,0.6245,-0.268],[1872,367,0.3655,0.6252,-0.268],[609,820,-0.2889,0.3986,-0.268],[674,820,-0.2575,0.3986,-0.268],[738,820,-0.2258,0.3986,-0.268],[789,822,-0.2003,0.394,-0.268],[830,822,-0.1792,0.394,-0.268],[872,822,-0.1584,0.394,-0.268],[913,822,-0.1377,0.394,-0.268],[955,822,-0.1168,0.394,-0.268],[997,822,-0.0954,0.394,-0.268],[1135,820,-0.0312,0.4053,-0.268],[1263,822,0.0369,0.396,-0.268],[1309,822,0.0591,0.396,-0.268],[1375,822,0.095,0.396,-0.268],[1419,822,0.1152,0.396,-0.268],[1490,822,0.1525,0.396,-0.268],[1573,822,0.1936,0.396,-0.268],[1615,822,0.2152,0.396,-0.268],[1660,822,0.2388,0.396,-0.268],[1725,822,0.2713,0.396,-0.268],[1766,822,0.2917,0.396,-0.268],[1825,784,0.3105,0.4204,-0.268],[2043,857,0.4252,0.3833,-0.268],[1933,820,0.368,0.4038,-0.268],[2003,800,0.4205,0.4042,-0.268],[172,864,-0.523,0.399,-0.268],[2212,864,0.523,0.399,-0.268]]},
{"name":"compas","box":[1135,30,1250,149],"pts":[[1191,90,0.001,0.813,-0.158],[1135,90,-0.029,0.813,-0.158],[1191,149,0.001,0.782,-0.158]]},
{"name":"air secours / volets","U":[1,0,0],"V":[0,-0.75,0.65],"box":[1030,915,1360,1053],"scale":0.0005,"pts":[[1109,980,-0.0496,0.352,-0.21],[1282,952,0.0307,0.3815,-0.2185],[1226,983,-0.007,0.349,-0.227],[1226,1020,-0.007,0.325,-0.202],[1282,983,0.018,0.349,-0.227],[1282,1035,0.018,0.318,-0.195],[1109,1035,-0.05,0.33,-0.2]]},
{"name":"manettes","U":[1,0,0],"V":[0,-0.6,0.8],"box":[1030,1055,1360,1284],"scale":0.0005,"pts":[[1093,1185,-0.05,0.328,0.227],[1140,1100,-0.025,0.375,0.254],[1232,1148,0.02,0.358,0.241],[1298,1197,0.055,0.343,0.235],[1093,1245,-0.05,0.32,0.24],[1160,1225,-0.025,0.363,0.27],[1232,1230,0.02,0.345,0.258],[1298,1245,0.055,0.332,0.25]]},
{"name":"trims","U":[1,0,0],"V":[0,0,1],"box":[1030,1287,1360,1423],"scale":0.0005,"pts":[[1129,1315,-0.034,0.256,0.315],[1129,1357,-0.031,0.257,0.382],[1129,1395,-0.034,0.268,0.482],[1284,1301,0.04,0.254,0.342],[1284,1355,0.04,0.254,0.417],[1284,1408,0.04,0.254,0.504]]},
{"name":"secours","U":[1,0,0],"V":[0,-0.25,1],"box":[1030,1426,1360,1560],"scale":0.0005,"pts":[[1121,1480,-0.037,0.183,0.67],[1248,1520,0.038,0.166,0.729],[1248,1447,0.035,0.166,0.654]]},
{"name":"manettes gauche","U":[1,0,0],"V":[0,-0.7,0.7],"box":[60,1005,310,1255],"scale":0.0005,"pts":[[139,1065,-0.546,0.52,0.049],[240,1100,-0.518,0.474,0.052],[139,1195,-0.546,0.49,0.049],[240,1195,-0.518,0.455,0.052]]},
{"name":"manche gauche","U":[1,0,0],"V":[0,-1,0],"box":[500,1040,720,1420],"scale":0.0005,"pts":[[610,1053,-0.325,0.556,0.028],[648,1105,-0.31,0.53,0.03],[610,1105,-0.328,0.53,0.04],[610,1375,-0.328,0.077,0.051],[690,1375,-0.29,0.077,0.051]]},
{"name":"manche droit","U":[1,0,0],"V":[0,-1,0],"box":[1665,1040,1890,1420],"scale":0.0005,"pts":[[1776,1053,0.297,0.556,0.028],[1814,1105,0.312,0.53,0.03],[1776,1105,0.294,0.53,0.04],[1776,1375,0.294,0.077,0.051],[1856,1375,0.332,0.077,0.051]]},
{"name":"palonniers gauche","U":[1,0,0],"V":[0,-1,0],"box":[470,912,870,1040],"scale":0.0009,"pts":[[542,990,-0.405,0.125,-0.401],[678,990,-0.219,0.125,-0.401],[542,1037,-0.405,0.08,-0.401],[678,1037,-0.219,0.08,-0.401]]},
{"name":"palonniers droit","U":[1,0,0],"V":[0,-1,0],"box":[1635,912,2035,1040],"scale":0.0009,"pts":[[1708,990,0.217,0.125,-0.401],[1843,990,0.397,0.125,-0.401],[1708,1037,0.217,0.08,-0.401],[1843,1037,0.397,0.08,-0.401]]}
];/*END*/
function solve3(A,b){const M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<3;i++){let p=i;for(let j=i;j<3;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];for(let j=0;j<3;j++)if(j!==i){const f=M[j][i]/M[i][i];for(let k=i;k<4;k++)M[j][k]-=f*M[i][k];}}return M.map((r,i)=>r[3]/r[i]);}
function fitRegion(R){
  if(R.fit)return R.fit;
  const cx=R.pts.reduce((s,p)=>s+p[0],0)/R.pts.length,cy=R.pts.reduce((s,p)=>s+p[1],0)/R.pts.length;
  const A=[[0,0,0],[0,0,0],[0,0,0]],B=[[0,0,0],[0,0,0],[0,0,0]];
  R.pts.forEach(p=>{const v=[1,p[0]-cx,p[1]-cy];for(let i=0;i<3;i++){for(let j=0;j<3;j++)A[i][j]+=v[i]*v[j];for(let a=0;a<3;a++)B[a][i]+=v[i]*p[2+a];}});
  const co=B.map(b=>solve3(A,b)),lin=(x,y)=>co.map(c=>c[0]+c[1]*(x-cx)+c[2]*(y-cy));
  return R.fit={lin,du:co.map(c=>c[1]),dv:co.map(c=>c[2]),res:R.pts.map(p=>sub(p.slice(2,5),lin(p[0],p[1])))};
}
function regionOf(x,y){
  let best=null,bd=Infinity;
  for(const R of REGIONS){const [x0,y0,x1,y1]=R.box,d=Math.hypot(Math.max(x0-x,0,x-x1),Math.max(y0-y,0,y-y1));if(d<bd){bd=d;best=R;}}
  return best;
}
function imageTo3D(x,y){
  const R=regionOf(x,y),F=fitRegion(R);let p=F.lin(x,y),W=0,r=[0,0,0];
  R.pts.forEach((q,i)=>{const d=(q[0]-x)**2+(q[1]-y)**2+4,w=1/(d*d);W+=w;r=add(r,F.res[i],w);});
  p=add(p,r,1/W);
  if(R.surface){const h=raycast([p[0],p[1],-0.19],[0,0,-1]);if(h&&h.p[2]>-0.34)p[2]=h.p[2];}
  return {p,U:R.U||norm(F.du),V:norm(R.V||F.dv),su:R.scale||len(F.du),sv:R.scale||len(F.dv)};
}
const zcache=new Map(),fcache=new Map(),acache=new Map();let stateRev=0;
/* Emplacements exacts dans le modèle pour les zones dont l'image 2D diffère du cockpit 3D.
   Cadran de l'EDM : [x,y,demi-largeur,demi-hauteur] en pixels de l'écran redessiné ; A(nom,n) : repère cliquable du modèle. */
const EDM_SPOTS={"RPM":[409,112,172,100],"Manifold pressure (MAP)":[409,322,172,100],"Fuel pressure":[738,225,62,185],"Fuel flow":[872,225,62,185],"Fuel quantity LEFT":[1008,225,62,185],"Fuel quantity RIGHT":[1144,225,62,185],"Fuel quantity gages":[1076,215,134,200],
  "EGT":[214,655,62,175],"CHT":[348,655,62,175],"Oil pressure":[484,655,62,175],"Oil temperature":[620,655,62,175],"Volts":[880,655,62,175],"Amps":[1015,655,62,175],"OAT":[1151,655,62,175],"Fuel totalizer (fuel used / remaining)":[674,888,535,30]};
const edmPos=(x,y)=>[-.233+(x-1.6)/1348.4*.125,.6027-(y+27.6)/997.6*.0926,-.2665];
// Autres zones : [x,y,z,demi-largeur,demi-hauteur] en mètres, ou [nom d'un repère cliquable du modèle, rang (de gauche à droite, puis de haut en bas)]
const SPOTS={
  "Annunciator panel":[0,.6798,-.262,.073,.0235],"Audio marker lights (A/O/M)":[-.064,.6485,-.268,.0115,.006],
  "Audio MKR MUTE":["MUTE"],"Audio SPKR":["SPKR"],"Audio PILOT isolation":["PILOT"],"Audio CREW isolation":["COPLT"],
  "GNS 430 #1 COM flip-flop":["C",0],"GNS 430 #2 COM flip-flop":["C",1],"GNS 430 #1 VLOC flip-flop":["V",0],"GNS 430 #2 VLOC flip-flop":["V",1],
  "GNS 430 #1 COM power / volume":["Volume COM — appui : squelch",0],"GNS 430 #2 COM power / volume":["Volume COM — appui : squelch",2],
  "GNS 430 #1 VLOC volume":["Volume NAV — appui : ident",0],"GNS 430 #2 VLOC volume":["Volume NAV — appui : ident",2],
  "Electrical horizon adjust knob":["Réglage maquette horizon",0],"Air horizon adjust knob (R)":["Réglage maquette horizon",1],
  "Altimeter setting knob (L)":["Calage altimètre",0],"Altimeter setting knob (R)":["Calage altimètre",1],
  "Aileron trim indicator":[-.034,.253,.311,.025,.019],"Rudder trim indicator":[-.033,.253,.377,.025,.019],
  "Aileron / rudder trim selector":[-.0334,.257,.4735,.033,.058,true],"All trims":[.001,.257,.407,.071,.13,true], // vrai : toujours un rectangle
  "Transponder IDENT":["IDENT"],"Transponder VFR":["VFR"],"ADF frequency knob":["ADF fréquence (centaines)"],"ADF power / volume knob":["ADF marche / arrêt"],
};
[["TEST","EXT PWR",,,"BUS TIE","BATT OFF","ALT OFF","VOLT"],["VTR","FUEL PUMP","VAC LOW","FUEL LH LVL","FUEL RH LVL","FLAPS","FUEL PRESS","OIL PRESS"],["RESET",,"P/S HEAT","FIRE FAULT","HYDR PUMP","HYDR PRESS","STRTR","STALL"]].forEach((r,j)=>r.forEach((n,i)=>{SPOTS["Annunciator "+n]=[-.0626+i*.01783,.6938-j*.014,-.262,.0082,.0062];}));
function spot(z){
  const e=EDM_SPOTS[z.name];if(e){const a=edmPos(e[0],e[1]);return {c:a,hu:e[2]/1348.4*.125,hv:e[3]/997.6*.0926};}
  let q=SPOTS[z.name];if(!q)return null;
  if(typeof q[0]==="string"){const l=(D.anchors||[]).filter(a=>a.n===q[0]).sort((a,b)=>a.c[0]-b.c[0]||b.c[1]-a.c[1]),a=l[q[1]||0];return a?{c:a.c,on:true,hu:Math.max(.006,a.s[0]*.62),hv:Math.max(.006,a.s[1]*.62)}:null;}
  return {c:q.slice(0,3),hu:q[3],hv:q[4]??q[3],rect:q[5]};
}
/* Zone posée à plat : disque ou rectangle plaqué sur la surface qu'il recouvre (plan ajusté aux points touchés).
   z.p3 (position corrigée à la main) et z.s3 (échelle) priment. */
// Éléments absents de l'image 2D mais modélisés dans l'avion : boîte (m, verrière fermée) qui contient la pièce ; can = pièce de la verrière, whole = pièces entières seulement (contenues dans part, sinon dans box) ; alts = autres endroits valables.
// Les autres (absents du modèle, ou siège, sangles et prise casque par choix) n'ont aucun repère en 3D : leur étape se valide avec ESPACE.
const REAL=[
  [/^(CO|CARBON MONOXIDE|MONOXYDE) DET/i,{c:[.6248,.2457,-.1331],U:norm([.04,0,1]),V:norm([.05,1,0]),hu:.031,hv:.031}],
  [/^CANOPY RED|RED (LEVER|HANDLE)|POIGNEE ROUGE/i,{box:[[-.055,1.08,.18],[.055,1.122,.212]],can:true}],
  [/^(CANOPY|VERRI[EÈ]RE)/i,{box:[[.5,.62,-.14],[.66,.9,-.06]],part:[[-.66,.62,-.14],[.66,.9,-.06]],can:true,whole:true, // poignée du montant droit
    alts:[{box:[[-.11,1.03,-.19],[.12,1.11,.07]],can:true,whole:true}]}], // poignée centrale
  [/^MEMORY CARD|^CARTE M[EÉ]M/i,{box:[[-.072,.19,.974],[.04,.209,1.015]]}],
  [/^FIRE BOTTLE/i,{box:[[-.032,.316,1.392],[.032,.38,1.44]]}],
  [/^HYDRAULIC ACC|^HYD\w* ACC/i,{box:[[-.317,.545,1.543],[-.253,.602,1.61]]}],
];
const realOf=z=>{const q=z.card&&REAL.find(q=>q[0].test(z.name.trim()));return !q?null:z.alt?q[1].alts[z.alt-1]:q[1];};
// Tous les endroits où une zone peut être cliquée, le principal d'abord
const spots=(z,defR)=>{const r=realOf(z);return [z,...((r&&r.alts)||[]).map((_,i)=>({...z,id:z.id+"~"+i,alt:i+1}))].map(y=>zone3(y,defR));};
function realAttach(z){
  const q=realOf(z);if(!q||!q.box)return null;const old=acache.get(z.id);if(old&&old.key===z.name)return old.a;
  const [lo,hi]=q.box,[pl,ph]=q.part||q.box,ci=D.controls.findIndex(c=>/canopy_open/.test(c.d)),parts=[];
  const grab=(m,P,i0,n)=>{const best=DIRS.map(()=>[-1e9,-1]),v=new Set();for(let i=i0;i<i0+n;i++)v.add(m.idx[i]);
    for(const i of v){const p=[m.pos[i*3],m.pos[i*3+1],m.pos[i*3+2]];if(p.some((x,k)=>x<lo[k]||x>hi[k]))continue;DIRS.forEach((d,k)=>{const s=dot(d,p);if(s>best[k][0])best[k]=[s,i];});}
    const I=[...new Set(best.map(b=>b[1]))].filter(i=>i>=0);if(I.length)parts.push({P,pts:I.map(i=>[m.pos[i*3],m.pos[i*3+1],m.pos[i*3+2]])});};
  for(const m of meshes){if(!q.can){grab(m,null,0,m.ns);continue;}
    for(const P of m.parts)if(P.d.some(d=>d.c===ci)&&(!q.whole||P.lo.every((v,k)=>v>=pl[k]&&P.hi[k]<=ph[k])))grab(m,P,P.i0,P.n);}
  const a=parts.length?{f:{n:z.name},parts}:null;acache.set(z.id,{key:z.name,a});return a;
}
function flat(z,defR){
  const key=[z.name,z.x,z.y,z.r,z.rw,z.rh,z.shape,z.p3,z.s3,z.free,z.card&&!realOf(z)&&[cam.yaw,cam.pitch],defR].join("|"),old=fcache.get(z.id);if(old&&old.key===key)return old;
  const k=z.s3||1;
  const real=realOf(z);
  if(real){const b=real.box,q=b?{c:b[0].map((v,i)=>(v+b[1][i])/2),U:[1,0,0],V:[0,1,0],hu:(b[1][0]-b[0][0])/2,hv:(b[1][1]-b[0][1])/2}:real,c=q.c,hu=q.hu*k,hv=q.hv*k,o={...q,key,c,hu,hv,N:norm(cross(q.V,q.U)),isR:true,real:true,pts:[[-1,-1],[1,-1],[1,1],[-1,1]].map(p=>add(add(c,q.U,p[0]*hu),q.V,p[1]*hv))};fcache.set(z.id,o);return o;}
  if(z.card){ // étiquette toujours face à la caméra
    const c=z.p3||[.45,.42,.12],sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch),U=[cy,0,sy],N=[-sy*cp,-sp,cy*cp],V=cross(U,N),hu=.045*k,hv=.02*k;
    const o={key,c,U,V,N,hu,hv,isR:true,pts:[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>add(add(c,U,q[0]*hu),V,q[1]*hv))};fcache.set(z.id,o);return o;
  }
  const m=imageTo3D(z.x/100*IMG_W,z.y/100*IMG_H),sp=z.p3?null:spot(z),isR=z.shape==="rect"||!!(sp&&sp.rect),r=z.r||defR;
  let U=norm(m.U),V=m.V,hu,hv,c;
  if(sp){c=sp.c;hu=sp.hu*k;hv=sp.hv*k;}else{c=z.p3||m.p;hu=(isR?(z.rw||r):r)/100*IMG_W*m.su*k;hv=(isR?(z.rh||r)/100*IMG_H:r/100*IMG_W)*m.sv*k;}
  let N=norm(cross(V,U));V=norm(cross(U,N));
  const top=sp&&sp.on&&!z.free&&raycast(add(c,N,.05),N.map(v=>-v),0); // bouton : posé sur sa face avant
  if(top&&top.t<.08)c=add(top.p,N,.0012);
  else if(!z.free){ // plan moyen de la surface sous la zone
    let q=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const a=i*.42*hu,b=j*.42*hv,h=raycast(add(add(add(c,U,a),V,b),N,.05),N.map(v=>-v),1);if(h&&h.t<.1)q.push([1,a/hu,b/hv,.05-h.t]);}
    if(q.length>=8){
      const med=[...q].sort((a,b)=>a[3]-b[3])[q.length>>1][3];let f=[med,0,0],keep=q.filter(p=>Math.abs(p[3]-med)<.02);
      for(let n=0;n<3&&keep.length>=8;n++){const A=[[0,0,0],[0,0,0],[0,0,0]],B=[0,0,0];keep.forEach(p=>{for(let i=0;i<3;i++){for(let j=0;j<3;j++)A[i][j]+=p[i]*p[j];B[i]+=p[i]*p[3];}});const g=solve3(A,B);if(g.some(v=>!isFinite(v)))break;f=g;const w=q.filter(p=>Math.abs(p[3]-f[0]-f[1]*p[1]-f[2]*p[2])<.004);if(w.length<8)break;keep=w;}
      if(Math.abs(f[1])>hu||Math.abs(f[2])>hv||keep.length<q.length*.5)f=[med,0,0];
      c=add(c,N,f[0]);U=norm(add(U,N,f[1]/hu));V=norm(add(V,N,f[2]/hv));N=norm(cross(V,U));c=add(c,N,.0012);
    }else c=add(c,N,z.p3?0:.002);
  }
  const pts=[];
  if(isR)[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(q=>pts.push(add(add(c,U,q[0]*hu),V,q[1]*hv)));
  else for(let i=0;i<28;i++){const a=i/28*2*Math.PI;pts.push(add(add(c,U,Math.cos(a)*hu),V,Math.sin(a)*hv));}
  const o={key,c,U,V,N,hu,hv,isR,pts};fcache.set(z.id,o);return o;
}
/* Zone accrochée : si la zone désigne une commande du modèle, son contour est celui de la pièce elle-même, dans sa position du moment. */
const DIRS=Array.from({length:60},(_,i)=>{const y=1-(i+.5)/30,r=Math.sqrt(1-y*y),a=i*2.39996;return [Math.cos(a)*r,y,Math.sin(a)*r];});
function attach(z,defR){
  if(ready&&z.card)return realAttach(z);
  if(!ready||z.card||z.free||z.ctl==="none"||/INDICAT|PLACARD|(?<!DIMMER )PANEL$|HORIZON$|MARKER LIGHTS|UNLK|GEAR WARNING|TRIM SELECTOR|^ALL /i.test(z.name))return null;
  const F=flat(z,defR),key=F.key+"|"+z.ctl,old=acache.get(z.id);if(old&&old.key===key)return old.a;
  let a=null;const fs=resolve(z,"",defR),f=fs[0];
  if(f&&!f.group&&!f.lamps){
    const d=P=>{const q=sub(P.lo.map((v,i)=>(v+P.hi[i])/2),F.c);return [Math.abs(dot(q,F.U))/F.hu,Math.abs(dot(q,F.V))/F.hv,len(q)];};
    let Ps=f.parts.map(P=>({P,d:d(P)})).sort((x,y)=>x.d[2]-y.d[2]);const near=Ps[0]&&Ps[0].d[2];
    if(near<(f.grip?.4:z.ctl?1e9:.06+Math.max(F.hu,F.hv))){
      Ps=Ps.filter((q,i)=>!i||(q.d[0]<1.05&&q.d[1]<1.05)||(f.pair&&q.d[2]<.3));
      a={f,parts:Ps.map(({P})=>{const m=P.M,y0=f.grip?P.hi[1]-(P.hi[1]-P.lo[1])*f.grip:-9,best=DIRS.map(()=>[-1e9,0]),v=new Set();
        for(let i=P.i0;i<P.i0+P.n;i++)v.add(m.idx[i]);
        for(const i of v){const x=m.pos[i*3],y=m.pos[i*3+1],w=m.pos[i*3+2];if(y<y0)continue;DIRS.forEach((d,n)=>{const s=d[0]*x+d[1]*y+d[2]*w;if(s>best[n][0])best[n]=[s,i];});}
        return {P,pts:[...new Set(best.map(b=>b[1]))].map(i=>[m.pos[i*3],m.pos[i*3+1],m.pos[i*3+2]])};})};
    }
  }
  acache.set(z.id,{key,a});return a;
}
function zone3(z,defR){
  const F=flat(z,defR),a=attach(z,defR);if(!a)return F;
  const old=zcache.get(z.id);if(old&&old.rev===stateRev&&old.a===a&&old.F===F)return old.o;
  const pts=[];for(const {P,pts:Q} of a.parts){const M=P?partMatrix(P):[1,0,0,0,0,1,0,0,0,0,1,0];if(M)for(const q of Q)pts.push([0,1,2].map(r=>M[r*4]*q[0]+M[r*4+1]*q[1]+M[r*4+2]*q[2]+M[r*4+3]));}
  if(!pts.length)return F;
  const lo=[9,9,9],hi=[-9,-9,-9];pts.forEach(p=>p.forEach((v,i)=>{lo[i]=Math.min(lo[i],v);hi[i]=Math.max(hi[i],v);}));
  const o={...F,c:lo.map((v,i)=>(v+hi[i])/2),pts,hull:true,k:z.s3&&z.p3?1:z.s3||1,on:a.f.n};
  zcache.set(z.id,{rev:stateRev,a,F,o});return o;
}
function hull2(p){p=[...p].sort((a,b)=>a.x-b.x||a.y-b.y);const h=[],turn=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);for(const q of p){while(h.length>1&&turn(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q);}const n=h.length+1;for(let i=p.length-2;i>=0;i--){const q=p[i];while(h.length>=n&&turn(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q);}h.pop();return h;}

/* ---------- Chargement ---------- */
let D=null,keyAt=-1,ready=false,state=[],loading=null,canvas=null,gl=null,prog=null,U={},meshes=[],ext=[],extLoad=null,aniso=null;
const script=f=>new Promise((ok,ko)=>{const s=document.createElement("script");s.src=f;s.onload=ok;s.onerror=()=>{s.remove();ko(new Error("fichier "+f+" introuvable à côté de index.html"));};document.head.appendChild(s);});
const CH=192*3; // triangles par paquet : une boîte englobante par paquet accélère les rayons
async function unpack(D){
  const bin=Uint8Array.from(atob(D.geo),c=>c.charCodeAt(0));
  const buf=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),S=new Float32Array(buf,D.samples.o,D.samples.n*12);
  const list=D.meshes.map((m,mi)=>{
    const q=new Uint16Array(buf,m.vo,m.nv*6),pos=new Float32Array(m.nv*3);
    for(let i=0;i<m.nv;i++)for(let a=0;a<3;a++)pos[i*3+a]=m.lo[a]+q[i*6+a]/65535*(m.hi[a]-m.lo[a]);
    const o={...m,pos,vb:new Uint8Array(buf,m.vo,m.nv*12),idx:new Uint32Array(buf,m.io,m.ni)};
    o.boxes=chunks(o,0,m.ns);o.parts=D.parts.filter(p=>p.m===mi).map(p=>Object.assign(p,{M:o,S,boxes:chunks(o,p.i0,p.n)}));return o;});
  await Promise.all(list.map(async m=>{if(m.glass)return;if(m.tex==="edm"){m.img=drawEDM();return;}m.img=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error("texture illisible : "+m.tex));i.src=D.textures[m.tex];});}));
  delete D.geo;return list;
}
function chunks(m,from,n){
  const out=[];for(let a=from;a<from+n;a+=CH){const b=Math.min(from+n,a+CH),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    for(let k=a;k<b;k++){const v=m.idx[k]*3;for(let q=0;q<3;q++){const x=m.pos[v+q];if(x<lo[q])lo[q]=x;if(x>hi[q])hi[q]=x;}}out.push([a,b,lo,hi]);}
  return out;
}
// Données chiffrées (tools/seal3d.mjs) : la clé vient du profil ou, à défaut, du mot de passe demandé par la page
let keyFn=null,key3=null;
const bytes=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
async function unseal(E){
  if(!E.enc)return E;
  if(!(window.crypto&&crypto.subtle))throw new Error("le modèle est chiffré, ouvre l'app en https (GitHub Pages) ou en local");
  const data=bytes(E.data),iv=bytes(E.iv);
  for(let bad=false;;bad=true){
    const raw=!bad&&key3||await keyFn(E,bad),k=await crypto.subtle.importKey("raw",bytes(raw),"AES-GCM",false,["decrypt"]);let z;
    try{z=await crypto.subtle.decrypt({name:"AES-GCM",iv},k,data);}catch(e){if(bad)throw new Error("fichier du modèle 3D illisible");continue;}
    key3=raw;return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
  }
}
function load(){
  if(loading)return loading;
  loading=(async()=>{
    if(!window.G120_COCKPIT_3D)await script(DATA_FILE);
    D=await unseal(window.G120_COCKPIT_3D);delete window.G120_COCKPIT_3D;
    // clé de contact : absente des commandes du modèle, on ajoute « x:key » (1 = dans le contact, 0 = retirée)
    const ign=D.controls.findIndex(c=>/ignition_key/.test(c.d));keyAt=D.controls.push({d:"x:key",lo:0,hi:1,v0:1})-1;D.parts.forEach(q=>{if(q.d.some(e=>e.c===ign))q.key=true;});
    canvas=document.createElement("canvas");canvas.className="c3d";
    gl=canvas.getContext("webgl2",{antialias:true,alpha:false});if(!gl)throw new Error("WebGL2 n'est pas disponible dans ce navigateur");
    meshes=await unpack(D);state=D.controls.map(c=>c.v0);
    initGL();
    canvas.addEventListener("webglcontextlost",e=>e.preventDefault());
    canvas.addEventListener("webglcontextrestored",()=>{initGL();if(cur)cur.dirty();});
    ready=true;setTimeout(loadExt,300);
  })();
  loading.catch(()=>{loading=null;});
  return loading;
}
// Cellule de l'avion : chargée ensuite, le cockpit s'utilise sans l'attendre
function loadExt(){
  if(extLoad)return extLoad;
  extLoad=(async()=>{if(!window.G120_EXTERIEUR_3D)await script(EXT_FILE);const X=await unseal(window.G120_EXTERIEUR_3D);delete window.G120_EXTERIEUR_3D;const l=await unpack(X);if(!gl.isContextLost())l.forEach(upload);ext=l;if(cur)cur.dirty();})();
  extLoad.catch(e=>{extLoad=null;console.warn("Extérieur de l'avion indisponible :",e.message);});return extLoad;
}
/* Écran de l'EDM redessiné : la texture du modèle n'a que 340 pixels de large. Coordonnées relevées sur cette texture (×4). */
function drawEDM(){
  const c=document.createElement("canvas");c.width=2048;c.height=1515;const g=c.getContext("2d"),k=2048/1348.4;g.fillStyle="#040506";g.fillRect(0,0,2048,1515);g.setTransform(k,0,0,k,-1.6*k,27.6*k);
  const T=(t,x,y,s,al="center",col="#fff",w=700)=>{g.font=`${w} ${s}px Arial,Helvetica,sans-serif`;g.textAlign=al;g.textBaseline="middle";g.fillStyle=col;g.fillText(t,x,y);},G="#d5dadd";
  const L=(pts,w,col="#c9ced1")=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();};
  L([[145,8],[190,-16],[1168,-16],[1205,4]],5);L([[145,918],[190,960],[1185,960],[1205,942]],5);L([[138,857],[1210,857]],6);
  g.strokeStyle="#eef0ee";g.lineWidth=15;for(const [a,b] of [[Math.PI*1.01,Math.PI*1.99],[Math.PI*.01,Math.PI*.99]]){g.beginPath();g.ellipse(409,216,165,194,0,a,b);g.stroke();}
  L([[290,216],[530,216]],7);T("RPM",404,125,38);T("MAP",408,299,38);T("in Hg abs",409,333,25,"center",G,400);
  [["500",236,196,"right"],["1000",246,120,"right"],["1500",286,53,"right"],["2500",526,54,"left"],["2700",562,108,"left"],["10",230,236,"right"],["15",268,349,"right"],["20",357,430,"center"],["25",468,430,"center"],["30",546,352,"left"],["35",590,235,"left"]].forEach(q=>T(q[0],q[1],q[2],27,q[3],G,600));
  T("FUEL",798,38,36);T("F QTY",1068,38,36);T("OIL",546,460,36);
  const bar=(x,y0,y1,n,ny,u,uy,tk)=>{g.fillStyle="#1a1d1f";g.fillRect(x-14,y0,28,y1-y0);T(n,x,ny,n.length>4?33:36);T(u,x,uy,28);tk.forEach(([t,y])=>T(t,x-25,y,27,"right",G,600));};
  bar(736,104,314,"PRESS",79,"PSI",393,[["45",128],["14",254]]);bar(870,104,314,"FLOW",79,"LPH",393,[["120",110],["90",162],["60",211],["30",261],["0",312]]);
  for(const [x,n] of [[1006,"LEFT"],[1142,"RIGHT"]])bar(x,104,314,n,79,"LTRS",393,[["F",110],["3/4",162],["1/2",211],["1/4",261],["E",312]]);
  bar(214,526,736,"EGT",500,"°C",816,[["900",562],["800",629],["700",694]]);bar(348,526,736,"CHT",500,"°C",816,[["260",554],["66",688]]);bar(484,526,736,"PRESS",500,"PSI",816,[["115",544],["90",587],["60",636],["25",691]]);bar(620,526,736,"TEMP",500,"°C",816,[["118",543],["60",639],["40",671]]);
  bar(880,530,738,"VOLTS",504,"V",818,[["32",555],["29.5",584],["22",642],["18",671]]);bar(1015,530,738,"AMPS",504,"A",818,[["+80",558],["0",635],["-80",713]]);bar(1152,530,738,"OAT",504,"°C",818,[["40",567],["20",610],["0",653],["-20",695],["-40",738]]);
  T("Fuel used:",376,888,30,"right");T("LTRS, remaining:",449,888,30,"left");T("LTRS",745,888,33,"left");T("Time to empty:",847,888,33,"left");T("MENU LINE",688,938,34,"center",G);
  return c;
}
function upload(m){
  m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,m.vb,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.idx,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,12,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.BYTE,true,12,6);
  gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,12,8);
  gl.bindVertexArray(null);if(m.glass)return;
  m.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,m.t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m.img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
}
function initGL(){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));return o;};
  prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec2 n;layout(location=2) in vec2 t;
uniform vec3 lo,hi,eye,R,Up,F;uniform vec4 uvr,M[3];uniform vec2 k;out vec3 wn,wp;out vec2 uv;
void main(){vec4 q=vec4(mix(lo,hi,p),1.);wp=vec3(dot(M[0],q),dot(M[1],q),dot(M[2],q));vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);wn=vec3(dot(M[0].xyz,o),dot(M[1].xyz,o),dot(M[2].xyz,o));
uv=mix(uvr.xy,uvr.zw,t);vec3 d=wp-eye;float z=dot(d,F);const float a=.02,b=60.;
gl_Position=vec4(dot(d,R)*k.x,dot(d,Up)*k.y,(z*(a+b)-2.*a*b)/(b-a),z);}`));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 wn,wp;in vec2 uv;uniform sampler2D tex;uniform vec3 eye;uniform float mode;out vec4 c;
void main(){vec3 v=normalize(eye-wp),n=normalize(wn);if(dot(n,v)<0.)n=-n;
if(mode>1.5){float f=pow(1.-max(dot(n,v),0.),3.);c=vec4(mix(vec3(.45,.56,.6),vec3(.86,.93,.97),f),.07+.4*f);return;}
vec4 q=texture(tex,uv,-.6);if(q.a<.4)discard;if(mode>.5){c=vec4(q.rgb,1.);return;}
float sky=.5+.5*n.y,sun=max(dot(n,normalize(vec3(.35,.8,.5))),0.),head=max(dot(n,v),0.);
float s=pow(max(dot(reflect(-v,n),normalize(vec3(-.2,.9,.4))),0.),24.)*.08;
c=vec4(pow(q.rgb,vec3(.86))*(.42+.22*sky+.32*sun+.32*head)+s,1.);}`));
  gl.linkProgram(prog);gl.useProgram(prog);
  for(const u of ["lo","hi","eye","R","Up","F","uvr","k","M","mode"])U[u]=gl.getUniformLocation(prog,u);
  aniso=gl.getExtension("EXT_texture_filter_anisotropic");[...meshes,...ext].forEach(upload);
  gl.enable(gl.DEPTH_TEST);gl.frontFace(gl.CCW);gl.cullFace(gl.BACK);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(.55,.66,.78,1);
}
// Matrice 3×4 (lignes) d'une pièce selon l'état des commandes ; null = masquée
const IDENT=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0]);
function partMatrix(P){
  if(P.rev===stateRev)return P.mat;
  let M=null;const S=P.S;P.rev=stateRev;P.mat=null;
  for(const q of P.d){
    const c=D.controls[q.c],n=D.samples.k-1,t=lim(0,n,(state[q.c]-c.lo)/((c.hi-c.lo)||1)*n),i=q.step?Math.round(t):Math.min(n-1,Math.floor(t)),f=q.step?0:t-i,a=(q.at+i)*12,A=new Float32Array(12);
    for(let k=0;k<12;k++)A[k]=S[a+k]+(f?(S[a+12+k]-S[a+k])*f:0);
    if(!A[0]&&!A[1]&&!A[2])return null;
    if(!M){M=A;continue;}
    const R=new Float32Array(12);for(let r=0;r<3;r++)for(let k=0;k<4;k++)R[r*4+k]=M[r*4]*A[k]+M[r*4+1]*A[4+k]+M[r*4+2]*A[8+k]+(k===3?M[r*4+3]:0);M=R;
  }
  if(P.key&&state[keyAt]<1){ // clé qui entre ou sort : elle glisse vers le pilote puis disparaît
    const k=state[keyAt],s=Math.min(1,k*4),c=P.lo.map((v,i)=>(v+P.hi[i])/2);if(k<.02)return null;
    for(let i=0;i<3;i++){const w=M[i*4]*c[0]+M[i*4+1]*c[1]+M[i*4+2]*c[2]+M[i*4+3];for(let j=0;j<4;j++)M[i*4+j]*=s;M[i*4+3]+=(1-s)*w;}
    M[11]+=(1-k)*.07;
  }
  return P.mat=M;
}
const inBox=(lo,hi,o,d,best)=>{let t0=0,t1=best;for(let a=0;a<3;a++){const i=1/d[a];let q=(lo[a]-o[a])*i,r=(hi[a]-o[a])*i;if(q>r){const s=q;q=r;r=s;}if(q>t0)t0=q;if(r<t1)t1=r;}return t0<=t1+1e-6;};
function rayTris(m,boxes,lo,hi,o,d,best,front){
  if(!inBox(lo,hi,o,d,best))return best;
  const [ox,oy,oz]=o,[dx,dy,dz]=d,P=m.pos,I=m.idx;
  for(const [from,to,bl,bh] of boxes){if(!inBox(bl,bh,o,d,best))continue;
  for(let k=from;k<to;k+=3){
    const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,ax=P[a],ay=P[a+1],az=P[a+2];
    const ex=P[b]-ax,ey=P[b+1]-ay,ez=P[b+2]-az,fx=P[c]-ax,fy=P[c+1]-ay,fz=P[c+2]-az;
    const px=dy*fz-dz*fy,py=dz*fx-dx*fz,pz=dx*fy-dy*fx,det=ex*px+ey*py+ez*pz;if(det>-1e-14&&det<1e-14||front&&det<0)continue;
    const iv=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=(sx*px+sy*py+sz*pz)*iv;if(u<0||u>1)continue;
    const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex,v=(dx*qx+dy*qy+dz*qz)*iv;if(v<0||u+v>1)continue;
    const t=(fx*qx+fy*qy+fz*qz)*iv;if(t>1e-4&&t<best)best=t;
  }}
  return best;
}
// Premier triangle touché par un rayon : {t,p} ou null. what : 0 = cockpit, 1 = cockpit sans les pièces mobiles, 2 = tout l'avion
function raycast(o,d,what=0){
  let best=Infinity;
  for(const m of what===2?[...meshes,...ext]:meshes){if(m.glass)continue;
    const fr=what===2&&ext.includes(m);best=rayTris(m,m.boxes,m.lo,m.hi,o,d,best,fr);
    if(what!==1)for(const P of m.parts){const M=partMatrix(P);if(!M)continue; // rayon ramené dans le repère de repos de la pièce
      const q=[o[0]-M[3],o[1]-M[7],o[2]-M[11]],T=v=>[0,1,2].map(k=>M[k]*v[0]+M[4+k]*v[1]+M[8+k]*v[2]);
      best=rayTris(m,P.boxes,P.lo,P.hi,T(q),T(d),best,fr);}
  }
  return best<Infinity?{t:best,p:add(o,d,best)}:null;
}

/* ---------- Commandes : du texte de l'étape au mouvement ----------
   Chaque commande a un nom, un motif pour la reconnaître dans le nom d'une zone, et des mots -> position. */
const NORM=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const ON=/\b(ON|MARCHE|ALLUM\w*|ENCLENCH\w*|CONNECT\w*|ENGAGE\w*|ARMED?|ACTIV\w*)\b/,OFF=/\b(OFF|ARRET\w*|ETEI\w*|COUP\w*|DECLENCH\w*|DECONNECT\w*|CUT)\b/;
const OPEN=/\b(OPEN\w*|OUV\w+|PULL\w*|TIR\w+|OUT)\b/,SHUT=/\b(CLOSE\w*|FERM\w*|PUSH\w*|POUSS\w*|IN|LOCK\w*|VERR(OU\w*)?|ENFONC\w*|GUARDED|NORMAL)\b/;
const num=(re,fn)=>[re,m=>fn(+m[1])];
const C=(d,n,k,w,x)=>({d:[].concat(d),n,k,w:w||[[ON,1],[OFF,0]],sw:!w,...x}),A="sim/cockpit2/";
const HALF=[[ON,1],[/\b(MAX\w*|BRIGHT|JOUR|DAY|FULL)\b/,1],[OFF,0],[/\b(MIN\w*|NIGHT|NUIT|DIM)\b/,.35]];
const CENTER=[[/\bARRIERE\b/,.35],[/\b(SET|NEUTR\w*|T ?\/ ?O|TAKE ?-?OFF|DECOLLAGE|CENTR\w*|ZERO|0)\b/,0],[/\b(LEFT|GAUCHE|NOSE DOWN|PIQUER)\b/,-.6],[/\b(RIGHT|DROITE|NOSE UP|CABRER)\b/,.6]];
const CHECK=/\b(CHECK\w*|VERIF\w*|CONTROL\w*|TEST\w*|ESSAI\w*|FREE|LIBRES?|CORRECT|CYCLE\w*|MOVE\w*)\b/;
const inHg=num(/\b(\d{1,2}(?:\.\d)?) ?IN\.? ?HG/,n=>lim(0,1,(n-8)/21)), pct=num(/(?<!\d ?% ?[-–] ?)\b(\d{1,3}) ?%(?! ?[-–] ?\d)/,n=>n/100), rng=[/\b\d{2} ?% ?[-–] ?\d{2,3} ?%|\b\d{4} ?[-–] ?\d{4}\b/,.75];
const CAGE=[[/\b(UNCAGE\w*|UNLOCK\w*|LIBER\w*|DECAL\w*)\b/,0],[/\b(CAGE\w*|QUICK ERECT|ERECT|CALE\w*|PULL|TIRE\w*)\b/,1]];
const REQ=/\b(AS|IF|SI) (REQUIRED|DECIDED|NECESSARY|NECESSAIRE|BESOIN)\b/,SET=/\b(SET|ADJUST\w*|AJUST\w*|REAJUST\w*|REGL\w*|REDUCE|INCREASE)\b/;
const DRILL=/\b(TEST\w*|ESSAI\w*|FREE|LIBRES?|CYCLE\w*|RECYCL\w*|MOVEMENT)\b/, TUNE=/\b(AS (REQUIRED|DECIDED|NECESSARY)|ADJUST\w*|AJUST\w*|REAJUST\w*|REGL\w*|SELON|SET)\b/;
const DEFS=[
  C(A+"electrical/battery_on[0]","Batterie",/\bBATT?(ERY|ERIE)?\b(?! BUS)/),
  C(A+"electrical/generator_on[0]","Alternateur",/\b(ALTERNAT(OR|EUR)|ALTN?R?|GEN(ERATOR|E)?)\b(?! ?(AIR|STATIC))/),
  C(A+"electrical/cross_tie","Bus tie",/BUS ?TIE/,[[/\bAUTO\b/,1],[/\bMAN(UAL|UEL)?\b/,.5],[ON,1],[OFF,0]],{sw:true}),
  C(A+"engine/actuators/fuel_pump_on[0]","Pompe carburant",/(FUEL|AUX|BOOST|ELEC\w*|ESSENCE|CARBURANT) ?(PUMP|POMPE)|POMPE|\bPUMP\b/,[[ON,1],[/\bPOMPE\b/,1],[OFF,0]],{sw:true}),
  C(A+"switches/strobe_lights_on","Feux anticollision",/ANTI ?-?COL|STROBE|ACL/),
  C(A+"switches/avionics_power_on","Avionic master",/AVIONI(C|QUE)S?( MASTER)?/),
  C(A+"switches/navigation_lights_on","Feux de position",/POS(ITION)? ?LI?GH?TS?|NAV(IGATION)? ?LI?GH?TS?|FEUX DE (POS|NAV)/),
  C(A+"switches/landing_lights_on","Phare d'atterrissage",/LANDING ?LI?GH?T|LDG ?LI?GH?T|PHARE D/,[[ON,1],[/\bPHARES?\b/,1],[OFF,0]],{sw:true,test:true}),
  C(A+"switches/taxi_light_on","Phare de roulage",/TAXI ?LI?GH?T|ROULAGE/,[[ON,1],[/\bPHARES?\b/,1],[OFF,0]],{sw:true,test:true}),
  C(A+"ice/ice_pitot_heat_on_pilot","Réchauffage pitot",/PITOT|P ?\/ ?S/),
  C(A+"switches/generic_lights_switch[109]","Éclairage instruments",/INSTR\w* ?LI?GH?T/),
  C(A+"switches/generic_lights_switch[106]","Night / Day",/NIGHT|\bDAY\b|JOUR/,[[/\b(DAY|JOUR)\b/,0],[/\b(NIGHT|NUIT)\b/,1]]),
  C(A+"switches/generic_lights_switch[107]","Climatisation ON / VENT / OFF",/AIR ?COND|CLIM|VENT/,[[ON,1],[/\bVENT\w*\b/,.5],[OFF,0]],{all:true}),
  C(A+"switches/generic_lights_switch[108]","Ventilation HI / LO",/VENT/,[[/\bHI(GH)?\b/,1],[/\bLO(W)?\b/,0],[ON,1],[OFF,0]]),
  C(A+"switches/generic_lights_switch[103]","Dimmer map",/DIMMER ?MAP|MAP ?LIGHT/,HALF),
  C(A+"switches/panel_brightness_ratio[0]","Dimmer panel",/DIMMER ?PANEL|PANEL ?LIGHT/,HALF),
  C(A+"switches/generic_lights_switch[110]","Dimmer instruments",/DIMMER ?INST/,HALF),
  C(A+"engine/actuators/ignition_key[0]","Magnétos / démarreur",/MAGN|IGNITION|CONTACT|START|DEMARR|\bKEY\b|\bCLE\b/,[[/\b(OFF|ARRET)\b/,0],[/\b(BOTH|1 ?\+ ?2|L ?\+ ?R|R ?\+ ?L)\b/,3],[/\b(START(?!\w* \d)\w*|DEMARR\w*|LANC\w*|ENGAGE)\b/,4],[/\b(LEFT|GAUCHE|L)\b(?!\/)/,2],[/\b(RIGHT|DROITE|R)\b/,1]],{cycle:[1,3,2,3],spring:[4,3],mag:true}),
  C(A+"fuel/fuel_tank_selector","Sélecteur carburant",/FUEL ?(SEL|TANK|VALVE|COCK)|SELECT\w* (CARB|ESS|RESERV)|ROBINET|RESERVOIR|TANK/,[[/\b(OFF|FERM\w*|SHUT)\b/,0],[/\b(LEFT|GAUCHE|L\.?H|LOWEST|MOINS PLEIN\w*)\b/,1],[/\b(RIGHT|DROITE|R\.?H|FULLEST|FULLER|PLUS PLEIN\w*)\b/,3],[/\b(ON|OPEN|OUVERT\w*)\b/,1]],{toggle:v=>v===1?3:1}),
  C(A+"engine/actuators/throttle_ratio[0]","Gaz",/THROT|\bGAZ\b|MANETTE DE GAZ|\bPOWER\b|PUISSANCE|PLA\b/,[[/\b\d{2} ?% ?[-–] ?\d{2,3} ?%/,.75],inHg,pct,num(/\b(\d{3,4}) ?(?:RPM|TR|T\/?MIN|TOURS)\b/,n=>lim(0,1,(n-700)/2000)),[/ENTRE R ET E/,.461],[/\bE DE THROTTLE/,.405],[/ENTRE THROTTLE\W+IDLE/,.299],[/\b(IDLE|RALENTI|REDUI\w*|REDUCE|CLOSED?|RETARD|PULL BACK)\b/,0],[/\b(FULL OPEN|FULL FORWARD|FULL|PLEIN\w*|TAKE ?-?OFF)\b/,1],[/\b(INCREASE|CLIMB POWER)\b/,.85],[/\bPOWER FOR LEVEL/,.6],[/\b(1 ?\/ ?4 OPEN|1 ?\/ ?4|1 ?\/ ?2|QUARTER|CRACK\w*)\b/,.25]],{grip:.4,cycle:[1,0,null],tune:.7}),
  C(A+"engine/actuators/prop_ratio[0]","Hélice",/\bPROP|HELICE|\bRPM\b|PAS\b/,[rng,num(/\b(\d{4})\b/,n=>lim(0,1,(n-1700)/1000)),[/\b(HIGH RPM|MAX\w*|HIGH|FULL FORWARD|FULL|FWD|FORWARD|AVANT|PETIT|INCREASE)\b/,1],[/\b(LOW|GRAND|MIN|DECREASE|FULL (AFT|BACK)|ARRIERE)\b/,0]],{grip:.4,cycle:[0,1]}),
  C(A+"engine/actuators/mixture_ratio[0]","Mélange",/MIXT|MELANGE|RICHESSE/,[num(/\b(\d{2}) ?L ?\/ ?H/,n=>lim(.35,1,(n-40)/56)),[/\bLEAN TO M\b/,.574],[/\bEGT\b/,.7],[/\b(FULL ?RICH|RICH\w*|PLEIN\w*|FULL FORWARD|FWD|FORWARD|OPEN)\b/,1],[/\bENRICH\w*/,1],[/\b(APPAUVR\w*|BEST POWER)\b/,.75],[/\b(LEAN CUT ?-?OFF|LEAN|IDLE ?-? ?CUT ?-? ?OFF|CUT ?-?OFF|CUT|ICO|OFF|ETOUFF\w*|COUP\w*|PAUVRE|IDLE)\b/,0]],{grip:.4,tune:.8}),
  C(A+"switches/generic_lights_switch[102]","Friction",/FRICTION/,[[/\b(LOCK\w*|TIGHT\w*|SERR\w*|ON|SET)\b/,1],[/\b(OFF|LOOSE\w*|DESSERR\w*|FREE)\b/,0]],{grip:.4}),
  C(A+"engine/actuators/carb_heat_ratio[0]","Air de secours (ALT AIR)",/ALT(ERNATE|N)? ?AIR|AIR (ALT|SEC)|CARB ?HEAT/,[[ON,1],[OPEN,1],[OFF,0],[SHUT,0]]),
  C(A+"controls/flap_handle_request_ratio","Volets",/FLAP|VOLET/,[[/\b(UP|RENTR\w*|LISSE|0|ZERO)\b/,0],[/\b(T ?\/ ?O|TAKE ?-?OFF|DECOL\w*|APP\w*|15|1)\b/,.193],[/\b(LAND\w*|LDG|ATT\w*|2)\b/,.316],[/\b(FULL|DOWN|SORT\w*|3|40|60)\b/,1]],{cycle:[1,0],slow:2.5}),
  C(A+"controls/gear_handle_down","Train",/\bGEAR\b|\bLDG\b(?! ?L)|TRAIN\b/,[[/\b(UP|RENTR\w*|RETRACT\w*)\b/,0],[/\b(DOWN|DN|SORT\w*|EXTEND\w*|BAS)\b/,1]],{slow:3}),
  C(A+"controls/parking_brake_ratio","Frein de parc",/PARK|FREINS? DE PARC/,[[/\b(SET|ON|SERR\w*|MIS|APPL\w*|PULL\w*|TIRE\w*)\b/,0],[/\b(RELEAS\w*|OFF|DESSERR\w*|LIBER\w*|LACH\w*|ENLEV\w*)\b/,1]]),
  C([A+"controls/yoke_pitch_ratio",A+"controls/yoke_roll_ratio"],"Manche",/STICK|MANCHE|YOKE|FLIGHT ?CONTROLS?|COMMANDES? DE VOL|AILERON(?! ?TRIM)|ELEVATOR(?! ?TRIM)|CONTROLS/,[],{grip:.3,seq:t=>/RELEASE|RELACH/.test(t)?[[0,0]]:/AILERON.*(NEUTRAL|NEUTRE)/.test(t)?[[1,0]]:/NEUTRAL|NEUTRE/.test(t)?[[[0,0],[1,0]]]:/AILERON/.test(t)?[[1,.8]]:/FORWARD|PUSH|POUSS/.test(t)?[[0,-.9]]:/PULL|TIR|BACK|CABR/.test(t)?[[0,.8]]:/LOWER/.test(t)?[[0,.6],[0,.15]]:DRILL.test(t)||/CHECK/.test(t)?[[0,.8],[0,-.8],[0,0],[1,.8],[1,-.8],[1,0]]:[]}),
  C(A+"controls/yoke_heading_ratio","Palonnier",/RUDDER(?! ?TRIM)|PALON|PEDAL/,[],{pair:true,seq:t=>/NEUTRAL|NEUTRE/.test(t)?[[0,0]]:/OPPOS|FULL(?!.*FREE)/.test(t)?[[0,1]]:/CHECK|STEER|YAW|FREE|TEST/.test(t)?[[0,1],[0,-1],[0,0]]:[]}),
  C([A+"controls/left_brake_ratio",A+"controls/right_brake_ratio"],"Freins (pointes de pied)",/TOE|BRAKE|FREIN(?!S? DE P)/,[],{pair:true,seq:t=>{const on=[[0,1],[1,1]],off=[[0,0],[1,0]];return /RELEASE|LACH/.test(t)&&!/PRESS/.test(t)?[off]:/PRESS/.test(t)&&!/RELEASE/.test(t)?[on]:[on,off];}}),
  C(A+"controls/elevator_trim","Trim de profondeur",/ELEV\w* ?TRIM|PITCH ?TRIM|TRIM (DE )?PROF|\bTRIMS?\b/,CENTER,{cycle:[-.6,.6,null]}),
  C(A+"controls/aileron_trim","Trim d'aileron",/AIL\w* ?TRIM|TRIM D.?AIL|\bTRIMS?\b/,CENTER,{cycle:[-.6,.6,null]}),
  C(A+"controls/rudder_trim","Trim de direction",/RUD\w* ?TRIM|TRIM (DE )?DIR|\bTRIMS?\b/,CENTER,{cycle:[-.6,.6,null]}),
  C(A+"pressurization/actuators/fan_setting","Distribution d'air cabine",/DISTRIB|\bFAN\b|VENTIL|DEFROST|DESEMB/,[[ON,2],[/\b(MAX|HIGH)\b/,2],[OFF,0]]),
  C(A+"pressurization/actuators/heater_on","Chauffage cabine",/TEMPER|CHAUFF|HEATER/,[[ON,2],[/\b(HOT|WARM|CHAUD|MAX)\b/,2],[OFF,0],[/\b(COLD|FROID)\b/,0]]),
  C("sim/flightmodel2/misc/canopy_open_ratio","Verrière",/CANOPY|VERRIERE/,[[/\b(OPEN\w*|OUV\w+|PUSH)\b/,1],[/\b(CLOSED?|FERM\w*|LOCKED|VERR(OU\w*)?)\b/,0]],{slow:3}),
  C("CMND=sim/flight_controls/landing_gear_emer_on","Manette NORMAL / EMERGENCY",/EMER\w* ?(GEAR|LDG|LANDING)|GEAR ?(EMER|EXT)|TRAIN ?SEC|JETTISON|LARGAGE/,[[/\bNORMAL\b/,0],[/\b(EMERG\w*|EXTEN[DS]\w*|SECOURS|PULL|EJECT)\b/,1]]),
  C("CMND=sim/instruments/ah_fast_erect_copilot","Horizon électrique : calage / redressement",/ELEC\w* ?HORIZON(?!.*ADJ)|QUICK ?ERECT/,CAGE),
  C("CMND=sim/instruments/ah_cage","Horizon à dépression : calage",/HORIZON.*\bCAG|\bCAG.*HORIZON/,CAGE),
  C("x:g_reset","Remise à zéro du G-mètre",/G ?-?METER.*(PUSH|SET)|ACCELERO.*(PUSH|SET)/,[],{push:true}),
  C("x:alt_static","Statique de secours",/STATIC|STATIQUE/,[[ON,1],[/\b(ALTERNATE|SECOURS)\b/,1],[OPEN,1],[OFF,0],[SHUT,0]]),
  C("x:emer_avionic","Emergency avionic",/EMER\w* ?AVION/,[[ON,1],[OPEN,1],[OFF,0],[SHUT,0]]),
  C("x:elt","ELT",/\bELT\b|BALISE/,[[/\bON\b/,1],[/\b(ARM\w*|OFF|AUTO)\b/,0]]),
  C("x:fire","FIRE",/\bFIRE\b|\bFEU\b/,[],{seq:t=>/PUSH|PRESS|APPUY/.test(t)?[[0,1],[0,0]]:[]}),
  C("x:dme","DME",/\bDME\b/,[[/\bN(AV)? ?1\b/,0],[/\bN(AV)? ?2\b/,1]]),
  C("x:mark_g","Mark event gauche",/MARK/,[],{push:true}),C("x:mark_d","Mark event droite",/MARK/,[],{push:true}),
  C("CMND=sim/radios/stby_adf1_hundreds_up","Fréquence ADF",/ADF.*FREQ/,[],{push:true}),
  C(A+"radios/actuators/adf1_power","ADF",/\bADF\b(?!.*FREQ)/,[[ON,2],[OFF,0]]),
  C(A+"radios/actuators/audio_volume_com1","Volume pilote",/AUDIO(?!.*COPIL).*VOL/,HALF),C(A+"radios/actuators/audio_volume_com1_copilot","Volume copilote",/COPIL.*VOL/,HALF),
];
const BTN={clr:"CLR",cdi:"CDI",com_ff:"C",cursor:"CRSR",cvol:"VOL",direct:"DCT",ent:"ENT",fpl:"FPL",menu:"MENU",msg:"MSG",nav_com_tog:"C/V",nav_ff:"V",obs:"OBS",proc:"PROC",vvol:"VLOC",zoom_in:"RNG −",zoom_out:"RNG +",ident:"IDENT",alt:"ALT",standby:"STBY",on:"ON",off:"OFF",vfr:"VFR",CLR:"CLR"};
const SLID={10:"COM3",11:"COM3 MIC",12:"COM1/2",13:"TEL",14:"SPKR",15:"SENS",16:"PLAY",17:"8",18:"9",19:"FUNC",20:"CRSR",21:"START/STOP"};
let CTL=null; // définitions réellement présentes dans le modèle : {...def, ids:[indices], parts:[...]}
function ctl(){
  if(CTL)return CTL;if(!ready)return [];
  const ix=new Map(D.controls.map((c,i)=>[c.d,i]));CTL=[];
  DEFS.forEach(f=>{const ids=f.d.map(d=>ix.get(d));if(ids.every(i=>i!=null))CTL.push({...f,key:f.d[0],ids});});
  D.controls.forEach((c,i)=>{let m,n=null,t=null;
    if((m=/^CMND=sim\/GPS\/g430n(\d)_(\w+)/.exec(c.d))&&BTN[m[2]]){t=BTN[m[2]];n="GPS"+m[1]+" "+t;}
    else if(m=/transponder_digit_(\d)/.exec(c.d)){t=m[1];n="XPDR "+t;}
    else if((m=/^CMND=sim\/transponder\/transponder_(\w+)/.exec(c.d))&&BTN[m[1]]){t=BTN[m[1]];n="XPDR "+t;}
    else if(m=/(monitor|transmit)_audio_(\w+)/.exec(c.d)){t=(m[2]==="mkr"?"MKR":m[2].toUpperCase().replace("ADF1","ADF"))+(m[1]==="transmit"?" MIC":"");n="Audio "+t;}
    else if(m=/use_(co)?pilot_audio/.exec(c.d)){t=m[1]?"CREW":"PILOT";n="Audio "+t;}
    else if(m=/custom_slider_on\[(\d+)\]/.exec(c.d)){t=SLID[m[1]];n=(m[1]>16?"XPDR ":"Audio ")+t;}
    if(n){CTL.push({d:[c.d],key:c.d,n,t:NORM(t),k:null,w:[],push:true,ids:[i]});return;}
    if(c.cb)CTL.push({d:[c.d],key:c.d,n:"Disjoncteur "+c.cb,k:null,cb:true,w:[[/\b(OUT|OFF|PULL\w*|TIR\w*)\b/,1-cbIn(c)],[/\b(IN|ON|SET|PUSH\w*|RESET|ENFONC\w*|ENCLENCH\w*)\b/,cbIn(c)]],ids:[i]});});
  const cbs=D.controls.map((c,i)=>c.cb?i:-1).filter(i=>i>=0); // zone « Circuit breaker panel » : tous les disjoncteurs ensemble
  if(cbs.length)CTL.push({d:["breakers"],key:"breakers",n:"Tous les disjoncteurs",k:null,w:[],group:true,cbs:true,ids:cbs});
  const lamps=ix.get("sim/cockpit/warnings/annunciator_test_pressed");
  if(lamps!=null)CTL.push({d:["lamps"],key:"lamps",n:"Voyants (test)",k:/ANNUN|VOYANT|WARNING ?PANEL|\bTEST\b/,w:[],any:[[0,0],[0,1],[0,0],[0,1]],ids:[lamps],lamps:true});
  // zone « All switches » : tous les interrupteurs électriques ensemble
  const sw=CTL.filter(f=>(f.sw||f.all));
  if(sw.length)CTL.push({d:["switches"],key:"switches",n:"Tous les interrupteurs",k:/ALL (ELECTRICAL |OTHER )?SWITCHES|TOUS LES (SWITCH|INTER)/,w:[],group:true,ids:sw.flatMap(f=>f.ids)});
  CTL.forEach(f=>f.parts=f.cbs?[]:D.parts.filter(p=>p.d.some(q=>f.ids.includes(q.c)&&(f.lamps||!q.step))));
  return CTL;
}
const catalog=()=>ctl().map(f=>({key:f.key,n:f.n,cb:!!f.cb})).sort((a,b)=>a.cb-b.cb||a.n.localeCompare(b.n));
// Commandes situées dans une zone : [{f,frac,dist}] (pièces prises dans leur position de repos)
const inZone=new Map();
function candidates(z,z3){
  const old=inZone.get(z.id);if(old&&old.key===z3.key)return old.list;
  const list=[];
  for(const f of ctl()){let best=null;
    for(const P of f.parts){
      const I=P.M.idx,X=P.M.pos,c=P.lo.map((v,a)=>(v+P.hi[a])/2);
      if(len(sub(c,z3.c))>Math.max(z3.hu,z3.hv)*1.5+.25)continue;
      let n=0,k=0,near=1e9;const st=3*Math.max(1,Math.floor(P.n/900));
      for(let i=P.i0;i<P.i0+P.n;i+=st){const v=I[i]*3,q=[X[v]-z3.c[0],X[v+1]-z3.c[1],X[v+2]-z3.c[2]],a=dot(q,z3.U)/z3.hu,b=dot(q,z3.V)/z3.hv;n++;near=Math.min(near,len(q));if(Math.abs(dot(q,z3.N))<.12&&(z3.isR?Math.abs(a)<=1.05&&Math.abs(b)<=1.05:a*a+b*b<=1.1))k++;}
      const q=sub(c,z3.c),dist=Math.hypot(dot(q,z3.U)/z3.hu,dot(q,z3.V)/z3.hv),frac=k/n;
      if(!best||frac>best.frac||(frac===best.frac&&dist<best.dist))best={f,frac,dist,near};
    }
    if(best&&(best.frac>0||best.near<.12))list.push(best);
  }
  inZone.set(z.id,{key:z3.key,list});return list;
}
// Position enfoncée d'un disjoncteur : 0, sauf les deux FDR, montés à l'envers dans le modèle (sortis avion froid, enfoncés à la prévol)
const cbIn=c=>c.cb==="FDR"?1:0;
// Texte utile d'une action : sans les notes entre parenthèses ni les guillemets (sauf s'il ne reste rien)
function core(act){const t=NORM(act).replace(/["“”«»]/g,""),u=t.replace(/\([^)]*\)?/g," ").replace(/\s+/g," ").trim();return /[A-Z0-9]/.test(u)?u:t;}
// Quelle(s) commande(s) cette étape actionne-t-elle ? z.ctl (choix manuel) prime : clé d'une commande, ou "none"
function resolve(z,act,defR){
  if(!ready||!z||z.ctl==="none")return [];
  if(z.ctl){const f=ctl().find(f=>f.key===z.ctl);return f?[f]:[];}
  if(/(BREAKERS?|\bCB|DISJONCTEURS?) PANEL\s*$|PANNEAU.*(BREAKER|DISJONCTEUR)/.test(NORM(z.name)))return ctl().filter(f=>f.cbs);
  const z3=flat(z,defR),all=candidates(z,z3),name=NORM(z.name),text=core(act),named=(z.card||/^ALL /.test(name)?ctl().map(f=>({f,frac:1,dist:0,near:0})):all).filter(c=>c.f.k&&c.f.k.test(name)&&(!c.f.group||/^ALL |^TOUS/.test(name))).sort((a,b)=>b.frac-a.frac||a.dist-b.dist);
  if(/^CB /.test(name)){const b=all.filter(c=>c.f.cb&&c.frac>.3).sort((a,b)=>a.dist-b.dist)[0];return b?[b.f]:[];}
  // boutons nommés dans l'action : code transpondeur (7000), touche (ALT, MSG…)
  let btn=all.filter(c=>c.f.t&&c.frac>.35);
  if(/TRANSP|XPDR|SQUAWK/.test(name))btn=ctl().filter(f=>/^XPDR /.test(f.n)).map(f=>({f}));
  if(btn.length>1){
    const out=[],code=/\b([0-7]{4})\b/.exec(/EMERG/.test(text)?"7700":text);if(code)for(const ch of code[1]){const b=btn.find(c=>c.f.t===ch);if(b)out.push(b.f);}
    text.split(/[^A-Z0-9\/]+/).forEach(w=>{const a=w==="SBY"||w==="STANDBY"?"STBY":w==="ALTITUDE"?"ALT":w,b=a.length>1&&btn.find(c=>c.f.t===a);if(b)out.push(b.f);});
    if(out.length)return out.filter((f,i)=>/\d$/.test(f.n)||out.indexOf(f)===i);
    if(/TRANSP|XPDR/.test(name))return [];
  }
  if(named.length>1&&named.some(c=>/yoke_heading/.test(c.f.key))){const br=/BRAKE|FREIN|\bTOE/.test(text)||!/RUDDER|YAW|STEER|PALON|PEDAL/.test(text)&&/BRAKE|FREIN/.test(name),b=named.find(c=>(br?/left_brake/:/yoke_heading/).test(c.f.key));if(b)return [b.f];}
  if(named.length&&(named[0].frac>.02||named[0].near<.06||z.card)){if(/\bTRIMS\b/.test(name))return named.filter(c=>/_trim/.test(c.f.key)).map(c=>c.f);
    const out=[named[0].f];if(/switch\[107\]/.test(out[0].key)&&/\b(HIGH|LOW|HI|LO)\b/.test(text)){const f=ctl().find(f=>/switch\[108\]/.test(f.key));if(f)out.push(f);}
    return out;}
  const inn=all.filter(c=>c.frac>.4).sort((a,b)=>a.dist-b.dist);
  if(!inn.length)return [];
  if(inn.length===1||(inn[0].dist<.4&&inn[1].dist>inn[0].dist*1.6+.15))return inn[0].f.lamps&&!/\bTEST/.test(text)?[]:inn[0].f.push&&/\bCHECK\b/.test(text)&&!/SELECT|SET|PRESS|APPUY/.test(text)&&/VOL/.test(inn[0].f.t||"")?[]:[inn[0].f];
  return [];
}
const restState=()=>ready?D.controls.map(c=>c.v0):[],getState=()=>[...state];
function setState(st){motion=null;state=[...st];stateRev++;if(cur)cur.dirty();}
/* Mouvements d'une étape à partir de l'état de l'avion : [[ [indice,valeur], … ], …] (un élément = un temps).
   Une commande déjà dans la bonne position ne bouge pas ; une fois manœuvrée, elle reste où l'étape l'a mise. */
function words(f,text){
  let hits=[];f.w.forEach(([re,x])=>{const g=new RegExp(re.source,"g");let m;while(m=g.exec(text)){hits.push({i:m.index,e:m.index+m[0].length,x:typeof x==="function"?x(m):x});if(!m[0])break;}});
  hits.sort((a,b)=>a.i-b.i||b.e-a.e);hits=hits.filter((h,i)=>!hits.slice(0,i).some(q=>h.i<q.e)); // le motif le plus long gagne
  hits=hits.filter((h,i)=>!i||!/^ *(\/|OR|OU) *$/.test(text.slice(hits[i-1].e,h.i))); // « LAND OR FULL » : la première possibilité
  return hits.map(h=>h.x).filter((x,i,a)=>!i||x!==a[i-1]);
}
function plan(z,act,defR,st){
  const out=[],full=core(act),v=[...st],name=NORM(z.name),tail=full.slice(full.lastIndexOf(":")+1).trim();
  const step=set=>{set=set.map(([k,x])=>[k,lim(D.controls[k].lo,D.controls[k].hi,x)]).filter(([k,x])=>Math.abs(v[k]-x)>1e-3);if(!set.length)return;out.push(set);set.forEach(([k,x])=>v[k]=x);};
  for(const f of resolve(z,act,defR)){
    const id=f.ids[0],c=D.controls[id],go=x=>{if(f.mag&&x>0)step([[keyAt,1]]);step([[id,x]]);}; // pas de contact sans la clé
    if(f.cbs){if(!full||/\b(IN|PUSH\w*|ENFONC\w*)\b/.test(tail)){if(!full)step(f.ids.filter(i=>D.controls[i].cb==="FDR").map(i=>[i,0]));step(f.ids.map(i=>[i,cbIn(D.controls[i])]));}continue;} // seuls ceux qui dépassent rentrent
    if(!full){const o=v[id];if(f.seq)[1,0].forEach(go);else{go(f.demo??(o>(c.lo+c.hi)/2?c.lo:c.hi));go(o);}continue;} // bouton d'essai de l'onglet Cockpit
    if(f.mag&&/\b(REMOV|RETIR|ENLEV)/.test(full)){go(0);step([[keyAt,0]]);continue;}
    if(f.mag&&/\bINSER/.test(full)){step([[keyAt,1]]);continue;}
    if(f.push&&OFF.test(full)&&/POWER/.test(name))continue; // rotation du bouton : absente du modèle
    if(f.push){go(1);go(0);continue;}
    if(f.seq){f.seq(full).forEach(q=>step((Array.isArray(q[0])?q:[q]).map(([k,x])=>[f.ids[k],x])));continue;}
    if(f.lamps){if(/\bTEST/.test(full+" "+name))[0,1,0,1].forEach(go);continue;}
    if(f.group){const off=OFF.test(full);if(off||ON.test(full))step(f.ids.map(i=>[i,off?0:1]));continue;} // seuls ceux qui ne sont pas en place bougent
    if(/\bRECYCL|\bCYCLE TO ON\b/.test(full)){go(c.lo);go(c.hi);continue;}
    const back=/\bCHECK OFF AT\b/.test(full)&&v[id]; // coupure brève des magnétos
    if(back){go(0);go(back);continue;}
    if(/INDICATOR|INDICATEUR/.test(name)&&CHECK.test(full))continue;
    if(DRILL.test(full)&&f.cycle){const o=v[id];f.cycle.forEach(x=>go(x??o));continue;}
    if(f.toggle&&/\b(SWITCH|OTHER|CHANGE\w*|AUTRE)\b/.test(full)){go(f.toggle(v[id]));continue;}
    // après les deux-points d'abord (« Descente type : 2500 RPM »), sinon toute la phrase
    let seq=words(f,tail);if(!seq.length){seq=words(f,full);if(CHECK.test(tail)&&seq.some(x=>Math.abs(x-v[id])<1e-3))continue;} // simple vérification
    if(seq.length){seq.forEach(go);if(f.spring&&Math.abs(v[id]-f.spring[0])<1e-3)go(f.spring[1]);continue;}
    if(REQ.test(full))continue;
    if(f.test&&CHECK.test(full)){const o=v[id];go(1-o);go(o);continue;} // essai d'un phare : allumé puis éteint
    if(f.tune!=null&&SET.test(full))go(f.tune);
  }
  return out;
}

/* ---------- État de l'avion au début d'une checklist ----------
   Les checklists normales s'enchaînent : chacune part de l'état où la précédente a laissé l'avion, plus ce qui se passe entre les deux.
   Les autres (urgences, briefings…) partent d'une de ces phases, avec quelques différences. checklist.start force une phase. */
const KEY={bat:"battery_on[0]",alt:"generator_on[0]",tie:"cross_tie",pump:"fuel_pump_on[0]",acl:"strobe_lights_on",avio:"avionics_power_on",pos:"navigation_lights_on",ldg:"landing_lights_on",taxi:"taxi_light_on",pitot:"pitot_heat_on_pilot",ac:"switch[107]",fan:"switch[108]",ign:"ignition_key[0]",tank:"fuel_tank_selector",thr:"throttle_ratio[0]",prop:"prop_ratio[0]",mix:"mixture_ratio[0]",fric:"switch[102]",flap:"flap_handle_request_ratio",gear:"gear_handle_down",park:"parking_brake_ratio",cage:"ah_fast_erect_copilot",canopy:"canopy_open_ratio",pitch:"yoke_pitch_ratio",roll:"yoke_roll_ratio",yaw:"yoke_heading_ratio",bl:"left_brake_ratio",br:"right_brake_ratio",fdr1:"switch[68]",fdr2:"switch[69]",key:"x:key"};
const RUN={bat:1,ign:3,key:1,canopy:0},ELEC={...RUN,alt:1,tie:1,avio:1,acl:1},FLY={...ELEC,gear:0,flap:0,park:1,mix:1};
// park : 0 = SET, 1 = RELEASE ; gaz plein avant : c'est ainsi que « Before leaving the airplane » laisse la manette
const PHASES=[
  ["froid","Parking, avion froid",/PREFLIGHT|PREVOL|VISITE/,{gear:1,park:1,thr:1,prop:1,tank:3,canopy:1,cage:1,key:0}],
  ["avant","Avant mise en route, verrière ouverte",/BEFORE (ENGINE )?START|AVANT (MISE EN ROUTE|DEMARRAGE)/,{canopy:1,park:1}],
  ["demarrage","Prêt à démarrer",/^ENGINE START$|^START|MISE EN ROUTE|DEMARRAGE/,{bat:1,canopy:0,park:0,thr:0}],
  ["demarre","Moteur tournant, au parking",/AFTER (ENGINE )?START|APRES (MISE EN ROUTE|DEMARRAGE)/,{...RUN,pump:0}],
  ["roulage","Prêt au roulage",/^TAXI|^ROULAGE/,{...ELEC,cage:0}],
  ["essais","Point d'attente, essais moteur",/ENGINE CHECK|RUN ?-?UP|ESSAIS? MOTEUR/,{...ELEC,park:1}],
  ["avantdeco","Avant décollage",/BEFORE (TAKE|LINE)|AVANT (LE )?DECOLLAGE/,ELEC],
  ["deco","Aligné, prêt à décoller",/^TAKE ?-?OFF|^DECOLLAGE/,{...ELEC,park:1,pump:1,mix:1,prop:1,flap:.193,gear:1}],
  ["montee","Montée, train et volets rentrés",/^CLIMB|^MONTEE$/,{...FLY,pump:0,thr:1}],
  ["croisiere","Croisière",/^CRUISE|^CROISIERE/,{...FLY,thr:.85,mix:.8}],
  ["descente","Descente",/^DESCENT|^DESCENTE$/,{...ELEC,gear:0,flap:0,park:1}],
  ["circuit","Arrivée dans le circuit",/LANDING PATTERN|^(LANDING|ATTERRISSAGE)$|CIRCUIT(?! BREAKER)/,{...ELEC,gear:0,flap:0,park:1,pump:0,thr:.6}],
  ["pose","Piste dégagée après l'atterrissage",/AFTER LANDING|APRES (L.)?ATTERRISSAGE/,{...ELEC,gear:1,park:1,thr:.1}],
  ["arret","Retour au parking, moteur tournant",/BEFORE LEAVING|SHUT ?-?DOWN$|ARRET MOTEUR|SECURING/,{...ELEC,gear:1,thr:.25}],
  ["parking","Au parking, moteur arrêté",/^PARKING/,{canopy:1,thr:1,mix:0,ign:0}],
];
const CASES=[
  [/FLOODED|NOYE/,"demarrage",{thr:.3,pump:1,mix:1,key:1}],[/FIRE DURING START|STARTER WARNING/,"demarre",{}],
  [/TAKE-?OFF.*ON GROUND/,"deco",{thr:1}],[/TAKE-?OFF.*(AIRBORNE|FLIGHT)|LOW LEVEL/,"montee",{}],
  [/RESTART|REDEMARRAGE/,"croisiere",{ign:0,mix:0,tank:0,pump:0,thr:0,prop:0}],[/SHUT ?-?DOWN DURING/,"croisiere",{}],
  [/POWER OFF LANDING/,"croisiere",{pump:1,thr:0}],[/GEAR UP LANDING/,"circuit",{pump:1,flap:.193}],[/LANDING WITH FLAT/,"circuit",{gear:1,pump:1,thr:.3}],
  [/RETRACTION FAILURE/,"montee",{}],[/EXTENSION FAILURE/,"circuit",{gear:1}],[/EMERGENCY LANDING GEAR|ELECTRIC FAILURE|ELECTRIQUE TOTALE|FLAPS UP PATTERN/,"circuit",{}],
  [/SPIN|VRILLE/,"croisiere",{thr:.5,pitch:.8,yaw:-1}],[/^STALL|DECROCHAGE/,"croisiere",{thr:.4,pitch:.4}],
  [/TOUCH AND GO/,"pose",{thr:0,pump:1}],[/GO AROUND|REMISE DE GAZ/,"pose",{thr:.35,pump:1}],
  [/^ARRIVEE A L/,"froid",{}],[/^WALK/,"avant",{}],[/REGLAGES|SETUP/,"roulage",{}],[/BRIEFING/,"deco",{}],[/LIMITATION/,"demarrage",{key:1}],
  [/MONTEE SUR AXE|TRANSIT/,"croisiere",{mix:1}],[/DESCENTE/,"descente",{}],
];
const OTHER=[/FAILURE|WARNING|CAUTION|EMERGENCY|FIRE|PANNE|LANDING|DITCHING|ICING|ABANDON|FAULT|POPPED|AMMETER|ROUGH|COLLISION|URGENCE|AFP|PERIODI|AIRSPEEDS|SWITCH/,"croisiere",{}]; // le reste des pannes : en vol, en croisière
function phaseOf(cl,lists){
  if(cl.start&&PHASES.some(p=>p[0]===cl.start))return {key:cl.start,x:{}};
  const find=c=>{const n=NORM(c.name).trim(),q=CASES.find(q=>q[0].test(n));if(q)return {key:q[1],x:q[2]};const p=PHASES.find(p=>p[2].test(n));return p?{key:p[0],x:{}}:OTHER[0].test(n)?{key:OTHER[1],x:{}}:null;};
  let r=find(cl);if(r)return r;
  for(let i=lists.findIndex(c=>c.id===cl.id)-1;i>=0&&!r;i--)r=find(lists[i]);return r||{key:"froid",x:{}}; // nom inconnu : comme la checklist qui précède
}
let KIX=null;
function patch(st,x){if(!KIX){KIX={};for(const k in KEY)KIX[k]=D.controls.findIndex(c=>c.d.endsWith(KEY[k]));}for(const k in x)if(KIX[k]>=0)st[KIX[k]]=x[k];return st;}
const memo=new Map();let memoSig="";
function startState(cl,lists,planStep){
  if(!ready)return [];
  const flow=PHASES.map(p=>lists.find(c=>{const n=NORM(c.name).trim();return !CASES.some(q=>q[0].test(n))&&p[2].test(n);})),sig=flow.map(c=>c?c.steps.map(s=>s.zoneId+s.act).join():"").join("#");
  if(sig!==memoSig){memo.clear();memoSig=sig;}
  const {key,x}=phaseOf(cl,lists),n=PHASES.findIndex(p=>p[0]===key),calm={bl:0,br:0,pitch:0,roll:0,yaw:0};
  if(!memo.has(key)){let st=restState().map((v,i)=>/annunciator_test/.test(D.controls[i].d)?v:0);
    for(let i=0;i<=n;i++){patch(st,calm);patch(st,PHASES[i][3]);if(i<n&&flow[i])flow[i].steps.forEach(s=>st=applyPlan(st,planStep(s,st)));}
    memo.set(key,st);}
  return patch([...memo.get(key)],x);
}
function applyPlan(st,p){const v=[...st];p.forEach(q=>q.forEach(([i,x])=>v[i]=x));return v;}
// Joue une suite de mouvements ; delay = attente avant le premier (ms)
let motion=null;const slowOf=i=>i===keyAt?2:(ctl().find(f=>f.ids[0]===i)||{}).slow||1; // train, volets, verrière : plus lents
function play(p,{delay=0,ms=380}={}){if(!p.length)return;stateRev++;if(motion)state=applyPlan(state,motion.p.slice(motion.i));motion={p,i:0,t0:performance.now()+delay,ms,from:null};if(cur)cur.dirty();else{state=applyPlan(state,p);motion=null;}}
function tickMotion(now){
  while(motion){
    if(now<motion.t0)return true;
    stateRev++;const q=motion.p[motion.i],ms=motion.ms*Math.max(...q.map(([i])=>slowOf(i)));if(!motion.from)motion.from=q.map(([i])=>state[i]);
    const k=Math.min(1,(now-motion.t0)/ms),e=k*k*(3-2*k);q.forEach(([i,x],n)=>state[i]=motion.from[n]+(x-motion.from[n])*e);
    if(k<1)return true;
    motion.i++;motion.t0+=ms+90;motion.from=null;if(motion.i>=motion.p.length)motion=null;
  }
  return false;
}

/* ---------- Caméra : partagée entre les onglets. Elle ne bouge que sur une action de l'utilisateur. ---------- */
const VIEWS={
  droite:{label:"Place droite",eye:[.29,.94,.48],yaw:-.27,pitch:-.67,fov:62},
  gauche:{label:"Place gauche",eye:[-.29,.82,.44],yaw:.2,pitch:-.5,fov:62},
  tableau:{label:"Tableau de bord",eye:[0,.82,.78],yaw:0,pitch:-.42,fov:53},
  dehors:{label:"Extérieur",eye:[5.6,2.6,-6.2],yaw:-2.42,pitch:-.25,fov:45},
};
const HELP=`<b>Se déplacer dans la vue 3D</b><table>
<tr><td>Glisser</td><td>tourner la tête (dehors : tourner autour de l'avion)</td></tr>
<tr><td>Ctrl + glisser, ou glisser avec le bouton du milieu</td><td>tourner autour du point visé</td></tr>
<tr><td>Clic molette</td><td>revenir à la vue de la place droite</td></tr>
<tr><td>Maj + glisser, ou clic droit</td><td>décaler la vue</td></tr>
<tr><td>Molette</td><td>avancer vers le curseur, ou reculer</td></tr>
<tr><td>Ctrl + molette, ou − et +</td><td>zoomer sans se déplacer</td></tr>
<tr><td>Z Q S D, A et E</td><td>avancer, aller à gauche, reculer, à droite, descendre, monter (Maj : plus vite)</td></tr>
<tr><td>Deux doigts</td><td>avancer, reculer et décaler</td></tr></table>`;
const cam={...VIEWS.droite,eye:[...VIEWS.droite.eye]};let cur=null;

/* ---------- Vue : canvas WebGL + calque SVG dans un .stage-wrap ----------
   opts.draw(v) -> contenu SVG ; opts.click(ev) ; opts.hover(ev) ; opts.grab(ev) -> {move,up} pour capturer un glisser */
function mount(stage,opts){
  if(cur)cur.destroy();
  const root=document.createElement("div");root.className="c3d-root";root.innerHTML='<div class="no-img"><div class="ico">✈</div><p>Chargement du cockpit 3D…</p></div>';stage.appendChild(root);
  let alive=true,raf=0,svg=null,W=1,H=1,B=null,anim=null,ro=null,pivot=null,fr=0,last=0;const ptr=new Map(),keys=new Set(),polys=new Map();
  function basis(){
    const {yaw,pitch}=cam,F=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],R=[Math.cos(yaw),0,Math.sin(yaw)],Up=cross(R,F);
    let ty=Math.tan(cam.fov*Math.PI/360);const asp=W/H;if(asp<1.5)ty*=1.5/asp; // fenêtre étroite : on garde la largeur visible
    B={F,R,Up,tx:ty*asp,ty};
  }
  const toCam=p=>{const d=sub(p,cam.eye);return [dot(d,B.R),dot(d,B.Up),dot(d,B.F)];};
  const scr=q=>({x:(q[0]/(q[2]*B.tx)+1)/2*W,y:(1-q[1]/(q[2]*B.ty))/2*H});
  const outside=()=>{const e=cam.eye;return Math.abs(e[0])>.75||e[1]>1.45||e[2]<-.9||e[2]>1.9;};
  const place=p=>{cam.eye=[lim(-14,14,p[0]),lim(-1.2,9,p[1]),lim(-14,16,p[2])];V.dirty();};
  const rayAt=(x,y)=>norm(add(add(B.F,B.R,(x/W*2-1)*B.tx),B.Up,(1-y/H*2)*B.ty));
  // point du modèle sous un pixel (à défaut : à 1 m, ou à la distance de l'avion si on est dehors)
  const under=(x,y)=>{const d=rayAt(x,y),h=raycast(cam.eye,d,2);return h?h.p:add(cam.eye,d,outside()?Math.max(1,len(sub(cam.eye,[0,.4,1]))):1);};
  const pan=(dx,dy,depth)=>{const k=2*B.ty*depth/H;place(add(add(cam.eye,B.R,-dx*k),B.Up,dy*k));};
  const turn=(dx,dy,k=1)=>{cam.yaw+=k*dx/W*2*Math.atan(B.tx)/Math.max(.5,Math.cos(cam.pitch));cam.pitch=lim(-1.5,1.5,cam.pitch-k*dy/H*2*Math.atan(B.ty));};
  const orbit=(p,dx,dy)=>{const q=toCam(p);cam.yaw+=dx*.007;cam.pitch=lim(-1.5,1.5,cam.pitch-dy*.007);basis();place(sub(p,add(add(B.R.map(v=>v*q[0]),B.Up,q[1]),B.F,q[2])));};
  const V={
    stage,get outside(){return outside();},get w(){return W;},get h(){return H;},
    dirty(){if(!raf&&alive&&svg)raf=requestAnimationFrame(frame);},
    // point 3D -> pixels ; null si derrière l'œil
    project(p){const q=toCam(p);return q[2]>.02?scr(q):null;},
    // point hors de l'écran -> {x,y,a} : où poser une flèche au bord et dans quelle direction ; null s'il est visible
    offscreen(p){const q=toCam(p),s=q[2]>.02?scr(q):null;if(s&&s.x>12&&s.x<W-12&&s.y>12&&s.y<H-12)return null;
      let dx=q[0]/B.tx*W,dy=-q[1]/B.ty*H;if(s){dx=s.x-W/2;dy=s.y-H/2;}const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
      const top=110,bot=110,side=56,k=Math.min(dx?(W/2-side)/Math.abs(dx):1e9,dy?(H/2-(dy<0?top:bot))/Math.abs(dy):1e9);return {x:W/2+dx*k,y:H/2+dy*k,a:Math.atan2(dy,dx)*180/Math.PI};},
    // longueur en mètres de n pixels à la profondeur de p
    metres(p,n){const q=toCam(p);return Math.max(.02,q[2])*2*B.ty/H*n;},
    // Contour d'une zone à l'écran : {p:[{x,y}],x0,y0,x1,y1,area} ou null. Pièce mobile : sa silhouette, élargie de quelques pixels
    poly(z3){
      const old=polys.get(z3);if(old!==undefined)return old;
      let p=[];for(const q of z3.pts){const s=V.project(q);if(!s){if(z3.real)continue;p=null;break;}p.push(s);}
      if(p&&!p.length)p=null;
      if(p&&z3.hull){const C=n=>{const o=[];for(let i=0;i<10;i++)o.push([Math.cos(i*.6283)*n,Math.sin(i*.6283)*n]);return o;};
        p=hull2(p);const mx=p.reduce((s,q)=>s+q.x,0)/p.length,my=p.reduce((s,q)=>s+q.y,0)/p.length,size=Math.min(Math.max(...p.map(q=>q.x))-Math.min(...p.map(q=>q.x)),Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y)));
        const c=C(Math.max(2.5,7-size/2));p=hull2(p.flatMap(q=>c.map(d=>({x:mx+(q.x-mx)*z3.k+d[0],y:my+(q.y-my)*z3.k+d[1]}))));}
      let o=null;if(p&&p.length>2){let a=0;p.forEach((q,i)=>{const n=p[(i+1)%p.length];a+=q.x*n.y-n.x*q.y;});o={p,area:Math.abs(a/2),x0:Math.min(...p.map(q=>q.x)),x1:Math.max(...p.map(q=>q.x)),y0:Math.min(...p.map(q=>q.y)),y1:Math.max(...p.map(q=>q.y))};}
      polys.set(z3,o);return o;
    },
    outline(z3){const o=V.poly(z3);return o?o.p.map(q=>q.x.toFixed(1)+","+q.y.toFixed(1)).join(" "):"";},
    local(ev){const r=root.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top];},
    ray(ev){return rayAt(...V.local(ev));},
    surface(ev){return raycast(cam.eye,V.ray(ev));},
    // Le clic vise-t-il la zone ? soit dans son contour, soit sur une commande en relief devant elle, soit à moins de 9 px de son centre
    hits(z3,ev,surf){
      const [x,y]=V.local(ev),o=V.poly(z3);
      if(o){let r=false;const p=o.p;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i].y>y)!==(p[j].y>y)&&x<(p[j].x-p[i].x)*(y-p[i].y)/(p[j].y-p[i].y)+p[i].x)r=!r;if(r)return true;}
      if(surf&&!z3.hull){const q=sub(surf.p,z3.c),u=dot(q,z3.U)/z3.hu,v=dot(q,z3.V)/z3.hv;if(Math.abs(dot(q,z3.N))<.09&&(z3.isR?Math.abs(u)<=1&&Math.abs(v)<=1:u*u+v*v<=1))return true;}
      const s=V.project(z3.c);return !!s&&Math.hypot(s.x-x,s.y-y)<9;
    },
    go(to){const from={eye:[...cam.eye],yaw:cam.yaw,pitch:cam.pitch,fov:cam.fov},t={...from,...to};from.yaw=t.yaw+Math.atan2(Math.sin(from.yaw-t.yaw),Math.cos(from.yaw-t.yaw));anim={from,to:t,t0:performance.now()};V.dirty();},
    view(k){const {label,...to}=VIEWS[k];V.go(to);},
    zoomBy(f,x=W/2,y=H/2){anim=null;basis();const nx=x/W*2-1,ny=1-y/H*2,a=B.tx,b=B.ty;cam.fov=lim(8,85,cam.fov/f);basis();cam.yaw+=nx*(a-B.tx)*Math.cos(Math.atan(nx*a))/Math.max(.35,Math.cos(cam.pitch));cam.pitch=lim(-1.5,1.5,cam.pitch+ny*(b-B.ty));V.dirty();},
    // avance vers le point sous le curseur (f>1) ou s'en éloigne, sans jamais le traverser
    dolly(f,x=W/2,y=H/2){anim=null;basis();const p=under(x,y),d=sub(p,cam.eye),l=len(d);let k=1-1/f;if(f>1)k=Math.min(k,Math.max(0,1-.07/l));place(add(cam.eye,d,k));},
    destroy(){alive=false;cancelAnimationFrame(raf);if(ro)ro.disconnect();removeEventListener("keydown",onKey);removeEventListener("keyup",offKey);removeEventListener("blur",noKey);if(canvas&&canvas.parentNode===root)canvas.remove();root.remove();if(cur===V)cur=null;},
  };
  // Déplacement au clavier (position physique des touches : ZQSD en AZERTY, WASD en QWERTY)
  const MOVE={KeyW:[0,0,1],KeyS:[0,0,-1],KeyA:[-1,0,0],KeyD:[1,0,0],KeyE:[0,1,0],KeyQ:[0,-1,0]};
  const typing=e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&!/^(checkbox|range|button)$/.test(e.target.type)||e.target.isContentEditable||document.querySelector(".pw-overlay");
  function onKey(e){if(!svg||!root.offsetParent||typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;if(MOVE[e.code]){keys.add(e.code);V.fast=e.shiftKey;anim=null;V.dirty();}}
  function offKey(e){keys.delete(e.code);V.fast=e.shiftKey;}
  function noKey(){keys.clear();}
  addEventListener("keydown",onKey);addEventListener("keyup",offKey);addEventListener("blur",noKey);
  function frame(now){
    raf=0;if(!alive)return;
    if(!root.isConnected){V.destroy();return;}
    if(anim){const k=lim(0,1,(now-anim.t0)/450),e=k*k*(3-2*k),{from:a,to:b}=anim;cam.yaw=a.yaw+(b.yaw-a.yaw)*e;cam.pitch=a.pitch+(b.pitch-a.pitch)*e;cam.fov=a.fov+(b.fov-a.fov)*e;cam.eye=a.eye.map((v,i)=>v+(b.eye[i]-v)*e);if(k>=1)anim=null;}
    basis();
    if(keys.size){const dt=Math.min(.05,(now-last)/1000||.016),s=dt*(outside()?2.5:.5)*(V.fast?3:1);let p=cam.eye;for(const k of keys){const m=MOVE[k];p=add(add(add(p,B.R,m[0]*s),[0,1,0],m[1]*s),B.F,m[2]*s);}place(p);}
    last=now;polys.clear();
    const moving=tickMotion(now);
    const dpr=Math.min(devicePixelRatio||1,2),cw=Math.round(W*dpr),ch=Math.round(H*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    gl.viewport(0,0,cw,ch);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(U.eye,cam.eye);gl.uniform3fv(U.R,B.R);gl.uniform3fv(U.Up,B.Up);gl.uniform3fv(U.F,B.F);gl.uniform2f(U.k,1/B.tx,1/B.ty);
    const paint=m=>{gl.uniform1f(U.mode,m.glass?2:m.tex==="edm"?1:0);gl.uniform3fv(U.lo,m.lo);gl.uniform3fv(U.hi,m.hi);gl.uniform4f(U.uvr,...m.uvLo,...m.uvHi);if(m.t)gl.bindTexture(gl.TEXTURE_2D,m.t);gl.bindVertexArray(m.vao);gl.uniform4fv(U.M,IDENT);if(m.ns)gl.drawElements(gl.TRIANGLES,m.ns,gl.UNSIGNED_INT,0);
      for(const P of m.parts){const M=partMatrix(P);if(M){gl.uniform4fv(U.M,M);gl.drawElements(gl.TRIANGLES,P.n,gl.UNSIGNED_INT,P.i0*4);}}};
    gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);meshes.forEach(paint);
    gl.enable(gl.CULL_FACE);ext.filter(m=>!m.glass).forEach(paint);
    gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.depthMask(false);ext.filter(m=>m.glass).forEach(paint);
    let o=opts.draw?opts.draw(V):"";if(pivot){const s=V.project(pivot);if(s)o+=`<circle cx="${s.x}" cy="${s.y}" r="5" fill="#f0a020" stroke="#0a1422" stroke-width="2"/>`;}
    svg.innerHTML=o;
    const zl=root.querySelector(".zlv");if(zl)zl.textContent=Math.round(Math.tan(31*Math.PI/180)/Math.tan(cam.fov*Math.PI/360)*100)+"%";
    if(anim||moving||keys.size)V.dirty();
  }
  function bind(){
    root.addEventListener("contextmenu",e=>e.preventDefault());
    svg.addEventListener("mousedown",e=>{if(e.button===1)e.preventDefault();});
    root.addEventListener("wheel",e=>{if(e.target.closest(".c3d-help"))return;e.preventDefault();const [x,y]=V.local(e),n=lim(-3,3,-e.deltaY/(e.deltaMode?3:100));if(e.ctrlKey)V.zoomBy(1.12**n,x,y);else V.dolly(1.18**n,x,y);},{passive:false});
    const surf=svg;let st=null;
    surf.addEventListener("pointerdown",e=>{
      ptr.set(e.pointerId,[e.clientX,e.clientY]);surf.setPointerCapture(e.pointerId);anim=null;
      if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();
      if(ptr.size===2){if(st&&st.grab&&st.grab.up)st.grab.up(e);const [a,b]=[...ptr.values()],r=root.getBoundingClientRect(),p=under((a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);st={pinch:true,depth:Math.max(.05,toCam(p)[2])};return;}
      const ctrl=e.ctrlKey||e.metaKey,g=e.button===0&&!ctrl&&!e.shiftKey&&opts.grab?opts.grab(e):null;
      let mode=e.button===2?"pan":e.button===1?(e.shiftKey?"pan":ctrl?"dolly":"orbit"):ctrl?"orbit":e.shiftKey?"pan":outside()?"orbit":"look";
      st={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,mode,btn:e.button,plain:!ctrl&&!e.shiftKey,grab:g,p:null};
    });
    surf.addEventListener("pointermove",e=>{
      const old=ptr.get(e.pointerId);if(!old){if(opts.hover)opts.hover(e);return;}
      ptr.set(e.pointerId,[e.clientX,e.clientY]);if(!st)return;
      if(ptr.size===2&&st.pinch){const o=[...ptr.entries()].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(old[0]-o[0],old[1]-o[1]),b=Math.hypot(e.clientX-o[0],e.clientY-o[1]),r=root.getBoundingClientRect();pan((e.clientX-old[0])/2,(e.clientY-old[1])/2,st.depth);if(a>5)V.dolly(b/a,(e.clientX+o[0])/2-r.left,(e.clientY+o[1])/2-r.top);return;}
      if(st.pinch)return;
      if(!st.moved&&Math.hypot(e.clientX-st.x,e.clientY-st.y)<=4)return;
      if(!st.moved){st.moved=true;if(!st.grab&&st.mode!=="look"){const r=root.getBoundingClientRect();st.p=under(st.x-r.left,st.y-r.top);if(st.mode==="orbit")pivot=st.p;}}
      const dx=e.clientX-st.lx,dy=e.clientY-st.ly;st.lx=e.clientX;st.ly=e.clientY;
      if(st.grab){st.grab.move(e);return;}
      if(st.mode==="pan")pan(dx,dy,Math.max(.05,toCam(st.p)[2]));
      else if(st.mode==="orbit")orbit(st.p,dx,dy);
      else if(st.mode==="dolly")V.dolly(1.01**-dy);
      else turn(-dx,-dy);
      V.dirty();
    });
    const up=e=>{if(!ptr.delete(e.pointerId))return;const s=st;if(ptr.size)return;st=null;if(pivot){pivot=null;V.dirty();}if(!s||s.pinch)return;if(s.moved){if(s.grab&&s.grab.up)s.grab.up(e);}else if(e.type==="pointerup"&&s.btn===1)V.view("droite");else if(e.type==="pointerup"&&s.btn===0&&s.plain&&opts.click)opts.click(e);};
    surf.addEventListener("pointerup",up);surf.addEventListener("pointercancel",up);
  }
  load().then(()=>{
    if(!alive)return;
    root.innerHTML="";root.appendChild(canvas);
    svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("class","c3d-ov");root.appendChild(svg);
    const tb=document.createElement("div");tb.className="zoomtb c3d-tb";
    tb.innerHTML=`<button class="sm" data-z="out" title="Zoom arrière">−</button><span class="zlv">100%</span><button class="sm" data-z="in" title="Zoom avant">+</button>`+Object.entries(VIEWS).map(([k,v])=>`<button class="sm" data-v="${k}">${v.label}</button>`).join("")+`<button class="sm" data-h="1" title="Comment se déplacer">?</button>`;
    const help=document.createElement("div");help.className="c3d-help";help.hidden=true;help.innerHTML=HELP;root.appendChild(help);
    tb.onclick=e=>{const d=e.target.dataset;if(d.z)V.zoomBy(d.z==="in"?1.25:.8);if(d.h)help.hidden=!help.hidden;if(d.v){V.view(d.v);if(d.v==="dehors"&&!ext.length)loadExt().catch(err=>alert("Extérieur de l'avion indisponible : "+err.message+"."));}e.target.blur();};root.appendChild(tb);
    const size=()=>{W=Math.max(1,root.clientWidth);H=Math.max(1,root.clientHeight);svg.setAttribute("viewBox",`0 0 ${W} ${H}`);V.dirty();};
    ro=new ResizeObserver(size);ro.observe(root);size();basis();bind();
    if(opts.ready)opts.ready(V);
  }).catch(err=>{if(alive&&opts.error)opts.error(err);});
  cur=V;return V;
}

return {vr:{partMatrix,tickMotion,hull2,load,get gl(){return gl;},get prog(){return prog;},get meshes(){return meshes;},get ext(){return ext;},get cur(){return cur;}},mount,set onKey(f){keyFn=f;},isReal:z=>!!realOf(z),zone3,spots,flat,attach,cam,raycast,imageTo3D,REGIONS,add,sub,dot,get data(){return D;},get ready(){return ready;},get busy(){return !!motion;},get ext(){return ext;},loadExt,
  restState,getState,setState,resolve,plan,applyPlan,play,catalog,phases:()=>PHASES.map(p=>({key:p[0],label:p[1]})),phaseOf,startState};
})();
