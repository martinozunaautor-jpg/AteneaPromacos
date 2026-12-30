/* Literary catalog: read original public Drive TXT packs, no R2 duplication. */
let literatureCache=null;
const litCatalogIds=['11LSoLn5ntVdPi5VSZg0BoE0DXKCaMx3p','1gLc5sQjjG3LSJZNRqOn1qJEmg9889jjk'];
const litManifestCache=new Map();
const litStandalone=['seva-c3b4c4dc70c4d1681370','A la deriva','Horacio Quiroga','Cuentos','1nq4i3fHSqsInZkoqs1WJM4Qws71GcaVa',0,6364,'f16ba7964f7b5affa1fc37b9939c132c8c50b42de6a776964a801b7ffbaddac8'];
const litPackCache=new Map();
async function litDriveFile(id,limit,range){
 if(!/^[A-Za-z0-9_-]{15,100}$/.test(id))throw Error('Invalid Drive ID');
 const headers=range?{Range:'bytes='+range[0]+'-'+(range[0]+range[1]-1)}:{};
 const res=await fetch('https://drive.usercontent.google.com/download?id='+encodeURIComponent(id)+'&export=download',{headers});
 if(!res.ok||/text\/html/i.test(res.headers.get('content-type')||'')||Number(res.headers.get('content-length')||0)>limit)throw Error('Drive not available');
 const reader=res.body.getReader(), chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Drive file too large');chunks.push(value)}}finally{await reader.cancel().catch(()=>{})}
 const bytes=new Uint8Array(size);let pos=0;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.byteLength}
 if(range&&res.status===206){if(!res.headers.get('content-range')?.startsWith('bytes '+range[0]+'-'+(range[0]+range[1]-1)+'/'))throw Error('Invalid Drive range')}
 return {bytes,partial:res.status===206};
}
async function literatureRows(env){
 const now=Date.now();
 if(literatureCache&&now-literatureCache.time<60000)return literatureCache.rows;
 const manifests=await Promise.all(litCatalogIds.map(async id=>{
   try{
     const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode((await litDriveFile(id,4000000)).bytes));
     if(!Array.isArray(data.works)||data.works.length>100000)throw Error('Invalid literary catalog');
     litManifestCache.set(id,data.works);return data.works;
   }catch(e){if(litManifestCache.has(id))return litManifestCache.get(id);if(id===litCatalogIds[0])throw e;return []}
 }));
 const rows=[litStandalone,...manifests.flat().map(w=>[w.id,w.title,w.author,w.category,w.storage?.fileId,w.offsetBytes,w.lengthBytes,w.sha256])];
 const seen=new Set();
 const clean=rows.filter(r=>/^seva-[a-f0-9]{20}$/.test(r[0])&&typeof r[1]==='string'&&typeof r[2]==='string'&&!r[2].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('luis lopez nieves')&&r[3]==='Cuentos'&&typeof r[4]==='string'&&/^[A-Za-z0-9_-]{15,100}$/.test(r[4])&&Number.isSafeInteger(r[5])&&r[5]>=0&&Number.isSafeInteger(r[6])&&r[6]>0&&r[5]+r[6]<=2000000&&/^[a-f0-9]{64}$/.test(r[7])&&!seen.has(r[0])&&!!seen.add(r[0]));
 literatureCache={time:now,rows:clean};return clean;
}
async function literatureEndpoint(req,env,url){
 const headers={'Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff'};
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 try{
 const rows=await literatureRows(env);
 if(url.pathname==='/api/literatura/catalogo')return Response.json({items:rows.map(([id,title,author,category])=>({id,title,author,category,status:'published'}))},{headers});
 const m=url.pathname.match(/^\/api\/literatura\/textos\/(seva-[a-f0-9]{20})$/);
 const row=m&&rows.find(r=>r[0]===m[1]);if(!row)return new Response(null,{status:404,headers});
 let bytes;const cached=litPackCache.get(row[4]);
 if(cached&&Date.now()-cached.time<60000){bytes=cached.bytes.slice(row[5],row[5]+row[6])}
 else{
 const obj=await litDriveFile(row[4],2000000,[row[5],row[6]]);
 if(obj.partial)bytes=obj.bytes;
 else{bytes=obj.bytes.slice(row[5],row[5]+row[6]);if(litPackCache.size>=4)litPackCache.delete(litPackCache.keys().next().value);litPackCache.set(row[4],{bytes:obj.bytes,time:Date.now()})}
 }
 if(bytes.byteLength!==row[6])throw Error('Invalid length');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==row[7])throw Error('Invalid hash');
 return new Response(req.method==='HEAD'?null:bytes,{headers:{...headers,'Content-Type':'text/plain;charset=UTF-8','Cache-Control':'public,max-age=3600'}});
 }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}

/* Read-only Wikimedia portraits for named literary authors, with safe fallback. */
const litAuthorTitles={"Horacio Quiroga":"Horacio Quiroga","Manuel A. Alonso":"Manuel A. Alonso","Rafael Barrett":"Rafael Barrett","Teresa Wilms Montt":"Teresa Wilms Montt","Emilia Pardo Bazán":"Emilia Pardo Bazán","Ricardo Palma":"Ricardo Palma","Rubén Darío":"Rubén Darío","María de Zayas":"María de Zayas","Ricardo Güiraldes":"Ricardo Güiraldes","Manuel Payno":"Manuel Payno","Juan Manuel":"Don Juan Manuel","Fernán Caballero":"Fernán Caballero","Leopoldo Alas “Clarín”":"Leopoldo Alas","Baldomero Lillo":"Baldomero Lillo","Vicente Blasco Ibáñez":"Vicente Blasco Ibáñez","Manuel Gutiérrez Nájera":"Manuel Gutiérrez Nájera","Pedro Antonio de Alarcón":"Pedro Antonio de Alarcón","Gustavo Adolfo Bécquer":"Gustavo Adolfo Bécquer","Juan Valera":"Juan Valera","José Zorrilla":"José Zorrilla","Esteban Echeverría":"Esteban Echeverría","Amado Nervo":"Amado Nervo","Javier de Viana":"Javier de Viana"};
const litPortraitFallback={"Emilia Pardo Bazán":{"image":"https://upload.wikimedia.org/wikipedia/commons/5/59/Emilia_Pardo_Baz%C3%A1n.jpg","file":"Emilia Pardo Bazán.jpg","source":"https://commons.wikimedia.org/wiki/File:Emilia_Pardo_Baz%C3%A1n.jpg"},"Gustavo Adolfo Bécquer":{"image":"https://upload.wikimedia.org/wikipedia/commons/a/aa/GABecquer.jpg","file":"GABecquer.jpg","source":"https://commons.wikimedia.org/wiki/File:GABecquer.jpg"},"Manuel Gutiérrez Nájera":{"image":"https://upload.wikimedia.org/wikipedia/commons/9/97/MANUEL_GUTI%C3%89RREZ_NAJERA.jpg","file":"MANUEL GUTIÉRREZ NAJERA.jpg","source":"https://commons.wikimedia.org/wiki/File:MANUEL_GUTI%C3%89RREZ_NAJERA.jpg","credit":"Sergio Zaragoza Sicre · CC BY-SA 2.0"},"Vicente Blasco Ibáñez":{"image":"https://upload.wikimedia.org/wikipedia/commons/7/77/Blasco_Iba%C3%B1ez.jpg","file":"Blasco Ibañez.jpg","source":"https://commons.wikimedia.org/wiki/File:Blasco_Iba%C3%B1ez.jpg"},"Ricardo Palma":{"image":"https://upload.wikimedia.org/wikipedia/commons/b/b7/Ricardo_Palma.jpg","file":"Ricardo Palma.jpg","source":"https://commons.wikimedia.org/wiki/File:Ricardo_Palma.jpg"}};
let litAuthorPortraitCache=null;
async function literatureAuthors(){
 const now=Date.now();
 if(litAuthorPortraitCache&&now-litAuthorPortraitCache.time<86400000)return Response.json(litAuthorPortraitCache.data,{headers:{'Cache-Control':'public,max-age=86400'}});
 try{
 const u=new URL('https://es.wikipedia.org/w/api.php');
 u.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',prop:'pageimages|info|pageprops',inprop:'url',piprop:'thumbnail|name',pilicense:'free',pithumbsize:'500',redirects:'1',titles:Object.values(litAuthorTitles).join('|')});
 const resp=await fetch(u,{headers:{'User-Agent':'AteneaPromacos/1.0 (+https://ateneapromacos.martinozuna-autor.workers.dev/)'},cf:{cacheEverything:true,cacheTtl:86400}});
 if(!resp.ok)throw Error('Wikimedia unavailable');
 const q=(await resp.json()).query;if(!q?.pages)throw Error('Missing Wikipedia pages');
 const normalize=x=>String(x).normalize('NFC').replace(/_/g,' ').trim().toLowerCase();
 const redirects=new Map([...(q.normalized||[]),...(q.redirects||[])].map(x=>[normalize(x.from),normalize(x.to)]));
 const pages=new Map(q.pages.map(x=>[normalize(x.title),x]));
 const out={...litPortraitFallback};
 for(const [author,title] of Object.entries(litAuthorTitles)){
   let name=normalize(title);for(let i=0;i<5&&redirects.has(name);i++)name=redirects.get(name);
   const page=pages.get(name),src=page?.thumbnail?.source,file=page?.pageimage;
   if(!src||!file||page.pageprops?.disambiguation!==undefined||!/^https:\/\/upload\.wikimedia\.org\//.test(src))continue;
   if(/(?:portada|book|libro|firma|signature|escudo|coat.of.arms|tumba|grave|monumento|monument|casa|house|manuscrito|manuscript)/i.test(file))continue;
   if(!out[author])out[author]={image:src,file,source:page.fullurl};
 }
 litAuthorPortraitCache={time:now,data:out};
 return Response.json(out,{headers:{'Cache-Control':'public,max-age=86400'}});
 }catch{return Response.json(litPortraitFallback,{headers:{'Cache-Control':'no-store'}})}
}
