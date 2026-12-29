/* Fixed, paginated individual-book view. No catalog or reader layout changes. */
const detailDialog=document.getElementById('bookDetail'),detailBody=document.getElementById('detailBody')
const detailCache=new Map()
let detailGeneration=0,detailController,detailOrigin,detailObserver
let detailIndexPromise
const detailIndex=()=>detailIndexPromise??=fetch('literatura.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
function detailNode(tag,text='',cl=''){const n=document.createElement(tag);n.textContent=text;n.className=cl;return n}
function closeDetail(){if(detailDialog.open)detailDialog.close()}
document.getElementById('closeDetail').onclick=closeDetail
detailDialog.addEventListener('close',()=>{detailController?.abort();++detailGeneration;detailObserver?.disconnect();document.documentElement.classList.remove('detail-open');detailOrigin?.focus({preventScroll:true})})
function iconButton(label,path,cl=''){const b=detailNode('button','',cl);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';return b}
function safeReference(label,url){try{const u=new URL(url);if(u.protocol!=='https:'||!(/^([a-z-]+)\.wikipedia\.org$/.test(u.hostname)||['www.wikidata.org','www.elejandria.com','www.argentina.gob.ar','pdf.infolibros.org','pruebat.org','www.gutenberg.org'].includes(u.hostname)))return null;return {label,url:u.href}}catch{return null}}
function detailAPI(host,params,signal){
 const url=new URL('https://'+host+'/w/api.php');for(const [k,v] of Object.entries({format:'json',origin:'*',...params}))url.searchParams.set(k,v)
 return fetch(url,{signal}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})
}
function authorConfirmed(name,text){
 const tokens=norm(name).split(/[^a-z0-9]+/).filter(x=>x.length>2&&!['del','los','las','hermanos'].includes(x))
 const words=new Set(norm(text).split(/[^a-z0-9]+/))
 return tokens.length&&tokens.filter(x=>words.has(x)).length>=Math.min(2,tokens.length)
}
function extractSections(text){
 const output=[];let current={title:'Introducción',text:''}
 for(const line of text.split('\n')){const m=line.match(/^={2,}\s*(.*?)\s*={2,}$/);if(m){if(current.text.trim())output.push(current);current={title:m[1],text:''}}else current.text+=' '+line}
 if(current.text.trim())output.push(current)
 return output
}
const brief=(text,n=45)=>{const w=String(text||'').replace(/\s+/g,' ').trim().split(' ');return w.length>n?w.slice(0,n).join(' ')+'…':w.join(' ')}
async function wikiDetail(b,signal){
 let wiki=b.meta?.wiki,qid=b.meta?.qid,host='es.wikipedia.org',title=b.t,verified=Boolean(qid)
 if(wiki){const target=new URL(wiki);if(!/^([a-z-]+)\.wikipedia\.org$/.test(target.hostname))return null;host=target.hostname;title=decodeURIComponent(target.pathname.replace(/^\/wiki\//,'')).replaceAll('_',' ')}
 else if(b.language&&b.language!=='es'&&['en','fr','pt','it','de','nl','la'].includes(b.language))host=b.language+'.wikipedia.org'
 const pageQuery=async t=>(await detailAPI(host,{action:'query',formatversion:'2',redirects:'1',prop:'extracts|pageprops|info',explaintext:'1',exlimit:'1',inprop:'url',titles:t},signal)).query?.pages?.[0]
 let article=await pageQuery(title)
 if(!article?.extract||article.pageprops?.disambiguation!==undefined)return null
 if(!verified&&!authorConfirmed(b.a,article.extract.slice(0,1800)))return null
 qid=article.pageprops?.wikibase_item||qid
 const sections=extractSections(article.extract.slice(0,100000)),result={wiki:article.fullurl,article:article.title,sections,qid}
 if(qid){
  try{const e=(await detailAPI('www.wikidata.org',{action:'wbgetentities',ids:qid,props:'claims'},signal)).entities?.[qid]
   const claims=e?.claims||{},ids=k=>(claims[k]||[]).map(c=>c.mainsnak?.datavalue?.value?.id).filter(Boolean)
   const dates=(claims.P577||[]).map(c=>c.mainsnak?.datavalue?.value).filter(v=>v?.precision>=9&&v.time).map(v=>Number(v.time.split('-').filter(Boolean)[0].replace('+',''))*(v.time.startsWith('-')?-1:1)).filter(y=>y>=-3000&&y<=2026)
   if(dates.length)result.year=Math.min(...dates)
   const properties={genres:ids('P136'),themes:ids('P921'),locations:ids('P840'),adaptations:ids('P4969')},keys=[...new Set(Object.values(properties).flat())].slice(0,40)
   if(keys.length){const entities=(await detailAPI('www.wikidata.org',{action:'wbgetentities',ids:keys.join('|'),props:'labels',languages:'es|en',languagefallback:'1'},signal)).entities||{}
    for(const [k,v] of Object.entries(properties))result[k]=v.map(id=>entities[id]?.labels?.es?.value||entities[id]?.labels?.en?.value).filter(Boolean)}
  }catch{}
 }
 return result
}

function detailSections(b,wiki){
 const sections=[],add=(title,text,links=[])=>{links=links.filter(Boolean);if(text||links.length)sections.push({title,text:text||'',links})}
 const segments=wiki?.sections||[],used=new Set()
 function pick(patterns){const s=segments.find(x=>!used.has(x.title)&&patterns.some(p=>p.test(x.title)));if(s)used.add(s.title);return s}
 function section(label,patterns,n=45){const s=pick(patterns);if(s)add(label,brief(s.text,n),[safeReference('Ampliar en Wikipedia',wiki.wiki+'#'+encodeURIComponent(s.title.replaceAll(' ','_')))])}
 section('Sinopsis',[/sinopsis|argumento|trama|resumen|plot|intrigue|handlung/i],65)
 if(wiki&&segments[0])add('La obra',brief(segments[0].text,55),[safeReference('Artículo de Wikipedia',wiki.wiki)])
 section('Contexto histórico',[/contexto|antecedentes|historia|origen|composici[oó]n|background|historical|contexte|entstehung/i])
 section('Importancia literaria',[/importancia|recepci[oó]n|cr[ií]tica|valoraci[oó]n|an[aá]lisis|reception|literary|kritik|importance/i])
 section('Simbolismos y temas',[/simbol|temas|interpretaci[oó]n|motivos|themes|symbol|th[eè]mes/i])
 if(wiki?.themes?.length)add('Temas documentados',wiki.themes.join(' · '))
 if(wiki?.genres?.length)add('Géneros documentados',wiki.genres.join(' · '))
 section('Curiosidades',[/curiosidad|an[eé]cdota|inspiraci[oó]n|inspiration|trivia|anekdoten/i])
 section('Impacto cultural',[/impacto|legado|influencia|cultura popular|legacy|influence|cultural impact|post[eé]rit[eé]/i])
 section('Adaptaciones',[/adaptaciones|cine|televisi[oó]n|adaptation|film|verfilmung/i])
 if(wiki?.adaptations?.length)add('Obras derivadas registradas',wiki.adaptations.join(' · '))
 const links=[!b.drive&&safeReference(b.source||'Edición de lectura',b.u),safeReference('Wikipedia',wiki?.wiki||b.meta?.wiki),safeReference('Wikidata',wiki?.qid||b.meta?.qid?'https://www.wikidata.org/wiki/'+(wiki?.qid||b.meta?.qid):null)].filter(Boolean)
 const edition=[b.source,b.format?.toUpperCase(),b.g].filter(Boolean).join(' · ')
 if(links.length||edition)add('Edición y fuentes',edition+(wiki?'\nExtractos de Wikipedia (CC BY-SA); datos de Wikidata (CC0).':''),links)
 return sections
}
function showDetail(book,origin){
 detailController?.abort();detailObserver?.disconnect()
 const generation=++detailGeneration,controller=new AbortController(),signal=controller.signal
 detailController=controller;detailOrigin=origin
 const b={...book}
 detailBody.replaceChildren()
 const jacket=cover(b);jacket.classList.add('detailCover')
 const intro=detailNode('div','','detailIntro'),title=detailNode('h2',b.t),author=detailNode('p',b.a,'detailAuthor'),meta=detailNode('p','','detailMeta')
 title.id='detailTitle';title.title=b.t;author.title=b.a;intro.append(title,author,meta)
 function updateMeta(wiki){const year=wiki?.year??b.meta?.year;meta.textContent=[b.g,year!==undefined?(year<0?Math.abs(year)+' a. C.':year):null,b.source,b.format?.toUpperCase()].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' · ')}
 updateMeta()
 const editions=[{label:(b.source||'Edición principal')+' · '+b.format.toUpperCase(),value:b}]
 if(b.ar?.length&&b.edition!=='ar')editions.push({label:'Argentina.gob.ar · PDF',value:{...b,direct:b.ar[0],edition:'ar',format:'pdf'}})
 if(b.info?.length&&b.edition!=='info'&&b.source!=='InfoLibros')editions.push({label:'InfoLibros · PDF',value:{...b,direct:b.info[0],edition:'info',format:'pdf'}})
 const select=detailNode('select','','detailEdition');select.setAttribute('aria-label','Elegir edición')
 editions.forEach((e,i)=>select.add(new Option(e.label,i)));if(editions.length>1)intro.append(select)
 const content=detailNode('div','','detailContent');content.setAttribute('aria-live','polite')
 const footer=detailNode('div','','detailFooter'),actions=detailNode('div','','detailActions')
 const read=detailNode('button','Leer','detailRead'),save=iconButton('Guardar en mi lista','M5 3h14v18l-7-5-7 5Z','detailSave')
 read.type='button';read.onclick=()=>{closeDetail();openReading(editions[Number(select.value)||0].value)}
 function saved(){const has=list.has(b.key),label=has?'Quitar de mi lista':'Guardar en mi lista';save.setAttribute('aria-pressed',String(has));save.setAttribute('aria-label',label);save.title=label}
 saved();save.onclick=()=>{list.has(b.key)?list.delete(b.key):list.add(b.key);try{localStorage.atenea=JSON.stringify([...list])}catch{}saved();if(mode==='saved')render()}
 actions.append(read,save)
 const pager=detailNode('div','','detailPager'),prev=iconButton('Página anterior de la ficha','M15 5l-7 7 7 7'),next=iconButton('Página siguiente de la ficha','M9 5l7 7-7 7'),count=detailNode('output')
 pager.append(prev,count,next);footer.append(actions,pager);detailBody.append(jacket,intro,content,footer)
 let sections=detailSections(b,null),pages=[],current=0
 function pageNode(page){
  const s=detailNode('section','','detailPage')
  s.append(detailNode('h3',page.title))
  if(page.text)s.append(detailNode('p',page.text))
  for(const l of page.links){const a=detailNode('a',l.label);a.href=l.url;a.target='_blank';a.rel='noopener noreferrer';s.append(a)}
  return s
 }
 function display(){
  content.replaceChildren(...(pages[current]?[pageNode(pages[current])]:[]))
  pager.hidden=pages.length<=1;prev.disabled=current===0;next.disabled=current>=pages.length-1;count.textContent=(current+1)+' / '+pages.length
 }
 function paginate(){
  if(!detailDialog.open||generation!==detailGeneration||!content.clientHeight)return
  const old=pages[current]?.title;pages=[];content.setAttribute('aria-busy','true')
  const fits=p=>{content.replaceChildren(pageNode(p));return content.scrollHeight<=content.clientHeight+1}
  for(const s of sections){
   const full={title:s.title,text:s.text,links:s.links}
   if(fits(full)){pages.push(full);continue}
   const words=s.text.match(/\S+\s*/g)||[]
   let pos=0
   while(pos<words.length){
    let lo=1,hi=words.length-pos,best=1
    while(lo<=hi){const n=(lo+hi)>>1;if(fits({title:s.title,text:words.slice(pos,pos+n).join('').trim(),links:[]})){best=n;lo=n+1}else hi=n-1}
    pages.push({title:s.title,text:words.slice(pos,pos+best).join('').trim(),links:[]});pos+=best
   }
   for(const l of s.links){
    const last=pages.at(-1)
    if(last?.title===s.title&&fits({...last,links:[...last.links,l]}))last.links.push(l)
    else pages.push({title:s.title,text:'',links:[l]})
   }
  }
  current=old?Math.max(0,pages.findIndex(p=>p.title===old)):0
  display();content.removeAttribute('aria-busy')
 }
 function go(delta){current=Math.min(Math.max(0,current+delta),pages.length-1);if(current<0)current=0;display()}
 prev.onclick=()=>go(-1);next.onclick=()=>go(1)
 detailDialog.onkeydown=e=>{if(['INPUT','SELECT'].includes(e.target.tagName))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowLeft'?-1:1)}}
 document.documentElement.classList.add('detail-open');if(!detailDialog.open)detailDialog.showModal()
 paginate()
 detailObserver=new ResizeObserver(()=>{if(generation===detailGeneration)paginate()});detailObserver.observe(content)
 ;(async()=>{
  const data=await detailIndex();if(signal.aborted||generation!==detailGeneration||!detailDialog.open)return
  b.meta=data[b.id]||{};updateMeta()
  let wiki=detailCache.get(b.key)
  if(!wiki&&!b.drive){
   const timeout=setTimeout(()=>controller.abort(),12000)
   try{wiki=await wikiDetail(b,signal);if(wiki){detailCache.set(b.key,wiki);if(detailCache.size>80)detailCache.delete(detailCache.keys().next().value)}}catch{}finally{clearTimeout(timeout)}
  }
  if(generation!==detailGeneration||!detailDialog.open)return
  updateMeta(wiki);sections=detailSections(b,wiki);pages=[];current=0;paginate()
 })()
}
