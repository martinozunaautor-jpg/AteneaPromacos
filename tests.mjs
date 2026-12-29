import assert from 'node:assert/strict'
import {handle,resolve} from './functions/resolver.mjs'
import fs from 'node:fs'
const catalog=JSON.parse(fs.readFileSync('dist/libros.json'))
const req=n=>new Request('https://atenea.test/api/libro/'+n)
assert.equal(await resolve(catalog[0]),'https://www.elejandria.com/libro/link_descarga_libro/84/109')
assert.equal((await handle(req(999999),catalog)).status,404)
const orig=globalThis.fetch
globalThis.fetch=async url=>new Response(url.endsWith('libros/a')?'<a href="/libro/amor/poeta/9999">AMOR</a>':url.endsWith('/9999')?'<a href="/libro/descargar/amor/poeta/9999/123">Descargar en PDF</a>':'%PDF-test')
assert.equal(await (await handle(req(0),[['Amor','Poeta','https://www.elejandria.com/libros/a']])).text(),'%PDF-test')
globalThis.fetch=async()=>new Response('<html>error</html>')
assert.equal((await handle(req(0),catalog)).status,503)
globalThis.fetch=orig
if(process.argv.includes('--online')){
 for(const i of [0,catalog.findIndex(b=>b[5]?.includes('argentina.gob.ar')),catalog.findIndex(b=>b[5]?.includes('pruebat.org'))]){
  if(i<0)continue
  const response=await handle(req(i),catalog)
  console.log(catalog[i][0],response.status,response.headers.get('content-type'))
  assert.equal(response.status,200)
  const data=await response.arrayBuffer()
  assert.equal(Buffer.from(data).subarray(0,5).toString(),'%PDF-')
  console.log(data.byteLength,'bytes')
 }
}
for(const row of catalog){
 if(row[5])assert.match(row[5],/^https:\/\/(www\.elejandria\.com|www\.argentina\.gob\.ar|pruebat\.org|pdf\.infolibros\.org)\//)
 if(row[7])assert.ok(Array.isArray(row[7]))
}

import {collection} from './functions/collections.mjs'
const ele=catalog.filter(b=>b[2]?.startsWith('https://www.elejandria.com/libro/'))
assert.ok(ele.length>=2399)
assert.equal(new Set(ele.map(b=>b[2].split('/').at(-1))).size,ele.length)
const ar=catalog.flatMap(b=>[b[5],...(b[7]||[])]).filter(u=>u?.startsWith('https://www.argentina.gob.ar/sites/default/files/'))
assert.equal(new Set(ar).size,133)
assert.equal(ar.length,133)
assert.ok(ele.filter(b=>b[5]?.includes('link_descarga_libro')).length>=2395)
assert.ok(!JSON.stringify(catalog).includes('drive.google.com'))
const dummy=[['Libro','Autor','Serie','pdf','interno','privado']]
const get=p=>new Request('https://test.invalid/api/colecciones'+p)
assert.deepEqual(await (await collection(get(''),dummy)).json(),[dummy[0].slice(0,4)])
assert.equal((await collection(get('/1'),dummy)).status,404)
globalThis.fetch=async()=>new Response('Acceso',{headers:{'content-type':'text/html'}})
assert.equal((await collection(get('/0'),dummy)).status,503)
globalThis.fetch=async()=>new Response('%PDF-test')
assert.equal(await (await collection(get('/0'),dummy)).text(),'%PDF-test')
for(const [src,host] of [['ar','www.argentina.gob.ar'],['info','pdf.infolibros.org']]){
 const i=catalog.findIndex(r=>r[7]?.some(u=>new URL(u).hostname===host))
 assert.ok(i>=0)
 globalThis.fetch=async u=>{assert.equal(new URL(u).hostname,host);return new Response('%PDF-test')}
 assert.equal((await handle(new Request(req(i).url+'?fuente='+src),catalog)).status,200)
}
globalThis.fetch=async()=>new Response(new Uint8Array([80,75,3,4,0]))
assert.equal((await handle(req(catalog.findIndex(r=>r[8]==='epub')),catalog)).status,200)
globalThis.fetch=orig
