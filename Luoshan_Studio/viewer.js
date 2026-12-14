import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import views from './views.json';
import {bounce,tiles,tileUniforms,tileShine} from './reflection.js'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const cv=$('#world'), boot=$('#boot'),bar=$('#loadbar b'),state=$('#state'),veil=$('#veil');
const v=(x,y,z)=>new T.Vector3(x,z,-y),pos=a=>v(...a);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.039,750);
const sun=new T.DirectionalLight(0xffebcc,2.88),hemi=new T.HemisphereLight(0xe2efff,0xffe9d0,1.72)
let renderer,mode=0,index=0,orb=false,target=new T.Vector3(),radius=32,yaw=0,pitch=0,fov=65,loaded=false,needs=true,flurry=false,raf=0;
let night={value:0},snow={value:0},room={value:0},orbital={value:0}
const weather=[$('#moods').children[0],$('#moods').children[1],$('#moods').children[2]],choice=[]
const stairView=views.findIndex(([key])=>key==='stairs')
const stairs=$('#stairs'),stairButtons=$$('#stairs button')
let stair=1 // The reference pose faces the right wing by the screen.
const clampCam=()=>{camera.position.y=clamp(camera.position.y,.1,117);camera.position.x=clamp(camera.position.x,-125,125);camera.position.z=clamp(camera.position.z,-150,150)}
const fog=new T.FogExp2('#dfeafa',.0031);scene.fog=fog
const glsl=`
float h(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);
}
float clouds(vec2 st){return .49*n(st)+.25*n(st*2.14)+.15*n(st*4.1)+.07*n(st*8.2)+.04*n(st*16.1);}
`
function sky(){
 const dome=new T.Mesh(new T.SphereGeometry(505,40,20),new T.ShaderMaterial({uniforms:{winter:snow,night,orbital},depthWrite:false,side:T.BackSide,
 vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 D;uniform float winter,night,orbital;`+glsl+`
 void main(){
  vec3 d=normalize(D);float t=clamp(d.y,0.,1.);
  float cloud=clouds(d.xz/(max(.016,t)+.033)*.83+3.);
  vec3 sky=mix(vec3(1.07,1.27,1.45),vec3(.097,.41,1.06),1.-exp(-6.1*t));
  vec3 lightDir=normalize(vec3(24.,27.,10.));
  sky+=vec3(1.,.68,.33)*pow(max(0.,dot(d,lightDir)),14.)*.71;
  sky=mix(sky,vec3(2.12,2.26,2.37),smoothstep(.48,.76,cloud)*.81);
  sky=mix(sky,mix(vec3(1.1,1.34,1.63),vec3(.64,.746,.89),t)+cloud*.36,winter);
  sky=mix(sky,mix(vec3(.025,.043,.083),vec3(.002,.006,.023),smoothstep(0.,.7,t))+.04*cloud,night);
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}))
 dome.frustumCulled=false;scene.add(dome)
 const base=new T.Mesh(new T.PlaneGeometry(2600,2600),new T.MeshStandardMaterial({color:0xdfe3de,roughness:.93}))
 base.position.y=-1.17;base.rotation.x=-Math.PI/2;base.receiveShadow=true;scene.add(base)
}
const seen=new Set()
function surface(m){
 if(seen.has(m))return;seen.add(m)
 const tag=m.name;
 const polished=tag==='walk',glaze=tag==='clear'||tag==='paperGlass',grass=tag==='grass'
 const bush=['foliage','fronds','distant'].includes(tag),glass=/^(warmglass|glass|skyglass)$/.test(tag)
 if(tag==='clear'){m.depthWrite=false;m.opacity=.062}
 if(tag==='paperGlass'){m.depthWrite=false;m.opacity=.24}
 if(bush&&m.alphaTest>0)m.alphaToCoverage=true
 for(const map of [m.map,m.normalMap,m.roughnessMap])if(map)map.anisotropy=Math.min(bush?2:8,renderer.capabilities.getMaxAnisotropy())
 m.customProgramCacheKey=()=>[bush,grass,glaze,polished,tag==='lawn',glass,tag==='light',tag==='tube',tag==='display',tag==='warmglass'].join('/')
 m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{winter:snow,dusk:night})
   if(polished)Object.assign(shader.uniforms,tiles)
   shader.vertexShader='varying vec3 ws,wn;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   ws=(modelMatrix*vec4(transformed,1.)).xyz;wn=normalize(mat3(modelMatrix)*objectNormal);
   #include <project_vertex>`)
   shader.fragmentShader=(polished?tileUniforms:'')+'varying vec3 ws,wn;uniform float winter,dusk;\n'+glsl+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float u=abs(ws.x);float a=abs(ws.z);float ht=mod(ws.y+.022,3.8);
   float lane=smoothstep(13.25,14.8,u)*(1.-smoothstep(17.05,17.4,u))*(1.-step(29.31,a));
   float ledge=smoothstep(28.99,29.61,a)*(1.-smoothstep(33.06,33.72,a))*(1.-step(17.3,u));
   float shelter=max(lane,ledge)*(1.-step(15.02,ws.y));
   float indoor=step(17.22,ws.x)*step(ws.x,25.68)*step(12.57,ws.z)*step(ws.z,21.03)*step(11.376,ws.y)*step(ws.y,14.96);
   float classWing=smoothstep(17.08,17.42,u)*(1.-smoothstep(25.4,25.67,u))*step(a,21.)*step(.0,ws.y)*step(ws.y,14.97);
   float stairwell=smoothstep(17.05,18.,u)*(1.-smoothstep(25.4,25.63,u))*step(21.03,a)*step(a,29.36)*step(0.,ws.y)*step(ws.y,14.96);
   if (winter>.0){
    vec2 p=ws.xz;
    float exposed=max(1.-smoothstep(13.74,16.49,u),smoothstep(25.45,26.39,u));
    exposed=max(exposed*(1.-smoothstep(29.39,31.7,a)),max(smoothstep(37.4,38.7,a),step(15.19,ws.y)));
    float cover=smoothstep(.12,.95,wn.y)*exposed;
    ${bush?'cover=smoothstep(.24,1.08,wn.y+(n(p*15.8+ws.y*4.7)-.52)*1.74);':''}
    ${tag==='lawn'||grass?'cover=1.;':''}
    if(a<29.32 && u>10.86 && u<14.2 && ws.y<-.24) {
      float granular=n(p*12.6)*.23+n(p*4.19)*.26+n(p*.8)*.41;
      float trail=smoothstep(.35,1.44,abs(u-12.43)+granular*.94);
      cover*=smoothstep(.394,.75,granular+.53*trail);
    }
    if(a<29.32 && u>13.2 && u<17.2 && ht<.052 && ws.y>10.7 && ws.y<11.565 && wn.y>.6){
      float edge=1.-smoothstep(14.74,16.56,u+.79*n(p*1.87)-.38);
      float track=abs(u-15.97+.126*sin(p.y*.75));
      cover=max(cover,clamp(edge+.18+n(p*6.)*.187,0.,1.));
      float phase=floor((p.y+19.92)/.535);
      vec2 shoe=vec2((u-15.96+sin(p.y*.743)*.117+(mod(phase,2.)-.5)*.25)*17.,(fract((p.y+19.92)/.535)-.51)*4.41);
      cover*=.58+.42*smoothstep(.69,1.11,length(shoe));
    }
    cover*=1.-max(indoor,stairwell);
    vec3 ice=vec3(.855,.902,.967)*(.766+.153*n(p*6.7)+.087*n(p*1.54));
    diffuseColor.rgb=mix(diffuseColor.rgb,ice,clamp(cover*winter,0.,1.));
   }
   `)
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 flatBase=diffuseColor.rgb;
    float ceilShade=mix(1.,.64,shelter*(.61+.39*smoothstep(.41,3.,ht)));
    outgoingLight*=ceilShade;
    outgoingLight*=mix(1.,.83+.14*smoothstep(14.4,16.9,17.2-u+14.2),shelter);
    float windowSide=clamp((u-17.5)/7.8,0.,1.);
    float underRoof=(1.-smoothstep(12.,14.4,u))*step(15.2,ws.y);
    float classLit=step(.28,h(vec2(floor((ws.z+21.)/8.4),floor((ws.y+.01)/3.8)+sign(ws.x)))); 
    float studyAtNight=classLit*max(0.,1.-indoor);
    outgoingLight*=mix(1.,.40+.4*windowSide+.22*indoor,(1.-dusk)*classWing);
    outgoingLight+=flatBase*classWing*dusk*studyAtNight*vec3(1.1,.85,.54);
    ${bush?'outgoingLight+=.088*flatBase*(1.-dusk);':''}
    ${glaze?`
      vec3 look=normalize(ws-cameraPosition);
      vec3 bounced=reflect(look,wn);
      float pane=pow(1.-abs(dot(wn,look)),3.);
      vec3 skylight=mix(vec3(.08,.122,.142),vec3(.55,.77,1.04),smoothstep(.01,.83,bounced.y));
      outgoingLight=mix(outgoingLight,skylight*(1.-dusk*.87),.42+pane*.55);
      diffuseColor.a=min(.75,diffuseColor.a+pane*.45);
    `:''}
    if(indoor>.1){
      float fromWindow=pow(clamp((ws.x-17.3)*.121,0.,1.),2.);
      outgoingLight+=flatBase*(.28+.41*fromWindow+dusk*.67)*vec3(.99,1.,1.041);
    }
    outgoingLight+=flatBase*stairwell*mix(vec3(.22,.23,.25),vec3(.62,.49,.32),dusk);
    if(dusk>.0){
     float d1=abs(mod(-ws.z+25.2,8.4)-2.1);
     float corner=abs(mod(ws.x+.113,7.74)-3.87);
     float q=mix(d1,corner,ledge);
     float r2=pow(abs(3.53-ht)*.83,2.)+q*q+pow(abs(mix(u-15.874,a-31.15,ledge)),2.);
     float lightFalloff=3.82/(1.38+r2);
     vec3 warm=vec3(1.,.731,.414);
     outgoingLight+=warm*flatBase*dusk*shelter*lightFalloff*(.72+.36*step(.01,wn.y));
     float spill=length((ws-vec3(0.,5.5,-28.48))*vec3(.12,.119,.076));
     outgoingLight+=flatBase*dusk*vec3(.45,.75,1.)*exp(-spill*spill)*.44;
     ${tag==='warmglass'?'outgoingLight+=warm*1.17*dusk;':''}
     ${tag==='light'||tag==='tube'?'outgoingLight+=dusk*vec3(3.,2.51,1.93);':''}
     ${tag==='display'?'outgoingLight+=dusk*vec3(4.,5.5,6.8);':''}
    }
    ${glass?'outgoingLight+=vec3(.074,.121,.175)*(.5+.5*wn.y)*(1.-dusk);':''}
    ${polished?tileShine:''}
    #include <opaque_fragment>`)
 }
}
function weatherAt(i){
 mode=i;snow.value=+(i===1);night.value=+(i===2)
 weather.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 hemi.color.set([0xddeaff,0xf4f8ff,0x8aa4db][i]);hemi.groundColor.set([0xffe4c5,0xe3ecfe,0x8e9dbb][i]);hemi.intensity=[1.52,2.38,.53][i]
 sun.intensity=[3.89,.78,.27][i];sun.color.set([0xffe5bf,0xfffdf9,0xaccfff][i])
 fog.color.set([0xe2ecf7,0xd0dbe6,0x14223e][i]);fog.density=[.0036,.0064,.0062][i]
 if(orb)fog.density=.00117
 if(renderer){renderer.toneMappingExposure=[1.19,1.18,1.16][i];scene.background=fog.color}
 if(snowfall)snowfall.visible=i===1;if(glow)glow.visible=i===2;needs=true
}
function lightAt(){
 const close=index===1||index===2||index===3||index===8
 sun.position.copy(close?v(28,18,20):v(24,-10,27)).normalize().multiplyScalar(104)
 sun.target.position.set(0,6,0)
 let size=orb?72:40;
 const sh=sun.shadow;Object.assign(sh.camera,{left:-size,right:size,top:size,bottom:-size,near:15,far:200})
 sh.camera.updateProjectionMatrix();sh.needsUpdate=true
}
let glow
function nightGlow(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d');const grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'rgba(255,255,255,0.68)');grad.addColorStop(.21,'rgba(255,255,255,0.32)');grad.addColorStop(.45,'rgba(255,255,255,0.12)');grad.addColorStop(1,'rgba(255,255,255,0)')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(canvas)
 glow=new T.Group();scene.add(glow)
 const white=new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,opacity:.43,color:0xcce4ff,transparent:true})
 const warm=new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,opacity:.56,color:0xffdc99,transparent:true})
 const lamp=(x,y,z,w,h,m)=>{const g=new T.Sprite(m);g.position.copy(v(x,y,z));g.scale.set(w,h,1);glow.add(g)}
 lamp(0,28.42,5.37,17.5,9.46,white)
 for(let f=0;f<4;f++)for(let i=0;i<7;i++)for(let s of [-1,1])
  lamp(s*15.945,-23.1+i*8.4,3.8*f+3.337,2.49,1.53,warm)
}
function lighting(){
 scene.add(sun,hemi,sun.target);sun.castShadow=true
 const k=renderer.capabilities.maxTextureSize>=4096 && window.innerWidth>850?4096:2048;
 sun.shadow.mapSize.set(k,k);sun.shadow.bias=-.000092;sun.shadow.normalBias=.022;sun.shadow.radius=2.24;sun.shadow.autoUpdate=false
}

let snowfall,pages,flakes,leaves
const tmp=new T.Object3D()
function particles(){
 const geo=new T.BufferGeometry(),arr=new Float32Array(3*3400)
 flakes=Array.from({length:3400},()=>[Math.random()*27-13.5,Math.random()*26,Math.random()*57-28.5,Math.random()])
 geo.setAttribute('position',new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage))
 snowfall=new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.044,transparent:true,opacity:.74,depthWrite:false}))
 snowfall.frustumCulled=false;snowfall.visible=false;scene.add(snowfall)
 const sheet=new T.PlaneGeometry(.207,.287,2,3),pt=sheet.attributes.position
 for(let j=0;j<pt.count;j++)pt.setZ(j,.017*Math.sin(19*pt.getX(j)+11*pt.getY(j))+.33*Math.abs(pt.getY(j)))
 sheet.computeVertexNormals()
 pages=new T.InstancedMesh(sheet,new T.MeshStandardMaterial({side:T.DoubleSide,color:0xfffdf1,emissive:0x38393b,roughness:.76}),780)
 pages.visible=false;pages.frustumCulled=false;scene.add(pages)
 leaves=Array.from({length:780},(_,k)=>[k%2?1:-1,Math.random()*52-26,Math.random(),Math.random()*Math.PI*2,Math.random(),Math.random()])
}
function animateFX(t){
 if(mode===1){
  const xyz=snowfall.geometry.attributes.position
  flakes.forEach(([x,y,z,a],k)=>xyz.setXYZ(k,x+Math.sin(t*.86+y)*.53,(y+26-(t*(1.2+.63*a))%26)%26-.24,z+.47*Math.sin(t*1.44+x)))
  xyz.needsUpdate=true
 }
 if(flurry){
  leaves.forEach(([s,z,f,r,d,w],k)=>{
   const p=(f+t*(.091+.069*w))%1,a=t*2.11+r,y=13.31+4.26*Math.sin(p*3.63)-11.4*p+Math.sin(a)*.18
   tmp.position.set(s*(13.16-((1.-Math.exp(-p*4))*(4.5+d*11.22)))+Math.sin(a),y,z+.89*Math.cos(a*.7)+1.4*p)
   tmp.rotation.set(t*3.6+r,r+t+Math.cos(a),a*.6);tmp.scale.setScalar(.38+d*.9)
   tmp.updateMatrix();pages.setMatrixAt(k,tmp.matrix)
  })
  pages.instanceMatrix.needsUpdate=true
 }
}
const hint=$('#hint')
let hintTimer
function signal(){
 if(index===stairView){clearTimeout(hintTimer);hint.style.opacity='0';return}
 hint.innerHTML=orb?'拖动旋转<i></i>滚轮缩放<i></i>R 复位':'拖动环顾<i></i>滚轮变焦<i></i>WASD 移动<i></i>Q / E 升降'
 hint.style.opacity='1';clearTimeout(hintTimer)
 hintTimer=setTimeout(()=>{hint.style.opacity='0'},6500)
}
function apply(){
 pitch=clamp(pitch,orb?-1.536:-1.56,orb?-.028:1.56)
 camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0)
 if(orb)camera.position.copy(target).addScaledVector(camera.getWorldDirection(new T.Vector3()),-radius)
 camera.fov=fov;camera.updateProjectionMatrix();needs=true
}
function lens(){const w=views[index][4];return T.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*w/360)/clamp(camera.aspect,1.02,2.12)))}
function go(i,corner=stair){
 index=i;let [key,cn,a,b]=views[i];orb=key==='sky';orbital.value=orb?1:0
 stairs.hidden=i!==stairView
 if(i===stairView){
  stair=corner
  const sx=stair%2?1:-1,sy=stair<2?1:-1
  const mirror=([x,y,z])=>[sx*x,sy*y,z]
  a=mirror(a);b=mirror(b)
  stairButtons.forEach((button,j)=>button.setAttribute('aria-pressed',j===stair))
 }
 camera.near=orb?.54:.052;camera.position.copy(pos(a));target.copy(pos(b));radius=target.distanceTo(camera.position)
 camera.rotation.order='YXZ';camera.lookAt(target);yaw=camera.rotation.y;pitch=camera.rotation.x
 fov=clamp(lens(),37,97);apply();lightAt();weatherAt(mode)
 choice.forEach((e,j)=>e.setAttribute('aria-pressed',i===j))
 signal()
}
let delay
function visit(i,corner=stair){
 clearTimeout(delay);veil.style.opacity='.79'
 delay=setTimeout(()=>{go(i,corner);requestAnimationFrame(()=>{veil.style.opacity='0'})},155)
}
function zoom(amount){
 if(orb)radius=clamp(radius*Math.exp(amount),16,218)
 else fov=clamp(fov*Math.exp(amount),22,104)
 apply()
}
const keys=new Set(),points=new Map()
let pinch0=0,padX=0,padY=0
function pinch(){const [a,b]=points.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
function clean(){$('#ui').inert=document.body.classList.toggle('clean')}
function interaction(){
 $('#help').onclick=()=>$('#about').showModal();$('#close').onclick=()=>$('#about').close()
 $('#about').onclick=e=>{if(e.target.id==='about'){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}}
 $('#clean').onclick=clean;$('#resume').onclick=clean
 $('#full').onclick=async()=>{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}
 if(!document.fullscreenEnabled)$('#full').style.display='none'
 $('#reset').onclick=()=>visit(index)
 $('#paper').onclick=e=>{
  flurry=!flurry;pages.visible=flurry;e.currentTarget.setAttribute('aria-pressed',flurry)
  if(flurry&&[2,3,5,stairView,8].includes(index))visit(6)
  needs=true
 }
 views.forEach(([key,cn],i)=>{
  const b=document.createElement('button');choice.push(b);b.textContent=cn;b.title=cn+' ('+(i+1)+')';b.onclick=()=>visit(i);$('#views').append(b)
 })
 weather.forEach((b,i)=>b.onclick=()=>weatherAt(i))
 stairButtons.forEach((b,j)=>b.onclick=()=>visit(stairView,j))
 cv.oncontextmenu=e=>e.preventDefault()
 cv.onpointerdown=e=>{
  cv.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2)pinch0=pinch()
 }
 cv.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  let [x,y]=points.get(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])
  if(points.size===2){const span=pinch();if(pinch0>1&&span>1)zoom(Math.log(pinch0/span));pinch0=span;return}
  let speed=orb?.005:Math.PI*fov/180/innerHeight
  yaw+=(e.clientX-x)*speed*(orb?-1:1);pitch+=(e.clientY-y)*speed*(orb?-1:1);apply()
 }
 cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>points.delete(e.pointerId)
 cv.ondblclick=clean
 cv.addEventListener('wheel',e=>{e.preventDefault();zoom(clamp(e.deltaY*.0011,-.32,.32))},{passive:false})
 const pad=$('#pad'),knob=pad.firstElementChild
 function slide(e){
  const r=pad.getBoundingClientRect(),u=e.clientX-r.x-r.width/2,w=e.clientY-r.y-r.height/2,d=Math.max(28,Math.hypot(u,w));padX=u/d;padY=-w/d
  knob.style.transform='translate('+(padX*27)+'px,'+(-padY*27)+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);slide(e)}
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))slide(e)}
 pad.onlostpointercapture=pad.onpointercancel=()=>{padX=padY=0;knob.style.transform='none'}
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||$('#about').open)return
  let k=e.key.toLowerCase()
  if(!e.repeat){
   if(k==='h')clean()
   else if(k==='r')visit(index)
   else if(/^[1-9]$/.test(k)&&+k<=views.length)visit(+k-1)
  }
  if(k.startsWith('arrow'))e.preventDefault()
  keys.add(k)
 })
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 window.addEventListener('blur',()=>{keys.clear();points.clear();padX=padY=0})
 window.addEventListener('resize',resize)
}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,2280/innerWidth))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight
 fov=clamp(lens(),37,97);apply()
}
function step(delta){
 const has=(a,b)=>+(keys.has(a)||keys.has(b)),u=has('w','arrowup')-has('s','arrowdown')+padY,r=has('d','arrowright')-has('a','arrowleft')+padX,j=+keys.has('e')-keys.has('q')
 if(!u&&!r&&!j)return
 const scale=delta*(keys.has('shift')?9:2.83)
 if(orb){yaw+=r*delta;pitch+=j*delta*.6;zoom(-delta*u*.9);return}
 camera.position.x+=scale*(r*Math.cos(yaw)-u*Math.sin(yaw));camera.position.z-=scale*(u*Math.cos(yaw)+r*Math.sin(yaw));camera.position.y+=j*scale
 clampCam();needs=true
}
let prev=0,tm=0
function render(now){
 const dt=clamp((now-prev)*.001,0,.08);prev=now;tm+=dt
 if(!$('#about').open)step(dt)
 if(needs||mode===1||flurry){
  if(needs)bounce(renderer,scene,camera,mode)
  if(mode===1||flurry)animateFX(tm)
  renderer.render(scene,camera);needs=false
 }
 raf=requestAnimationFrame(render)
}
async function openScene(){
 renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',alpha:false,preserveDrawingBuffer:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping
 lighting();nightGlow();particles();sky();interaction();resize();bar.style.width='35%'
 const node=$('#asset'),bin=atob(node.textContent.trim());node.remove()
 let arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i)
 let buffer=await new Response(new Blob([arr]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 state.textContent='正在布置光线和材质';bar.style.width='66%'
 const model=await new GLTFLoader().parseAsync(buffer,'')
 scene.add(model.scene)
 model.scene.traverse(obj=>{
  if(!obj.isMesh)return
  const m=obj.material;obj.receiveShadow=true;obj.castShadow=!['clear','paperGlass','grass'].includes(m.name)
  surface(m)
 })
 go(0);bar.style.width='91%'
 await renderer.compileAsync(scene,camera)
 renderer.render(scene,camera)
 bar.style.width='100%';loaded=true
 requestAnimationFrame(render)
 setTimeout(()=>{boot.style.opacity='0';boot.style.pointerEvents='none';setTimeout(()=>boot.remove(),420);signal()},120)
}
openScene().catch(e=>{console.error(e);state.textContent='加载失败，请使用新版 Chrome 或 Edge 并开启硬件加速。'+e.message})

