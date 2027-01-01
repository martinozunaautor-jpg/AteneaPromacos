import assert from 'node:assert/strict'
import fs from 'node:fs'
import {extend,patch} from './pyv.mjs'
import base from './worker.mjs'
const json=f=>JSON.parse(fs.readFileSync(f+'.json'))
const data=json('data'),w=extend(base,data),get=p=>w.fetch(new Request('https://atenea.test'+p),{})
const h=await (await get('/')).text()
assert(h.includes('function integratePyV('))
for(const x of h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))if(x[1].includes('function integratePyV('))new Function(x[1])
const code=h.slice(h.indexOf('function integratePyV('),h.indexOf(").catch(e=>console.warn('PyV'"))
const index=h.slice(h.indexOf('function indexBook(b)'),h.indexOf("let selected='',previousY"))
const run=new Function('rows','books', 'const norm=s=>s.normalize("NFD").replace(/\\p{M}/gu,"").toLowerCase(),clean=s=>norm(s).replace(/[^a-z0-9]+/g," ").trim(),axes={authors:new Map(),genres:new Map(),years:new Map()},known=new Map(),bibliography={},dates={},keywords=[],batra=-10,primeraEdicion=()=>null,refreshCatalog=()=>{};function add(m,k,b){if(!m.has(k))m.set(k,[]);m.get(k).push(b)}\n'+index+'\n'+code+'\nbooks.forEach(indexBook); integratePyV(rows); integratePyV(rows); return axes')
const books=[...json('encoded'),...json('extraMeta64')].map(([t,a,g,format],id)=>({t:t||'',a:a||'',g:g||'',format,id,drive:true,key:'original:'+id,downloadOnly:format==='doc'}))
const old=books.length,axes=run(data.rows,books),pyv=axes.genres.get('PyV · Principios y Valores')
console.log({old,total:books.length,pyv:pyv.length,merged:pyv.filter(b=>b.id<old).map(b=>b.t)})
assert.equal(pyv.length,350)
assert.equal(axes.authors.get('Leopoldo Marechal').length,6)
assert.equal(pyv.filter(b=>b.tags.includes('Revistas')).length,82)
assert.equal(new Set(pyv.map(b=>b.key)).size,350)
assert(books.slice(0,old).every((b,i)=>b.key==='original:'+i))
assert.equal((await get('/api/pyv/999')).status,404)
for(const [i,[id,doc]] of Object.entries(data.refs)){
 assert((await get('/api/pyv/'+i+'?view=1')).headers.get('location').includes(id))
}
assert.deepEqual(await (await get('/api/pyv')).json(),data.rows)
assert.equal(patch('futura versión'),'futura versión')
globalThis.fetch=async()=>new Response('blocked',{headers:{'Content-Type':'text/html'}})
assert.equal((await get('/api/pyv/1')).status,503)
globalThis.fetch=async()=>new Response('%PDF-test',{headers:{'Content-Type':'application/pdf'}})
assert.equal(await (await get('/api/pyv/220')).text(),'%PDF-test')
console.log('OK')
for(const x of h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new Function(x[1])
assert(h.includes('disableAutoFetch:true'))
globalThis.fetch=async(url,opts)=>{
 assert.equal(opts.headers.Range,'bytes=0-4')
 return new Response('%PDF-',{status:206,headers:{'Content-Type':'application/pdf','Content-Range':'bytes 0-4/204180902'}})
}
const part=await w.fetch(new Request('https://atenea.test/api/pyv/128',{headers:{Range:'bytes=0-4'}}),{})
assert.equal(part.status,206)
assert.equal(part.headers.get('Accept-Ranges'),'bytes')
assert.equal(part.headers.get('Content-Range'),'bytes 0-4/204180902')
assert.equal(await part.text(),'%PDF-')
assert.equal((await w.fetch(new Request('https://atenea.test/api/pyv/128',{headers:{Range:'bytes=0-4,7-15'}}),{})).status,416)
console.log('Partial reading OK')
