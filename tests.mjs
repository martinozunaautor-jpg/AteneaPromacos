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
