const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')

const mobileOnly=process.argv.includes('--mobile'),desktopOnly=process.argv.includes('--desktop')
const controlsOnly=process.argv.includes('--controls')
const effectsOnly=process.argv.includes('--effects')
const full=mobileOnly||desktopOnly||controlsOnly||effectsOnly||process.argv.includes('full')||process.argv.includes('--full')
const out=path.join(__dirname,'build')
const url=pathToFileURL(path.resolve(__dirname,'../罗山高中·新校区/打开三维校园.html')).href
const loadTimeout=Number(process.env.CHECK_LOAD_TIMEOUT)||120000
const mode=mobileOnly?'mobile':desktopOnly?'desktop':controlsOnly?'controls':effectsOnly?'effects':full?'full':'smoke'
const report={startedAt:new Date().toISOString(),target:url,mode,checks:[],contexts:[],failures:[]}
const reportPath=path.join(out,'browser-check'+(mobileOnly||desktopOnly||controlsOnly||effectsOnly?'-'+mode:'')+'.json')
fs.mkdirSync(out,{recursive:true})

function launchOptions(){
 const explicit=process.env.CHROME_PATH
 if(explicit&&!fs.existsSync(explicit))throw Error('CHROME_PATH does not exist: '+explicit)
 const bundled=fs.existsSync(chromium.executablePath())
 const candidates=[
  '/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ...[process.env.PROGRAMFILES,process.env['PROGRAMFILES(X86)'],process.env.LOCALAPPDATA]
   .filter(Boolean).flatMap(root=>[
    path.join(root,'Google/Chrome/Application/chrome.exe'),
    path.join(root,'Microsoft/Edge/Application/msedge.exe')
   ])
 ]
 const executablePath=explicit||(!bundled&&candidates.find(file=>fs.existsSync(file)))
 return {
  ...(executablePath?{executablePath}:bundled?{}:{channel:'chrome'}),
  headless:true,
  args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
   ...(process.platform==='linux'?['--no-sandbox']:[])]
 }
}
function pass(name){report.checks.push(name);console.log('PASS',name)}
async function settle(page){
 await page.waitForFunction(()=>!document.querySelector('#veil')||
  Number(getComputedStyle(document.querySelector('#veil')).opacity)<.01,{},{timeout:10000})
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
}
async function shot(page,name){
 await settle(page)
 await page.screenshot({path:path.join(out,'web_'+name+'.jpg'),quality:88,timeout:45000})
}
async function selected(page,selector,label){
 await page.waitForFunction(({selector,label})=>{
  const list=[...document.querySelectorAll(selector+'[aria-pressed="true"]')]
  return list.length===1&&list[0].textContent.trim()===label
 },{selector,label},{timeout:10000})
 await settle(page)
}
async function view(page,n){
 await page.keyboard.press(String(n))
 await selected(page,'#views button',['中庭','长廊','教室','板报','庭前','鸟瞰','连廊','楼梯','课桌'][n-1])
}
async function clickTarget(page,selector){
 // These controls are fixed in the viewport. Verify their hit target and send
 // real input without scroll-into-view waits that stall in software WebGL.
 const target=await page.locator(selector).evaluate(el=>{
  const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
  const hit=document.elementFromPoint(x,y)
  return {x,y,touch:matchMedia('(pointer:coarse)').matches,
   usable:r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
    !el.disabled&&(el===hit||el.contains(hit))}
 })
 assert(target.usable,selector+' must be visible, enabled and receive input at its centre.')
 return target
}
async function clickAt(page,target){
 if(target.touch)await page.touchscreen.tap(target.x,target.y)
 else await page.mouse.click(target.x,target.y)
}
async function clickVisible(page,selector){
 await clickAt(page,await clickTarget(page,selector))
}
async function mood(page,n){
 await clickVisible(page,'#moods button:nth-child('+(n+1)+')')
 await page.waitForFunction(n=>{
  const buttons=[...document.querySelectorAll('#moods button')]
  return buttons[n]?.getAttribute('aria-pressed')==='true'&&
   buttons.filter(b=>b.getAttribute('aria-pressed')==='true').length===1
 },n)
 await settle(page)
}
async function ready(page,record,reload=false){
 const start=Date.now()
 if(reload)await page.reload({waitUntil:'domcontentloaded',timeout:loadTimeout})
 else await page.goto(url,{waitUntil:'domcontentloaded',timeout:loadTimeout})
 await page.waitForSelector('#boot',{state:'detached',timeout:loadTimeout})
 await page.waitForFunction(()=>document.body.dataset.ready==='true',{},{timeout:loadTimeout})
 await settle(page)
 record.loads.push({
  reload,wallMs:Date.now()-start,
  diagnostics:await page.evaluate(()=>{
   const d=window.__campusDiagnostics
   return d?{startupMs:d.startupMs,source:d.source,...d.snapshot()}:null
  })
 })
 assert.equal(await page.locator('#views button').count(),9,'All nine viewpoints must be present.')
}
async function camera(page){
 const value=await page.evaluate(()=>window.__campusDiagnostics?.snapshot?.().camera??null)
 assert(value,'Camera diagnostics are required to verify that movement really changes the view.')
 return value
}
async function changed(page,before,label){
 await settle(page)
 assert.notDeepEqual(await camera(page),before,label)
}
async function idle(page,label){
 await settle(page)
 const before=await page.evaluate(()=>window.__campusDiagnostics.snapshot())
 await page.waitForTimeout(180)
 const after=await page.evaluate(()=>window.__campusDiagnostics.snapshot())
 assert.equal(after.frames,before.frames,label+': no new frames while idle.')
 assert.equal(after.scheduled,false,label+': no animation frame remains scheduled.')
}
async function animated(page){
 const frames=await page.evaluate(()=>window.__campusDiagnostics.snapshot().frames)
 await page.waitForFunction(frames=>window.__campusDiagnostics.snapshot().frames>frames,frames,{timeout:10000})
}
async function cleanState(page,hidden){
 await page.waitForFunction(hidden=>
  document.body.classList.contains('clean')===hidden&&document.querySelector('#ui').inert===hidden,hidden)
}
async function quality(page,value){
 if(!await page.locator('#settings').evaluate(el=>el.open))await clickVisible(page,'#quality')
 await page.locator('#quality-select').selectOption(value)
 await page.waitForFunction(value=>{
  const actual=document.querySelector('#world').dataset.quality
  return value==='auto'?['eco','balanced','high'].includes(actual):actual===value
 },value)
 await settle(page)
}
async function motion(page,enabled,target){
 if(target)await clickAt(page,target)
 else await clickVisible(page,'#quality')
 await page.locator('#motion').setChecked(enabled)
 await page.locator('#settings-close').click()
 await settle(page)
}
async function desktop(page,record){
 record.stage='initial load'
 await page.addInitScript(()=>{
  if(!sessionStorage.getItem('luoshan-check:seeded')){
   localStorage.setItem('luoshan:quality:v1','constructor')
   sessionStorage.setItem('luoshan-check:seeded','1')
  }
 })
 await ready(page,record)
 assert.equal(await page.locator('#quality-select').inputValue(),'auto','An invalid cached quality must fall back to auto.')
 await selected(page,'#views button','中庭')
 await shot(page,'day')
 await idle(page,'Sunny courtyard')
 pass('desktop: initial scene is ready and invalid quality cache falls back to auto')
 if(controlsOnly)return desktopControls(page,record)
 if(effectsOnly)return desktopEffects(page,record)
 if(full){
  record.stage='nine viewpoints'
  for(const [n,name] of [[2,'hall'],[3,'room'],[4,'art'],[5,'garden'],[6,'sky'],[7,'bridge'],[8,'stairs'],[9,'desk']]){
   await view(page,n)
   await shot(page,name)
  }
  pass('desktop: all nine viewpoints')
  await view(page,8)
  await selected(page,'#stairs button','右1')
  for(const [label,code] of [['左1','L1'],['右1','R1'],['左7','L7'],['右7','R7']]){
   await page.locator('#stairs button').filter({hasText:label}).click()
   await selected(page,'#stairs button',label)
   await shot(page,'stairs_'+code)
  }
  await page.keyboard.press('r')
  await selected(page,'#stairs button','右7')
  await page.keyboard.press('h');await cleanState(page,true)
  await page.keyboard.press('h');await cleanState(page,false)
  await view(page,1)
  await page.locator('#stairs').waitFor({state:'hidden'})
  pass('desktop: four stairs, reset and hidden controls')
 }
 await desktopEffects(page,record)
 if(full)await desktopControls(page,record)
}
async function desktopEffects(page,record){
 const originalViewport=page.viewportSize()
 // Hosted CI has software rendering. Keep the 1280x800 viewpoint and static
 // quality checks, and isolate continuous-effects functionality at 960x720.
 // This does not change product quality budgets or claim hardware performance.
 await page.setViewportSize({width:960,height:720})
 await settle(page)
 const settingsTarget=await clickTarget(page,'#quality')
 record.effects={
  viewport:page.viewportSize(),settingsTarget,
  diagnostics:await page.evaluate(()=>window.__campusDiagnostics.snapshot())
 }
 record.stage='snow frame progression'
 await mood(page,1);await animated(page)
 await motion(page,false,settingsTarget);await idle(page,'Snow with motion disabled');await shot(page,'winter')
 record.stage='snow resume and pause before switching weather'
 await motion(page,true,settingsTarget);await animated(page)
 // Resume is already proven. Pause through the real UI before asking CDP to
 // inspect another control, so a continuous WebGL queue cannot starve it.
 await motion(page,false,settingsTarget);await idle(page,'Snow paused before switching weather')
 pass('desktop: idle rendering and motion pause/resume')
 record.stage='night and paper'
 await mood(page,2);await view(page,7);await shot(page,'night')
 await clickVisible(page,'#paper')
 assert.equal(await page.locator('#paper').getAttribute('aria-pressed'),'true')
 await motion(page,true,settingsTarget)
 await animated(page)
 await motion(page,false,settingsTarget);await idle(page,'Paper with motion disabled')
 await shot(page,'paper')
 await clickVisible(page,'#paper')
 assert.equal(await page.locator('#paper').getAttribute('aria-pressed'),'false')
 await motion(page,true,settingsTarget)
 await page.setViewportSize(originalViewport)
 await settle(page)
 record.effects.restoredViewport=page.viewportSize()
 pass('desktop: weather and paper animation controls')
}
async function desktopControls(page,record){
 record.stage='desktop input and static quality modes'
 await mood(page,0)
 await page.locator('#help').click()
 assert(await page.locator('#about').evaluate(el=>el.open),'Help dialog must open.')
 await shot(page,'dialog')
 await page.locator('#close').click()
 assert(!await page.locator('#about').evaluate(el=>el.open),'Help dialog must close.')
 await view(page,1)
 let before=await camera(page)
 await page.keyboard.down('w')
 try{
  await page.waitForFunction(position=>
   JSON.stringify(window.__campusDiagnostics.snapshot().camera.position)!==JSON.stringify(position),
   before.position,{timeout:15000})
 }finally{await page.keyboard.up('w')}
 await changed(page,before,'W must move the camera.')
 before=await camera(page)
 await page.mouse.move(685,416);await page.mouse.down()
 await page.mouse.move(830,527,{steps:7});await page.mouse.up()
 await changed(page,before,'Mouse dragging must turn the camera.')
 before=await camera(page)
 await page.mouse.wheel(0,114)
 await changed(page,before,'The wheel must change the view.')
 await shot(page,'move')
 before=await camera(page)
 await page.locator('#reset').click()
 await settle(page)
 await changed(page,before,'Reset must restore the viewpoint.')
 await page.locator('#clean').click();await cleanState(page,true)
 await shot(page,'clean')
 await page.locator('#resume').click();await cleanState(page,false)
 pass('desktop: help, keyboard, drag, zoom, reset and resume')
 await page.mouse.move(640,400);await page.mouse.wheel(0,-180);await settle(page)
 const qualityPose=await camera(page)
 for(const value of ['balanced','high','eco','auto','eco']){
  await quality(page,value)
  assert.deepEqual(await camera(page),qualityPose,'Changing quality must preserve camera position, rotation and zoom.')
 }
 await page.keyboard.press('Escape')
 assert(!await page.locator('#settings').evaluate(el=>el.open),'Escape must close quality settings.')
 await ready(page,record,true)
 assert.equal(await page.locator('#quality-select').inputValue(),'eco','Quality selection must survive reload.')
 assert.equal(await page.locator('#world').getAttribute('data-quality'),'eco')
 await quality(page,'auto');await page.keyboard.press('Escape')
 pass('desktop: four quality modes and persisted selection after reload')
}
async function touchGesture(cdp,frames,hold=0){
 const points=positions=>positions.map(([x,y],i)=>({id:i+1,x,y,radiusX:2,radiusY:2,force:1}))
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(frames[0])})
  for(const frame of frames.slice(1)){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(frame)})
  }
  if(hold)await new Promise(resolve=>setTimeout(resolve,hold))
 }finally{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
}
async function hitTargets(page,selectors){
 const problems=await page.evaluate(selectors=>selectors.flatMap(selector=>
  [...document.querySelectorAll(selector)].flatMap(el=>{
   const r=el.getBoundingClientRect()
   const inside=r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
   const hit=inside&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
   const style=getComputedStyle(el)
   return inside&&(hit===el||el.contains(hit))?[]:[{
    selector,label:el.textContent.trim()||el.getAttribute('aria-label'),
    rect:{x:r.x,y:r.y,width:r.width,height:r.height},
    style:{display:style.display,opacity:style.opacity,pointerEvents:style.pointerEvents},
    hit:hit?{tag:hit.tagName,id:hit.id}:null,coarse:matchMedia('(pointer:coarse)').matches
   }]
  })),selectors)
 assert.deepEqual(problems,[],'Controls must be inside the viewport and receive input at their centre.')
}
async function mobile(page,record){
 record.stage='load'
 await ready(page,record)
 assert(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches&&navigator.maxTouchPoints>0),
  'Mobile coverage requires a touch-enabled context, not just a narrow viewport.')
 assert.equal(await page.locator('#quality-select').inputValue(),'auto')
 await page.locator('#pad').waitFor({state:'visible'})
 record.stage='portrait controls'
 await hitTargets(page,['#views button','#moods button','#help','#quality','#pad'])
 await shot(page,'mobile')
 record.stage='touch gestures'
 // Detaching a CDP input session resets Chromium's touch emulation. Let the
 // owning browser context close it after all touch and layout checks finish.
 const cdp=await page.context().newCDPSession(page)
 {
  let before=await camera(page)
  await touchGesture(cdp,[[[190,390]],[[220,400]],[[250,420]]])
  await changed(page,before,'A one-finger gesture must turn the camera.')
  before=await camera(page)
  await touchGesture(cdp,[[[155,380],[245,380]],[[130,380],[270,380]]])
  await changed(page,before,'A two-finger gesture must zoom.')
  const r=await page.locator('#pad').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
  before=await camera(page)
  await touchGesture(cdp,[[[x,y]],[[x,y-23]]],320)
  await changed(page,before,'The touch joystick must move the camera.')
  await page.waitForFunction(()=>document.querySelector('#pad b').style.transform==='none')
  const stopped=await camera(page)
  await page.waitForTimeout(180)
  assert.deepEqual(await camera(page),stopped,'Releasing the joystick must stop movement.')
  record.touchCapabilities=await page.evaluate(()=>({
   coarse:matchMedia('(pointer:coarse)').matches,maxTouchPoints:navigator.maxTouchPoints,
   padDisplay:getComputedStyle(document.querySelector('#pad')).display
  }))
 }
 record.stage='stairs selection'
 await page.locator('#views button').filter({hasText:'楼梯'}).tap()
 await selected(page,'#views button','楼梯')
 for(const label of ['左1','右1','左7','右7']){
  await page.locator('#stairs button').filter({hasText:label}).tap()
  await selected(page,'#stairs button',label)
 }
 record.stage='stairs controls'
 await hitTargets(page,['#stairs button','#views button','#pad','#reset'])
 await shot(page,'mobile_stairs')
 await page.locator('#clean').tap();await cleanState(page,true)
 await page.locator('#resume').tap();await cleanState(page,false)
 await quality(page,'eco');await page.keyboard.press('Escape')
 await page.setViewportSize({width:844,height:390})
 await settle(page)
 record.stage='landscape controls'
 await hitTargets(page,['#stairs button','#views button','#pad','#reset','#quality'])
 await shot(page,'mobile_landscape')
 pass('mobile: touch drag, pinch, joystick release, stairs, quality, portrait and landscape controls')
}
async function runContext(browser,name,options,run){
 const context=await browser.newContext(options)
 const record={name,viewport:options.viewport,hasTouch:!!options.hasTouch,loads:[],pageErrors:[],consoleErrors:[],warnings:[],remoteRequests:[]}
 report.contexts.push(record)
 const page=await context.newPage()
 page.setDefaultTimeout(15000)
 page.on('pageerror',e=>record.pageErrors.push(e.message))
 page.on('console',m=>{
  if(m.type()==='error')record.consoleErrors.push(m.text().slice(0,1600))
  if(m.type()==='warning')record.warnings.push(m.text().slice(0,1600))
 })
 page.on('request',request=>{
  if(/^https?:/i.test(request.url()))record.remoteRequests.push(request.url())
 })
 try{await run(page,record)}
 catch(error){
  report.failures.push(name+': '+error.message)
  console.error('FAIL',name+': '+error.message)
  await page.screenshot({path:path.join(out,'web_'+name+'_failure.jpg'),quality:85,timeout:10000})
   .catch(error=>{record.failureScreenshotError=error.message;console.error('Failure screenshot unavailable:',error.message)})
 }finally{
  await context.close()
  for(const [key,label] of [['pageErrors','page errors'],['consoleErrors','console errors'],['remoteRequests','remote requests']]){
   if(record[key].length)report.failures.push(name+': '+record[key].length+' '+label+'; '+record[key].slice(0,3).join(' | '))
  }
  if(!record.pageErrors.length&&!record.consoleErrors.length&&!record.remoteRequests.length){
   pass(name+': no page errors, console errors or remote requests')
  }
 }
}
;(async()=>{
 let browser
 try{
  const options=launchOptions()
  report.browser=options.executablePath||options.channel||'Playwright bundled Chromium (headless)'
  browser=await chromium.launch(options)
  report.browserVersion=browser.version()
  if(!mobileOnly)await runContext(browser,'desktop',{viewport:{width:1280,height:800},deviceScaleFactor:1},desktop)
  if(full&&!desktopOnly&&!controlsOnly&&!effectsOnly)await runContext(browser,'mobile',{
   viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true
  },mobile)
 }catch(error){report.failures.push(error.stack||error.message)}
 finally{
  if(browser)await browser.close().catch(error=>report.failures.push(error.message))
  report.finishedAt=new Date().toISOString()
  report.passed=report.failures.length===0
  fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n')
 }
 if(!report.passed){
  console.error(report.failures.join('\n'))
  process.exitCode=1
 }else console.log('PASS',report.checks.length+' checks; report: '+reportPath)
})()
