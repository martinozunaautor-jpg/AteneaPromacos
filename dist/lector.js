(()=>{
const fullRoot=()=>document.fullscreenElement||document.webkitFullscreenElement;
let awaitingGesture=false;
async function fillScreen(root){
 const request=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!request||fullRoot())return;
 try{await request.call(root,{navigationUI:'hide'})}
 catch{if(!fullRoot()&&root.classList.contains('expanded'))try{await request.call(root)}catch{}}
}
async function closeScreen(){
 try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}
}
const expanded=(()=>{
let active,timeout;
const phone=()=>matchMedia('(pointer:coarse), (max-width: 850px)').matches;
function reveal(){
 if(!active)return;
 active.classList.remove('quiet');clearTimeout(timeout);
 timeout=setTimeout(()=>{if(active&&!active.querySelector('input[type=number]:focus,select:focus'))active.classList.add('quiet')},6000)
}
function leave(){
 if(!active)return;
 const last=active;active=null;clearTimeout(timeout);
 last.classList.remove('expanded','quiet');
 document.documentElement.classList.remove('reading');
 if(last.id!=='work')last.querySelector('.toggleScreen').textContent='Pantalla completa';
 awaitingGesture=false;if(fullRoot()===last)closeScreen();
 window.dispatchEvent(new Event('resize'))
}
function enter(root,native=true){
 if(active===root)return;
 leave();active=root;
 document.documentElement.classList.add('reading');root.classList.add('expanded');
 if(root.id!=='work')root.querySelector('.toggleScreen').textContent='Salir';
 reveal();window.dispatchEvent(new Event('resize'));
 if(native){
  awaitingGesture=root.id==='work'&&navigator.userActivation?.isActive===false;
  if(!awaitingGesture)fillScreen(root)
 }
}
for(const root of [document.getElementById('work')]){
 root.querySelector('.toggleScreen').onclick=()=>active===root?leave():enter(root);
 root.addEventListener('pointermove',e=>{if(active===root&&e.pointerType==='mouse')reveal()});
 root.addEventListener('click',e=>{
 if(active!==root)return;
 if(e.target.closest('.reading-options'))return;
 if(e.target.closest('#sheet,#pages')&&!e.target.closest('button,a')){
 if(root.classList.contains('quiet'))reveal();else root.classList.add('quiet')
 }else reveal()
 });
 root.addEventListener('focusin',reveal);
 root.addEventListener('focusout',reveal);
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&active?.id!=='work')leave()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.stopImmediatePropagation();if(active.id==='work'){if(!document.fullscreenElement)history.back()}else leave()}},true);
return {leave,enter,phone,reveal}
})();
const el=id=>document.getElementById(id), work=el('work'),sheet=el('sheet'),catalog=el('libraryCatalog');
const works=Object.create(null);
let kind,page,scale=1,pair=false,version=0,position=0,reading=false,spoken='';
const voice=window.speechSynthesis;
function silence(){reading=false;voice?.cancel();el('listen').textContent='Escuchar'}
let manualLayout=false,coverURL='';
function size(){
 if(work.hidden||downloadBusy)return;
 const imgs=[...sheet.querySelectorAll(':scope > img')];if(!imgs.length)return;
 const w=sheet.clientWidth,h=sheet.clientHeight;if(!w||!h)return;
 const ratios=imgs.map(img=>img.naturalWidth/img.naturalHeight);
 const height=Math.min(h,w/ratios.reduce((a,b)=>a+b,0))*scale;
 imgs.forEach((im,i)=>{im.style.height=height+'px';im.style.width=height*ratios[i]+'px'});
 sheet.classList.toggle('enlarged',scale>1)
}
function setSpread(on){
 pair=on;const b=el('pair');b.setAttribute('aria-pressed',String(pair));b.title=pair?'Página simple':'Página doble';b.setAttribute('aria-label',b.title)
}
function wide(){return sheet.clientWidth/sheet.clientHeight>=1.25}
function updateSeek(n,max){
 const seek=el('readSeek');seek.max=max;seek.value=n;seek.style.setProperty('--read',((n-1)/Math.max(1,max-1)*100)+'%')
}
async function pdfBook(raw){
 const engine=await import('./pdf.min.mjs');
 engine.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
 const doc=await engine.getDocument({data:new Uint8Array(raw),isEvalSupported:false,useWasm:false,useWorkerFetch:false}).promise;
 return {count:doc.numPages,close:()=>doc.destroy(),async get(i){
 const p=await doc.getPage(i),v=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(1450/v.width,2150/v.height)});
 const c=document.createElement('canvas');c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);
 await p.render({canvasContext:c.getContext('2d'),viewport}).promise;
 let words='';try{words=(await p.getTextContent()).items.map(x=>x.str).join(' ')}catch{}p.cleanup();
 return [c.toDataURL('image/webp',.92),words]
 }}
}

const ext=n=>n.split('.').pop().toLowerCase(),numeric=new Intl.Collator('es',{numeric:true})
function asURL(bytes,type){return new Promise((resolve,reject)=>{let f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(new Blob([bytes],{type}))})}
function txtBook(str){
 if(str.length>8000000)throw Error();const c=document.createElement('canvas');c.width=900;c.height=1380;
 const g=c.getContext('2d');g.font='36px Georgia';const lines=[];
 for(const p of str.replace(/\r/g,'').split(/\n+/)){
 let line='';for(let w of p.trim().split(/\s+/)){if(line&&g.measureText(line+' '+w).width>794){lines.push(line);line=''}line+=(line?' ':'')+w}
 if(line)lines.push(line)
 }
 if(!lines.length)throw Error('Vacío');
 return {count:Math.ceil(lines.length/24),get(i){
 g.fillStyle='#f8f4e9';g.fillRect(0,0,900,1380);g.fillStyle='#201f1c';
 const part=lines.slice(24*(i-1),24*i);part.forEach((s,j)=>g.fillText(s,53,78+j*53,795));
 return [c.toDataURL('image/webp',.93),part.join(' ')]
 }}
}
function docText(s){
 const doc=new DOMParser().parseFromString(s,'application/xml');
 if(doc.querySelector('parsererror'))return s.replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<\/(p|h\d|div)>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
 for(const t of doc.querySelectorAll('script,style,head'))t.remove();
 for(const t of doc.querySelectorAll('p,div,br,h1,h2,h3,li'))t.append('\n');
 return doc.documentElement.textContent
}
function pics(names,get){
 names=names.filter(n=>!n.includes('__MACOSX')&&/\.(png|jpe?g|webp|gif|avif)$/i.test(n)).sort(numeric.compare);
 if(!names.length)throw Error();
 return {count:names.length,async get(i){const name=names[i-1];return [await asURL(await get(name),'image/'+ext(name).replace(/^jpg$/,'jpeg')),'']}}
}
async function archiveBook(raw,format,level=0){
 if(level>2)throw Error();
 const hdr=new Uint8Array(raw,0,Math.min(5,raw.byteLength));
 const offset=new TextDecoder().decode(new Uint8Array(raw,0,Math.min(1024,raw.byteLength))).indexOf('%PDF-');
 if(offset===0||format==='pdf'&&offset>0)return pdfBook(offset?raw.slice(offset):raw);
 if(hdr[0]===80&&hdr[1]===75){
 const zip=await JSZip.loadAsync(raw);
 if(Object.keys(zip.files).length>10000||Object.values(zip.files).reduce((a,b)=>a+(b._data?.uncompressedSize||0),0)>150000000)throw Error();
 const files=Object.keys(zip.files).filter(s=>!zip.files[s].dir);
 const read=n=>zip.file(n).async('string');
 if(zip.file('word/document.xml')){
 const doc=new DOMParser().parseFromString(await read('word/document.xml'),'application/xml');
 return txtBook([...doc.getElementsByTagNameNS('*','p')].map(p=>p.textContent).join('\n'))
 }
 if(zip.file('META-INF/container.xml')){
 const parse=async n=>new DOMParser().parseFromString(await read(n),'application/xml');
 const opf=(await parse('META-INF/container.xml')).querySelector('rootfile').getAttribute('full-path');
 const info=await parse(opf),map=new Map([...info.querySelectorAll('manifest item')].map(n=>[n.id,n.getAttribute('href')]));
 let length=0;const parts=[];
 for(const n of info.querySelectorAll('spine itemref')){
 const file=map.get(n.getAttribute('idref'));if(!file)continue;
 const p=decodeURIComponent(new URL(file,'https://book.invalid/'+opf).pathname.slice(1));
 if(zip.file(p)){const text=docText(await read(p));if((length+=text.length)>8000000)throw Error();parts.push(text)}
 }
 if(parts.join('').trim())return txtBook(parts.join('\n'))
 }
 const inner=files.find(n=>/\.(epub|pdf|txt|html?|docx)$/i.test(n));
 if(inner)return archiveBook(await zip.file(inner).async('arraybuffer'),ext(inner),level+1);
 return pics(files,name=>zip.file(name).async('uint8array'))
 }
 if(!['txt','htm','html'].includes(format))throw Error();
 let str=new TextDecoder().decode(raw);if(str.includes('�'))str=new TextDecoder('windows-1252').decode(raw);
 return txtBook(format==='txt'?str:docText(str));
}

let activeFile,request,downloadBusy=false,progressKey='',copy=null
const rendered=new Map()
function clearFile(){
 stopTurn();touch=null;
 request?.abort();request=null;activeFile?.close?.();activeFile=null;rendered.clear();downloadBusy=false;
 work.classList.remove('previewing','downloading')
}
function requireActive(signal){if(signal.aborted)throw new DOMException('Cancelado','AbortError')}
async function decodePage(book,i){
 const [url,text]=await book.get(i),img=new Image();img.alt='Página '+i;img.src=url;await img.decode();
 if(!img.naturalWidth)throw Error();return {img,text}
}
function cachedPage(i){
 const p=rendered.get(i)||decodePage(activeFile,i);
 rendered.delete(i);rendered.set(i,p);
 if(rendered.size>6)rendered.delete(rendered.keys().next().value);
 p.catch(()=>{if(rendered.get(i)===p)rendered.delete(i)});return p
}
async function show(i,direction=0,drag=null){
 if(downloadBusy||!activeFile)return;
 silence();const token=++version,limit=activeFile.count;
 page=Math.max(1,Math.min(limit,Math.round(Number(i)||1)));
 updateSeek(page,limit);el('number').value=page;el('before').disabled=page===1;el('after').disabled=page+(pair?1:0)>=limit;
 el('listen').disabled=true;
 try{
  const pages=await Promise.all((pair&&page<limit?[page,page+1]:[page]).map(cachedPage));
  if(token!==version)return;
  if(direction){
   try{
    const leaf=drag||curl(direction);
    if(leaf?.active()){leaf.release();leaf.finish(1)}
   }catch{stopTurn()}
  }else stopTurn();
  sheet.replaceChildren(...pages.map(p=>p.img));size();sheet.scrollTo(0,0);if(direction)paperSound();
  const ahead=page+pages.length;
  setTimeout(async()=>{for(let i=ahead;i<=Math.min(limit,ahead+1)&&token===version&&activeFile;i++){try{await cachedPage(i)}catch{break}}},90);
  spoken=pages.map(p=>p.text).join(' ').trim();el('listen').disabled=!spoken;el('notice').textContent='';
  try{localStorage.setItem('atenea:pagina:'+(progressKey||kind),page)}catch{}
 }catch{if(token===version){stopTurn();el('notice').textContent='No se pudo mostrar la página. ';const retry=document.createElement('button');retry.textContent='Reintentar';retry.onclick=()=>show(page);el('notice').append(retry)}}
}

el('before').onclick=()=>turn(-1);
el('after').onclick=()=>turn(1);
el('number').onchange=e=>show(e.target.value);
el('number').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
el('pair').onclick=()=>{if(!activeFile)return;manualLayout=true;setSpread(!pair);show(page)};
el('returnShelf').onclick=()=>{if(history.state?.library)history.back();else leaveReader()};
el('screen').onclick=()=>{
 awaitingGesture=false;
 if(fullRoot())closeScreen();else{fillScreen(work);requestAnimationFrame(()=>work.classList.add('quiet'))}
};
function firstInteraction(){
 if(!awaitingGesture||work.hidden)return;
 awaitingGesture=false;fillScreen(work)
}
sheet.addEventListener('touchend',firstInteraction,{passive:true});
sheet.addEventListener('click',firstInteraction);
function syncScreen(){
 const on=fullRoot()===work,button=el('screen');
 button.title=on?'Salir de pantalla completa':'Pantalla completa';
 button.setAttribute('aria-label',button.title);
 button.querySelector('path').setAttribute('d',on?'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
 if(on){awaitingGesture=false;work.classList.add('quiet')}
 requestAnimationFrame(size)
}
document.addEventListener('webkitfullscreenchange',syncScreen);
window.visualViewport?.addEventListener('resize',()=>{if(!work.hidden)requestAnimationFrame(size)});
el('readSeek').oninput=e=>{el('number').value=e.target.value;updateSeek(+e.target.value,activeFile.count);expanded.reveal()};
el('readSeek').onchange=e=>show(+e.target.value);
el('number').onfocus=e=>e.target.select();
el('more').onclick=()=>{scale=Math.min(4,scale+.5);size()};
el('less').onclick=()=>{scale=Math.max(.5,scale-.5);size()};
document.addEventListener('fullscreenchange',syncScreen);
window.addEventListener('resize',()=>{
 stopTurn();touch=null;
 if(!work.hidden&&activeFile&&!manualLayout&&!downloadBusy&&activeFile.count>1){
 const pic=sheet.querySelector('img');const two=wide()&&pic&&pic.naturalWidth<pic.naturalHeight;
 if(pic&&pair!==two){setSpread(two);show(page);return}
 }
 size()
});
el('listen').onclick=()=>{
 if(reading)return silence();
 const chunks=spoken.match(/.{1,160}(?:\s|$)|\S+/g)||[];
 reading=true;el('listen').textContent='Detener';
 const token=version;
 function next(){
 if(token!==version||!reading)return;
 if(!chunks.length)return silence();
 const u=new SpeechSynthesisUtterance(chunks.shift());u.lang='es-AR';u.onend=next;
 u.onerror=()=>{if(token===version&&reading){silence();el('notice').textContent='No hay una voz disponible.'}};
 voice.speak(u)
 }next()
};
let touch=null,turnFrame=0,overlay=null,audioCtx,rustle,muted=false;
const soundButton=el('leafSound');
try{muted=localStorage.getItem('atenea:sonido')==='1'}catch{}
function soundIcon(){
 soundButton.title=muted?'Activar sonido de hoja':'Silenciar sonido de hoja';
 soundButton.setAttribute('aria-label',soundButton.title);
 soundButton.querySelector('path:last-child').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')
}
soundIcon();
function unlockPaper(){
 if(muted)return;
 try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state!=='running')audioCtx.resume().catch(()=>{});
  if(rustle)return;
  const rate=audioCtx.sampleRate;
  rustle=audioCtx.createBuffer(1,Math.ceil(rate*.36),rate);
  const a=rustle.getChannelData(0);
  let low=0,mid=0,mod=0;
  for(let k=0;k<a.length;k++){
   const t=k/rate,n=Math.random()*2-1;
   low+=.11*(n-low);mid+=(.38+.21*Math.sin(t*15))*(n-mid);mod+=.007*(n-mod);
   const pulse=(at,width)=>Math.exp(-(((t-at)/width)**2));
   const env=.5*pulse(.048,.025)+pulse(.128,.062)+.63*pulse(.247,.032)+.28*pulse(.29,.028);
   a[k]=(.26*(mid-low)+.15*low+.025*n)*env*Math.min(1,t*120)*Math.max(.18,1+mod*10)
  }
 }catch{}
}
function paperSound(){
 if(muted||!rustle||audioCtx.state!=='running')return;
 try{const src=audioCtx.createBufferSource();src.buffer=rustle;src.playbackRate.value=.96+Math.random()*.1;src.connect(audioCtx.destination);src.start()}catch{}
}
soundButton.onclick=()=>{muted=!muted;soundIcon();try{localStorage.setItem('atenea:sonido',muted?'1':'0')}catch{}if(!muted){unlockPaper();audioCtx?.resume().then(paperSound).catch(()=>{})}};
function stopTurn(){
 cancelAnimationFrame(turnFrame);overlay?.remove();overlay=null;sheet.style.removeProperty("opacity")
}
const mobileReader=matchMedia('(pointer:coarse), (hover:none) and (max-width:850px)');
const readerStyle=document.createElement('style');
readerStyle.textContent='@media '+mobileReader.media+'{#work #before,#work #after{display:none!important}}';
document.head.append(readerStyle);
function curl(direction,gesture){
 stopTurn();
 if(scale>1||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const images=[...sheet.querySelectorAll(':scope > img')];if(!images.length)return;
 const box=sheet.getBoundingClientRect(),w=box.width,h=box.height;
 if(!w||!h)return;
 const ratio=Math.min(devicePixelRatio||1,1.6,Math.sqrt(1500000/(w*h)));
 const paper=document.createElement('canvas');
 paper.width=Math.round(w*ratio);paper.height=Math.round(h*ratio);
 const ink=paper.getContext('2d');ink.scale(ratio,ratio);
 const rects=images.map(im=>im.getBoundingClientRect());
 images.forEach((im,i)=>{const r=rects[i];ink.drawImage(im,r.left-box.left,r.top-box.top,r.width,r.height)});
 const left=Math.min(...rects.map(r=>r.left))-box.left,right=Math.max(...rects.map(r=>r.right))-box.left;
 const top=rects[0].top-box.top,height=rects[0].height;
 const layer=document.createElement('canvas');layer.width=paper.width;layer.height=paper.height;
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
 layer.setAttribute('aria-hidden','true');
 const ctx=layer.getContext('2d');ctx.scale(ratio,ratio);
 overlay=layer;work.append(layer);
 let progress=0,preview=null,dragging=false;
 const active=()=>overlay===layer;
 // Measure inward from the touched edge. Reflect the lifted paper across the crease.
 const mobile=gesture?.finger&&mobileReader.matches&&height>0&&right>left;
 const anchor=mobile?Math.max(0,Math.min(1,(gesture.y-box.top-top)/height)):.5;
 let deltaY=0,settling=false;
 function drawCorner(p,span){
  if(p<=0){ctx.drawImage(paper,0,0,w,h);return}
  if(p>=1)return;
  const dx=span*p, bias=1-2*anchor;
  const vertical=Math.max(-.85,Math.min(.85,deltaY/Math.max(36,dx)));
  const slope=Math.max(-.95,Math.min(.95,.72*bias+.62*vertical))*(1-p)**1.4;
  const angle=Math.atan(slope),cos=Math.cos(angle),sin=Math.sin(angle);
  const originY=top+(slope<0?height:0);
  const extent=span*cos+height*Math.abs(sin);
  const tail=Math.max(0,(p-.55)/.45);
  const crease=dx/(2*cos)+span*.5*tail*tail;
  const r=2*(span+height),edge=direction>0?left:right;
  const depth=Math.min(42,span*.13,crease*.85,Math.max(0,extent-crease));
  ctx.save();
  ctx.beginPath();ctx.rect(left,top,span,height);ctx.clip();
  ctx.translate(edge,originY);ctx.scale(-direction,1);ctx.rotate(angle);
  function printSheet(){
   ctx.rotate(-angle);ctx.scale(-direction,1);ctx.translate(-edge,-originY);
   ctx.drawImage(paper,0,0,w,h)
  }
  ctx.save();ctx.beginPath();ctx.rect(crease,-r,r,2*r);ctx.clip();printSheet();ctx.restore();
  if(depth>.01){
   const shadow=ctx.createLinearGradient(crease-depth,0,crease,0);
   shadow.addColorStop(0,'rgba(0,0,0,0)');shadow.addColorStop(1,'rgba(0,0,0,.38)');
   ctx.fillStyle=shadow;ctx.fillRect(crease-depth,-r,depth,2*r)
  }
  ctx.translate(2*crease,0);ctx.scale(-1,1);
  ctx.beginPath();ctx.rect(-r,-r,r+crease,2*r);ctx.clip();
  ctx.save();ctx.rotate(-angle);ctx.scale(-direction,1);ctx.translate(-edge,-originY);
  ctx.beginPath();ctx.rect(left,top,span,height);
  ctx.shadowColor='#0005';ctx.shadowBlur=10;ctx.fillStyle='#f3eddf';ctx.fill();
  ctx.shadowBlur=0;ctx.globalAlpha=.105;ctx.drawImage(paper,0,0,w,h);ctx.restore();
  if(depth>.01){
   const roll=ctx.createLinearGradient(crease-depth,0,crease,0);
   ['#967e5800','#fffdf2aa','#e2d4bb55','#604d3699'].forEach((color,i)=>roll.addColorStop(i/3,color));
   ctx.rotate(-angle);ctx.scale(-direction,1);ctx.translate(-edge,-originY);
   ctx.beginPath();ctx.rect(left,top,span,height);ctx.clip();
   ctx.translate(edge,originY);ctx.scale(-direction,1);ctx.rotate(angle);
   ctx.fillStyle=roll;ctx.fillRect(crease-depth,-r,depth,2*r)
  }
  ctx.restore()
 }
 function draw(p){
  if(!active())return;
  const lift=Math.sin(Math.PI*p),span=right-left;
   const x=left+span*(1-p),bow=lift*Math.min(20,span*.055),fold=lift*Math.min(115,span*.32);
  ctx.clearRect(0,0,w,h);
  if(dragging){
   if(preview){
    const widths=preview.map(im=>im.naturalWidth/im.naturalHeight);
    const total=widths.reduce((a,b)=>a+b,0),ph=Math.min(h,w/total)*scale;
    let pos=(w-total*ph)/2;
    preview.forEach((im,i)=>{const pw=ph*widths[i];ctx.drawImage(im,pos,(h-ph)/2,pw,ph);pos+=pw})
   }else{ctx.fillStyle='#142327';ctx.fillRect(left,top,span,height)}
  }
  if(mobile){drawCorner(p,span);return}
  ctx.save();
  if(direction>0){ctx.translate(w,0);ctx.scale(-1,1)}
  ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x+bow,top);ctx.quadraticCurveTo(x-bow,top+height*.52,x,top+height);ctx.lineTo(0,h);ctx.closePath();ctx.clip();
  if(direction>0){ctx.translate(w,0);ctx.scale(-1,1)}
  ctx.drawImage(paper,0,0,w,h);ctx.restore();
  if(fold>1){
   const shadow=ctx.createLinearGradient(x,0,x+fold*.75,0);
   shadow.addColorStop(0,'rgba(0,0,0,.48)');shadow.addColorStop(1,'transparent');
   ctx.fillStyle=shadow;ctx.fillRect(x,top,fold*.75,height);
   ctx.beginPath();ctx.moveTo(x+bow,top);ctx.quadraticCurveTo(x-bow,top+height*.52,x,top+height);
   ctx.lineTo(x-fold,top+height-bow*1.5);
   ctx.quadraticCurveTo(x-fold*.63,top+height*.45,x-fold*.78,top-bow*.45);ctx.closePath();
   const shade=ctx.createLinearGradient(x-fold,0,x+bow,0);
   ['#998e7c','#eee6d7','#fffaf1','#d9d0bf','#978f83'].forEach((c,i)=>shade.addColorStop(i/4,c));
   ctx.shadowColor='#0006';ctx.shadowBlur=9;ctx.fillStyle=shade;ctx.fill()
  }
  ctx.restore()
 }
 function move(value,dy=deltaY){
  if(!active()||settling)return;
  deltaY=dy;
  progress=value;cancelAnimationFrame(turnFrame);
  turnFrame=requestAnimationFrame(()=>draw(progress))
 }
 function reveal(target){
  dragging=true;sheet.style.opacity='0';draw(0);
  const ids=pair&&target<activeFile.count?[target,target+1]:[target];
  Promise.all(ids.map(cachedPage)).then(pages=>{
   if(!active()||!dragging)return;
   preview=pages.map(p=>p.img);
   if(works[kind].type==='manga')preview.reverse();
   move(progress)
  }).catch(()=>{})
 }
 function finish(end){
  if(!active())return;
  cancelAnimationFrame(turnFrame);
  settling=true;
  const from=progress,start=performance.now(),duration=130+Math.abs(end-from)*360;
  function tick(now){
   if(!active())return;
   const t=Math.min(1,Math.max(0,(now-start)/duration));
   if(t>=1){stopTurn();return}
   draw(from+(end-from)*(1-(1-t)**2));
   turnFrame=requestAnimationFrame(tick)
  }
  tick(start)
 }
 return {move,finish,active,reveal,release(){dragging=false;preview=null;sheet.style.removeProperty('opacity')}}
}
function turn(step){
 if(!activeFile||downloadBusy||el(step>0?'after':'before').disabled)return;
 unlockPaper();show(page+step*(pair?2:1),works[kind].type==='manga'?step:-step)
}
function cancelDrag(){
 const drag=touch;touch=null;
 if(drag?.leaf?.active())drag.leaf.finish(0)
}
sheet.addEventListener('touchstart',e=>{
 cancelDrag();
 if(!activeFile||downloadBusy||scale>1||e.touches.length!==1||e.target.closest('button,a,input,.reading-options'))return;
 stopTurn();
 const p=e.touches[0];
 touch={finger:true,x:p.clientX,y:p.clientY,id:p.identifier,token:version,peak:0,width:sheet.clientWidth}
},{passive:true});
sheet.addEventListener('touchcancel',cancelDrag);
function follow(e,p){
 const d=touch;
 if(!p||p.identifier!==d.id||scale>1||d.token!==version){cancelDrag();return}
 const dx=p.clientX-d.x,dy=Math.abs(p.clientY-d.y);
 if(!d.dir){
  if(dy>12&&dy>Math.abs(dx)){cancelDrag();return}
  if(Math.abs(dx)<7||Math.abs(dx)<dy*1.25)return;
  d.dir=Math.sign(dx);d.step=works[kind].type==='manga'?d.dir:-d.dir;
  if(el(d.step>0?'after':'before').disabled){cancelDrag();return}
  d.target=Math.max(1,page+d.step*(pair?2:1));
  try{d.leaf=curl(d.dir,d);d.leaf?.reveal(d.target)}catch{stopTurn();d.leaf=null}
 }
 if(e.cancelable)e.preventDefault();
 d.distance=Math.max(0,dx*d.dir);d.peak=Math.max(d.peak,d.distance);
 d.leaf?.move(Math.min(1,d.distance/d.width),p.clientY-d.y)
}
sheet.addEventListener('touchmove',e=>{
 if(!touch)return;
 if(e.touches.length!==1){cancelDrag();return}
 follow(e,e.touches[0])
},{passive:false});
sheet.addEventListener('touchend',e=>{
 if(!touch)return;
 if(e.touches.length){cancelDrag();return}
 follow(e,e.changedTouches[0]);
 const d=touch;touch=null;
 if(!d?.dir)return;
 if(d.distance<Math.min(100,Math.max(36,d.width*.19))||d.distance<d.peak*.6){
  d.leaf?.finish(0);return
 }
 unlockPaper();show(d.target,d.dir,d.leaf)
},{passive:false});
document.addEventListener('keydown',e=>{if(work.hidden||e.target.tagName==='INPUT')return;if(e.key==='ArrowRight')el('after').click();if(e.key==='ArrowLeft')el('before').click();if(e.key==='Escape'&&!document.fullscreenElement)history.back()});
function leaveReader(){
 ++version;silence();clearFile();sheet.replaceChildren();work.hidden=true;catalog.hidden=false
 expanded.leave();copy=null;window.scrollTo(0,position)
}
function savePDF(){
 if(!copy)return
 const a=document.createElement('a'),url=URL.createObjectURL(copy)
 a.href=url;a.download=works[kind].name.replace(/[\\/]/g,'-')+'.'+works[kind].format;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
el('savePDF').onclick=savePDF
window.addEventListener('popstate',()=>{if(!work.hidden)leaveReader()})
async function openWhole(b,local=null){
 clearFile();silence();copy=null
 kind=b.key;progressKey=kind+(b.edition?':'+b.edition:'');works[kind]={type:'book',name:b.t,format:b.format||'pdf'}
 const mark=el('mark');mark.hidden=!!local;const sync=()=>{mark.setAttribute('aria-pressed',String(list.has(b.key)));mark.title=list.has(b.key)?'Quitar de mi lista':'Guardar en mi lista'};sync();mark.onclick=()=>{list.has(b.key)?list.delete(b.key):list.add(b.key);try{localStorage.atenea=JSON.stringify([...list])}catch{}sync();if(mode==='saved')render()}
 if(work.hidden){position=scrollY;history.pushState({library:true},'','#lectura');catalog.hidden=true;work.hidden=false;expanded.enter(work,true)}
 const token=++version;request=new AbortController();const signal=request.signal
 downloadBusy=true;manualLayout=false;scale=1;setSpread(false)
 work.classList.add('downloading');work.classList.remove('quiet')
 el('workTitle').textContent=b.t;el('notice').textContent='';el('listen').hidden=!voice;el('savePDF').disabled=true
 const loader=document.createElement('div'),note=document.createElement('p'),meter=document.createElement('progress')
 loader.className='reading-options';note.setAttribute('role','status');note.textContent='Abriendo…'
 loader.append(note,meter);sheet.replaceChildren(loader)
 function option(text,fn){const button=document.createElement('button');button.textContent=text;button.onclick=fn;loader.append(button)}
 try{
  let blob=local,cache
  const cacheKey='/pdf-guardado/'+encodeURIComponent(progressKey+'|'+(b.direct||b.u||''))
  if(!local&&!b.drive&&window.caches){
   try{cache=await caches.open('atenea-lecturas-v1');const cached=await cache.match(cacheKey);if(cached)blob=await cached.blob()}catch{}
  }
  requireActive(signal)
  if(!blob){
   const result=await fetch(b.drive?b.direct:'/api/libro/'+b.id+(b.edition?'?fuente='+b.edition:''),{signal})
   if(!result.ok)throw Error()
   const total=Number(result.headers.get('content-length')),stream=result.body.getReader(),parts=[]
   let size=0
   while(true){const {done,value}=await stream.read();if(done)break;parts.push(value);size+=value.length;if(size>180000000){await stream.cancel();throw Error()}
    if(total){meter.value=size/total;note.textContent='Cargando obra… '+Math.floor(size/total*100)+' %'}
    else note.textContent='Cargando obra… '+(size/1048576).toFixed(1)+' MB'
   }
   blob=new Blob(parts,{type:b.format&&b.format!=='pdf'?'application/octet-stream':'application/pdf'})
  }
  const header=await blob.slice(0,5).text(),fmt=b.format||'pdf'
  if(fmt==='pdf'&&header!=='%PDF-'||['zip','cbz','epub','docx'].includes(fmt)&&!header.startsWith('PK'))throw Error()
  requireActive(signal);copy=blob;el('savePDF').disabled=false;note.textContent='Preparando lectura…'
  const book=await archiveBook(await blob.arrayBuffer(),fmt).catch(err=>{cache?.delete(cacheKey).catch(()=>{});throw err})
  if(signal.aborted||token!==version){book.close?.();return}
  activeFile=book;let first=1
  if(cache&&!local)cache.put(cacheKey,new Response(blob)).then(async()=>{
   const keys=await cache.keys()
   for(const old of keys.slice(0,-8))await cache.delete(old)
  }).catch(()=>{})
  try{first=Number(localStorage.getItem('atenea:pagina:'+progressKey))||1}catch{}
  const i=Math.min(book.count,Math.max(1,first)),data=await decodePage(book,i)
  requireActive(signal);rendered.set(i,Promise.resolve(data))
  setSpread(wide()&&book.count>1&&data.img.naturalWidth<data.img.naturalHeight)
  el('total').textContent=el('number').max=book.count
  downloadBusy=false;work.classList.remove('downloading');work.classList.add('quiet');show(i)
 }catch{
  if(signal.aborted)return
  meter.remove();note.textContent=copy?'Esta edición no se puede mostrar en el lector.':b.drive?'Drive no entregó el archivo. Si ya lo tenés, abrilo desde el dispositivo.':'No se pudo abrir esta edición.'
  if(copy||b.direct&&!b.drive)option('Descargar en el dispositivo',()=>{if(copy)savePDF();else{const a=document.createElement('a');a.href=b.direct;a.download=b.t+'.'+(b.format||'pdf');a.rel='noreferrer';a.click()}})
  option('Abrir desde el dispositivo',()=>{
   const input=document.createElement('input');input.type='file';input.accept='.pdf,.epub,.zip,.cbz,.docx,.txt'
   input.onchange=()=>{const f=input.files[0];if(f)openWhole({key:'device:'+f.size+'-'+f.lastModified,format:ext(f.name),t:f.name.replace(/\.\w+$/i,'')},f)}
   input.click()
  })
  option('Reintentar lectura',()=>openWhole(b,local))
 }
}
window.openReading=b=>openWhole(b)
el('localFile').onchange=e=>{const f=e.target.files[0];if(f)openWhole({key:'device:'+f.size+'-'+f.lastModified,format:ext(f.name),t:f.name.replace(/\.\w+$/i,'')},f);e.target.value=''}
window.addEventListener('pagehide',silence)
})()
