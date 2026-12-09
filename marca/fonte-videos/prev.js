// node prev.js arquivo.html t1 t2 ... -> f<t>.jpg + sheet.jpg
const {chromium}=require('playwright');const {execSync}=require('child_process');
(async()=>{const [file,...r]=process.argv.slice(2);const ts=r.map(Number);const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/'+file);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
for(const t of ts){await p.evaluate(t=>render(t),t);await p.screenshot({path:'f'+t+'.jpg',type:'jpeg',quality:70})}
console.log(errs.join('\n')||'ok');await b.close();execSync('python3 sheet.py '+ts.join(' '))})();
