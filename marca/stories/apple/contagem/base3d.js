import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const W=1080,H=1920;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
R.setPixelRatio(location.search.includes('rapido')?1:2);R.setSize(W,H);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.outputColorSpace=THREE.SRGBColorSpace;
R.domElement.style.zIndex=1;const _ref=document.getElementById('cv-ref');document.body.insertBefore(R.domElement,_ref||document.body.firstChild.nextSibling);
const S=new THREE.Scene();
S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),0.04).texture;
S.environmentIntensity=0.9;
const C=new THREE.PerspectiveCamera(26,W/H,4,700);
const key=new THREE.DirectionalLight(0xffffff,1.2);key.position.set(-30,60,40);S.add(key);
S.add(new THREE.AmbientLight(0xffffff,.25));
const TL=new THREE.TextureLoader();
const tex=u=>{const t=TL.load(u);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;};
// ---------- utilidades de forma ----------
function rrect(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function slab(w,h,depth,r,bev){const g=new THREE.ExtrudeGeometry(rrect(w-2*bev,h-2*bev,Math.max(.01,r-bev)),{depth:depth-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:6,curveSegments:16});g.translate(0,0,-(depth-2*bev)/2);return g;}
function face(w,h,r,map){const g=new THREE.ShapeGeometry(rrect(w,h,r),24);const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,toneMapped:false}));}
const alu=new THREE.MeshPhysicalMaterial({color:0xd3d6db,metalness:1,roughness:.32,clearcoat:.3,clearcoatRoughness:.4});
const aluD=new THREE.MeshPhysicalMaterial({color:0xb9bdc4,metalness:1,roughness:.4});
const black=new THREE.MeshPhysicalMaterial({color:0x07080a,metalness:0,roughness:.08,clearcoat:1,clearcoatRoughness:.05});
const keyM=new THREE.MeshStandardMaterial({color:0x17191d,roughness:.55,metalness:.1});
// ---------- notebook (cm) ----------
const lap=new THREE.Group();S.add(lap);
const base=new THREE.Mesh(slab(31,21.5,1.15,1.3,.35),alu);base.rotation.x=-Math.PI/2;lap.add(base);
const well=new THREE.Mesh(new THREE.ShapeGeometry(rrect(27.2,11.4,.6),8),new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:.7}));
well.rotation.x=-Math.PI/2;well.position.set(0,.60,-3.6);lap.add(well);
const kg=new THREE.BoxGeometry(1.55,.18,1.55);const KN=14*6;const keys=new THREE.InstancedMesh(kg,keyM,KN);const m4=new THREE.Matrix4();let n=0;
for(let r=0;r<6;r++)for(let c=0;c<14;c++){m4.makeTranslation(-12.65+c*1.95,.66,-8.3+r*1.9);keys.setMatrixAt(n++,m4);}lap.add(keys);
const pad=new THREE.Mesh(new THREE.ShapeGeometry(rrect(12.5,7.8,.7),12),new THREE.MeshPhysicalMaterial({color:0xc6cad0,metalness:.9,roughness:.45}));
pad.rotation.x=-Math.PI/2;pad.position.set(0,.60,6.3);lap.add(pad);
const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,25,24),new THREE.MeshStandardMaterial({color:0x2a2c31,metalness:.6,roughness:.4}));
hinge.rotation.z=Math.PI/2;hinge.position.set(0,.55,-10.45);lap.add(hinge);
const lidP=new THREE.Group();lidP.position.set(0,.55,-10.45);lap.add(lidP);
const lid=new THREE.Mesh(slab(31,21,.55,1.3,.18),alu);lid.position.set(0,10.55,0);lidP.add(lid);
const bez=new THREE.Mesh(new THREE.ShapeGeometry(rrect(30.4,20.4,1.0),16),black);bez.position.set(0,10.55,.30);lidP.add(bez);
const scrT=tex('../carr/inicio-d.png');
const scr=face(29.0,18.12,.45,scrT);scr.position.set(0,10.85,.33);lidP.add(scr);
const logoB=face(2.6,2.6,.6,tex('../logo/veredito-icone.png'));logoB.position.set(0,11,-.31);logoB.rotation.y=Math.PI;lidP.add(logoB);
const cam=new THREE.Mesh(new THREE.CircleGeometry(.13,16),new THREE.MeshBasicMaterial({color:0x111}));cam.position.set(0,20.15,.34);lidP.add(cam);
// ---------- celular ----------
const ph=new THREE.Group();S.add(ph);
const body=new THREE.Mesh(slab(7.2,15.2,.82,1.15,.2),new THREE.MeshPhysicalMaterial({color:0x8d93a0,metalness:1,roughness:.25}));ph.add(body);
const pglass=new THREE.Mesh(new THREE.ShapeGeometry(rrect(7.0,15.0,1.05),24),black);pglass.position.z=.43;ph.add(pglass);
const pscr=face(6.7,14.55,.9,tex('../carr/inicio-m.png'));pscr.position.z=.45;ph.add(pscr);
pscr.material.map.repeat.set(1,14.55/6.7/(2532/1170));pscr.material.map.offset.set(0,1-pscr.material.map.repeat.y);
const isl=new THREE.Mesh(new THREE.ShapeGeometry(rrect(1.9,.55,.27),8),new THREE.MeshBasicMaterial({color:0x000}));isl.position.set(0,6.75,.47);ph.add(isl);
const pback=new THREE.Mesh(new THREE.ShapeGeometry(rrect(7.0,15.0,1.05),24),new THREE.MeshPhysicalMaterial({color:0x2c4a8f,metalness:.2,roughness:.35,clearcoat:1}));pback.position.z=-.43;pback.rotation.y=Math.PI;ph.add(pback);
const bump=new THREE.Mesh(slab(3.1,3.1,.25,.8,.08),new THREE.MeshPhysicalMaterial({color:0x2a3f73,metalness:.3,roughness:.3,clearcoat:1}));bump.position.set(1.5,5.6,-.5);ph.add(bump);
for(const [x,y] of [[.85,6.25],[.85,4.95],[2.15,5.6]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.18,32),black);l.rotation.x=Math.PI/2;l.position.set(x,y,-.66);ph.add(l);}
// ---------- sombras suaves (manchas) ----------
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const gr=g.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,'rgba(20,24,40,.55)');gr.addColorStop(1,'rgba(20,24,40,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);return t;})();
const mkSh=(w,d)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false,toneMapped:false}));m.rotation.x=-Math.PI/2;S.add(m);return m;};
const shL=mkSh(46,30), shP=mkSh(14,10);
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)), u=(t,a,b)=>cl((t-a)/(b-a),0,1);
const io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, eo=x=>1-Math.pow(1-x,3), sm=x=>x*x*(3-2*x);
const bk=x=>{const c=1.70158,d=c+1;return 1+d*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const L=(a,b,k)=>a+(b-a)*k, V3=(x,y,z)=>new THREE.Vector3(x,y,z), D=THREE.MathUtils.degToRad;
function camKeys(K,t){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const A=K[i],B=K[i+1],k=io(u(t,A[0],B[0]));
  const v=A.map((x,j)=>L(x,B[j],k));const tg=V3(v[1],v[2],v[3]),d=v[4],el=D(v[5]),az=D(v[6]);
  C.position.set(tg.x+d*Math.cos(el)*Math.sin(az),tg.y+d*Math.sin(el),tg.z+d*Math.cos(el)*Math.cos(az));C.up.set(0,1,0);C.lookAt(tg);
  C.setViewOffset(W,H,0,-v[7]*H,W,H);}
function camGlide(obj,ax,ay,bx,by,dist,offx,offy,e){
  obj.updateWorldMatrix(true,false);
  const p=V3(L(ax,bx,e),L(ay,by,e),0).applyMatrix4(obj.matrixWorld);
  const eye=V3(L(ax,bx,e)+offx,L(ay,by,e)+offy,dist).applyMatrix4(obj.matrixWorld);
  C.position.copy(eye);C.up.set(0,1,0);C.lookAt(p);C.clearViewOffset();}
function camOrbit(tg,d,el,az,oy){C.position.set(tg.x+d*Math.cos(D(el))*Math.sin(D(az)),tg.y+d*Math.sin(D(el)),tg.z+d*Math.cos(D(el))*Math.cos(D(az)));C.up.set(0,1,0);C.lookAt(tg);
  if(oy)C.setViewOffset(W,H,0,-oy*H,W,H);else C.clearViewOffset();}
const texM=u=>{const t=tex(u);t.repeat.set(1,14.55/6.7/(2532/1170));t.offset.set(0,1-t.repeat.y);return t;};
const FLOOR=-16;
function render(){C.updateProjectionMatrix();R.render(S,C);}
export {THREE,W,H,R,S,C,tex,texM,rrect,slab,face,alu,black,lap,lidP,scr,ph,pscr,pback,bump,body,shL,shP,mkSh,blob,
  cl,u,io,eo,sm,bk,L,V3,D,camKeys,camGlide,camOrbit,FLOOR,render};
