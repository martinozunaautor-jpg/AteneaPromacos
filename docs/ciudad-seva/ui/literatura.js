/* Standalone literary catalog. Metadata only. No Drive operations, reader or existing catalog changes. */
(() => {
  'use strict';
  const categories = ['Cuentos','Poemas','Minicuentos','Aforismos','Teatro','Otros textos','Arte de narrar'];
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const categoryMap = new Map(categories.map(c => [norm(c), c]));
  const profiles={"Horacio Quiroga":["Uruguay","1878–1937","Cuentista rioplatense; exploró la selva, la naturaleza y los límites de la condición humana.","Horacio Quiroga"],"Manuel A. Alonso":["Puerto Rico","1822–1889","Médico, periodista y escritor costumbrista, autor de El Gíbaro.","Manuel A. Alonso"],"Rafael Barrett":["España · Paraguay","1876–1910","Ensayista, periodista y narrador de fuerte preocupación social.","Rafael Barrett"],"Teresa Wilms Montt":["Chile","1893–1921","Poeta y narradora de una escritura íntima, rebelde y modernista.","Teresa Wilms Montt"],"Emilia Pardo Bazán":["España","1851–1921","Novelista, cuentista, ensayista y figura central del naturalismo español.","Emilia Pardo Bazán"],"Ricardo Palma":["Perú","1833–1919","Narrador e historiador, célebre por sus Tradiciones peruanas.","Ricardo Palma"],"Rubén Darío":["Nicaragua","1867–1916","Poeta y prosista que transformó la literatura en español con el modernismo.","Rubén Darío"],"María de Zayas":["España","n. 1590","Narradora del Siglo de Oro que cuestionó las convenciones de género de su época.","María de Zayas"],"Ricardo Güiraldes":["Argentina","1886–1927","Narrador y poeta; su obra dialoga con el paisaje y la cultura gauchesca.","Ricardo Güiraldes"],"Manuel Payno":["México","1820–1894","Novelista y periodista del siglo XIX, autor de Los bandidos de Río Frío.","Manuel Payno"],"Juan Manuel":["Castilla","1282–1348","Escritor medieval y autor de El conde Lucanor, referente de la prosa castellana.","Don Juan Manuel"],"Fernán Caballero":["España","1796–1877","Seudónimo de Cecilia Böhl de Faber, precursora de la novela realista española.","Fernán Caballero"],"Leopoldo Alas “Clarín”":["España","1852–1901","Narrador y crítico literario del realismo, autor de La Regenta.","Leopoldo Alas"],"Baldomero Lillo":["Chile","1867–1923","Cuentista que retrató la vida obrera y las condiciones de trabajo en las minas.","Baldomero Lillo"],"Vicente Blasco Ibáñez":["España","1867–1928","Novelista y periodista, destacado por sus relatos de sociedad y paisaje valenciano.","Vicente Blasco Ibáñez"],"Manuel Gutiérrez Nájera":["México","1859–1895","Poeta, cuentista y cronista, precursor del modernismo hispanoamericano.","Manuel Gutiérrez Nájera"],"Pedro Antonio de Alarcón":["España","1833–1891","Narrador del siglo XIX, conocido por El sombrero de tres picos.","Pedro Antonio de Alarcón"],"Gustavo Adolfo Bécquer":["España","1836–1870","Poeta y narrador del Romanticismo tardío, autor de Rimas y leyendas.","Gustavo Adolfo Bécquer"],"Juan Valera":["España","1824–1905","Novelista, crítico y diplomático, autor de Pepita Jiménez.","Juan Valera"],"José Zorrilla":["España","1817–1893","Poeta y dramaturgo romántico, autor de Don Juan Tenorio.","José Zorrilla"],"Esteban Echeverría":["Argentina","1805–1851","Poeta y narrador romántico, autor de El matadero.","Esteban Echeverría"],"Amado Nervo":["México","1870–1919","Poeta y prosista modernista, autor de La amada inmóvil.","Amado Nervo"],"Javier de Viana":["Uruguay","1868–1926","Narrador de la vida rural rioplatense, autor de Campo.","Javier de Viana"]};
  const aliases={"gustavo a becquer":"Gustavo Adolfo Bécquer","leopoldo alas clarin":"Leopoldo Alas “Clarín”","leopoldo alas":"Leopoldo Alas “Clarín”","clarin":"Leopoldo Alas “Clarín”","don juan manuel":"Juan Manuel","juan manuel infante":"Juan Manuel","cecilia bohl de faber":"Fernán Caballero","manuel antonio alonso":"Manuel A. Alonso","maria de zayas y sotomayor":"María de Zayas"};
  let selected = '', root, inputQuery='', status='idle', rows=[], pending=null, openReader=null, lastAttempt=0;
  const limits=new Map();
  let activeAuthor='', localQuery='', authorOrder='alpha', portraits={}, portraitStarted=false, returnFocus='';
  const collator=new Intl.Collator('es',{sensitivity:'base',numeric:true});
  const keyOf=name=>norm(name).replace(/[^a-z0-9]+/g,' ').trim();
  const canonical=name=>aliases[keyOf(name)]||Object.keys(profiles).find(n=>keyOf(n)===keyOf(name))||String(name).trim();
  function el(tag, cls, content) {
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(content!==undefined)node.textContent=content;
    return node;
  }
  function normalize(payload) {
    const list=Array.isArray(payload)?payload:payload?.items;
    if(!Array.isArray(list))throw new Error('Catálogo incorrecto');
    const seen=new Set(),result=[];
    for(const item of list){
      if(!item||typeof item!=='object')continue;
      const id=String(item.id??'').trim(), title=String(item.title??item.titulo??'').trim(), author=String(item.author??item.autor??'').trim();
      const category=categoryMap.get(norm(item.category??item.categoria));
      if(!id||!title||!author||!category||norm(author).includes('luis lopez nieves')||seen.has(id))continue;
      // Only published/ready records belong in the visible catalog.
      if(item.status&&!['published','ready','available'].includes(norm(item.status)))continue;
      seen.add(id);result.push({...item,id,title,author:canonical(author),category});
    }
    return result;
  }
  function load(){
    if(pending||status==='loaded'||(status==='pending'&&Date.now()-lastAttempt<30000))return pending;
    lastAttempt=Date.now();
    status='loading';
    pending=fetch('/api/literatura/catalogo',{headers:{Accept:'application/json'},cache:'no-store'})
      .then(r=>{if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Pendiente');return r.json()})
      .then(data=>{rows=normalize(data);status='loaded';loadPortraits()})
      .catch(()=>{status='pending'})
      .finally(()=>{pending=null;if(root?.isConnected)paint()});
    return pending;
  }
  function showPending(item) {
    const dialog=el('dialog','lit-preview-dialog');
    dialog.setAttribute('aria-label',item.title);
    const close=el('button','lit-preview-close','×');close.type='button';close.setAttribute('aria-label','Cerrar');
    const title=el('h2','',item.title),author=el('i','',item.author);
    const note=el('p','','El texto aún se está incorporando a la biblioteca.');
    close.onclick=()=>dialog.close();
    dialog.append(close,title,author,note);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);dialog.showModal();
  }
  function makeCard(item,i) {
    const node=el('button','lit-card');
    const palette=item.category==='Poemas'?[2,3,1,2,3,1]:[0,1,2,3,1,2];
    node.dataset.tone=String(palette[i%palette.length]);
    node.title=item.title+' — '+item.author;node.type='button';
    node.append(el('strong','',item.title),el('hr'),el('i','',item.author));
    node.onclick=()=>openReader?openReader(item):showPending(item);
    return node;
  }
  function loadPortraits(){
    if(portraitStarted)return;portraitStarted=true;
    fetch('/api/literatura/autores?rev=2',{headers:{Accept:'application/json'}}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
      portraits=data||{};if(root?.isConnected){for(const n of root.querySelectorAll('[data-lit-portrait]'))setPortrait(n,n.dataset.litPortrait);updatePhotoCredit()}
    }).catch(()=>{portraitStarted=false});
  }
  function setPortrait(node,author){
    const photo=portraits[author];
    if(!photo?.image||!/^https:\/\/upload\.wikimedia\.org\//.test(photo.image)||node.querySelector('img'))return;
    const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.decoding='async';
    img.onerror=()=>{const url=img.src;const m=url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/[^/]+)\/thumb\/(.+)\/[^/]+$/);if(m){img.src=m[1]+'/'+m[2];return}img.remove()};img.src=photo.image;node.append(img);
  }
  function updatePhotoCredit(){
    const link=root?.querySelector('.lit-photo-credit'),photo=portraits[activeAuthor];
    if(link&&photo?.file){link.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo.file.replace(/ /g,'_'));link.textContent=photo.credit?'Retrato: '+photo.credit:'Retrato · Wikimedia Commons';link.hidden=false;}
  }
  function portrait(author,cls=''){
    const n=el('div','lit-portrait '+cls);n.dataset.litPortrait=author;n.setAttribute('aria-hidden','true');
    const initial=author.split(/\s+/).filter(w=>w.length>2).slice(0,2).map(w=>w[0]).join('').toUpperCase();
    n.append(el('span','lit-monogram',initial||'—'));setPortrait(n,author);return n;
  }
  function authors(){
    const map=new Map();
    for(const item of rows){if(!map.has(item.author))map.set(item.author,[]);map.get(item.author).push(item)}
    return map;
  }
  function otherBooks(author,items){
    try{
      if(typeof axes==='undefined'||!axes.authors||typeof details!=='function')return [];
      const exists=new Set(items.map(r=>keyOf(r.title)));const keys=new Set();const out=[];
      for(const [n,arr] of axes.authors){if(keyOf(canonical(n))!==keyOf(author))continue;
        for(const b of arr){const k=keyOf(b.t);if(b.school||!k||exists.has(k)||keys.has(k))continue;keys.add(k);out.push(b)}
      }
      return out.sort((a,b)=>collator.compare(a.t,b.t));
    }catch{return []}
  }
  function openAuthor(name){
    activeAuthor=name;returnFocus=name;limits.clear();paint();root.scrollIntoView({block:'start',behavior:'instant'});root.querySelector('.lit-author-back')?.focus({preventScroll:true});
  }
  function makeAuthor(name,items){
    const b=el('button','lit-author-card');b.type='button';b.dataset.litAuthor=name;
    const p=profiles[name],inCategory=selected?items.filter(i=>i.category===selected):items;
    b.append(portrait(name),el('strong','lit-author-name',name));
    if(p)b.append(el('span','lit-author-dates',p[0]+' · '+p[1]));
    b.append(el('span','lit-author-count',inCategory.length.toLocaleString('es-AR')+' '+(selected==='Cuentos'?(inCategory.length===1?'cuento':'cuentos'):(inCategory.length===1?'texto':'textos'))));
    b.onclick=()=>openAuthor(name);return b;
  }
  function cardsSection(title,items,old=false){
    const sec=el('section','lit-section is-selected');sec.append(el('h2','lit-heading',title));
    const count=el('span','lit-section-count',items.length.toLocaleString('es-AR'));sec.firstChild.append(count);
    const rail=el('div','lit-rail');rail.setAttribute('aria-label',title);
    sec.append(rail);
    let shown=0;const more=el('button','lit-more','Ver más');more.type='button';
    function batch(){
      items.slice(shown,shown+36).forEach((item,i)=>{
        if(old){
          const b=makeCard({title:item.t, author:item.a,category:'Otros textos'},shown+i);
          b.onclick=()=>details(item.source==='InfoLibros'?{...item,edition:'info',direct:item.info[0],format:'pdf'}:item);rail.append(b);
        }else rail.append(makeCard(item,shown+i));
      });
      shown=Math.min(shown+36,items.length);
      if(shown>=items.length)more.remove();
    }
    more.onclick=batch;sec.append(more);batch();return sec;
  }
  function renderProfile(map){
    const items=map.get(activeAuthor)||[];if(!items.length){activeAuthor='';return paint()}
    const back=el('button','lit-author-back');back.type='button';back.setAttribute('aria-label','Volver a escritores');back.title='Volver a escritores';
    back.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>';
    back.onclick=()=>{activeAuthor='';paint();const target=Array.from(root.querySelectorAll('[data-lit-author]')).find(x=>x.dataset.litAuthor===returnFocus);target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest'})};
    root.append(back);
    const head=el('div','lit-author-hero');head.append(portrait(activeAuthor,'lit-portrait-large'));
    const bio=el('div','lit-author-info');bio.append(el('h1','lit-profile-name',activeAuthor));
    const p=profiles[activeAuthor];const books=otherBooks(activeAuthor,items);
    if(p){bio.append(el('p','lit-profile-dates',p[0]+' · '+p[1]),el('p','lit-profile-bio',p[2]));}
    bio.append(el('p','lit-profile-total',(items.length+books.length).toLocaleString('es-AR')+' '+(items.length+books.length===1?'obra':'obras')+' disponibles'));
    const tabs=el('div','lit-profile-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Ficha del escritor');
    const pane=el('div','lit-profile-pane');pane.id='lit-profile-panel';pane.setAttribute('role','tabpanel');
    const footer=el('div','lit-profile-footer');
    const credits=el('button','lit-credits','Créditos');credits.type='button';
    const dlg=el('dialog','lit-credits-dialog');dlg.setAttribute('aria-label','Créditos');
    const close=el('button','lit-credit-close','×');close.type='button';close.setAttribute('aria-label','Cerrar créditos');close.onclick=()=>dlg.close();
    dlg.append(close,el('h3','','Créditos'));
    if(p){const link=el('a','lit-credit-link','Referencia biográfica · Wikipedia');link.href='https://es.wikipedia.org/wiki/'+encodeURIComponent(p[3].replace(/ /g,'_'));link.target='_blank';link.rel='noopener noreferrer';dlg.append(link)}
    const credit=el('a','lit-credit-link lit-photo-credit');credit.target='_blank';credit.rel='noopener noreferrer';credit.hidden=true;dlg.append(credit);
    dlg.append(el('p','lit-credit-note','Textos de Literatura: Ciudad Seva.'));
    credits.onclick=()=>dlg.showModal();dlg.addEventListener('close',()=>credits.focus());footer.append(credits,dlg);
    const results=el('div','lit-works');root.classList.add('lit-profile-open');
    const search=el('input','lit-author-search lit-profile-search');search.type='search';search.placeholder='Buscar entre sus obras…';search.setAttribute('aria-label','Buscar una obra de '+activeAuthor);
    let choice='Obras';
    function draw(){
      const term=norm(search.value);results.replaceChildren();
      for(const cat of categories){const data=items.filter(i=>i.category===cat&&norm(i.title).includes(term)).sort((a,b)=>collator.compare(a.title,b.title));if(data.length)results.append(cardsSection(cat,data))}
      const old=books.filter(b=>norm(b.t).includes(term));if(old.length)results.append(cardsSection('Libros',old,true));
      if(!results.childElementCount)results.append(el('p','lit-empty','No hay obras que coincidan con la búsqueda.'));
    }
    const labels=['Obras','Biografía','Trayectoria','Legado'];
    function choose(label){
      choice=label;for(const b of tabs.children){const active=b.textContent===label;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;}
      pane.setAttribute('aria-labelledby','lit-profile-tab-'+labels.indexOf(label));pane.replaceChildren();
      results.hidden=label!=='Obras';
      if(label==='Obras'){pane.append(search);draw()}
      else if(label==='Biografía'&&p){pane.append(el('p','lit-panel-prose',p[2]))}
      else pane.append(el('p','lit-panel-prose lit-panel-muted','Por completar.'));
    }
    labels.forEach((label,i)=>{const b=el('button','lit-profile-tab',label);b.type='button';b.id='lit-profile-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',pane.id);b.onclick=()=>choose(label);b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const x=e.key==='Home'?0:e.key==='End'?labels.length-1:(i+(e.key==='ArrowRight'?1:-1)+labels.length)%labels.length;choose(labels[x]);tabs.children[x].focus()};tabs.append(b)});
    search.oninput=draw;
    bio.append(tabs,pane,footer);head.append(bio);root.append(head,results);updatePhotoCredit();choose(choice);
  }
  function paint(){
    if(!root?.isConnected)return;
    const map=authors();root.replaceChildren();root.classList.remove('lit-profile-open');
    if(activeAuthor)return renderProfile(map);
    const header=el('div','lit-titlebar');header.append(el('h1','lit-title','Literatura'));root.append(header);
    const tabs=el('div','lit-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Categorías literarias');
    for(const cat of categories){
      const b=el('button','lit-tab',cat);b.type='button';b.setAttribute('aria-pressed',String(selected===cat));
      b.onclick=()=>{selected=selected===cat?'':cat;paint();root.querySelectorAll('.lit-tab')[categories.indexOf(cat)]?.focus({preventScroll:true})};tabs.append(b);
    }
    root.append(tabs);
    const section=el('section','lit-authors');
    const controls=el('div','lit-author-controls');
    const heading=el('h2','lit-heading',selected?selected+' por autor':'Escritores');controls.append(heading);
    const input=el('input','lit-author-search');input.type='search';input.placeholder='Buscar escritor u obra…';input.setAttribute('aria-label','Buscar escritor u obra');input.value=localQuery;
    const sort=el('select','lit-author-sort');sort.setAttribute('aria-label','Ordenar escritores');for(const [value,label] of [['alpha','A–Z'],['count','Más obras']]){const o=el('option','',label);o.value=value;sort.append(o)}sort.value=authorOrder;
    const filter=el('div','lit-author-filter');filter.append(input,sort);controls.append(filter);section.append(controls);
    const grid=el('div','lit-author-grid');section.append(grid);
    function draw(){
      const query=(norm(inputQuery)+' '+norm(localQuery)).trim().split(/\s+/).filter(Boolean);
      let visible=Array.from(map).filter(([name,all])=>all.some(i=>(!selected||i.category===selected)&&query.every(w=>norm(name+' '+i.title).includes(w))));
      visible.sort((a,b)=>authorOrder==='count'?b[1].filter(i=>!selected||i.category===selected).length-a[1].filter(i=>!selected||i.category===selected).length||collator.compare(a[0],b[0]):collator.compare(a[0],b[0]));
      grid.replaceChildren();
      if(!visible.length){grid.append(el('p','lit-empty',status==='loading'?'Cargando escritores…':query.length?'No hay coincidencias.':status==='pending'?'No se pudo cargar el catálogo.':'Los textos de esta categoría se están incorporando.'));return}
      for(const [name,items] of visible)grid.append(makeAuthor(name,items));
    }
    input.oninput=()=>{localQuery=input.value;draw()};sort.onchange=()=>{authorOrder=sort.value;draw()};draw();root.append(section);
  }
  window.AteneaLiteratura=Object.freeze({
    render(host,query=''){
      const newQuery=String(query);
      if(newQuery!==inputQuery||!root?.isConnected&&newQuery)activeAuthor='';
      inputQuery=newQuery;root=el('div');root.id='ateneaLiteratura';host.append(root);paint();
      if(status==='idle'||status==='pending')load();
    },
    setReader(fn){if(typeof fn!=='function')throw new TypeError('Se requiere el lector de Literatura');openReader=fn;paint();},
    refresh(){status='idle';lastAttempt=0;return load();}
  });
})();
