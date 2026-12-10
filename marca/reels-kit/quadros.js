// node quadros.js pagina.html t1,t2,... prefixo  -> PNGs 1080x1920 (prefixo-0.png, prefixo-1.png...)
const {chromium}=require('playwright');const [file,ts,pre]=process.argv.slice(2);
const _http=require('http'),_fs=require('fs'),_path=require('path');const _MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.otf':'font/otf','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
function servir(){return new Promise(ok=>{const s=_http.createServer((q,r)=>{const f=_path.join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));_fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':_MIME[_path.extname(f)]||'application/octet-stream'});r.end(d)})});s.listen(0,'127.0.0.1',()=>ok(s))})}
const ARGS={args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']};
(async()=>{const srv=await servir();const b=await chromium.launch(ARGS);const p=await b.newPage({viewport:{width:1080,height:1920}});const e=[];p.on('pageerror',x=>e.push(x.message));
let alvo=file;if(file.includes('/')){alvo='_tmp_'+require('path').basename(file);require('fs').copyFileSync(file,alvo)}
await p.goto('http://127.0.0.1:'+srv.address().port+'/'+alvo);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.pronto||null);await p.waitForTimeout(500);
for(const [i,t] of ts.split(',').entries()){await p.evaluate(t=>render(t),+t);await p.screenshot({path:pre+'-'+i+'.png'})}
console.log(e.join('\n')||'ok');if(alvo!==file)require('fs').rmSync(alvo,{force:true});await b.close();srv.close()})();
