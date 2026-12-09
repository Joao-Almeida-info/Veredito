// Fábrica de reels: para cada pedido em fila/*.json, baixa as capas, grava o vídeo com som e publica em marca/videos.
// Pedido: {"nome":"duelo-terror","segundos":11.5,"html":"<!doctype html>...","som":{...receita de som.py...},"capas":["739630","381210"]}
// Roda no GitHub Actions (.github/workflows/reel.yml). Saída: marca/videos/veredito-auto-<nome>.mp4 (+ linha em publicar.txt)
// e marca/reels-kit/prontos/<nome>.jpg (folha de quadros para conferir) e <nome>.json (o pedido, com "status").
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const K=__dirname,RAIZ=path.resolve(K,'../..');
async function baixa(id){const f=path.join(K,'c',id+'.jpg');if(fs.existsSync(f))return;
  if(!/^\d+$/.test(id))throw new Error('capa sem appid numérico: '+id);
  for(const u of[`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900_2x.jpg`,`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`,`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`]){
    const r=await fetch(u);if(r.ok){fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()));return}}
  throw new Error('capa não encontrada na Steam: '+id)}
(async()=>{const fila=fs.readdirSync(path.join(K,'fila')).filter(f=>f.endsWith('.json'));
  for(const arq of fila){const p=JSON.parse(fs.readFileSync(path.join(K,'fila',arq),'utf8'));const nome=String(p.nome||arq.replace(/\.json$/,'')).toLowerCase().replace(/[^a-z0-9-]/g,'-').slice(0,40);
    const st={nome,status:'ok',erros:[]};
    try{const seg=Math.min(Math.max(+p.segundos||10,4),45);
      for(const id of p.capas||[])await baixa(String(id));
      const html=path.join(K,'_'+nome+'.html');fs.writeFileSync(html,p.html);
      if(Array.isArray(p.quadros)&&p.quadros.length){ // imagens paradas (posts, cartões): prontos/<nome>-<i>.png
        const o=execFileSync('node',[path.join(K,'quadros.js'),path.basename(html),p.quadros.map(Number).join(','),path.join(K,'prontos',nome)],{cwd:K}).toString().trim();
        if(o!=='ok')st.erros.push('erros na página: '+o.slice(0,500));
        st.imagens=p.quadros.map((_,i)=>'marca/reels-kit/prontos/'+nome+'-'+i+'.png');
        if(p.soQuadros){fs.rmSync(html,{force:true});throw {ok:true}}}
      const mudo=path.join(K,'_'+nome+'.mp4'),wav=path.join(K,'_'+nome+'.wav'),rec=path.join(K,'_'+nome+'.som.json');
      const out=execFileSync('node',[path.join(K,'render.js'),path.basename(html),String(seg),mudo],{cwd:K}).toString().trim();
      if(out!=='ok')st.erros.push('erros na página: '+out.slice(0,500));
      fs.writeFileSync(rec,JSON.stringify(Object.assign({T:seg},p.som||{},{T:seg})));
      execFileSync('python3',[path.join(K,'som.py'),rec,wav]);
      const final=path.join(RAIZ,'marca/videos','veredito-auto-'+nome+'.mp4');
      execFileSync('ffmpeg',['-v','error','-y','-i',mudo,'-i',wav,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',final]);
      // folha de conferência: 6 quadros
      const ts=[0,.15,.35,.55,.75,.95].map(f=>(f*seg).toFixed(2));const qs=[];
      for(const [i,t] of ts.entries()){const q=path.join(K,`_q${i}.jpg`);execFileSync('ffmpeg',['-v','error','-y','-ss',t,'-i',final,'-frames:v','1','-vf','scale=270:-1',q]);qs.push(q)}
      execFileSync('ffmpeg',['-v','error','-y',...qs.flatMap(q=>['-i',q]),'-filter_complex',qs.map((_,i)=>`[${i}]`).join('')+`hstack=${qs.length}`,path.join(K,'prontos',nome+'.jpg')]);
      const pub=path.join(RAIZ,'marca/videos/publicar.txt');const linhas=fs.readFileSync(pub,'utf8').split('\n').filter(Boolean);
      const v='veredito-auto-'+nome+'.mp4';if(!linhas.includes(v))linhas.push(v);fs.writeFileSync(pub,linhas.join('\n')+'\n');
      st.video='https://vereditogame.com.br/marca/videos/'+v;
      for(const f of[html,mudo,wav,rec,...qs])fs.rmSync(f,{force:true});
    }catch(e){if(!(e&&e.ok)){st.status='falhou';st.erros.push(String(e.message||e).slice(0,800))}}
    fs.writeFileSync(path.join(K,'prontos',nome+'.json'),JSON.stringify(Object.assign({},p,{html:undefined},st),null,1));
    fs.rmSync(path.join(K,'fila',arq));console.log(nome,st.status,st.erros.join(' | '))}})();
