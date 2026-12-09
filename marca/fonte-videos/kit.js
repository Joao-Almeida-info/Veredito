// Kit dos vídeos do Veredito: tempo -> quadro, determinístico (render(t)).
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=x=>1-Math.pow(1-cl(x),3),ezio=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},
 bk=x=>{x=cl(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)},L=(a,b,u)=>a+(b-a)*u;
const TC={c:"#C3C7CF",i:"#6BD88A",r:"#5AA9FF",e:"#B98CFF",l:"#FFB547"},TN={c:"Comum",i:"Incomum",r:"Raro",e:"Épico",l:"Lendário"};
const tierOf=n=>n>=9.7?"l":n>=9.3?"e":n>=8.5?"r":n>=7?"i":"c";
const $=id=>document.getElementById(id);
const fmt=v=>v.toFixed(1).replace(".",",");
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hexA(h,a){if(h.startsWith("rgb"))return h;const n=parseInt(h.slice(1),16);return "rgba("+(n>>16)+","+(n>>8&255)+","+(n&255)+","+a+")"}
// texto que "bate" na tela
function slam(el,t0,t1,t,big){if(!el)return;if(t<t0||t>=t1){el.style.opacity=0;return}const u=(t-t0)/.14;
  const s=1+(big==null?.55:big)*(1-ez(u));const out=t>t1-.12?ez((t-(t1-.12))/.12):0;el.style.transform="scale("+(s-out*.15)+")";el.style.opacity=1-out}
// entra de baixo
function rise(el,t0,t1,t,dy){if(!el)return;if(t<t0||t>=t1){el.style.opacity=0;return}const u=ez((t-t0)/.3),o=t>t1-.15?1-(t-(t1-.15))/.15:1;
  el.style.opacity=Math.min(u,o);el.style.transform="translateY("+((1-u)*(dy||80))+"px)"}
// máquina de escrever
function typeIn(el,txt,t0,t,cps){const n=t<t0?0:Math.min(txt.length,Math.floor((t-t0)*(cps||28)));el.textContent=txt.slice(0,n);return n<txt.length}
// efeitos: tremida, clarão, partículas, fundo
const FX={shakes:[],flashes:[],bursts:[],tint:()=>["#1F63E6",.35]};
function fxRender(t){
  let sh=0;for(const [a,m,d] of FX.shakes){const u=t-a;if(u>=0&&u<.6)sh=Math.max(sh,m*Math.exp(-u*(d||9)))}
  $("stage").style.transform="translate("+(sh*Math.sin(t*91))+"px,"+(sh*Math.cos(t*77))+"px)";
  let fl=0;for(const [a,m,d] of FX.flashes){const u=t-a,D=d||.25;if(u>=0&&u<D)fl=Math.max(fl,m*(1-u/D))}$("flash").style.opacity=fl;
  const [c,a]=FX.tint(t);$("bg").style.background="radial-gradient(1100px 900px at 50% 38%,"+hexA(c,a)+",transparent 70%),radial-gradient(900px 700px at 50% 110%,"+hexA(c,.18)+",transparent 70%),#07080C";
  $("lines").style.transform="translateY("+((t*140)%148)+"px)";
  const cv=$("cv"),cx=cv.getContext("2d");cx.clearRect(0,0,1080,1920);
  for(const b of FX.bursts){const dt=t-b.t;if(dt<0||dt>2)continue;const r=rng(b.seed||Math.round(b.t*100));const o=typeof b.at==="function"?b.at():b;
    for(let k=0;k<b.n;k++){const ang=(b.dir!=null?b.dir+(r()-.5)*(b.spread||1):r()*Math.PI*2),sp=b.sp*(.25+r()*.75),life=.7+r()*.9,sz=(b.sz||4)+r()*12,col=b.cols[Math.floor(r()*b.cols.length)],spin=r()*10;
      if(dt>life)continue;const dr=Math.exp(-dt*2.2),d=sp*(1-dr)/2.2;const x=o.x+Math.cos(ang)*d,y=o.y+Math.sin(ang)*d+(b.g==null?600:b.g)*dt*dt;
      cx.globalAlpha=cl(1-dt/life);cx.fillStyle=col;cx.save();cx.translate(x,y);cx.rotate(spin*dt+ang);cx.fillRect(-sz/2,-sz/4,sz,sz/2);cx.restore()}}
  cx.globalAlpha=1;
}
// impacto completo: tremida + clarão + partículas
function hit(t,o){FX.shakes.push([t,o.shake||22]);FX.flashes.push([t,o.flash==null?.5:o.flash]);if(o.n)FX.bursts.push(Object.assign({t:t,x:540,y:700,sp:1100,cols:["#fff"]},o))}
// final com logo (usa os elementos #logo #f1 #f2 #f3 #rb)
function endCard(t,t0){const lg=$("logo");if(t>=t0){const u=bk((t-t0)/.45);lg.style.opacity=1;lg.style.transform="scale("+(.3+.7*u)+") rotate("+((1-u)*-25)+"deg)"}else lg.style.opacity=0;
  slam($("f1"),t0+.25,99,t);slam($("f2"),t0+.55,99,t,.4);slam($("f3"),t0+.85,99,t,.3);
  const rb=$("rb");if(t>=t0+1){const u=ez((t-t0-1)/.5);rb.style.opacity=1;rb.style.clipPath="inset(0 "+((1-u)*100)+"% 0 0)"}else rb.style.opacity=0}
const END_HTML='<div id="logo"><svg width="190" height="190" viewBox="0 0 28 28"><path d="M6.5 14.5l4.5 4.5 10-11" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'+
 '<div class="tx" id="f1" style="top:830px;font-size:200px">Veredito</div><div class="tx gold" id="f2" style="top:1030px;font-size:108px">@@F2@@</div>'+
 '<div class="tx blue" id="f3" style="top:1175px;font:700 66px B;text-transform:none">vereditogame.com.br</div>'+
 '<div id="rb"><i style="background:#C3C7CF"></i><i style="background:#6BD88A"></i><i style="background:#5AA9FF"></i><i style="background:#B98CFF"></i><i style="background:#FFB547"></i></div>';
function kitInit(f2){const s=$("stage");s.insertAdjacentHTML("afterbegin",'<div id="bg"></div><div id="lines"></div>');
  s.insertAdjacentHTML("beforeend",'<canvas id="cv" width="1080" height="1920"></canvas>'+END_HTML.replace("@@F2@@",f2||"Abre 8 de dezembro")+'<div id="flash"></div><div id="vig"></div>')}
