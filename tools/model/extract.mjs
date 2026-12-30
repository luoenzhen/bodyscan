import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule() });
const src='/home/claude/nqwrc/3d-anatomy/public/models/';
const index=[]; const fd=fs.openSync('raw/all.bin','w'); let off=0;
const w=(a)=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength); fs.writeSync(fd,b); const o=off; off+=b.length; return o;};
for (const sys of ['skeletal','joints','muscular','visceral','lymphatic','nervous','cardiovascular']) {
  const doc=await io.read(src+sys+'.glb');
  for (const node of doc.getRoot().listNodes()) {
    const mesh=node.getMesh(); if(!mesh) continue;
    const m=node.getWorldMatrix(); const det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[4]*(m[1]*m[10]-m[2]*m[9])+m[8]*(m[1]*m[6]-m[2]*m[5]);
    let P=[],I=[],F=[],base=0;
    for (const p of mesh.listPrimitives()) {
      const a=p.getAttribute('POSITION').getArray(), ix=p.getIndices().getArray(); const n=a.length/3; const tf=/Tendon|Ligament|Cartilage/.test(p.getMaterial()?.getName()||'')?1:0; for(let i=0;i<n;i++)F.push(tf);
      for(let i=0;i<n;i++){const x=a[3*i],y=a[3*i+1],z=a[3*i+2]; P.push(m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]);}
      for(let i=0;i<ix.length;i+=3){ if(det<0) I.push(base+ix[i],base+ix[i+2],base+ix[i+1]); else I.push(base+ix[i],base+ix[i+1],base+ix[i+2]); }
      base+=n;
    }
    const pa=new Float32Array(P), ia=new Uint32Array(I);
    index.push({name:node.getName(),sys,mat:mesh.listPrimitives()[0].getMaterial()?.getName(),v:pa.length/3,t:ia.length/3,po:w(pa),io:w(ia),fo:w(new Uint32Array(F))});
  }
  console.log(sys,index.length);
}
fs.writeFileSync('raw/index.json',JSON.stringify(index)); console.log(off/1e6,'MB');
