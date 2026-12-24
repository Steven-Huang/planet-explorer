// Photo-led heads and appendages for large herbivores. All coordinates are
// local to the original animated head and tail joints.
import * as T from 'three'
import {patch,mix} from './marine-shapes'
import {profile,bell,ease,noise} from './dromedary-coat'
import { stroke } from './habitat-shapes'
import { group,pi,tau } from './util'
import { portrait } from './field-marks'

export const grazers=[24,25,26,33,34,38,39,43,44,50,51,52,57,59,61]
const cream=new T.Color(0xebd6b8),dark=new T.Color(0x312924)
const faceData={
 // [bridge thickness, lower jaw, nose height, nose breadth, cheek depth, forehead width]
 24:[.62,.66,-.21,.53,.82,.87],26:[.77,.95,-.27,.62,.96,.93],
 33:[.53,.54,-.23,.49,.73,.78],34:[.83,.88,-.26,.76,1.09,1.17],
 39:[.61,.65,-.21,.48,.81,.79],43:[.95,.97,-.20,.87,1.03,1.10],
 44:[.77,.82,-.22,.65,.88,.90],50:[.92,1.12,-.20,.91,1.06,1.12],
 51:[.98,1.06,-.28,.83,.92,.85],52:[.65,.62,-.18,.51,.72,.86],
 57:[.96,1.08,-.36,1.15,1.13,1.10],59:[.62,.64,-.18,.50,.78,.79],
 61:[.78,.80,-.23,.63,.95,.92],
}
export function grazerHead(p,s,base,h,snout){
 const [bridge,jaw,nose,breadth,cheek,brow]=faceData[s]
 const end=h*.56+snout*1.02
 const rows=[[-end-.041,h*nose+.001,h*nose-.001,.002],[-end-.025,h*(nose+.15),h*(nose-.17),h*breadth*.48],
 [-end+.024,h*(nose+.29+(s===57?.22:0)),h*(nose-.31),h*breadth*.78],
 [-end+.13,h*(nose+.47*bridge+(s===43?.25:0)), -h*.59*jaw,h*breadth*.77],
 [-end*.57,h*(.18+.44*bridge),-h*.77*jaw,h*.71*cheek],
 [-h*.57,h*(.89+.12*bridge),-h*.78*jaw,h*.88*cheek],
 [-h*.18,h*.95,-h*.83,h*.96*brow],[h*.35,h*.85,-h*.63,h*.82*brow],[h*.7,.015,.012,.003]]
 // Distinct species profiles, separated further than a common scaled rig.
 // Giraffe's narrow long nasal bridge tilts down to soft prehensile lips;
 // horse/kiang jaw is deeper and flatter; takin's convex Roman nose has
 // pronounced high bridge, while moose's bulbous, downturned nose is long.
 if(s===24){rows[2][1]+=.032;rows[3][1]+=.048;rows[4][1]+=.058;rows[4][2]+=.034;rows[5][2]-=.020}
 if(s===26||s===44){rows[3][1]+=.045;rows[4][1]+=.054;rows[3][2]-=.031;rows[4][2]-=.039}
 if(s===33||s===59){rows[2][3]*=.82;rows[3][3]*=.86;rows[4][2]+=.023;rows[5][1]+=.022}
 if(s===39){rows[3][3]*=.86;rows[4][1]+=.025;rows[4][2]+=.028;rows[6][3]*=.94}
 if(s===34){rows[3][1]+=.026;rows[4][2]-=.018;rows[6][1]+=.028}
 if(s===43){rows[2][1]+=.05;rows[3][1]+=.085;rows[4][1]+=.095;rows[5][1]+=.043;rows[4][3]*=1.05}
 if(s===50){rows[5][1]+=.09;rows[6][1]+=.112;rows[6][3]*=1.13;rows[5][3]*=1.08}
 if(s===51){rows[1][1]+=.018;rows[2][2]-=.04;rows[3][1]+=.064;rows[4][1]+=.045;rows[3][3]*=1.08}
 if(s===52){rows[2][3]*=.85;rows[3][3]*=.84;rows[4][2]+=.022}
 if(s===57){rows[2][3]*=1.18;rows[3][3]*=1.06;rows[4][1]+=.049;rows[4][2]-=.031}
 if(s===61){rows[3][1]+=.020;rows[4][3]*=.93;rows[5][3]*=1.04}
 // Space out near-duplicate stations in short heads.
 rows.sort((a,b)=>a[0]-b[0]);const sec=profile(rows)
 const coat=(x,y,z,hv)=>{
   const c=portrait(new T.Color(base),s,x,y,z,h)
   const noseSpan=1-ease(-end+.024,-end+.145,x)
   const nostril=bell(x+end-.037,.043)*bell(y-h*(nose+.07),h*.105)*bell(z-h*breadth*.59,h*.24)
   const lip=bell(y-h*(nose-.22),.010)*bell(x+end-.066,.083)
   if(s===24){
     // Muted irregular polygon patches concentrated around the cheek and
     // brow, fading on the tawny nasal bridge as on the real animal.
     let a=10*(x+.026*noise(34*x,31*y)),b=11*(y+.025*noise(21*x,37*y))+.23*z
     let nearest=9,next=9
     for(let i=Math.floor(a)-1;i<=Math.floor(a)+1;i++)for(let j=Math.floor(b)-1;j<=Math.floor(b)+1;j++){
       const d=(a-i-.5-.49*noise(i,j))**2+(b-j-.5-.49*noise(j+13,i))**2
       if(d<nearest){next=nearest;nearest=d}else next=Math.min(next,d)
     }
     c.set(0xc8a66f).lerp(new T.Color(0x785235),.83*ease(.039,.16,next-nearest)*ease(-end+.18,-end+.36,x))
     c.lerp(cream,.22*bell(y-.075,.058))
   }
   if(s===26){
     const u=-x/end,v=y/h,w=z/h
     const phase=39*x-23*y+4.3*Math.sin((v+.26)*2.7)*(1-.31*u)+2.2*w*(1-u)
     const stripe=Math.sin(phase+.67*Math.sin(7*u+5*v))
     c.set(0xe7dfcd).lerp(dark,ease(-.05,.38,stripe))
     c.lerp(dark,ease(.77,.98,u)*.94)
   }
   if(s===44)c.lerp(cream,.80*ease(-.03,.16,-x/end-.63))
   if(s===51)c.lerp(new T.Color(0x44352c),.52*noseSpan)
   if(s===57)c.lerp(new T.Color(0x6b645b),.39*noseSpan)
   if([33,39,59,61].includes(s))c.lerp(cream,.57*bell(y+h*.41,h*.36))
   if([33,59].includes(s)){
     const u=-x/end,b=y/h,a=z/h,v=.25-.47*u
     // Paired dark stripe joining the eye to the muzzle. The forehead
     // stays pale and the jaw has a separate dark patch on male chiru.
     const darkStripe=bell(b-v,.28)*ease(.14,.40,u)*(1-ease(.97,1.06,u))*ease(.39,.66,a)
     const muzzleMask=ease(.6,.92,u)*(.55+.45*ease(-.52,-.08,b))
     c.lerp(dark,Math.max(darkStripe*(s===59?.96:.74),muzzleMask*.89))
   }
   if(s===39)c.lerp(new T.Color(0x654a3a),.58*bell(y/h-.20,.27)*ease(.40,.72,-x/end))
   if(s===61)c.lerp(new T.Color(0x44392d),.58*ease(.20,.64,-x/end)*ease(-.35,.22,y/h))
   if(s===43)c.lerp(new T.Color(0x593f2f),.54*ease(.25,.71,-x/end)*ease(-.35,.18,y/h))
   c.lerp(dark,(s===57?.33:s===51?.46:.7)*noseSpan)
   c.multiplyScalar(1-.88*nostril-.53*lip+.10*noise(106*x,117*y+z*30))
   return c
 }
 return patch(p,100,96,(u,v)=>{
  const x=rows[0][0]+u*(rows.at(-1)[0]-rows[0][0]),[,hi,lo,w]=sec(x),a=tau*v,hv=Math.sin(a)
  const y=(hi+lo+(hi-lo)*hv)*.5
  const z=Math.cos(a)*w*(1-.115*Math.max(0,hv))
  const nostril=bell(x+end-.006,.027)*bell(y-h*(nose+.18),h*.084)*bell(Math.abs(z)-h*breadth*.82,h*.19)
  return [x+.009*nostril,y,z*(1-.05*nostril),coat(x,y,Math.abs(z),hv)]
 },true,{roughness:.76})
}

export function grazerEar(p,id,base){
 const shape={24:[.27,.115,.10],26:[.28,.072,.05],33:[.23,.091,.05],34:[.16,.12,-.025],39:[.32,.115,.07],43:[.15,.12,.03],44:[.36,.09,.04],50:[.126,.118,.01],51:[.35,.13,.03],52:[.40,.08,-.03],57:[.22,.085,.01],59:[.24,.095,.035],61:[.26,.12,.015]}[id]
 const [len,w,curve]=shape
 // A closed cupped pinna, with a thick fur-coated edge and recessed centre.
 patch(p,46,48,(u,v)=>{
   const a=tau*v,rr=Math.sin(pi*u)**.7,z=rr*w*Math.cos(a),inside=Math.max(0,-Math.sin(a))
   const thickness=.022+.016*Math.sin(pi*u),x=curve*u*u+thickness*Math.sin(a)+.042*inside*rr*rr
   const c=mix(base,0x816255,.72*inside*ease(.14,.58,rr))
   c.lerp(new T.Color(0xe0c5a7),.34*inside*(1-ease(.72,.96,rr)))
   if([26,44,59].includes(id)) c.lerp(dark,.69*ease(.73,.99,u))
   return [x,len*u-.017,z,c.multiplyScalar(1+.10*noise(u*36,v*29))]
 },true,{roughness:.82})
}

export function grazerTail(p,s,base){
 const lengths={24:.77,26:.79,33:.115,34:.83,39:.18,43:.18,44:.94,50:.53,51:.14,52:.27,57:.47,59:.70,61:.17}
 const L=lengths[s]||.61,short=L<.3,full=[26,34,44].includes(s)
 const points=[[0,0,0,short?.055:.045],[.065,-L*.25,0,full?.066:.036],[.11,-L*.68,.021,full?.082:.024],[.08,-L,.034,full?.066:.007]]
 if(full){points.push([.066,-L-.13,.038,.027],[.05,-L-.19,.036,.002])}
 const tail=stroke(p,base,points,56,22).shape
 if(!short){const q=tail.geometry.attributes.uv,rgb=[];for(let i=0;i<q.count;i++){const u=q.getY(i),c=mix(base,0x302722,.92*ease(full?.22:.70,.94,u));rgb.push(c.r,c.g,c.b)}tail.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));tail.material.vertexColors=true;tail.material.color.set(0xffffff)}
 if(!full&&!short&&[24,50,57,59].includes(s))stroke(p,0x302722,[[.11,-L*.79,.03,.029],[.09,-L*.99,.033,.044],[.071,-L-0.09,.04,.003]],24,16)
}

export function antlerPalm(p,s,bone){
 // Broad, actually palmated antler mesh. The tines grow off its outline;
 // no oval disk glued to a deer-antler scaffold.
 patch(p,44,60,(u,v)=>{
   const a=tau*v,r=Math.sin(pi*u)**.62,z=s*(.21+.63*u+.18*r*Math.cos(a)),
   y=.35+.61*u+.19*r*Math.sin(a),x=.07+.17*u+.21*r*Math.cos(a)
   return [x+.026*r*Math.sin(2*a),y,z,mix(bone,0x9b7751,.24+.25*noise(17*u,9*v))]
 },true,{roughness:.8})
}

export function grazerEye(p,r,s,id){
 // Horizontal pupils in ungulates; elephant pupils are rounded.
 const broad=[25,38,57].includes(id)?1.1:id===24?1.10:1.25
 r*=id===25||id===38?1.03:id===24?1.47:1.32
 patch(p,25,42,(u,v)=>{
  const a=tau*v,k=Math.sin(pi*u*.5),x=broad*r*k*Math.cos(a),y=r*k*.89*Math.sin(a),z=s*r*(.54+.72*Math.cos(pi*u*.5))
  const q=Math.hypot(x/(.66*r),y/((id===25||id===38)?.59*r:.31*r))
  return [x,y,z,mix(0x15120f,0x6a4630,ease(.84,1.09,q))]
 },true,{roughness:.28})
}
export function elephantFeatures(head,african,base){
 for(const sign of [-1,1]){
  const ear=group(head,.10,.112,sign*.28)
  // African ears resemble broad triangular fans, Asian pinnae are much
  // smaller and oval. Both have rippled thin edges and folds near the root.
  const f=african?1:.68
  patch(ear,65,72,(u,v)=>{
   const a=tau*v,r=Math.sin(pi*u)**.75,dy=.61*Math.cos(a)*r
   const w=(african?.49+.17*Math.cos(a):.40)*r*Math.sin(a)
   const z=sign*(.27+w)*f,y=(dy-.095-.085*w)*f
   const x=.085+.20*w+.009*Math.sin(a*19)*r+.003*Math.sin(50*y+30*w)
   const c=mix(base,0xb5a79d,.11+.08*ease(.4,.9,r))
   c.multiplyScalar(1-.027*Math.cos(36*y+12*w)*ease(.12,.78,r)+.023*noise(49*y,51*w))
   return [x,y,z,c]
  },true,{roughness:.91,side:T.DoubleSide})
  ear.name='pinna'
  const L=african?1:.61
  stroke(head,0xded0b1,[[-.27,-.20,sign*.177,.084],[-.44,-.32,sign*.21,.065],[-.32-L*.51,-.34,sign*.245,.041],[-.36-L*.71,-.24,sign*.279,.002]],42,22)
 }
 const trunk=stroke(head,base,[[-.20,.16,0,.247],[-.48,-.10,0,.175],[-.51,-1.0,0,.06]],120,40)
 const uv=trunk.shape.geometry.attributes.uv,rgb=[]
 for(let i=0;i<uv.count;i++){const u=uv.getY(i),a=uv.getX(i)*tau,w=.8+.15*Math.sin(250*u+2*Math.cos(a));const c=new T.Color(base).multiplyScalar(w+.09*noise(u*76,a*8));rgb.push(c.r,c.g,c.b)}
 trunk.shape.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));trunk.shape.material.vertexColors=true;trunk.shape.material.color.set(0xffffff)
 const tip=group(head)
 for(const s of [-1,1])stroke(tip,0x403732,[[s*.025,-.015,0,.019],[s*.025,-.024,0,.015]],10,12)
 return t=>{
   const curl=.5+.5*Math.sin(t*.89),arc=.16*Math.sin(t*.79),rows=[[-.20,.145,0,.243],[-.36,.01,0,.202],[-.47,-.15,0,.166]]
   let x=-.47,y=-.15
   for(let i=1;i<=32;i++){let u=i/32,a=.08+(1.36+1.20*curl)*u**4;y-=.037*Math.cos(a);x-=.037*Math.sin(a);rows.push([x,y,arc*u*u,(.16-.105*u)*(1+.027*Math.cos(i*2.5))]);if(i===32){tip.position.set(x,y,arc);tip.rotation.z=-a}}
   trunk.bend(rows)
   for(const e of head.children.filter(c=>c.name==='pinna'))e.rotation.y=Math.sign(e.position.z)*(.18+.13*Math.cos(t*1.4))
 }
}
