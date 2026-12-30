const $=s=>document.querySelector(s),main=$('main'),q=$('#bookSearch'),genre=$('#genreFilter'),source=$('#sourceFilter'),author=$('#authorFilter')
let books=[],mode='home',list=new Set(),groups=[],featured=[],theme='',featuredIDs=new Set(),renderTimer=0
try{list=new Set(JSON.parse(localStorage.atenea||'[]'))}catch{}
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const themeLabels={classic:'Clásicos',novel:'Novela',essay:'Ensayo',history:'Historia',science:'Ciencia'}
const themeGenres={
 classic:new Set(['epica','literatura universal']),
 novel:new Set(['novelas','aventuras','romance','misterio y terror','fantasia y ciencia ficcion','historia y novela historica','amor','terror']),
 essay:new Set(['ensayo','ensayos','filosofia']),
 history:new Set(['historia','historia y novela historica','memorias']),
 science:new Set(['biologia','fisica','matematicas','medicina','quimica','psicologia','conocimiento','academicos'])
}
const themeMatch=(b,t)=>!t||(t==='classic'&&featuredIDs.has(b.id))||themeGenres[t]?.has(norm(b.g||''))
const searchIndex=b=>norm([b.t,b.a,b.g,...Object.keys(themeLabels).filter(t=>themeMatch(b,t)).map(t=>themeLabels[t])].join(' '))
const byWords=(text,words)=>words.every(w=>text.includes(w))
const words=value=>norm(value.trim()).split(/\s+/).filter(Boolean)
const setTheme=value=>{theme=value;genre.value='';if(mode==='featured')mode='home';render()}
const resetFilters=()=>{theme='';q.value=genre.value=source.value=author.value='';$('#authorsPanel').hidden=true;$('#authorsToggle').setAttribute('aria-expanded','false')}
function queueRender(){clearTimeout(renderTimer);renderTimer=setTimeout(()=>{if(mode==='featured')mode='home';render()},100)}
function el(tag,text='',cl=''){let e=document.createElement(tag);e.textContent=text;e.className=cl;return e}
function cover({t,a,p,id}){
 let c=el('div','','cover')
 if(p>=0)c.style.cssText='background-image:url(tapas.webp);background-position:'+((p%4)*100/3)+'% '+Math.floor(p/4)*50+'%'
 else{
 c.classList.add('print')
 let color=['#264f6c','#88392e','#286153','#695278','#8b5d30','#343e65','#81304b'][id%7]
 c.style.background='radial-gradient(ellipse at top,'+color+',#091324)'
 c.append(el('b',a),el('span',t),el('i',['❦','✧','☽','✵'][id%4]))}
 return c
}
function card(b){
 let e=el('button','','card');e.title=b.t;e.append(cover(b),el('strong',b.t),el('em',b.a));if(b.drive)e.append(el('span',b.format.toUpperCase()+' · Drive','pending'));else if(b.format==='doc')e.append(el('span','Descarga DOC','pending'));e.onclick=()=>showDetail(mode==='arg'?{...b,edition:'ar',direct:b.ar[0],format:'pdf'}:mode==='info'||b.source==='InfoLibros'?{...b,edition:'info',direct:b.info[0],format:'pdf'}:b,e);return e
}
function shelf(title,items,grid=false){
 let sec=el('section'),bar=el('div','','bar'),rail=el('div','',grid?'grid':'rail'),all=el('button','Ver todos'),i=0
 bar.append(el('h2',title));sec.append(bar,rail);main.append(sec)
 let more=el('button','Mostrar más','more')
 function fill(){let end=Math.min(i+(grid?42:16),items.length);while(i<end)rail.append(card(items[i++]));if(i===items.length)more.remove()}
 if(grid){bar.append(el('span',items.length.toLocaleString('es-AR')));more.onclick=fill;sec.append(more)}
 else{
 all.onclick=()=>{if(title==='Clásicos imprescindibles'){mode='featured';theme='';genre.value=''}else {theme='';genre.value=title}render()}
 bar.append(all)
 draggable(rail)
 rail.onscroll=()=>{if(rail.scrollLeft+rail.clientWidth*2>=rail.scrollWidth&&i<items.length)fill()}
 }
 fill()
}
function render(){
 clearTimeout(renderTimer)
 main.replaceChildren()
 const search=words(q.value),authorWords=words(author.value)
 const filtering=!!(theme||genre.value||search.length||authorWords.length)
 $('#home').classList.toggle('active',mode==='home'&&!filtering)
 $('#saved').classList.toggle('active',mode==='saved')
 $('#authorsToggle').classList.toggle('active',!!authorWords.length)
 genre.classList.toggle('filter-active',!!genre.value)
 source.classList.toggle('filter-active',!!source.value)
 document.querySelectorAll('[data-theme]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.theme===theme)))

 if(mode==='drive'&&!filtering){
 const grouped=new Map()
 for(const b of books)if(b.drive){if(!grouped.has(b.g))grouped.set(b.g,[]);grouped.get(b.g).push(b)}
 const ordered=[...grouped].sort((a,b)=>b[1].length-a[1].length)
 let n=0
 const more=el('button','Más colecciones','more')
 function next(){more.remove();for(const [name,items] of ordered.slice(n,n+8))shelf(name,items);n+=8;if(n<ordered.length)main.append(more)}
 more.onclick=next;next();return
 }
 if(mode==='home'&&!filtering){
 shelf('Clásicos imprescindibles',featured)
 for(let g of groups){let verified=books.filter(b=>!b.drive&&b.g===g&&b.direct);if(verified.length)shelf(g,verified)}
 return}
 let data=(mode==='featured'?featured:books).filter(b=>(mode!=='saved'||list.has(b.key))&&(mode!=='ele'||b.source==='Elejandría')&&(mode!=='arg'||b.ar.length)&&(mode!=='drive'||b.drive)&&(mode!=='info'||b.info.length)&&(!genre.value||genre.value===b.g)&&themeMatch(b,theme)&&byWords(b.searchKey,search)&&byWords(b.authorKey,authorWords))
 if(data.length)shelf(genre.value||themeLabels[theme]||(search.length||authorWords.length?'Resultados':null)||({saved:'Mi lista',ele:'Elejandría',arg:'Argentina.gob.ar',drive:'Colecciones',info:'InfoLibros',featured:'Clásicos imprescindibles'}[mode]||'Resultados'),data,true)
 else main.append(el('p',mode==='saved'&&!list.size?'Abrí una portada para guardar tu primer libro.':'No hay coincidencias. Probá con otro título, autor o tema.'))
}
fetch('libros.json').then(r=>r.json()).then(rows=>{
 books=rows.map(([t,a,u,p,g],id)=>({t,a,u,p,g,id,key:norm(t+' '+a),direct:rows[id][5],source:rows[id][6],format:rows[id][8]||'pdf',info:[rows[id][5],...(rows[id][7]||[])].filter(url=>url?.startsWith('https://pdf.infolibros.org/')),ar:[rows[id][5],...(rows[id][7]||[])].filter(url=>url?.startsWith('https://www.argentina.gob.ar/sites/default/files/'))})).filter(b=>b.u).sort((a,b)=>Number(!!b.direct)-Number(!!a.direct))
 featured=[0,1,2,4,3,8,11,5,6,7,9,10].map(i=>books[i]).filter(Boolean).concat(books.filter(b=>b.p<0&&b.direct&&b.id<53))
 featuredIDs=new Set(featured.map(b=>b.id))
 for(const b of books){b.searchKey=searchIndex(b);b.authorKey=norm(b.a)}
 groups=[...new Set(books.map(b=>b.g))]
 groups.sort((a,b)=>a.localeCompare(b,'es')).forEach(g=>genre.add(new Option(g,g)))
 groups=['Romance','Misterio y terror','Épica',...groups.filter(g=>!['Romance','Misterio y terror','Épica'].includes(g))]
 $('#home').onclick=()=>{mode='home';resetFilters();render()}
 $('#saved').onclick=()=>{mode='saved';resetFilters();render()}
 source.onchange=()=>{mode=source.value||'home';render()}
 genre.onchange=()=>{theme='';if(mode==='featured')mode='home';render()}
 document.querySelectorAll('[data-theme]').forEach(e=>e.onclick=()=>setTheme(e.dataset.theme))
 $('#librarySearch').onsubmit=e=>{e.preventDefault();if(mode==='featured')mode='home';render()}
 q.oninput=queueRender;author.oninput=queueRender
 $('#authorsToggle').onclick=()=>{const panel=$('#authorsPanel');panel.hidden=!panel.hidden;$('#authorsToggle').setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)author.focus()}
 $('#clearAuthor').onclick=()=>{author.value='';render();author.focus()}
 render()

 fetch('/api/colecciones').then(r=>r.ok?r.json():[]).then(data=>{
  if(!data.length)return
  const extra=data.map(([t,a,g,format],i)=>({t,a,g,format,p:-1,id:rows.length+i,drive:true,ar:[],info:[],key:norm(t+' '+a+' '+g+' '+format),direct:'/api/colecciones/'+i}))
  for(const b of extra){b.searchKey=searchIndex(b);b.authorKey=norm(b.a)}
  books.push(...extra)
  const names=[...new Set(extra.map(x=>x.g))].sort((a,b)=>a.localeCompare(b,'es'))
  for(const g of names)if(!groups.includes(g))genre.add(new Option(g,g))
  const drive=source.querySelector('option[value=drive]');drive.hidden=drive.disabled=false
  if(mode==='drive'||q.value||author.value||theme||genre.value||mode==='saved')render()
 }).catch(()=>{})
}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')

const oliveStyle=document.createElement('style')
oliveStyle.textContent="@media (any-pointer:fine){\n main .rail,main .rail *{cursor:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgdmlld0JveD0iMCAwIDMyIDMyIj48ZyBzdHJva2U9IiMxNzIyMWMiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yOCAzMFExNiAyMSA3IDgiIHN0cm9rZS13aWR0aD0iMyIgZmlsbD0ibm9uZSIvPjxwYXRoIGQ9Ik0yOCAzMFExNiAyMSA3IDgiIHN0cm9rZT0iI2Y5ZGU5ZSIgc3Ryb2tlLXdpZHRoPSIxLjQiIGZpbGw9Im5vbmUiLz48cGF0aCBmaWxsPSIjZTRkYWEwIiBkPSJNMTAgMTJRMiAxMCAxIDFRMTAgMyAxMCAxMk0xNiAxOVE4IDIxIDIgMTRRMTIgMTMgMTYgMTlNMjMgMjVRMTQgMjkgOSAyM1ExNyAyMCAyMyAyNSIvPjxwYXRoIGZpbGw9IiNiOWQwOTQiIGQ9Ik0xMyAxNVExMCA3IDE1IDJRMTkgOSAxMyAxNU0yMCAyMlExNyAxMiAyMyA3UTI2IDE1IDIwIDIyIi8+PGVsbGlwc2UgY3g9IjI1IiBjeT0iMjAiIHJ4PSIyLjUiIHJ5PSIzLjciIHRyYW5zZm9ybT0icm90YXRlKDI1IDI1IDIwKSIgZmlsbD0iI2YxY2E3OCIvPjwvZz48L3N2Zz4=\") 2 2,ew-resize;user-select:none;-webkit-user-drag:none}\n}\nmain .rail.dragging{scroll-snap-type:none}"
document.head.append(oliveStyle)
function oliveStars(e){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches||!Element.prototype.animate)return
 const halo=document.createElement('span')
 halo.setAttribute('aria-hidden','true')
 halo.style.cssText='position:fixed;pointer-events:none;z-index:9999;left:'+e.clientX+'px;top:'+e.clientY+'px;width:0;height:0'
 document.body.append(halo)
 const rays=[[0,-23,15],[22,-13,8],[-26,-9,10],[14,16,11],[-15,12,6],[31,5,5],[-8,-34,5]]
 rays.forEach(([x,y,size],i)=>{
  const star=document.createElement('span')
  star.style.cssText='position:absolute;inset:0;width:'+size+'px;height:'+size+'px;margin:-'+size/2+'px;background:'+(i%2?'#ffda88':'#fffbe1')+';clip-path:polygon(50% 0,60% 39%,100% 50%,60% 61%,50% 100%,40% 61%,0 50%,40% 39%)'
  halo.append(star)
  star.animate([{opacity:0,transform:'scale(.2)'},{offset:.32,opacity:1,transform:'translate('+x*.55+'px,'+y*.55+'px) scale(1)'},{opacity:0,transform:'translate('+x+'px,'+y+'px) scale(.25)'}],{duration:430+i*21,delay:i*14,easing:'ease-out',fill:'both'})
 })
 setTimeout(()=>halo.remove(),700)
}
function draggable(r){
 let start,drag=false
 if(r.classList.contains('rail'))r.ondragstart=()=>false
 r.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.button===0){drag=false;start=[e.clientX,r.scrollLeft]}}
 r.onpointermove=e=>{if(!start||!e.buttons)return;const d=start[0]-e.clientX
 if(Math.abs(d)>6&&!drag){drag=true;r.setPointerCapture(e.pointerId);r.classList.add('dragging')}
 if(drag)r.scrollLeft=start[1]+d}
 r.onpointerup=r.onpointercancel=r.onlostpointercapture=e=>{
  const glint=start&&drag&&e.type==='pointerup'&&r.classList.contains('rail')&&Math.abs(r.scrollLeft-start[1])>6
  start=null;r.classList.remove('dragging')
  if(glint)oliveStars(e)
 }
 r.addEventListener('click',e=>{if(drag&&e.detail){e.stopPropagation();e.preventDefault()}drag=false},true)
}
