const base='https://www.elejandria.com'
const known={"20":"2799","76":"89","77":"92","83":"108","84":"109","87":"112","101":"130","107":"137","117":"3756","143":"180","146":"189","190":"248","223":"292","245":"1259","425":"549","428":"553","430":"3955","493":"658","714":"912","808":"1091","828":"1196","847":"1297","867":"1355","884":"3879","974":"1680","1076":"1973","1158":"2191","1171":"2230","1261":"2509","1290":"2598","1301":"4153","1531":"3390","1739":"4130","1756":"4195","1788":"4295","1790":"4302","1792":"4307","1797":"4326","1799":"4332","1855":"4510","1885":"4608","1886":"4613","1896":"4643","1924":"4729","1926":"4737","2083":"5192","2256":"5569","2383":"5840","2529":"6142","2650":"6393","2676":"6457","2760":"6646"}
const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&([aeiou])acute;/gi,'$1').replace(/&ntilde;/gi,'n').replace(/&(?:amp|nbsp|quot);/g,' ').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'')
function anchors(html){
 return [...html.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m=>[m[1].replace(/^https?:\/\/(?:www\.)?elejandria\.com\//,'/'),plain(m[2])])
}
async function page(path){
 const res=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(12000),cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':43200,'400-599':0}}})
 if(!res.ok)throw Error('HTTP '+res.status)
 return res.text()
}
export async function resolve([title,author,source,,,direct]){
 if(direct)return direct
 if(source.startsWith('https://pruebat.org/ver-libro/')){
  const res=await fetch(source,{redirect:'error',signal:AbortSignal.timeout(10000)})
  const pdf=(await res.text()).match(/href=["'](https:\/\/pruebat\.org\/biblioteca\/descargar\/pdf\/[^"']+)["']/i)
  if(!pdf)throw Error('Sin PDF')
  return pdf[1]
 }
 let path=new URL(source).pathname
 if(/^\/libros\/[a-z]$/.test(path)){
  const data=await page(path),links=anchors(data)
  const matches=links.filter(([url,text])=>/^\/libro\/[\w-]+\/[\w-]+\/\d+\/?$/.test(url)&&text===plain(title))
  const unique=[...new Set(matches.map(([url])=>url))]
  if(unique.length>1){
   const tokens=plain(author)
   path=unique.find(u=>plain(u.split('/')[3])===tokens||plain(u.split('/')[3].split('-').reverse().join(' '))===tokens)
  }else path=unique[0]
 }
 const id=path?.match(/^\/libro\/[^/?#]+\/[^/?#]+\/(\d+)\/?$/)?.[1]
 if(!id)throw Error('Obra sin identificar')
 let file=known[id]
 if(!file){
  const links=anchors(await page(path))
  const pdf=links.find(([url,text])=>url.startsWith('/libro/descargar/')&&text.includes('pdf'))
  if(!pdf)throw Error('Sin PDF')
  const ids=pdf[0].match(/\/(\d+)\/(\d+)\/?$/)
  if(ids?.[1]!==id)throw Error('Edición incorrecta')
  file=ids[2]
 }
 return base+'/libro/link_descarga_libro/'+id+'/'+file
}
export async function handle(request,catalog){
 const url=new URL(request.url),m=url.pathname.match(/^\/api\/libro\/(\d+)$/)
 const row=m&&catalog[Number(m[1])]
 if(!row?.[2]||!/^https:\/\/(www\.elejandria\.com|www\.argentina\.gob\.ar|pruebat\.org|pdf\.infolibros\.org)\//.test(row[2])||request.method!=='GET')return new Response(null,{status:404})
 let candidates=[row,...(row[7]||[]).map(u=>[row[0],row[1],u,-1,row[4],u.includes('/ver-libro/')?null:u])]
 if(url.searchParams.get('fuente')==='ar')candidates=candidates.filter(x=>x[5]?.startsWith('https://www.argentina.gob.ar/sites/default/files/'))
 if(url.searchParams.get('fuente')==='info')candidates=candidates.filter(x=>x[5]?.startsWith('https://pdf.infolibros.org/'))
 if(!candidates.length)return new Response(null,{status:404})
 for(const candidate of candidates)try{
  const fmt=candidate[8]||'pdf'
  const address=await resolve(candidate)
  let response
  for(let next=address,i=0;i<5;i++){
   const dest=new URL(next)
   if(dest.protocol!=='https:'||!['www.elejandria.com','www.argentina.gob.ar','pdf.infolibros.org','pruebat.org','cdn.pruebat.org'].includes(dest.hostname)||dest.port)throw Error('Destino externo')
   response=await fetch(next,{redirect:'manual',signal:AbortSignal.timeout(60000)})
   if(![301,302,303,307,308].includes(response.status))break
   next=new URL(response.headers.get('location'),next).href
  }
  if(response.status!==200||Number(response.headers.get('content-length'))>180000000)throw Error('PDF no disponible')
  const reader=response.body.getReader(),chunks=[]
  let total=0
  while(total<5){const {done,value}=await reader.read();if(done)break;chunks.push(value);total+=value.length}
  const head=new Uint8Array(await new Blob(chunks).slice(0,5).arrayBuffer())
  const magic={pdf:[37,80,68,70,45],epub:[80,75,3,4],doc:[208,207,17,224]}
  if(!magic[fmt]?.every((x,i)=>x===head[i])){await reader.cancel();throw Error('No es PDF')}
  const body=new ReadableStream({start(c){for(const b of chunks)c.enqueue(b)},async pull(c){const {done,value}=await reader.read();if(done)c.close();else if((total+=value.length)>180000000){await reader.cancel();c.error(Error('Tamaño excedido'))}else c.enqueue(value)},cancel(){return reader.cancel()}})
  return new Response(body,{headers:{'Content-Type':({pdf:'application/pdf',epub:'application/epub+zip',doc:'application/msword'})[fmt],'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row[0]+'.'+fmt),'Cache-Control':'private,max-age=86400','X-Content-Type-Options':'nosniff'}})
 }catch{}
 return new Response('El archivo no está disponible ahora.',{status:503,headers:{'Cache-Control':'no-store'}})
}
