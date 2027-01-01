// Additive extension for the live Atenea Worker. No change to static assets.
function integratePyV(rows){
 const label='PyV · Principios y Valores'
 if(axes.genres.has(label))return
 const sig=s=>clean(s||'').split(' ').sort().join(' ')
 const aliases=new Map(), names=new Map(), titles=new Map(), matches=new Map()
 for(const [id,t,a] of rows){
   names.set(sig(a),a)
   for(const s of [t,t+' '+a,a+' '+t,t+' '+a.split(' ').reverse().join(' '),a.split(' ').reverse().join(' ')+' '+t]){
     if(s!==t)aliases.set(clean(s),id)
   }
   titles.set(sig(a)+'|'+clean(t),id)
 }
 for(const [s,n] of [['la razon de mi vida duarte de peron maria eva',2],['manual de zonceras argentinas bolsillo jauretche arturo m',157],['del poder al exilio peron juan domingo',29],['toponimia patagonica de etimologia araucana peron juan domingo',19]])aliases.set(s,9100000+n)
 for(const b of books){
   const t=clean(b.t||''), a=sig(b.author||b.a)
   const id=aliases.get(t)||aliases.get(t.replace(/ (19|20)\d\d$/,''))||aliases.get(clean((b.t||'').split(' -- ').slice(0,2).join(' ')))||(names.has(a)&&titles.get(a+'|'+t))
   if(id&&(!matches.has(id)||matches.get(id).downloadOnly))matches.set(id,b)
 }
 for(const [id,t,a,genres,year,sources] of rows){
   const tags=[...genres,label], editions=sources.map(([n,name])=>({id,t,a,g:genres[0],p:-1,format:'pdf',drive:true,group:genres[0]==='Revistas'?'Revistas':'Libros',key:'pyv:'+id,source:name,direct:'/api/pyv/'+n,pyvTags:tags,pyvYear:year,edition:'pyv-'+n}))
   let b=matches.get(id)
   if(b){
     b.pyvEditions=editions
     for(const tag of tags)if(!b.tags.includes(tag)){b.tags.push(tag);add(axes.genres,tag,b)}
     const name=known.get(sig(a))||a
     if(sig(b.author)!==sig(a)){
       if(!axes.authors.get(name)?.includes(b))add(axes.authors,name,b)
       b.a=name;b.author=name
     }
     b.search+=' '+norm([t,a,...tags].join(' '))
   }else{
     b={...editions[0],pyvEditions:editions.slice(1)}
     indexBook(b);books.push(b)
   }
 }
 refreshCatalog()
}
export function patch(h){
 const original=h,changes=[
 [" loadExtraShelf().catch("," const pyvShelf=loadExtraShelf().catch("],
 [" fetch('/colecciones.json').then("," let pyvSpanish; const pyvCollection=fetch('/colecciones.json').then("],
 [" loadSpanish().finally(startInternational)"," pyvSpanish=loadSpanish().finally(startInternational)"],
 ["}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')",
 " Promise.allSettled([pyvShelf,pyvCollection]).then(()=>pyvSpanish).catch(()=>{}).then(()=>fetch('/api/pyv')).then(r=>r.json()).then("+integratePyV.toString()+").catch(e=>console.warn('PyV',e))\n}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')"],
 [" let author=b.a.trim()"," if(b.pyvTags){tags.clear();for(const tag of b.pyvTags)tags.add(tag)}\n let author=b.a.trim()"],
 ["const year=(b.unipe","const year=b.pyvYear||(b.unipe"],
 [" const select=detailNode('select','','detailEdition');"," for(const x of b.pyvEditions||[])editions.push({label:x.source+' · PDF',value:x})\n const select=detailNode('select','','detailEdition');"],
 ["window.externalBook=(b,dl=false)=>{","window.externalBook=(b,dl=false)=>{\n if(b.pyvTags)return b.direct+(dl?'?descarga=1':'?view=1')"],
 ["   option('Abrir en CineMATE',","   if(!b.pyvTags)option('Abrir en CineMATE',"]
 ]
 for(const [a,b] of changes){
   if(h.split(a).length!==2)return original
   h=h.replace(a,()=>b)
 }
 return h

}
export function extend(base,{rows,refs}){
 return {...base,async fetch(req,env,ctx){
 const u=new URL(req.url),p=u.pathname
 if(p==='/api/pyv'||p.startsWith('/api/pyv/')){
   if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
   if(p==='/api/pyv')return Response.json(rows,{headers:{'Cache-Control':'public,max-age=900'}})
   const n=p.match(/^\/api\/pyv\/(\d+)$/)?.[1],ref=refs[n]
   if(!ref)return new Response(null,{status:404})
   const [id,doc]=ref
   const viewer=doc?'https://docs.google.com/document/d/'+id+'/preview':'https://drive.google.com/file/d/'+id+'/view'
   if(u.searchParams.has('view'))return Response.redirect(viewer,302)
   const download=doc?'https://docs.google.com/document/d/'+id+'/export?format=pdf':'https://drive.usercontent.google.com/download?export=download&confirm=t&id='+id
   try{
     const r=await fetch(download,{method:req.method,signal:AbortSignal.timeout(60000)})
     if(r.ok&&/application\/(pdf|octet-stream)/i.test(r.headers.get('content-type')||''))return new Response(r.body,{headers:{'Content-Type':'application/pdf','X-Content-Type-Options':'nosniff','Cache-Control':'private,no-store','Content-Disposition':(u.searchParams.has('descarga')?'attachment':'inline')+'; filename="PyV-'+n+'.pdf"'}})
     await r.body?.cancel()
   }catch{}
   return u.searchParams.has('descarga')?Response.redirect(viewer,302):new Response(null,{status:503})
 }
 const res=await base.fetch(req,env,ctx)
 if(req.method!=='GET'||!['/','/buscar','/index.html'].includes(p)||!res.ok||!res.headers.get('content-type')?.includes('text/html'))return res
 const headers=new Headers(res.headers)
 for(const k of ['content-length','content-encoding','etag'])headers.delete(k)
 return new Response(patch(await res.text()),{headers})
 }}
}
