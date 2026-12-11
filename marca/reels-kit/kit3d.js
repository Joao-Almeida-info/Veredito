/* kit3d.js — 3D de verdade no kit (three.js r188, MIT, em 3d/).
   Uso numa página (o render.js/quadros.js servem por http e ligam o WebGL):
     <script src="lib.js"></script>
     <script>window.pronto=new Promise(r=>window._ok=r)</script>
     <script type="module">
       import {palco3d,mascote3d,capa3d,THREE} from './kit3d.js';
       const P=palco3d(), m=mascote3d(P);
       window.render=t=>{ fundo 2D...; m.pose(t,{pose:"acena",giro:.4}); P.desenha(); textos 2D por cima... };
       document.fonts.ready.then(_ok);
     </script>
   P.desenha() renderiza a cena e cola no canvas 2D do kit — dá para misturar: fundo 2D → 3D → texto 2D.
   Escala: 1 unidade = 100 px do mascote 2D (corpo 3×3). Câmera padrão enxerga ~10,7 unidades de altura.
   Tudo é determinístico: nada de Math.random nem relógio; só t. */
import * as THREE from './3d/three.module.js';
import {RoundedBoxGeometry} from './3d/RoundedBoxGeometry.js';
import {RoomEnvironment} from './3d/RoomEnvironment.js';
export {THREE};
const k=.01, V=(a,b,c)=>new THREE.Vector3(a,b,c);

/* palco3d(o): renderer + cena + câmera + luz principal com sombra macia + luz de recorte + chão que só recebe sombra.
   o = {fov, exposicao, ambiente, luz, recorte, corRecorte, chao:false, chaoY, sombra(opacidade)} */
export function palco3d(o={}){
  const w=o.w||W,h=o.h||H,cvs=document.createElement('canvas');cvs.width=w;cvs.height=h;
  const rd=new THREE.WebGLRenderer({canvas:cvs,antialias:true,alpha:true,preserveDrawingBuffer:true});
  rd.setPixelRatio(1);rd.setSize(w,h,false);rd.outputColorSpace=THREE.SRGBColorSpace;rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=o.exposicao??.95;
  rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;rd.setClearColor(0x000000,0);
  const cena=new THREE.Scene(),pm=new THREE.PMREMGenerator(rd);cena.environment=pm.fromScene(new RoomEnvironment(),.04).texture;cena.environmentIntensity=o.ambiente??.38;
  const cam=new THREE.PerspectiveCamera(o.fov||30,w/h,.1,200);cam.position.set(0,.2,20);cam.lookAt(0,-.6,0);
  const chave=new THREE.DirectionalLight(0xffffff,o.luz??2.3);chave.position.set(5,9,8);chave.castShadow=true;chave.shadow.mapSize.set(2048,2048);
  Object.assign(chave.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});chave.shadow.bias=-.0004;chave.shadow.radius=5;cena.add(chave);
  const recorte=new THREE.DirectionalLight(o.corRecorte||0x9fc3ff,o.recorte??1.8);recorte.position.set(-6,5,-7);cena.add(recorte);
  cena.add(new THREE.HemisphereLight(0xe6eeff,0x1a1d33,.55));
  let chao=null;if(o.chao!==false){chao=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({opacity:o.sombra??.35}));chao.rotation.x=-Math.PI/2;chao.position.y=o.chaoY??-3.78;chao.receiveShadow=true;cena.add(chao)}
  return {THREE,cena,cam,rd,chave,recorte,chao,canvas:cvs,
    /* câmera em órbita: ang (rad, 0 = de frente), alt (altura), dist, alvo [x,y,z] */
    orbita(ang,alt=.2,dist=20,alvo=[0,-.6,0]){cam.position.set(alvo[0]+Math.sin(ang)*dist,alvo[1]+alt+.8,alvo[2]+Math.cos(ang)*dist);cam.lookAt(...alvo)},
    desenha(al=1,X=0,Y=0,ww=W,hh=H){rd.render(cena,cam);x.save();x.globalAlpha=al;x.drawImage(cvs,X,Y,ww,hh);x.restore()}}}

const mat=(cor,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:cor,roughness:.38,clearcoat:.4,clearcoatRoughness:.3},o));
function sombra(m){m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return m}
function bola(r,sx,sy,sz,m){const e=new THREE.Mesh(new THREE.SphereGeometry(r,32,20),m);e.scale.set(sx,sy,sz);return e}
function capsula(r,comp,m){return new THREE.Mesh(new THREE.CapsuleGeometry(r,comp,8,16),m)}

/* luva 3D: eixo local +x = do pulso para os dedos, +y = lado do polegar, +z = para a câmera. Uma variante por formato de mão. */
function luva3d(){const L=mat(0xffffff,{roughness:.6,clearcoat:.15,sheen:.4,side:THREE.DoubleSide}),P=mat(0xd9dfec,{roughness:.55,side:THREE.DoubleSide}),g=new THREE.Group(),v={};
  const palma=()=>{const p=bola(1,.34,.32,.24,L);p.position.set(.42,0,0);return p};
  const punho=()=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.27,.31,.2,28),P);c.rotation.z=-Math.PI/2;c.position.set(.05,0,0);return c};
  const nos=ys=>ys.map(y=>{const b=bola(.14,1,1,.9,L);b.position.set(.7,y,.04);return b});
  const dedo=(cx,cy,ang,comp,r)=>{const d=capsula(r||.095,comp,L);d.rotation.z=ang-Math.PI/2;d.position.set(cx,cy,.02);return d};
  const polegarDentro=()=>{const d=capsula(.1,.2,L);d.rotation.z=.35;d.position.set(.48,.2,.15);return d};
  const add=(nome,parts)=>{const gg=new THREE.Group();parts.forEach(p=>gg.add(p));gg.add(palma(),punho());gg.visible=false;g.add(gg);v[nome]=gg};
  add('punho',[...nos([-.19,-.03,.13]),polegarDentro()]);
  add('aberta',[...[[-.5,1],[-.17,1.08],[.15,1.05],[.45,.92]].map(([a,l])=>dedo(.42+Math.cos(a)*.42*l,Math.sin(a)*.42*l,a,.26*l)),dedo(.36,.34,1.05,.2,.1)]);
  add('aponta',[dedo(.9,-.1,0,.42),...nos([.05,.18]),polegarDentro()]);
  add('paz',[dedo(.84,-.2,-.32,.38),dedo(.88,.02,.06,.38),...nos([.18]),polegarDentro()]);
  add('joinha',[...nos([-.19,-.03,.13]),(()=>{const d=capsula(.11,.26,L);d.position.set(.4,-.42,.04);return d})()]);
  g.formato=f=>{for(const n in v)v[n].visible=(n===(f||'punho'))};return sombra(g)}

function tenis3d(){const g=new THREE.Group(),B=mat(0xf4f4f6,{roughness:.5}),R=mat(0xff4d5e,{roughness:.45}),S=mat(0xd8dbe6,{roughness:.7});
  const corpo=bola(1,.5,.25,.36,B);corpo.position.set(.08,.04,.12);const sola=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.08,32),S);sola.scale.set(.52,1,.38);sola.position.set(.08,-.17,.12);
  const faixa=bola(1,.26,.07,.3,R);faixa.position.set(.06,.17,.2);faixa.rotation.z=-.25;g.add(corpo,sola,faixa);return sombra(g)}

/* mascote3d(P): o mesmo mascote do 2D, com volume. Usa as MESMAS poses (MASC_POSES) e o mesmo rosto (rostoMascote).
   m.pose(t,{pose, giro(rad, vira o corpo), pos:[x,y,z], s, ...qualquer campo de pose}); m.mix(t,A,B,u,o) = mascoteMix em 3D. */
export function mascote3d(P,o={}){const g=new THREE.Group(),raiz=new THREE.Group();raiz.add(g);P.cena.add(raiz);
  // corpo: caixa arredondada com o degradê do 2D (cor por vértice)
  const geo=new RoundedBoxGeometry(3,3.06,2.3,7,.62),pos=geo.attributes.position,c1=new THREE.Color(MASC.c1),c2=new THREE.Color(MASC.c2),c3=new THREE.Color(MASC.c3),cor=[],tc=new THREE.Color();
  for(let i=0;i<pos.count;i++){const u=cl((-pos.getX(i)/3+pos.getY(i)/3.06)/2+.5,0,1);tc.copy(u>.55?c2:c3).lerp(u>.55?c1:c2,u>.55?(u-.55)/.45:u/.55);cor.push(tc.r,tc.g,tc.b)}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cor,3));
  const corpo=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.25,clearcoat:1,clearcoatRoughness:.12}));corpo.castShadow=true;corpo.receiveShadow=true;corpo.position.y=1.53;
  // rosto: a parte da frente da própria superfície (decalque que acompanha a curva das bordas)
  const ni=geo.toNonIndexed(),pp=ni.attributes.position,nn=ni.attributes.normal,fp=[],fu=[];
  for(let i=0;i<pp.count;i+=3){let ok=true;for(let j=0;j<3;j++)if(nn.getZ(i+j)<.12)ok=false;if(!ok)continue;
    for(let j=0;j<3;j++){const X=pp.getX(i+j),Y=pp.getY(i+j);fp.push(X,Y,pp.getZ(i+j)+.004);fu.push((X+1.5)/3,(Y+1.53)/3.06)}}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));fg.computeVertexNormals();
  const fc=document.createElement('canvas');fc.width=1024;fc.height=1044;const fx=fc.getContext('2d'),tex=new THREE.CanvasTexture(fc);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const rosto=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({map:tex,transparent:true,roughness:.3,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  const corpoG=new THREE.Group();corpo.add(rosto);corpoG.add(corpo);corpoG.position.y=-1.53;g.add(corpoG); // pivô do achatamento no pé do corpo
  // membros (tubos refeitos a cada quadro) + luvas + tênis
  const mBraco=mat(MASC.braco,{roughness:.32,clearcoat:.6}),mPerna=[mat(MASC.c3,{roughness:.32,clearcoat:.6}),mat(MASC.braco,{roughness:.32,clearcoat:.6})];
  const tubos=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.BufferGeometry(),i<2?mBraco:mPerna[i-2]);m.castShadow=true;g.add(m);return m});
  const luvas=[luva3d(),luva3d()],tenis=[tenis3d(),tenis3d()];luvas.forEach(l=>g.add(l));tenis.forEach(t=>g.add(t));
  const p3=(px,py,pz)=>V(px*k,-py*k,pz);
  const zBraco=px=>.12+1.25*sm(1.95,1.25,Math.abs(px*k));
  function tubo(m,a,c,b,r){m.geometry.dispose();const cv=new THREE.QuadraticBezierCurve3(a,c,b);m.geometry=new THREE.TubeGeometry(cv,28,r,14,false);return cv}
  function braco(i,d,b){const sx=d*138,sy=-6,L1=105,L2=98,dir=a=>[d*Math.sin(a),Math.cos(a)];const u=dir(b.a1),E=[sx+u[0]*L1,sy+u[1]*L1],v=dir(b.a2),Hd=[E[0]+v[0]*L2,E[1]+v[1]*L2];
    const C=[2*E[0]-(sx+Hd[0])/2,2*E[1]-(sy+Hd[1])/2];const A=p3(sx,sy,0),Cc=p3(C[0],C[1],zBraco(C[0])),B=p3(Hd[0],Hd[1],zBraco(Hd[0]));
    const cv=tubo(tubos[i],A,Cc,B,.21),tg=cv.getTangent(1).normalize(),yy=new THREE.Vector3().crossVectors(V(0,0,1),tg).normalize(),zz=new THREE.Vector3().crossVectors(tg,yy).normalize();
    // rotação de verdade (base destra) + espelho pela escala: a mão esquerda é a direita refletida, sem torcer
    const lv=luvas[i];lv.position.copy(B).addScaledVector(tg,-.04);lv.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg,yy,zz));lv.scale.set(1,d,1);lv.formato(b.mao)}
  function pernas(p){const m=p.pernas||'parado';[-1,1].forEach((d,i)=>{const hx=d*62,hy=140;let kx=d*68,ky=250,fx=d*72,fy=330,kz=0,fz=0;
    if(m==='abertas'){kx=d*100;fx=d*128;fy=325}else if(m==='pulo'){kx=d*105;ky=215;fx=d*80;fy=280;kz=.4}else if(m==='sentado'){kx=d*110;ky=150;fx=d*112;fy=235;kz=1.6;fz=1.7}
    else if(m==='corre'){const ph=(p.fase||0)+(d>0?Math.PI:0),sw=Math.sin(ph),lift=Math.max(0,Math.cos(ph));fx=d*60;fy=330-lift*62;fz=sw*1.1;kx=d*62;ky=245-lift*30;kz=sw*.7+.3}
    const A=p3(hx,hy,0),B=p3(fx,fy,fz),Kp=p3(kx,ky,kz),Cc=V(2*Kp.x-(A.x+B.x)/2,2*Kp.y-(A.y+B.y)/2,2*Kp.z-(A.z+B.z)/2);tubo(tubos[2+i],A,Cc,B,.29);
    tenis[i].position.copy(p3(fx+d*14,fy+20,fz));tenis[i].scale.set(d,1,1)})}
  const api={grupo:raiz,corpo,
    aplica(t,p){const s=p.s||1;raiz.position.set(...(p.pos||[0,0,0]));raiz.scale.setScalar(s);raiz.rotation.y=p.giro||0;
      g.position.set(0,(p.pulo||0)*k,0);g.rotation.z=-(p.inclina||0);
      const sq=(p.estica||1)*(1+.012*Math.sin(t*2.4))*(1+(p.fala!==false&&window.FALA?bocaFala(t)*.02:0));corpoG.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
      rostoMascote(fx,t,p);tex.needsUpdate=true;
      braco(0,-1,p.bE||{a1:.28,a2:.12});braco(1,1,p.bD||{a1:.28,a2:.12});pernas(p);
      const pe=(p.pernas==='sentado')?-2.45:-3.78;if(P.chao)P.chao.position.y=raiz.position.y+pe*s},
    pose(t,o2={}){const p=Object.assign({},_mPose(t,o2.pose||'parado'),o2);this.aplica(t,p)},
    mix(t,A,B,u,o2={}){this.aplica(t,Object.assign({},o2,mascotePoseMix(t,A,B,u)))}};
  return api}

/* capa3d(P,id): a capa do jogo (c/<id>.jpg, a mesma do kit 2D) como um "cartucho" com espessura, brilho e sombra.
   const c=capa3d(P,"1145360"); await c.pronto; c.malha.rotation.y = ...; (largura 2, altura 3 unidades) */
export function capa3d(P,id,o={}){const w=o.w||2,h=w*1.5,esp=o.esp||.14,img=capa(id),tex=new THREE.Texture(img);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const lado=mat(o.borda||0x1b2140,{roughness:.4,clearcoat:.8}),frente=new THREE.MeshPhysicalMaterial({map:tex,roughness:.35,clearcoat:1,clearcoatRoughness:.08});
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,esp,4,.05),[lado,lado,lado,lado,frente,lado]);m.castShadow=true;P.cena.add(m);
  const pronto=new Promise(r=>{const f=()=>{tex.needsUpdate=true;r()};if(img.complete&&img.naturalWidth)f();else{img.addEventListener('load',f);img.addEventListener('error',r)}});
  return {malha:m,pronto}}
