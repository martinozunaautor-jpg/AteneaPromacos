/* Server-only Literary catalog. Uses existing private R2 binding; never exposes storage keys or Drive IDs. */
let literatureCache=null;
const litPrefix='literatura/v1/';
async function literatureRows(env){
 const now=Date.now();
 if(literatureCache&&now-literatureCache.time<60000)return literatureCache.rows;
 const file=await env.MANUALES.get(litPrefix+'catalogo.json');
 if(!file)return [];
 const rows=await file.json();
 if(!Array.isArray(rows)||rows.length>100000)throw Error('Invalid literary catalog');
 const clean=rows.filter(r=>Array.isArray(r)&&r.length===8&&typeof r[0]==='string'&&/^seva-[a-f0-9]{20}$/.test(r[0])&&typeof r[1]==='string'&&typeof r[2]==='string'&&!r[2].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('luis lopez nieves')&&['Cuentos','Poemas','Minicuentos','Aforismos','Teatro','Otros textos','Arte de narrar'].includes(r[3])&&typeof r[4]==='string'&&/^[a-z0-9.-]+\.txt$/.test(r[4])&&Number.isSafeInteger(r[5])&&r[5]>=0&&Number.isSafeInteger(r[6])&&r[6]>0&&r[6]<=2000000&&/^[a-f0-9]{64}$/.test(r[7]));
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
 const obj=await env.MANUALES.get(litPrefix+row[4],{range:{offset:row[5],length:row[6]}});
 if(!obj)return new Response(null,{status:503,headers});
 const bytes=await obj.arrayBuffer();if(bytes.byteLength!==row[6])throw Error('Invalid length');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==row[7])throw Error('Invalid hash');
 return new Response(req.method==='HEAD'?null:bytes,{headers:{...headers,'Content-Type':'text/plain;charset=UTF-8','Cache-Control':'public,max-age=86400'}});
 }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}
