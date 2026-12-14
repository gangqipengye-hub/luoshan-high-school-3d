const assert=require('node:assert/strict')
const crypto=require('node:crypto')
const fs=require('node:fs')
const http=require('node:http')
const path=require('node:path')
const zlib=require('node:zlib')
const {chromium}=require('playwright-core')

const dist=path.resolve(__dirname,'../dist'),out=path.join(__dirname,'build')
const reportPath=path.join(out,'site-check.json')
const timeout=Number(process.env.CHECK_LOAD_TIMEOUT)||120000
const started=process.hrtime.bigint()
const timestamp=()=>({at:new Date().toISOString(),elapsedMs:Number(process.hrtime.bigint()-started)/1e6})
const report={
 startedAt:new Date().toISOString(),target:dist,
 viewport:{width:1280,height:800},reducedMotion:'reduce',qualityPreference:'eco',
 artifacts:[],checks:[],loads:[],contexts:[],requests:[],serverRequests:[],networkEvents:[],events:[],
 pageErrors:[],consoleErrors:[],warnings:[],thirdPartyRequests:[],requestFailures:[],cleanupRequestFailures:[],cleanupEvents:[],failures:[],
 toolNotes:[
  'Historical HTTP gzip streaming-read runs emitted native CDP ERR_ABORTED and left response.finished() pending despite complete decoded bytes. Runtime request failures remain hard failures; application readiness and a separate arrayBuffer() integrity check do not waive them.',
  'ERR_ABORTED events emitted while intentionally closing a context or browser are recorded separately from runtime failures.'
 ]
}
fs.mkdirSync(out,{recursive:true})
let transport='gzip-file',phase='home',origin,server,browser,page,closingBrowser=false
const observed=new Map()
const closingContexts=new WeakSet()
const contextEntries=new WeakMap()
const isModel=url=>/\.glb(?:\.gz)?$/i.test(new URL(url).pathname)
const event=(name,details={})=>report.events.push({event:name,phase,...timestamp(),...details})
const fingerprint=file=>{
 const data=fs.readFileSync(path.join(dist,file))
 return {file,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')}
}
function pass(name){report.checks.push(name);console.log('PASS',name)}
async function bounded(promise,label,limit=timeout){
 let timer
 try{return await Promise.race([promise,new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(new Error(label+' timed out after '+limit+' ms.')),limit)
 })])}finally{clearTimeout(timer)}
}
function mime(file){
 return ({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.gz':'application/gzip',
  '.glb':'model/gltf-binary','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8'})[path.extname(file)]||'application/octet-stream'
}
async function serve(){
 server=http.createServer(async(req,res)=>{
  const entry={id:'server-'+(report.serverRequests.length+1),phase,method:req.method,path:req.url,transport,started:timestamp()}
  report.serverRequests.push(entry)
  res.once('finish',()=>{entry.completed=true;entry.finished=timestamp()})
  res.once('close',()=>{entry.closed=timestamp();entry.writableFinished=res.writableFinished})
  req.once('aborted',()=>{entry.aborted=timestamp()})
  try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   const file=path.resolve(dist,pathname==='/'?'index.html':pathname.replace(/^\/+/,''))
   if(!file.startsWith(dist+path.sep)){entry.status=403;res.writeHead(403);res.end();return}
   if(!['GET','HEAD'].includes(req.method)){entry.status=405;res.writeHead(405);res.end();return}
   const stat=await fs.promises.stat(file)
   if(!stat.isFile()){entry.status=404;res.writeHead(404);res.end();return}
   const encoded=pathname.endsWith('/campus.glb.gz')&&entry.transport==='http-gzip'
   const headers={
    'Content-Type':encoded?'model/gltf-binary':mime(file),
    'Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
    'X-Site-Check-Request':entry.id
   }
   if(encoded)headers['Content-Encoding']='gzip'
   Object.assign(entry,{status:200,bytes:stat.size,contentEncoding:encoded?'gzip':null})
   res.writeHead(200,headers)
   if(req.method==='HEAD'){res.end();return}
   const stream=fs.createReadStream(file)
   stream.once('end',()=>{entry.fileReadFinished=timestamp()})
   stream.on('error',error=>{entry.error=error.message;entry.errorAt=timestamp();res.destroy(error)})
   res.on('close',()=>stream.destroy())
   stream.pipe(res)
  }catch(error){
   entry.status=error.code==='ENOENT'?404:500
   entry.error=error.message
   if(!res.headersSent)res.writeHead(entry.status)
   res.end()
  }
 })
 await new Promise((resolve,reject)=>{
  server.once('error',reject)
  server.listen(0,'127.0.0.1',()=>{server.off('error',reject);resolve()})
 })
 origin='http://127.0.0.1:'+server.address().port
 report.origin=origin
}
async function observe(){
 const context=page.context()
 const contextId=contextEntries.get(context).id
 page.on('pageerror',error=>report.pageErrors.push({phase,contextId,...timestamp(),message:error.message}))
 page.on('console',message=>{
  const entry={phase,contextId,...timestamp(),message:message.text().slice(0,2000)}
  if(message.type()==='error')report.consoleErrors.push(entry)
  if(message.type()==='warning')report.warnings.push(entry)
 })
 page.on('request',request=>{
  const url=request.url()
  const entry={id:'request-'+(report.requests.length+1),contextId,phase,url,method:request.method(),type:request.resourceType(),started:timestamp()}
  report.requests.push(entry);observed.set(request,entry)
  if(/^https?:/i.test(url)&&new URL(url).origin!==origin)report.thirdPartyRequests.push({phase,contextId,requestId:entry.id,url})
 })
 page.on('response',response=>{
  const entry=observed.get(response.request())
  if(entry)Object.assign(entry,{status:response.status(),contentEncoding:response.headers()['content-encoding']||null,
   serverRequestId:response.headers()['x-site-check-request']||null,response:timestamp()})
 })
 page.on('requestfinished',request=>{
  const entry=observed.get(request)
  if(entry)Object.assign(entry,{finished:timestamp(),timing:request.timing()})
 })
 page.on('requestfailed',request=>{
  const original=observed.get(request),failed=timestamp()
  const entry={phase:original?.phase||phase,contextId,requestId:original?.id||null,serverRequestId:original?.serverRequestId||null,
   ...failed,url:request.url(),error:request.failure()?.errorText,matchedRequest:Boolean(original),
   contextClosingStarted:contextEntries.get(context).closingStarted||null,browserClosing:closingBrowser}
  if(original)Object.assign(original,{failed,timing:request.timing(),error:entry.error})
  if((closingBrowser||closingContexts.has(context))&&entry.error==='net::ERR_ABORTED')report.cleanupRequestFailures.push(entry)
  else report.requestFailures.push(entry)
 })
 // Record Chromium's original request IDs and network lifecycle independently
 // of Playwright's requestfinished/requestfailed abstractions. Only model
 // requests are retained to keep the diagnostic report small.
 const session=await context.newCDPSession(page),models=new Map()
 session.on('Network.requestWillBeSent',entry=>{
  if(!isModel(entry.request.url))return
  models.set(entry.requestId,entry.request.url)
  report.networkEvents.push({event:'requestWillBeSent',contextId,cdpRequestId:entry.requestId,url:entry.request.url,
   cdpTimestamp:entry.timestamp,wallTime:entry.wallTime,...timestamp()})
 })
 session.on('Network.responseReceived',entry=>{
  if(!models.has(entry.requestId))return
  const headers=entry.response.headers
  report.networkEvents.push({event:'responseReceived',contextId,cdpRequestId:entry.requestId,url:models.get(entry.requestId),
   status:entry.response.status,headers,cdpTimestamp:entry.timestamp,...timestamp()})
 })
 for(const name of ['loadingFinished','loadingFailed'])session.on('Network.'+name,entry=>{
  if(!models.has(entry.requestId))return
  report.networkEvents.push({event:name,contextId,cdpRequestId:entry.requestId,url:models.get(entry.requestId),...entry,...timestamp()})
 })
 await session.send('Network.enable')
}
async function newPage(){
 const context=await browser.newContext({viewport:report.viewport,deviceScaleFactor:1,reducedMotion:'reduce'})
 const entry={id:'context-'+(report.contexts.length+1),phase,created:timestamp()}
 report.contexts.push(entry);contextEntries.set(context,entry)
 // Delivery checks use the documented eco preference. The separate viewer
 // matrix covers automatic and all manual quality modes.
 await context.addInitScript(()=>{localStorage.setItem('luoshan:quality:v1','eco')})
 page=await context.newPage();page.setDefaultTimeout(15000);await observe()
 return context
}
async function closeContext(context){
 // DevTools may dispatch requestfailed after context.close() resolves; retain
 // the lifecycle state for this context instead of using a transient flag.
 closingContexts.add(context)
 const entry=contextEntries.get(context)
 entry.closingStarted=timestamp()
 report.cleanupEvents.push({phase,contextId:entry.id,event:'context-close-started',...entry.closingStarted})
 await bounded(context.close(),'context cleanup',10000)
 entry.closed=timestamp()
 report.cleanupEvents.push({phase,contextId:entry.id,event:'context-close-finished',...entry.closed})
}
async function ready(expectedView,expectedMood){
 console.log('STEP',phase,'waiting for viewer readiness')
 event('viewer-ready-wait-started',{contextId:contextEntries.get(page.context()).id})
 await bounded(page.waitForFunction(()=>['true','error'].includes(document.body.dataset.ready),null,{timeout}),phase+' viewer readiness')
 const state=await page.evaluate(()=>({ready:document.body.dataset.ready,message:document.querySelector('#state')?.textContent||''}))
 assert.equal(state.ready,'true','The viewer must be ready: '+state.message)
 await page.waitForSelector('#boot',{state:'detached',timeout})
 await page.waitForFunction(()=>window.__campusDiagnostics&&!window.__campusDiagnostics.snapshot().scheduled,null,{timeout})
 const diagnostics=await page.evaluate(()=>{
  const d=window.__campusDiagnostics
  return {version:d.version,startupMs:d.startupMs,source:d.source,...d.snapshot()}
 })
 assert.equal(diagnostics.source,'external','The website must load its external model.')
 assert.equal(diagnostics.view,expectedView,'The clicked viewpoint must survive scene initialization.')
 assert.equal(diagnostics.mood,expectedMood,'The clicked weather must survive scene initialization.')
 assert.equal(diagnostics.motionEnabled,false,'Reduced motion must keep continuous effects paused.')
 assert.equal(diagnostics.contextLost,false,'The WebGL context must remain available.')
 report.loads.push({phase,contextId:contextEntries.get(page.context()).id,...timestamp(),url:page.url(),transport,diagnostics})
 event('viewer-ready-confirmed',{contextId:contextEntries.get(page.context()).id})
 return diagnostics
}
async function modelResponse(pending,encoding){
 const response=await bounded(pending,phase+' model response headers')
 console.log('STEP',phase,'model response received',response.status())
 assert.equal(response.status(),200,'The model request must succeed.')
 assert.equal(response.headers()['content-encoding']||null,encoding,'The server must exercise the requested gzip transport.')
 return response
}
async function decodedModelIntegrity(){
 event('integrity-fetch-started',{contextId:contextEntries.get(page.context()).id})
 const decoded=zlib.gunzipSync(fs.readFileSync(path.join(dist,'assets/campus.glb.gz')))
 const expected={bytes:decoded.length,sha256:crypto.createHash('sha256').update(decoded).digest('hex')}
 assert.equal(decoded.toString('ascii',0,4),'glTF','The served model must decompress to a GLB file.')
 const actual=await bounded(page.evaluate(async url=>{
  const response=await fetch(url,{cache:'no-store'})
  if(!response.ok)throw Error('Model integrity request returned '+response.status)
  const buffer=await response.arrayBuffer()
  if(buffer.byteLength<12)throw Error('The decoded model is incomplete.')
  const view=new DataView(buffer)
  const digest=await crypto.subtle.digest('SHA-256',buffer)
  return {status:response.status,contentEncoding:response.headers.get('content-encoding'),
   magic:String.fromCharCode(...new Uint8Array(buffer,0,4)),version:view.getUint32(4,true),
   declaredBytes:view.getUint32(8,true),bytes:buffer.byteLength,
   sha256:Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')}
 },origin+'/assets/campus.glb.gz?check=integrity'),phase+' decoded model integrity',30000)
 report.decodedModelIntegrity={expected,actual}
 event('integrity-fetch-finished',{contextId:contextEntries.get(page.context()).id})
 assert.equal(actual.status,200)
 assert.equal(actual.contentEncoding,'gzip')
 assert.equal(actual.magic,'glTF','The browser must receive decoded GLB bytes rather than gzip bytes.')
 assert.equal(actual.version,2)
 assert.equal(actual.declaredBytes,actual.bytes,'The GLB header must describe the complete decoded body.')
 assert.equal(actual.bytes,expected.bytes,'The decoded model must have its full original length.')
 assert.equal(actual.sha256,expected.sha256,'The browser must receive exactly the locally verified model.')
}
async function check(){
 for(const file of ['index.html','landing.js','campus.html','assets/campus.glb.gz'])report.artifacts.push(fingerprint(file))
 await serve()
 const explicit=process.env.CHROME_PATH
 if(explicit)assert(fs.existsSync(explicit),'CHROME_PATH does not exist: '+explicit)
 browser=await chromium.launch({
  ...(explicit?{executablePath:explicit}:{}),headless:true,
  args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
   ...(process.platform==='linux'?['--no-sandbox']:[])]
 })
 report.browser=explicit||'Playwright bundled Chromium (headless)'
 report.browserVersion=browser.version()
 let context=await newPage()
 await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout})
 const photos=page.locator('[data-lightbox] img')
 assert.equal(await photos.count(),6,'The homepage must show all six scene photographs.')
 const imageResults=[]
 for(let i=0;i<6;i++){
  const photo=photos.nth(i)
  await photo.scrollIntoViewIfNeeded()
  imageResults.push(await photo.evaluate(async image=>{
   await image.decode()
   return {src:image.currentSrc,width:image.naturalWidth,height:image.naturalHeight}
  }))
 }
 assert(imageResults.every(image=>image.width>0&&image.height>0),'All six images must decode.')
 report.home={images:imageResults,modelRequests:report.requests.filter(request=>request.phase==='home'&&/^https?:/.test(request.url)&&isModel(request.url)).length}
 assert.equal(report.home.modelRequests,0,'The homepage must not download the 3D model.')
 assert(await page.locator('h1').evaluate(element=>element.getBoundingClientRect().height>0),'The heading must have a rendered font.')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'The homepage must not overflow horizontally.')
 await page.evaluate(()=>scrollTo(0,0))
 await page.screenshot({path:path.join(out,'site-home.jpg'),quality:88,timeout:45000})
 pass('homepage: six decoded images, visible text, no horizontal overflow and no model request')

 phase='external-gzip-file'
 const link=page.locator('a.scene-enter[href*="view=bridge"][href*="mood=night"]')
 assert.equal(await link.count(),1,'A real night-scene entry link must be present.')
 const expected=new URL(await link.getAttribute('href'),page.url())
 assert.equal(expected.origin,origin)
 assert.equal(expected.pathname,'/campus.html')
 const route=new URLSearchParams(expected.hash.slice(1))
 const response=page.waitForResponse(response=>isModel(response.url()),{timeout})
 await Promise.all([link.click({noWaitAfter:true}),modelResponse(response,null)])
 await ready(route.get('view'),route.get('mood'))
 await page.screenshot({path:path.join(out,'site-viewer.jpg'),quality:88,timeout:45000})
 pass('website: a real scene link loads the external gzip file and restores its view and mood')

 // Isolate delivery modes in fresh browser contexts so their request and
 // cleanup lifecycles can be attributed independently.
 await closeContext(context)
 phase='external-http-gzip';transport='http-gzip'
 context=await newPage()
 console.log('STEP',phase,'loading a fresh page with Content-Encoding gzip')
 const transparentResponse=page.waitForResponse(response=>isModel(response.url()),{timeout})
 await Promise.all([bounded(page.goto(expected.href,{waitUntil:'domcontentloaded',timeout}),phase+' document load'),modelResponse(transparentResponse,'gzip')])
 await ready(route.get('view'),route.get('mood'))
 await decodedModelIntegrity()
 pass('website: Content-Encoding gzip is transparently decoded without a second decompression')

 for(const artifact of report.artifacts)assert.deepEqual(fingerprint(artifact.file),artifact,'Build inputs changed during the check: '+artifact.file)
 pass('website: the tested files remained unchanged throughout verification')
 await closeContext(context)
}
;(async()=>{
 try{await check()}
 catch(error){
  report.failures.push(error.stack||error.message)
  if(page&&!page.isClosed())await bounded(page.evaluate(()=>({
   url:location.href,ready:document.body?.dataset.ready||null,message:document.querySelector('#state')?.textContent||null,
   diagnostics:window.__campusDiagnostics?.snapshot?.()||null
  })),phase+' failure state',5000).then(state=>{report.failureState=state}).catch(error=>{report.failureStateError=error.message})
  fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n')
  if(page&&!page.isClosed())await page.screenshot({path:path.join(out,'site-failure.jpg'),quality:85,timeout:10000})
   .catch(error=>{report.failureScreenshotError=error.message})
 }finally{
  closingBrowser=true
  report.cleanupEvents.push({phase,event:'browser-close-started',...timestamp()})
  if(browser)await bounded(browser.close(),'browser cleanup',10000).catch(error=>report.failures.push(error.message))
  if(server?.listening){server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve))}
  for(const field of ['pageErrors','consoleErrors','thirdPartyRequests','requestFailures']){
   if(report[field].length)report.failures.push(field+': '+JSON.stringify(report[field]))
  }
  const badResponses=report.requests.filter(request=>request.status>=400)
  if(badResponses.length)report.failures.push('HTTP errors: '+JSON.stringify(badResponses))
  if(report.loads.length===2&&!report.failures.length)pass('website: zero page errors, console errors, third-party requests and failed requests')
  report.finishedAt=new Date().toISOString();report.passed=report.failures.length===0
  fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n')
 }
 if(report.passed)console.log('PASS',report.checks.length+' checks; report: '+reportPath)
 else{console.error(report.failures.join('\n'));process.exitCode=1}
})()
