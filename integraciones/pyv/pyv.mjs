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
   const variants={
     'el poema del robot': [177,'leopoldo marechal'],
     'merechal leopoldo el banquete de severo arcangelo':[175,'leopoldo marechal'],
     'el derecho y la soberania argentina':[120,'arturo e sampay'],
     'los profetas del odio y la yapa primera parte los profetas del odio':[151,'arturo jauretche'],
     'apuntes de historia militar':[28,'mayo peron']
   }
 for(const b of books){
   const t=clean(b.t||''), a=sig(b.author||b.a)
   const variant=variants[t]
   const id=(variant&&variant[1]===a&&9100000+variant[0])||aliases.get(t)||aliases.get(t.replace(/ (19|20)\d\d$/,''))||aliases.get(clean((b.t||'').split(' -- ').slice(0,2).join(' ')))||(names.has(a)&&titles.get(a+'|'+t))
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
       const prior=axes.authors.get(b.author)
       if(prior){const at=prior.indexOf(b);if(at>=0)prior.splice(at,1);if(!prior.length)axes.authors.delete(b.author)}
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
 ['<button id="paideia">Paideia</button>','<button id="paideia">Paideia</button><button id="pyv" type="button" title="Principios y Valores">PyV</button>'],
 ['</style><nav><button id="home"',`
 #bookDetail button.detailAuthor{background:none;border:0;padding:0;text-align:left;cursor:pointer}
 #bookDetail button.detailAuthor:hover,#bookDetail button.detailAuthor:focus-visible{text-decoration:underline;text-underline-offset:4px}
 #pyvCount{margin-left:auto;font:14px Arial;color:#e7c27e;white-space:nowrap}
 @media(max-width:500px){
 #libraryCatalog nav:has(#pyv){margin-inline:3vw;gap:0;justify-content:space-between}
 #libraryCatalog nav:has(#pyv) button{font-size:3.02vw}
 #libraryCatalog nav:has(#pyv) #saved svg{display:none}
 #pyvCount{font-size:11px;letter-spacing:1px}
 #pyvCount:before,#pyvCount:after{display:none!important}
 .bar:has(#pyvCount) h2{white-space:nowrap;font-size:clamp(17px,5vw,21px)}
 }
 </style><nav><button id="home"`],
 [" if(mode==='paideia'){",` if(mode==='pyv'){
  $('#jump').hidden=true
  const group=axes.genres.get('PyV · Principios y Valores')
  if(!group){
    main.append(el('p',pyvFailed?'No se pudo cargar la colección.':'Cargando Principios y Valores…'))
    if(pyvFailed)main.append(action('Reintentar',()=>location.reload()))
    return
  }
  const items=group.filter(matches)
  if(!items.length){main.append(el('p','No hay coincidencias.'));return}
  shelf('Principios y Valores',items,true)
  const count=el('small',items.length+(items.length===1?' ficha':' fichas'));count.id='pyvCount'
  main.querySelector('.bar').append(count)
  return
 }
 if(mode==='paideia'){`],
 ["let selected='',previousY=0","let pyvFailed=false;let selected='',previousY=0"],
 ["author=detailNode('p',b.a,'detailAuthor')","author=detailNode(b.author&&axes.authors.has(b.author)?'button':'p',b.a,'detailAuthor')"],
 [" title.id='detailTitle';intro.append(title,author,meta)",` if(author.tagName==='BUTTON'){
   author.type='button'
   author.title='Ver todas las obras de '+b.author
   author.onclick=()=>{
     closeDetail()
     clearTimeout(searchTimer)
     mode='authors';theme=q.value='';selected=b.author;depth=10
     history.pushState(locationState(),'',location.pathname+location.search)
     render()
     main.scrollIntoView({block:'start',behavior:'instant'})
     main.querySelector('.lit-author-back')?.focus({preventScroll:true})
   }
 }
 title.id='detailTitle';intro.append(title,author,meta)`],
 ["if(section==='authors'&&target&&!activeAuthor)requested=target;","if(section==='authors'&&target&&activeAuthor!==resolveName(target))requested=target;"],

 ["async function pdfBook(raw){","async function pdfBook(raw,remoteSignal){"],
 ["const doc=await engine.getDocument({data:new Uint8Array(raw),isEvalSupported:false,useWasm:false,useWorkerFetch:false}).promise;",`const source=remoteSignal?{url:raw,disableStream:true,disableAutoFetch:true,rangeChunkSize:2097152}:{data:new Uint8Array(raw)};
 const task=engine.getDocument({...source,isEvalSupported:false,useWasm:false,useWorkerFetch:false});
 const cancel=()=>task.destroy().catch(()=>{});
 remoteSignal?.addEventListener('abort',cancel,{once:true});
 let doc;
 try{doc=await task.promise}finally{remoteSignal?.removeEventListener('abort',cancel)}`],
 ["  let blob=local,cache",`  let blob=local,cache,book
  if(!local&&b.pyvTags&&b.direct==='/api/pyv/128'){
   note.textContent='Abriendo por páginas…'
   book=await pdfBook(b.direct,signal)
   requireActive(signal)
   copy=b.direct+'?descarga=1';el('savePDF').disabled=false
  }else{`],
 ["  const book=await archiveBook(await blob.arrayBuffer()", "  book=await archiveBook(await blob.arrayBuffer()"],
 ["  if(signal.aborted||token!==version){book.close", "  }\n  if(signal.aborted||token!==version){book.close"],
 ["function savePDF(){", "function savePDF(){\n if(typeof copy==='string'){const link=document.createElement('a');link.href=copy;link.download=works[kind].name+'.pdf';link.click();return}"],

 [" loadExtraShelf().catch("," const pyvShelf=loadExtraShelf().catch("],
 [" fetch('/colecciones.json').then("," let pyvSpanish; const pyvCollection=fetch('/colecciones.json').then("],
 [" loadSpanish().finally(startInternational)"," pyvSpanish=loadSpanish().finally(startInternational)"],
 ["}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')",
 " Promise.allSettled([pyvShelf,pyvCollection]).then(()=>pyvSpanish).catch(()=>{}).then(()=>fetch('/api/pyv')).then(r=>r.json()).then("+integratePyV.toString()+").catch(e=>{console.warn('PyV',e);pyvFailed=true;if(mode==='pyv')render()})\n}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')"],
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
     const ranged=n==='128'&&!u.searchParams.has('descarga')
     const range=ranged&&req.headers.get('Range')
     if(range&&!/^bytes=\d+-\d*$/.test(range))return new Response(null,{status:416})
     const r=await fetch(download,{method:req.method,headers:range?{Range:range}:{},signal:AbortSignal.timeout(60000)})
     const part=r.headers.get('Content-Range')
     if(range&&(!part||r.status!==206)){await r.body?.cancel();return new Response(null,{status:502})}
     if(r.ok&&/application\/(pdf|octet-stream)/i.test(r.headers.get('content-type')||''))return new Response(r.body,{status:r.status,headers:{...(ranged?{'Accept-Ranges':'bytes'}:{}),...(part?{'Content-Range':part}:{}),'Content-Type':'application/pdf','X-Content-Type-Options':'nosniff','Cache-Control':'private,no-store','Content-Disposition':(u.searchParams.has('descarga')?'attachment':'inline')+'; filename="PyV-'+n+'.pdf"'}})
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
