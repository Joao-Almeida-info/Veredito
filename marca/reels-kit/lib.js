// Base comum dos reels de retenção (08/12): fundo vivo escuro, texto grande, capas reais e partículas.
const W=1080,H=1920,TAU=Math.PI*2;
const cv=document.createElement("canvas");cv.width=W;cv.height=H;document.body.appendChild(cv);let x=cv.getContext("2d");
/* emOutroCanvas(ctx,fn): roda funções do kit desenhando em outro canvas (texturas 3D, camadas) */
function emOutroCanvas(ctx,fn){const v=x;x=ctx;try{fn()}finally{x=v}}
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

/* ===================== KIT: FUNDO DO MAR (10/12/2026) =====================
   Tudo depende só de t (determinístico). prof vai de 0 (superfície) a 1 (abismo). */
/* mar: água inteira da tela. Cor muda com a profundidade; o (opcional) {topo:"#..",fundo:"#.."} troca as cores. */
function mar(t,prof,o={}){const p=cl(prof,0,1),mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
  const raso=[[18,150,170],[6,70,110]],fundo=[[4,22,48],[1,4,14]];
  const c0=mix(raso[0],fundo[0],Math.min(1,p*1.3)),c1=mix(raso[1],fundo[1],Math.min(1,p*1.1));
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,o.topo||"rgb("+c0+")");g.addColorStop(1,o.fundo||"rgb("+c1+")");x.fillStyle=g;x.fillRect(0,0,W,H)}
/* raiosDeLuz: feixes de sol entrando pela superfície, balançando devagar. al = força (0..1) */
function raiosDeLuz(t,al,seed){if(al<=0)return;const r=rnd(seed||11);x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<7;i++){const bx=r()*W*1.3-W*.15,lg=60+r()*140,inc=.18+r()*.12,ph=r()*TAU,a=al*(.05+r()*.07)*(.6+.4*Math.sin(t*.7+ph));
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"rgba(200,255,250,"+a+")");g.addColorStop(1,"rgba(200,255,250,0)");x.fillStyle=g;
    const sx=bx+Math.sin(t*.35+ph)*40;x.beginPath();x.moveTo(sx,0);x.lineTo(sx+lg,0);x.lineTo(sx+lg+H*inc+lg*1.5,H);x.lineTo(sx+H*inc-lg*.5,H);x.fill()}x.restore()}
/* caustica: rede de luz tremulando (aquele brilho de piscina) entre y0 e y1 */
function caustica(t,al,y0,y1,seed){if(al<=0)return;y0=y0??0;y1=y1??H;const r=rnd(seed||5);x.save();x.globalCompositeOperation="lighter";x.lineCap="round";
  for(let i=0;i<46;i++){const cx=r()*W,cy=y0+r()*(y1-y0),ph=r()*TAU,s=40+r()*90,k=.5+.5*Math.sin(t*1.6+ph);x.strokeStyle="rgba(190,255,245,"+(al*.2*k)+")";x.lineWidth=2+r()*3;x.filter="blur(1.5px)";
    x.beginPath();for(let j=0;j<=36;j++){const a=j/36*TAU,rr2=s*(1+.22*Math.sin(a*3+t*2+ph)+.1*Math.sin(a*5-t*1.3+ph));const px=cx+Math.cos(a)*rr2,py=cy+Math.sin(a)*rr2*.55;j?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}x.filter="none";x.restore()}
/* bolhas: n bolhas subindo com zigue-zague. o = {x0,x1 (faixa horizontal), vel, tam, al, t0 (só a partir de t0)} */
function bolhas(t,n,seed,o={}){const r=rnd(seed||21),x0=o.x0??0,x1=o.x1??W,u0=t-(o.t0||0);if(u0<0)return;x.save();
  for(let i=0;i<n;i++){const bx=x0+r()*(x1-x0),v=(o.vel||160)*(.6+r()*.8),s=(o.tam||10)*(.4+r()),ph=r()*TAU,off=r()*H;
    const by=H+40-((u0*v+off)%(H+80)),dx=Math.sin(u0*2+ph)*14;x.globalAlpha=(o.al??.7)*(.5+.5*r());
    x.strokeStyle="rgba(220,255,255,.9)";x.lineWidth=2;x.beginPath();x.arc(bx+dx,by,s,0,TAU);x.stroke();
    x.fillStyle="rgba(255,255,255,.8)";x.beginPath();x.arc(bx+dx-s*.35,by-s*.35,s*.22,0,TAU);x.fill()}x.restore()}
/* sonar: anéis que se abrem a partir de (X,Y) começando em t0, um a cada "periodo" segundos */
function sonar(t,t0,X,Y,cor,periodo,raio){if(t<t0)return;periodo=periodo||1.2;raio=raio||420;x.save();
  for(let k=0;k<3;k++){const u=((t-t0)/periodo+k/3)%1;x.globalAlpha=(1-u)*.8;x.strokeStyle=cor||"#7CFFD4";x.lineWidth=5*(1-u)+1;x.beginPath();x.arc(X,Y,u*raio,0,TAU);x.stroke()}x.restore()}
/* particulas de "neve marinha": pontinhos que descem devagar (dá sensação de profundidade) */
function neveMarinha(t,n,seed,al){const r=rnd(seed||31);x.save();x.fillStyle="#d8fff4";
  for(let i=0;i<n;i++){const px=r()*W+Math.sin(t*.5+i)*8,v=8+r()*22,py=(r()*H+t*v)%H,s=1+r()*2.5;x.globalAlpha=(al??.5)*(.3+r()*.7);x.fillRect(px,py,s,s)}x.restore()}
/* tempo mínimo (s) que um texto precisa ficar parado e inteiro na tela para ser lido no celular */
function tempoLeitura(s){const n=String(s).trim().split(/\s+/).filter(Boolean).length;return 0.6+0.3*n}

/* ===================== KIT: CÉU NOTURNO (10/12/2026) =====================
   Fonte nova Cinzel (serifa de inscrição romana, maiúsculas; variável 400–900) e cenário de céu/observatório.
   Tudo depende só de t (determinístico). */
FONTES.push(["Cinzel","fontes/Cinzel.ttf"]);
try{const fo=new FontFace("Cinzel","url(fontes/Cinzel.ttf)",{weight:"400 900"});document.fonts.add(fo);fo.load().catch(()=>{})}catch(e){}
/* ceu: céu noturno inteiro (gradiente). o = {topo, meio, fundo} */
function ceu(t,o={}){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,o.topo||"#02030a");g.addColorStop(.62,o.meio||"#081030");g.addColorStop(1,o.fundo||"#1a1236");x.fillStyle=g;x.fillRect(0,0,W,H)}
/* nebulosa: nuvens de cor que andam devagar. cores = lista de "rgba(...)" (opcional); al = força */
function nebulosa(t,cores,seed,al){const r=rnd(seed||13);cores=cores||["rgba(110,80,255,.55)","rgba(255,80,160,.4)","rgba(50,150,255,.45)"];x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<9;i++){const cx=r()*W,cy=r()*H,R=260+r()*460,ph=r()*TAU,X=cx+Math.sin(t*.12+ph)*60,Y=cy+Math.cos(t*.1+ph)*50;
    const g=x.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,cores[i%cores.length]);g.addColorStop(1,"rgba(0,0,0,0)");x.globalAlpha=(al??.35)*(.5+.5*r());x.fillStyle=g;x.fillRect(X-R,Y-R,2*R,2*R)}x.restore()}
/* estrela: núcleo branco, halo colorido e 4 pontas, cintilando. R = raio do núcleo; cor = "#rrggbb"
   o = {al, halo (raio do halo em R, padrão 7), pontas (comprimento em R, padrão 14; 0 = sem), vel, fase, cintila:false} */
function estrela(t,X,Y,R,cor,o={}){if(R<=0)return;const k=o.cintila===false?1:.8+.2*Math.sin(t*(o.vel||3)+(o.fase||0));x.save();x.globalCompositeOperation="lighter";x.globalAlpha=cl(o.al??1,0,1);
  const h=R*(o.halo||7)*k,g=x.createRadialGradient(X,Y,0,X,Y,h);g.addColorStop(0,cor);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.globalAlpha*=.55;x.beginPath();x.arc(X,Y,h,0,TAU);x.fill();x.globalAlpha/=.55;
  const L=R*(o.pontas??14)*k;if(L>0)for(const [sx,sy] of [[1,.045],[.045,1]]){x.save();x.translate(X,Y);x.scale(sx,sy);const s=x.createRadialGradient(0,0,0,0,0,L);s.addColorStop(0,cor);s.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=s;x.beginPath();x.arc(0,0,L,0,TAU);x.fill();x.restore()}
  x.fillStyle="#fff";x.beginPath();x.arc(X,Y,R*k,0,TAU);x.fill();x.restore()}
/* campoEstrelas: n estrelinhas de fundo cintilando; o = {dx, dy (deriva em px/s), al, tam, cores:[...]} */
function campoEstrelas(t,n,seed,o={}){const r=rnd(seed||17),cs=o.cores||["#ffffff","#cfe0ff","#fff1d6"];x.save();
  for(let i=0;i<n;i++){let px=(r()*W+t*(o.dx||0))%W,py=(r()*H+t*(o.dy||0))%H;if(px<0)px+=W;if(py<0)py+=H;const s=(o.tam||2.2)*(.35+r()*r()*1.6),ph=r()*TAU,v=1+r()*3;
    x.globalAlpha=(o.al??.85)*(.35+.65*(.5+.5*Math.sin(t*v+ph)));x.fillStyle=cs[i%cs.length];x.beginPath();x.arc(px,py,s,0,TAU);x.fill()}x.restore()}
/* estrelaCadente: risco de luz de (X0,Y0) na direção ang (rad), comprimento comp, entre t0 e t0+dur */
function estrelaCadente(t,t0,X0,Y0,ang,comp,dur,cor){const u=(t-t0)/(dur||.6);if(u<0||u>1)return;const p=eo(u)*comp,X=X0+Math.cos(ang)*p,Y=Y0+Math.sin(ang)*p,tl=Math.min(p,comp*.35);
  const g=x.createLinearGradient(X,Y,X-Math.cos(ang)*tl,Y-Math.sin(ang)*tl);g.addColorStop(0,cor||"#fff");g.addColorStop(1,"rgba(255,255,255,0)");
  x.save();x.globalAlpha=1-u*u;x.strokeStyle=g;x.lineWidth=4;x.lineCap="round";x.beginPath();x.moveTo(X,Y);x.lineTo(X-Math.cos(ang)*tl,Y-Math.sin(ang)*tl);x.stroke();x.restore();estrela(t,X,Y,3,cor||"#ffffff",{al:1-u,pontas:6,cintila:false})}
/* constelacao: liga os pontos em ordem até a fração u (0..1), como uma caneta. pts = [[x,y],...]; null levanta a caneta.
   o = {cor, larg, al, tracejado:[a,b]} */
function constelacao(pts,u,o={}){const seg=[];for(let i=1;i<pts.length;i++)if(pts[i]&&pts[i-1])seg.push([pts[i-1],pts[i]]);const tot=seg.reduce((s,[a,b])=>s+Math.hypot(b[0]-a[0],b[1]-a[1]),0);
  let rest=cl(u,0,1)*tot;x.save();x.globalAlpha=o.al??1;x.strokeStyle=o.cor||"rgba(255,220,150,.85)";x.lineWidth=o.larg||3;x.lineCap="round";if(o.tracejado)x.setLineDash(o.tracejado);
  for(const [a,b] of seg){if(rest<=0)break;const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.min(1,rest/L);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k);x.stroke();rest-=L}x.restore()}
/* ocular: desenha fn() recortado num círculo (visão pelo telescópio), com anel, retícula e marcas de grau.
   o = {cor (anel), ret (alfa da retícula), giro (rad, gira as marcas)} */
function ocular(X,Y,R,fn,o={}){x.save();x.beginPath();x.arc(X,Y,R,0,TAU);x.clip();fn();
  const v=x.createRadialGradient(X,Y,R*.55,X,Y,R);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.75)");x.fillStyle=v;x.fillRect(X-R,Y-R,2*R,2*R);
  x.globalAlpha=o.ret??.35;x.strokeStyle="#e8f0ff";x.lineWidth=2;x.beginPath();x.moveTo(X-R,Y);x.lineTo(X-R*.12,Y);x.moveTo(X+R*.12,Y);x.lineTo(X+R,Y);x.moveTo(X,Y-R);x.lineTo(X,Y-R*.12);x.moveTo(X,Y+R*.12);x.lineTo(X,Y+R);x.stroke();x.restore();
  x.save();x.translate(X,Y);x.rotate(o.giro||0);x.strokeStyle=o.cor||"#d9c38a";x.lineWidth=10;x.beginPath();x.arc(0,0,R+5,0,TAU);x.stroke();x.lineWidth=3;
  for(let i=0;i<72;i++){const a=i/72*TAU,l=i%6?14:30;x.beginPath();x.moveTo(Math.cos(a)*(R+14),Math.sin(a)*(R+14));x.lineTo(Math.cos(a)*(R+14+l),Math.sin(a)*(R+14+l));x.stroke()}x.restore()}

/* ===================== ANIMAÇÕES, PARTÍCULAS, LUZ E TRANSIÇÕES (dez/2026) =====================
   Tudo depende só de t. "u" = progresso 0..1. Veja modelos/amostra-animacoes.html. */
const EZ={lin:u=>cl(u,0,1),sai:eo,entra:u=>{u=cl(u,0,1);return u*u*u},suave:u=>{u=cl(u,0,1);return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2},
  volta:back,elastico:u=>{u=cl(u,0,1);return u===0||u===1?u:Math.pow(2,-10*u)*Math.sin((u*10-.75)*TAU/3)+1},
  quica:u=>{u=cl(u,0,1);const n=7.5625,d=2.75;if(u<1/d)return n*u*u;if(u<2/d)return n*(u-=1.5/d)*u+.75;if(u<2.5/d)return n*(u-=2.25/d)*u+.9375;return n*(u-=2.625/d)*u+.984375},
  mola:u=>{u=cl(u,0,1);return 1-Math.cos(u*Math.PI*4.5)*Math.exp(-u*6)},degrau:(u,n)=>Math.floor(cl(u,0,1)*(n||4))/(n||4)};
const prog=(t,t0,dur)=>cl((t-t0)/(dur||1),0,1);

/* entrada/saída de qualquer desenho: anima(t,t0,dur,"tipo",fn,{X,Y,sai:true}). tipos: escala, quica, mola, cai, sobe,
   esquerda, direita, gira, desfoca, pisca, estica, porta(abre como porta 3D) */
function anima(t,t0,dur,tipo,fn,o={}){let u=prog(t,t0,dur);if(t<t0&&!o.sai)return;if(o.sai)u=1-u;if(u<=0)return;
  const X=o.X??W/2,Y=o.Y??H/2;x.save();x.translate(X,Y);let a=1;
  if(tipo==="escala"){const k=EZ.volta(u);x.scale(k,k);a=cl(u*3,0,1)}
  else if(tipo==="quica"){const k=EZ.quica(u);x.translate(0,(1-k)*-H*.6)}
  else if(tipo==="mola"){const k=EZ.mola(u);x.scale(k,k)}
  else if(tipo==="cai"){x.translate(0,(1-EZ.quica(u))*-700)}
  else if(tipo==="sobe"){x.translate(0,(1-eo(u))*400);a=u}
  else if(tipo==="esquerda"){x.translate((1-eo(u))*-W,0)}
  else if(tipo==="direita"){x.translate((1-eo(u))*W,0)}
  else if(tipo==="gira"){x.rotate((1-eo(u))*-Math.PI);const k=eo(u);x.scale(k,k)}
  else if(tipo==="desfoca"){x.filter="blur("+((1-u)*30)+"px)";a=u}
  else if(tipo==="pisca"){a=u<1?(Math.floor(u*12)%2?1:.15):1}
  else if(tipo==="estica"){x.scale(1+(1-EZ.elastico(u))*.6,EZ.elastico(u))}
  else if(tipo==="porta"){x.scale(Math.max(.001,eo(u)),1);x.transform(1,(1-eo(u))*.25,0,1,0,0)}
  x.globalAlpha*=cl(a,0,1);x.translate(-X,-Y);fn();x.restore()}

/* ---- texto animado ---- */
function Tmaquina(s,X,Y,sz,t,t0,o={}){const n=cl(Math.floor((t-t0)*(o.cps||18)),0,s.length);if(t<t0)return;const vis=s.slice(0,n);
  const cur=(n<s.length||Math.floor(t*2)%2===0)&&o.cursor!==false;T(vis+(cur?(o.curs||"▌"):""),X,Y,sz,Object.assign({a:o.a||"left"},o))}
function Tletras(s,X,Y,sz,t,t0,o={}){if(t<t0)return;const modo=o.modo||"cai",passo=o.passo??.05,d=o.dur??.45,al=o.al||"center",f=o.f,w=o.w||800;
  const tot=tw(s,sz,w,f);let cx=al==="center"?X-tot/2:al==="right"?X-tot:X;const r=rnd(o.seed||5);const CH="ABCDEFGHJKLMNPRSTUVXZ0123456789#$%&@";
  for(let i=0;i<s.length;i++){const c=s[i],cw=tw(c,sz,w,f),u=prog(t,t0+i*passo,d);r();if(u<=0&&modo!=="onda"&&modo!=="embaralha"){cx+=cw;continue}
    x.save();x.translate(cx+cw/2,Y);let ch=c,a=1;
    if(modo==="cai"){x.translate(0,(1-EZ.quica(u))*-260)}
    else if(modo==="sobe"){x.translate(0,(1-eo(u))*120);a=u}
    else if(modo==="gira"){x.rotate((1-eo(u))*TAU);x.scale(eo(u),eo(u))}
    else if(modo==="escala"){const k=EZ.volta(u);x.scale(k,k)}
    else if(modo==="onda"){x.translate(0,Math.sin(t*6-i*.5)*sz*.15)}
    else if(modo==="embaralha"){if(u<1&&c!==" ")ch=CH[Math.floor((t*30+i*7)%CH.length)]}
    x.globalAlpha*=cl(a,0,1);T(ch,0,0,sz,Object.assign({},o,{a:"center"}));x.restore();cx+=cw}}
function Tcontador(v0,v1,X,Y,sz,t,t0,dur,o={}){const u=(o.ez||eo)(prog(t,t0,dur)),v=v0+(v1-v0)*u;
  const txt=o.fmt?o.fmt(v):(o.dec?v.toFixed(o.dec).replace(".",","):Math.round(v).toLocaleString("pt-BR"));T((o.pre||"")+txt+(o.suf||""),X,Y,sz,o)}
function Tneon(s,X,Y,sz,t,o={}){const cor=o.c||"#2ff",r=rnd(Math.floor(t*30)+(o.seed||3));const liga=o.pisca===false||r()>.06;
  x.save();x.font=(o.w||400)+" "+sz+"px "+fam(o.f||"Monoton");x.textAlign=o.a||"center";x.textBaseline="middle";
  if(liga){for(const b of [40,20,8]){x.shadowColor=cor;x.shadowBlur=b;x.fillStyle=cor;x.fillText(s,X,Y)}x.shadowBlur=0;x.fillStyle="#fff";x.globalAlpha=.85;x.fillText(s,X,Y)}
  else{x.fillStyle="rgba(255,255,255,.12)";x.fillText(s,X,Y)}x.restore()}
function T3D(s,X,Y,sz,o={}){const prof=o.prof||14,dx=o.dx??1,dy=o.dy??1;for(let i=prof;i>0;i--)T(s,X+i*dx,Y+i*dy,sz,Object.assign({},o,{c:o.lado||"#222",st:0}));T(s,X,Y,sz,o)}
function Tcontorno(s,X,Y,sz,u,o={}){x.save();x.font=(o.w||800)+" "+sz+"px "+fam(o.f);x.textAlign=o.a||"center";x.textBaseline="middle";
  x.lineWidth=o.lw||4;x.strokeStyle=o.c||"#fff";x.setLineDash([sz*12*cl(u,0,1),sz*12]);x.strokeText(s,X,Y);
  if(u>=1&&o.preenche!==false){x.globalAlpha=cl((u-1)*3,0,1);x.fillStyle=o.c||"#fff";x.fillText(s,X,Y)}x.restore()}
function Testilhaca(s,X,Y,sz,t,t0,o={}){const u=prog(t,t0,o.dur||1);if(u<=0){T(s,X,Y,sz,o);return}const r=rnd(o.seed||9),tot=tw(s,sz,o.w||800,o.f);let cx=X-tot/2;
  for(const c of s){const cw=tw(c,sz,o.w||800,o.f),vx=(r()-.5)*1400,vy=-r()*900,rot=(r()-.5)*8;x.save();x.translate(cx+cw/2+vx*u,Y+vy*u+1600*u*u);x.rotate(rot*u);x.globalAlpha*=1-u;T(c,0,0,sz,Object.assign({},o,{a:"center"}));x.restore();cx+=cw}}

/* ---- partículas ---- */
function confete(t,t0,n,seed,o={}){const u=t-t0;if(u<0||u>(o.dur||4))return;const r=rnd(seed||41),cs=o.cores||["#FF4D5E","#FFB020","#35E07A","#22C7FF","#D94DFF","#fff"];
  for(let i=0;i<(n||160);i++){const x0=(o.X??W/2)+(r()-.5)*(o.larg||200),vx=(r()-.5)*1500,vy=-900-r()*900,rot=r()*TAU,vr=(r()-.5)*14,c=cs[Math.floor(r()*cs.length)],w=12+r()*14;
    const px=x0+vx*u*.7,py=(o.Y??H*.6)+vy*u+1100*u*u;if(py>H+50)continue;x.save();x.translate(px+Math.sin(u*6+i)*30,py);x.rotate(rot+vr*u);x.scale(1,Math.abs(Math.cos(u*8+i)));x.fillStyle=c;x.fillRect(-w/2,-w/4,w,w/2);x.restore()}}
function faiscas(t,X,Y,n,seed,o={}){const r=rnd(seed||43),cor=o.c||"#FFB020";x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<(n||40);i++){const per=.6+r()*.8,fase=r()*per,u=((t+fase)%per)/per,a=r()*TAU,v=200+r()*500,px=X+Math.cos(a)*v*u,py=Y+Math.sin(a)*v*u+300*u*u;
    x.globalAlpha=1-u;x.strokeStyle=cor;x.lineWidth=3;x.beginPath();x.moveTo(px,py);x.lineTo(px-Math.cos(a)*30*(1-u),py-Math.sin(a)*30*(1-u));x.stroke()}x.restore()}
function chuva(t,n,seed,o={}){const r=rnd(seed||47),ang=o.ang??.25;x.save();x.strokeStyle=o.c||"rgba(180,200,255,.5)";x.lineWidth=o.lw||3;
  for(let i=0;i<(n||220);i++){const vel=1800+r()*900,x0=r()*W*1.3-W*.15,y=((r()*H+t*vel)%(H+200))-100,len=40+r()*40;x.beginPath();x.moveTo(x0+y*ang,y);x.lineTo(x0+(y+len)*ang,y+len);x.stroke()}x.restore()}
function neve(t,n,seed,o={}){const r=rnd(seed||53);x.save();x.fillStyle=o.c||"#fff";
  for(let i=0;i<(n||150);i++){const s=2+r()*6,vel=60+r()*120,x0=r()*W,y=((r()*H+t*vel)%(H+40))-20;x.globalAlpha=.4+r()*.6;x.beginPath();x.arc(x0+Math.sin(t*1.5+i)*30,y,s,0,TAU);x.fill()}x.restore()}
function fumaca(t,X,Y,n,seed,o={}){const r=rnd(seed||59);x.save();
  for(let i=0;i<(n||18);i++){const per=3+r()*2,u=((t+r()*per)%per)/per,R=60+u*260,px=X+(r()-.5)*120+Math.sin(u*4+i)*60,py=Y-u*700;
    const g=x.createRadialGradient(px,py,0,px,py,R);g.addColorStop(0,o.c||"rgba(200,200,210,.25)");g.addColorStop(1,"rgba(200,200,210,0)");x.globalAlpha=(1-u)*.9;x.fillStyle=g;x.fillRect(px-R,py-R,R*2,R*2)}x.restore()}
function brasas(t,n,seed,o={}){const r=rnd(seed||61);x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<(n||70);i++){const per=4+r()*4,u=((t+r()*per)%per)/per,px=r()*W+Math.sin(u*8+i)*40,py=H-u*H*1.1,s=2+r()*5;x.globalAlpha=Math.sin(u*Math.PI)*.9;x.fillStyle=r()<.5?"#FF7A1A":"#FFC24D";x.beginPath();x.arc(px,py,s,0,TAU);x.fill()}x.restore()}

/* ---- luz ---- */
function holofote(X,Y,ang,abertura,al,cor){x.save();x.globalCompositeOperation="lighter";const L=H*1.4,a0=ang-abertura/2,a1=ang+abertura/2;
  const g=x.createRadialGradient(X,Y,0,X,Y,L);g.addColorStop(0,cor||"rgba(255,245,210,"+(al??.5)+")");g.addColorStop(1,"rgba(255,245,210,0)");
  x.fillStyle=g;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(a0)*L,Y+Math.sin(a0)*L);x.lineTo(X+Math.cos(a1)*L,Y+Math.sin(a1)*L);x.closePath();x.fill();x.restore()}
function lensFlare(X,Y,al,cor){x.save();x.globalCompositeOperation="lighter";x.globalAlpha=al??.8;const cx=W/2,cy=H/2;
  const g=x.createRadialGradient(X,Y,0,X,Y,260);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.15,cor||"rgba(255,210,140,.5)");g.addColorStop(1,"rgba(255,200,120,0)");x.fillStyle=g;x.fillRect(X-260,Y-260,520,520);
  x.fillStyle="rgba(255,255,255,.6)";x.fillRect(X-420,Y-2,840,4);
  [[.4,40,"rgba(120,200,255,.25)"],[.7,70,"rgba(255,120,200,.18)"],[1.2,30,"rgba(160,255,160,.25)"],[1.6,90,"rgba(120,160,255,.12)"]].forEach(([k,R,c])=>{const px=X+(cx-X)*k*2,py=Y+(cy-Y)*k*2;x.fillStyle=c;x.beginPath();x.arc(px,py,R,0,TAU);x.fill()});x.restore()}
function aberracao(k){if(!k)return;x.save();x.globalCompositeOperation="screen";x.globalAlpha=.5;x.drawImage(cv,k,0);x.drawImage(cv,-k,0);x.restore()}

/* ---- distorções da tela inteira ---- */
function onda(t,amp,freq,faixa){amp=amp||20;faixa=faixa||8;for(let y=0;y<H;y+=faixa){const dx=Math.sin(y*(freq||.012)+t*6)*amp;x.drawImage(cv,0,y,W,faixa,dx,y,W,faixa)}}
function espelho(lado){x.save();if(lado==="vertical"){x.translate(0,H);x.scale(1,-1);x.drawImage(cv,0,0,W,H/2,0,0,W,H/2)}else{x.translate(W,0);x.scale(-1,1);x.drawImage(cv,0,0,W/2,H,0,0,W/2,H)}x.restore()}
function zoomBlur(k,X,Y){X=X??W/2;Y=Y??H/2;x.save();for(let i=1;i<=6;i++){const s=1+k*i*.02;x.globalAlpha=.18;x.setTransform(s,0,0,s,X*(1-s),Y*(1-s));x.drawImage(cv,0,0)}x.restore()}
function estatica(t,al){const r=rnd(Math.floor(t*30)*13+1);x.save();x.globalAlpha=al??.5;for(let y=0;y<H;y+=6)for(let i=0;i<20;i++){const v=Math.floor(r()*255);x.fillStyle="rgb("+v+","+v+","+v+")";x.fillRect(r()*W,y,40+r()*120,6)}x.restore()}

/* ---- transição entre duas cenas: cenaA(t) e cenaB(t) desenham a tela inteira.
   tipos: empurra, desliza, zoom, giro, cubo, persiana, vidro, tinta, pagina, glitch, dissolve ---- */
const _bA=document.createElement("canvas"),_bB=document.createElement("canvas");_bA.width=_bB.width=W;_bA.height=_bB.height=H;
function transEntre(t,t0,dur,tipo,cenaA,cenaB){const u0=prog(t,t0,dur);if(t<t0){cenaA(t);return}if(u0>=1){cenaB(t);return}const u=EZ.suave(u0);
  cenaA(t);_bA.getContext("2d").drawImage(cv,0,0);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);cenaB(t);_bB.getContext("2d").drawImage(cv,0,0);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
  x.save();
  if(tipo==="empurra"){x.drawImage(_bA,0,-u*H);x.drawImage(_bB,0,(1-u)*H)}
  else if(tipo==="desliza"){x.drawImage(_bA,0,0);x.drawImage(_bB,(1-u)*W,0)}
  else if(tipo==="zoom"){const sa=1+u*3;x.globalAlpha=1-u;x.setTransform(sa,0,0,sa,W/2*(1-sa),H/2*(1-sa));x.drawImage(_bA,0,0);x.setTransform(1,0,0,1,0,0);const sb=.3+.7*u;x.globalAlpha=u;x.setTransform(sb,0,0,sb,W/2*(1-sb),H/2*(1-sb));x.drawImage(_bB,0,0)}
  else if(tipo==="giro"){const r=u*Math.PI;x.translate(W/2,H/2);x.rotate(r*(u<.5?1:-1)*.5);const s=1-Math.sin(u*Math.PI)*.5;x.scale(s,s);x.drawImage(u<.5?_bA:_bB,-W/2,-H/2)}
  else if(tipo==="cubo"){const wa=W*(1-u),wb=W*u;x.fillStyle="#000";x.fillRect(0,0,W,H);x.drawImage(_bA,0,0,W,H,0,H*u*.08,wa,H*(1-u*.16));x.drawImage(_bB,0,0,W,H,wa,H*(1-u)*.08,wb,H*(1-(1-u)*.16))}
  else if(tipo==="persiana"){x.drawImage(_bA,0,0);const n=10,h=H/n;for(let i=0;i<n;i++){const k=cl(u*1.6-i*.06,0,1);x.drawImage(_bB,0,i*h,W,h*k,0,i*h,W,h*k)}}
  else if(tipo==="vidro"){x.drawImage(_bB,0,0);const r=rnd(77);for(let i=0;i<40;i++){const px=r()*W,py=r()*H,s=120+r()*160,vx=(r()-.5)*900,vy=r()*600;
      x.save();x.globalAlpha=1-u;x.translate(px+vx*u,py+vy*u+900*u*u);x.rotate((r()-.5)*4*u);x.beginPath();x.moveTo(-s/2,-s/2);x.lineTo(s/2,-s/3);x.lineTo(0,s/2);x.closePath();x.clip();x.drawImage(_bA,-px,-py);x.restore()}}
  else if(tipo==="tinta"){x.drawImage(_bA,0,0);x.save();x.beginPath();const r=rnd(88);for(let i=0;i<14;i++){x.moveTo(0,0);const px=r()*W,py=r()*H,R=(150+r()*250)*u*2.4;x.moveTo(px+R,py);x.arc(px,py,R,0,TAU)}x.clip();x.drawImage(_bB,0,0);x.restore()}
  else if(tipo==="pagina"){x.drawImage(_bB,0,0);const w=W*(1-u);x.drawImage(_bA,0,0,W,H,0,0,w,H);const g=x.createLinearGradient(w-80,0,w,0);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.45)");x.fillStyle=g;x.fillRect(w-80,0,80,H)}
  else if(tipo==="glitch"){x.drawImage(u<.5?_bA:_bB,0,0);x.restore();glitch(t,t0,dur,90,5);x.save()}
  else {x.drawImage(_bA,0,0);x.globalAlpha=u;x.drawImage(_bB,0,0)}
  x.restore()}

/* ---- fundos animados extras ---- */
function fundoGradiente(t,cores,vel){const a=t*(vel||.3);const g=x.createLinearGradient(W/2+Math.cos(a)*W,H/2+Math.sin(a)*H,W/2-Math.cos(a)*W,H/2-Math.sin(a)*H);(cores||["#FF4D5E","#6A6BFF"]).forEach((c,i,l)=>g.addColorStop(i/(l.length-1),c));x.fillStyle=g;x.fillRect(0,0,W,H)}
function fundoPontos(t,cor,passo,vel){passo=passo||60;x.save();x.fillStyle=cor||"rgba(255,255,255,.15)";const off=(t*(vel??30))%passo;for(let y=-passo;y<H+passo;y+=passo)for(let X=-passo;X<W+passo;X+=passo){x.beginPath();x.arc(X+off,y+off,4,0,TAU);x.fill()}x.restore()}
function fundoListras(t,c1,c2,larg,vel){larg=larg||80;x.save();x.fillStyle=c1||"#111";x.fillRect(0,0,W,H);x.fillStyle=c2||"#1d1d1d";x.translate(W/2,H/2);x.rotate(-.5);const off=(t*(vel??60))%(larg*2);for(let i=-H*2;i<H*2;i+=larg*2)x.fillRect(i+off,-H*2,larg,H*4);x.restore()}
function quadroNegro(t){x.fillStyle="#1F3B2D";x.fillRect(0,0,W,H);const r=rnd(71);x.save();x.globalAlpha=.06;x.fillStyle="#fff";for(let i=0;i<900;i++)x.fillRect(r()*W,r()*H,2+r()*30,1+r()*2);x.restore();vinheta(.5)}
function chuvaCodigo(t,cor,seed){const r=rnd(seed||83),col=36,cw=W/col;x.save();x.font="400 34px "+fam("VT323");x.textAlign="center";const CH="01アイウエオカキクケコ<>/{}[]=+*";
  for(let i=0;i<col;i++){const vel=200+r()*500,len=8+Math.floor(r()*18),y0=((t*vel+r()*H*2)%(H+len*34))-len*34;for(let k=0;k<len;k++){const y=y0+k*34;if(y<-40||y>H+40)continue;x.globalAlpha=(k+1)/len;x.fillStyle=k===len-1?"#eaffea":(cor||"#2BFF88");x.fillText(CH[Math.floor((t*8+i*7+k*3+r()*3)%CH.length)],i*cw+cw/2,y)}}x.restore()}

/* ===================== KIT: FEIRA (10/12/2026) =====================
   Cenário de barraca de feira de dia: toldo listrado com festão que balança, cartolina fluorescente escrita a pincel,
   caixote de madeira, bancada, sacola plástica, cédula inventada, poeira dourada no sol, fundo de mercado desfocado
   e porta de aço de enrolar (fecha a barraca). Tudo depende só de t (determinístico). dx = deslocamento da câmera (px). */
/* mercadoFundo: fundo quente desfocado (outras barracas, luzes, gente sem rosto = manchas). dx anda em paralaxe. */
function mercadoFundo(t,dx,o={}){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,o.topo||"#F6C77A");g.addColorStop(.55,o.meio||"#E08A4B");g.addColorStop(1,o.fundo||"#7A3B22");x.fillStyle=g;x.fillRect(0,0,W,H);
  const r=rnd(o.seed||101),cs=o.cores||["#2FA36B","#E83F5B","#2E7BD6","#FFD23F","#8E4FD8","#FF8A2B"],p=(dx||0)*(o.paralaxe??.3);x.save();x.filter="blur(14px)";
  for(let i=0;i<22;i++){const L=2600,bx=((r()*L-p)%L+L)%L-300,bw=160+r()*260,by=260+r()*500,c=cs[i%cs.length];x.globalAlpha=.55;x.fillStyle=c;x.fillRect(bx,by,bw,70+r()*40);
    x.globalAlpha=.35;x.fillStyle="#5a2a18";x.fillRect(bx+10,by+90,bw-20,380+r()*300)}
  x.globalCompositeOperation="lighter";for(let i=0;i<26;i++){const L=2400,bx=((r()*L-p*1.4)%L+L)%L-200,by=r()*900,R=20+r()*60;x.globalAlpha=.18+.1*Math.sin(t*1.5+i);x.fillStyle="#FFE3A8";x.beginPath();x.arc(bx,by,R,0,TAU);x.fill()}
  x.restore()}
/* toldo: listras verticais com borda em festão (meia-lua) que balança ao vento. o = {y, h, cores:[c1,c2], larg, dx, amp} */
function toldo(t,o={}){const y=o.y??0,h=o.h??230,cs=o.cores||["#FF6B1A","#FFF3DC"],l=o.larg||90,dx=o.dx||0,amp=o.amp??7;x.save();
  const sg=x.createLinearGradient(0,y+h,0,y+h+150);sg.addColorStop(0,"rgba(40,10,0,.38)");sg.addColorStop(1,"rgba(40,10,0,0)");x.fillStyle=sg;x.fillRect(0,y+h,W,150);
  const j0=Math.floor(dx/l)-1;for(let j=j0;(j*l-dx)<W+l;j++){const X=j*l-dx,yb=y+h+Math.sin(t*2.2+j*.8)*amp,c=cs[((j%cs.length)+cs.length)%cs.length];
    x.beginPath();x.moveTo(X,y);x.lineTo(X+l,y);x.lineTo(X+l,yb);x.arc(X+l/2,yb,l/2,0,Math.PI);x.closePath();x.fillStyle=c;x.fill();
    const fg=x.createLinearGradient(X,0,X+l,0);fg.addColorStop(0,"rgba(0,0,0,.16)");fg.addColorStop(.45,"rgba(255,255,255,.08)");fg.addColorStop(1,"rgba(0,0,0,.2)");x.fillStyle=fg;x.fill()}
  x.fillStyle="#3b2a22";x.fillRect(0,y,W,16);x.fillStyle="rgba(255,255,255,.25)";x.fillRect(0,y+3,W,3);x.restore()}
/* bancada: tampo de madeira de y até o fim da tela, com veios; dx anda junto com a câmera */
function bancada(y,dx,o={}){x.save();x.fillStyle=o.cor||"#9A5B2E";x.fillRect(0,y,W,H-y);const r=rnd(o.seed||7),tab=o.tabua||110;
  for(let k=0;y+k*tab<H;k++){const Y=y+k*tab;x.fillStyle="rgba(0,0,0,.28)";x.fillRect(0,Y,W,4);x.fillStyle=k%2?"rgba(255,220,170,.06)":"rgba(0,0,0,.05)";x.fillRect(0,Y+4,W,tab-4);
    x.strokeStyle="rgba(60,25,5,.25)";x.lineWidth=2;for(let v=0;v<5;v++){const yy=Y+14+r()*(tab-28),ph=r()*TAU;x.beginPath();for(let X=0;X<=W;X+=30){const py=yy+Math.sin((X+(dx||0))*.008+ph)*4;X?x.lineTo(X,py):x.moveTo(X,py)}x.stroke()}}
  const g=x.createLinearGradient(0,y,0,y+40);g.addColorStop(0,"rgba(255,230,190,.35)");g.addColorStop(1,"rgba(255,230,190,0)");x.fillStyle=g;x.fillRect(0,y,W,40);x.restore()}
/* caixote: frente de caixote de madeira (3 tábuas com frestas). X = centro, Y = topo */
function caixote(X,Y,w,h,o={}){x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);const r=rnd(o.seed||13),c=o.cor||"#C98A4B",n=3,gap=10,th=(h-gap*(n-1))/n;
  x.shadowColor="rgba(40,15,0,.5)";x.shadowBlur=30;x.shadowOffsetY=14;x.fillStyle="#4a2a12";x.fillRect(-w/2,0,w,h);x.shadowColor="transparent";
  for(let i=0;i<n;i++){const ty=i*(th+gap);x.fillStyle=c;x.fillRect(-w/2,ty,w,th);x.strokeStyle="rgba(90,45,10,.35)";x.lineWidth=2;
    for(let v=0;v<4;v++){const yy=ty+8+r()*(th-16);x.beginPath();x.moveTo(-w/2,yy);x.bezierCurveTo(-w/6,yy+r()*8-4,w/6,yy+r()*8-4,w/2,yy);x.stroke()}
    x.fillStyle="rgba(255,240,210,.18)";x.fillRect(-w/2,ty,w,5);x.fillStyle="rgba(0,0,0,.18)";x.fillRect(-w/2,ty+th-5,w,5)}
  for(const s of[-1,1]){x.fillStyle="#A86A33";x.fillRect(s*w/2-(s>0?46:0),0,46,h);x.fillStyle="rgba(0,0,0,.18)";x.fillRect(s*w/2-(s>0?46:0)+(s>0?0:40),0,6,h);
    x.fillStyle="#555";for(let i=0;i<n;i++){x.beginPath();x.arc(s*(w/2-23),i*(th+gap)+th/2,5,0,TAU);x.fill()}}
  x.restore()}
/* cartolina: placa de papelão fluorescente com borda irregular, escrita a pincel (Permanent Marker).
   o = {rot, seed, barbante: Y do prego (fio até o topo), fita:true (fita crepe nos cantos), linhas:[[texto, tam, {c, f, dy}], ...], sx (escala X: virar a placa)} */
function cartolina(X,Y,w,h,cor,o={}){x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);
  if(o.barbante!=null){x.strokeStyle="#5a4632";x.lineWidth=3;x.beginPath();x.moveTo(-w*.3,-h/2+8);x.lineTo(0,o.barbante-Y);x.lineTo(w*.3,-h/2+8);x.stroke()}
  x.scale(o.sx??1,1);const r=rnd(o.seed||17),pts=[];for(let i=0;i<=12;i++)pts.push([-w/2+w*i/12,-h/2+(r()-.5)*6]);for(let i=0;i<=8;i++)pts.push([w/2+(r()-.5)*6,-h/2+h*i/8]);
  for(let i=12;i>=0;i--)pts.push([-w/2+w*i/12,h/2+(r()-.5)*6]);for(let i=8;i>=0;i--)pts.push([-w/2+(r()-.5)*6,-h/2+h*i/8]);
  x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.shadowColor="rgba(50,20,0,.45)";x.shadowBlur=26;x.shadowOffsetY=12;x.fillStyle=cor||"#FFE94D";x.fill();x.shadowColor="transparent";
  x.save();x.clip();x.globalAlpha=.07;x.fillStyle="#000";for(let i=0;i<260;i++)x.fillRect(-w/2+r()*w,-h/2+r()*h,1+r()*18,1);x.globalAlpha=.12;const g=x.createLinearGradient(-w/2,-h/2,w/2,h/2);g.addColorStop(0,"#fff");g.addColorStop(1,"rgba(0,0,0,.4)");x.fillStyle=g;x.fillRect(-w/2,-h/2,w,h);x.restore();
  if(o.fita){x.fillStyle="rgba(240,225,180,.85)";for(const s of[-1,1]){x.save();x.translate(s*(w/2-20),-h/2+6);x.rotate(s*.5);x.fillRect(-48,-16,96,32);x.restore()}}
  if(o.barbante!=null){x.fillStyle="#333";for(const s of[-1,1]){x.beginPath();x.arc(s*w*.3,-h/2+12,6,0,TAU);x.fill()}}
  for(const [s,sz,oo] of (o.linhas||[]))T(s,0,(oo&&oo.dy)||0,sz,Object.assign({f:"Permanent Marker",w:400,c:"#141414",sh:false},oo||{}));
  x.restore()}
/* sacola: sacola plástica branca translúcida. dentro() desenha o que está dentro (aparece pela boca e atrás do plástico).
   X,Y = centro da boca; s = escala; o = {amassa (0..1, balanço quando algo cai), t} */
function sacola(X,Y,s,dentro,o={}){x.save();x.translate(X,Y);x.scale(s*(1+(o.amassa||0)*.06),s*(1-(o.amassa||0)*.08));
  x.strokeStyle="rgba(250,250,250,.9)";x.lineWidth=16;x.lineCap="round";for(const sgn of[-1,1]){x.beginPath();x.moveTo(sgn*150,10);x.bezierCurveTo(sgn*190,-170,sgn*40,-170,sgn*60,10);x.stroke()}
  if(dentro){x.save();x.beginPath();x.rect(-230,-900,460,1300);x.clip();dentro();x.restore()}
  x.beginPath();x.moveTo(-200,0);x.bezierCurveTo(-215,160,-250,330,-210,420);x.lineTo(210,420);x.bezierCurveTo(250,330,215,160,200,0);x.closePath();
  x.fillStyle="rgba(255,255,255,.72)";x.fill();x.strokeStyle="rgba(200,200,210,.9)";x.lineWidth=3;x.stroke();
  x.strokeStyle="rgba(170,170,185,.45)";x.lineWidth=3;const r=rnd(o.seed||5);for(let i=0;i<7;i++){const a=-170+r()*340,b=40+r()*300;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+30,b+40,a+(r()-.5)*60,b+90);x.stroke()}
  x.fillStyle="rgba(255,255,255,.5)";x.beginPath();x.ellipse(-120,180,22,110,.08,0,TAU);x.fill();x.restore()}
/* cedula: nota de dinheiro INVENTADA (não copia nenhuma cédula real): papel colorido, valor nos cantos e no meio, guilhoché.
   X,Y = centro; w = largura; o = {rot, cor, valor:"50"} */
function cedula(X,Y,w,o={}){const h=w*.48,cor=o.cor||"#E8A23A",v=o.valor||"50";x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);if(o.s)x.scale(o.s,o.s);
  x.shadowColor="rgba(40,15,0,.45)";x.shadowBlur=24;x.shadowOffsetY=10;rr(-w/2,-h/2,w,h,10);x.fillStyle=cor;x.fill();x.shadowColor="transparent";
  x.save();x.clip();x.globalAlpha=.25;x.strokeStyle="#fff";x.lineWidth=2;for(let k=0;k<14;k++){x.beginPath();for(let a=0;a<=TAU+.01;a+=.05){const R=w*.08+k*9+Math.sin(a*8)*6;a?x.lineTo(w*.18+Math.cos(a)*R,Math.sin(a)*R):x.moveTo(w*.18+Math.cos(a)*R,Math.sin(a)*R)}x.stroke()}x.restore();
  x.strokeStyle="rgba(255,255,255,.6)";x.lineWidth=4;rr(-w/2+14,-h/2+14,w-28,h-28,6);x.stroke();
  T(v,-w/2+70,-h/2+60,w*.11,{f:"Shrikhand",w:400,c:"#fff",sh:false});T(v,w/2-70,h/2-60,w*.11,{f:"Shrikhand",w:400,c:"#fff",sh:false});
  T("R$ "+v,-w*.15,0,w*.2,{f:"Shrikhand",w:400,c:"#fff",shc:"rgba(80,30,0,.5)",shb:8});x.restore()}
/* poeiraDeSol: pontinhos dourados flutuando na luz (fim de tarde). o = {al, tam} */
function poeiraDeSol(t,n,seed,o={}){const r=rnd(seed||19);x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<n;i++){const bx=r()*W,by=r()*H,ph=r()*TAU,v=8+r()*20,px=(bx+Math.sin(t*.4+ph)*40+t*v)%W,py=(by+Math.cos(t*.3+ph)*30-t*v*.4+H)%H,s=(o.tam||3)*(.4+r());
    x.globalAlpha=(o.al??.6)*(.4+.6*Math.abs(Math.sin(t*1.3+ph)));x.fillStyle="#FFE2A0";x.beginPath();x.arc(px,py,s,0,TAU);x.fill()}x.restore()}
/* luzDeTarde: feixes de sol quentes vindo do canto de cima (lado = 1 direita, -1 esquerda) */
function luzDeTarde(t,al,lado){lado=lado||1;x.save();x.globalCompositeOperation="lighter";const X0=lado>0?W+100:-100;
  for(let k=0;k<5;k++){const a=Math.PI/2+lado*(.45+k*.12)+Math.sin(t*.3+k)*.02,lg=.035+(k%2)*.02;x.globalAlpha=(al??.5)*(.10+.05*Math.sin(t*.8+k*1.7));
    const g=x.createRadialGradient(X0,-100,0,X0,-100,H*1.3);g.addColorStop(0,"#FFD08A");g.addColorStop(1,"rgba(255,208,138,0)");x.fillStyle=g;
    x.beginPath();x.moveTo(X0,-100);x.arc(X0,-100,H*1.4,a-lg,a+lg);x.closePath();x.fill()}x.restore()}
/* portaDeAco: porta de enrolar de loja descendo do topo até a fração u (0 = aberta, 1 = fechada). o = {cor} */
function portaDeAco(t,u,o={}){if(u<=0)return;const hh=H*cl(u,0,1),c=o.cor||"#9AA3AD",p=34;x.save();x.beginPath();x.rect(0,0,W,hh);x.clip();
  x.fillStyle=c;x.fillRect(0,0,W,hh);for(let Y=hh;Y>-p;Y-=p){const g=x.createLinearGradient(0,Y-p,0,Y);g.addColorStop(0,"rgba(255,255,255,.28)");g.addColorStop(.5,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.3)");x.fillStyle=g;x.fillRect(0,Y-p,W,p);x.fillStyle="rgba(0,0,0,.35)";x.fillRect(0,Y-2,W,2)}
  const sj=x.createLinearGradient(0,0,0,hh);sj.addColorStop(0,"rgba(60,40,20,0)");sj.addColorStop(1,"rgba(60,40,20,.22)");x.fillStyle=sj;x.fillRect(0,0,W,hh);
  x.fillStyle="#5d646c";x.fillRect(0,hh-26,W,26);x.fillStyle="#2b2f34";x.fillRect(W/2-70,hh-20,140,12);x.restore();
  x.save();const g=x.createLinearGradient(0,hh,0,hh+60);g.addColorStop(0,"rgba(0,0,0,.4)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,hh,W,60);x.restore()}
/* Shrikhand já está no kit; a feira combina com "Permanent Marker" (cartolina) e "Shrikhand" (letreiro). */

/* ===================== KIT: CÂMARA ESCURA (10/12/2026, 2ª leva) =====================
   Laboratório de revelação de fotos: luz vermelha, bandeja com líquido, papel que revela, varal e prendedor.
   Vitrine em modelos/amostra-revelacao.html. Tudo depende só de t. */
/* luzSegura: tinge de vermelho tudo que já foi desenhado (k 0..1; 0 = luz branca acesa) e acende a lâmpada em (X,Y). */
function luzSegura(t,k,o={}){if(k<=0)return;x.save();x.globalCompositeOperation="multiply";x.globalAlpha=cl(k,0,1);x.fillStyle=o.cor||"#ff3020";x.fillRect(0,0,W,H);x.restore();
  const X=o.X??W/2,Y=o.Y??-80,fl=.92+.08*Math.sin(t*7.3)*Math.sin(t*2.9);x.save();x.globalCompositeOperation="lighter";
  const g=x.createRadialGradient(X,Y,0,X,Y,o.R||1150);g.addColorStop(0,"rgba(255,50,25,"+(.38*k*fl)+")");g.addColorStop(.5,"rgba(160,10,5,"+(.12*k*fl)+")");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,W,H);x.restore()}
/* bandeja: bandeja de revelação vista de cima (X,Y = centro). o = {cor, liquido, gotas:[[x,y,t0],...] (anéis na água, coords da tela)} */
function bandeja(t,X,Y,w,h,o={}){x.save();x.shadowColor="rgba(0,0,0,.7)";x.shadowBlur=60;x.shadowOffsetY=30;rr(X-w/2,Y-h/2,w,h,46);x.fillStyle=o.cor||"#2a2d33";x.fill();x.shadowColor="transparent";
  const b=34;rr(X-w/2+b,Y-h/2+b,w-2*b,h-2*b,26);const g=x.createLinearGradient(0,Y-h/2,0,Y+h/2);g.addColorStop(0,o.liquido||"#8a8f80");g.addColorStop(1,"#5d6157");x.fillStyle=g;x.fill();x.save();x.clip();
  x.strokeStyle="rgba(255,255,255,.10)";x.lineWidth=3;for(let i=0;i<7;i++){const yy=Y-h/2+((i*137+t*22)%h);x.beginPath();for(let px=X-w/2;px<=X+w/2;px+=20){const py=yy+Math.sin(px*.012+t*1.4+i)*7;px===X-w/2?x.moveTo(px,py):x.lineTo(px,py)}x.stroke()}
  for(const [gx,gy,g0] of (o.gotas||[])){const u=t-g0;if(u<0||u>1.6)continue;for(let k=0;k<3;k++){const r=(u-k*.18)*260;if(r<=0)continue;x.globalAlpha=cl(1-u/1.6,0,1)*.5;x.strokeStyle="#fff";x.lineWidth=4-k;x.beginPath();x.ellipse(gx,gy,r,r*.55,0,0,TAU);x.stroke()}}
  x.restore();x.lineWidth=6;x.strokeStyle="rgba(255,255,255,.12)";rr(X-w/2+6,Y-h/2+6,w-12,h-12,42);x.stroke();x.restore()}
/* fotoRevela: papel fotográfico com margem branca; fn(iw,ih) desenha a imagem centrada em (0,0); u 0..1 = revelação
   (branco → cinza fraco → imagem inteira, do centro para as bordas). o = {rot, margem, legenda:[texto,tam,{...}], molhado (0..1 brilho), s} */
function fotoRevela(X,Y,w,h,u,fn,o={}){const m=o.margem??w*.06,iw=w-2*m,ih=h-2*m-(o.legenda?h*.13:0);x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);if(o.s)x.scale(o.s,o.s);
  x.shadowColor="rgba(0,0,0,.55)";x.shadowBlur=40;x.shadowOffsetY=16;x.fillStyle=o.papel||"#f4f1ea";x.fillRect(-w/2,-h/2,w,h);x.shadowColor="transparent";
  const cy=-h/2+m+ih/2;x.save();x.beginPath();x.rect(-iw/2,cy-ih/2,iw,ih);x.clip();x.translate(0,cy);const d=cl(u,0,1);
  if(d>0){x.globalAlpha=cl(d*1.6,0,1);fn(iw,ih);x.globalAlpha=1}
  const r=Math.hypot(iw,ih)/2,g=x.createRadialGradient(0,0,r*Math.max(0,d*1.4-.4),0,0,r*Math.max(.05,d*1.4+.1));
  g.addColorStop(0,"rgba(244,241,234,"+Math.pow(1-d,1.4)*.9+")");g.addColorStop(1,"rgba(244,241,234,"+Math.min(1,(1-d)*1.3)+")");x.fillStyle=g;x.fillRect(-iw/2,-ih/2,iw,ih);x.restore();
  if(o.legenda){const [s,tam,oo]=o.legenda;T(s,0,h/2-m*.55-h*.065,tam,Object.assign({c:"#2b2522",sh:false},oo||{}))}
  if(o.molhado){x.save();x.globalCompositeOperation="lighter";x.globalAlpha=o.molhado*.5;const gl=x.createLinearGradient(-w/2,-h/2,w/2,h/2);gl.addColorStop(.35,"rgba(255,255,255,0)");gl.addColorStop(.5,"rgba(255,255,255,.55)");gl.addColorStop(.62,"rgba(255,255,255,0)");x.fillStyle=gl;x.fillRect(-w/2,-h/2,w,h);x.restore()}
  x.restore()}
/* varal: fio entre (X0,Y0) e (X1,Y1) com barriga "cai" px; devolve f(X) = altura do fio nesse X (para pendurar fotos) */
function varal(X0,Y0,X1,Y1,cai,o={}){const f=X=>{const u=cl((X-X0)/(X1-X0),0,1);return Y0+(Y1-Y0)*u+cai*4*u*(1-u)};x.save();x.strokeStyle=o.cor||"#d9d2c3";x.lineWidth=o.larg||4;x.shadowColor="rgba(0,0,0,.5)";x.shadowBlur=8;x.shadowOffsetY=6;
  x.beginPath();for(let X=X0;X<=X1;X+=12)X===X0?x.moveTo(X,f(X)):x.lineTo(X,f(X));x.stroke();x.restore();return f}
/* prendedor: pregador de madeira com mola (X,Y = onde morde o fio) */
function prendedor(X,Y,o={}){const s=o.s||1;x.save();x.translate(X,Y);x.rotate(o.rot||0);x.scale(s,s);x.shadowColor="rgba(0,0,0,.45)";x.shadowBlur=10;x.shadowOffsetY=5;
  x.fillStyle=o.cor||"#c9a171";rr(-15,-34,13,100,4);x.fill();rr(2,-34,13,100,4);x.fill();x.shadowColor="transparent";x.fillStyle="rgba(0,0,0,.18)";x.fillRect(-2,-34,4,100);
  x.strokeStyle="#9aa0a6";x.lineWidth=4;x.beginPath();x.arc(0,8,11,0,TAU);x.stroke();x.restore()}
/* pingo: gota caindo de (X,Y0) a (X,Y1) entre t0 e t0+dur; devolve true quando já bateu */
function pingo(t,t0,X,Y0,Y1,o={}){const u=(t-t0)/(o.dur||.5);if(u<0)return false;if(u>=1)return true;const Y=Y0+(Y1-Y0)*u*u,r=o.r||12;x.save();x.fillStyle=o.cor||"rgba(220,235,255,.85)";
  x.beginPath();x.moveTo(X,Y-r*2.2);x.quadraticCurveTo(X+r,Y-r*.4,X+r,Y);x.arc(X,Y,r,0,Math.PI);x.quadraticCurveTo(X-r,Y-r*.4,X,Y-r*2.2);x.fill();x.restore();return false}

/* ===================== KIT: VERÃO DERRETENDO (10/12/2026, 2ª leva) =====================
   Calor de 40 graus: sol estourado, miragem, picolé de gelo com a capa dentro que derrete, poça, celular genérico,
   aviso de notificação do Veredito e a transição "derreteEntre". Vitrine em modelos/amostra-revelacao.html (t ≥ 6). */
/* ceuQuente: céu de calor (gradiente) + sol enorme com coroa girando. o = {topo, fundo, X, Y, R} */
function ceuQuente(t,o={}){const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,o.topo||"#FF5A36");g.addColorStop(.55,o.meio||"#FF9A3C");g.addColorStop(1,o.fundo||"#FFD86B");x.fillStyle=g;x.fillRect(0,0,W,H);
  const X=o.X??W*.72,Y=o.Y??330,R=o.R??170;x.save();x.globalCompositeOperation="lighter";const h=x.createRadialGradient(X,Y,R*.6,X,Y,R*4.2);h.addColorStop(0,"rgba(255,250,200,.85)");h.addColorStop(1,"rgba(255,200,80,0)");x.fillStyle=h;x.fillRect(0,0,W,H);
  x.translate(X,Y);x.rotate(t*.25);x.fillStyle="rgba(255,248,210,.28)";for(let k=0;k<16;k++){x.rotate(TAU/16);x.beginPath();x.moveTo(R*1.15,-18);x.lineTo(R*2.3+Math.sin(t*3+k)*30,0);x.lineTo(R*1.15,18);x.fill()}x.restore();
  x.save();x.fillStyle="#FFF6CF";x.shadowColor="#fff3b0";x.shadowBlur=80;x.beginPath();x.arc(X,Y,R,0,TAU);x.fill();x.restore()}
/* miragem: o ar tremendo de calor na faixa y0..y1 (distorce o que já foi desenhado) */
function miragem(t,y0,y1,amp){amp=amp??8;for(let y=y0;y<y1;y+=6){const k=(y-y0)/(y1-y0),dx=Math.sin(y*.05+t*9)*amp*k+Math.sin(y*.013-t*4)*amp*.5*k;x.drawImage(cv,0,y,W,6,dx,y,W,6)}}
/* picole: picolé de gelo com a capa (appid) congelada dentro. X = centro, Y = base do gelo (onde entra o palito).
   u 0..1 = quanto já derreteu (o topo baixa e a capa achata junto, a base escorre). o = {gelo:"rgba(...)", seed, palito} */
function picole(t,X,Y,w,id,u,o={}){const h=w*1.5,r=rnd(o.seed||5),m=cl(u,0,1),top=Y-h+h*.3*m;x.save();
  if(o.palito!==false){x.fillStyle="#E8C590";x.shadowColor="rgba(0,0,0,.25)";x.shadowBlur=12;rr(X-w*.09,Y-40,w*.18,w*.62,w*.09);x.fill();x.shadowColor="transparent"}
  const path=()=>{x.beginPath();x.moveTo(X-w/2,Y-10);x.lineTo(X-w/2,top+w*.45);x.arc(X,top+w*.45,w/2,Math.PI,0);x.lineTo(X+w/2,Y-10);const n=7;
    for(let i=n;i>=0;i--){const px=X-w/2+w*i/n,ext=(i%2?1:.4)*(20+70*m)*(.6+.6*r())+Math.sin(t*2+i)*4*m;x.quadraticCurveTo(px+w/n*.5,Y-10+ext*1.15,px,Y-10+(i%2?4:ext*.2))}x.closePath()};
  x.save();path();x.shadowColor="rgba(0,60,90,.45)";x.shadowBlur=40;x.shadowOffsetY=20;x.fillStyle="#bfefff";x.fill();x.shadowColor="transparent";x.clip();
  const im=capa(id);if(im.complete&&im.naturalWidth){const iw=w*.84,y0=top+w*.07,ih=(Y-12)-y0;x.globalAlpha=1;x.drawImage(im,X-iw/2,y0,iw,ih)}
  x.globalAlpha=1;x.fillStyle=o.gelo||"rgba(170,235,255,.30)";x.fillRect(X-w,Y-h-20,w*2,h+200);
  const gl=x.createLinearGradient(X-w/2,0,X+w/2,0);gl.addColorStop(0,"rgba(255,255,255,.55)");gl.addColorStop(.18,"rgba(255,255,255,.05)");gl.addColorStop(.8,"rgba(255,255,255,0)");gl.addColorStop(1,"rgba(255,255,255,.4)");x.fillStyle=gl;x.fillRect(X-w/2,Y-h-20,w,h+200);
  x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=3;for(let i=0;i<5;i++){const a=r()*w-w/2,b=top+w*.3+r()*h*.6;x.beginPath();x.moveTo(X+a,b);x.lineTo(X+a+20+r()*40,b+30+r()*50);x.stroke()}
  x.restore();x.save();path();x.lineWidth=6;x.strokeStyle="rgba(255,255,255,.75)";x.stroke();x.restore();x.restore()}
/* poca: poça d'água azul-clara no chão, crescendo com u (0..1). Desenhe antes do picolé. */
function poca(t,X,Y,R,u,o={}){if(u<=0)return;const k=eo(u);x.save();x.fillStyle=o.cor||"rgba(150,225,255,.75)";x.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,rr2=R*k*(1+.12*Math.sin(a*3+1)+.06*Math.sin(a*7+t));const px=X+Math.cos(a)*rr2,py=Y+Math.sin(a)*rr2*.28;i?x.lineTo(px,py):x.moveTo(px,py)}x.fill();
  x.globalCompositeOperation="lighter";x.globalAlpha=.5;x.strokeStyle="#fff";x.lineWidth=3;x.beginPath();x.ellipse(X-R*k*.2,Y-R*k*.05,R*k*.45,R*k*.08,0,Math.PI*1.1,Math.PI*1.8);x.stroke();x.restore()}
/* celular: aparelho genérico (sem marca), tela desenhada por fn(sw,sh) com origem no canto de cima da tela. o = {rot, vibra (0..1), cor, tela} */
function celular(t,X,Y,w,fn,o={}){const h=w*2.05,v=(o.vibra||0)*Math.sin(t*95)*7;x.save();x.translate(X+v,Y);x.rotate((o.rot||0)+(o.vibra||0)*Math.sin(t*80)*.01);
  x.shadowColor="rgba(0,0,0,.45)";x.shadowBlur=50;x.shadowOffsetY=25;rr(-w/2,-h/2,w,h,w*.13);x.fillStyle=o.cor||"#1b1e24";x.fill();x.shadowColor="transparent";
  const b=w*.045;rr(-w/2+b,-h/2+b,w-2*b,h-2*b,w*.1);x.fillStyle=o.tela||"#0e1630";x.fill();x.save();x.clip();x.translate(-w/2+b,-h/2+b);fn(w-2*b,h-2*b);x.restore();
  x.fillStyle="#05070a";rr(-w*.12,-h/2+b+14,w*.24,22,11);x.fill();x.restore()}
/* aviso: cartão de notificação do Veredito (desenho próprio). X,Y = centro; o = {app, titulo, texto, hora, tamT, tam, ic, tamApp, cor, al, s}; a altura sai sozinha e é devolvida */
function aviso(X,Y,w,o={}){const tT=o.tamT||w*.085,tx=o.tam||w*.052,ic=o.ic||w*.1,pad=w*.05,h=o.h||pad*2+ic+tT*1.15+(o.texto?tx*1.5:0);x.save();x.translate(X,Y);if(o.s)x.scale(o.s,o.s);if(o.al!=null)x.globalAlpha=o.al;
  x.shadowColor="rgba(0,0,0,.35)";x.shadowBlur=30;x.shadowOffsetY=12;rr(-w/2,-h/2,w,h,Math.min(60,h*.18));x.fillStyle=o.fundo||"rgba(255,255,255,.96)";x.fill();x.shadowColor="transparent";
  const ix=-w/2+pad,iy=-h/2+pad;rr(ix,iy,ic,ic,ic*.25);x.fillStyle=o.cor||"#7C5CFF";x.fill();T("V",ix+ic/2,iy+ic/2+2,ic*.7,{c:"#fff",sh:false,w:900});
  T(o.app||"VEREDITO",ix+ic+pad*.6,iy+ic/2,o.tamApp||ic*.5,{a:"left",c:"#6b6f7a",sh:false,w:700,f:o.fApp||"I"});if(o.hora)T(o.hora,w/2-pad,iy+ic/2,ic*.4,{a:"right",c:"#9a9ea8",sh:false,w:500,f:"I"});
  const yT=iy+ic+tT*.75;if(o.titulo)T(o.titulo,ix,yT,tT,{a:"left",c:"#14161c",sh:false,w:800,f:o.f||"I"});if(o.texto)T(o.texto,ix,yT+tT*.45+tx*.85,tx,{a:"left",c:"#3a3e48",sh:false,w:500,f:o.f||"I"});x.restore();return h}
/* derreteEntre: transição em que a cena A escorre para baixo em colunas com ponta de gota, revelando a cena B */
function derreteEntre(t,t0,dur,cenaA,cenaB,seed){const u=prog(t,t0,dur);if(t<t0){cenaA(t);return}if(u>=1){cenaB(t);return}
  cenaA(t);_bA.getContext("2d").drawImage(cv,0,0);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);cenaB(t);
  const n=18,cw=W/n,r=rnd(seed||7);x.save();for(let i=0;i<n;i++){const atraso=r()*.35,k=EZ.entra(cl((u-atraso)/(1-.35),0,1)),dy=k*H*1.15;
    x.save();x.beginPath();x.rect(i*cw-1,dy,cw+2,H-cw/2);x.arc(i*cw+cw/2,dy+H-cw/2,cw/2+1,0,Math.PI);x.clip();x.drawImage(_bA,i*cw-1,0,cw+2,H,i*cw-1,dy,cw+2,H);x.restore();
}x.restore()}
/* termometro: termômetro de rua com a coluna subindo até "u" (0..1). X,Y = centro do bulbo */
function termometro(X,Y,h,u,o={}){x.save();x.shadowColor="rgba(0,0,0,.3)";x.shadowBlur=20;rr(X-26,Y-h,52,h,26);x.fillStyle="rgba(255,255,255,.92)";x.fill();x.beginPath();x.arc(X,Y,48,0,TAU);x.fill();x.shadowColor="transparent";
  x.fillStyle=o.cor||"#E5243B";x.beginPath();x.arc(X,Y,34,0,TAU);x.fill();const hh=(h-40)*cl(u,0,1);rr(X-12,Y-hh-10,24,hh+20,12);x.fill();
  x.strokeStyle="rgba(0,0,0,.35)";x.lineWidth=3;for(let i=1;i<10;i++){const yy=Y-40-(h-60)*i/10;x.beginPath();x.moveTo(X+18,yy);x.lineTo(X+26,yy);x.stroke()}x.restore()}
/* aguaPorCima: a camada de líquido POR CIMA do que está mergulhado na bandeja (desenhe bandeja → foto → aguaPorCima).
   Mesmos X,Y,w,h da bandeja; o = {gotas:[[x,y,t0],...], al} */
function aguaPorCima(t,X,Y,w,h,o={}){const b=34;x.save();rr(X-w/2+b,Y-h/2+b,w-2*b,h-2*b,26);x.clip();x.fillStyle="rgba(120,128,112,"+(o.al??.16)+")";x.fillRect(X-w/2,Y-h/2,w,h);
  x.globalCompositeOperation="lighter";x.strokeStyle="rgba(255,255,255,.09)";x.lineWidth=3;for(let i=0;i<6;i++){const yy=Y-h/2+((i*173+t*30)%h);x.beginPath();for(let px=X-w/2;px<=X+w/2;px+=20){const py=yy+Math.sin(px*.01+t*1.7+i*2)*9;px===X-w/2?x.moveTo(px,py):x.lineTo(px,py)}x.stroke()}
  for(const [gx,gy,g0] of (o.gotas||[])){const u=t-g0;if(u<0||u>1.6)continue;for(let k=0;k<3;k++){const r=(u-k*.16)*300;if(r<=0)continue;x.globalAlpha=cl(1-u/1.6,0,1)*.55;x.strokeStyle="#fff";x.lineWidth=5-k;x.beginPath();x.ellipse(gx,gy,r,r*.6,0,0,TAU);x.stroke()}}
  x.restore()}

/* ===================== MASCOTE — o quadradinho azul do Veredito =====================
   mascote(t,{X,Y,s,pose,...}) desenha com o centro do CORPO em X,Y. s=1 → corpo de 300 px; os pés ficam ~Y+375·s.
   Poses prontas (MASC_POSES): parado, acena, aponta, comemora, pensa, surpreso, triste, joinha, bravo, sentado, corre, danca, dorme, timido, paz.
   Qualquer campo da pose pode ser sobrescrito no objeto:
     bE / bD = braço esquerdo / direito da tela: {a1,a2,mao}. Ângulos medidos a partir de "para baixo", positivo = para fora do corpo
               (π/2 = horizontal, π = para cima, negativo = cruza para dentro). a1 = ombro→cotovelo, a2 = cotovelo→mão.
     mao     : punho | aberta | aponta | joinha | paz        (a luva sempre sai do pulso, na direção do antebraço)
     pernas  : parado | abertas | corre | pulo | sentado
     olhos   : normal | feliz | sono | surpreso | triste | bravo | pensa | estrela | piscadela
     boca    : sorriso | aberta | o | triste | reta | dentes
     olhar:[dx,dy] (pupilas), inclina (rad), pulo (px p/ cima), estica (1 = normal; >1 estica, <1 achata), vira:-1 (espelha),
     piscar:false (desliga a piscada automática), sombra:false.
   mascoteMix(t,poseA,poseB,u,o) — passa de uma pose para outra. u pode ser número ou {corpo,bracos,rosto} para cada camada
   chegar num tempo diferente (ex.: corpo com EZ.sai, braços com back() um pouco depois = movimento em camadas, não robótico). */
const MASC={c1:"#6aa0ff",c2:"#2e6bf0",c3:"#173fa8",braco:"#2457d8",luva:"#ffffff",punho:"#d9dfec",linha:"#8d9ab8",tinta:"#0f1630",rubor:"rgba(255,120,150,.6)"};
const MASC_POSES={
  parado:t=>({bE:{a1:.28,a2:.12,mao:"punho"},bD:{a1:.28,a2:.12,mao:"punho"},pernas:"parado",olhos:"normal",boca:"sorriso"}),
  acena:t=>({bE:{a1:.28,a2:.12,mao:"punho"},bD:{a1:2.2,a2:2.75+Math.sin(t*9)*.42,mao:"aberta"},pernas:"parado",olhos:"feliz",boca:"aberta",inclina:Math.sin(t*9)*.025}),
  aponta:t=>({bE:{a1:.3,a2:.15,mao:"punho"},bD:{a1:1.45,a2:1.55,mao:"aponta"},pernas:"parado",olhos:"normal",boca:"sorriso",olhar:[10,0],inclina:.04}),
  comemora:t=>{const k=Math.abs(Math.sin(t*6));return {bE:{a1:2.45,a2:2.85,mao:"punho"},bD:{a1:2.45,a2:2.85,mao:"punho"},pernas:k>.35?"pulo":"parado",olhos:"feliz",boca:"aberta",pulo:k*120,estica:1+k*.06}},
  pensa:t=>({bE:{a1:.25,a2:-.55,mao:"punho"},bD:{a1:.32,a2:-2.45,mao:"punho"},pernas:"parado",olhos:"pensa",boca:"reta",olhar:[9,-10],inclina:-.05}),
  surpreso:t=>({bE:{a1:1.25,a2:2.55,mao:"aberta"},bD:{a1:1.25,a2:2.55,mao:"aberta"},pernas:"abertas",olhos:"surpreso",boca:"o",estica:1.05,pulo:20}),
  triste:t=>({bE:{a1:.12,a2:.02,mao:"punho"},bD:{a1:.12,a2:.02,mao:"punho"},pernas:"parado",olhos:"triste",boca:"triste",inclina:.06,estica:.95,olhar:[0,8]}),
  joinha:t=>({bE:{a1:.28,a2:.12,mao:"punho"},bD:{a1:.85,a2:1.75,mao:"joinha"},pernas:"parado",olhos:"piscadela",boca:"dentes"}),
  bravo:t=>({bE:{a1:.95,a2:-.75,mao:"punho"},bD:{a1:.95,a2:-.75,mao:"punho"},pernas:"abertas",olhos:"bravo",boca:"reta",estica:1.03}),
  sentado:t=>({bE:{a1:.55,a2:-.35,mao:"punho"},bD:{a1:.55,a2:-.35,mao:"punho"},pernas:"sentado",olhos:"feliz",boca:"sorriso"}),
  corre:t=>{const p=t*11,b=Math.abs(Math.sin(p));return {bE:{a1:Math.sin(p)*.7+.2,a2:Math.sin(p)*.7+1.4,mao:"punho"},bD:{a1:-Math.sin(p)*.7+.2,a2:-Math.sin(p)*.7+1.4,mao:"punho"},pernas:"corre",fase:p,olhos:"normal",boca:"aberta",inclina:.08,pulo:b*28,olhar:[10,0]}},
  danca:t=>{const p=t*7,s=Math.sin(p);return {bE:{a1:1.6+s*.6,a2:2.4+s*.6,mao:"paz"},bD:{a1:1.6-s*.6,a2:2.4-s*.6,mao:"paz"},pernas:Math.cos(p)>0?"abertas":"parado",olhos:"feliz",boca:"aberta",inclina:s*.09,pulo:Math.abs(Math.cos(p))*30}},
  dorme:t=>({bE:{a1:.1,a2:0,mao:"aberta"},bD:{a1:.1,a2:0,mao:"aberta"},pernas:"sentado",olhos:"sono",boca:"o",inclina:.12+Math.sin(t*1.6)*.02,estica:1+Math.sin(t*1.6)*.02,piscar:false}),
  timido:t=>({bE:{a1:.25,a2:-1.05,mao:"punho"},bD:{a1:.25,a2:-1.05,mao:"punho"},pernas:"parado",olhos:"feliz",boca:"sorriso",inclina:-.08,estica:.97,rubor:1.6}),
  paz:t=>({bE:{a1:.28,a2:.12,mao:"punho"},bD:{a1:2.0,a2:2.9,mao:"paz"},pernas:"parado",olhos:"piscadela",boca:"aberta"})
};
function _mPose(t,p){return typeof p==="string"?MASC_POSES[p](t):typeof p==="function"?p(t):p||{}}
function _mLimb(a,c,b,wd,cor){x.strokeStyle=cor;x.lineWidth=wd;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo(c[0],c[1],b[0],b[1]);x.stroke()}
function _mEl(cx,cy,rx,ry,r){x.beginPath();x.ellipse(cx,cy,rx,ry,r||0,0,TAU);x.fill();x.stroke()}
/* luva: no espaço local o eixo +x aponta do pulso para os dedos; o polegar fica do lado +y (espelhado por lado) */
function luva(X,Y,ang,mao,lado,s){x.save();x.translate(X,Y);x.rotate(ang);x.scale(s||1,(s||1)*(lado||1));x.fillStyle=MASC.luva;x.strokeStyle=MASC.linha;x.lineWidth=3.2;x.lineJoin="round";
  const nos=ys=>{for(const y of ys)_mEl(52,y,11,10)};
  const polegarDentro=()=>_mEl(36,17,15,9,-.35);
  if(mao==="aberta"){for(const [a,l] of [[-.5,1],[-.17,1.08],[.15,1.05],[.45,.92]]){const cx=30+Math.cos(a)*30*l,cy=Math.sin(a)*30*l-2;_mEl(cx,cy,15*l,8.5,a)}_mEl(26,26,15,8.5,1.05);_mEl(28,0,24,23)}
  else if(mao==="aponta"){_mEl(68,-9,24,8.5);nos([4,15]);_mEl(30,0,25,23);polegarDentro()}
  else if(mao==="paz"){_mEl(62,-17,22,8,-.32);_mEl(64,1,22,8,.05);nos([14]);_mEl(30,0,25,23);polegarDentro()}
  else if(mao==="joinha"){nos([-14,-2,10]);_mEl(31,0,26,24);_mEl(30,-30,9,17,.12);x.strokeStyle="rgba(141,154,184,.7)";x.lineWidth=2.5;for(const y of [-6,6]){x.beginPath();x.moveTo(44,y);x.lineTo(56,y);x.stroke()}}
  else{nos([-14,-2,10]);_mEl(31,0,26,24);x.strokeStyle="rgba(141,154,184,.7)";x.lineWidth=2.5;for(const y of [-8,4]){x.beginPath();x.moveTo(46,y);x.lineTo(58,y);x.stroke()}x.strokeStyle=MASC.linha;x.lineWidth=3.2;polegarDentro()}
  // punho (a bainha da luva) — sempre no pulso, entre o braço e a palma
  x.fillStyle=MASC.punho;x.beginPath();x.moveTo(-2,-19);x.lineTo(12,-23);x.quadraticCurveTo(17,0,12,23);x.lineTo(-2,19);x.quadraticCurveTo(-5,0,-2,-19);x.fill();x.stroke();
  x.restore()}
function _mBraco(d,sx,sy,b){const L1=105,L2=98,dir=a=>[d*Math.sin(a),Math.cos(a)];const u=dir(b.a1),E=[sx+u[0]*L1,sy+u[1]*L1],v=dir(b.a2),Hd=[E[0]+v[0]*L2,E[1]+v[1]*L2];
  const C=[2*E[0]-(sx+Hd[0])/2,2*E[1]-(sy+Hd[1])/2];_mLimb([sx,sy],C,Hd,42,MASC.braco);
  let tx=Hd[0]-C[0],ty=Hd[1]-C[1];if(Math.hypot(tx,ty)<1){tx=v[0];ty=v[1]}luva(Hd[0]-tx/Math.hypot(tx,ty)*4,Hd[1]-ty/Math.hypot(tx,ty)*4,Math.atan2(ty,tx),b.mao||"punho",d,1.3)}
function _mTenis(px,py,flip){x.save();x.translate(px,py);if(flip)x.scale(-1,1);x.fillStyle="#f4f4f6";x.strokeStyle="#59607a";x.lineWidth=3;x.beginPath();x.moveTo(-40,10);x.bezierCurveTo(-42,-30,10,-34,46,-6);x.bezierCurveTo(58,4,56,20,40,22);x.lineTo(-38,22);x.closePath();x.fill();x.stroke();
  x.fillStyle="#ff4d5e";x.beginPath();x.moveTo(-30,-8);x.bezierCurveTo(-10,-22,10,-20,24,-10);x.lineTo(14,0);x.bezierCurveTo(4,-8,-14,-8,-26,2);x.closePath();x.fill();x.fillStyle="#d8dbe6";x.fillRect(-40,16,96,8);x.restore()}
function _mPernas(o){const m=o.pernas||"parado";
  const perna=(d,cor)=>{const hx=d*62,hy=140;let kx=d*68,ky=250,fx=d*72,fy=330;
    if(m==="abertas"){kx=d*100;fx=d*128;fy=325}
    else if(m==="pulo"){kx=d*105;ky=215;fx=d*80;fy=280}
    else if(m==="sentado"){kx=d*118;ky=190;fx=d*112;fy=255}
    else if(m==="corre"){const p=(o.fase||0)+(d>0?Math.PI:0),sw=Math.sin(p),lift=Math.max(0,Math.cos(p));fx=d*55+sw*62;fy=330-lift*62;kx=d*60+sw*40+12;ky=245-lift*30}
    _mLimb([hx,hy],[2*kx-(hx+fx)/2,2*ky-(hy+fy)/2],[fx,fy],58,cor);_mTenis(fx+d*24,fy+22,d<0)};
  perna(-1,MASC.c3);perna(1,MASC.braco)}
function _mOlho(tipo,cx,cy,o,lado,pisca){x.strokeStyle=MASC.tinta;x.fillStyle=MASC.tinta;x.lineCap="round";const [dx,dy]=o.olhar||[0,0];
  const arco=()=>{x.lineWidth=9;x.beginPath();x.arc(cx,cy+6,22,1.15*Math.PI,1.85*Math.PI);x.stroke()};
  const oval=(rx,ry)=>{if(pisca){x.lineWidth=9;x.beginPath();x.moveTo(cx-18,cy+2);x.quadraticCurveTo(cx,cy+10,cx+18,cy+2);x.stroke();return}
    x.beginPath();x.ellipse(cx+dx*.6,cy+dy*.6,rx,ry,0,0,TAU);x.fill();x.fillStyle="#fff";x.beginPath();x.arc(cx+dx*.6+6,cy+dy*.6-10,7,0,TAU);x.fill();x.fillStyle=MASC.tinta};
  const sob=(a,b)=>{x.lineWidth=8;x.beginPath();x.moveTo(cx-22*lado,cy-44+a);x.lineTo(cx+20*lado,cy-44+b);x.stroke()};
  if(tipo==="feliz"||(tipo==="piscadela"&&lado>0))arco();
  else if(tipo==="sono"){x.lineWidth=9;x.beginPath();x.moveTo(cx-20,cy);x.lineTo(cx+22,cy);x.stroke()}
  else if(tipo==="surpreso"){if(pisca){oval(0,0);return}x.fillStyle="#fff";x.lineWidth=5;x.beginPath();x.arc(cx,cy-4,27,0,TAU);x.fill();x.stroke();x.fillStyle=MASC.tinta;x.beginPath();x.arc(cx+dx*.5,cy-4+dy*.5,12,0,TAU);x.fill();x.fillStyle="#fff";x.beginPath();x.arc(cx+dx*.5+4,cy-9+dy*.5,4,0,TAU);x.fill()}
  else if(tipo==="estrela"){x.fillStyle="#FFD23F";x.lineWidth=4;x.beginPath();for(let i=0;i<10;i++){const r=i%2?11:27,a=-Math.PI/2+i*Math.PI/5;x.lineTo(cx+Math.cos(a)*r,cy-4+Math.sin(a)*r)}x.closePath();x.fill();x.stroke()}
  else{oval(17,24);if(tipo==="triste")sob(-12,6);else if(tipo==="bravo")sob(8,-8)}}
function _mBoca(tipo,ab){const cx=14,cy=10;x.strokeStyle=MASC.tinta;x.fillStyle=MASC.tinta;x.lineCap="round";x.lineWidth=7;
  if(tipo==="fala"){const h=6+34*ab,w=26+10*(1-ab);x.beginPath();x.ellipse(cx,cy+6,w,h/2+2,0,0,TAU);x.fill();if(ab>.45){x.fillStyle="#ff6b8a";x.beginPath();x.ellipse(cx,cy+6+h*.22,w*.5,h*.18,0,0,TAU);x.fill()}}
  else if(tipo==="aberta"){x.beginPath();x.moveTo(cx-28,cy-8);x.quadraticCurveTo(cx,cy+50,cx+28,cy-8);x.closePath();x.fill();x.fillStyle="#ff6b8a";x.beginPath();x.ellipse(cx,cy+16,12,7,0,0,TAU);x.fill()}
  else if(tipo==="o"){x.beginPath();x.ellipse(cx,cy+8,11,15,0,0,TAU);x.fill()}
  else if(tipo==="triste"){x.beginPath();x.arc(cx,cy+28,20,1.2*Math.PI,1.8*Math.PI);x.stroke()}
  else if(tipo==="reta"){x.beginPath();x.moveTo(cx-16,cy+8);x.lineTo(cx+16,cy+8);x.stroke()}
  else if(tipo==="dentes"){x.beginPath();x.moveTo(cx-34,cy-6);x.quadraticCurveTo(cx,cy+48,cx+34,cy-6);x.closePath();x.fill();x.fillStyle="#fff";x.beginPath();x.moveTo(cx-30,cy-4);x.lineTo(cx+30,cy-4);x.lineTo(cx+26,cy+6);x.lineTo(cx-26,cy+6);x.closePath();x.fill()}
  else{x.beginPath();x.arc(cx,cy-8,20,.15*Math.PI,.85*Math.PI);x.stroke()}}
function mascote(t,o={}){const p=Object.assign({},_mPose(t,o.pose||"parado"),o);delete p.pose;const s=o.s||1,X=o.X??W/2,Y=o.Y??H/2,pulo=p.pulo||0;
  x.save();
  if(p.sombra!==false){x.fillStyle="rgba(0,0,0,"+(.28*Math.max(.35,1-pulo/260))+")";x.beginPath();x.ellipse(X,Y+(p.pernas==="sentado"?290:378)*s,(150-pulo*.25)*s,24*s,0,0,TAU);x.fill()}
  x.translate(X,Y-pulo*s);x.scale(s*(p.vira||1),s);x.rotate(p.inclina||0);
  const sq=(p.estica||1)*(1+.012*Math.sin(t*2.4));
  _mPernas(p);
  // corpo
  x.save();x.translate(0,150);x.scale(1/Math.sqrt(sq),sq);x.translate(0,-150);
  const S=300,g=x.createLinearGradient(-S/2,-S/2,S/2,S/2);g.addColorStop(0,MASC.c1);g.addColorStop(.45,MASC.c2);g.addColorStop(1,MASC.c3);
  x.fillStyle=g;x.beginPath();x.roundRect(-S/2,-S/2,S,S*1.02,86);x.fill();
  x.strokeStyle="rgba(190,220,255,.5)";x.lineWidth=5;x.beginPath();x.roundRect(-S/2+6,-S/2+6,S-12,S*1.02-12,80);x.stroke();
  x.fillStyle="rgba(255,255,255,.28)";x.beginPath();x.ellipse(-64,-110,64,20,-.25,0,TAU);x.fill();
  const pisca=p.piscar!==false&&((t+(o.seed||0)*.7)%3.4)<.12;
  _mOlho(p.olhos||"normal",-44,-30,p,-1,pisca);_mOlho(p.olhos||"normal",70,-30,p,1,pisca);
  x.fillStyle=MASC.rubor;const rb=p.rubor||1;x.beginPath();x.ellipse(-92,10,24*rb,12*Math.sqrt(rb),0,0,TAU);x.fill();x.beginPath();x.ellipse(112,10,24*rb,12*Math.sqrt(rb),0,0,TAU);x.fill();
  _mBoca(...(()=>{const ab=p.fala!==false&&window.FALA?bocaFala(t):0;return ab>.06?["fala",ab]:[p.boca||"sorriso"]})());
  x.strokeStyle="#ffffff";x.lineWidth=22;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(-56,80);x.lineTo(-14,116);x.lineTo(66,44);x.stroke();
  x.restore();
  // braços por cima do corpo (os ombros saem da lateral)
  _mBraco(-1,-138,-6,p.bE||{a1:.28,a2:.12});_mBraco(1,138,-6,p.bD||{a1:.28,a2:.12});
  x.restore()}
function mascotePoseMix(t,A,B,u){const a=_mPose(t,A),b=_mPose(t,B),uc=typeof u==="object"?(u.corpo??0):u,ub=typeof u==="object"?(u.bracos??uc):u,ur=typeof u==="object"?(u.rosto??uc):u;
  const L=(p,q,k)=>(p??0)+((q??0)-(p??0))*k,br=(p,q)=>({a1:L(p&&p.a1,q&&q.a1,ub),a2:L(p&&p.a2,q&&q.a2,ub),mao:(ub<.5?p:q)?.mao||"punho"});
  return {bE:br(a.bE,b.bE),bD:br(a.bD,b.bD),pernas:(uc<.5?a:b).pernas,fase:L(a.fase,b.fase,uc),inclina:L(a.inclina,b.inclina,uc),pulo:L(a.pulo,b.pulo,uc),estica:L(a.estica??1,b.estica??1,uc),
    olhos:(ur<.5?a:b).olhos,boca:(ur<.5?a:b).boca,olhar:[L((a.olhar||[0,0])[0],(b.olhar||[0,0])[0],ur),L((a.olhar||[0,0])[1],(b.olhar||[0,0])[1],ur)],rubor:L(a.rubor??1,b.rubor??1,ur),piscar:(ur<.5?a:b).piscar}}
function mascoteMix(t,A,B,u,o={}){const r=mascotePoseMix(t,A,B,u);mascote(t,Object.assign({},o,r,{pose:r}))}
/* rostoMascote(ctx,t,p): só o rosto + o check (fundo transparente) num canvas 300x306 — usado como textura do mascote 3D */
function rostoMascote(ctx,t,p){emOutroCanvas(ctx,()=>{x.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);x.save();x.scale(ctx.canvas.width/300,ctx.canvas.height/306);x.translate(150,153);
  const pisca=p.piscar!==false&&((t+(p.seed||0)*.7)%3.4)<.12;_mOlho(p.olhos||"normal",-44,-30,p,-1,pisca);_mOlho(p.olhos||"normal",70,-30,p,1,pisca);
  x.fillStyle=MASC.rubor;const rb=p.rubor||1;x.beginPath();x.ellipse(-92,10,24*rb,12*Math.sqrt(rb),0,0,TAU);x.fill();x.beginPath();x.ellipse(112,10,24*rb,12*Math.sqrt(rb),0,0,TAU);x.fill();
  _mBoca(...(()=>{const ab=p.fala!==false&&window.FALA?bocaFala(t):0;return ab>.06?["fala",ab]:[p.boca||"sorriso"]})());x.strokeStyle="#ffffff";x.lineWidth=22;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(-56,80);x.lineTo(-14,116);x.lineTo(66,44);x.stroke();x.restore()})}

/* ===================== NARRAÇÃO (voz do Piper) =====================
   Com "voz" no pedido, a fábrica gera a fala ANTES de gravar e entrega à página:
     window.FALA = [{t0,t1,texto,palavras:[{p,t0,t1,e}]}]   (segundos; e = palavra marcada com *asteriscos* no roteiro)
   falaEm(t) → {i,f} a frase que está (ou acabou de ser) dita.  palavraEm(t) → a palavra sendo dita agora.
   legendaFala(t,o): a legenda "karaokê" — cada palavra surge quando é dita, a atual em destaque, as *marcadas* maiores.
     o = {Y, sz, larg, f, w, cor, destaque, enfase(escala), fica(s depois do fim), alinhar, caixa (marcador colorido atrás da palavra dita), corCaixa} */
const _FALA=()=>window.FALA||[];
function falaEm(t){const F=_FALA();for(let i=F.length-1;i>=0;i--)if(t>=F[i].t0-.05)return {i,f:F[i]};return null}
function palavraEm(t){const r=falaEm(t);if(!r)return null;for(const w of r.f.palavras)if(t>=w.t0&&t<w.t1)return w;return null}
function legendaFala(t,o={}){const r=falaEm(t);if(!r)return;const F=_FALA(),f=r.f,prox=F[r.i+1],fim=Math.min(prox?prox.t0-.04:1e9,f.t1+(o.fica??.9));if(t>fim)return;
  const sz=o.sz||76,larg=o.larg||940,fe=o.enfase||1.35,wt=o.w||800,ff=o.f;const sai=1-prog(t,fim-.18,.18);
  const ps=f.palavras.map(w=>({w,s:w.e?sz*fe:sz}));const linhas=[[]];let lw=0;const esp=sz*.28;
  for(const p of ps){p.L=tw(p.w.p,p.s,wt,ff);if(lw+p.L>larg&&linhas[linhas.length-1].length){linhas.push([]);lw=0}linhas[linhas.length-1].push(p);lw+=p.L+esp}
  const alt=l=>Math.max(...l.map(p=>p.s))*1.12;let y=(o.Y??1180)-linhas.reduce((a,l)=>a+alt(l),0)/2;
  for(const l of linhas){const h=alt(l),tot=l.reduce((a,p)=>a+p.L,0)+esp*(l.length-1);let X=(o.alinhar==="esq"?(o.X??70):W/2-tot/2);y+=h/2;
    for(const p of l){const u=back(prog(t,p.w.t0-.04,.2));if(t>=p.w.t0-.04){const agora=t>=p.w.t0&&t<p.w.t1;
      x.save();x.globalAlpha=cl(u*1.4,0,1)*sai;x.translate(X+p.L/2,y+(1-cl(u,0,1))*sz*.35);const k=.7+.3*u;x.scale(k,k);
      if(o.caixa&&agora){x.fillStyle=o.destaque||"#ffd23f";rr(-p.L/2-p.s*.18,-p.s*.62,p.L+p.s*.36,p.s*1.24,p.s*.2);x.fill();T(p.w.p,0,0,p.s,{f:ff,w:wt,c:o.corCaixa||"#0b0f24",sh:false})}else T(p.w.p,0,0,p.s,{f:ff,w:wt,c:agora||p.w.e?(o.destaque||"#ffd23f"):(o.cor||"#fff"),shc:agora?(o.destaque||"#ffd23f"):"rgba(0,0,0,.7)",shb:agora?28:16});x.restore()}
      X+=p.L+esp}y+=h/2}}

/* ===================== MOTION (acabamento de vídeo de editor) =====================
   brilho(cor,forca,fn): desenha fn com brilho neon (3 passadas). Tbrilho(s,X,Y,sz,cor,o): texto com brilho.
   hud(t,o): moldura de "painel" — cantoneiras, rótulo, contador de tempo, grade fina e mira. o={cor,rotulo,canto,grade,mira:[X,Y],al}
   cenaZ(camZ,camadas,o): câmera atravessando camadas em profundidade. camadas=[{z,fn}] (fn desenha centrado em 0,0);
     o={foco (z em foco), desfoque (px por unidade), f (distância focal)}. Camadas atrás da câmera somem; longe do foco desfocam.
   anelLuz(t,X,Y,R,cor,u,o): arco de luz que se desenha (u 0→1) soltando partículas. o={a0,abre,larg,seed}
   varredura(t,t0,dur,cor): faixa de luz que atravessa a tela (boa para emendar cenas).
   Tpalavras(s,t,t0,X,Y,sz,o): texto que entra palavra por palavra (sem voz), o.passo s entre palavras; *marcadas* em destaque. */
function brilho(cor,forca,fn){x.save();x.shadowColor=cor;for(const b of [forca*1.6,forca*.7,0]){x.shadowBlur=b;fn()}x.restore()}
function Tbrilho(s,X,Y,sz,cor,o={}){brilho(cor,o.forca||28,()=>{x.font=(o.w||800)+" "+sz+"px "+fam(o.f);x.textAlign=o.a||"center";x.textBaseline="middle";x.fillStyle=o.c||cor;if(o.al!=null)x.globalAlpha=o.al;x.fillText(s,X,Y)})}
function hud(t,o={}){const c=o.cor||"#7CFFB2",m=o.margem||56,L=o.canto||64;x.save();x.globalAlpha=o.al??.85;x.strokeStyle=c;x.fillStyle=c;x.lineWidth=3;x.shadowColor=c;x.shadowBlur=10;
  for(const [cx,cy,sx,sy] of [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]]){x.beginPath();x.moveTo(cx,cy+sy*L);x.lineTo(cx,cy);x.lineTo(cx+sx*L,cy);x.stroke()}
  x.shadowBlur=0;x.font="600 30px "+fam(o.f||"VT323");x.textBaseline="middle";x.textAlign="left";x.fillText((o.rotulo||"VEREDITO / 01").toUpperCase(),m+18,m+40);
  const s=Math.floor(t),cs=Math.floor((t%1)*30);x.textAlign="right";x.fillText("00:"+String(s).padStart(2,"0")+":"+String(cs).padStart(2,"0"),W-m-18,m+40);
  x.textAlign="left";x.globalAlpha*=.7;x.fillText(o.rodape||"VEREDITOGAME.COM.BR",m+18,H-m-40);x.textAlign="right";x.fillText("REC ●",W-m-18,H-m-40);
  if(o.grade!==false){x.globalAlpha=(o.al??.85)*.12;x.lineWidth=1;for(let gx=W/2%120;gx<W;gx+=120){x.beginPath();x.moveTo(gx,0);x.lineTo(gx,H);x.stroke()}for(let gy=H/2%120;gy<H;gy+=120){x.beginPath();x.moveTo(0,gy);x.lineTo(W,gy);x.stroke()}}
  if(o.mira){const [X,Y]=o.mira,R=o.miraR||70;x.globalAlpha=o.al??.85;x.lineWidth=2;x.beginPath();x.arc(X,Y,R,0,TAU);x.stroke();x.beginPath();x.arc(X,Y,R*.35,t*2,t*2+4);x.stroke();
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){x.beginPath();x.moveTo(X+dx*R*1.2,Y+dy*R*1.2);x.lineTo(X+dx*R*1.9,Y+dy*R*1.9);x.stroke()}}
  x.restore()}
function cenaZ(camZ,camadas,o={}){const f=o.f||4,foco=o.foco??camZ+2;
  for(const c of [...camadas].sort((a,b)=>b.z-a.z)){const dz=c.z-camZ;if(dz<=.05)continue;const k=f/dz,bl=Math.min(18,Math.abs(c.z-foco)*(o.desfoque??5)),al=cl((dz-.05)/.5,0,1)*cl(1-(dz-(o.longe||40))/10,0,1);if(al<=0||k<.02)continue;
    x.save();x.globalAlpha*=al;if(bl>.6)x.filter="blur("+bl.toFixed(1)+"px)";x.translate(W/2+(c.x||0)*k,H/2+(c.y||0)*k);x.scale(k,k);c.fn(k);x.restore()}}
function anelLuz(t,X,Y,R,cor,u,o={}){const a0=o.a0??Math.PI,ab=(o.abre??Math.PI)*cl(u,0,1),r=rnd(o.seed||5);x.save();x.lineCap="round";
  brilho(cor,30,()=>{x.strokeStyle=cor;x.lineWidth=o.larg||6;x.beginPath();x.arc(X,Y,R,a0,a0+ab);x.stroke()});
  x.globalCompositeOperation="lighter";for(let i=0;i<(o.n||90);i++){const a=a0+r()*ab,vida=(t*(.4+r()*.6)+r())%1,d=R+(r()-.5)*30-vida*60*r();x.globalAlpha=(1-vida)*.8;x.fillStyle=cor;x.beginPath();x.arc(X+Math.cos(a)*d,Y+Math.sin(a)*d,1.5+r()*2.5,0,TAU);x.fill()}
  const ap=a0+ab;x.globalAlpha=1;x.fillStyle="#fff";x.shadowColor=cor;x.shadowBlur=30;x.beginPath();x.arc(X+Math.cos(ap)*R,Y+Math.sin(ap)*R,9,0,TAU);x.fill();x.restore()}
function varredura(t,t0,dur,cor){const u=prog(t,t0,dur);if(u<=0||u>=1)return;const X=-300+u*(W+600);x.save();x.globalCompositeOperation="lighter";const g=x.createLinearGradient(X-260,0,X+260,0);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(.5,cor||"rgba(124,255,178,.55)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(X-260,0,520,H);x.restore()}
function Tpalavras(s,t,t0,X,Y,sz,o={}){const ws=s.split(/\s+/),passo=o.passo||.16,esp=sz*.28,wt=o.w||800;const ls=ws.map(w=>{const e=/^\*.*\*$/.test(w),p=w.replace(/\*/g,"");return {p,e,L:tw(p,e?sz*(o.enfase||1.3):sz,wt,o.f)}});
  const tot=ls.reduce((a,w)=>a+w.L,0)+esp*(ls.length-1);let px=X-tot/2;ls.forEach((w,i)=>{const u=prog(t,t0+i*passo,.22);if(u>0){const s2=w.e?sz*(o.enfase||1.3):sz;x.save();x.globalAlpha=cl(u*1.5,0,1);x.translate(px+w.L/2,Y+(1-EZ.sai(u))*40);
    if(w.e&&o.brilho)Tbrilho(w.p,0,0,s2,o.destaque||"#7CFFB2",{f:o.f,w:wt});else T(w.p,0,0,s2,{f:o.f,w:wt,c:w.e?(o.destaque||"#7CFFB2"):(o.cor||"#fff")});x.restore()}px+=w.L+esp})}

/* ===================== METRÔ (11/12/2026) =====================
   letreiroLED(t,texto,X,Y,w,h,o): painel de LED de ponto (trem, ônibus, estação). X,Y = canto superior esquerdo.
     o={cor:"#FFB020", ponto (px por LED, padrão 8), fonte ("Silkscreen"), al (alinhamento "center"|"left"), rola (px/s de rolagem; 0 = parado),
        liga (0..1: LEDs acendendo da esquerda para a direita), apagado (alfa dos LEDs apagados)}. A letra ocupa ~80% da altura do painel.
   trilhosTunel(t,s,X,Y,w,h,o): túnel visto da janela: parede escura, cabos e lâmpadas que passam conforme a posição s (px de trilho)
     e se esticam com a velocidade o.vel (px/s). o={cor (lâmpadas), passo (distância entre lâmpadas)} */
const _led=document.createElement("canvas");
function letreiroLED(t,s,X,Y,w,h,o={}){const p=o.ponto||8,cols=Math.floor(w/p),rows=Math.floor(h/p);_led.width=cols;_led.height=rows;const c=_led.getContext("2d",{willReadFrequently:true});
  c.clearRect(0,0,cols,rows);c.fillStyle="#fff";c.font="400 "+Math.round(rows*.95)+"px "+fam(o.fonte||"Silkscreen");c.textBaseline="middle";const lw=c.measureText(s).width;
  let x0=o.al==="left"?1:(cols-lw)/2;if(o.rola)x0=cols-((t*o.rola/p)%(cols+lw));c.textAlign="left";c.imageSmoothingEnabled=false;c.fillText(s,Math.round(x0),Math.round(rows/2)+1);
  const d=c.getImageData(0,0,cols,rows).data,cor=o.cor||"#FFB020",liga=o.liga??1;x.save();x.fillStyle="#07070a";rr(X-p,Y-p,w+2*p,h+2*p,p*1.5);x.fill();
  x.fillStyle=cor;x.globalAlpha=o.apagado??.08;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){x.beginPath();x.arc(X+i*p+p/2,Y+j*p+p/2,p*.36,0,TAU);x.fill()}
  x.globalAlpha=1;x.shadowColor=cor;x.shadowBlur=p*1.6;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){if(d[(j*cols+i)*4+3]<110||i/cols>liga)continue;x.beginPath();x.arc(X+i*p+p/2,Y+j*p+p/2,p*.42,0,TAU);x.fill()}x.restore()}
function trilhosTunel(t,s,X,Y,w,h,o={}){const v=o.vel||0,ps=o.passo||520,cor=o.cor||"#ffd9a0";x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();
  const g=x.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,"#0b0c10");g.addColorStop(.5,"#16171c");g.addColorStop(1,"#08080b");x.fillStyle=g;x.fillRect(X,Y,w,h);
  x.strokeStyle="rgba(255,255,255,.07)";x.lineWidth=6;for(const k of [.22,.27,.74]){x.beginPath();x.moveTo(X,Y+h*k);for(let i=0;i<=20;i++){const xx=X+i*w/20;x.lineTo(xx,Y+h*k+Math.sin((xx+s)*.004)*8)}x.stroke()}
  const bl=cl(Math.abs(v)*.045,0,900),i0=Math.floor((s-bl)/ps)-1,i1=Math.ceil((s+w+bl)/ps)+1;x.globalCompositeOperation="lighter";
  for(let i=i0;i<=i1;i++){const px=X+i*ps-s,py=Y+h*.16;const lg=x.createLinearGradient(px-bl,0,px+20,0);lg.addColorStop(0,"rgba(0,0,0,0)");lg.addColorStop(1,cor);x.fillStyle=lg;rr(px-bl,py-9,bl+28,18,9);x.fill();
    x.globalAlpha=.25;x.fillStyle=cor;x.beginPath();x.ellipse(px+10,py,90+bl*.3,50,0,0,TAU);x.fill();x.globalAlpha=1}
  x.restore()}

/* bocaFala(t): o quanto a boca abre agora (0–1), seguindo as sílabas da palavra que a narração está dizendo.
   O mascote (2D e 3D) mexe a boca sozinho quando o vídeo tem narração; use {fala:false} para ele ficar calado. */
function bocaFala(t){const w=palavraEm(t);if(!w)return 0;const s=Math.max(1,(w.p.toLowerCase().match(/[aeiouáéíóúâêôãõày]+/g)||[]).length);
  const u=(t-w.t0)/Math.max(.05,w.t1-w.t0);return Math.pow(Math.abs(Math.sin(Math.PI*s*u)),.7)*(.55+.45*Math.min(1,w.p.length/6))}

/* ===================== FLIPERAMA / MÁQUINA DE GARRA (11/12/2026) =====================
   Fonte nova "Lilita One" (display gordinha e arredondada, cara de fliperama e brinquedo; só peso 400).
   fliperama(t,{c1,c2,chao}): salão de fliperama à noite — parede escura com letreiros de neon desfocados que piscam devagar e
     carpete com padrão que foge em perspectiva. Tudo inventado (nenhuma marca).
   maquinaGarra(t,X,Y,w,h,dentro,o): gabinete de máquina de pelúcia. X,Y = canto superior esquerdo. dentro(ix,iy,iw,ih) desenha o
     interior (já recortado no vidro). o={cor (gabinete), luz (lâmpadas), titulo (texto do letreiro), fTitulo, buraco:[x0,larg] (relativo
     ao interior; a boca do prêmio), al}. Devolve {ix,iy,iw,ih} do interior. Lâmpadas em volta correm ("perseguem") com t.
   garra(t,X,Ytrilho,Y,abre,o): a garra pendurada no cabo, do trilho (Ytrilho) até a cabeça em Y; abre 0 = fechada, 1 = aberta.
     o={cor, metal, bal (balanço em rad), s (escala)}.
   ficha(X,Y,r,{rot,cor}): ficha de fliperama (moeda inventada, com uma estrela). */
FONTES.push(["Lilita One","fontes/LilitaOne.ttf"]);
try{const fo=new FontFace("Lilita One","url(fontes/LilitaOne.ttf)");document.fonts.add(fo);fo.load().catch(()=>{})}catch(e){}
function fliperama(t,o={}){const c1=o.c1||"#ff2e88",c2=o.c2||"#22d3ff";const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#0a0414");g.addColorStop(.6,"#130722");g.addColorStop(1,"#05020a");
  x.fillStyle=g;x.fillRect(0,0,W,H);const r=rnd(o.seed||11);x.save();x.globalCompositeOperation="lighter";
  for(let i=0;i<9;i++){const X=r()*W,Y=120+r()*900,R=120+r()*220,c=i%3==0?c1:i%3==1?c2:"#ffd23f",pis=.55+.45*Math.sin(t*(.6+r()*1.4)+i*2);
    const rg=x.createRadialGradient(X,Y,0,X,Y,R);rg.addColorStop(0,c);rg.addColorStop(1,"rgba(0,0,0,0)");x.globalAlpha=.16*pis;x.fillStyle=rg;x.fillRect(X-R,Y-R,2*R,2*R)}
  x.restore();const hz=1380,ch=o.chao||"#1b0b2e";x.fillStyle=ch;x.fillRect(0,hz,W,H-hz);x.save();x.beginPath();x.rect(0,hz,W,H-hz);x.clip();
  for(let j=0;j<14;j++){const z0=1+j*.55,z1=z0+.55,y0=hz+(H-hz)*(1-1/z0)*1.6,y1=hz+(H-hz)*(1-1/z1)*1.6;
    for(let i=-12;i<=12;i++){if((i+j)%2)continue;const xa=W/2+(i*90)/z0*2.2,xb=W/2+((i+1)*90)/z0*2.2,xc=W/2+((i+1)*90)/z1*2.2,xd=W/2+(i*90)/z1*2.2;
      x.fillStyle="rgba(255,255,255,.035)";x.beginPath();x.moveTo(xa,y0);x.lineTo(xb,y0);x.lineTo(xc,y1);x.lineTo(xd,y1);x.fill()}}
  x.restore();const lg=x.createLinearGradient(0,hz-40,0,hz+60);lg.addColorStop(0,"rgba(0,0,0,0)");lg.addColorStop(1,"rgba(0,0,0,.5)");x.fillStyle=lg;x.fillRect(0,hz-40,W,100)}
function maquinaGarra(t,X,Y,w,h,dentro,o={}){const cor=o.cor||"#e0245e",luz=o.luz||"#ffe27a",tH=Math.round(h*.13),bH=Math.round(h*.24),m=Math.round(w*.06);
  const ix=X+m,iy=Y+tH+m*.5,iw=w-2*m,ih=h-tH-bH-m*.5;x.save();if(o.al!=null)x.globalAlpha*=o.al;
  x.shadowColor="rgba(0,0,0,.6)";x.shadowBlur=60;x.shadowOffsetY=30;rr(X,Y,w,h,34);x.fillStyle=cor;x.fill();x.shadowColor="transparent";
  const sh=x.createLinearGradient(X,0,X+w,0);sh.addColorStop(0,"rgba(255,255,255,.18)");sh.addColorStop(.12,"rgba(255,255,255,0)");sh.addColorStop(.88,"rgba(0,0,0,0)");sh.addColorStop(1,"rgba(0,0,0,.3)");rr(X,Y,w,h,34);x.fillStyle=sh;x.fill();
  rr(X+m*.6,Y+m*.45,w-m*1.2,tH-m*.2,22);x.fillStyle="#12081e";x.fill();
  if(o.titulo){const tz=Math.min(tH*.56,(w-m*2.4)/Math.max(1,o.titulo.length)*1.7);x.save();x.shadowColor=luz;x.shadowBlur=26;T(o.titulo,X+w/2,Y+m*.45+(tH-m*.2)/2+3,tz,{f:o.fTitulo||"Lilita One",w:400,c:luz,sh:false});x.restore()}
  x.save();rr(ix,iy,iw,ih,14);x.clip();const bg=x.createLinearGradient(0,iy,0,iy+ih);bg.addColorStop(0,"#2a1446");bg.addColorStop(1,"#0e0618");x.fillStyle=bg;x.fillRect(ix,iy,iw,ih);
  dentro&&dentro(ix,iy,iw,ih);if(o.buraco){const [b0,bl]=o.buraco;const by=iy+ih*.7;x.fillStyle="rgba(255,255,255,.16)";x.fillRect(ix+b0+bl,by,6,ih);}
  const rf=x.createLinearGradient(ix,iy,ix+iw,iy+ih);rf.addColorStop(0,"rgba(255,255,255,0)");rf.addColorStop(.3,"rgba(255,255,255,.09)");rf.addColorStop(.36,"rgba(255,255,255,0)");rf.addColorStop(.6,"rgba(255,255,255,.05)");rf.addColorStop(.63,"rgba(255,255,255,0)");x.fillStyle=rf;x.fillRect(ix,iy,iw,ih);
  x.restore();x.lineWidth=10;x.strokeStyle="rgba(0,0,0,.45)";rr(ix,iy,iw,ih,14);x.stroke();
  const py=Y+h-bH;rr(X+m*.6,py+m*.3,w-m*1.2,bH-m*.9,20);x.fillStyle="rgba(0,0,0,.28)";x.fill();
  const jx=X+w*.68,jy=py+bH*.42;x.fillStyle="#222";x.beginPath();x.ellipse(jx,jy+28,46,16,0,0,TAU);x.fill();x.strokeStyle="#ccc";x.lineWidth=12;x.beginPath();x.moveTo(jx,jy+24);x.lineTo(jx+Math.sin(t*2)*10,jy-36);x.stroke();
  x.fillStyle="#ff3b3b";x.beginPath();x.arc(jx+Math.sin(t*2)*10,jy-44,26,0,TAU);x.fill();x.fillStyle="rgba(255,255,255,.5)";x.beginPath();x.arc(jx+Math.sin(t*2)*10-8,jy-52,8,0,TAU);x.fill();
  x.fillStyle="#2bd96b";x.beginPath();x.arc(X+w*.84,jy+6,30,0,TAU);x.fill();x.fillStyle="#111";rr(X+w*.16,jy-30,60,92,10);x.fill();x.fillStyle="#555";x.fillRect(X+w*.16+26,jy-14,8,60);
  const per=2*(w+h),n=o.n||Math.round(per/58);for(let i=0;i<n;i++){let d=i/n*per,px,py2;if(d<w){px=X+d;py2=Y}else if(d<w+h){px=X+w;py2=Y+d-w}else if(d<2*w+h){px=X+w-(d-w-h);py2=Y+h}else{px=X;py2=Y+h-(d-2*w-h)}
    const on=((i+Math.floor(t*8))%3)==0;x.fillStyle=on?luz:"rgba(255,240,200,.25)";if(on){x.shadowColor=luz;x.shadowBlur=18}x.beginPath();x.arc(px,py2,8,0,TAU);x.fill();x.shadowBlur=0}
  x.restore();return {ix,iy,iw,ih}}
function garra(t,X,Ytr,Y,abre,o={}){const s=o.s||1,met=o.metal||"#d9dde6",cor=o.cor||"#f6c90e",bal=o.bal||0;x.save();x.translate(X,Ytr);x.rotate(bal);const L=Y-Ytr;
  x.strokeStyle="#9aa0ad";x.lineWidth=5*s;x.beginPath();x.moveTo(0,0);x.lineTo(0,L-40*s);x.stroke();x.fillStyle="#333";rr(-26*s,-14*s,52*s,24*s,6*s);x.fill();
  x.translate(0,L);const hg=x.createLinearGradient(-50*s,0,50*s,0);hg.addColorStop(0,"#8a8f99");hg.addColorStop(.4,met);hg.addColorStop(1,"#6b707a");
  rr(-48*s,-50*s,96*s,56*s,16*s);x.fillStyle=cor;x.fill();x.fillStyle=hg;rr(-30*s,0,60*s,20*s,6*s);x.fill();
  const a=.18+cl(abre,0,1)*.62;for(const sg of [-1,0,1]){x.save();x.translate(sg*22*s,16*s);x.rotate(sg===0?0:-sg*a);if(sg===0)x.scale(1,1-abre*.35);
    x.strokeStyle=met;x.lineWidth=14*s;x.lineCap="round";x.lineJoin="round";x.beginPath();x.moveTo(0,0);const ex=sg===0?0:sg*18*s;x.lineTo(ex,70*s);x.lineTo(ex-(sg||0)*30*s,118*s);x.stroke();
    x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=4*s;x.beginPath();x.moveTo(-3*s,4*s);x.lineTo(ex-3*s,66*s);x.stroke();x.restore()}
  x.restore()}
function ficha(X,Y,r,o={}){x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);const c=o.cor||"#f5c542";x.fillStyle="#a8781a";x.beginPath();x.arc(0,r*.08,r,0,TAU);x.fill();
  const g=x.createRadialGradient(-r*.3,-r*.3,r*.1,0,0,r);g.addColorStop(0,"#fff2b0");g.addColorStop(1,c);x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,TAU);x.fill();
  x.strokeStyle="rgba(120,80,10,.6)";x.lineWidth=r*.08;x.beginPath();x.arc(0,0,r*.78,0,TAU);x.stroke();x.fillStyle="rgba(120,80,10,.75)";x.beginPath();
  for(let i=0;i<10;i++){const an=-Math.PI/2+i*Math.PI/5,rr2=i%2?r*.22:r*.5;x.lineTo(Math.cos(an)*rr2,Math.sin(an)*rr2)}x.fill();x.restore()}

/* ===================== KIT: ATLETISMO (12/12/2026) =====================
   Pista de corrida vista de cima, correndo de baixo para cima (usa o vertical como distância).
   Fontes novas: "Racing Sans One" (itálica de corrida, só 400) e "Teko" (condensada de placar/cronômetro, variável 300–700).
   Mundo: Y em px "do mundo"; a tela mostra Y - cam. Tudo determinístico. */
FONTES.push(["Racing Sans One","fontes/RacingSansOne.ttf"]);FONTES.push(["Teko","fontes/Teko.ttf"]);
try{const fo=new FontFace("Racing Sans One","url(fontes/RacingSansOne.ttf)");document.fonts.add(fo);fo.load().catch(()=>{})}catch(e){}
try{const fo=new FontFace("Teko","url(fontes/Teko.ttf)",{weight:"300 700"});document.fonts.add(fo);fo.load().catch(()=>{})}catch(e){}
/* arquibancada: faixa vertical de torcida (cabeças coloridas, flashes de câmera piscando) entre X e X+w */
function arquibancada(t,X,w,cam,o={}){const r0=o.seed||11,passo=34,lin=Math.ceil(w/passo);x.save();x.beginPath();x.rect(X,0,w,H);x.clip();
  x.fillStyle=o.fundo||"#3a3f52";x.fillRect(X,0,w,H);const off=((cam%passo)+passo)%passo,j0=Math.floor(cam/passo);
  for(let j=-1;j<H/passo+2;j++){const jj=j+j0;for(let i=0;i<lin;i++){const r=rnd(((jj*131+i*17+r0)%9973+9973)%9973+1);r();const cor=["#e9e3d5","#f2b134","#e05d5d","#4c7bd9","#2fb37d","#ffffff","#b98de0"][Math.floor(r()*7)];
    const px=X+passo/2+i*passo+(r()-.5)*8,py=j*passo-off+passo/2+Math.sin(t*(4+r()*4)+r()*9)*(o.pula??3);x.fillStyle="rgba(0,0,0,.25)";x.beginPath();x.arc(px,py+5,12,0,TAU);x.fill();x.fillStyle=cor;x.beginPath();x.arc(px,py,11,0,TAU);x.fill();
    if(r()<.06&&Math.floor(t*12+r()*50)%17===0){x.save();x.globalCompositeOperation="lighter";const g=x.createRadialGradient(px,py,0,px,py,46);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(px-46,py-46,92,92);x.restore()}}}
  const g=x.createLinearGradient(X,0,X+w,0);const l=o.lado||1;g.addColorStop(l>0?0:1,"rgba(0,0,0,0)");g.addColorStop(l>0?1:0,"rgba(0,0,0,.35)");x.fillStyle=g;x.fillRect(X,0,w,H);x.restore()}
/* pistaAtletismo: grama, pista terracota com n raias entre x0 e x1, números pintados, linha de largada e de chegada (quadriculada).
   o: {n, x0, x1, cam, largada, chegada, cores:[cor por raia (faixa fina na largada)], pista, grama, nums:true, marcas:metros entre traços} */
function pistaAtletismo(t,o={}){const n=o.n||5,x0=o.x0??140,x1=o.x1??940,cam=o.cam||0,lw=(x1-x0)/n;
  x.fillStyle=o.grama||"#3f9a4a";x.fillRect(0,0,W,H);const gs=90,go=((cam%(gs*2))+gs*2)%(gs*2);x.fillStyle="rgba(255,255,255,.06)";for(let y=-go;y<H;y+=gs*2)x.fillRect(0,y,W,gs);
  x.fillStyle=o.pista||"#c2553a";x.fillRect(x0-24,0,x1-x0+48,H);
  const r=rnd(5);x.fillStyle="rgba(0,0,0,.08)";for(let i=0;i<500;i++){const py=((r()*H*3-cam)%H+H)%H;x.fillRect(x0-24+r()*(x1-x0+48),py,3,3)}
  x.strokeStyle="rgba(255,255,255,.92)";x.lineWidth=7;for(let i=0;i<=n;i++){const X=x0+i*lw;x.beginPath();x.moveTo(X,0);x.lineTo(X,H);x.stroke()}
  const L=o.largada,C=o.chegada;
  if(o.marcas){const m=o.marcas;x.fillStyle="rgba(255,255,255,.35)";for(let k=Math.floor((cam-200)/m);k<(cam+H+200)/m;k++){const ys=k*m-cam;if(L!=null&&k*m>L-20)continue;if(C!=null&&k*m<C+20)continue;for(let i=0;i<n;i++)x.fillRect(x0+i*lw+lw*.42,ys,lw*.16,5)}}
  if(L!=null){const ys=L-cam;if(ys>-200&&ys<H+300){x.fillStyle="#fff";x.fillRect(x0,ys-6,x1-x0,12);
    for(let i=0;i<n;i++){if(o.cores&&o.cores[i]){x.fillStyle=o.cores[i];x.fillRect(x0+i*lw+10,ys+14,lw-20,14)}
      if(o.nums!==false){x.save();x.translate(x0+i*lw+lw/2,ys+120);x.globalAlpha=.85;T(String(i+1),0,0,110,{f:"Teko",w:600,c:"#fff",sh:false});x.restore()}}}}
  if(C!=null){const ys=C-cam;if(ys>-80&&ys<H+80){const q=22;for(let k=0;k<3;k++)for(let X=x0,i=0;X<x1;X+=q,i++){x.fillStyle=(i+k)%2?"#111":"#fff";x.fillRect(X,ys-q*1.5+k*q,Math.min(q,x1-X),q)}}}}
/* corredorCapa: capa do jogo "correndo" (balança, inclina, rastro de velocidade atrás/abaixo, número de peito opcional).
   vel 0..1 controla o rastro e o balanço. o: {bib, cor, rot} */
function corredorCapa(t,id,X,Y,w,vel,o={}){const h=w*1.5,b=Math.sin(t*22+(o.fase||0))*6*vel;
  if(vel>.05){x.save();x.globalCompositeOperation="lighter";for(let i=0;i<5;i++){const lx=X-w*.36+i*w*.18,l=(60+((i*37)%50))*vel*2.2;const g=x.createLinearGradient(0,Y+h/2,0,Y+h/2+l);g.addColorStop(0,"rgba(255,255,255,"+(.35*vel)+")");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(lx-3,Y+h*.1,6,h*.4+l)}x.restore()}
  x.save();x.fillStyle="rgba(0,0,0,.28)";x.beginPath();x.ellipse(X+14,Y+h*.52,w*.5,w*.12,0,0,TAU);x.fill();x.restore();
  desCapa(id,X,Y+b,w,{rot:(o.rot||0)+Math.sin(t*11+(o.fase||0))*.035*vel,borda:o.cor,bw:o.bw||7});
  if(o.bib!=null){x.save();x.translate(X,Y+b+h*.5-6);rr(-w*.26,-w*.17,w*.52,w*.34,8);x.fillStyle="#fff";x.shadowColor="rgba(0,0,0,.4)";x.shadowBlur=10;x.fill();x.shadowBlur=0;x.lineWidth=3;x.strokeStyle=o.cor||"#222";x.stroke();
    T(String(o.bib),0,4,w*.3,{f:"Teko",w:700,c:"#111",sh:false});x.restore()}}
/* cronometro: "9.58" no estilo placar. o: {c, f, w, casas, al, a} */
function cronometro(X,Y,s,sz,o={}){const c=o.casas??2;const v=Math.max(0,s);T(v.toFixed(c).replace(".",o.sep||","),X,Y,sz,{f:o.f||"Teko",w:o.w||600,c:o.c||"#ffd34d",sh:false,a:o.a,al:o.al})}
/* placarEstadio: painel escuro de estádio com borda de lâmpadas; fn(ix,iy,iw,ih) desenha o conteúdo. */
function placarEstadio(t,X,Y,w,h,fn,o={}){x.save();x.shadowColor="rgba(0,0,0,.5)";x.shadowBlur=40;x.shadowOffsetY=16;rr(X,Y,w,h,18);x.fillStyle=o.moldura||"#1d2230";x.fill();x.restore();
  const m=o.m||22;rr(X+m,Y+m,w-2*m,h-2*m,10);x.fillStyle=o.fundo||"#06080d";x.fill();
  const np=Math.floor(w/44);for(let i=0;i<np;i++){const on=(Math.floor(t*8)+i)%4!==0;x.fillStyle=on?(o.luz||"#ffcf4a"):"#5a4a20";for(const yy of [Y+m/2,Y+h-m/2]){x.beginPath();x.arc(X+22+i*(w-44)/(np-1),yy,5,0,TAU);x.fill()}}
  x.save();rr(X+m,Y+m,w-2*m,h-2*m,10);x.clip();fn(X+m,Y+m,w-2*m,h-2*m);
  x.globalAlpha=.12;x.fillStyle="#000";for(let yy=Y+m;yy<Y+h-m;yy+=5)x.fillRect(X+m,yy,w-2*m,2);x.restore()}
/* fotoChegada: a "foto de chegada" (photo finish) — o que fn() desenhar vira papel sépia com régua de tempo e a linha de chegada vermelha.
   u 0..1 revela de cima para baixo como impressão; o: {linhaY (relativa ao quadro), rotulo, marcas:[{y, texto}]} */
const _fc=document.createElement("canvas");
function fotoChegada(t,X,Y,w,h,fn,o={}){_fc.width=w;_fc.height=h;const c=_fc.getContext("2d");c.clearRect(0,0,w,h);emOutroCanvas(c,()=>{fn(w,h)});
  x.save();x.translate(X,Y);if(o.rot)x.rotate(o.rot);x.shadowColor="rgba(0,0,0,.55)";x.shadowBlur=40;x.shadowOffsetY=14;x.fillStyle="#efe4c8";x.fillRect(-22,-22,w+44,h+44+(o.rodape||70));x.shadowColor="transparent";
  const u=o.u??1;x.save();x.beginPath();x.rect(0,0,w,h*cl(u,0,1));x.clip();x.filter="grayscale(1) sepia(.75) contrast(1.25) brightness(1.02)";x.drawImage(_fc,0,0);x.filter="none";
  const r=rnd(3);x.globalAlpha=.18;for(let i=0;i<90;i++){x.fillStyle=r()<.5?"#3a2a14":"#fff6dd";x.fillRect(0,r()*h,w,1+r()*2)}x.globalAlpha=1;
  x.fillStyle="rgba(40,26,10,.75)";for(let k=0;k<=20;k++){const xx=k*w/20;x.fillRect(xx,0,2,k%5?14:30)}
  if(o.linhaY!=null){x.fillStyle="#d22b2b";x.fillRect(0,o.linhaY-3,w,6)}
  if(o.marcas)for(const m of o.marcas){T(m.texto,w-16,m.y,m.tam||48,{f:"Teko",w:600,c:m.c||"#d22b2b",a:"right",sh:false})}
  x.restore();if(u<1){const yy=h*u;x.fillStyle="rgba(255,255,255,.8)";x.fillRect(0,yy-2,w,4)}
  if(o.rotulo)T(o.rotulo,w/2,h+22+(o.rodape||70)/2,o.tamRot||46,{f:"Special Elite",w:400,c:"#3a2a14",sh:false});x.restore()}

/* ---------- painel de letreiro (split-flap, 14/12/2026) ----------
   flapCelula(X,Y,w,h,atual,anterior,u,o): uma plaquinha de aeroporto/estação. u (0..1) = quanto da virada já
   aconteceu (a metade de cima da letra velha dobra para baixo e revela a nova). o = {f, c (cor da letra), fundo, tam}.
   painelFlap(t,{X,Y,texto,t0,t1,n,w,h,gap,f,c,cAntes,seed,passo,branco}): uma fileira de n plaquinhas centrada em X.
   Antes de t0 mostra `branco` (padrão: vazio); de t0 a t1 as letras giram (uma virada a cada `passo` s, padrão 0,055);
   cada plaquinha para no seu caractere em t1 + i*0,06 (efeito dominó da esquerda para a direita). Devolve o tempo em
   que a última plaquinha parou (para sincronizar o som `flap`). Tudo depende só de t. */
const FLAP_SET=" ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÂÊÔÃÇ0123456789%?";
function flapCelula(X,Y,w,h,atual,anterior,u,o={}){const r=Math.max(4,w*.08),tam=o.tam||h*.74,f=o.f||"Anton",cor=o.c||"#FFC83D",fd=o.fundo||"#16181d";
  const letra=(ch,meia,sy)=>{x.save();x.beginPath();x.rect(X,meia==="cima"?Y:Y+h/2,w,h/2);x.clip();
    if(sy!==1){const cy=Y+h/2;x.translate(0,cy);x.scale(1,sy);x.translate(0,-cy)}
    const g=x.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,"#23262d");g.addColorStop(.5,fd);g.addColorStop(1,"#0e1014");
    x.fillStyle=g;rr(X,Y,w,h,r);x.fill();
    if(ch&&ch!==" "){x.font="400 "+tam+"px "+fam(f);x.textAlign="center";x.textBaseline="middle";x.fillStyle=cor;x.fillText(ch,X+w/2,Y+h/2+tam*.04)}
    if(sy!==1){x.fillStyle="rgba(0,0,0,"+(.55*(1-Math.abs(sy)))+")";x.fillRect(X,Y,w,h)}
    x.restore()};
  u=cl(u,0,1);
  if(u>=1||anterior===atual){letra(atual,"cima",1);letra(atual,"baixo",1)}
  else{letra(atual,"cima",1);letra(anterior,"baixo",1);
    if(u<.5)letra(anterior,"cima",1-u*2);else letra(atual,"baixo",(u-.5)*2)}
  x.save();x.fillStyle="rgba(0,0,0,.85)";x.fillRect(X,Y+h/2-2,w,4);x.fillStyle="rgba(255,255,255,.06)";x.fillRect(X,Y+h/2+2,w,2);
  x.strokeStyle="rgba(255,255,255,.08)";x.lineWidth=2;rr(X+1,Y+1,w-2,h-2,r);x.stroke();
  x.fillStyle="#3a3d44";x.fillRect(X-3,Y+h/2-7,5,14);x.fillRect(X+w-2,Y+h/2-7,5,14);x.restore()}
function painelFlap(t,o){const s=String(o.texto||"").toUpperCase(),n=o.n||s.length,w=o.w||100,h=o.h||w*1.35,gap=o.gap??8,
  passo=o.passo||.055,t0=o.t0??0,t1=o.t1??t0+1,X0=(o.X??W/2)-(n*w+(n-1)*gap)/2,Y=o.Y??H/2,
  pad=Math.floor((n-s.length)/2),alvo=(" ".repeat(Math.max(0,pad))+s).padEnd(n," ").slice(0,n),br=(o.branco||"").padEnd(n," ");
  const r=rnd(o.seed||7),off=[];for(let i=0;i<n;i++)off.push(Math.floor(r()*FLAP_SET.length));
  let fim=t1;
  for(let i=0;i<n;i++){const X=X0+i*(w+gap),para=t1+i*.06;fim=para;let at,an,u=1;
    if(t<t0){at=br[i];an=at}
    else if(t>=para+passo){at=alvo[i];an=at}
    else{const k=Math.floor((Math.min(t,para)-t0)/passo),ch=j=>FLAP_SET[(off[i]+j)%FLAP_SET.length];
      if(t>=para){at=alvo[i];an=ch(k);u=(t-para)/passo}else{at=ch(k+1);an=ch(k);u=((t-t0)%passo)/passo}}
    const parado=t>=para+passo;flapCelula(X,Y,w,h,at,an,u,{f:o.f,tam:o.tam,c:parado?(o.c||"#FFC83D"):(o.cAntes||o.c||"#FFC83D")})}
  return fim}
