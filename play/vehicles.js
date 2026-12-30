/* Mind Cases – 3D vehicle models.
   Cars, ambulance, fire engine, race car: Kenney "Car Kit" (CC0, kenney.nl).
   Motorbike: "Motorcycle, Suzuki SV650" by Paul Spooner; scooter: "Vespa" by Jasmine Roberts
   (both CC-BY 3.0, via poly.pizza). Shrunk to ~1 MB in all and loaded from GitHub, not inside the app.
   The city keeps its old vehicle as the controller (position, turning, lights, siren); this file only
   swaps what it looks like. If anything fails, the old look simply stays. */
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

const BASE=(/^(localhost|127\.)/.test(location.hostname)&&location.port!=='')?'./models/veh/':'https://mindcasesdaily.github.io/mindcases/play/models/veh/';
export const VK={ready:false,failed:false};
const FILES=['race','ambulance','firetruck','police','taxi','sedan','suv','suv-luxury','hatchback-sports','van','motorbike','scooter'];
/* which way each model's nose points after the long side is laid along x (1 = +x, -1 = -x) */
const NOSE={race:1,ambulance:1,firetruck:1,police:1,taxi:1,sedan:1,suv:1,'suv-luxury':1,'hatchback-sports':1,van:1,motorbike:1,scooter:1};
const TPL={};

function load(u){return new Promise((ok,no)=>new GLTFLoader().load(BASE+u,ok,undefined,no))}

export async function loadVehicles(){
  try{
    const got=await Promise.all(FILES.map(f=>load(f+'.glb').then(g=>[f,g.scene]).catch(()=>[f,null])));
    for(const [f,s] of got){if(!s)continue;
      s.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;const m=o.material;if(m&&m.isMeshStandardMaterial){m.roughness=Math.min(m.roughness,.55);m.metalness=Math.max(m.metalness||0,.15);m.envMapIntensity=.8}}});
      /* lay the long side along x, nose to +x, wheels on the ground, centred */
      const w=new THREE.Group();w.add(s);let b=new THREE.Box3().setFromObject(w);const sz=b.getSize(new THREE.Vector3());
      if(sz.z>sz.x)s.rotation.y=Math.PI/2*(NOSE[f]||1);else if((NOSE[f]||1)<0)s.rotation.y=Math.PI;
      w.updateMatrixWorld(true);b=new THREE.Box3().setFromObject(w);const c=b.getCenter(new THREE.Vector3());s.position.x-=c.x;s.position.z-=c.z;s.position.y-=b.min.y;
      w.updateMatrixWorld(true);b=new THREE.Box3().setFromObject(w);
      TPL[f]={g:w,len:b.max.x-b.min.x,h:b.max.y-b.min.y}}
    VK.ready=Object.keys(TPL).length>0;VK.failed=!VK.ready;
  }catch(e){VK.failed=true}
  return VK.ready}

export const has=k=>!!TPL[k];

/* a copy of model k, nose to +x, length len (in city units). Wheels listed for spinning. */
export function makeVehicle(k,len){const t=TPL[k];if(!t)return null;
  const g=t.g.clone(true),s=len/t.len;g.scale.setScalar(s);
  const wheels=[];g.traverse(o=>{if(/wheel/i.test(o.name||''))wheels.push(o)});
  g.userData.kit=k;g.userData.wheels=wheels;g.userData.h=t.h*s;return g}
