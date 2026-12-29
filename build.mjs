import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const assets={}
const types={js:'text/javascript',mjs:'text/javascript',html:'text/html',txt:'text/plain',webp:'image/webp',json:'application/json'}
for(const name of fs.readdirSync('dist')){
 const ext=name.split('.').pop()
 if(!types[ext])continue
 const data=fs.readFileSync('dist/'+name)
 assets['/'+name]=[types[ext],(ext==='webp'?data:gzipSync(data)).toString('base64')]
}
const server=`
const files=${JSON.stringify(assets)}
function asset(path){
 const [mime,encoded]=files[path]
 const data=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0))
 return new Response(mime==='image/webp'?data:new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'content-type':mime,'cache-control':mime==='image/webp'?'public, max-age=86400':'no-cache'}})
}
let rows
export default {async fetch(request){
 const url=new URL(request.url),path=url.pathname==='/'?'/index.html':url.pathname
 if(path.startsWith('/api/')){
  rows??=await asset('/libros.json').json()
  return handle(request,rows)
 }
 return Object.hasOwn(files,path)?asset(path):new Response('No encontrado',{status:404})
}}
`
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',fs.readFileSync('functions/resolver.mjs','utf8').replace('export async function resolve','async function resolve').replace('export async function handle','async function handle')+server)
