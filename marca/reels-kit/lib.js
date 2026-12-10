// Base comum dos reels de retenção (08/12): fundo vivo escuro, texto grande, capas reais e partículas.
const W=1080,H=1920,TAU=Math.PI*2;
const cv=document.createElement("canvas");cv.width=W;cv.height=H;document.body.appendChild(cv);const x=cv.getContext("2d");
document.body.style.cssText="margin:0;background:#000";
const ff=[["B","bric.ttf"],["I","inst.ttf"],["M","mono.ttf"]];
for(const [n,f] of ff){const fo=new FontFace(n,"url("+f+")",{weight:"100 900"});document.fonts.add(fo);fo.load()}
const IM={};function precarrega(ids){return Promise.all(ids.map(id=>new Promise(r=>{const i=capa(id);if(i.complete)r();else{i.onload=r;i.onerror=r}})))}
function capa(id){if(!IM[id]){const i=new Image();i.src="c/"+id+".jpg";IM[id]=i}return IM[id]}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const sm=(a,b,t)=>{const u=cl((t-a)/(b-a),0,1);return u*u*(3-2*u)};
const eo=u=>1-Math.pow(1-cl(u,0,1),3);
const back=u=>{u=cl(u,0,1);const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2)};
function rnd(s){return()=>{s=(s*9301+49297)%233280;return s/233280}}
function rr(X,Y,w,h,r){x.beginPath();x.roundRect(X,Y,w,h,r)}
function T(s,X,Y,sz,o={}){x.save();x.font=(o.w||800)+" "+sz+"px "+fam(o.f);x.textAlign=o.a||"center";x.textBaseline=o.b||"middle";
  if(o.sh!==false){x.shadowColor=o.shc||"rgba(0,0,0,.65)";x.shadowBlur=o.shb||18;x.shadowOffsetY=4}
  if(o.st){x.lineWidth=o.st;x.strokeStyle=o.stc||"#07080c";x.lineJoin="round";x.strokeText(s,X,Y)}
  x.fillStyle=o.c||"#fff";if(o.al!=null)x.globalAlpha*=o.al;x.fillText(s,X,Y);x.restore()}
function tw(s,sz,w,f){x.save();x.font=(w||800)+" "+sz+"px "+fam(f);const m=x.measureText(s).width;x.restore();return m}
// texto digitado: devolve só o pedaço já "escrito"
const dig=(s,t0,t,cps)=>s.slice(0,cl(Math.floor((t-t0)*(cps||28)),0,s.length));
// pílula escura com borda colorida (legenda principal)
function pilula(s,X,Y,sz,cor,o={}){const pw=tw(s,sz,o.w||800)+sz*1.1,ph=sz*1.55;x.save();if(o.al!=null)x.globalAlpha=o.al;
  rr(X-pw/2,Y-ph/2,pw,ph,ph/2);x.fillStyle=o.bg||"rgba(8,10,16,.92)";x.shadowColor="rgba(0,0,0,.5)";x.shadowBlur=30;x.fill();x.shadowBlur=0;
  x.lineWidth=4;x.strokeStyle=cor||"#FFC83D";x.stroke();x.restore();T(s,X,Y+2,sz,{c:o.c||"#fff",w:o.w||800,sh:false,al:o.al})}
// fundo: escuro com manchas de luz que andam, ondas finas (XMB) e poeira
function fundo(t,c1,c2){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#05060a");g.addColorStop(1,"#0b0d16");x.fillStyle=g;x.fillRect(0,0,W,H);
  x.save();x.globalCompositeOperation="lighter";
  for(const [cx,cy,r,c,ph] of [[.25,.3,780,c1,0],[.8,.68,860,c2,2],[.5,.95,700,c1,4]]){const X=W*cx+Math.sin(t*.5+ph)*90,Y=H*cy+Math.cos(t*.4+ph)*80;
    const rg=x.createRadialGradient(X,Y,0,X,Y,r);rg.addColorStop(0,c);rg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=rg;x.fillRect(0,0,W,H)}
  x.restore();
  for(let k=0;k<3;k++){x.beginPath();const y0=H*.78+k*44,am=40+k*14;for(let px=0;px<=W;px+=10){const py=y0+Math.sin(px*.006+t*(.7+k*.2)+k)*am;px?x.lineTo(px,py):x.moveTo(px,py)}
    x.strokeStyle="rgba(255,255,255,"+(.07-k*.015)+")";x.lineWidth=2;x.stroke()}
  const r=rnd(7);x.fillStyle="#fff";for(let i=0;i<60;i++){const px=r()*W,py=(r()*H-t*(20+r()*40))%H;x.globalAlpha=.08+r()*.18;x.beginPath();x.arc(px,py<0?py+H:py,1+r()*2,0,TAU);x.fill()}x.globalAlpha=1}
// capa com cantos arredondados, sombra e (opcional) borda colorida
function desCapa(id,X,Y,w,o={}){const h=w*1.5,im=capa(id);x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);if(o.s)x.scale(o.s,o.s);if(o.al!=null)x.globalAlpha=o.al;
  if(o.glow){x.shadowColor=o.glow;x.shadowBlur=o.gb||60}else{x.shadowColor="rgba(0,0,0,.6)";x.shadowBlur=40;x.shadowOffsetY=18}
  rr(-w/2,-h/2,w,h,w*.06);x.fillStyle="#141824";x.fill();x.shadowColor="transparent";x.save();x.clip();if(o.blur)x.filter="blur("+o.blur+"px)";
  if(im.complete&&im.naturalWidth){const sc=Math.max(w/im.naturalWidth,h/im.naturalHeight)*(o.blur?1.08:1);x.drawImage(im,-im.naturalWidth*sc/2,-im.naturalHeight*sc/2,im.naturalWidth*sc,im.naturalHeight*sc)}
  x.filter="none";x.restore();if(o.borda){x.lineWidth=o.bw||8;x.strokeStyle=o.borda;rr(-w/2,-h/2,w,h,w*.06);x.stroke()}x.restore()}
// estouro de partículas determinístico (t0 = início)
function estouro(t,t0,X,Y,cores,n,forca,seed){const u=t-t0;if(u<0||u>2.2)return;const r=rnd(seed||3);x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<n;i++){const an=r()*TAU,v=(.4+r())*forca,px=X+Math.cos(an)*v*u*60,py=Y+Math.sin(an)*v*u*60+u*u*90,s=3+r()*7;x.globalAlpha=cl(1-u/2.2,0,1);x.fillStyle=cores[i%cores.length];x.beginPath();x.arc(px,py,s*(1-u/3),0,TAU);x.fill()}x.restore()}
function raios(t,X,Y,cor,al){x.save();x.globalCompositeOperation="lighter";x.globalAlpha=al;for(let k=0;k<14;k++){const an=k/14*TAU+t*.4;x.fillStyle=cor;x.beginPath();x.moveTo(X,Y);x.arc(X,Y,1500,an,an+.09);x.fill()}x.restore()}
// marca d'água discreta (nunca no começo do vídeo)
function marca(al){T("vereditogame.com.br",W/2,1585,40,{f:"M",w:700,c:"rgba(255,255,255,.85)",al:al})}

/* ===================== KIT AMPLIADO (dez/2026) =====================
   Fontes: em T(...,{f:"Nome da família", w:400}) ou x.font=400+" 90px "+fam("Nome"). Lista e estilo de cada uma no LEIAME.
   Câmera e efeitos: todos determinísticos (dependem só de t). */
const FONTES=[
 ["Press Start 2P", "fontes/PressStart2P.ttf"],
 ["Silkscreen", "fontes/Silkscreen.ttf"],
 ["VT323", "fontes/VT323.ttf"],
 ["Bangers", "fontes/Bangers.ttf"],
 ["Luckiest Guy", "fontes/LuckiestGuy.ttf"],
 ["Bebas Neue", "fontes/BebasNeue.ttf"],
 ["Anton", "fontes/Anton.ttf"],
 ["Archivo Black", "fontes/ArchivoBlack.ttf"],
 ["Permanent Marker", "fontes/PermanentMarker.ttf"],
 ["Caveat", "fontes/Caveat.ttf"],
 ["Special Elite", "fontes/SpecialElite.ttf"],
 ["Playfair Display", "fontes/PlayfairDisplay.ttf"],
 ["DM Serif Display", "fontes/DMSerifDisplay.ttf"],
 ["Abril Fatface", "fontes/AbrilFatface.ttf"],
 ["Black Ops One", "fontes/BlackOpsOne.ttf"],
 ["Orbitron", "fontes/Orbitron.ttf"],
 ["Russo One", "fontes/RussoOne.ttf"],
 ["Creepster", "fontes/Creepster.ttf"],
 ["Nosifer", "fontes/Nosifer.ttf"],
 ["Monoton", "fontes/Monoton.ttf"],
 ["Pacifico", "fontes/Pacifico.ttf"],
 ["Shrikhand", "fontes/Shrikhand.ttf"],
 ["Fredoka", "fontes/Fredoka.ttf"],
 ["Bungee", "fontes/Bungee.ttf"],
 ["Righteous", "fontes/Righteous.ttf"],
 ["Rubik Mono One", "fontes/RubikMonoOne.ttf"]];
for(const [n,f] of FONTES){try{const fo=new FontFace(n,"url("+f+")");document.fonts.add(fo);fo.load().catch(()=>{})}catch(e){}}
function fam(f){f=f||"B";return /^["']/.test(f)||!/[\s\d]/.test(f)?f:'"'+f+'"'}
/* câmera: desenha fn() com zoom/giro/deslocamento em volta do ponto (cx,cy). Ex.: camera({zoom:1+t*.05,rot:.02},()=>{...}) */
function camera(o,fn){const cx=o.cx??W/2,cy=o.cy??H/2;x.save();x.translate(cx+(o.dx||0),cy+(o.dy||0));x.rotate(o.rot||0);x.scale(o.zoom||1,(o.zoom||1)*(o.sy||1));if(o.skew)x.transform(1,0,o.skew,1,0,0);x.translate(-cx,-cy);fn();x.restore()}
/* tremor: [dx,dy] que decai entre t0 e t0+dur; use em camera({dx,dy}) */
function tremor(t,t0,dur,forca,seed){const u=(t-t0)/dur;if(u<0||u>1)return [0,0];const k=(1-u)*(forca||30),f=Math.floor(t*30)+(seed||1)*977;return [Math.sin(f*12.9898)*k,Math.cos(f*78.233)*k]}
/* flash: tela inteira de uma cor que some */
function flash(t,t0,dur,cor){const u=(t-t0)/(dur||.25);if(u<0||u>1)return;x.save();x.globalAlpha=1-u;x.fillStyle=cor||"#fff";x.fillRect(0,0,W,H);x.restore()}
/* glitch: faixas deslocadas + separação de cor sobre o que já foi desenhado */
function glitch(t,t0,dur,forca,seed){const u=(t-t0)/dur;if(u<0||u>1)return;const r=rnd(Math.floor(t*30)*31+(seed||7)),k=(forca||60)*(1-u*.6);
  for(let i=0;i<9;i++){const y=r()*H,h=20+r()*140,dx=(r()-.5)*2*k;x.drawImage(cv,0,y,W,h,dx,y,W,h)}
  x.save();x.globalCompositeOperation="lighter";x.globalAlpha=.35;x.drawImage(cv,k*.25,0);x.restore()}
/* granulado de filme e linhas de TV antiga */
function granulado(t,forca){const r=rnd(Math.floor(t*30)*7+3);x.save();x.globalAlpha=forca||.08;for(let i=0;i<2500;i++){x.fillStyle=r()<.5?"#000":"#fff";x.fillRect(r()*W,r()*H,2+r()*2,2+r()*2)}x.restore()}
function scanlines(al,passo){x.save();x.globalAlpha=al||.12;x.fillStyle="#000";for(let y=0;y<H;y+=(passo||6))x.fillRect(0,y,W,(passo||6)/2);x.restore()}
function vinheta(forca,cor){const g=x.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,cor||"rgba(0,0,0,"+(forca??.6)+")");x.save();x.fillStyle=g;x.fillRect(0,0,W,H);x.restore()}
/* pixelar: deixa a tela em blocos (efeito 8-bit / censura). tam = tamanho do bloco em px */
const _pv=document.createElement("canvas");
function pixelar(tam){tam=Math.max(2,tam|0);_pv.width=Math.ceil(W/tam);_pv.height=Math.ceil(H/tam);const p=_pv.getContext("2d");p.imageSmoothingEnabled=false;p.drawImage(cv,0,0,_pv.width,_pv.height);x.save();x.imageSmoothingEnabled=false;x.drawImage(_pv,0,0,_pv.width,_pv.height,0,0,W,H);x.restore()}
/* transicao: cobre a tela entre t0 e t0+dur (metade entrando, metade saindo). tipo: "cortina","circulo","pixels","listras","diagonal" */
function transicao(t,t0,dur,tipo,cor){const u=(t-t0)/dur;if(u<0||u>1)return;const k=u<.5?eo(u*2):1-eo((u-.5)*2);x.save();x.fillStyle=cor||"#000";
  if(tipo==="circulo"){x.beginPath();x.rect(0,0,W,H);x.arc(W/2,H/2,Math.hypot(W,H)/2*(1-k),0,TAU,true);x.fill()}
  else if(tipo==="pixels"){const n=24,c=W/n,r=rnd(99);for(let i=0;i<n;i++)for(let j=0;j<Math.ceil(H/c);j++)if(r()<k)x.fillRect(i*c,j*c,c+1,c+1)}
  else if(tipo==="listras"){for(let i=0;i<12;i++){const h=H/12;x.fillRect(0,i*h,W*k*(1+(i%2)*.0001),h+1)}}
  else if(tipo==="diagonal"){x.beginPath();x.moveTo(-W,0);x.lineTo(-W+k*W*3,0);x.lineTo(-W+k*W*3-W,H);x.lineTo(-W*2,H);x.fill()}
  else x.fillRect(0,0,W,H*k);
  x.restore()}
/* texto que treme / pulsa / digita: T com escala */
function Tpulso(s,X,Y,sz,t,o={}){const k=1+Math.sin(t*(o.vel||8))*(o.amp||.06);x.save();x.translate(X,Y);x.scale(k,k);T(s,0,0,sz,o);x.restore()}
