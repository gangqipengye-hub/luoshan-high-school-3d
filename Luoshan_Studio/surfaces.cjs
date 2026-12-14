/* Original tileable material maps, school signs, chalk marks and the classroom back board. */
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
let s=384333;function rand(){s=(1664525*s+1013904223)>>>0;return s/4294967296}
function surface(name,w,h,draw){
 const cn=createCanvas(w,h),c=cn.getContext('2d')
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const line=(x,y,u,v,col,r=1)=>{c.strokeStyle=col;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 const txt=(t,x,y,f,col,a='center')=>{c.fillStyle=col;c.font=f;c.textAlign=a;c.textBaseline='middle';c.fillText(t,x,y)}
 const path=(pts,col)=>{c.beginPath();for(let p of pts)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
 const grad=(stops)=>{const g=c.createLinearGradient(0,0,0,h);for(let [k,v] of stops)g.addColorStop(k,v);rect(0,0,w,h,g)}
 const grain=n=>{let p=c.getImageData(0,0,w,h);for(let i=0;i<p.data.length;i+=4){let d=(rand()+rand()+rand()-1.5)*n;for(let t=0;t<3;t++)p.data[i+t]+=d}c.putImageData(p,0,0)}
 draw({c,rect,line,txt,path,grad,grain,w,h})
 fs.writeFileSync('build/'+name+'.jpg',cn.toBuffer('image/jpeg',93))
}
function noisegrid(n){
 const V=Array.from({length:n*n},rand),s=t=>t*t*(3-2*t)
 return function(x,y){let X=x*n,Y=y*n,u=Math.floor(X),v=Math.floor(Y),a=s(X-u),b=s(Y-v),j=(u+1)%n,k=(v+1)%n
 return ((1-a)*V[u+v*n]+a*V[j+v*n])*(1-b)+((1-a)*V[u+k*n]+a*V[j+k*n])*b-.5}
}
for(let [name,intensity,n] of [['stucco',.24,5],['walk',.49,9],['lawn',.78,20],['floor',.33,9],['pave',.19,8],['tile',.06,4],['wood',.31,6],['leaf',.7,24],['red',.19,4]]){
surface(name,512,512,({c,w,h,rect,line,grain})=>{
 let maps=[3,6,13,27,76,151].map(noisegrid),pixels=c.createImageData(w,h),sum
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let x=i/w,y=j/h;if(name=='wood')y=y*6%1
  let m=maps[0](x,y),v=maps[1](x,y)
  sum=m*29+v*32+maps[2](x,y)*25+maps[3](x,y)*32+maps[4](x,y)*38+maps[5](x,y)*27
  if(name=='wood')sum+=Math.sin((x+m*.05)*Math.PI*180)*32
  if(name=='red')sum+=Math.min(0,maps[2](x,0)*58)*(1-y)**2
  let k=(i+j*w)*4,a=248-29*intensity+sum*intensity
  pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=a;pixels.data[k+3]=255
 }
 c.putImageData(pixels,0,0)
 if(['pave','tile','floor'].includes(name)){
  const cols=name=='pave'?8:name=='tile'?4:3,rows=cols*(name=='pave'?2:name=='tile'?2:1)
  let u=w/cols,v=h/rows
  for(let i=0;i<rows;i++)for(let j=-1;j<cols;j++){
   const x=(j+(name=='pave'&&i%2?.5:0))*u,y=i*v
   rect(x,y,u,v,'rgba(45,43,36,'+(name=='pave'?.19*rand():.032*rand())+')')
   rect(x,y,u,1.5,name=='tile'?'#b6b6b4':'#969493');rect(x,y,1.6,v,'#aaa8a2')
   line(x+2,y+2,x+u,y+2,'#ffffffa0')
  }
 }
 if(name=='walk'||name=='floor')for(let i=0;i<4700;i++)rect(rand()*w,rand()*h,rand()*4,rand()*2,rand()>.45?'#6863612b':'#fffffe77')
 grain(n)
})
}
surface('mural',1792,512,({c,rect,line,path,txt,grad,grain,w,h})=>{
 grad([[0,'#101e47'],[.23,'#2e507a'],[.46,'#72a0ae'],[.63,'#f5a267'],[.78,'#ffe9a0'],[1,'#7ea377']])
 for(let k=0;k<105;k++){
  let X=rand()*2050-180,Y=40+rand()*318,L=40+rand()*310
  let color=['#ffba76','#fdd49b','#fb9955','#e46c38','#4a718f','#355579','#fcedb9'][k%7]
  for(let j=0;j<28;j++){
   let y=Y+rand()*16,x=X+rand()*52,t=L*rand()
   line(x,y,x+t,y-t*(.1+.06*Math.sin(X/200))+rand()*6,color+'4c',1+rand()*5)
  }
 }
 for(let x=0;x<w;x+=2){
  let y=455+Math.sin(x/148)*15+rand()*28
  line(x,y,x,h,'#375532',5)
  for(let j=0;j<7;j++){let b=y+rand()*48;line(x,b,x+rand()*29-12,b-rand()*32,['#a2b451','#567935','#243c26','#d9d86b'][j%4],2+rand()*4)}
 }
 for(let [x,y,t,a] of [[330,170,1,-.6],[1300,369,1.45,.1],[234,390,1.3,.4],[1450,211,1.3,-.45],[1125,98,.56,-.39],[1005,421,.6,.15]]){
  c.save();c.translate(x,y);c.rotate(a);c.scale(t,t)
  path([[-55,-24],[42,-15],[-29,15]],'#fff4dd')
  path([[-29,15],[42,-15],[-14,39]],'#9d9991')
  path([[-12,17],[42,-15],[-1,-1],[-27,11]],'#ddd0ac')
  c.restore()
 }
 for(let [t,x,y,angle] of [['破',856,93,-.13],['晓',866,228,.04],['而',1015,170,.14],['生',1020,313,-.14]]){
  c.save();c.translate(x,y);c.rotate(angle);txt(t,4,4,'148px STXingkai','#263d6355');txt(t,0,0,'148px STXingkai','#fff6df');c.restore()
 }
 txt('一 起 去 向',672,260,'37px STKaiti','#fff9e4');txt('更 远 的 地 方',1224,260,'37px STKaiti','#fff9e4');grain(16)
})
surface('banner',2048,146,({rect,txt,grain,w,h})=>{
 rect(0,0,w,h,'#af231e');txt('一 战 孤 注 一 掷 ， 一 朝 风 云 问 鼎 乾 坤 。',w/2,79,'bold 81px SimHei','#ffcf72');grain(7)
})
surface('award',352,236,({rect,line,txt,grain,w,h})=>{
 rect(0,0,w,h,'#d88039');rect(8,8,w-16,h-16,'#f9d28a');rect(12,12,w-24,h-24,'#bc5627');rect(17,17,w-34,h-34,'#ffdf96')
 txt('奖   ★   状',176,53,'bold 40px STZhongsong','#ae3426')
 txt('在本学期班集体评比中荣获',176,104,'18px FangSong','#773523')
 txt('优秀班集体',175,145,'26px STKaiti','#862e24');txt('特 发 此 状    以 资 鼓 励',175,190,'15px FangSong','#602923');grain(10)
})
surface('board',1600,416,({rect,txt,line,grain,w,h,c})=>{
 rect(0,0,w,h,'#243f3b')
 for(let i=0;i<540;i++){line(rand()*w,rand()*h,rand()*w,rand()*h,'#faf4dc02',8+rand()*27)}
 txt('函数与导数',160,52,'48px KaiTi','#f5f2cf');line(36,88,286,88,'#f5f2cf',2)
 const lines=['已知  f ( x ) = x³ − 3x + 1','求函数的单调区间与极值。','解    f ′( x ) = 3x² − 3','      = 3 ( x + 1 ) ( x − 1 )']
 function chalk(s,x,y,color){
  let cx=x
  for(let ch of s){
   const cn=ch.charCodeAt(0)>8000&&ch!=='−'&&ch!=='′'
   const font=cn?'36px KaiTi':'italic 38px "Times New Roman"'
   c.font=font;const dx=c.measureText(ch).width
   txt(ch,cx,y,font,color,'left');cx+=dx+1.7
  }
 }
 lines.forEach((s,i)=>chalk(s,45,138+i*67,'#f1f3de'))
 line(627,29,627,385,'#ffffff55',2);line(1150,29,1150,385,'#ffffff55',2)
 line(672,206,1100,206,'#eae8df',2);line(880,43,880,368,'#eae8df',2)
 for(let i=-190;i<190;i++){let f=x=>206-30*((x/90)**3-3*x/90+1);line(880+i,f(i),881+i,f(i+1),'#f9c78f',4)}
 ;['极大值  f (−1) = 3','极小值  f ( 1 ) = −1','课后练习','P. 48    2，3，5'].forEach((s,i)=>chalk(s,1187,78+i*83,i<2?'#edeada':'#fed69b'))
 grain(11)
})
surface('poster',512,702,({rect,txt,line,grain,w,h})=>{
 rect(0,0,w,h,'#fff4d9');rect(0,0,w,15,'#294967');rect(0,h-18,w,18,'#294967')
 txt('高考语文答题规范',256,65,'bold 46px STZhongsong','#a92c1e')
 let lines=['一、审清题意，明确要求','二、回到原文，提取信息','三、理清思路，分点作答','四、字迹清楚，卷面整洁','五、合理安排答题时间','六、认真检查，避免遗漏']
 lines.forEach((s,i)=>{txt(s,36,135+87*i,'30px SimHei','#29425a','left');line(36,174+87*i,476,174+87*i,'#ae9778',2)})
 grain(4)
})
surface('name',512,158,({rect,txt,w,h})=>{rect(0,0,w,h,'#143553');rect(8,8,w-16,h-16,'#e8e7d5');rect(12,12,w-24,h-24,'#173b62');txt('高 三 年 级',256,82,'67px SimHei','#fffcef')})
surface('slogan',1024,120,({rect,txt,w,h})=>{rect(0,0,w,h,'#a42c24');txt('求 真    崇 善    争 优    创 美',512,61,'70px STXingkai','#ffdf80')})
surface('clock',256,256,({rect,line,txt,c})=>{rect(0,0,256,256,'#fbf4df');for(let j=1;j<13;j++){let a=j*Math.PI/6;txt(''+j,128+102*Math.sin(a),128-102*Math.cos(a),'bold 24px SimHei','#252837')}line(128,128,60,78,'#192639',7);line(128,128,92,181,'#1e2734',9);line(128,128,212,115,'#c84531',3)})

for(let i=1;i<=4;i++){
 surface('level'+i,384,402,({rect,txt,w,h})=>{
  rect(0,0,w,h,'#153b55');rect(10,10,w-20,h-20,'#e2e6df');rect(15,15,w-30,h-30,'#153b55')
  txt(i+'F',w/2,156,'bold 174px Arial','#fffdf2')
  rect(78,266,228,3,'#c1d6de')
  txt('楼 梯',w/2,324,'55px Microsoft YaHei','#fffcf2')
 })
}
