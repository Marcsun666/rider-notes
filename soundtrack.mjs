import recording from './public/audio/recording.json' with {type:'json'};

// Static Assets can return the full recording to a Range request. Stream the requested
// bytes from that recording without holding a copy of the whole album in Worker memory.
function selectedBytes(stream, first, last) {
  const reader=stream.getReader();
  let offset=0;
  return new ReadableStream({
    async pull(controller) {
      while(offset<=last){
        const part=await reader.read();
        if(part.done){controller.error(new Error('Incomplete audio asset'));return;}
        const start=offset;
        offset+=part.value.byteLength;
        if(offset<=first)continue;
        controller.enqueue(part.value.subarray(Math.max(0,first-start),Math.min(part.value.byteLength,last-start+1)));
        if(offset>last){controller.close();await reader.cancel();}
        return;
      }
    },
    cancel(reason){return reader.cancel(reason);}
  });
}

export async function soundtrack(request, assets) {
  const range=request.headers.get('Range');
  if(!['GET','HEAD'].includes(request.method))return assets.fetch(request);
  const headers=new Headers(request.headers);
  headers.delete('Range');headers.delete('If-Range');
  headers.set('Accept-Encoding','identity');
  const file=await assets.fetch(new Request(request,{headers}));
  if(file.status!==200)return file;
  const out=new Headers(file.headers);
  out.set('Accept-Ranges','bytes');
  const full=()=>new Response(file.body,{status:200,headers:out});
  const tag=request.headers.get('If-Range');
  if(!range||request.method==='HEAD'||(tag&&tag!==out.get('ETag')&&tag!==out.get('Last-Modified')))return full();
  // Some asset bindings omit Content-Length even for a static unencoded file.
  const size=Number(out.get('Content-Length'))||recording.bytes;
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if(!(size>0)||!match||(!match[1]&&!match[2]))return full();
  const first=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
  const last=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
  if(first>last||first>=size){
    await file.body.cancel();out.set('Content-Range','bytes */'+size);out.delete('Content-Length');
    return new Response(null,{status:416,headers:out});
  }
  const length=last-first+1;
  out.set('Content-Range','bytes '+first+'-'+last+'/'+size);out.set('Content-Length',String(length));
  const body=selectedBytes(file.body,first,last);
  if(typeof FixedLengthStream==='undefined')return new Response(body,{status:206,headers:out});
  const fixed=new FixedLengthStream(length);
  // A cancelled seek or navigation also cancels the source through pipeTo.
  body.pipeTo(fixed.writable).catch(()=>{});
  return new Response(fixed.readable,{status:206,headers:out});
}
