/* ===== CHECKLISTER VR (WebXR, sans dépendance) =====
   Chargé après index.html et cockpit3d.js. L'entraînement lui-même (étapes, erreurs, chrono, animations) reste celui de Checklister :
   ce module ne fait que l'afficher dans le casque et y envoyer les actions.
   Repère : celui du modèle, en mètres (x = droite, y = haut, z = arrière). */
"use strict";
const ChecklisterVR=(function(){
// Sans le cockpit 3D (fichier absent ou version sans accès VR), le module ne fait rien et la page marche normalement
try{if(!Cockpit3D.vr||!document.querySelector("#seg3d"))return null;}catch(e){return null;}
const E3=Cockpit3D.vr,{add,sub,dot}=Cockpit3D;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>{const l=len(a)||1;return a.map(v=>v/l);},lim=(lo,hi,v)=>Math.max(lo,Math.min(hi,v));
// Matrices 4×4 par colonnes
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
const inv=m=>{const o=new Float32Array(16),t=[m[12],m[13],m[14]];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*4+r]=m[r*4+c];for(let r=0;r<3;r++)o[12+r]=-(m[r*4]*t[0]+m[r*4+1]*t[1]+m[r*4+2]*t[2]);o[15]=1;return o;}; // déplacement rigide
const col=(m,c)=>[m[c*4],m[c*4+1],m[c*4+2]];

/* ---------- Réglages gardés d'une fois sur l'autre ---------- */
const LSV="checklister_vr",CFG={seat:"droite",net:1,adj:[0,0,0],panel:{}},TILT=50; // TILT : l'axe de visée du casque pointe trop haut, l'index est abaissé d'autant (degrés)
try{Object.assign(CFG,JSON.parse(localStorage.getItem(LSV)||"{}"));}catch(e){}
if(CFG.v!==2){CFG.v=2;CFG.panel={};} // nouvelle position par défaut du panneau
delete CFG.tilt;
const keep=()=>{try{localStorage.setItem(LSV,JSON.stringify(CFG));}catch(e){}};
// Yeux du pilote bien assis ; l'ajustement (stick ou flèches) s'y ajoute
const SEATS={droite:[.29,.9,.42],gauche:[-.29,.9,.42]};
const seatEye=()=>add(SEATS[CFG.seat]||SEATS.droite,CFG.adj);

/* ---------- État de la session ---------- */
let S=null,ref=null,layer=null,G=null,W=null,head=null,wantCenter=true,frames=0,oldAlert=null,mouse={x:0,y:0,t:-1e9},ptrs=[],drag=null,endAt=0,overlay=null,audio=null,pressed=new Map(),notes={t:"",at:-1e9},stats={ms:0,n:0};
const now=()=>performance.now();
const note=t=>{notes={t:String(t).split("\n")[0],at:now()};};
function beep(f,d=.09,v=.12){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d);}
function buzz(p,k=.5,ms=40){const a=p&&p.src&&p.src.gamepad&&p.src.gamepad.hapticActuators;if(a&&a[0]&&a[0].pulse)a[0].pulse(k,ms).catch(()=>{});}

/* ---------- WebGL ---------- */
function build(){
  const gl=E3.gl,prog=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,"#version 300 es\n"+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);});
    gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace("[0]","")]=gl.getUniformLocation(p,a);}return {p,u};};
  // Avion : mêmes sommets et même éclairage que la vue 3D de Checklister, avec les matrices du casque
  const air=prog(`layout(location=0) in vec3 p;layout(location=1) in vec2 n;layout(location=2) in vec2 t;
uniform mat4 PV;uniform vec3 lo,hi;uniform vec4 uvr,M[3];out vec3 wn,wp;out vec2 uv;
void main(){vec4 q=vec4(mix(lo,hi,p),1.);wp=vec3(dot(M[0],q),dot(M[1],q),dot(M[2],q));vec3 o=vec3(n,1.-abs(n.x)-abs(n.y));if(o.z<0.)o.xy=(1.-abs(o.yx))*vec2(o.x<0.?-1.:1.,o.y<0.?-1.:1.);wn=vec3(dot(M[0].xyz,o),dot(M[1].xyz,o),dot(M[2].xyz,o));
uv=mix(uvr.xy,uvr.zw,t);gl_Position=PV*vec4(wp,1.);}`,`precision highp float;in vec3 wn,wp;in vec2 uv;uniform sampler2D tex;uniform vec3 eye;uniform float mode;out vec4 c;
void main(){vec3 v=normalize(eye-wp),n=normalize(wn);if(dot(n,v)<0.)n=-n;
if(mode>1.5){float f=pow(1.-max(dot(n,v),0.),3.);c=vec4(mix(vec3(.45,.56,.6),vec3(.86,.93,.97),f),.05+.25*f);return;}
vec4 q=texture(tex,uv,-.4);if(q.a<.4)discard;if(mode>.5){c=vec4(q.rgb,1.);return;}
float sky=.5+.5*n.y,sun=max(dot(n,normalize(vec3(.35,.8,.5))),0.),hd=max(dot(n,v),0.);
float s=pow(max(dot(reflect(-v,n),normalize(vec3(-.2,.9,.4))),0.),24.)*.08;
c=vec4(pow(q.rgb,vec3(.86))*(.42+.22*sky+.32*sun+.32*hd)+s,1.);}`);
  // Ciel et sol : un horizon stable évite le malaise. En vol, le sol est loin et sans détail.
  const sky=prog(`layout(location=0) in vec3 p;uniform mat4 PV;uniform vec3 eye;out vec3 d;void main(){d=p;gl_Position=PV*vec4(eye+p*40.,1.);}`,`precision highp float;in vec3 d;uniform vec3 eye;uniform float gy;out vec4 c;
void main(){vec3 v=normalize(d);vec3 haze=vec3(.74,.81,.87);if(v.y>=0.){c=vec4(mix(haze,vec3(.27,.5,.78),pow(v.y,.55)),1.);return;}
float h=eye.y-gy;vec2 q=eye.xz+v.xz*(h/max(-v.y,1e-4));float far=length(q-eye.xz);vec3 g;
if(h<30.){vec2 k=q/5.,w=fwidth(k)+.004,a=abs(fract(k-.5)-.5);float j=max(1.-smoothstep(w.x,w.x*2.,a.x),1.-smoothstep(w.y,w.y*2.,a.y));g=vec3(.47,.48,.48)-.1*j*exp(-far/40.);if(far>70.)g=mix(g,vec3(.36,.44,.27),smoothstep(70.,90.,far));}
else g=vec3(.36,.45,.3);
c=vec4(mix(g,haze,1.-exp(-far/(h*12.+250.))),1.);}`);
  const flat=prog(`layout(location=0) in vec3 p;layout(location=1) in vec4 k;uniform mat4 PV;out vec4 c;void main(){c=k;gl_Position=PV*vec4(p,1.);}`,`precision mediump float;in vec4 c;out vec4 o;void main(){o=c;}`);
  const img=prog(`layout(location=0) in vec2 p;uniform mat4 PV;uniform vec3 C,X,Y;out vec2 t;void main(){t=p*.5+.5;gl_Position=PV*vec4(C+X*p.x+Y*p.y,1.);}`,`precision mediump float;in vec2 t;uniform sampler2D tex;uniform float op;out vec4 o;void main(){o=texture(tex,t,-.3)*op;}`);
  const vao=(data,...at)=>{const a=gl.createVertexArray(),b=gl.createBuffer(),st=at.reduce((s,n)=>s+n,0)*4;gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,b);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);let o=0;at.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st,o);o+=n*4;});gl.bindVertexArray(null);return {a,b};};
  const q=[];for(let a=0;a<3;a++)for(const s of [-1,1])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[a]=s;p[(a+1)%3]=u;p[(a+2)%3]=v;q.push(...p);}
  const screen=(w,h)=>{const cv=document.createElement("canvas");cv.width=w;cv.height=h;return {cv,g:cv.getContext("2d"),t:gl.createTexture(),sig:null};};
  G={gl,air,sky,flat,img,cube:vao(new Float32Array(q),3),dyn:vao(null,3,4),zon:vao(null,3,4),quad:vao(new Float32Array([-1,-1,1,-1,-1,1,1,1]),2),panel:screen(1024,1280+BAR),flash:screen(1024,112),space:screen(1024,112),aniso:gl.getExtension("EXT_texture_filter_anisotropic")};
}
function send(s){const gl=G.gl;gl.bindTexture(gl.TEXTURE_2D,s.t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s.cv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(G.aniso)gl.texParameterf(gl.TEXTURE_2D,G.aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);}

/* ---------- Traits et disques, toujours tournés vers la tête ---------- */
let V=[];
const tri=(a,b,c,k)=>{for(const p of [a,b,c])V.push(p[0],p[1],p[2],k[0]*k[3],k[1]*k[3],k[2]*k[3],k[3]);};
function line(a,b,w,k,k2=k){const s=norm(cross(sub(b,a),sub(head.p,a))),wa=w*len(sub(a,head.p)),wb=w*len(sub(b,head.p)),A=add(a,s,wa),B=add(a,s,-wa),C=add(b,s,wb),D=add(b,s,-wb);tri(A,B,C,k);tri(B,D,C,k2);} // w : demi-largeur en radians
function disc(c,r,k){const d=len(sub(c,head.p))*r,f=norm(sub(head.p,c)),x=norm(cross([0,1,0],f)),y=cross(f,x),at=a=>add(add(c,x,Math.cos(a)*d),y,Math.sin(a)*d);for(let i=0;i<14;i++)tri(c,at(i/14*6.2832),at((i+1)/14*6.2832),k);}
const CYAN=[.21,.77,.88,1],AMBER=[.94,.63,.13,1],GREEN=[.23,.82,.48,1],RED=[.95,.3,.3,1],WHITE=[1,1,1,.95];
const al=(k,a)=>[k[0],k[1],k[2],a];

/* ---------- Visée ----------
   Chaque pointeur (manette, ou tête + souris) est un rayon {o,d}. Le test se fait vu depuis l'origine du rayon, comme le clic de la vue 3D. */
function basis(d){const r=norm(cross(d,Math.abs(d[1])>.98?[0,0,1]:[0,1,0]));return {F:d,R:r,U:cross(r,d)};}
const into=(p,o,B)=>{const q=sub(p,o),z=dot(q,B.F);return z>.01?{x:dot(q,B.R)/z,y:dot(q,B.U)/z,p}:null;};
function outlineOf(z3,o,B,pad){ // contour vu de o : [{x,y,p}] où p est le point 3D
  let L=z3.pts.map(p=>into(p,o,B));if(L.some(q=>!q)){if(!z3.real)return null;L=L.filter(Boolean);}
  if(L.length<3)return null;
  if(z3.hull){L=E3.hull2(L);if(L.length<3)return null;}
  const mx=L.reduce((s,q)=>s+q.x,0)/L.length,my=L.reduce((s,q)=>s+q.y,0)/L.length,k=z3.hull?z3.k||1:1;
  return L.map(q=>{const dx=(q.x-mx)*k,dy=(q.y-my)*k,l=Math.hypot(dx,dy)||1,e=1+pad/l,z=dot(sub(q.p,o),B.F),x=mx+dx*e,y=my+dy*e;return {x,y,p:add(add(q.p,B.R,(x-q.x)*z),B.U,(y-q.y)*z)};});
}
function hits(z3,r){
  const dc=sub(z3.c,r.o),l=len(dc);
  if(dot(dc,r.d)<=0)return false;
  if(Math.acos(lim(-1,1,dot(dc,r.d)/l))<.012)return true; // très petite commande : tolérance de 0,7°
  const B=basis(r.d),L=outlineOf(z3,r.o,B,.005);if(!L)return false;
  let c=false;for(let i=0,j=L.length-1;i<L.length;j=i++)if((L[i].y>0)!==(L[j].y>0)&&0<(L[j].x-L[i].x)*(0-L[i].y)/(L[j].y-L[i].y)+L[i].x)c=!c;
  return c;
}
const REACH=.025;
function gap(z3,p){ // 0 = le doigt est sur la commande
  if(z3.hull){let s=0;const b=z3.bb||(z3.bb=[0,1,2].map(i=>[Math.min(...z3.pts.map(q=>q[i])),Math.max(...z3.pts.map(q=>q[i]))]));for(let i=0;i<3;i++)s+=Math.max(0,b[i][0]-p[i],p[i]-b[i][1])**2;return Math.sqrt(s);}
  const q=sub(p,z3.c),u=Math.abs(dot(q,z3.U)),v=Math.abs(dot(q,z3.V)),n=Math.max(0,Math.abs(dot(q,z3.N))-.008),l=Math.hypot(u/z3.hu,v/z3.hv);
  return Math.hypot(n,z3.isR?Math.hypot(Math.max(0,u-z3.hu),Math.max(0,v-z3.hv)):l>1?Math.hypot(u,v)*(1-1/l):0);
}
// Commande touchée : la plus proche du doigt ; à égalité (zones imbriquées), la plus petite
function touched(p){let best=null,g0=REACH,a0=1e9;DB.zones.forEach(z=>{if(noSpot(z))return;spots3(z).forEach(q=>{const g=gap(q,p),a=q.hu*q.hv;if(g<g0-.001||(g<=g0+.001&&a<a0)){g0=Math.min(g,g0);a0=a;best=z;}});});return best&&{z:best,g:g0};}
// À distance : bouton du majeur maintenu, ou élément hors de portée de main (palonniers, derrière les sièges)
const remote=q=>q.c[2]>1.1||q.c[1]<.25&&q.c[2]<-.25;
function onZone(r){const q=touched(r.o);if(q)return q;const z=zoneUnder(r,r.ray?null:remote);return z&&{z,g:0,far:true};}
function zoneUnder(r,only){let best=null,a=1e9;DB.zones.forEach(z=>{if(noSpot(z))return;spots3(z).forEach(q=>{const s=q.hu*q.hv;if(s<a&&(!only||only(q))&&hits(q,r)){a=s;best=z;}});});return best;}

/* ---------- Panneau flottant (menu, déroulé, résultat) ---------- */
const PW=.17,BAR=80,PH=PW*(1280+BAR)/1024,PER=8; // BAR : barre de déplacement, PER : checklists par page
const GRAB={x:0,y:-BAR,w:1024,h:BAR,grab:true};
const pages=()=>Math.max(1,Math.ceil(DB.checklists.length/PER));
// demi-dimensions en mètres
let menu=true,page=0,BTN=[];
function panelPose(){
  const p=CFG.panel[CFG.seat],e=SEATS[CFG.seat],c=p||add(e,[CFG.seat==="droite"?.5:-.5,-.04,-.38]);
  const f=norm(sub(e,c)),x=norm(cross([0,1,0],f));return {c,f,x,y:cross(f,x)};
}
function panelHit(r){const P=panelPose(),k=dot(r.d,P.f);if(k>-.05)return null;const t=dot(sub(P.c,r.o),P.f)/k;if(t<(r.src?-.1:0))return null;const p=add(r.o,r.d,t),q=sub(p,P.c),u=dot(q,P.x)/PW,v=dot(q,P.y)/PH;if(Math.abs(u)>1||Math.abs(v)>1)return null;
  const x=(u+1)*512,y=(1-v)*(1280+BAR)/2-BAR;return {p,t,b:y<0?GRAB:BTN.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)||null};}
const FONT="'Segoe UI',Arial,sans-serif",secs=()=>TR&&TR.t0?Math.floor(((TR.idx>=TR.cl.steps.length&&endAt||Date.now())-TR.t0)/1000):0,mmss=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
const done=()=>!!TR&&TR.idx>=TR.cl.steps.length;
const stepText=s=>{const z=s.type==="zone"&&zoneById(s.zoneId);return (z?z.name+" — ":"")+(s.act||(z?"":"Info"));};
function wrap(g,t,w,max){const out=[];let l="";for(const m of String(t).split(/\s+/)){const n=l?l+" "+m:m;if(l&&g.measureText(n).width>w){out.push(l);l=m;}else l=n;}out.push(l);if(out.length>max){out.length=max;out[max-1]=out[max-1].replace(/.{2}$/,"…");}return out.map(l=>{while(l.length>3&&g.measureText(l).width>w)l=l.slice(0,-2)+"…";return l;});}
function drawPanel(){
  page=Math.min(page,pages()-1);const N=page*PER,m=notes.t&&now()-notes.at<4000?notes.t:"",st=menu||!TR?"menu":done()?"fin":"cours",ready=done()&&Date.now()-endAt>1800;
  const opt=["optShowZones","optHint"].map(i=>$("#"+i).checked);
  const sig=[st,page,m,TRMODE,opt,CFG.seat,DB.checklists.length,DB.name,TR&&[TR.cl.id,TR.mode,TR.idx,TR.errors,$("#optTimer").checked?secs():0],ready].join("|");if(G.panel.sig===sig)return;G.panel.sig=sig;
  const g=G.panel.g;BTN=[];g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1024,1280+BAR);g.translate(0,BAR);g.textBaseline="middle";
  const box=(x,y,w,h,r,f,s)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill();}if(s){g.strokeStyle=s;g.lineWidth=3;g.stroke();}};
  const T=(t,x,y,px,c="#eaf2fb",a="left",w=600)=>{g.font=`${w} ${px}px ${FONT}`;g.textAlign=a;g.fillStyle=c;g.fillText(t,x,y);};
  const B=(t,x,y,w,h,fn,o={})=>{box(x,y,w,h,16,o.on?"#13506f":o.bg||"#1b2740",o.on?"#36c5e0":"#33476a");g.font=`600 ${o.px||36}px ${FONT}`;T(wrap(g,t,w-24,1)[0],x+w/2,y+h/2+2,o.px||36,o.c||"#eaf2fb","center");BTN.push({x,y,w,h,fn});};
  box(4,4,1016,1272,36,"rgba(11,16,26,.95)","#33476a");box(232,8-BAR,560,BAR-16,30,"#24385a","#4a6592");T("✥  Déplacer le panneau",512,-BAR/2+2,30,"#cfe0f5","center");
  if(st==="menu"){
    T("CHECKLISTER VR",48,66,44,"#36c5e0","left",700);T(DB.name||"",976,66,26,"#8fa3bd","right",400);
    B("🎯 Entraînement",48,112,456,84,()=>setTrMode("train"),{on:TRMODE!=="rev"});B("🧠 Révision",520,112,456,84,()=>setTrMode("rev"),{on:TRMODE==="rev"});
    const L=DB.checklists,n=pages();
    L.slice(N,N+PER).forEach((c,i)=>{const y=216+i*80;box(48,y,928,70,14,"#141d2f");box(48,y,12,70,6,c.color||"#3ad17a");g.font=`600 32px ${FONT}`;T(wrap(g,c.name,740,1)[0],82,y+36,32);T(c.steps.length+" ét.",956,y+36,26,"#8fa3bd","right",400);BTN.push({x:48,y,w:928,h:70,fn:()=>begin(c.id)});});
    B("◀",48,866,150,72,()=>{page=(page+n-1)%n;});T(`Page ${page+1} / ${n}`,512,903,30,"#8fa3bd","center",400);B("▶",826,866,150,72,()=>{page=(page+1)%n;});
    B((opt[0]?"☑":"☐")+" Zones visibles",48,956,456,72,()=>flip("optShowZones"),{on:opt[0],px:30});B((opt[1]?"☑":"☐")+" Indice après 2 erreurs",520,956,456,72,()=>flip("optHint"),{on:opt[1],px:30});
    T("Je suis assis à",48,1082,28,"#8fa3bd","left",400);B("Gauche",250,1046,150,72,sit("gauche"),{on:CFG.seat==="gauche",px:30});B("Droite",410,1046,150,72,sit("droite"),{on:CFG.seat==="droite",px:30});
    if(TR)B("↩ Reprendre",48,1140,300,84,()=>{menu=false;},{bg:"#154a34"});B("Recentrer",362,1140,300,84,()=>{wantCenter=true;});B("Quitter la VR",676,1140,300,84,()=>S&&S.end(),{bg:"#4a1f28"});
  }else{
    g.font=`700 38px ${FONT}`;T(wrap(g,TR.cl.name,928,1)[0],48,62,38,"#36c5e0","left",700);
    const nx=DB.checklists[DB.checklists.findIndex(c=>c.id===TR.cl.id)+1];
    // options accessibles sans passer par le menu ; en Révision la zone est toujours montrée, l'indice n'a pas d'objet
    const opts=(y,w)=>{const two=TR.mode!=="rev",k=two?(w-14)/2:w;B((opt[0]?"☑":"☐")+" Zones",48,y,k,76,()=>flip("optShowZones"),{on:opt[0],px:30});if(two)B((opt[1]?"☑":"☐")+" Indice",62+k,y,k,76,()=>flip("optHint"),{on:opt[1],px:30});};
    const n=TR.cl.steps.length;T((TR.mode==="rev"?"Révision":"Entraînement")+` · étape ${Math.min(TR.idx+1,n)} / ${n}`,48,118,30,"#8fa3bd","left",400);
    T(`Erreurs ${TR.errors}`,976,118,30,TR.errors?"#ff8d8d":"#8fa3bd","right");if($("#optTimer").checked)T(mmss(secs()),760,118,30,"#eaf2fb","right");
    box(48,148,928,12,6,"#1b2740");box(48,148,Math.max(12,928*TR.idx/n),12,6,"#3ad17a");
    if(st==="fin"){
      T("✓ Terminée",512,310,76,"#3ad17a","center",700);
      [["Temps",mmss(secs())],["Erreurs",TR.errors],["Précision",Math.round(n/(n+TR.errors)*100)+" %"]].forEach(([a,b],i)=>{const x=200+i*312;T(String(b),x,480,72,"#eaf2fb","center",700);T(a,x,556,30,"#8fa3bd","center",400);});
      opts(1150,928);if(ready){B("↺ Recommencer",112,690,800,104,()=>begin(TR.cl.id));if(nx)B("Suivante : "+nx.name,112,820,800,104,()=>begin(nx.id),{bg:"#154a34"});B("☰ Autre checklist",112,950,800,104,()=>{menu=true;});}
    }else{
      // Déroulé : les dernières étapes faites, puis l'étape en cours (masquée en entraînement, comme dans Checklister)
      const rows=[];for(let i=TR.idx;i>=0&&TR.idx-i<8;i--){const s=TR.cl.steps[i],cur=i===TR.idx;g.font=`${cur?600:400} ${cur?36:31}px ${FONT}`;const t=cur&&TR.mode!=="rev"?["…"]:wrap(g,stepText(s),810,cur?3:2);rows.unshift({i,cur,t,h:t.length*(cur?46:40)+20});}
      while(rows.reduce((s,r)=>s+r.h,0)>730)rows.shift();
      let y=190;rows.forEach(r=>{if(r.cur)box(36,y-2,952,r.h,14,"#13304a","#36c5e0");T(r.cur?"▸":"✓",62,y+r.h/2-2,32,r.cur?"#f0a020":"#3ad17a");T(r.i+1,128,y+r.h/2-2,26,"#8fa3bd","center",400);r.t.forEach((l,k)=>T(l,164,y+10+(r.cur?46:40)*(k+.5),r.cur?36:31,r.cur?"#fff":"#b9c8da","left",r.cur?600:400));y+=r.h;});
      opts(944,nx?600:928);if(nx)B("CL suivante ▶",662,944,314,76,()=>begin(nx.id),{bg:"#154a34",px:32});
      const sp=TR.mode==="rev"&&isSpaceStep(curStep());B("⎵ ESPACE  (info, ou élément absent)",48,1040,928,96,space,sp?{bg:"#8a5a0c",px:38}:{px:36});
      B("☰ Menu",48,1156,210,84,()=>{menu=true;},{px:32});B("↺ Début",270,1156,210,84,()=>begin(TR.cl.id),{px:32});B("Recentrer",492,1156,210,84,()=>{wantCenter=true;},{px:32});B("Place droite",714,1156,262,84,sit("droite"),{px:32});
    }
  }
  if(m){box(40,1180,944,76,16,"#4a3408","#f0a020");g.font=`600 30px ${FONT}`;T(wrap(g,m,900,1)[0],512,1219,30,"#ffe3b0","center");}
  send(G.panel);
}
function label(s,t,c){if(s.sig===t)return !!t;s.sig=t;if(!t)return false;const g=s.g;g.clearRect(0,0,1024,112);g.font=`600 42px ${FONT}`;const l=wrap(g,t,940,1)[0],w=g.measureText(l).width+64;g.fillStyle="rgba(10,20,34,.9)";g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.roundRect(512-w/2,10,w,92,30);g.fill();g.stroke();g.fillStyle="#fff";g.textAlign="center";g.textBaseline="middle";g.fillText(l,512,58);send(s);return true;}

/* ---------- Actions ---------- */
// S'asseoir à une place : position d'origine (déplacements aux sticks annulés) et vue recentrée
const sit=s=>()=>{CFG.seat=s;CFG.adj=[0,0,0];keep();wantCenter=true;};
const flip=id=>{const c=$("#"+id);c.checked=!c.checked;c.dispatchEvent(new Event("change"));};
let flash={t:"",at:-1e9,c:null};
function begin(id){const cl=DB.checklists.find(c=>c.id===id);if(!cl||!cl.steps.length){note("Cette checklist n'a aucune étape.");return;}stopTrain();endAt=0;menu=false;startTrain(id);beep(660);}
function passed(s){const z=stepZone(s);flash={t:"✓ "+stepText(s),at:now(),c:z&&zone3(z).c};if(done()){endAt=Date.now();[523,659,784].forEach((f,i)=>setTimeout(()=>beep(f,.22),i*130));}else beep(880);}
function space(){if(!TR||menu||done())return;const s=curStep();if(trSpace())passed(s);else beep(200,.12);}
// Une manette vise le panneau à distance, mais pas si le doigt est déjà sur une commande
const reachPanel=r=>{const h=panelHit(r);return h&&r.src&&!menu&&r.on&&!r.far&&h.t>.06?null:h;};
let wrong=null; // mauvaise commande : éclat rouge unique
function select(r){
  const h=reachPanel(r);if(h){if(h.b&&h.b.grab){squeeze(r,true);return;}if(h.b){h.b.fn();buzz(r,.3,20);if(h.b.fn!==space)beep(520,.04,.06);}return;}
  if(menu||!TR||done()||!Cockpit3D.ready)return;
  const s=curStep();if(isSpaceStep(s)){beep(200,.12);return;}
  const goal=spots3(zoneById(s.zoneId)),on=r.src?onZone(r):null;if(r.src&&!on)return; // doigt sur aucune commande : ni juste ni faux
  const ok=r.src?goal.some(q=>on.far?(r.ray||remote(q))&&hits(q,r):gap(q,r.o)<=Math.min(REACH,on.g+.005)):goal.some(q=>hits(q,r));
  if(!ok&&!r.src&&!Cockpit3D.raycast(r.o,r.d))return; // clic dans le vide (dehors)
  startTimer();
  if(ok){wrong=null;advance();passed(s);buzz(r);}
  else{const z=r.src?on.z:zoneUnder(r);if(z){wrong={z,t0:now()};if(typeof wrong3==="function"&&TR.v3)wrong3(TR,z);} // wrong3 (Checklister) : la mauvaise commande fait son mouvement et revient
    TR.errors++;TR.errOnStep++;if($("#optHint").checked&&TR.errOnStep>=2)TR.pulse=s.zoneId;r.bad=now();if(r.src)pressed.set(r.src,{...(pressed.get(r.src)||{}),bad:now()});else mouse.bad=now();beep(160,.18,.2);buzz(r,1,120);}
}
function squeeze(r,on){if(!on){if(drag&&(!r||drag.id===r.id)){drag=null;keep();}return;}const h=panelHit(r);if(h)drag={id:r.id,t:h.t,off:sub(panelPose().c,h.p)};}
function shift(x,y,z){const a=CFG.adj;a[0]=lim(-.4,.4,a[0]+x);a[1]=lim(-.5,.5,a[1]+y);a[2]=lim(-.5,.5,a[2]+z);place();}
let origin=null,dt=0,last=0;
// Repère du casque -> repère de l'avion
function place(){if(!origin)return;const e=seatEye(),c=Math.cos(origin.yaw),s=Math.sin(origin.yaw),h=origin.h;W=new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,e[0]-(c*h[0]+s*h[2]),e[1]-h[1],e[2]-(-s*h[0]+c*h[2]),1]);}

/* ---------- Pointeurs, manettes ---------- */
function pointers(fr){
  const L=[];
  for(const src of S.inputSources){
    if(src.targetRayMode!=="tracked-pointer")continue;const p=fr.getPose(src.targetRaySpace,ref);if(!p)continue;
    const gr=src.gripSpace&&fr.getPose(src.gripSpace,ref),m=mul(W,p.transform.matrix),st=pressed.get(src)||{},a0=TILT*Math.PI/180,X=col(m,0);
    // o = bout de l'index, à 11 cm de la paume ; l'axe de visée du casque pointe trop haut, on l'abaisse de TILT degrés
    const d=norm(add(col(m,2).map(v=>-v*Math.cos(a0)),col(m,1),-Math.sin(a0))),palm=gr?col(mul(W,gr.transform.matrix),3):col(m,3),r={id:src.handedness,src,palm,X,o:add(palm,d,.11),d,bad:st.bad||-1e9};L.push(r);
    const gp=src.gamepad;if(!gp)continue;
    const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),a=b(4),c=b(5),ax=gp.axes.length>3?gp.axes[2]:gp.axes[0]||0,ay=gp.axes.length>3?gp.axes[3]:gp.axes[1]||0;
    r.ray=b(1);if(a&&!st.a)space();if(c&&!st.c)wantCenter=true;
    // stick droit : translation ; stick gauche : hauteur
    const dz=v=>Math.abs(v)>.2?v:0,k=.35*dt;if(!drag&&(src.handedness==="left"?dz(ay):dz(ax)||dz(ay))){src.handedness==="left"?shift(0,-dz(ay)*k,0):shift(dz(ax)*k,0,dz(ay)*k);st.mv=true;}
    else if(st.mv){st.mv=false;keep();}
    pressed.set(src,{...st,a,c});
  }
  if(!L.length||now()-mouse.t<4000)L.push({id:"tete",src:null,o:head.p,d:norm(add(add(head.F,head.R,Math.tan(mouse.x)),head.U,Math.tan(mouse.y))),bad:mouse.bad||-1e9});
  return L;
}

/* ---------- Image ---------- */
function target(){ // zone à montrer : révision, ou indice
  if(menu||!TR||done()||!Cockpit3D.ready)return null;const s=curStep();
  if(TR.mode==="rev"){const z=stepZone(s);return z&&{z,k:CYAN};}
  return TR.pulse?{z:zoneById(TR.pulse),k:AMBER}:null;
}
function outline(q,k,w,fill){const d=norm(sub(q.c,head.p)),L=outlineOf(q,head.p,basis(d),w+.0025);if(!L)return;const P=L.map(a=>a.p);if(fill)for(let i=1;i<P.length-1;i++)tri(P[0],P[i],P[i+1],al(k,fill));P.forEach((p,i)=>line(p,P[(i+1)%P.length],w,k));}
/* Encarts : toujours à la profondeur de ce qu'on regarde, sinon les yeux les voient en double.
   Une confirmation se pose au-dessus de la commande ; un message sans commande suit le regard en douceur. */
let aim=null;
function ahead(){
  const to=norm(add(head.F,head.U,-.22)),e=1-Math.exp(-5*dt);if(!aim)aim={d:to,t:1,w:1};aim.d=norm(aim.d.map((v,i)=>v+(to[i]-v)*e));
  if(frames%3===0){const h=Cockpit3D.ready&&Cockpit3D.raycast(head.p,aim.d),p=panelHit({o:head.p,d:aim.d});aim.w=lim(.3,2.2,Math.min(h?h.t*.88:9,p?p.t*.95:9));}
  aim.t+=(aim.w-aim.t)*(1-Math.exp(-8*dt));
}
// centre et axes d'un encart posé à la distance t dans la direction d, décalé de up (en radians)
function plate(d,t,up){const f=d.map(v=>-v),x=Math.abs(d[1])>.98?head.R:norm(cross([0,1,0],f)),y=cross(f,x);return {c:add(add(head.p,d,t),y,up*t),x:x.map(v=>v*.25*t),y:y.map(v=>v*.0273*t)};}
const plateOn=c=>{const q=sub(c,head.p),l=len(q);return plate(norm(q),l*.94,.075);};
let hov=null,ZB={i:0,V:[],n:0};
function zonesMesh(){
  const gl=G.gl;if(!Cockpit3D.ready||!$("#optShowZones").checked){ZB={i:0,V:[],n:0};return;}
  const keepV=V;V=ZB.V;const L=DB.zones,e=Math.min(L.length,ZB.i+Math.max(4,Math.ceil(L.length/16)));
  for(;ZB.i<e;ZB.i++){const z=L[ZB.i];if(!noSpot(z))spots3(z).forEach(q=>outline(q,al(CYAN,.85),.0013));}
  if(ZB.i>=L.length){gl.bindBuffer(gl.ARRAY_BUFFER,G.zon.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.DYNAMIC_DRAW);ZB={i:0,V:[],n:V.length/7};}
  V=keepV;
}
// Main : paume, index tendu, doigts repliés et pouce. Dessinée avec la profondeur : on voit quand elle touche le tableau.
function tube(a,b,X,Y,rx,ry,k,c){const n=10,at=(p,i,s)=>{const w=i/n*6.2832;return add(add(p,X,Math.cos(w)*rx*s),Y,Math.sin(w)*ry*s);},ax=norm(sub(b,a)),e=.6*Math.min(rx,ry),A=add(a,ax,-e),B=add(b,ax,e);
  for(let i=0;i<n;i++){const s=.62+.38*Math.sin((i+.5)/n*6.2832),q=[c[0]*s,c[1]*s,c[2]*s,1],u=at(a,i,1),v=at(a,i+1,1),w=at(b,i,k),x=at(b,i+1,k);tri(u,v,w,q);tri(v,x,w,q);tri(A,v,u,q);tri(B,w,x,q);}}
function hand(r){const c=r.bad>now()-350?[.95,.35,.35]:r.on?[.55,.9,.98]:[.8,.83,.88],{d,X,palm}=r,Y=cross(X,d),s=r.id==="left"?1:-1,P=(f,x,y)=>add(add(add(palm,d,f),X,x),Y,y);
  tube(P(-.05,0,0),P(.03,0,0),X,Y,.03,.016,1.1,c);tube(P(.03,s*.014,.002),P(.105,0,0),X,Y,.009,.009,.7,c);
  for(let i=0;i<3;i++)tube(P(.035,s*(-.006-.017*i),-.004),P(.045,s*(-.006-.017*i),-.03),X,d,.0085,.0085,.9,c);tube(P(-.01,s*.03,0),P(.04,s*.036,-.012),X,Y,.01,.01,.75,c);}
function overlays(){
  V=[];const t=now(),T=target();ahead();
  for(const r of ptrs)if(r.src){const old=pressed.get(r.src)||{};if(Cockpit3D.ready&&frames%3===0){const q=onZone(r);r.on=q&&q.z;r.far=!!(q&&q.far);if(r.on&&r.on!==old.on)buzz(r,.2,12);pressed.set(r.src,{...old,on:r.on,far:r.far});}else{r.on=old.on;r.far=old.far;}hand(r);}
  G.hands=V.length/7;zonesMesh();
  if($("#optShowZones").checked&&Cockpit3D.ready){if(frames%6===0){hov=null;for(const r of ptrs)if(!panelHit(r)||r.on)hov=(r.src?r.on:zoneUnder(r))||hov;}if(hov)spots3(hov).forEach(q=>outline(q,AMBER,.002));}else hov=null;
  for(const r of ptrs)if(r.src&&r.on&&r.on!==hov)spots3(r.on).forEach(q=>outline(q,WHITE,.0012));
  if(T){
    const k=.5+.5*Math.sin(t/220);spots3(T.z).forEach(q=>outline(q,T.k,.0016+.0012*k,.1+.12*k));
    if(TR.mode==="rev"){for(let i=TR.idx-1;i>=0;i--){const z=stepZone(TR.cl.steps[i]);if(!z)continue;if(z!==T.z)line(zone3(z).c,zone3(T.z).c,.0011,al(AMBER,.15),al(AMBER,.6));break;}}
    // cible hors du champ : une flèche devant les yeux indique de quel côté tourner la tête
    const c=norm(sub(zone3(T.z).c,head.p)),f=dot(c,head.F);
    if(f<.93){const x=dot(c,head.R),y=dot(c,head.U),l=Math.hypot(x,y)||1,D=add([0,0,0].map((_,i)=>head.R[i]*x/l),head.U,y/l),N=cross(head.F,D),n=aim.t,o=add(head.p,head.F,n),m=.015*k,z=add(o,D,(.13+m)*n),a=add(o,D,(.21+m)*n),b=add(o,D,(.27+m)*n);tri(b,add(a,N,.035*n),add(a,N,-.035*n),AMBER);tri(add(z,N,.011*n),add(z,N,-.011*n),add(a,N,.011*n),AMBER);tri(add(a,N,.011*n),add(z,N,-.011*n),add(a,N,-.011*n),AMBER);}
  }
  if(wrong){const k=(t-wrong.t0)/900,e=k<.12?k/.12:(1-k)/.88;if(k>=1||menu)wrong=null;else spots3(wrong.z).forEach(q=>{outline(q,al(RED,.35*e),.007);outline(q,al(RED,e),.0028,.45*e);});}
  const P=panelPose();
  for(const r of ptrs){
    const h=reachPanel(r),bad=t-r.bad<350,k=bad?RED:h&&h.b?CYAN:WHITE;
    if(r.src){if(h){if(h.t>0)line(r.o,h.p,.0009,al(k,.5),al(k,.25));disc(h.p,.0045,[0,0,0,.7]);disc(h.p,.0032,k);}else if(r.ray){const q=Cockpit3D.ready&&Cockpit3D.raycast(r.o,r.d),e=q?q.p:add(r.o,r.d,2);line(r.o,e,.0009,al(k,.75),al(k,.4));disc(e,bad?.008:.0045,[0,0,0,.7]);disc(e,bad?.0065:.0032,k);}else if(r.far&&r.on){const c=zone3(r.on).c;line(r.o,add(r.o,r.d,len(sub(c,r.o))),.0009,al(k,.5),al(k,.25));}} // sans le bouton du majeur : trait vers le panneau ou un élément hors de portée seulement
    else{
      if(!h&&frames%2===0||!r.hit)r.hit=h?h.p:(Cockpit3D.ready&&Cockpit3D.raycast(r.o,r.d)||{p:add(r.o,r.d,1.5)}).p;
      const e=h?h.p:r.hit;disc(e,bad?.011:.0063,[0,0,0,.7]);disc(e,bad?.009:.0045,k);
    }
    if(h&&h.b){const b=h.b,at=(x,y)=>add(add(P.c,P.x,(x/512-1)*PW),P.y,(1-(y+BAR)*2/(1280+BAR))*PH),q=[at(b.x,b.y),at(b.x+b.w,b.y),at(b.x+b.w,b.y+b.h),at(b.x,b.y+b.h)];q.forEach((p,i)=>line(p,q[(i+1)%4],.0012,CYAN));}
  }
  const s=!menu&&TR&&!done()?curStep():null;
  G.showFlash=label(G.flash,hov?hov.name:t-flash.at<2000&&$("#optFlash").checked?flash.t:"",hov?"#f0a020":"#3ad17a");
  G.showSpace=label(G.space,s&&TR.mode==="rev"&&isSpaceStep(s)?"⎵ ESPACE : "+stepText(s):"","#f0a020");
  G.atFlash=hov?plateOn(zone3(hov).c):flash.c?plateOn(flash.c):plate(aim.d,aim.t,.07);G.atSpace=plate(aim.d,aim.t,0);
}
const FLIGHT=/^(montee|croisiere|descente|circuit)$/;let phase={id:null,gy:-1};
function groundY(){const id=TR?TR.cl.id:"";if(phase.id!==id||phase.n!==E3.ext.length){let y=-.95;E3.ext.forEach(m=>{if(!m.glass)y=Math.min(y,m.lo[1]);});phase={id,n:E3.ext.length,gy:TR&&Cockpit3D.ready&&FLIGHT.test(Cockpit3D.phaseOf(TR.cl,DB.checklists).key)?-600:Math.max(y,-1.8)};}return phase.gy;}
function paintAir(PV,eye){
  const {gl,air:{p,u}}=G;gl.useProgram(p);gl.uniformMatrix4fv(u.PV,false,PV);gl.uniform3fv(u.eye,eye);
  const ID=[1,0,0,0,0,1,0,0,0,0,1,0],paint=m=>{gl.uniform1f(u.mode,m.glass?2:m.tex==="edm"?1:0);gl.uniform3fv(u.lo,m.lo);gl.uniform3fv(u.hi,m.hi);gl.uniform4f(u.uvr,...m.uvLo,...m.uvHi);if(m.t)gl.bindTexture(gl.TEXTURE_2D,m.t);gl.bindVertexArray(m.vao);if(m.ns){gl.uniform4fv(u.M,ID);gl.drawElements(gl.TRIANGLES,m.ns,gl.UNSIGNED_INT,0);}
    for(const P of m.parts){const M=E3.partMatrix(P);if(M){gl.uniform4fv(u.M,M);gl.drawElements(gl.TRIANGLES,P.n,gl.UNSIGNED_INT,P.i0*4);}}};
  gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);E3.meshes.forEach(paint);
  gl.enable(gl.CULL_FACE);E3.ext.filter(m=>!m.glass).forEach(paint);gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);E3.ext.filter(m=>m.glass).forEach(paint);
}
function picture(s,c,x,y,op=1){const {gl,img:{u}}=G;gl.uniform3fv(u.C,c);gl.uniform3fv(u.X,x);gl.uniform3fv(u.Y,y);gl.uniform1f(u.op,op);gl.bindTexture(gl.TEXTURE_2D,s.t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function paint(view){
  const {gl}=G,vp=layer.getViewport(view);if(!vp||!vp.width)return;
  const M=mul(W,view.transform.matrix),eye=col(M,3),PV=mul(view.projectionMatrix,inv(M));
  gl.viewport(vp.x,vp.y,vp.width,vp.height);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
  gl.useProgram(G.sky.p);gl.uniformMatrix4fv(G.sky.u.PV,false,PV);gl.uniform3fv(G.sky.u.eye,eye);gl.uniform1f(G.sky.u.gy,groundY());gl.bindVertexArray(G.cube.a);gl.drawArrays(gl.TRIANGLES,0,36);
  gl.enable(gl.DEPTH_TEST);if(Cockpit3D.ready)paintAir(PV,eye);
  gl.useProgram(G.flat.p);gl.uniformMatrix4fv(G.flat.u.PV,false,PV);if(G.hands){gl.disable(gl.BLEND);gl.depthMask(true);gl.bindVertexArray(G.dyn.a);gl.drawArrays(gl.TRIANGLES,0,G.hands);gl.depthMask(false);}
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(ZB.n){gl.bindVertexArray(G.zon.a);gl.drawArrays(gl.TRIANGLES,0,ZB.n);}
  const P=panelPose();gl.useProgram(G.img.p);gl.uniformMatrix4fv(G.img.u.PV,false,PV);gl.bindVertexArray(G.quad.a);
  picture(G.panel,P.c,P.x.map(v=>v*PW),P.y.map(v=>v*PH));
  for(const [on,s,q] of [[G.showFlash,G.flash,G.atFlash],[G.showSpace,G.space,G.atSpace]])if(on)picture(s,q.c,q.x,q.y);
  gl.useProgram(G.flat.p);gl.uniformMatrix4fv(G.flat.u.PV,false,PV);gl.bindVertexArray(G.dyn.a);gl.drawArrays(gl.TRIANGLES,G.hands,V.length/7-G.hands);
}
function frame(t,fr){
  if(!S)return;S.requestAnimationFrame(frame);
  const pose=fr.getViewerPose(ref),gl=E3.gl;if(!pose||!gl||gl.isContextLost())return;
  const t0=now();dt=Math.min(.05,(t0-last)/1000);last=t0;
  if(!G||!gl.isProgram(G.air.p))build();
  const m=pose.transform.matrix;
  if(wantCenter||!W){wantCenter=false;origin={h:[m[12],m[13],m[14]],yaw:Math.atan2(-m[8],m[10])};place();}
  const H=mul(W,m);head={p:col(H,3),F:col(H,2).map(v=>-v),R:col(H,0),U:col(H,1)};
  E3.tickMotion(t0);
  const old=new Map(ptrs.map(p=>[p.id,p.hit]));ptrs=pointers(fr);ptrs.forEach(p=>p.hit=old.get(p.id));
  if(drag){const r=ptrs.find(p=>p.id===drag.id);if(r)CFG.panel[CFG.seat]=add(add(r.o,r.d,drag.t),drag.off);}
  drawPanel();overlays();
  gl.bindBuffer(gl.ARRAY_BUFFER,G.dyn.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.DYNAMIC_DRAW);
  gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  pose.views.forEach(paint);
  // On rend le contexte comme la vue 3D de la page l'attend
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);gl.useProgram(E3.prog);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  frames++;stats.ms+=(now()-t0-stats.ms)*.05;
}

/* ---------- Entrée et sortie ---------- */
const head2=()=>ptrs.find(p=>!p.src)||(head&&{id:"tete",src:null,o:head.p,d:head.F});
function onKey(e){
  if(!S)return;const k=e.key.toLowerCase(),d=.01;let ok=true;
  if(e.code==="Space"){if(!e.repeat)space();}else if(k==="enter"){if(!e.repeat&&head){mouse.t=now();select(head2());}}else if(k==="c")wantCenter=true;else if(k==="m")menu=!menu||!TR;
  else if(k==="arrowup")shift(0,0,-d);else if(k==="arrowdown")shift(0,0,d);else if(k==="arrowleft")shift(-d,0,0);else if(k==="arrowright")shift(d,0,0);else if(k==="pageup")shift(0,d,0);else if(k==="pagedown")shift(0,-d,0);else ok=false;
  if(ok){e.preventDefault();e.stopImmediatePropagation();keep();}
}
addEventListener("keydown",onKey,true);
function screenOn(){
  overlay=document.createElement("div");overlay.className="overlay";overlay.style.cssText="position:fixed;inset:0;z-index:9999;cursor:crosshair;user-select:none";
  overlay.innerHTML=`<div class="card" style="max-width:600px"><h2>🥽 Session VR en cours</h2><p class="hint">Garde cette fenêtre au premier plan pour que le clavier et la souris agissent dans le casque.</p>${KEYS}<div class="row" style="justify-content:center;margin-top:14px"><button id="vrStop">Quitter la VR</button></div></div>`;
  document.body.appendChild(overlay);overlay.querySelector("#vrStop").onclick=()=>S&&S.end();
  const lock=()=>{try{const p=overlay.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}};lock();
  overlay.onpointermove=e=>{if(!e.movementX&&!e.movementY)return;mouse.x=lim(-.6,.6,mouse.x+e.movementX*.0011);mouse.y=lim(-.5,.5,mouse.y-e.movementY*.0011);mouse.t=now();};
  overlay.onpointerdown=e=>{if(e.target.id==="vrStop")return;if(document.pointerLockElement!==overlay)lock();if(!head)return;mouse.t=now();if(e.button===1){e.preventDefault();mouse.x=mouse.y=0;}else if(e.button===2)squeeze(head2(),true);else select(head2());};
  overlay.onpointerup=()=>squeeze(null,false);overlay.oncontextmenu=e=>e.preventDefault();
  overlay.onwheel=e=>{const n=pages();if(menu)page=(page+Math.sign(e.deltaY)+n)%n;};
}
async function enter(){ // appelé directement par le clic : le navigateur l'exige
  const s=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["local-floor"]});
  try{
    try{audio=audio||new AudioContext();audio.resume();}catch(e){audio=null;}
    const gl=E3.gl;await gl.makeXRCompatible();
    layer=new XRWebGLLayer(s,gl,{antialias:true,alpha:false,framebufferScaleFactor:CFG.net});
    s.updateRenderState({baseLayer:layer,depthNear:.03,depthFar:300});ref=await s.requestReferenceSpace("local");
  }catch(e){s.end().catch(()=>{});throw e;}
  S=s;W=null;origin=null;wantCenter=true;menu=!TR;frames=0;ptrs=[];pressed=new Map();mouse={x:0,y:0,t:-1e9};G=null;phase={id:null};
  if(done()&&!endAt)menu=true;
  ref.addEventListener("reset",()=>{wantCenter=true;});
  let seen=s.visibilityState==="visible";s.addEventListener("visibilitychange",()=>{if(s.visibilityState==="visible"&&!seen){seen=true;wantCenter=true;}});
  const of=e=>ptrs.find(p=>p.src===e.inputSource);
  s.addEventListener("selectstart",e=>{const r=of(e);if(r)select(r);});
  s.addEventListener("selectend",e=>squeeze(of(e),false));
  s.addEventListener("end",()=>{S=null;G=null;drag=null;window.alert=oldAlert;keep();if(document.pointerLockElement)document.exitPointerLock();if(overlay)overlay.remove();overlay=null;if(E3.cur)E3.cur.dirty();});
  oldAlert=window.alert;window.alert=note; // une alerte bloquerait l'image dans le casque
  screenOn();s.requestAnimationFrame(frame);
}

/* ---------- Bouton et fenêtre de départ ---------- */
const KEYS=`<table style="margin:10px auto 0;text-align:left;font-size:13px;border-spacing:12px 5px"><tr><th></th><th>Manettes</th><th>Sans manette</th></tr>
<tr><td>Actionner</td><td>doigt sur la commande + gâchette<br>de loin : bouton du majeur maintenu + gâchette</td><td>tête (ou souris) / clic ou Entrée</td></tr><tr><td>Étape ESPACE</td><td>A ou X</td><td>barre d'espace</td></tr><tr><td>Recentrer</td><td>B ou Y</td><td>C (souris : clic molette)</td></tr>
<tr><td>Ajuster le siège</td><td>stick droit : avancer, côtés ; stick gauche : hauteur</td><td>flèches, Page ↑ ↓</td></tr><tr><td>Déplacer le panneau</td><td>gâchette maintenue sur sa barre du haut</td><td>clic maintenu sur sa barre du haut</td></tr><tr><td>Menu</td><td>bouton du panneau</td><td>M</td></tr></table>`;
async function dialog(){
  const ov=document.createElement("div");ov.className="overlay pw-overlay";const close=()=>ov.remove();
  const shell=h=>{ov.innerHTML=`<div class="card pw-card" style="max-width:640px;width:auto"><h2>🥽 Entraînement en VR</h2>${h}<div class="row" style="justify-content:center;gap:10px;margin-top:16px"><button class="primary" id="vrGo" style="display:none">Entrer en VR</button><button id="vrNo">Fermer</button></div></div>`;ov.querySelector("#vrNo").onclick=close;};
  document.body.appendChild(ov);
  if(!can3D()){shell(DB.zones.length?`<p class="hint">La VR utilise le cockpit 3D, qui n'existe que pour le Grob 120. Ouvre un profil GROB 120A :</p><div class="online-list">${onlineListHTML()}</div>`:`<p class="hint">Ouvre d'abord un profil GROB 120A (mot de passe demandé la première fois) :</p><div class="online-list">${onlineListHTML()}</div>`);bindOnline(ov);return;}
  shell(`<div class="row" style="gap:14px;justify-content:center"><label>Place <select id="vrSeat"><option value="droite">Droite</option><option value="gauche">Gauche</option></select></label><label>Netteté <select id="vrNet"><option value="0.7">Légère (plus fluide)</option><option value="0.85">Moyenne</option><option value="1">Complète</option></select></label></div>${KEYS}<p class="hint" id="vrMsg" style="text-align:center">Chargement du cockpit 3D…</p>`);
  const msg=ov.querySelector("#vrMsg"),go=ov.querySelector("#vrGo"),seat=ov.querySelector("#vrSeat"),net=ov.querySelector("#vrNet");
  seat.value=CFG.seat;net.value=String(CFG.net);seat.onchange=()=>{CFG.seat=seat.value;keep();};net.onchange=()=>{CFG.net=+net.value;keep();};
  const sup=()=>navigator.xr?navigator.xr.isSessionSupported("immersive-vr").catch(()=>false):Promise.resolve(false);
  try{
    if(!use3D())set3D(true);if(!$("#view-train").classList.contains("active")&&!$("#view-rev"))goTab(TRMODE==="rev"?"rev":"train");
    await E3.load();Cockpit3D.loadExt().catch(()=>{});
    if(!navigator.xr){msg.textContent="Ce navigateur ne gère pas la VR (WebXR). Utilise Chrome ou Edge sur ce PC.";return;}
    while(ov.isConnected&&!await sup()){msg.textContent="Casque non détecté : lance Pimax Play, allume et branche le casque. Cette fenêtre se met à jour toute seule.";await new Promise(r=>setTimeout(r,2000));}
    if(!ov.isConnected)return;msg.textContent="Casque prêt. Installe-toi, regarde droit devant, puis entre en VR.";go.style.display="";
    go.onclick=()=>{go.disabled=true;enter().then(close).catch(e=>{go.disabled=false;msg.textContent="Impossible de démarrer la VR : "+e.message;});};
  }catch(e){msg.textContent="Cockpit 3D indisponible : "+e.message;}
}
const btn=document.createElement("button");btn.className="sm primary";btn.id="btnVR";btn.textContent="🥽 VR";btn.title="S'entraîner dans le casque";btn.onclick=dialog;$("#seg3d").after(btn);

return {CFG,TILT,SEATS,stats,hits,gap,touched,get on(){return !!S;},get head(){return head;},get ptrs(){return ptrs;},get buttons(){return BTN;},panelPose,PW,PH,get menu(){return menu;}};
})();
