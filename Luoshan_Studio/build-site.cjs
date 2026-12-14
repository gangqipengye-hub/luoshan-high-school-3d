const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {viewerCode,viewerHTML}=require('./bundle.cjs')
const studio=__dirname,root=path.dirname(studio),dist=path.join(root,'dist'),assets=path.join(dist,'assets')
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')

async function main(){
 const model=fs.readFileSync(path.join(studio,'build/campus-web.glb'))
 const report=JSON.parse(fs.readFileSync(path.join(studio,'build/model-optimization.json'),'utf8'))
 const original=fs.readFileSync(path.join(root,'罗山高中·新校区/罗山高中_教学楼.glb'))
 if(sha(model)!==report.output.sha256||sha(original)!==report.source.sha256)throw new Error('模型与优化记录不一致，请先运行 npm run optimize。')
 fs.mkdirSync(assets,{recursive:true})
 const code=viewerCode(),compressed=z.gzipSync(model,{level:7})
 fs.writeFileSync(path.join(assets,'campus.glb.gz'),compressed)
 fs.writeFileSync(path.join(dist,'campus.html'),viewerHTML({external:true,code}))
 const offline=viewerHTML({compressed,code})
 fs.writeFileSync(path.join(dist,'offline.html'),offline)
 fs.writeFileSync(path.join(root,'罗山高中·新校区/打开三维校园.html'),offline)
 fs.copyFileSync(path.join(studio,'landing.html'),path.join(dist,'index.html'))
 fs.copyFileSync(path.join(studio,'landing.js'),path.join(dist,'landing.js'))
 const pictures=[['courtyard','01_中庭',1920],['corridor','02_长廊',1440],['classroom','03_教室',1440],['desk','13_课桌',1440],['snow','08_中庭初雪',1440],['night','10_晚自习',1440]]
 const gallery=[]
 for(const [name,file,width] of pictures){
  const source=path.join(root,'罗山高中·新校区/效果图',file+'.jpg'),image=await loadImage(source)
  const canvas=createCanvas(width,Math.round(image.height*width/image.width)),ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height)
  const encoded=await canvas.encode('webp',82)
  fs.writeFileSync(path.join(assets,name+'.webp'),encoded)
  gallery.push({name,bytes:encoded.length,width:canvas.width,height:canvas.height})
 }
 fs.mkdirSync(path.join(dist,'LICENSES'),{recursive:true})
 for(const file of fs.readdirSync(path.join(root,'LICENSES')))fs.copyFileSync(path.join(root,'LICENSES',file),path.join(dist,'LICENSES',file))
 for(const file of ['LICENSE','NOTICE.md'])fs.copyFileSync(path.join(root,file),path.join(dist,file))
 fs.writeFileSync(path.join(dist,'.nojekyll'),'')
 fs.writeFileSync(path.join(dist,'使用说明.txt'),'罗山高中 · 三维校园 1.1.0 预览版\n\n离线使用：直接用新版 Chrome 或 Edge 打开 offline.html。模型与程序已经内嵌，不需要服务器。\n网站部署：将本目录全部内容放到静态网站服务，打开 index.html。campus.html 从 assets 目录加载模型。\n本地网页预览：在本目录运行 python -m http.server 8080，然后访问 http://localhost:8080。\n\n本轮保留了原始教学楼与近景贴图；新增画面设置、节能渲染、压缩模型与展示首页。\n代码 MIT；模型、原创贴图与效果图 CC BY 4.0。作者 gangqipengye-hub。第三方许可见 LICENSES 与 NOTICE.md。\n')
 const manifest={version:'1.1.0-preview',originalCommit:'a04255585d451781d00cb91a64981ff2656b458f',model:report.output,onlineModelBytes:compressed.length,offlineBytes:Buffer.byteLength(offline),viewerBytes:fs.statSync(path.join(dist,'campus.html')).size,gallery}
 fs.writeFileSync(path.join(studio,'build/site-build.json'),JSON.stringify(manifest,null,2)+'\n')
 console.log(JSON.stringify(manifest,null,2))
}
main().catch(error=>{console.error(error);process.exitCode=1})
