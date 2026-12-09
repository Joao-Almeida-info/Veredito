const {chromium}=require('playwright');
(async()=>{const [f,...ts]=process.argv.slice(2);const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/'+f);await p.waitForTimeout(400);
for(const t of ts){await p.evaluate(x=>setT(+x),t);await p.screenshot({path:`/tmp/pv_${t}.jpg`,type:'jpeg',quality:80});}
await b.close();})();
