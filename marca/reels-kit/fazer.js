// Fábrica de reels: para cada pedido em fila/*.json, baixa as capas, grava o vídeo com som e publica em marca/videos.
// Narração opcional: "voz":{"falas":["frase",{"texto":"*ênfase*","t":3}],"velocidade":1.05} (ver voz.py e LEIAME).
// Pedido: {"nome":"duelo-terror","segundos":11.5,"html":"<!doctype html>...","som":{...receita de som.py...},"capas":["739630","381210"]}
// Roda no GitHub Actions (.github/workflows/reel.yml). Saída: marca/videos/veredito-auto-<nome>.mp4 (+ linha em publicar.txt)
// e marca/reels-kit/prontos/<nome>.jpg (folha de quadros para conferir) e <nome>.json (o pedido, com "status").
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const K=__dirname,RAIZ=path.resolve(K,'../..');
// capa: "appid" ou ["appid","url da capa"] (a url do banco, game_steam.cover_url, resolve jogos novos com caminho embaralhado)
const okImg=b=>b.length>5000&&((b[0]===0xFF&&b[1]===0xD8)||(b[0]===0x89&&b[1]===0x50)||(b[0]===0x52&&b[1]===0x49));
async function baixa(c){const [id,url]=Array.isArray(c)?[String(c[0]),c[1]]:[String(c),null];const f=path.join(K,'c',id+'.jpg');if(fs.existsSync(f))return null;
  if(!/^\d+$/.test(id))throw new Error('capa sem appid numérico: '+id);
  const base=`https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${id}/`;
  const us=[url,base+'library_600x900_2x.jpg',base+'library_600x900.jpg',base+'library_capsule.jpg'].filter(u=>u&&/^https:\/\/[a-z0-9.-]*steamstatic\.com\//.test(u));
  for(const u of us){try{const r=await fetch(u);if(r.ok){const b=Buffer.from(await r.arrayBuffer());if(okImg(b)){fs.writeFileSync(f,b);return null}}}catch(e){}}
  // plano B: imagem horizontal (fica estranha numa capa em pé, por isso avisa)
  for(const u of[base+'header.jpg']){try{const r=await fetch(u);if(r.ok){const b=Buffer.from(await r.arrayBuffer());if(okImg(b)){fs.writeFileSync(f,b);return 'capa '+id+' sem versão em pé: usei a horizontal (passe ["'+id+'","<cover_url do banco>"])'}}}catch(e){}}
  throw new Error('capa não encontrada na Steam: '+id+' (passe ["'+id+'","<cover_url do banco>"] em capas)')}
(async()=>{const fila=fs.readdirSync(path.join(K,'fila')).filter(f=>f.endsWith('.json'));
  for(const arq of fila){const p=JSON.parse(fs.readFileSync(path.join(K,'fila',arq),'utf8'));const nome=String(p.nome||arq.replace(/\.json$/,'')).toLowerCase().replace(/[^a-z0-9-]/g,'-').slice(0,40);
    const st={nome,status:'ok',erros:[]};
    try{const seg=Math.min(Math.max(+p.segundos||10,4),120);
      for(const c of p.capas||[]){const av=await baixa(c);if(av)st.erros.push(av)}
      const html=path.join(K,'_'+nome+'.html');let pagina=p.html;
      const vozWav=path.join(K,'_'+nome+'.voz.wav'),vozJson=path.join(K,'_'+nome+'.fala.json'),vozRec=path.join(K,'_'+nome+'.voz.rec.json');
      if(p.voz&&!p.soQuadros){ // narração: gera a fala antes de gravar e entrega os tempos de cada palavra à página (window.FALA)
        fs.writeFileSync(vozRec,JSON.stringify(Object.assign({},p.voz,{T:seg})));
        const vo=execFileSync('python3',[path.join(K,'voz.py'),vozRec,vozWav,vozJson]).toString().trim();if(!/^voz ok/.test(vo))throw new Error('voz: '+vo.slice(0,300));
        if(/passou do fim/.test(vo))st.erros.push('a narração passou do fim do vídeo: '+vo);st.voz=vo;
        const inj='<script>window.FALA='+fs.readFileSync(vozJson,'utf8')+'</script>';pagina=/<body[^>]*>/i.test(pagina)?pagina.replace(/<body[^>]*>/i,m=>m+inj):inj+pagina}
      else if(p.voz&&p.soQuadros&&p.voz.falaTeste){pagina='<script>window.FALA='+JSON.stringify(p.voz.falaTeste)+'</script>'+pagina}
      fs.writeFileSync(html,pagina);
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
      if(fs.existsSync(vozWav)) // voz por cima; a música abaixa sozinha quando alguém fala (sidechain)
        execFileSync('ffmpeg',['-v','error','-y','-i',mudo,'-i',wav,'-i',vozWav,'-filter_complex','[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=1.5,asplit=2[v1][v2];[1:a]aformat=sample_rates=44100:channel_layouts=stereo[m0];[m0][v1]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=350[m];[m][v2]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[a]','-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',final]);
      else execFileSync('ffmpeg',['-v','error','-y','-i',mudo,'-i',wav,'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',final]);
      // folha de conferência: 6 quadros
      const ts=[0,.15,.35,.55,.75,.95].map(f=>(f*seg).toFixed(2));const qs=[];
      for(const [i,t] of ts.entries()){const q=path.join(K,`_q${i}.jpg`);execFileSync('ffmpeg',['-v','error','-y','-ss',t,'-i',final,'-frames:v','1','-vf','scale=270:-1',q]);qs.push(q)}
      execFileSync('ffmpeg',['-v','error','-y',...qs.flatMap(q=>['-i',q]),'-filter_complex',qs.map((_,i)=>`[${i}]`).join('')+`hstack=${qs.length}`,path.join(K,'prontos',nome+'.jpg')]);
      const pub=path.join(RAIZ,'marca/videos/publicar.txt');const linhas=fs.readFileSync(pub,'utf8').split('\n').filter(Boolean);
      const v='veredito-auto-'+nome+'.mp4';if(!linhas.includes(v))linhas.push(v);fs.writeFileSync(pub,linhas.join('\n')+'\n');
      st.video='https://vereditogame.com.br/marca/videos/'+v;
      for(const f of[html,mudo,wav,rec,vozWav,vozJson,vozRec,...qs])fs.rmSync(f,{force:true});
    }catch(e){if(!(e&&e.ok)){st.status='falhou';st.erros.push(String(e.message||e).slice(0,800))}}
    fs.writeFileSync(path.join(K,'prontos',nome+'.json'),JSON.stringify(Object.assign({},p,{html:undefined},st),null,1));
    fs.rmSync(path.join(K,'fila',arq));console.log(nome,st.status,st.erros.join(' | '));
    if(process.env.GITHUB_ACTIONS){try{execFileSync('bash',[path.join(K,'publicar.sh'),nome],{stdio:'inherit'})}catch(e){console.log('publicar falhou: '+e.message)}} // cada vídeo sai assim que fica pronto
  }})();
