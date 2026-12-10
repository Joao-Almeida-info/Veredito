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
