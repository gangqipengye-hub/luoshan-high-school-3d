const fs=require('fs')
const items=[[3,'教室','教材封面、书脊和折叠书立'],[2,'长廊','高窗、墙砖、公告栏和地面倒影'],[1,'中庭','教室开窗、红柱金字和绿篱'],[5,'庭前','桂树枝叶、球形灌木和草坪'],[8,'楼梯','踏步包边、扶手支座和线管'],[4,'板报','后排书桌、练习卷和文具']].map(([k,n,t])=>[n,t,...[0,1].map(i=>'data:image/jpeg;base64,'+fs.readFileSync('build/pair-'+i+'-'+k+'.jpg').toString('base64'))])
const page=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><!-- 2026 gangqipengye-hub | CC BY 4.0 | https://creativecommons.org/licenses/by/4.0/ | https://github.com/gangqipengye-hub/luoshan-high-school-3d -->
<title>罗山高中 · 教学楼精细度对比</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f4ef;color:#1c3135;font:14px/1.6 "Microsoft YaHei",sans-serif;display:grid;min-height:100dvh;place-items:center}main{width:min(94vw,1600px,calc((100dvh - 158px)*1.6));margin:16px auto}
header,footer,nav{display:flex;align-items:center;gap:12px;justify-content:space-between}header{margin-bottom:17px}nav{gap:4px}h1{font:600 25px/1.4 STSong,SimSun,serif;margin:0;letter-spacing:.035em}button{font:inherit;cursor:pointer;border:0;border-radius:6px;background:transparent;padding:7px 16px;color:inherit}button:hover{background:#dde4dd}button[aria-pressed=true]{background:#183c41;color:#fff}
figure{position:relative;margin:0;background:#172d38;aspect-ratio:8/5;overflow:hidden;border-radius:8px;isolation:isolate;--pos:39%;box-shadow:0 5px 20px #23312d18}
img,input{display:block;position:absolute;width:100%;height:100%;inset:0;margin:0}img{object-fit:contain;pointer-events:none}#old{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
b{position:absolute;top:4%;background:#0d1e26cf;color:white;padding:4px 13px;font-weight:500;border-radius:4px;pointer-events:none}#left{left:2.4%}#right{right:2.4%}
i{position:absolute;top:0;bottom:0;left:var(--pos);transform:translateX(-50%);width:2px;background:white;box-shadow:0 0 7px #13252d77}
i:after{content:'‹  ›';font:600 24px/40px Arial;color:#173e43;position:absolute;top:50%;left:50%;width:40px;transform:translate(-50%,-50%);text-align:center;border-radius:50%;white-space:pre;background:white;box-shadow:0 2px 8px #15252c66}
input{appearance:none;opacity:0;cursor:ew-resize;touch-action:pan-y}input::-webkit-slider-thumb{appearance:none;width:1px;height:100%}figure:focus-within{outline:2px solid #286b6d;outline-offset:3px}
footer{margin-top:13px;color:#58696b;font-size:13px}footer strong{font-weight:500;color:#254847}a{color:#1f565c;text-underline-offset:4px}
@media(max-width:890px),(max-height:560px){header{align-items:flex-start;flex-direction:column;gap:10px;margin-bottom:8px}main{width:94vw}nav{width:100%;gap:0}button{flex:1;padding:5px 0;font-size:13px}h1{font-size:21px}footer{align-items:flex-start;flex-wrap:wrap;gap:6px}footer strong{width:100%}b{font-size:12px;padding:3px 9px}i:after{width:32px;line-height:32px;font-size:20px}body{align-items:start}}
</style>
<main><header><h1>罗山高中 · 新校区</h1><nav aria-label="场景"></nav></header>
<figure><img id="new" alt="本次细化"><img id="old" alt="原模型"><b id="left">旧版</b><b id="right">新版</b><i></i><input aria-label="左右拖动比较新旧模型" type="range" min="0" max="100" step=".1" value="39"></figure>
<footer><strong></strong><span>左右拖动分隔线，比较同一机位</span><a href="打开三维校园.html">进入三维校园 ↗</a></footer></main>
<script>
const items=${JSON.stringify(items)},get=s=>document.querySelector(s),slider=get('input')
function change(){get('figure').style.setProperty('--pos',slider.value+'%');get('#left').hidden=slider.value<14;get('#right').hidden=slider.value>86}
slider.oninput=change
function choose(j){
 const [title,desc,oldImg,newImg]=items[j]
 get('strong').textContent=desc
 get('#new').src=newImg;get('#old').src=oldImg
 document.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===j))
}
items.forEach(([label],i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>choose(i);get('nav').append(b)})
addEventListener('keydown',e=>{if(/^[1-6]$/.test(e.key))choose(+e.key-1)})
change();choose(0)
</script></html>`
fs.writeFileSync('../罗山高中·新校区/精细度对比.html',page)
console.log(page.length)
