import fs from 'fs'; import { MeshoptEncoder as E } from 'meshoptimizer'; await E.ready;
const SRC=process.env.SRC||'raw', OUTD=process.env.OUTD||'../bodyscan/models'; fs.mkdirSync(OUTD,{recursive:true});
const idx=JSON.parse(fs.readFileSync(SRC+'/packed.json')), raw=fs.readFileSync(SRC+'/packed.bin'); fs.mkdirSync('../bodyscan/models',{recursive:true});
const lo=[-0.36,-0.01,-0.16], ext=1.82, S=65535/ext; let sum=0;
for (const [layer,groups] of Object.entries(idx)) {
  if (layer==='vessel'||layer==='nerve') continue; // written by tree2.py
  const head={lo,ext,groups:{}}, chunks=[]; let off=0;
  const put=b=>{const pad=(4-b.length%4)%4; chunks.push(b,Buffer.alloc(pad)); const o=off; off+=b.length+pad; return o;};
  for (const [g,ss] of Object.entries(groups)) {
    const pos=[],tri=[],names=[],ext2=[]; let base=0; const wide=layer==='muscle'||layer==='skin'||g==='heart'||g==='diaphragm';
    for (const [n,s,vo,vc,to,tc,fo] of ss) {
      const v=new Float32Array(raw.buffer.slice(raw.byteOffset+vo,raw.byteOffset+vo+vc*12)); let t=new Uint32Array(raw.buffer.slice(raw.byteOffset+to,raw.byteOffset+to+tc*12));
      const fl=new Uint32Array(raw.buffer.slice(raw.byteOffset+fo,raw.byteOffset+fo+vc*4)); const [remap,uniq]=E.reorderMesh(t,true,true);
      const q=new Uint16Array(uniq*4); const ao=new Float32Array(raw.buffer.slice(raw.byteOffset+fo+vc*4,raw.byteOffset+fo+vc*8)), ex=new Float32Array(raw.buffer.slice(raw.byteOffset+fo+vc*8,raw.byteOffset+fo+vc*20));
      const q2=new Uint16Array(uniq*4), uv=layer==='skin';
      if(layer==='skin'&&g==='skin'){ // rig: bone indices + weights + muscle region, in the packed vertex order
        const src=fs.readFileSync(SRC+'/rigw.bin'), bi=new Uint8Array(uniq*4), bw=new Uint8Array(uniq*4), rg=new Uint8Array(uniq*4); for(let i=0;i<vc;i++){const r=remap[i]; if(r===0xffffffff)continue; for(let k=0;k<4;k++){bi[4*r+k]=src[12*i+k];bw[4*r+k]=src[12*i+4+k];rg[4*r+k]=src[12*i+8+k];}}
        const H=JSON.parse(fs.readFileSync(SRC+'/rig.json')); const e=[bi,bw,rg].map(a=>Buffer.from(E.encodeGltfBuffer(a,uniq,4,'ATTRIBUTES'))); H.n=uniq; H.len=e.map(x=>x.length); let h=Buffer.from(JSON.stringify(H)); h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]); const l4=Buffer.alloc(4); l4.writeUInt32LE(h.length); const pads=e.flatMap(x=>[x,Buffer.alloc((4-x.length%4)%4)]); fs.writeFileSync(OUTD+'/rig.bin',Buffer.concat([l4,h,...pads])); }
      for(let i=0;i<vc;i++) if(remap[i]!==0xffffffff){ q[4*remap[i]+3]=(fl[i]?32768:0)+Math.round(ao[i]*255)*8; for(let k=0;k<3;k++) q2[4*remap[i]+k]=Math.max(0,Math.min(65535,Math.round(uv?ex[3*i+k]*65535:(ex[3*i+k]-lo[k])*S))); }
      if(wide) for(const x of q2) ext2.push(x); const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
      for(let i=0;i<vc;i++){const r=remap[i]; if(r===0xffffffff)continue; for(let k=0;k<3;k++){const x=v[3*i+k]; q[4*r+k]=Math.round((x-lo[k])*S); mn[k]=Math.min(mn[k],x); mx[k]=Math.max(mx[k],x);}}
      names.push([n,s,tri.length/3,t.length/3,...[0,1,2].map(k=>+((mn[k]+mx[k])/2).toFixed(3)),...[0,1,2].map(k=>+((mx[k]-mn[k])/2).toFixed(3))]);
      for(const x of q)pos.push(x); for(const x of t)tri.push(x+base); base+=uniq;
    }
    const vb=E.encodeGltfBuffer(new Uint8Array(new Uint16Array(pos).buffer),base,8,'ATTRIBUTES');
    const ib=E.encodeGltfBuffer(new Uint8Array(new Uint32Array(tri).buffer),tri.length,4,'TRIANGLES');
    let xo={}; if(wide){const xb=E.encodeGltfBuffer(new Uint8Array(new Uint16Array(ext2).buffer),base,8,'ATTRIBUTES'); xo={xo:put(Buffer.from(xb)),xl:xb.length};}
    head.groups[g]={...xo,v:base,i:tri.length,vo:put(Buffer.from(vb)),vl:vb.length,io:put(Buffer.from(ib)),il:ib.length,s:names};
  }
  const h=Buffer.from(JSON.stringify(head)); const hp=Buffer.concat([h,Buffer.alloc((4-(h.length)%4)%4,32)]); const l=Buffer.alloc(4); l.writeUInt32LE(hp.length);
  const all=Buffer.concat([l,hp,...chunks]); fs.writeFileSync(`${OUTD}/${layer}.bin`,all); sum+=all.length; console.log(layer,(all.length/1e3|0)+'KB');
}
console.log('total',(sum/1e6).toFixed(2)+'MB');
