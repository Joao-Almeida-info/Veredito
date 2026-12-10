// node quadros.js pagina.html t1,t2,... prefixo  -> PNGs 1080x1920 (prefixo-0.png, prefixo-1.png...)
const {chromium}=require('playwright');const [file,ts,pre]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});const e=[];p.on('pageerror',x=>e.push(x.message));
let alvo=file;if(file.includes('/')){alvo='_tmp_'+require('path').basename(file);require('fs').copyFileSync(file,alvo)}
await p.goto('file://'+process.cwd()+'/'+alvo);await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>window.pronto||null);await p.waitForTimeout(500);
for(const [i,t] of ts.split(',').entries()){await p.evaluate(t=>render(t),+t);await p.screenshot({path:pre+'-'+i+'.png'})}
console.log(e.join('\n')||'ok');if(alvo!==file)require('fs').rmSync(alvo,{force:true});await b.close()})();
