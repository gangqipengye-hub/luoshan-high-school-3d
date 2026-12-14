const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const studio=__dirname,output=path.resolve(studio,'../罗山高中·新校区')

function viewerCode(){
 const result=require('esbuild').buildSync({entryPoints:[path.join(studio,'viewer.js')],bundle:true,minify:true,legalComments:'inline',format:'iife',target:'es2021',write:false})
 const licenses=['three/LICENSE','meshoptimizer/LICENSE.md'].map(file=>fs.readFileSync(path.join(studio,'node_modules',file),'utf8')).join('\n\n')
 return '/* '+licenses+' */\n'+result.outputFiles[0].text.replaceAll('</script','<\\/script')
}

function viewerHTML({compressed,external=false,code=viewerCode()}){
 let page=fs.readFileSync(path.join(studio,'viewer.html'),'utf8').replace('__SCRIPT__',()=>code)
 if(external)page=page.replace('<script id="asset" type="application/octet-stream">__GLB__</script>','<script id="asset" type="application/octet-stream" data-src="./assets/campus.glb.gz"></script>')
 else page=page.replace('__GLB__',()=>compressed.toString('base64'))
 return page
}

function buildOffline(model=path.join(output,'罗山高中_教学楼.glb')){
 const compressed=z.gzipSync(fs.readFileSync(model),{level:7}),page=viewerHTML({compressed})
 fs.mkdirSync(output,{recursive:true})
 const filename=path.join(output,'打开三维校园.html')
 fs.writeFileSync(filename,page)
 console.log(JSON.stringify({output:path.relative(studio,filename),bytes:Buffer.byteLength(page),model:path.relative(studio,model)}))
 return {filename,compressed}
}

if(require.main===module){
 const i=process.argv.indexOf('--model')
 if(i>=0&&!process.argv[i+1])throw new Error('--model requires a GLB path')
 buildOffline(i<0?undefined:path.resolve(process.cwd(),process.argv[i+1]))
}
module.exports={viewerCode,viewerHTML,buildOffline}

