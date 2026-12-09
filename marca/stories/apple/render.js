const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [f,T,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/'+f);await p.waitForTimeout(600);
const N=Math.round(+T*30);for(let i=0;i<N;i++){await p.evaluate(x=>setT(x),i/30);await p.screenshot({path:`${out}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});}
await b.close();console.log('ok',N);})();
