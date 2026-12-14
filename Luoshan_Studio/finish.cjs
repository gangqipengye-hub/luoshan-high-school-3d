// Worn architectural finishes: tiling albedo, tangent-space relief and roughness.
// Use metres for lattice spacing, colour maps are sRGB and data maps are linear.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
let seed=4582
const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
function noise(n,m=n){
 const a=Float32Array.from({length:n*m},()=>rand()-.5)
 return (x,y)=>{
  x*=n;y*=m;let i=x|0,j=y|0,u=x-i,v=y-j,k=(i+1)%n,l=(j+1)%m
  u*=u*(3-2*u);v*=v*(3-2*v)
  return (a[i+j*n]*(1-u)+a[k+j*n]*u)*(1-v)+(a[i+l*n]*(1-u)+a[k+l*n]*u)*v
 }
}
function save(c,name,quality=93){fs.writeFileSync('build/'+name+'.jpg',c.toBuffer('image/jpeg',quality))}
async function finish(name,w,base,variation,amount){
 const canvas=createCanvas(w,w),c=canvas.getContext('2d')
 const [f,b,g,d,e]=[3,10,26,90,240].map(n=>noise(n))
 const rain=noise(114,3),long=noise(41,1)
 const pic=c.createImageData(w,w),norm=c.createImageData(w,w),rough=c.createImageData(w,w)
 let alt=new Float32Array(w*w)
 const walk=name==='walk',red=name==='red',plaster=name==='stucco'
 const num=name==='pave'?8:name==='tile'?4:name==='floor'?3:walk?2:0
 const rows=num*(name==='pave'||name==='tile'?2:1)
 const tiles=Array.from({length:rows*num},()=>rand()-.5)
 const scratch=walk?createCanvas(w,w):null
 let sc
 if(walk){
  const ctx=scratch.getContext('2d')
  ctx.fillStyle='#888';ctx.fillRect(0,0,w,w)
  for(let k=0;k<44800;k++){
   let r=.21+rand()**3*1.68,x=rand()*w,y=rand()*w
   ctx.fillStyle=rand()<.53?'#240f059c':'#fffceace'
   ctx.beginPath();ctx.ellipse(x,y,r,r*(.29+.53*rand()),Math.PI*rand(),0,2*Math.PI);ctx.fill()
  }
  for(let k=0;k<170;k++){
   let x=rand()*w,y=rand()*w,a=rand()*Math.PI*2
   ctx.strokeStyle=rand()<.74?'#ffffff85':'#28160768';ctx.lineWidth=.33+rand()*.74
   ctx.beginPath();ctx.moveTo(x,y)
   for(let i=0;i<12;i++){x+=3*Math.cos(a)+.8*rand();y+=3*Math.sin(a)+.8*rand();ctx.lineTo(x,y);a+=(rand()-.5)*.38}
   ctx.stroke()
  }
  sc=ctx.getImageData(0,0,w,w).data
 }
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  let p=j*w+i,q=p*4,x=i/w,y=j/w,a=f(x,y),m=b(x,y),u=g(x,y),v=d(x,y),z=e(x,y),gr=rand()+rand()-1
  let val=244+(a*14+m*14+u*8+v*12+z*10+gr*13)*amount
  let height=(u*.13+v*.2+z*.31+gr*.13)*amount,r=base+(a*.4+m*.44+u*.3+v*.3+z*.25+gr*.19)*variation
  if(walk){
   let chips=sc[q]-136
   val+=.43*chips-6;height+=chips*.0015;r+=chips*.00063
  }
  if(num){
   let row=Math.floor(y*rows),ox=x*num+(name==='pave'&&row%2?.5:0)
   let col=(ox|0)%num,si=(ox-Math.round(ox))*w/num,sj=(y*rows-Math.round(y*rows))*w/rows
   let dist=Math.min(Math.abs(si),Math.abs(sj))
   let id=tiles[col+row*num],width=walk?.85:name==='pave'?1.75:1.28
   let joint=1-Math.max(0,Math.min(1,(dist-width+.8+gr*.28)/1.4))
   val+=id*(walk?3:name==='tile'?6:16)-joint*(walk?49:63)
   height-=joint*(walk?.75:1.35);r+=.22*joint+.045*id
   if(dist<width+2.4)val+=(1-joint)*6
  }
  if(red||plaster){
   let streak=Math.max(0,long(x,y)*.43+rain(x,y)+z*.16-.075)
   streak*=((1-y)**3+.38*y**8)
   val-=streak*(red?139:56)
   if(red){val-=4;val+=(a+m+u)*9}
  }
  pic.data[q]=val;pic.data[q+1]=val;pic.data[q+2]=val+(plaster?1:0);pic.data[q+3]=255
  alt[p]=height;rough.data[q]=rough.data[q+1]=rough.data[q+2]=r*255;rough.data[q+3]=255
 }
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  let q=4*(i+w*j),du=alt[(i+w-1)%w+w*j]-alt[(i+1)%w+w*j],dv=alt[i+w*((j+w-1)%w)]-alt[i+w*((j+1)%w)]
  const gain=127/Math.hypot(du,dv,1)
  norm.data[q]=128+du*gain;norm.data[q+1]=128+dv*gain;norm.data[q+2]=128+gain;norm.data[q+3]=255
 }
 c.putImageData(pic,0,0);save(canvas,name)
 c.putImageData(norm,0,0);save(canvas,name+'_n',94)
 c.putImageData(rough,0,0);save(canvas,name+'_r',85)
}
for(const args of [['walk',1024,.264,.17,1.11],['tile',512,.235,.086,.19],['floor',512,.305,.14,.48],['red',1024,.763,.14,.92],['stucco',768,.84,.11,.72],['pave',768,.726,.15,1.4]])finish(...args)
// Four indoor notice sheets and the upright gold lettering seen in the graduation photo.
const sayings=['百日磨砺  全力以赴  不负韶光','勤奋改变命运  奋斗成就梦想','心怀热望  不负青春  奔赴山海','脚踏实地  仰望星空  志在远方']
let cn=createCanvas(512,2048),ctx=cn.getContext('2d')
for(let i=0;i<4;i++){
 let x=i*128
 ctx.fillStyle=['#af453f','#b44840','#ae443c','#ab423e'][i];ctx.fillRect(x,0,128,2048)
 for(let k=0;k<10;k++){ctx.fillStyle='#fff4db0d';ctx.fillRect(x+k*13,0,4,2048)}
 ctx.fillStyle='#ffdc96';ctx.font='bold 89px STKaiti';ctx.textAlign='center';ctx.textBaseline='middle'
 let a=Array.from(sayings[i])
 a.forEach((s,j)=>ctx.fillText(s,x+64,119+(1804*j)/(a.length-1)))
}
save(cn,'pillar')
cn=createCanvas(1536,560);ctx=cn.getContext('2d')
for(let i=0;i<4;i++){
 let x=i*384
 ctx.fillStyle=['#fffcf1','#f1f7f8','#fffdf3','#fff0de'][i];ctx.fillRect(x,0,384,560)
 ctx.fillStyle=['#3a7d75','#28557e','#b64026','#873c2e'][i];ctx.fillRect(x,10,384,3)
 ctx.textAlign='center';ctx.font='bold 40px SimHei';ctx.fillText(['值日安排','课程表','学习园地','夏日寄语'][i],x+192,72)
 ctx.fillStyle='#3a4c54'
 if(i<2){
  for(let j=0;j<=9;j++)ctx.fillRect(x+24,102+j*46,336,1)
  for(let j=0;j<=5;j++)ctx.fillRect(x+24+j*67,102,1,414)
  ctx.font='21px SimSun'
  for(let j=0;j<5;j++){
   ctx.fillText('周'+'一二三四五'[j],x+57+67*j,132)
   for(let k=0;k<8;k++)ctx.fillText(i?['语文','数学','英语','物理','化学','生物','体育','自习'][(k+3*j)%8]:['一','二','三','四','五','六'][((k+j)%6)]+'组',x+57+67*j,178+k*46)
  }
 }else{
  ctx.textAlign='left';ctx.font='23px KaiTi'
  const a=i===2?['读书不觉已春深，','一寸光阴一寸金。','不是道人来引笑，','周情孔思正追寻。','　　王贞白《白鹿洞》']:['记得窗外的风，','记得下课铃，','记得我们在走廊上，','一起等过一场雨。','愿我们在更远的地方重逢。']
  a.forEach((s,k)=>{ctx.fillText(s,x+47,158+68*k);ctx.fillStyle='#6380906a';ctx.fillRect(x+38,175+68*k,309,1);ctx.fillStyle='#3a4c54'})
 }
}
save(cn,'notice')

