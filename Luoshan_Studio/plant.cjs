/* Procedural plant cutouts. Four UV regions share one masked sRGB texture.
 * Rows: clipped boxwood / fan of leaves, canopy twigs / lawn.
 * Usage: node plant.cjs. No third-party artwork or photo crops.
 */
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path')
let seed=36639
function R(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function f(a,b){return a+(b-a)*R()}
const dim=768,atlas=createCanvas(2*dim,2*dim),ctx=atlas.getContext('2d')
ctx.lineCap='round'
function rgb(v,t=0){return 'rgb('+[v*(1+t*.05),v,v*(.91-t*.095)].map(x=>Math.min(255,Math.max(0,Math.round(x)))).join(',')+')'}
function branch(x,y,xx,yy,r){
 ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+xx)*.5+(y-yy)*.054,(y+yy)*.5+(xx-x)*.04,xx,yy)
 ctx.lineWidth=r;ctx.strokeStyle=rgb(f(95,138),.7);ctx.stroke()
}
function leaf(x,y,a,l,w,value,t){
 ctx.save();ctx.translate(x,y);ctx.rotate(a)
 let lean=f(-.25,.25)*w,fold=f(.75,1.16),hot=Math.min(255,value*f(1.02,1.29))
 let grad=ctx.createLinearGradient(0,0,l,0)
 grad.addColorStop(0,rgb(value*.64,t));grad.addColorStop(.7,rgb(value,t));grad.addColorStop(1,rgb(hot,t))
 ctx.beginPath();ctx.moveTo(0,0)
 ctx.bezierCurveTo(l*.31,-w*.65,l*.67,-w*.73,l,lean)
 ctx.bezierCurveTo(l*.65,w*.66,l*.32,w*.57,0,0)
 ctx.fillStyle=grad;ctx.fill()
 ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(l*.31,-w*.65,l*.67,-w*.73,l,lean);ctx.lineTo(0,0)
 ctx.fillStyle=rgb(value*fold,t);ctx.fill()
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(l*.925,lean*.925);ctx.lineWidth=l>.065*dim?1.25:.84
 ctx.strokeStyle=rgb(value*1.23,t);ctx.stroke()
 ctx.restore()
}
function spray(x,y,angle,h,n,len,rad,v){
 let end=[x+h*Math.cos(angle),y+h*Math.sin(angle)]
 branch(x,y,...end,Math.max(1.3,len*.045))
 for(let i=0;i<n;i++){
  const a=angle+f(-.3,.3),u=(i+f(.3,1))/n,S=i%2?1:-1,l=len*f(.72,1.22)
  const sx=x+(end[0]-x)*u,sy=y+(end[1]-y)*u
  leaf(sx,sy,a+S*f(.41,1.52),l,l*rad*f(.63,1.37),v*f(.73,1.25),R())
 }
 leaf(...end,angle+f(-.4,.4),len,len*rad,v*1.2,R())
}
function cell(i,draw){
 ctx.save();ctx.translate((i%2)*dim,Math.floor(i/2)*dim);ctx.scale(dim/1000,dim/1000)
 ctx.beginPath();ctx.rect(2,2,996,996);ctx.clip();draw();ctx.restore()
}
// Compact leaf clusters with dark recesses and young tips.
cell(0,()=>{
 for(let j=0;j<26;j++){
  let a=j*2.399,rad=f(15,105),h=f(170,268)
  spray(500+rad*Math.cos(a),515+rad*Math.sin(a),a,h,8,126,.53,146+j*3)
 }
 for(let i=0;i<60;i++){
  let a=i*2.4,d=f(32,343),l=f(93,145)
  leaf(500+d*Math.cos(a),480+d*Math.sin(a),a+f(-1.9,1.9),l,l*f(.34,.62),f(159,245),R())
 }
})
cell(1,()=>{
 for(let j=0;j<9;j++){
  let a=-1.57+(j-4)*.208+f(-.08,.08),h=f(485,672)-Math.abs(j-4)*20
  let x=500+f(-58,58),y=928+f(-29,26)
  branch(x,y,x+h*Math.cos(a),y+h*Math.sin(a),f(8,14))
  for(let k=0;k<4;k++){
   let t=.4+.19*k
   spray(x+Math.cos(a)*h*t,y+Math.sin(a)*h*t,a+(k%2?1:-1)*f(.33,1.18),f(66,142),5,103,.41,f(146,206)+k*5)
  }
  spray(x+.9*h*Math.cos(a),y+.9*h*Math.sin(a),a,120,7,110,.43,f(201,232))
 }
})
// Dense clusters for distant broadleaf trees. Leave gaps between twigs.
cell(2,()=>{
 for(let j=0;j<17;j++){
  let a=j*2.3999,r=f(209,342)
  branch(484,634,500+r*Math.cos(a),500+r*Math.sin(a),f(4,8))
  for(let k=0;k<7;k++){
   let t=.19+k*.13,d=r*t
   spray(500+d*Math.cos(a),634+(r*Math.sin(a)-134)*t,a+(k%2?1:-1)*f(.25,1.08),f(58,128),f(6,10),f(46,76),.44,f(119,213)+k*6)
  }
 }
})
cell(3,()=>{
 for(let j=0;j<173;j++){
  let x=f(123,874),y=965+f(-12,29),h=f(182,884),w=f(5,21),tip=x+f(-232,232),kink=f(-158,176)
  let v=f(89,186),g=ctx.createLinearGradient(0,y,0,y-h)
  g.addColorStop(0,rgb(v*.65));g.addColorStop(.66,rgb(v*1.2,.6));g.addColorStop(1,rgb(f(207,255),.8));ctx.fillStyle=g
  ctx.beginPath();ctx.moveTo(x-w,y);ctx.quadraticCurveTo(x+kink,y-h*.82,tip,y-h);ctx.quadraticCurveTo(x+kink+1.6*w,y-h*.82,x+w,y);ctx.closePath();ctx.fill()
 }
})
if(require.main===module)fs.writeFileSync(path.join(__dirname,'build','plant.png'),atlas.toBuffer('image/png'))
module.exports=atlas
