// node render.js arquivo.html segundos saida.mp4
const {chromium}=require('playwright');const {spawn}=require('child_process');
const [file,secs,out]=process.argv.slice(2);
const _http=require('http'),_fs=require('fs'),_path=require('path');const _MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.otf':'font/otf','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml'};
function servir(){return new Promise(ok=>{const s=_http.createServer((q,r)=>{const f=_path.join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));_fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':_MIME[_path.extname(f)]||'application/octet-stream'});r.end(d)})});s.listen(0,'127.0.0.1',()=>ok(s))})}
const ARGS={args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']};
(async()=>{const srv=await servir();const b=await chromium.launch(ARGS);const p=await b.newPage({viewport:{width:1080,height:1920}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
let alvo=file;if(file.includes('/')){alvo='_tmp_'+require('path').basename(file);require('fs').copyFileSync(file,alvo)}
await p.goto('http://127.0.0.1:'+srv.address().port+'/'+alvo);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.pronto||null);await p.waitForTimeout(500);
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-r','30',out],{stdio:['pipe','inherit','inherit']});
const N=Math.round(+secs*30);
for(let f=0;f<N;f++){await p.evaluate(t=>render(t),f/30);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(errs.join('\n')||'ok');if(alvo!==file)require('fs').rmSync(alvo,{force:true});await b.close();srv.close()})();
