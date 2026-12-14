/* Original classroom graphics, reproducible using the fonts installed on Windows. */
const {createCanvas}=require('@napi-rs/canvas'), fs=require('fs')
let seed=9119
const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const ink='#273944',paper='#fff9e8',light='#fef8ec'
function atlas(name,w,h,cols,rows,draw,g=7){
 const cn=createCanvas(w*cols,h*rows),ctx=cn.getContext('2d')
 const b=(x,y,dx,dy,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,dx,dy)}
 const t=(s,x,y,f,c=ink,a='left',max=w)=>{ctx.fillStyle=c;ctx.font=f;ctx.textBaseline='middle';ctx.textAlign=a;ctx.fillText(s,x,y,max)}
 const l=(x,y,u,v,c,r=1)=>{ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=r;ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
 const cir=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,6.284);ctx.fill()}
 for(let i=0;i<cols*rows;i++){
  ctx.save();ctx.translate(i%cols*w,Math.floor(i/cols)*h);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
  draw({i,ctx,w,h,b,t,l,cir});ctx.restore()
 }
 const a=ctx.getImageData(0,0,cn.width,cn.height)
 for(let i=0;i<a.data.length;i+=4){let d=(rnd()+rnd()+rnd()-1.5)*g;for(let j=0;j<3;j++)a.data[i+j]+=d}
 ctx.putImageData(a,0,0)
 fs.writeFileSync('build/'+name+'.jpg',cn.toBuffer('image/jpeg',94))
}
const titles=['语文','英语','数学','物理','化学','生物学','地理','历史','思想政治','古诗文选读','数学综合题','英语阅读','实验笔记','作文素材','高考真题','错题整理']
const eng=['CHINESE','ENGLISH','MATHEMATICS','PHYSICS','CHEMISTRY','BIOLOGY','GEOGRAPHY','HISTORY','POLITICS','CLASSICS','PROBLEMS','READING','LAB NOTES','WRITING','PRACTICE','NOTES']
const palette=['bd6047','3c8b99','395495','438465','824c8c','43745c','276280','a06435','c2372f','448587','273967','ab4d66','cda968','7b493e','327997','526c8c'].map(s=>'#'+s)
atlas('studyCovers',384,512,4,4,({i,ctx,w,h,b,t,l,cir})=>{
 const base=palette[i], dark=[2,4,7,9,10,12,14].includes(i),fg=dark?paper:base
 b(0,0,w,h,dark?base:paper)
 b(0,0,w,12,base);b(19,0,2,h,fg+'50')
 t(i>8?'高中复习丛书':'普通高中教科书',43,40,'17px SimHei',fg)
 t(titles[i],40,126,'bold 74px STZhongsong',fg,'left',317)
 t(eng[i],44,184,'bold 23px Georgia',fg)
 t(i>8?'专题训练   /   提高篇':'必修   ·   第'+('一二三'[i%3])+'册',44,222,'21px SimHei',fg)
 if(i%4===0||i%4===1){
  cir(297,307,46,dark?'#eca883':'#d88648')
  for(let k=0;k<5;k++){
   ctx.beginPath();ctx.moveTo(0,h)
   for(let x=0;x<w+4;x+=3)ctx.lineTo(x,335+25*k+31*Math.sin(.014*x+k*.8)+7*Math.cos(x*.057-i*41)+rnd()*4)
   ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=(dark?'#eee4d4':base)+['44','67','89','bc','fc'][k];ctx.fill()
  }
 }else{
  for(let k=0;k<25;k++){
   ctx.beginPath();ctx.strokeStyle=fg+'a2';ctx.lineWidth=2
   ctx.ellipse(213,362,55+k*3.4,37+k*.6,.125*k+i,0,2*Math.PI);ctx.stroke()
  }
  for(let k=0;k<6;k++)cir(154+rnd()*179,286+rnd()*127,3+rnd()*11,fg)
 }
 t('高中课程学习资料',202,485,'16px SimHei',i%4<2?(dark?base:light):fg,'center')
 const gr=ctx.createLinearGradient(0,0,32,0);gr.addColorStop(0,'#19100965');gr.addColorStop(.41,'#ffffff25');gr.addColorStop(.65,'#22180824');gr.addColorStop(.73,'#22000001');b(0,0,32,h,gr)
})
atlas('studySpines',96,844,20,1,({i,ctx,w,h,b,t,l,cir})=>{
 if(i>15){
  b(0,0,w,h,['#ebe5d5','#e5e1d0','#eff1e4','#f0e6cf'][i-16])
  for(let j=0;j<38;j++){let u=rnd()*w;l(u,0,u+1,h,'#6f57411f',rnd()*2)}
  b(0,0,5,h,palette[i-13]);b(w-5,0,5,h,palette[i-13])
  if(i%2)b(7,131+(i%3)*89,84,32,i===17?'#edb992':'#9cc7c8')
  return
 }
 const base=palette[i],dark=[0,3,5,7,9,11,14].includes(i),fg=dark?light:base
 b(0,0,w,h,dark?base:paper);b(0,0,w,95,base)
 t(('0'+(i+1)).slice(-2),48,46,'bold 47px Georgia',light,'center')
 for(let j=0;j<2;j++)b(0,102+j*8,w,4,fg)
 const title=titles[i]
 for(let j=0;j<title.length;j++)t(title[j],48,170+66*j,'bold 56px SimHei',fg,'center')
 const subtitle=i>8?'复习资料':'高中必修'
 for(let j=0;j<subtitle.length;j++)t(subtitle[j],47,505+31*j,'26px SimHei',fg,'center')
 b(0,666,w,192,base);b(0,672,w,4,light)
 cir(48,744,29,light);t('一二三'[i%3],48,745,'32px SimHei',base,'center')
 b(18,798,61,5,light);b(24,811,48,3,light)
 const gr=ctx.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#19100963');gr.addColorStop(.2,'#ffffff1a');gr.addColorStop(.65,'#ffffff0a');gr.addColorStop(1,'#0e0d1059');b(0,0,w,h,gr)
})
const subjects=['数学','语文','英语','物理']
const quiz=[
 ['已知函数在实数范围内有定义，求其单调区间。','设等差数列的首项为三，公差为二，求前十项和。','在三角形中，若两边长度已知，试求夹角的范围。','从五名同学中随机抽取两人，求指定同学入选的概率。','直线和圆有两个不同的交点，求参数的取值范围。'],
 ['阅读材料，结合文章内容，概括作者的主要观点。','下列句子中加点词语的使用，正确的一项是（    ）。','请结合上下文，说说文中画线句子的含义。','文章以清晨校园为开头，试分析这一场景的作用。','补写出下列句子中的空缺部分，注意书写规范。'],
 ['Choose the best answer for each of the following questions.','Why was the boy still in the classroom after school?','What can be learned from the last paragraph?','The school library is open every afternoon except Sunday.','Read the story and write a short paragraph about your school.'],
 ['一小球沿光滑斜面由静止滑下，试求小球的加速度。','已知匀速圆周运动的半径和周期，求线速度的大小。','试画出物体受到的各个力，并标明方向。','请在图中标出小球此时的速度和合力方向。','忽略空气阻力，分析物体落地时机械能的变化。']
]
atlas('studyPaper',1024,724,2,2,({ctx,i,w,h,b,t,l,cir})=>{
 const theme=['#426279','#a43832','#456456','#5c496d'][i]
 b(0,0,w,h,['#fffdf1','#fff7e8','#fbfcf1','#fffef5'][i])
 for(let side=0;side<2;side++){
  const x=side*512+42
  t('高三年级 · '+subjects[i]+'专题训练',x,36,'bold 23px SimHei',theme)
  t('第 '+(side+1)+' 页',x+428,36,'14px SimHei',theme,'right')
  l(x,58,x+428,58,theme,2)
  t(side?'二  解答题   请写出必要的文字说明。':'一  基础巩固   把答案写在相应位置。',x,83,'bold 16px SimHei',ink)
  for(let j=0;j<5;j++){
   const y=123+109*j,q=side*5+j+1
   t(q+'.  '+quiz[i][(j+side*2)%5],x,y,i===2?'16px Georgia':'16px SimSun',ink,'left',424)
   if(!side){
    if(i===0||i===3){
     for(let n=0;n<4;n++)t('ABCD'[n]+'.   '+((j+2)*(n+1)),x+18+n*108,y+28,'16px Georgia')
    }else{l(x+16,y+34,x+419,y+34,'#66707588');l(x+16,y+61,x+419,y+61,'#66707588')}
    if(j!==3)t(['B','C','A','D'][(i+j)%4],x+13,y+56,'italic 25px Georgia','#294268')
   }else{
    for(let n=0;n<3;n++)l(x+16,y+30+n*22,x+419,y+30+n*22,'#66707555')
    if(i===0&&j%2===0){
     t('a = 3 ,   d = 2     S = n ( 2a + (n-1)d ) / 2',x+31,y+42,'italic 19px Georgia','#28445a')
    }
   }
   if((j+i)%3===1){l(x+314,y+42,x+331,y+60,'#ae4438',3);l(x+331,y+60,x+394,y+4,'#ae4438',3)}
  }
  l(x,680,x+428,680,'#627682')
  t(subjects[i]+'练习册   /   '+(41+side),x+213,696,'13px SimSun',ink,'center')
 }
 const gr=ctx.createLinearGradient(446,0,578,0)
 gr.addColorStop(0,'#76543200');gr.addColorStop(.47,'#97867045');gr.addColorStop(.5,'#5747369f');gr.addColorStop(.57,'#9786704e');gr.addColorStop(1,'#76543200');b(446,0,132,h,gr)
})
atlas('studyWood',1024,736,1,1,({b,t,l,cir,w,h})=>{
 b(0,0,w,h,'#f6e1c2')
 for(let j=0;j<1300;j++){
  let y=rnd()*h,f=.009+rnd()*.01,a=rnd()*6,phase=rnd()*6.2,start=rnd()*w-170
  for(let x=start;x<w&&x<start+180+rnd()*800;x+=16)l(x,y+Math.sin(x*f+phase)*a,x+16,y+Math.sin((x+16)*f+phase)*a,'#50301814',rnd()*3)
 }
 for(let i=0;i<480;i++){const x=rnd()*w,y=rnd()*h;l(x,y,x+rnd()*76,y+rnd()*17-8,rnd()<.6?'#5336153d':'#fffae879',.3+rnd()*1.6)}
 for(let j=0;j<3;j++){
  let x=38+j*342,y=86+rnd()*604;cir(x,y,3,'#56351b60');cir(x+6,y+5,1.6,'#52351d55')
 }
},10)
atlas('studyPoster',640,896,1,1,({b,t,l,w,h,cir})=>{
 b(0,0,w,h,'#fbf8e9');b(0,0,w,135,'#37788a');b(0,138,w,9,'#799fa3')
 t('高三年级  ·  课程表',320,68,'bold 52px SimHei',paper,'center')
 const names=['数学','语文','英语','物理','化学','生物','自习','体育','班会']
 for(let i=0;i<=6;i++)l(35+95*i,207,35+95*i,807,'#7a938d',2)
 for(let j=0;j<=10;j++)l(35,207+j*60,605,207+j*60,'#7a938d',2)
 for(let j=0;j<10;j++)for(let k=0;k<6;k++){
  const x=82+k*95,y=238+j*60
  if(k*j===0)b(x-45,y-29,91,56,'#d7e5e3')
  t(j===0?['节次','周一','周二','周三','周四','周五'][k]:(k===0?j+'':names[(k*7+j*2+Math.floor(j/5))%9]),x,y,'26px SimHei',ink,'center')
 }
 t('课前准备好书本和文具，保持桌面整洁。',320,846,'23px KaiTi','#5f745c','center')
})
