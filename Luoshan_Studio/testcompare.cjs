const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:1120,height:780}})
await p.goto(pathToFileURL(path.resolve('../罗山高中·新校区/精细度对比.html')).href)
await p.screenshot({path:'build/beforeAfter.jpg',quality:96})
for(let i=0;i<6;i++){
 await p.locator('button').nth(i).click()
 await p.evaluate(async()=>Promise.all(Array.from(document.images).map(im=>im.decode())))
 assert(await p.evaluate(()=>Array.from(document.images).every(im=>im.naturalWidth===1600&&im.naturalHeight===1000)))
}
await p.keyboard.press('2')
let frame=await p.locator('figure').boundingBox()
await p.mouse.move(frame.x+frame.width*.39,frame.y+frame.height*.5);await p.mouse.down()
await p.mouse.move(frame.x+frame.width*.817,frame.y+frame.height*.5);await p.mouse.up()
assert(Math.abs(parseFloat(await p.locator('input').inputValue())-81.7)<.5)
await p.setViewportSize({width:375,height:720});assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
console.log('All 6 pairs, mobile width and dragging OK')
}finally{await b.close()}
})()
