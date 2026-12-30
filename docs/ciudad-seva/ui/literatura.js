/* Standalone literary catalog. Metadata only. No Drive operations, reader or existing catalog changes. */
(() => {
  'use strict';
  const categories = ['Cuentos','Poemas','Minicuentos','Aforismos','Teatro','Otros textos','Arte de narrar'];
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const categoryMap = new Map(categories.map(c => [norm(c), c]));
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
  function makeCard(item,i) {
    const node=el(openReader?'button':'div','lit-card');
    node.dataset.tone=String(i%4);node.title=item.title+' — '+item.author;
    node.append(el('strong','',item.title),el('hr'),el('i','',item.author));
    if(openReader){node.type='button';node.onclick=()=>openReader(item);}
    return node;
  }
  function paint() {
    if(!root?.isConnected)return;
    root.replaceChildren(el('h1','lit-title','Literatura'));
    const tabs=el('div','lit-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Categorías literarias');
    for(const cat of categories){
      const button=el('button','lit-tab',cat);button.type='button';button.setAttribute('aria-pressed',String(selected===cat));
      button.onclick=()=>{selected=selected===cat?'':cat;limits.clear();paint();root.querySelectorAll('.lit-tab')[categories.indexOf(cat)]?.focus({preventScroll:true});};
      tabs.append(button);
    }
    root.append(tabs);
    const term=norm(inputQuery),words=term.split(/\s+/).filter(Boolean);
    const filtered=rows.filter(item=>words.every(w=>norm(item.title+' '+item.author+' '+item.category).includes(w)));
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
