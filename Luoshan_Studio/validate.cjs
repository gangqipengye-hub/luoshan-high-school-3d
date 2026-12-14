const validator=require('gltf-validator')
const fs=require('node:fs'),path=require('node:path')

async function main(){
 const file=process.argv[2]?path.resolve(process.argv[2]):
  path.resolve(__dirname,'../罗山高中·新校区/罗山高中_教学楼.glb')
 const data=fs.readFileSync(file)
 if(data.length<20||data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(4)!==2||
  data.readUInt32LE(8)!==data.length||data.readUInt32LE(16)!==0x4e4f534a){
  throw Error('Expected a complete glTF 2.0 binary with a JSON first chunk: '+file)
 }
 const jsonEnd=20+data.readUInt32LE(12)
 if(jsonEnd>data.length)throw Error('The GLB JSON chunk is truncated.')
 const doc=JSON.parse(data.toString('utf8',20,jsonEnd))
 const counts=(doc.meshes||[]).map(mesh=>mesh.primitives.reduce((total,primitive)=>{
  const accessor=doc.accessors?.[primitive.indices??primitive.attributes?.POSITION]
  const count=accessor?.count||0
  const mode=primitive.mode??4
  return total+(mode===4?count/3:mode===5||mode===6?Math.max(0,count-2):0)
 },0))
 const summary={
  file:path.basename(file),nodes:doc.nodes?.length||0,meshes:doc.meshes?.length||0,
  materials:doc.materials?.length||0,textures:doc.images?.length||0,
  trianglesWithInstances:(doc.nodes||[]).reduce((total,node)=>total+(counts[node.mesh]||0),0),
  uniqueTriangles:counts.reduce((total,count)=>total+count,0)
 }
 const result=await validator.validateBytes(new Uint8Array(data),{maxIssues:200,uri:path.basename(file)})
 summary.issues=result.issues
 fs.mkdirSync(path.join(__dirname,'build'),{recursive:true})
 fs.writeFileSync(path.join(__dirname,'build/model-validation.json'),JSON.stringify(summary,null,2)+'\n')
 console.log('Nodes',summary.nodes,'meshes',summary.meshes,'materials',summary.materials,'textures',summary.textures)
 console.log('Total with instances',summary.trianglesWithInstances,'Unique triangles',summary.uniqueTriangles)
 const q=result.issues
 console.log(q.numErrors,'errors',q.numWarnings,'warnings',q.numHints,'hints',q.numInfos,'info',q.messages.slice(0,4))
 if(q.numErrors)process.exitCode=1
}
main().catch(error=>{console.error(error.stack||error.message);process.exitCode=1})
