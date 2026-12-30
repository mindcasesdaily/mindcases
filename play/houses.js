/* Mind Cases – 3D colony houses.
   Houses: Kenney "City Kit (Suburban)" (CC0, kenney.nl). 16 house types, each one merged into a single
   mesh so the colony can draw every house of a type in one go. The kit's 4 colour schemes (white/green,
   orange/blue and two more) sit in one small texture and each house picks one, so neighbours differ.
   Loaded from GitHub, not inside the app. If anything fails, the old houses simply stay. */
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

const BASE=(/^(localhost|127\.)/.test(location.hostname)&&location.port!=='')?'./models/house/':'https://mindcasesdaily.github.io/mindcases/play/models/house/';
export const TYPES=['a','c','e','f','g','h','i','j','k','l','o','p','q','r','s','u'];
export const TALL=['c','e','f','j','k','l','o','r','s','u'];   // two storeys
const PALS=['colormap.png','variation-a.png','variation-b.png','variation-c.png'];

function img(u){return new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;i.src=BASE+u})}
function glb(u){return new Promise((ok,no)=>new GLTFLoader().load(BASE+u,ok,undefined,no))}

/* returns {geo:{type:{g,w,d,h}}, mat} or null */
export async function loadHouses(){
  try{
    const [pals,scenes]=await Promise.all([Promise.all(PALS.map(img)),Promise.all(TYPES.map(k=>glb(k+'.glb').then(g=>[k,g.scene]).catch(()=>[k,null])))]);
    /* the four colour schemes side by side in one 2x2 texture */
    const W=pals[0].width,H=pals[0].height,cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const cx=cv.getContext('2d');
    pals.forEach((p,i)=>cx.drawImage(p,(i%2)*W,Math.floor(i/2)*H,W,H));
    const tex=new THREE.CanvasTexture(cv);tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.82,metalness:0});
    mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 pal;').replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv=vMapUv*.5+pal*.5;\n#endif')};
    mat.customProgramCacheKey=()=>'mchouse1';
    const geo={};let n=0;
    for(const [k,s] of scenes){if(!s)continue;s.updateMatrixWorld(true);const parts=[];
      s.traverse(o=>{if(o.isMesh&&o.geometry){const g=o.geometry.clone();
        for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);
        for(const a of ['position','normal','uv']){const at=g.getAttribute(a);if(at&&(at.normalized||!(at.array instanceof Float32Array))){const f=new Float32Array(at.count*at.itemSize);for(let i=0;i<at.count;i++)for(let j=0;j<at.itemSize;j++)f[i*at.itemSize+j]=at.getComponent(i,j);g.setAttribute(a,new THREE.BufferAttribute(f,at.itemSize))}}
        g.applyMatrix4(o.matrixWorld);
        /* KHR_texture_transform on the source map: bake it into the uvs */
        const m=o.material&&o.material.map;if(m&&g.attributes.uv){m.updateMatrix();const uv=g.attributes.uv,v=new THREE.Vector2();for(let i=0;i<uv.count;i++){v.fromBufferAttribute(uv,i).applyMatrix3(m.matrix);uv.setXY(i,v.x,v.y)}}
        parts.push(g.index?g.toNonIndexed():g)}});
      if(!parts.length)continue;
      let tot=0;for(const p of parts)tot+=p.attributes.position.count;const G=new THREE.BufferGeometry();
      for(const a of ['position','normal','uv']){const sz=a==='uv'?2:3,f=new Float32Array(tot*sz);let o=0;for(const p of parts){const at=p.getAttribute(a);if(at)f.set(at.array.subarray(0,at.count*sz),o);o+=p.attributes.position.count*sz}G.setAttribute(a,new THREE.BufferAttribute(f,sz))}
      G.computeBoundingBox();const b=G.boundingBox;G.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);G.computeBoundingBox();G.computeBoundingSphere();
      const bb=G.boundingBox;geo[k]={g:G,w:bb.max.x-bb.min.x,d:bb.max.z-bb.min.z,h:bb.max.y-bb.min.y};n++}
    if(n<4)return null;
    return {geo,mat};
  }catch(e){console.warn('houses',e);return null}
}
