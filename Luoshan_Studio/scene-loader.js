const yieldToPage=()=>new Promise(resolve=>setTimeout(resolve,0))

async function inlineBytes(node,onProgress){
  const encoded=node.textContent.trim()
  node.textContent=''
  const padding=encoded.endsWith('==')?2:encoded.endsWith('=')?1:0
  const bytes=new Uint8Array(encoded.length/4*3-padding)
  const chunkSize=1024*1024 // Must be a multiple of four for independent Base64 blocks.
  let offset=0
  for(let start=0;start<encoded.length;start+=chunkSize){
    const block=atob(encoded.slice(start,start+chunkSize))
    for(let i=0;i<block.length;i++)bytes[offset++]=block.charCodeAt(i)
    onProgress(offset/bytes.length)
    await yieldToPage()
  }
  return bytes
}

async function downloadBytes(url,onProgress){
  const response=await fetch(url,{credentials:'same-origin'})
  if(!response.ok)throw new Error('模型下载失败（'+response.status+'），请检查网络后重试。')
  // Encoded responses are already decoded by fetch. Read them through the
  // native body consumer: compressed Content-Length is not a progress total,
  // and Chromium can abort a decoded gzip request after a manual reader ends.
  const encoding=response.headers.get('content-encoding')
  if(encoding&&encoding.trim().toLowerCase()!=='identity'){
    onProgress(null)
    return new Uint8Array(await response.arrayBuffer())
  }
  const total=Number(response.headers.get('content-length'))
  if(!response.body)return new Uint8Array(await response.arrayBuffer())
  const reader=response.body.getReader(),chunks=[]
  let length=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    chunks.push(value);length+=value.length
    onProgress(total?Math.min(length/total,1):null,length)
  }
  const bytes=new Uint8Array(length)
  let offset=0
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
  return bytes
}

export async function loadSceneBuffer(node,onProgress){
  const source=node.dataset.src?'external':'inline'
  if(source==='external'&&location.protocol==='file:')throw new Error('这个页面需要通过网站打开。离线浏览请打开同目录中的 offline.html。')
  const bytes=source==='external'?await downloadBytes(node.dataset.src,onProgress):await inlineBytes(node,onProgress)
  node.remove()
  onProgress(1)
  await yieldToPage()
  let buffer=bytes.buffer
  if(bytes[0]===0x1f&&bytes[1]===0x8b){
    if(typeof DecompressionStream==='undefined')throw new Error('当前浏览器不支持模型解压，请使用新版 Chrome、Edge 或 Safari。')
    buffer=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }
  if(buffer.byteLength<12||new DataView(buffer).getUint32(0,true)!==0x46546c67)throw new Error('模型文件不完整，请重新下载或刷新页面。')
  return {buffer,source}
}
