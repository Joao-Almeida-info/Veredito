// Grava uma partida de Veredle no site (com o mock), quadro a quadro.
const {chromium}=require('playwright');const fs=require('fs');
const dir='/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/';
const out=dir+'apple/vd/';
const mockSrc=fs.readFileSync(dir+'chk/mock-supabase.js','utf8'),stubSrc=fs.readFileSync(dir+'chk/push-stub.js','utf8');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const SEED=`window.__pre={seed:function(o){[['app-1145350',1145350,'Hades II'],['app-462770',462770,'Pyre']].forEach(j=>o.db.game_steam.push({game_id:j[0],appid:j[1],name:j[2],dev:'Supergiant Games',release_year:2020,genres:['Ação'],cover_url:'https://cdn.steamstatic.com/'+j[1]+'.jpg',source:'auto',hidden:false,age_rating:'L',age_notes:[],is_free:false,price_initial:1000,price_final:1000,discount_percent:0,positive:90000,negative:1000,prices_checked_at:new Date().toISOString(),reviews_checked_at:new Date().toISOString()}))}};`;
const shots=[];let n=0;
(async()=>{const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true,colorScheme:'dark'});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.route(/supabase-js@.*supabase\.js/,r=>r.fulfill({contentType:'application/javascript',body:SEED+mockSrc}));
  await ctx.route(/steamstatic\.com|example\.com|s-microsoft\.com/,r=>{const u=r.request().url();
    for(const id of ['1145360','1145350','462770']) if(u.includes(id)&&fs.existsSync(dir+'capas/st/app-'+id+'.jpg')) return r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(dir+'capas/st/app-'+id+'.jpg')});
    r.fulfill({contentType:'image/png',body:PNG});});
  await ctx.addInitScript('window.__pushcfg={};'+stubSrc);
  const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('file://'+dir+'site/index.html');await p.waitForTimeout(1800);
  const snap=async(tag,k=1,gap=40)=>{for(let i=0;i<k;i++){const f=out+String(n++).padStart(3,'0')+'.jpg';await p.screenshot({path:f,type:'jpeg',quality:90});shots.push(tag);if(gap)await p.waitForTimeout(gap);}};
  await snap('home');
  await p.evaluate(()=>document.querySelector('.vdh [data-a=veredle]').click());
  await snap('abre',6,60);
  const palpite=async(txt,nome)=>{
    for(const ch of txt){await p.type('#vd-in',ch);await snap('tecla:'+ch,1,0);}
    await p.waitForTimeout(150);await snap('sug:'+nome);
    await p.evaluate(()=>document.querySelector('[data-a=vdpalp]').click());
    await snap('res:'+nome,7,70);
  };
  await palpite('elden','Elden Ring');
  await palpite('pyre','Pyre');
  await palpite('hades 2','Hades II');
  await palpite('hades','Hades');
  await snap('fim',5,120);
  fs.writeFileSync(out+'lista.json',JSON.stringify(shots));
  console.log('ok',n);await b.close();
})();
