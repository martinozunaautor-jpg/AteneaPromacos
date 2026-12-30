/* Literary catalog: read original public Drive TXT packs, no R2 duplication. */
let literatureCache=null;
const litCatalogId='11LSoLn5ntVdPi5VSZg0BoE0DXKCaMx3p';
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
 let data;
 try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode((await litDriveFile(litCatalogId,4000000)).bytes))}catch(e){if(literatureCache)return literatureCache.rows;throw e}
 if(!Array.isArray(data.works)||data.works.length>100000)throw Error('Invalid literary catalog');
 const rows=[litStandalone,...data.works.map(w=>[w.id,w.title,w.author,w.category,w.storage?.fileId,w.offsetBytes,w.lengthBytes,w.sha256])];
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
