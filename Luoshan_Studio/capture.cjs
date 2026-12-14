const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:2160,height:1350}})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))})
const d='../罗山高中·新校区/'
await p.goto(pathToFileURL(path.resolve(d+'打开三维校园.html')).href)
await p.waitForSelector('#boot',{state:'detached',timeout:50000})
async function grab(i,key){
 await p.keyboard.press('h');await p.mouse.move(3,3);await p.waitForTimeout(1120)
 await p.screenshot({path:d+'效果图/'+i+'_'+key+'.jpg',quality:97,style:'#resume{display:none!important}'})
 await p.keyboard.press('h');await p.waitForTimeout(570);console.log(key)
}
await p.locator('#moods button').nth(1).click()
await grab('08','中庭初雪')
await p.keyboard.press('2');await grab('09','雪后长廊')
await p.locator('#moods button').nth(2).click()
await p.keyboard.press('7');await grab('10','晚自习')
await p.locator('#moods button').first().click()
await p.locator('#paper').click();await grab('11','毕业纸雨')
}finally{await browser.close()}
})()
