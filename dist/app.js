const $=s=>document.querySelector(s),main=$('main'),q=$('input'),genre=$('select')
let books=[],mode='home',list=new Set(),groups=[],featured=[]
try{list=new Set(JSON.parse(localStorage.atenea||'[]'))}catch{}
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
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
 let e=el('button','','card');e.title=b.t;e.append(cover(b),el('strong',b.t),el('em',b.a));if(b.drive)e.append(el('span',b.format.toUpperCase()+' · Drive','pending'));else if(b.format==='doc')e.append(el('span','Descarga DOC','pending'));else if(!b.direct||mode==='info')e.append(el('span','Por verificar','pending'));e.onclick=()=>openReading(mode==='arg'?{...b,edition:'ar',direct:b.ar[0],format:'pdf'}:mode==='info'||b.source==='InfoLibros'?{...b,edition:'info',direct:b.info[0],format:'pdf'}:b);return e
}
function shelf(title,items,grid=false){
 let sec=el('section'),bar=el('div','','bar'),rail=el('div','',grid?'grid':'rail'),all=el('button','Ver todos'),i=0
 bar.append(el('h2',title));sec.append(bar,rail);main.append(sec)
 let more=el('button','Mostrar más','more')
 function fill(){let end=Math.min(i+(grid?42:16),items.length);while(i<end)rail.append(card(items[i++]));if(i===items.length)more.remove()}
 if(grid){bar.append(el('span',items.length.toLocaleString('es-AR')));more.onclick=fill;sec.append(more)}
 else{
 all.onclick=()=>{if(title==='Clásicos imprescindibles'){mode='featured';genre.value=''}else genre.value=title;render()}
 bar.append(all)
 for(let d of [-1,1]){let btn=el('button');btn.setAttribute('aria-label',d<0?'Anterior':'Siguiente');btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';if(d>0)btn.style.transform='rotate(180deg)';btn.onclick=()=>{if(d>0&&i<items.length)fill();rail.scrollBy({left:d*rail.clientWidth*.91,behavior:'smooth'})};if(items.length>7||matchMedia("(max-width:1000px)").matches)bar.append(btn)}
 rail.onscroll=()=>{if(rail.scrollLeft+rail.clientWidth*2>=rail.scrollWidth&&i<items.length)fill()}
 }
 fill()
}
function render(){
 main.replaceChildren()
 let search=norm(q.value.trim()).split(/\s+/)
 document.querySelectorAll('nav button').forEach(e=>e.classList.toggle('active',mode===e.id&&(!genre.value||['arg','ele','drive','info'].includes(mode))))
 if(mode==='drive'&&!genre.value&&!q.value.trim()){
 const grouped=new Map()
 for(const b of books)if(b.drive){if(!grouped.has(b.g))grouped.set(b.g,[]);grouped.get(b.g).push(b)}
 const ordered=[...grouped].sort((a,b)=>b[1].length-a[1].length)
 let n=0
 const more=el('button','Más colecciones','more')
 function next(){more.remove();for(const [name,items] of ordered.slice(n,n+8))shelf(name,items);n+=8;if(n<ordered.length)main.append(more)}
 more.onclick=next;next();return
 }
 if(mode==='home'&&!genre.value&&!q.value.trim()){
 shelf('Clásicos imprescindibles',featured)
 for(let g of groups){let verified=books.filter(b=>!b.drive&&b.g===g&&b.direct);if(verified.length)shelf(g,verified)}
 return}
 let data=(mode==='featured'?featured:books).filter(b=>(mode!=='saved'||list.has(b.key))&&(mode!=='ele'||b.source==='Elejandría')&&(mode!=='arg'||b.ar.length)&&(mode!=='drive'||b.drive)&&(mode!=='info'||b.info.length)&&(!genre.value||genre.value===b.g)&&search.every(w=>b.key.includes(w)))
 if(data.length)shelf(genre.value||({saved:'Mi lista',ele:'Elejandría',arg:'Argentina.gob.ar',drive:'Colecciones',info:'InfoLibros',featured:'Clásicos imprescindibles'}[mode]||'Resultados'),data,true)
 else main.append(el('p',mode==='saved'&&!list.size?'Abrí una portada para guardar tu primer libro.':'No hay coincidencias. Probá con otro título o autor.'))
}
fetch('libros.json').then(r=>r.json()).then(rows=>{
 books=rows.map(([t,a,u,p,g],id)=>({t,a,u,p,g,id,key:norm(t+' '+a),direct:rows[id][5],source:rows[id][6],format:rows[id][8]||'pdf',info:[rows[id][5],...(rows[id][7]||[])].filter(url=>url?.startsWith('https://pdf.infolibros.org/')),ar:[rows[id][5],...(rows[id][7]||[])].filter(url=>url?.startsWith('https://www.argentina.gob.ar/sites/default/files/'))})).filter(b=>b.u).sort((a,b)=>Number(!!b.direct)-Number(!!a.direct))
 featured=[0,1,2,4,3,8,11,5,6,7,9,10].map(i=>books[i]).concat(books.filter(b=>b.p<0&&b.direct&&b.id<53))
 groups=[...new Set(books.map(b=>b.g))]
 groups.sort((a,b)=>a.localeCompare(b,'es')).forEach(g=>genre.add(new Option(g,g)))
 groups=['Romance','Misterio y terror','Épica',...groups.filter(g=>!['Romance','Misterio y terror','Épica'].includes(g))]
 document.querySelectorAll('nav button').forEach(e=>e.onclick=()=>{mode=e.id;q.value=genre.value='';render()})
 genre.onchange=()=>{if(mode==='featured')mode='home';render()};q.oninput=()=>{if(mode==='featured')mode='home';render()};render()
 fetch('/api/colecciones').then(r=>r.ok?r.json():[]).then(data=>{
  if(!data.length)return
  const extra=data.map(([t,a,g,format],i)=>({t,a,g,format,p:-1,id:rows.length+i,drive:true,ar:[],info:[],key:norm(t+' '+a+' '+g+' '+format),direct:'/api/colecciones/'+i}))
  books.push(...extra)
  const names=[...new Set(extra.map(x=>x.g))].sort((a,b)=>a.localeCompare(b,'es'))
  for(const g of names)if(!groups.includes(g))genre.add(new Option(g,g))
  $('#drive').hidden=false
  if(mode==='drive'||q.value||mode==='saved')render()
 }).catch(()=>{})
}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')
