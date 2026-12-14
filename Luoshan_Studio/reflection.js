import * as T from 'three'
// Mirror a single level into a filtered render target. Only update it when the
// eye moves or the lighting changes; keep the original floor BRDF and texture.
const reflection=new T.PerspectiveCamera(), eye=new T.Vector3(),ray=new T.Vector3()
const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4(),normal=new T.Vector3(0,1,0)
let target,enabled=true,width=512,height=320
export const tiles={floorMirror:{value:null},floorLevel:{value:-100},floorMatrix:{value:new T.Matrix4()}}
export function configureReflection(active,w,h){
 enabled=active;width=w;height=h
 if(!active&&target){target.dispose();target=null}
 if(target)target.setSize(w,h)
 tiles.floorMirror.value=null;tiles.floorLevel.value=-100
}
export function bounce(renderer,scene,camera,mode){
 const x=Math.abs(camera.position.x),y=camera.position.y,z=Math.abs(camera.position.z),floor=3.8*Math.floor(y/3.8)
 const corridor=x>12.47&&x<19.34&&z<29.6
 const bridge=z>28.9&&z<33.5&&x<17.35
 tiles.floorMirror.value=null;tiles.floorLevel.value=-100
 if(!enabled||mode===1||floor>11.41||y-floor<.12||!(corridor||bridge))return
 if(!target){
  target=new T.WebGLRenderTarget(width,height,{type:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:true})
  target.texture.name='走廊 / 柔光倒影'
 }
 camera.updateMatrixWorld()
 reflection.copy(camera,false);reflection.up.set(0,-1,0)
 eye.copy(camera.position);eye.y=2*floor-y
 camera.getWorldDirection(ray);ray.y*=-1
 reflection.position.copy(eye);reflection.lookAt(ray.add(eye))
 reflection.updateMatrixWorld(true)
 const mat=reflection.projectionMatrix
 // Clip geometry below the glossy surface, including all floors underneath.
 plane.set(normal,-floor-.012).applyMatrix4(reflection.matrixWorldInverse)
 clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
 corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(reflection.projectionMatrixInverse)
 if(clip.dot(corner)<.001)return
 clip.multiplyScalar(2/clip.dot(corner))
 const e=mat.elements
 e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
 reflection.projectionMatrixInverse.copy(mat).invert()
 tiles.floorMatrix.value.multiplyMatrices(mat,reflection.matrixWorldInverse)
 renderer.setRenderTarget(target)
 renderer.render(scene,reflection)
 renderer.setRenderTarget(null)
 tiles.floorMirror.value=target.texture
 tiles.floorLevel.value=floor
}
export const tileUniforms='uniform sampler2D floorMirror;uniform float floorLevel;uniform mat4 floorMatrix;\n'
export const tileShine=`
 if(abs(ws.y-floorLevel)<.014&&wn.y>.94){
  vec4 clipCoord=floorMatrix*vec4(ws,1.);
  vec2 tileUV=clipCoord.xy/clipCoord.w*.5+.5;
  vec3 detail=inverseTransformDirection(normal,viewMatrix);
  tileUV+=.036*detail.xz;
  vec2 border=min(tileUV,1.-tileUV);
  float fade=smoothstep(.009,.066,min(border.x,border.y));
  float atAngle=1.-clamp(normalize(cameraPosition-ws).y,0.,1.);
  float sheen=.031+.37*pow(atAngle,3.05);
  vec3 reflectionColor=textureLod(floorMirror,tileUV,1.1+roughnessFactor*6.).rgb;
  outgoingLight=mix(outgoingLight,reflectionColor*vec3(1.,1.035,1.08),sheen*fade);
 }
`

