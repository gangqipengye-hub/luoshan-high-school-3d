// Defaults are conservative; the visitor can always choose a different preset.
export const profiles = Object.freeze({
  eco: {label:'流畅', dpr:1, width:1440, pixels:1600000, shadow:1024, reflection:false, mirror:[384,240], snow:1000, paper:240, anisotropy:2, fps:30},
  balanced: {label:'均衡', dpr:1.35, width:1920, pixels:2500000, shadow:2048, reflection:true, mirror:[512,320], snow:2200, paper:480, anisotropy:4, fps:45},
  high: {label:'精细', dpr:1.8, width:2560, pixels:4000000, shadow:4096, reflection:true, mirror:[768,480], snow:3400, paper:780, anisotropy:8, fps:60}
})
const key='luoshan:quality:v1'
const isProfile=value=>Object.prototype.hasOwnProperty.call(profiles,value)
export function readPreference(){
  try {const value=localStorage.getItem(key);return value==='auto'||isProfile(value)?value:'auto'} catch {return 'auto'}
}
export function savePreference(value){try{localStorage.setItem(key,value)}catch{}}
export function resolveQuality(preference){
  if(isProfile(preference))return preference
  const coarse=matchMedia('(pointer: coarse)').matches
  const memory=navigator.deviceMemory,threads=navigator.hardwareConcurrency
  return coarse||navigator.connection?.saveData||(memory&&memory<=4)||(threads&&threads<=4)?'eco':'balanced'
}
