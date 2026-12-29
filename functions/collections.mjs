export async function collection(request,entries){
 const url=new URL(request.url),path=url.pathname
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
 if(request.method!=='GET')return new Response(null,{status:405})
 if(path==='/api/colecciones')return Response.json(entries.map(x=>x.slice(0,4)),{headers})
 const m=path.match(/^\/api\/colecciones\/(\d+)$/),row=m&&entries[+m[1]]
 if(!row)return new Response(null,{status:404})
 const [title,,,fmt,id,key]=row
 const target=new URL('https://drive.usercontent.google.com/download')
 target.searchParams.set('id',id);target.searchParams.set('export','download')
 if(key)target.searchParams.set('resourcekey',key)
 try{
  const r=await fetch(target,{redirect:'error',signal:AbortSignal.timeout(90000)})
  if(!r.ok||/text\/html/i.test(r.headers.get('content-type'))||Number(r.headers.get('content-length'))>180000000)throw Error()
  return new Response(r.body,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(title+'.'+fmt)}})
 }catch{return new Response('Google no entregó el archivo. Abrí una copia desde tu dispositivo.',{status:503,headers})}
}
