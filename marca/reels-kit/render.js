// node render.js arquivo.html segundos saida.mp4
const {chromium}=require('playwright');const {spawn}=require('child_process');
const [file,secs,out]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
let alvo=file;if(file.includes('/')){alvo='_tmp_'+require('path').basename(file);require('fs').copyFileSync(file,alvo)}
await p.goto('file://'+process.cwd()+'/'+alvo);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.pronto||null);await p.waitForTimeout(500);
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-r','30',out],{stdio:['pipe','inherit','inherit']});
const N=Math.round(+secs*30);
for(let f=0;f<N;f++){await p.evaluate(t=>render(t),f/30);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(errs.join('\n')||'ok');if(alvo!==file)require('fs').rmSync(alvo,{force:true});await b.close()})();
