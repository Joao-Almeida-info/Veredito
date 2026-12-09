// Grava uma partida de Veredle no site (com o mock), quadro a quadro.
const {chromium}=require('playwright');const fs=require('fs');
const dir='/tmp/claude-0/-home-claude/1ff3acf9-461e-589a-aaba-f725bb9132d0/scratchpad/';
const out=dir+'apple/bsd/';
const mockSrc=fs.readFileSync(dir+'chk/mock-supabase.js','utf8'),stubSrc=fs.readFileSync(dir+'chk/push-stub.js','utf8');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const SEED=`window.__pre={seed:function(o){[['app-1145350',1145350,'Hades II'],['app-462770',462770,'Pyre']].forEach(j=>o.db.game_steam.push({game_id:j[0],appid:j[1],name:j[2],dev:'Supergiant Games',release_year:2020,genres:['Ação'],cover_url:'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/'+j[1]+'/library_600x900.jpg',source:'auto',hidden:false,age_rating:'L',age_notes:[],is_free:false,price_initial:7999,price_final:5599,discount_percent:30,positive:90000,negative:1000,prices_checked_at:new Date().toISOString(),reviews_checked_at:new Date().toISOString()}))}};`;
const shots=[];let n=0;
(async()=>{const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5,colorScheme:'dark'});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await ctx.route(/supabase-js@.*supabase\.js/,r=>r.fulfill({contentType:'application/javascript',body:SEED+mockSrc}));
  await ctx.route(/steamstatic\.com|example\.com|s-microsoft\.com/,r=>{const u=r.request().url();
    for(const id of ['1145360','1145350','462770']) if(u.includes(id)&&fs.existsSync(dir+'capas/st/app-'+id+'.jpg')) return r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(dir+'capas/st/app-'+id+'.jpg')});
    r.fulfill({contentType:'image/png',body:PNG});});
  await ctx.addInitScript('window.__pushcfg={};'+stubSrc);
  const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
  await p.goto('file://'+dir+'site/index.html');await p.waitForTimeout(1800);
  const snap=async(tag,k=1,gap=40)=>{await p.evaluate(()=>{for(const e of document.querySelectorAll('p,div'))if(/^Versão de teste/.test(e.textContent.trim())&&e.children.length<3)e.remove()});for(let i=0;i<k;i++){const f=out+String(n++).padStart(3,'0')+'.jpg';await p.screenshot({path:f,type:'jpeg',quality:90});shots.push(tag);if(gap)await p.waitForTimeout(gap);}};
  await p.evaluate(()=>{for(const e of document.querySelectorAll('p,div'))if(/^Versão de teste/.test(e.textContent.trim())&&e.children.length<3)e.remove()});
  await snap('home');
  await p.click('#q'); await snap('foco',2,60);
  for(const ch of 'hades 2'){await p.type('#q',ch);await p.waitForTimeout(80);await snap('tecla:'+ch,1,0);}
  await p.waitForTimeout(250); await snap('sug',3,80);
  const href=await p.evaluate(()=>{const a=document.querySelector('#sug a,#sug [data-a],#sug li');return a?(a.getAttribute('href')||a.outerHTML.slice(0,200)):null});
  console.log('sug',href);
  await p.evaluate(()=>{const a=document.querySelector('#sug a')||document.querySelector('#sug [data-a]');a&&a.click()});
  await p.waitForTimeout(500); await snap('jogo',4,80);
  const alvo=await p.evaluate(()=>{const h=[...document.querySelectorAll('h2')].find(x=>/Onde comprar/.test(x.textContent));return 0});
  for(let y=1;y<=10;y++){await p.evaluate(v=>window.scrollTo(0,v),alvo*(1-Math.pow(1-y/10,3)));await snap('rola',1,30);}
  await p.waitForTimeout(200); await snap('precos',3,80);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-a=wish]')].find(x=>x.offsetParent&&/Avisar|Salvar na lista/.test(x.textContent));b&&b.click()}); await p.waitForTimeout(250);
  await snap('aviso',6,90);
  fs.writeFileSync(out+'lista.json',JSON.stringify(shots));
  console.log('ok',n);await b.close();
})();
