const fs=require('fs'), z=require('zlib')
const out='../罗山高中·新校区/'
const data=z.gzipSync(fs.readFileSync(out+'罗山高中_教学楼.glb'),{level:7}).toString('base64')
const res=require("esbuild").buildSync({entryPoints:['viewer.js'],bundle:true,minify:true,legalComments:'inline',format:'iife',target:'es2021',write:false})
const code=res.outputFiles[0].text.replaceAll('</script','<\\/script')
const license=fs.readFileSync('./node_modules/three/LICENSE','utf8')
const page=fs.readFileSync('viewer.html','utf8').replace('__SCRIPT__',()=>'/* '+license+' */\n'+code).replace('__GLB__',()=>data)
fs.writeFileSync(out+'打开三维校园.html',page)
console.log(page.length/1000000,'MB')

