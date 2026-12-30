/* Standalone literary catalog. Metadata only. No Drive operations, reader or existing catalog changes. */
(() => {
  'use strict';
  const categories = ['Cuentos','Poemas','Minicuentos','Aforismos','Teatro','Otros textos','Arte de narrar'];
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const categoryMap = new Map(categories.map(c => [norm(c), c]));
  // Illustrative covers drawn from the user's approved reference and surveyed metadata.
  // These entries are explicitly not published or treated as readable texts.
  const previewTitles={
    'Cuentos':[['El almohadón de plumas','Horacio Quiroga'],['El corazón delator','Edgar Allan Poe'],['El ruiseñor y la rosa','Oscar Wilde'],['La sirenita','H. C. Andersen'],['El gato negro','Edgar Allan Poe'],['La gallina degollada','Horacio Quiroga']],
    'Poemas':[['Cultivo una rosa blanca','José Martí'],['Rima XXI','Gustavo A. Bécquer'],['Sonatina','Rubén Darío'],['A un olmo seco','Antonio Machado'],['Rima LIII','Gustavo A. Bécquer'],['Los motivos del lobo','Rubén Darío']],
    'Minicuentos':[['A Circe','Julio Torri'],['A enredar los cuentos','Gianni Rodari'],['Abel y Caín','Jorge Luis Borges'],['¡Abrió los ojos!','Juan Ramón Jiménez'],['A través del muro','Virgilio Díaz Grullón'],['A tal palo','Lewis Carroll']],
    'Aforismos':[['Aforismos','William Blake'],['Aforismos','Miguel de Cervantes'],['Aforismos','Epicteto'],['Aforismos','Epicuro'],['Aforismos','Baltasar Gracián'],['Aforismos','Franz Kafka']],
    'Teatro':[['La vida es sueño','Pedro Calderón de la Barca'],['Hamlet','William Shakespeare'],['Fuenteovejuna','Lope de Vega'],['Don Juan Tenorio','José Zorrilla'],['El burlador de Sevilla','Tirso de Molina'],['La estrella de Sevilla','Anónimo']],
    'Otros textos':[['Lazarillo de Tormes','Anónimo'],['El asno de oro','Apuleyo'],['Diccionario del Diablo','Ambrose Bierce'],['Sangre y arena','Vicente Blasco Ibáñez'],['La gaviota','Fernán Caballero'],['Eugenia Grandet','Honoré de Balzac']],
    'Arte de narrar':[['El arte poética','Aristóteles'],['Decálogo del perfecto cuentista','Horacio Quiroga'],['Método de composición','Edgar Allan Poe'],['Consejos a los jóvenes literatos','Charles Baudelaire'],['Cartas a un joven poeta','Rainer María Rilke'],['La retórica del cuento','Horacio Quiroga']]
  };
  const previewRows=categories.flatMap(category=>previewTitles[category].map(([title,author],i)=>({id:'preview:'+category+':'+i,title,author,category,preview:true})));

  let selected = '', root, inputQuery='', status='idle', rows=[], pending=null, openReader=null, lastAttempt=0;
  const limits=new Map();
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
      seen.add(id);result.push({...item,id,title,author,category});
    }
    return result;
  }
  function load(){
    if(pending||status==='loaded'||(status==='pending'&&Date.now()-lastAttempt<30000))return pending;
    lastAttempt=Date.now();
    status='loading';
    pending=fetch('/api/literatura/catalogo',{headers:{Accept:'application/json'},cache:'no-store'})
      .then(r=>{if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Pendiente');return r.json()})
      .then(data=>{rows=normalize(data);status='loaded'})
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
    node.onclick=()=>!item.preview&&openReader?openReader(item):showPending(item);
    return node;
  }
  function paint() {
    if(!root?.isConnected)return;
    const header=el('div','lit-titlebar');header.append(el('h1','lit-title','Literatura'));
    if(categories.some(cat=>!rows.some(r=>r.category===cat)))header.append(el('span','lit-preview-note','Textos en preparación'));
    root.replaceChildren(header);
    const tabs=el('div','lit-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Categorías literarias');
    for(const cat of categories){
      const button=el('button','lit-tab',cat);button.type='button';button.setAttribute('aria-pressed',String(selected===cat));
      button.onclick=()=>{selected=selected===cat?'':cat;limits.clear();paint();root.querySelectorAll('.lit-tab')[categories.indexOf(cat)]?.focus({preventScroll:true});};
      tabs.append(button);
    }
    root.append(tabs);
    const term=norm(inputQuery),words=term.split(/\s+/).filter(Boolean);
    const available=new Set(rows.map(r=>r.category));
    const visible=rows.concat(previewRows.filter(r=>!available.has(r.category)));
    const filtered=visible.filter(item=>words.every(w=>norm(item.title+' '+item.author+' '+item.category).includes(w)));
    for(const cat of selected?[selected]:categories){
      const sec=el('section','lit-section'+(selected?' is-selected':''));sec.append(el('h2','lit-heading',cat));
      const data=filtered.filter(item=>item.category===cat);
      if(!data.length){
        const msg=status==='loading'?'Cargando catálogo…':term?'No hay coincidencias.':status==='loaded'?'Todavía no hay textos publicados.':'Textos en preparación.';
        sec.append(el('p','lit-empty',msg));
      }else{
        const n=limits.get(cat)??(selected?48:24);
        const rail=el('div','lit-rail');rail.setAttribute('aria-label',cat);
        data.slice(0,n).forEach((item,i)=>rail.append(makeCard(item,i)));
        sec.append(rail);
        if(n<data.length){
          const more=el('button','lit-more','Ver más');more.type='button';more.onclick=()=>{
            if(!selected){selected=cat;limits.clear();paint();}
            else{const next=Math.min(n+48,data.length);for(let i=n;i<next;i++)rail.append(makeCard(data[i],i));limits.set(cat,next);if(next>=data.length)more.remove();}
          };sec.append(more);
        }
      }
      root.append(sec);
    }
  }
  window.AteneaLiteratura=Object.freeze({
    render(host,query=''){
      inputQuery=String(query);root=el('div');root.id='ateneaLiteratura';host.append(root);paint();
      if(status==='idle'||status==='pending')load();
    },
    // Later integration point: attach the dedicated text reader, not the existing PDF reader.
    setReader(fn){if(typeof fn!=='function')throw new TypeError('Se requiere el lector de Literatura');openReader=fn;paint();},
    refresh(){status='idle';lastAttempt=0;return load();}
  });
})();
