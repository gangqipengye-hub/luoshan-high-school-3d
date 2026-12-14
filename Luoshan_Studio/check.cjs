const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
 p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,700))})
 let network=0;p.on('request',r=>{if(r.url().startsWith('http'))network++})
 const sp=async(name,time=440)=>{await p.waitForTimeout(time);await p.screenshot({path:'build/web_'+name+'.jpg',quality:90,timeout:30000});console.log('tested',name)}
 await p.goto(pathToFileURL(path.resolve('../罗山高中·新校区/打开三维校园.html')).href)
 await p.waitForSelector('#boot',{state:'detached',timeout:90000})
 await sp('day')
 const press=async s=>{await p.keyboard.press(s);await p.waitForTimeout(520)}
 const mood=async i=>p.locator('#moods button').nth(i).click()
 const stairSelected=async label=>p.locator('#stairs button[aria-pressed=true]').filter({hasText:label}).waitFor({state:'visible',timeout:5000})
 if(process.argv.includes('full')){
 await press('2');await sp('hall');await press('3');await sp('room');await press('4');await sp('art');
 await press('9');await sp('desk');if(!await p.locator('#views button[aria-pressed=true]').filter({hasText:'课桌'}).count())throw Error('desk view missing')
 await press('5');await sp('garden');await press('6');await sp('sky');await press('1')
 await press('8');await stairSelected('右1');await sp('stairs_R1')
 for(const [label,code] of [['左1','L1'],['左7','L7'],['右7','R7']]){
  await p.locator('#stairs button').filter({hasText:label}).click()
  await stairSelected(label);await sp('stairs_'+code)
 }
 await press('r');await stairSelected('右7')
 await press('h')
 if(await p.locator('#ui').getAttribute('inert')===null)throw Error('The hidden stair selector still receives input.')
 await press('h');await press('1')
 await p.locator('#stairs').waitFor({state:'hidden',timeout:5000})
 }
 await mood(1);await sp('winter',920)
 await mood(2);await press('7');await sp('night',980)
 await p.click('#paper');await sp('paper',600);await p.click('#paper')
 if(process.argv.includes('full')){
 await mood(0);await p.click('#help');await sp('dialog');await p.click('#close')
 await p.keyboard.down('w');await p.waitForTimeout(530);await p.keyboard.up('w')
 await p.mouse.move(685,416);await p.mouse.down();await p.mouse.move(830,527,{steps:7});await p.mouse.up();await p.mouse.wheel(0,114);await sp('move')
 await p.click('#reset');await p.waitForTimeout(550);await press('h');await sp('clean');await press('h')
 await p.setViewportSize({width:390,height:844});await sp('mobile')
 await p.locator('#views button').filter({hasText:'楼梯'}).click()
 await stairSelected('右7');await sp('mobile_stairs')
 }
 console.log('remote requests',network)
 }finally{await browser.close()}
})().catch(e=>{console.log(e);process.exitCode=1})
