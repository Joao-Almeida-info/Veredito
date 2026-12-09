// Serve a pasta scratchpad por http (módulos ES não carregam em file://) e grava os quadros.
// uso: node render3.js pagina.html T saida [t1 t2 ... só prévia]
const {chromium}=require('playwright');const fs=require('fs');const http=require('http');const path=require('path');
const ROOT=path.resolve(__dirname,'..');
const MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);
  let f=p.startsWith('/mnt/')?p:path.join(ROOT,p);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(d);});});
const PORT=+(process.env.PORT||8765);srv.listen(PORT,async()=>{
  const [pg,T,out,...prev]=process.argv.slice(2);
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1080,height:1920}});
  p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text())});p.on('pageerror',e=>console.log('PAGEERR',e.message));
  await p.goto('http://127.0.0.1:'+PORT+'/apple/'+pg.replace('.html?','.html?'));await p.waitForFunction(()=>window.pronto===true,null,{timeout:60000});
  if(prev.length){for(const t of prev){await p.evaluate(x=>setT(+x),t);await p.screenshot({path:`/tmp/pv_${t}.jpg`,type:'jpeg',quality:85});}}
  else{fs.mkdirSync(out,{recursive:true});const N=Math.round(+T*30);
    for(let i=0;i<N;i++){await p.evaluate(x=>setT(x),i/30);await p.screenshot({path:`${out}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});}
    console.log('ok',N);}
  await b.close();srv.close();
});
