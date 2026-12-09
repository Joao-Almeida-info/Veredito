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
function T(s,X,Y,sz,o={}){x.save();x.font=(o.w||800)+" "+sz+"px "+(o.f||"B");x.textAlign=o.a||"center";x.textBaseline=o.b||"middle";
  if(o.sh!==false){x.shadowColor=o.shc||"rgba(0,0,0,.65)";x.shadowBlur=o.shb||18;x.shadowOffsetY=4}
  if(o.st){x.lineWidth=o.st;x.strokeStyle=o.stc||"#07080c";x.lineJoin="round";x.strokeText(s,X,Y)}
  x.fillStyle=o.c||"#fff";if(o.al!=null)x.globalAlpha*=o.al;x.fillText(s,X,Y);x.restore()}
function tw(s,sz,w,f){x.save();x.font=(w||800)+" "+sz+"px "+(f||"B");const m=x.measureText(s).width;x.restore();return m}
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
