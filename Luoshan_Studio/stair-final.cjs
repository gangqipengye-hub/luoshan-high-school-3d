const {createCanvas}=require('@napi-rs/canvas'), fs=require('fs'), path=require('path')
const W=924,H=1120, scale=2
const png=createCanvas(W*scale,H*scale),g=png.getContext('2d')
g.scale(scale,scale)
const red='#be4839',ink='#203849',blue='#155875',passage='#cadae3',cream='#faf9f5',room='#eeddd0'
const box=(x,y,w,h,col,r=0)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=col;g.fill()}
const text=(x,y,t,size,col=ink,weight=400,align='center')=>{g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px "Microsoft YaHei"';g.fillText(t,x,y)}
const line=(x,y,X,Y,col,width=2)=>{g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
const dot=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()}
const u=12,X=x=>462+x*u,Y=y=>551-y*u
const rect=(x,y,w,h,col,r=0)=>box(X(x-w/2),Y(y+h/2),u*w,u*h,col,r)
box(0,0,W,H,cream)
text(462,53,'罗山高中  ·  教学楼楼梯位置',33,ink,700)
text(462,104,'面朝大屏，沿左右两侧长廊进入楼梯间',20,'#536674')
rect(0,0,34.3,66.3,passage,5)
rect(0,0,28.8,58.8,cream)
rect(0,0,22.4,51,'#e2ecdd',12)
for(const s of [-1,1]){
 for(const i of [2,7,12])rect(s*13.57,-29.4+4.2*(i+.5),1.8,4.2,passage)
 for(const y of [-19,-10,10,19])dot(X(s*6.5),Y(y),15,'#a8c69a')
 for(let i=1;i<=7;i++){
  const y=(4-i)*8.4, x=21.45*s, title=(s<0?'左':'右')+i, stair=i===1||i===7, special=s===1&&i===6 
  rect(x,y,8.22,8.12,stair?red:room,5)
  if(stair){
   text(X(x),Y(y)-13,title,24,'white',700)
   text(X(x),Y(y)+18,'楼梯',18,'#fff3ed',500)
   const px=X(15.72*s),py=Y(y)
   line(px-s*8,py,px+s*9,py,red,3)
   line(px+s*3,py-6,px+s*9,py,red,3)
   line(px+s*3,py+6,px+s*9,py,red,3)
  }else if(special){
   text(X(x),Y(y)-15,title,22,ink,700)
   text(X(x),Y(y)+17,'四楼有桌椅',15,blue,600)
  }else text(X(x),Y(y),title,21,ink,600)
 }
 text(X(s*15.76),Y(0)-14,'长',18,blue,600)
 text(X(s*15.76),Y(0)+14,'廊',18,blue,600)
}
for(const s of [-1,1])text(462,Y(s*31.33),s===1?'大屏端连廊':'拍摄端连廊',20,blue,600)
rect(0,29.14,7.4,1.04,ink,2)
text(462,Y(27.28),'大屏',20,ink,700)
text(462,536,'中 庭',29,'#506c4b',700)
text(462,579,'草坪',18,'#668461')
line(462,Y(-23.27),462,Y(-19.2),blue,3)
line(453,Y(-20.17),462,Y(-19.2),blue,3)
line(471,Y(-20.17),462,Y(-19.2),blue,3)
dot(462,Y(-23.27),5,blue)
text(462,Y(-27.37),'视线方向',17,blue,600)
for(const [x,t,col] of [[283,'楼梯间',red],[438,'教室',room],[573,'走廊',passage]]){
 box(x,983,22,22,col,4);text(x+33,994,t,19,ink,600,'left')
}
text(462,1058,'图中编号仅表示相对位置，与实际班级号无关。',17,'#536674')
fs.writeFileSync(path.resolve(__dirname,'build','stair-final.png'),png.toBuffer('image/png'))
