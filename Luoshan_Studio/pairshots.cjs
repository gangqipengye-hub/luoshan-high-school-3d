const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path')
const fs=require('fs')
const original=process.argv[2]
if(!original||!fs.existsSync(original))throw new Error('请传入要比较的旧版 HTML 文件路径')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 for(const [i,src] of [[0,original],[1,'../罗山高中·新校区/打开三维校园.html']]){
  const p=await browser.newPage({viewport:{width:1600,height:1000}})
  p.on('pageerror',e=>console.log('ERROR',e.message))
  await p.goto(pathToFileURL(path.resolve(src)).href,{timeout:90000})
  await p.waitForSelector('#boot',{state:'detached',timeout:120000})
  await p.keyboard.press('h')
  await p.addStyleTag({content:'#resume{display:none!important} #ui{display:none!important}'})
  for(let k of [3,2,1,5,8,4]){
   await p.keyboard.press(String(k))
   await p.waitForTimeout(1080)
   await p.screenshot({path:'build/pair-'+i+'-'+k+'.jpg',quality:94,timeout:60000})
   console.log(i,k)
  }
  await p.close()
 }
}finally{await browser.close()}
})()
