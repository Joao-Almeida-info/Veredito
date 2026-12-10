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
