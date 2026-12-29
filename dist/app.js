const $=s=>document.querySelector(s),main=$('main'),q=$('input'),genre=$('select'),modal=$('dialog'),save=$('#save')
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
function show(b){
 let info=$('#info'),direct=b.u.includes('/libro/')
 info.replaceChildren(cover(b),el('h2',b.t),el('p',[b.a,b.g].filter(Boolean).join(' · ')))
 if(b.u){
 let link=el('a',direct?'Abrir libro en Elejandría':'Buscar en el índice de Elejandría')
 link.href=b.u+(direct?'':'#:~:text='+encodeURIComponent(b.t.toUpperCase()));link.target='_blank';link.rel='noopener'
 info.append(link)
 }else info.append(el('p','Ficha de catálogo. Todavía no hay un archivo de lectura vinculado.'))
 const update=()=>save.textContent=list.has(b.key)?'Quitar de mi lista':'Guardar en mi lista'
 update();save.onclick=()=>{list.has(b.key)?list.delete(b.key):list.add(b.key);try{localStorage.atenea=JSON.stringify([...list])}catch{}update();if(mode==='saved')render()}
 modal.showModal()
}
$('#close').onclick=()=>modal.close()
function card(b){
 let e=el('button','','card');e.title=b.t;e.append(cover(b),el('strong',b.t),el('em',b.a||'Ficha de catálogo'));e.onclick=()=>show(b);return e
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
 for(let d of [-1,1]){let btn=el('button');btn.setAttribute('aria-label',d<0?'Anterior':'Siguiente');btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';if(d>0)btn.style.transform='rotate(180deg)';btn.onclick=()=>{if(d>0&&i<items.length)fill();rail.scrollBy({left:d*rail.clientWidth*.91,behavior:'smooth'})};bar.append(btn)}
 rail.onscroll=()=>{if(rail.scrollLeft+rail.clientWidth*2>=rail.scrollWidth&&i<items.length)fill()}
 }
 fill()
}
function render(){
 main.replaceChildren()
 let search=norm(q.value.trim()).split(/\s+/)
 document.querySelectorAll('nav button').forEach(e=>e.classList.toggle('active',mode===e.id&&!genre.value))
 if(mode==='home'&&!genre.value&&!q.value.trim()){
 shelf('Clásicos imprescindibles',featured)
 for(let g of groups)shelf(g,books.filter(b=>b.g===g))
 return}
 let data=(mode==='featured'?featured:books).filter(b=>(mode!=='saved'||list.has(b.key))&&(mode!=='ele'||b.u)&&(!genre.value||genre.value===b.g)&&search.every(w=>b.key.includes(w)))
 if(data.length)shelf(genre.value||({saved:'Mi lista',ele:'Elejandría',featured:'Clásicos imprescindibles'}[mode]||'Resultados'),data,true)
 else main.append(el('p',mode==='saved'&&!list.size?'Abrí una portada para guardar tu primer libro.':'No hay coincidencias. Probá con otro título o autor.'))
}
fetch('libros.json').then(r=>r.json()).then(rows=>{
 books=rows.map(([t,a,u,p,g],id)=>({t,a,u,p,g,id,key:norm(t+' '+a)}))
 featured=[0,1,2,4,3,8,11,5,6,7,9,10].map(i=>books[i]).concat(books.slice(12,53))
 groups=[...new Set(books.map(b=>b.g))]
 groups.sort((a,b)=>a.localeCompare(b,'es')).forEach(g=>genre.add(new Option(g,g)))
 groups=['Romance','Misterio y terror','Épica',...groups.filter(g=>!['Romance','Misterio y terror','Épica'].includes(g))]
 document.querySelectorAll('nav button').forEach(e=>e.onclick=()=>{mode=e.id;q.value=genre.value='';render()})
 genre.onchange=()=>{mode='home';render()};q.oninput=()=>{if(mode==='featured')mode='home';render()};render()
}).catch(()=>main.textContent='No se pudo cargar el catálogo. Volvé a abrir la página.')
