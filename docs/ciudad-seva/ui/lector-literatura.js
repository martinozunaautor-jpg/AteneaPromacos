/* Separate Literature reader, consuming only verified text endpoints. */
(()=>{
'use strict';
const api=window.AteneaLiteratura;if(!api)return;
const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const paths={back:'M20 12H4m7-7-7 7 7 7',bookmark:'M5 3h14v18l-7-5-7 5Z',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',book:'M12 5C8 2 4 3 2 4v16c4-2 7-2 10 0 3-2 6-2 10 0V4c-3-1-6-2-10 1Z M12 5v15',single:'M5 3h14v18H5z',sound:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',plus:'M12 5v14M5 12h14',minus:'M5 12h14'};
function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',paths[name]);s.append(p);return s}
function button(label,ico,fn,cls='',text=''){const b=E('button',cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);if(ico)b.append(icon(ico));if(text)b.append(E('span','lr-listen-label',text));b.onclick=fn;return b}
let active=null;
const get=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const set=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}};
async function open(item){
 if(active)active.close();const key='atenea-literatura-progress:'+item.id;
 const dialog=E('dialog','lit-reader');dialog.setAttribute('aria-label','Lector de Literatura: '+item.title);document.body.append(dialog);active=dialog;
 const top=E('div','lr-top'),bottom=E('div','lr-bottom'),stage=E('div','lr-stage'),book=E('div','lr-book'),msg=E('div','lr-message','Abriendo texto…');stage.append(book,msg);
 let text='',pages=[],at=0,size=get('atenea-literatura-size',100),spread=get('atenea-literatura-spread',true),busy=false,closed=false,voice=false,resizeTimer,anchor=get(key,0),request=new AbortController();
 const mobile=()=>matchMedia('(max-width:650px)').matches;
 const isSpread=()=>!mobile()&&spread;
 const stopVoice=()=>{if('speechSynthesis'in window)window.speechSynthesis.cancel();voice=false;listen?.setAttribute('aria-pressed','false')};
 const close=button('Volver','back',()=>dialog.close());
 const title=E('strong','lr-title',item.title),brand=E('span','lr-brand','AteneaPromacos');
 const mark=button('Guardar en mi lista','bookmark',()=>{const ids=new Set(get('atenea-literatura-saved',[]));ids.has(item.id)?ids.delete(item.id):ids.add(item.id);set('atenea-literatura-saved',[...ids]);mark.setAttribute('aria-pressed',String(ids.has(item.id)))});
 mark.setAttribute('aria-pressed',String(get('atenea-literatura-saved',[]).includes(item.id)));
 const dl=button('Descargar texto','download',()=>{if(!text)return;const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=E('a');a.href=u;a.download=item.title.replace(/[\\/:*?"<>|]/g,'_')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)},'lr-download');
 const full=button('Pantalla completa','full',()=>document.fullscreenElement?document.exitFullscreen?.():dialog.requestFullscreen?.().catch(()=>{}),'lr-full');
 top.append(close,brand,title,mark,dl,full);
 const before=button('Página anterior','prev',()=>turn(-1)),after=button('Página siguiente','next',()=>turn(1)),edgeA=button('Página anterior','prev',()=>turn(-1),'lr-edge prev'),edgeB=button('Página siguiente','next',()=>turn(1),'lr-edge next');stage.append(edgeA,edgeB);
 const count=E('span','lr-page-count','—'),range=E('input','lr-progress');range.type='range';range.min='1';range.max='1';range.value='1';range.setAttribute('aria-label','Posición de lectura');range.oninput=()=>jump(Number(range.value)-1);
 const zoomLabel=E('span','lr-zoom-percent',size+' %');
 const zoom=(delta)=>{size=Math.max(75,Math.min(160,size+delta));set('atenea-literatura-size',size);zoomLabel.textContent=size+' %';repaginate()};
 const layout=button('Cambiar una o dos páginas','book',()=>{spread=!spread;set('atenea-literatura-spread',spread);repaginate()},'lr-layout');
 const listen=button('Escuchar','sound',()=>{if(!('speechSynthesis'in window)||!text)return;if(voice){stopVoice();return}const visible=pages.slice(at,at+(isSpread()?2:1)).map(p=>text.slice(p.start,p.end)).join('\n');const u=new SpeechSynthesisUtterance(visible);u.lang='es-AR';voice=true;listen.setAttribute('aria-pressed','true');u.onend=u.onerror=()=>{voice=false;listen.setAttribute('aria-pressed','false')};speechSynthesis.speak(u)},'lr-listen','Escuchar');
 if(!('speechSynthesis'in window))listen.disabled=true;
 listen.setAttribute('aria-pressed','false');
 const controls=E('div','lr-controls');controls.append(button('Reducir tamaño','minus',()=>zoom(-10)),zoomLabel,button('Aumentar tamaño','plus',()=>zoom(10)),layout,listen);
 bottom.append(before,count,range,after,controls);dialog.append(top,stage,bottom);dialog.showModal();
 function pageShell(side,index,content,heading=false,blank=false){const page=E('div','lr-page '+side+(blank?' blank':'')),body=E('div','lr-page-body');if(heading){const h=E('div','lr-heading');h.append(E('h2','',item.title),E('div','lr-ornament','✧'),E('i','',item.author));body.append(h)}body.append(document.createTextNode(content||''));page.append(body,E('span','lr-number',blank?'':String(index+1)));return page}
 function paint(){if(!pages.length)return;book.classList.toggle('single',!isSpread());book.style.setProperty('--lr-size',(Math.max(17,Math.min(25,window.innerWidth*(isSpread()?.018:.045)))*size/100)+'px');const p=pages[at];const a=pageShell('left',at,text.slice(p.start,p.end),at===0);book.replaceChildren(a);if(isSpread()){const r=pages[at+1];book.append(pageShell('right',at+1,r?text.slice(r.start,r.end):'',false,!r))}const end=Math.min(pages.length,at+(isSpread()?2:1));count.textContent=(isSpread()?'Páginas ':'Pág. ')+(at+1)+(end>at+1?'–'+end:'')+' de '+pages.length;range.max=String(pages.length);range.value=String(at+1);before.disabled=edgeA.disabled=at===0;after.disabled=edgeB.disabled=end>=pages.length;anchor=p.start;set(key,anchor)}
 function splitAt(target,start){if(target>=text.length)return text.length;const lower=Math.max(start+1,target-120);for(let i=target;i>lower;i--)if(/\s/.test(text.charAt(i-1)))return i;if(/[\uD800-\uDBFF]/.test(text.charAt(target-1)))return Math.max(start+1,target-1);return Math.max(start+1,target)}
 function calculate(){if(!text||closed)return;stopVoice();busy=true;book.classList.toggle('single',!isSpread());book.style.setProperty('--lr-size',(Math.max(17,Math.min(25,window.innerWidth*(isSpread()?.018:.045)))*size/100)+'px');
 const probe=pageShell('left',0,'',false);book.replaceChildren(probe);if(isSpread())book.append(pageShell('right',1,'',false,true));const target=probe.getBoundingClientRect();const test=pageShell('left',0,'',false);test.classList.add('lr-measure');test.style.width=target.width+'px';test.style.height=target.height+'px';test.style.setProperty('--lr-size',book.style.getPropertyValue('--lr-size'));dialog.append(test);const body=test.querySelector('.lr-page-body');
 const fits=(start,end,first)=>{body.replaceChildren();if(first){const h=E('div','lr-heading');h.append(E('h2','',item.title),E('div','lr-ornament','✧'),E('i','',item.author));body.append(h)}body.append(document.createTextNode(text.slice(start,end)));return body.scrollHeight<=body.clientHeight+1};
 const out=[];let start=0,last=1800;while(start<text.length){let low=start+1,high=Math.min(text.length,start+Math.max(400,last*2));while(high<text.length&&fits(start,high,out.length===0))high=Math.min(text.length,start+(high-start)*2);while(low<high){const mid=Math.ceil((low+high)/2);if(fits(start,mid,out.length===0))low=mid;else high=mid-1}const end=splitAt(low,start);out.push({start,end});last=Math.max(100,end-start);start=end;if(out.length>12000)break}test.remove();pages=out;if(!pages.length)return;at=Math.max(0,pages.findIndex(p=>anchor>=p.start&&anchor<p.end));if(isSpread())at-=at%2;busy=false;paint()}
 function repaginate(){if(!text)return;clearTimeout(resizeTimer);resizeTimer=setTimeout(calculate,100)}
 function jump(index){if(!pages.length||busy)return;stopVoice();at=Math.min(pages.length-1,Math.max(0,index));if(isSpread())at-=at%2;paint()}
 function turn(dir){if(busy||!pages.length)return;const next=at+dir*(isSpread()?2:1);if(next<0||next>=pages.length)return;stopVoice();const original=book.querySelector(dir>0&&isSpread()?'.lr-page.right':'.lr-page.left');if(!original||matchMedia('(prefers-reduced-motion:reduce)').matches){jump(next);return}busy=true;const clone=original.cloneNode(true);clone.classList.add('lr-turn',dir>0?'forward':'backward');clone.setAttribute('aria-hidden','true');at=next;paint();book.append(clone);setTimeout(()=>{clone.remove();busy=false},360)}
 let touch=null;book.addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});book.addEventListener('touchend',e=>{if(!touch)return;const x=e.changedTouches[0],dx=x.clientX-touch.clientX,dy=x.clientY-touch.clientY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);touch=null},{passive:true});
 dialog.addEventListener('keydown',e=>{if(e.target===range)return;if(e.key==='ArrowRight'){e.preventDefault();turn(1)}else if(e.key==='ArrowLeft'){e.preventDefault();turn(-1)}});
 window.addEventListener('resize',repaginate);dialog.addEventListener('close',()=>{closed=true;request.abort();clearTimeout(resizeTimer);stopVoice();window.removeEventListener('resize',repaginate);if(document.fullscreenElement===dialog)document.exitFullscreen?.();dialog.remove();if(active===dialog)active=null},{once:true});
 try{const r=await fetch('/api/literatura/textos/'+encodeURIComponent(item.id),{signal:request.signal,headers:{Accept:'text/plain'}});if(!r.ok||!r.headers.get('content-type')?.includes('text/plain'))throw Error('Texto no disponible');text=await r.text();if(!text.trim()||text.length>2000000)throw Error('Texto no disponible');if(closed)return;msg.remove();calculate()}catch(e){if(!closed)msg.textContent='No se pudo abrir este texto. Volvé a intentarlo.'}
}
api.setReader(open);
})();
