import * as T from 'three'
import {rand,tau} from './util'
import sand from '../assets/sand_03_diff.jpg'
import normals from '../assets/sand_03_nor_gl.jpg'
import litter from '../assets/forrest_ground_01_diff.jpg'
import grass from '../assets/aerial_grass_rock_diff.jpg'

function texture(url,n){
 const map=new T.TextureLoader().load(url)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(n,n)
 map.anisotropy=4
 return map
}
export function groundMaterial(desert,forest,ice,dunes){
 if(ice)return new T.MeshStandardMaterial({vertexColors:true})
 const repeat=dunes?45:desert?41:forest?36:21
 const map=texture(desert?sand:forest?litter:grass,repeat)
 const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.94})
 if(desert){
   mat.normalMap=texture(normals,repeat)
   mat.normalScale.setScalar(dunes?.29:.43)
 }else{
   mat.bumpMap=map;mat.bumpScale=.043
 }
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec2 q=vMapUv;
    vec3 ground=texture2D(map,q).rgb;
    vec3 broad=texture2D(map,mat2(.38,.15,-.15,.38)*q).rgb;
    vec3 fleck=texture2D(map,q*4.8+broad.xy*.28).rgb;
    float tone=dot(ground,vec3(.23,.62,.15));
    diffuseColor.rgb*=mix(ground,vec3(tone),.55)*${desert?'2.48':forest?'1.82':'2.28'}*(.58+.81*broad.g+.36*fleck.r);
    ${dunes?`
    float streak=sin(q.x*83.+q.y*21.+ground.r*8.+broad.g*26.);
    diffuseColor.rgb*=(.72+.76*broad.r)*(1.+.041*streak*(1.-smoothstep(2.,8.,length(vViewPosition))));
    `:desert?`
    float phase=118.*q.x+9.*sin(6.*q.y+q.x*2.)+9.*broad.g+5.*ground.g;
    float ripple=sin(phase)+.29*sin(phase*2.1);
    diffuseColor.rgb*=1.+.081*ripple*(1.-smoothstep(4.,17.,length(vViewPosition)))*(1.-smoothstep(.7,3.2,fwidth(phase)));
    `:''}
   `)
 }
 mat.customProgramCacheKey=()=>dunes?'dromedary-sand':desert?'dune':forest?'forest':'meadow'
 return mat
}
export function stone(){
 const geo=new T.IcosahedronGeometry(1,3),p=geo.attributes.position
 const colors=[]
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const n=1+.12*Math.sin(7*x+y*6)*Math.cos(4*z-y)+.048*Math.sin(19*y+13*z)
  const b=.58+.35*y+.32*n
  p.setXYZ(i,n*x,n*y+.136*Math.sin(z*3),n*z)
  colors.push(b*.94,b,b*1.04)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
// Instanced tufts and branchlets. Each leaf has a fold, a tapered tip,
// and a darker base. The same geometry works for distant canopies.
export function spray(kind){
 const vertices=[],colors=[],indices=[]
 const pine=kind==='pine',reed=kind==='grass',bamboo=kind==='bamboo'
 const count=pine?55:reed?5:bamboo?9:29
 for(let j=0;j<count;j++){
  const a=2.4*j+rand()*.4,c=Math.cos(a),s=Math.sin(a)
  let x=0,z=0,y=0,r=.2,h=1,w=.1
  if(reed){
   y=-.54;r=2.4+rand()*5;h=.65+rand()*.58;w=.42+rand()*.32
  }else if(pine){
   y=.42-j/count*.78;r=(.3+j/count*.89)*(.72+.42*rand());h=-.25*rand()-.07;w=.134+j/count*.11
  }else if(bamboo){
   x=-.74+1.48*j/count;h=rand()*2-1;r=.82;w=.18
  }else{
   const f=(rand()-.5)*1.88
   y=f;r=Math.sqrt(1-f*f)*(.74+rand()*.42);h=.18+rand()*.44;w=.25+rand()*.26
  }
  const base=vertices.length/3,brightness=.69+.46*rand()
  for(let k=0;k<3;k++){
   const u=k/2
   for(const side of [-1,1]){
    const across=side*w*(k===2?.018:k===1?1:reed?.8:.38)
    const out=r*(reed?u*u:u)
    vertices.push(x+out*c-across*s,y+h*u+(k===1?.087:0),z+out*s+across*c)
    const b=brightness*(.42+u*.72)
    colors.push(b*(reed?.98:.91),b,b*.82)
   }
   if(k){
    const i=base+2*k
    indices.push(i-2,i,i-1,i,i+1,i-1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}
