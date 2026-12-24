// Reference-based axial silhouettes. X increases nose -> tail, Y is ground height.
// Independent physical stations give each species its own cranial and body proportions.
import * as T from 'three'
import {group,mesh,ball,V,pi,tau,clamp} from './util'
import {sculpt} from './sculpt'
import {coat,profile,ease,noise,bell} from './dromedary-coat'
import {patch,mix,line} from './marine-shapes'

const forms={
20:{rows:[[-1.57,1.10,1.00,.048,.50],[-1.44,1.143,.967,.079,.5],[-1.28,1.24,.96,.127,.53],[-1.16,1.34,.955,.183,.52],[-1.00,1.32,.84,.190,.53],[-.81,1.21,.61,.226,.52],[-.62,1.13,.49,.264,.51],[-.28,1.115,.55,.257,.49],[.16,1.11,.64,.221,.50],[.53,1.12,.57,.225,.52],[.74,1.06,.64,.170,.52],[.89,.93,.83,.073,.5]],ear:[-1.037,1.265,.13,.27,.128],eye:[-1.271,1.17,.136,.032],nose:[-1.558,1.064,.056,.034],hips:[-.65,.54],z:.18,leg:.09,pace:.9,tail:[[.81,.91,0,.12],[1.08,.85,0,.16],[1.35,.72,0,.20],[1.65,.62,0,.19],[1.92,.60,0,.13],[2.12,.65,0,.006]],aim:1.04,size:4.65},
54:{rows:[[-1.62,1.39,1.24,.078,.48],[-1.47,1.43,1.20,.11,.5],[-1.26,1.52,1.16,.168,.52],[-1.12,1.64,1.15,.216,.48],[-.94,1.62,1.04,.232,.48],[-.76,1.51,.76,.276,.51],[-.56,1.46,.62,.295,.48],[-.22,1.43,.71,.28,.48],[.16,1.37,.82,.23,.51],[.51,1.35,.73,.255,.53],[.78,1.28,.8,.19,.52],[.95,1.14,1.04,.066,.5]],ear:[-1.025,1.55,.155,.225,.118],eye:[-1.291,1.448,.178,.036],nose:[-1.608,1.321,.081,.047],hips:[-.60,.62],z:.205,leg:.112,pace:.65,tail:[[.89,1.12,0,.11],[1.13,.98,0,.127],[1.34,.71,0,.145],[1.53,.48,0,.12],[1.70,.33,0,.045],[1.77,.31,0,.006]],aim:1.27,size:4.8},
55:{rows:[[-1.32,.98,.88,.05,.5],[-1.23,1.03,.85,.081,.52],[-1.1,1.145,.82,.145,.53],[-.93,1.202,.75,.203,.52],[-.75,1.167,.61,.243,.52],[-.54,1.15,.39,.305,.49],[-.23,1.12,.36,.327,.49],[.15,1.10,.46,.304,.51],[.5,1.09,.41,.29,.52],[.77,.99,.5,.214,.51],[.9,.85,.72,.078,.5]],ear:[-.94,1.14,.15,.14,.103],eye:[-1.128,1.03,.14,.027],nose:[-1.308,.932,.051,.030],hips:[-.56,.55],z:.225,leg:.11,pace:.60,tail:[[.81,.87,0,.135],[1.06,.75,0,.19],[1.34,.49,0,.23],[1.62,.43,0,.19],[1.85,.48,0,.118],[1.98,.55,0,.005]],aim:.95,size:4.5},
56:{rows:[[-1.37,.935,.855,.043,.5],[-1.28,.99,.826,.068,.5],[-1.15,1.10,.803,.122,.5],[-1.02,1.17,.78,.155,.52],[-.86,1.13,.69,.166,.5],[-.64,1.01,.49,.193,.53],[-.38,.97,.48,.202,.50],[.08,.955,.56,.183,.49],[.42,.97,.52,.191,.52],[.66,.91,.58,.141,.52],[.77,.79,.73,.05,.5]],ear:[-1.02,1.07,.116,.46,.167],eye:[-1.153,1.005,.115,.03],nose:[-1.36,.895,.045,.031],hips:[-.52,.47],z:.144,leg:.069,pace:.78,tail:[[.72,.80,0,.082],[.96,.71,0,.112],[1.19,.55,0,.125],[1.45,.54,0,.105],[1.65,.62,0,.054],[1.73,.65,0,.004]],aim:.91,size:4.35},
62:{rows:[[-1.95,.62,.54,.041,.51],[-1.8,.70,.58,.06,.48],[-1.62,.81,.655,.077,.47],[-1.43,.94,.73,.106,.49],[-1.24,1.09,.77,.167,.51],[-1.02,1.15,.70,.2,.52],[-.79,1.31,.52,.23,.53],[-.56,1.37,.43,.293,.52],[-.19,1.30,.48,.318,.49],[.26,1.24,.58,.28,.52],[.55,1.25,.58,.278,.52],[.76,1.19,.67,.2,.52],[.91,.98,.88,.069,.5]],ear:[-1.13,1.06,.143,.095,.066],eye:[-1.34,.961,.137,.023],nose:[-1.936,.578,.046,.026],hips:[-.65,.57],z:.214,leg:.12,pace:.46,tail:[[.82,1.02,0,.134],[1.06,1.02,0,.235],[1.28,.82,0,.34],[1.52,.58,0,.345],[1.79,.4,0,.29],[2.00,.27,0,.18],[2.18,.23,0,.01]],aim:1.03,size:5.3},
63:{rows:[[-1.49,.865,.795,.083,.52],[-1.45,1.02,.80,.105,.48],[-1.36,1.18,.835,.132,.5],[-1.20,1.32,.86,.178,.5],[-1.04,1.44,.89,.202,.52],[-.83,1.49,.64,.258,.54],[-.57,1.55,.45,.34,.53],[-.20,1.61,.41,.40,.53],[.19,1.61,.42,.399,.53],[.56,1.55,.49,.36,.52],[.85,1.40,.57,.247,.52],[.99,1.15,.86,.077,.51]],ear:[-1.02,1.35,.16,.177,.093],eye:[-1.235,1.232,.168,.026],nose:[-1.463,.82,.081,.037],hips:[-.53,.65],z:.27,leg:.116,pace:.42,tail:[[.94,1.16,0,.04],[1.04,1.08,0,.032],[1.07,.99,0,.015],[1.08,.975,0,.002]],aim:1.22,size:4.8},
}

function pigment(id,x,y,z,tail=false){
 const az=Math.abs(z),n=noise(x*13+z*4,y*17)+.45*noise(57*x+9*z,y*68)
 let c
 if(id===20){
  c=mix(0xb04f22,0xe79e42,.53+.44*n)
  c.lerp(new T.Color(0xffe5bd),Math.max(.91*(1-ease(.81,1.04,y))*ease(-1.54,-1.17,x)*(1-ease(-.73,-.4,x)),.80*(1-ease(1.02,1.10,y))*(1-ease(-1.18,-.98,x)),.46*(1-ease(.43,.63,y))))
  c.lerp(new T.Color(0x302d27),.96*(1-ease(.31,.48,y)))
  if(tail)c.lerp(new T.Color(0xeee2cc),ease(1.63,1.95,x))
 }else if(id===54){
  const top=ease(.78,1.27,y),saddle=top*ease(-1.0,-.55,x)*(1-ease(.68,.91,x))
  c=mix(0x665447,0xa38d72,.41+.34*n)
  c.lerp(new T.Color(0x292728),.98*saddle+.32*top*(1-ease(-1.25,-1.03,x)))
  c.lerp(new T.Color(0xd7ccb2),.74*(1-ease(.93,1.16,y))*ease(-1.62,-1.27,x)*(1-ease(-.7,-.24,x)))
  if(tail)c.lerp(new T.Color(0x41392f),ease(1.42,1.75,x))
 }else if(id===55)c=mix(0xddd9cf,0xf5efe2,.72+.29*n+.14*ease(.63,1.1,y))
 else if(id===56){
  c=mix(0xc69454,0xeed6a7,.63+.31*n)
  c.lerp(new T.Color(0xffedcf),.8*(1-ease(.63,.89,y))+.21*bell(x+1.21,.22))
  if(tail)c.lerp(new T.Color(0x473829),ease(1.46,1.7,x))
 }else if(id===62){
  c=mix(0x51483b,0x9b8c74,.43+.31*n)
  const stripe=y-(.61+.58*(x+.69))
  const mask=ease(-1.12,-.83,x)*(1-ease(.47,.85,x))
  c.lerp(new T.Color(0xd5cabb),mask*bell(stripe-.10,.29)*.95)
  c.lerp(new T.Color(0x211f1d),Math.max(mask*bell(stripe+.05,.187)*.99,(1-ease(-1.38,-1.08,x))*.74,(1-ease(.29,.40,y))*.82))
  c.lerp(new T.Color(0xeee3d1),bell(x+.65,.18)*bell(y-.38,.25)*.68)
  if(tail)c=mix(0x332e29,0x726452,.37+.46*n)
 }else{
  const w=ease(-.37,-.27,x)*(1-ease(.76,.86,x))*ease(.43,.58,y)
  c=mix(0x27282d,0x9f9b95,w).lerp(new T.Color(0xe7e4dc),w*.44)
 }
 return c.multiplyScalar(1+.09*n)
}
function furTail(parent,id,rows){
 const centre=new T.CatmullRomCurve3(rows.map(r=>V(r[0],r[1],r[2]))),r=profile(rows.map((p,i)=>[i/(rows.length-1),p[3]]))
 const shape=patch(parent,96,40,(u,v)=>{
  const a=tau*v,p=centre.getPoint(u),d=centre.getTangent(u),radius=r(u)[1],n=noise(u*47,Math.cos(a)*16+Math.sin(a)*23)
  const ry=radius*(id===62?1.24:1)*(1+.06*n),rz=radius*(id===62?.59:1)
  const x=p.x-d.y*ry*Math.sin(a),y=p.y+d.x*ry*Math.sin(a),z=p.z+rz*Math.cos(a)
  return [x,y,z,pigment(id,x,y,z,true)]},true,{roughness:.95})
 const geo=shape.geometry;parent.remove(shape);shape.material.dispose()
 coat(parent,geo,(x,y,z)=>pigment(id,x,y,z,true),false,(x,y,z)=>id===63?.001:id===62?.19:id===55?.068:id===20?.065:.038)
}
function ear(parent,id,ex,ey,ez,L,W,s){
 const g=group(parent,ex,ey,s*ez),round=id===55||id===62||id===63
 const outline=(u)=>Math.sin(pi*(.08+.92*u))**(round?.48:.77)
 for(const back of [false,true]){
  patch(g,48,32,(u,v)=>{
   const q=2*v-1,w=W*outline(u),y=L*u,
     z=s*(q*w+.065*u+(id===56?.09:.014)*u*u),x=.023+(.056+(id===56?.043:0))*u*u+(back?.027:-.028)*(1-q*q)*Math.sin(pi*u)
   let c=pigment(id,ex+x,ey+y,z+ez)
   if(!back){const rim=ease(.74,.94,Math.abs(q))+.42*ease(.82,.99,u)
     c=mix(id===63?0x3a3031:id===56?0xb48775:0x755c4e,id===55?0xf3eee6:id===63?0xeee3ce:0xc9af89,clamp(rim,0,1))}
   return [x,y,z,c]},false,{roughness:.91})
 }
 return g
}
function faceDetails(g,id,d){
 const [ex,ey,ez,r]=d.eye,[nx,ny,nw,nh]=d.nose, ears=[]
 for(const s of [-1,1]){
  // Small corneal bulge set into a tapered almond aperture, not stacked balls.
  const socket=group(g,ex,ey,s*ez);socket.rotation.y=-s*.55
  patch(socket,22,32,(u,v)=>{const a=tau*v,rr=u,
     x=Math.cos(a)*r*1.18*rr,y=Math.sin(a)*r*.67*rr,z=s*r*.29*(1-rr*rr)
     const c=mix(id===55?0x635e50:id===54?0x99703c:0x764629,0x171714,1-ease(.42,.58,rr));c.lerp(new T.Color(0x24201c),ease(.81,1,rr))
     return [x,y,z,c]},true,{roughness:.24})
  line(g,0x4b3a2c,[[ex-r*.92,ey+.008,s*(ez+.001),.002],[ex,ey+r*.6,s*(ez+.011),.004],[ex+r*1.16,ey+.004,s*ez,.001]],20)
  ears.push(ear(g,id,...d.ear,s))
 }
 if(id!==63){
  patch(g,30,30,(u,v)=>{const a=tau*v,r=Math.sin(pi*u),x=nx-.023*Math.sin(pi*u),y=ny+nh*Math.cos(pi*u),z=nw*r*Math.cos(a)
     return [x+.023*(1-Math.abs(Math.sin(a)))*r,y,z,mix(0x25231f,0x45423b,.36+.38*noise(u*35,v*30))]},true,{roughness:.68})
 }else for(const s of [-1,1]){
  patch(g,16,24,(u,v)=>{const a=tau*v,r=u;return [nx-.008+.012*r*r,ny+.037*r*Math.sin(a),s*.051+.019*r*Math.cos(a),new T.Color(0x211f21)]},true,{roughness:.85})
 }
 if(id!==62&&id!==63) for(const s of [-1,1]){
  const d0=id===54?.29:id===56?.18:.23
  line(g,0x3d342e,[[nx+.006,ny-nh*.86,s*nw*.5,.002],[nx+.102,ny-nh*1.37,s*(nw+.019),.004],[nx+d0,ny-nh*1.45,s*(nw+.045),.0018]],30)
  const mat=new T.LineBasicMaterial({color:id===55?0xa4a09a:0x676359,transparent:true,opacity:.54})
  const p=[]
  for(let j=0;j<7;j++){const y=ny-.017-j*.008,x=nx+.11+.014*(j%3);p.push(x,y,s*(nw+.028),x+.08+j*.006,y-.023,s*(nw+.12+j*.009))}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));g.add(new T.LineSegments(geo,mat))
 }
 return ears
}
export function smallWalker(parent,id,ground){
 const d=forms[id], body=group(parent), nose=d.nose[0],height=d.rows[5][1], maxY=Math.max(...d.rows.map(r=>r[1]))+.09
 const section=profile(d.rows),src=sculpt([nose-.2,-.15,-.68],[1.2,maxY+.12,.68],.019)
 src.loft(d.rows[0][0],d.rows.at(-1)[0],section)
 const legs=[]
 for(const front of [true,false])for(const sign of [-1,1]){
  const x=d.hips[front?0:1],z=sign*d.z, shoulder=section(x),L=shoulder[2]+.18,w=d.leg
  const y0=L-.01, mid=L*.51, hock=L*.21, paw=id===62&&front?.125:id===63?.11:.075
  src.mass(x,y0,z,w*(front?1.65:2.02),Math.max(.15,L*.42),w*1.08,front?-.14:.35,.075)
  src.mass(x+(front?.037:-.06),mid,z,w*(front?1.07:1.29),L*.32,w*.83,front?.08:.32,.035)
  src.mass(x+(front?.014:.066),hock,z,w*.60,L*.27,w*.60,front?-.016:-.29,.026)
  src.mass(x-.036,paw*.68,z,w*1.03,paw*.69,w*.78,0,.023)
  for(let j=-1;j<=1;j++){
   const toeZ=z+j*w*.43
   src.mass(x-.10,paw*.58,toeZ,w*.47,paw*.48,w*.27,0,.016)
  }
  legs.push({x,z,front,sign,L,paw})
 }
 const geo=src.surface(),pos=geo.attributes.position,rest=pos.array.slice()
 const follow=coat(body,geo,(x,y,z)=>pigment(id,x,y,z),false,(x,y,z)=> id===63?.001:(id===55?.053:id===54?.025:id===62?.055:id===20?.025:.013)*ease(.25,.75,y)*(1-.61*(1-ease(nose+.14,nose+.34,x))))
 const head=group(body),ears=faceDetails(head,id,d),tail=group(body)
 furTail(tail,id,d.tail)
 const tongue=id===62?line(head,0xa67b68,[[-1.939,.562,0,.012],[-2.02,.545,0,.008],[-2.14,.51,0,.002]],18):null
 const focus=V(), pivot=V(d.rows[4][0]+.20,d.rows[4][1]-.28,0)
 let dist=0
 const headDelta=V()
 const radius=5.1
 let activity=0
 return {focus,yaw:-.63,size:d.size,aim:d.aim,lead:0,update(t,dt){
  const c=t%11,resting=ease(2.2,3.77,c)*(1-ease(7.62,9.04,c)),act=ease(3.71,5.36,c)*(1-ease(6.31,7.68,c))
  const walk=1-resting;dist+=dt*d.pace*walk
  const a=dist/radius,x=-radius*Math.sin(a),z=radius*(1-Math.cos(a)),base=ground(x,z)
  parent.position.set(x,base,z);parent.rotation.y=a
  const stride=id===54?.94:id===63?.7:id===62?.72:.59,step=dist/stride, bob=.021*Math.cos(step*2*tau)*walk
  const dip=(id===62?.16:id===63?.19:.31)*act
  if(tongue)tongue.visible=act>.75&&Math.sin(t*5.1)>.35
  const turn=.045*Math.sin(t*.8)+.065*resting*Math.sin(t*1.27)
  const quat=new T.Quaternion().setFromEuler(new T.Euler(0,turn,dip))
  head.quaternion.copy(quat)
  head.position.copy(pivot).sub(pivot.clone().applyQuaternion(quat))
  head.position.y+=bob
  const offsets=legs.map(l=>{
   const q=(step+(l.front?.22:0)+(l.sign>0?.5:0))%1,u=clamp((q-.63)/.37,0,1)
   const dx=stride*(q-.315-u*u*(3-2*u))*walk
   const fx=l.x+dx,fz=l.z,fy=ground(x+fx*Math.cos(a)+fz*Math.sin(a),z+fz*Math.cos(a)-fx*Math.sin(a))-base
   return [dx,fy+.107*Math.sin(pi*u)*walk,.04*Math.sin(pi*u)*walk]
  })
  for(let i=0;i<pos.count;i++){
    const k=3*i,px=rest[k],py=rest[k+1],pz=rest[k+2]
    let xx=px,yy=py+bob,zz=pz
    const wHead=1-ease(pivot.x-.13,pivot.x+.21,px)
    if(wHead>.001){
      headDelta.set(px,py,pz).sub(pivot).applyQuaternion(quat).add(pivot)
      xx+=(headDelta.x-px)*wHead;yy+=(headDelta.y-py)*wHead;zz+=(headDelta.z-pz)*wHead
    }
    for(let j=0;j<4;j++){
     const l=legs[j],o=offsets[j],w=(1-ease(l.L*.42,l.L+.16,py))*(1-ease(.23,.54,Math.abs(px-l.x)))*ease(.025,.105,l.sign*pz)
     if(w>.001){xx+=w*o[0];yy+=w*(o[1]-bob);xx+=w*o[2]*bell(py-l.L*.52,l.L*.2)}
    }
    pos.setXYZ(i,xx,yy,zz)
  }
  pos.needsUpdate=true;geo.computeVertexNormals();follow()
  const root=d.tail[0],yaw=.095*Math.sin(2.2*t)+.13*Math.sin(step*tau)*walk
  tail.rotation.y=yaw;tail.position.set(root[0]*(1-Math.cos(yaw)),bob,root[0]*Math.sin(yaw))
  for(let j=0;j<ears.length;j++)ears[j].rotation.y=(j?1:-1)*.07*Math.sin(t*2.1+j)
  focus.set(d.eye[0]+.02,d.eye[1],0).applyQuaternion(quat).add(head.position)
 }}
}
