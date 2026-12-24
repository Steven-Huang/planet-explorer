import * as T from 'three'
import {sculpt} from './sculpt'
import {coat,profile,ease,bell,noise} from './dromedary-coat'
import {mesh,group,ball,V,clamp,tau,pi} from './util'
import {stroke} from './habitat-shapes'
import {tigerPigment} from './tiger-fur-reference'
const photoSample=new Float32Array(4)

// Normalized mature-animal proportions; X points towards tail.
const felid={
 37:{H:.98,D:.44,W:.355,L:1.09,withers:.445,neck:.30,head:[.43,.353,.287],muzzle:.194,ear:.062,paw:.146,tail:1.33,tailR:.079,pace:.48,fiber:.023,base:0xc88a51},
 28:{H:1.02,D:.395,W:.318,L:1.13,withers:.438,neck:.298,head:[.408,.342,.273],muzzle:.187,ear:.067,paw:.129,tail:1.39,tailR:.063,pace:.53,fiber:.010,base:0xd98a35},
 29:{H:.87,D:.407,W:.335,L:.99,withers:.41,neck:.325,head:[.398,.29,.30],muzzle:.178,ear:.083,paw:.127,tail:1.02,tailR:.068,pace:.46,fiber:.009,base:0xc99d58},
 30:{H:1.11,D:.40,W:.348,L:1.11,withers:.45,neck:.348,head:[.443,.33,.29],muzzle:.187,ear:.090,paw:.137,tail:1.50,tailR:.043,pace:.50,fiber:.013,base:0xba955c},
 32:{H:.82,D:.39,W:.349,L:.97,withers:.392,neck:.29,head:[.362,.285,.278],muzzle:.145,ear:.068,paw:.146,tail:1.52,tailR:.115,pace:.45,fiber:.037,base:0xb6ad9a},
 58:{H:1.19,D:.316,W:.229,L:1.02,withers:.40,neck:.272,head:[.300,.23,.201],muzzle:.116,ear:.080,paw:.081,tail:1.44,tailR:.055,pace:.85,fiber:.006,base:0xd5a458}
}
const ink=new T.Color(0x211c19),ivory=new T.Color(0xf1e6d1)
const blend=(a,b,t)=>a.lerp(b,clamp(t,0,1))
function marks(c,s,x,y,z,f,limb){
 const warp=.035*noise(13*x,12*y+z*7)+.021*noise(31*x,40*y)
 if(s===28||s===37){
  // Narrow interrupted, branching black markings taper over pale underside.
  const path=x+.027*Math.sin(8*x+3*y)+.041*Math.sin(11*y+3*x)+.012*z
  const a=(s===37?29:33)*path
  const width=.32+.14*noise(9*x,5*y)
  let n=1-ease(width,width+.13,Math.abs(Math.sin(a*.5)))
  const branch=(1-ease(.065,.16,Math.abs(Math.sin(.5*a+.62+1.7*y))))*ease(-.11,.26,noise(6*x,7*y))
  n=Math.max(n,branch)*(1-ease(.60,1.12,-f+warp))
  const legs=1-ease(.27,.43,Math.abs(Math.sin(24*y+1.5*x+3*z)))
  blend(c,ink,(n*(1-limb)+limb*legs)*(1-.83*ease(.75,1.21,-x)*ease(-.10,.55,-f)))
 }else if(s!==30){
  let u=x*(s===58?10.3:s===32?5.1:6.9)+.34*warp,v=(y+.44*Math.abs(z))*(s===58?10.7:s===32?5.8:7.4)
  let d=100,jit=0,theta=0
  for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++)for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++){
    const dx=u-i-.5-.78*noise(i,j),dy=v-j-.5-.78*noise(i+11,j+13),r=Math.hypot(dx,dy)
    if(r<d){d=r;jit=noise(i*2,j*2);theta=Math.atan2(dy,dx)}
  }
  const ring=bell(d-.27-.10*jit-.039*Math.sin(theta*4+8*jit),.086)
  blend(c,ink,s===58?(1-ease(.15+.07*jit,.22+.07*jit,d)):(limb>.62?1-ease(.10,.18,d):ring*(.96+.08*Math.cos(theta*3+10*jit))+(s===29?.6:0)*bell(d,.067)))
 }
 return c
}
function paintBody(s,cfg,x,y,z){
 const c=new T.Color(cfg.base),f=y/cfg.D
 blend(c,ivory,.82*ease(.28,.91,-f)*(.68+.32*ease(.18,.36,Math.abs(z))))
 if(s===32)blend(c,new T.Color(0x766d62),.37*ease(.27,.91,f+noise(5*x,z*4)))
 if(s===58)blend(c,ivory,.66*ease(.36,.90,-f))
 if(s===28||s===37)blend(c,ivory,.94*ease(.66,1.20,-x)*ease(-.30,.39,-f+.22))
 const limb=ease(.24,.65,-y/cfg.H)*ease(.35,.65,Math.abs(x))
 return marks(c,s,x,y,z+noise(x*3,y*3)*.023,f,limb)
}
function facePaint(s,cfg,x,y,z){
 const c=new T.Color(cfg.base),a=Math.abs(z)/cfg.head[2],v=y/cfg.head[1],u=-x/cfg.head[0]
 const muzzle=ease(.34,.77,u)*ease(.3,.75,-v+.14)
 const cheek=ease(.35,.86,-v+.30*a)*ease(.21,.72,a)*ease(.11,.48,u)
 const brow=bell(v-.28,.16)*bell(a-.73,.23)*ease(.25,.70,u)
 blend(c,ivory,Math.max(muzzle,cheek*.94,brow*.75))
 if(s===28||s===37){
   const forward=ease(.25,.76,u)
   const whiteEye=(1-ease(.85,1.15,Math.hypot((a-.48)/.25,(v-.16)/.47)))*forward
   const creamCheek=ease(.44,.80,a)*ease(.05,.58,-v)*(.44+.56*forward)
   const lip=bell(v+.45,.30)*ease(.17,.29,a)*ease(.65,.93,u)
   blend(c,ivory,Math.max(whiteEye*.99,creamCheek*.97,lip,cheek*.84,muzzle*.79))
   // Explicit pattern guides traced from the front-view adult tiger's facial
   // landmarks (not simply bands or a photo billboard). Stroke centers are
   // distances in normalized vertical/lateral facial coordinates.
   const curves=[
     [[.09,1.0],[.20,.91],[.34,.85],[.39,.70]],
     [[.01,.75],[.17,.66],[.27,.56],[.28,.38]],
     [[.19,.92],[.17,.82],[.10,.72]],
     [[.04,.42],[.12,.64],[.23,.78]],
     [[.14,.53],[.22,.41],[.26,.30]],
     [[.37,.74],[.43,.60],[.51,.47]],
     [[.32,.33],[.43,.37],[.56,.31],[.72,.21]],
     [[.32,.02],[.45,-.08],[.55,-.12]],
     [[.68,.19],[.81,.13],[.94,.10]],
     [[.66,-.01],[.77,-.12],[.94,-.28]],
     [[.47,-.21],[.61,-.31],[.78,-.38],[.89,-.47]],
     [[.49,-.46],[.63,-.48],[.69,-.65]],
     [[.82,.82],[.88,.62],[.92,.43],[1.0,.22]],
     [[.72,.88],[.69,.73],[.65,.57]],
   ]
   let stripe=0
   for(let q=0;q<curves.length;q++){
    const row=curves[q]
    for(let j=1;j<row.length;j++){
      const [x1,y1]=row[j-1],[x2,y2]=row[j],dx=x2-x1,dy=y2-y1
      const t=clamp(((a-x1)*dx+(v-y1)*dy)/(dx*dx+dy*dy),0,1)
      const d=Math.hypot(a-(x1+dx*t),v-(y1+dy*t))
      stripe=Math.max(stripe,1-ease(.024,.059,d+.017*noise(17*a,24*v)))
    }
   }
   blend(c,ink,stripe*forward)
   const sideStripe=(1-ease(.27,.48,Math.abs(Math.sin((v*6.2+u*2.5+.41*Math.sin(4*u+v*2))*pi*.5))))*ease(.36,.83,a)*(1-ease(.52,.81,u))
   blend(c,ink,sideStripe*.94)
   // Real, licensed adult tiger fur colors give subtle shading and irregular
   // strand transitions. Sample only the safe fur pigment around facial
   // landmarks. Geometric eyes, nose and lips stay independent.
   if(s===37){
     const pos=tigerPigment(a,v,photoSample)
     const natural=new T.Color().setRGB(pos[0],pos[1],pos[2],T.SRGBColorSpace)
     const front=ease(.65,.94,u)
     blend(c,natural,pos[3]*front*.32*(1-ease(.52,.86,a)))
   }
 }else if(s===58){
  // Characteristic tear marks run from inner eyes to the outer lip corners.
  blend(c,ink,bell(a-(.48-.23*v-.06*Math.sin(v*4)),.105)*ease(.40,.72,u)*ease(-.77,-.43,v)*(1-ease(.04,.30,v)))
 }else if(s!==30){
  const n=Math.sin((x+z*.44)*65+2*noise(x*12,y*12))*Math.sin(y*73+z*20)
  blend(c,ink,ease(.34,.71,n)*ease(-.54,.12,v)*(1-.8*muzzle))
 }
 return c
}
function headGeometry(s,cfg){
 const [A,B,C]=cfg.head,{mass,surface}=sculpt([-.68,-.49,-.47],[.51,.52,.47],.0115)
 // Rear skull narrows into neck, wide zygomatic arches, true short carnivore
 // rostrum, separate masseter bulges blending continuously into chin.
 mass(A*.22,-B*.01,0,A*.69,B*.80,C*.90,.12,.060)
 mass(-A*.14,B*.12,0,A*.67,B*.75,C*.94,-.12,.063)
 mass(-A*.53,B*.14,0,A*.39,B*.64,C*.49,-.17,.039)
 mass(-A*.64,-B*.16,0,A*.46,B*.45,C*.48,-.24,.023)
 mass(-A*.54,-B*.65,0,A*.44,B*.25,C*.59,-.07,.025)
 mass(-A*.14,-B*.49,0,A*.68,B*.42,C*.84,.20,.055)
 for(const side of [-1,1]){
   mass(-A*.18,-B*.132,side*C*.53,A*.53,B*.54,C*.48,.12,.052)
   mass(-A*.81,-B*.48,side*C*.42,(s===58?A*.27:A*.34),B*.31,C*.38,-.09,.018)
   mass(-A*.33,B*.42,side*C*.48,A*.39,B*.19,C*.35,.15,.025)
 }
 const geo=surface(),P=geo.attributes.position
 for(let i=0;i<P.count;i++){
   const x=P.getX(i),y=P.getY(i),z=P.getZ(i)
   const orbit=bell(Math.abs(z)-C*.47,C*.19)*bell(y-B*.17,B*.19)*ease(.45,.73,-x/A)
   P.setX(i,x+.025*orbit)
 }
 geo.computeVertexNormals()
 return geo
}
function skinPoint(obj,origin,dir){
 obj.updateWorldMatrix(true,false)
 const p=obj.localToWorld(origin.clone().addScaledVector(dir,.7)),v=dir.clone().transformDirection(obj.matrixWorld).negate()
 const hit=new T.Raycaster(p,v,0,1.4).intersectObject(obj,false)[0]
 if(hit)return obj.worldToLocal(hit.point)
 return origin
}
function makeHead(head,s,cfg){
 const [A,B,C]=cfg.head,geo=headGeometry(s,cfg)
 coat(head,geo,(x,y,z)=>facePaint(s,cfg,x,y,z),true,(x,y,z)=>cfg.fiber*(.14+1.7*ease(.10,.25,Math.abs(z))*ease(.15,.36,-y+.18)*(1-ease(.52,.84,-x/cfg.head[0]))))
 const skin=head.children.find(o=>o.isMesh&&o.geometry===geo)
 const eyes=[],ears=[]
 for(const side of [-1,1]){
   const dir=V(-1,.04,side*.40).normalize()
   const point=skinPoint(skin,V(-A*.66,B*.18,side*C*.47),dir)
   const eye=group(head,...point.toArray());eye.position.addScaledVector(dir,-.007)
   eye.quaternion.setFromUnitVectors(V(0,0,1),dir)
   // Mature cats have forward-facing almond apertures and dark lid margins.
   const r=s===58?.046:s===32?.049:.060
   // The cornea is continuous and recessed within an almond aperture, not
   // a stack of three protruding spheres. Adult Panthera pupils are round.
   const p=[],idx=[],colors=[],nu=32,nv=16
   for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
     const u=i/nu*2-1,v=j/nv*2-1,arc=Math.sqrt(Math.max(0,1-u*u))
     const x=r*1.16*u,y=r*.50*arc*v - side*r*.18*u
     const irisDist=Math.hypot(x/(r*.70),y/(r*.68)),pupilDist=Math.hypot(x/(r*.26),y/(r*.26))
     const edge=Math.abs(v)
     const c=blend(new T.Color(s===32?0x839481:0xb29651).multiplyScalar(.92+.18*Math.sin(Math.atan2(y,x)*19)),ink,ease(.74,1.03,irisDist))
     blend(c,new T.Color(0x080a09),1-ease(.83,1.05,pupilDist))
     blend(c,ink,ease(.76,.94,edge))
     p.push(x,y,.010*arc*(1-v*v));colors.push(c.r,c.g,c.b)
     const k=i*(nv+1)+j;if(i*j)idx.push(k-nv-2,k-nv-1,k,k-nv-2,k,k-1)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals()
   mesh(eye,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.35,side:T.DoubleSide}))
   eye.position.addScaledVector(dir,.010)
   eyes.push(eye)
   // Ear cartilage is a real curved shell with black dorsal/cream ocellus.
   const e=group(head,A*.39,B*.63,side*C*.74);ears.push(e);e.rotation.y=side*.18;e.rotation.z=-.11
   const P=[],Ccol=[],I=[],R=cfg.ear,st=36
   for(let i=0;i<=12;i++)for(let j=0;j<=st;j++){
     const a=j*tau/st,u=i/12,x=R*(.27+.52*u*u),y=R*(.66+u*Math.cos(a)*.88),z=R*u*Math.sin(a)*(.90+.12*Math.cos(a))
     P.push(-x,y,z)
     const c=blend(new T.Color(0x554536),new T.Color(cfg.base),ease(.48,.89,u)).multiplyScalar(1+.26*noise(y*150,z*155))
     if(u>.91)c.lerp(ink,.8);if(u>.65&&y<R*.64)c.lerp(ivory,.30)
     Ccol.push(c.r,c.g,c.b)
     const k=i*(st+1)+j;if(i*j)I.push(k-st-2,k-st-1,k,k-st-2,k,k-1)
   }
   for(let i=0;i<=12;i++)for(let j=0;j<=st;j++){
     const a=j*tau/st,u=i/12,x=R*(-.04-.13*u*u),y=R*(.66+u*Math.cos(a)*.88),z=R*u*Math.sin(a)*(.90+.12*Math.cos(a))
     P.push(x,y,z);const c=blend(new T.Color(s===30?cfg.base:0x29241f),ivory,ease(.77,.95,bell(z,.4*R)*bell(y-.98*R,.3*R))*(s===30?0:.80))
     Ccol.push(c.r,c.g,c.b);const k=(13+i)*(st+1)+j;if(i*j)I.push(k-st-2,k,k-st-1,k-st-2,k-1,k)
   }
   // Close the skin rim between front and back.
   const ring=12*(st+1),back=25*(st+1)
   for(let j=0;j<st;j++)I.push(ring+j,back+j,back+j+1,ring+j,back+j+1,ring+j+1)
   const eg=new T.BufferGeometry();eg.setAttribute('position',new T.Float32BufferAttribute(P,3));eg.setAttribute('color',new T.Float32BufferAttribute(Ccol,3));eg.setIndex(I);eg.computeVertexNormals()
   mesh(e,eg,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}))
 }
 // Broad triangular nasal leather, inset at front of paired upper lip pads.
 const Nx=-A*1.10,Ny=-B*.43,nose=group(head,Nx,Ny,0)
 const P=[],Ccol=[],I=[];const W=C*(s===37||s===28?.42:.40),H=B*.24
 for(let i=0;i<=15;i++)for(let j=0;j<=24;j++){
   const v=i/15,u=(j/24*2-1),z=u*W*(.18+.82*Math.sin(pi*(.20+.71*v)))*(.99-.49*v),y=H*(.48-v)-.022*u*u,x=-.024-.025*(1-u*u)*Math.sin(pi*v)
   P.push(x,y,z)
   const cavity=bell(v-.53,.19)*bell(Math.abs(u)-.58,.19)
   const c=blend(new T.Color(0xab7965),ink,.16+.77*cavity)
   Ccol.push(c.r,c.g,c.b);const k=i*25+j;if(i*j)I.push(k-26,k-25,k,k-26,k,k-1)
 }
 const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(P,3));ng.setAttribute('color',new T.Float32BufferAttribute(Ccol,3));ng.setIndex(I);ng.computeVertexNormals()
 mesh(nose,ng,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.64}))
 for(const side of [-1,1]){
  let pts=[]
  for(const [x,y,z] of [[-.96,-.52,.12],[-.83,-.63,.41],[-.57,-.60,.64],[-.39,-.55,.75]]){
    const origin=V(x*A,y*B,z*C*side),dir=V(-.31,-.30,side*.9).normalize()
    const hit=skinPoint(skin,origin,dir).addScaledVector(dir,.002)
    pts.push([...hit.toArray(),.0035])
  }
  stroke(head,0x463529,pts,24,7)
  for(let k=0;k<5;k++){
   const p=skinPoint(skin,V(-A*.76+.016*k,-B*.33-.012*(k%2),side*C*.53),V(-.4,0,side*.92).normalize())
   ball(head,0x524033,...p.toArray(),.0027)
   stroke(head,0xe3d9b9,[[...p.toArray(),.0019],[p.x-.025,p.y+.008,side*(Math.abs(p.z)+.083),.0014],[p.x+.025+.014*k,p.y-.033+.011*k,side*(Math.abs(p.z)+.21),.0003]],12,6)
  }
 }
 // Short philtrum at midline, not an isolated pink cartoon nostril.
 stroke(head,0x30231c,[[Nx-.029,Ny-.035,0,.004],[Nx-.011,Ny-.071,0,.003],[Nx+.010,Ny-.094,0,.002]],8,6)
 return{eyes,ears}
}
function makeBody(body,s,cfg){
 const {H,D,W,L,withers,neck,paw}=cfg
 const {mass,loft,surface}=sculpt([-1.61,-H-.13,-.66],[1.36,withers+.36,.66],.021)
 const rows=[[-1.36,neck+.22,neck-.27,W*.62,.57],[-1.14,withers+.10,-D*.49,W*.76,.56],[-.83,withers+.035,-D*.99,W*.99,.51],[-.50,withers,-D*1.06,W,.51],[-.05,withers*.84,-D*.86,W*.92,.53],[.40,withers*.78,s===58?-D*.11:-D*.48,W*.74,.54],[.79,withers*.91,-D*.72,W*.89,.54],[L*.96,withers*.72,-D*.30,W*.65,.56]]
 const prof=profile(rows);loft(rows[0][0],rows.at(-1)[0],prof)
 mass(L*.88,.08,0,.28,D*.71,W*.78,.13,.04)
 mass(-1.22,neck*.68,0,.29,.25,W*.62,-.25,.045)
 const legs=[]
 for(const front of [true,false])for(const sign of [-1,1]){
   const x=(front?-.77:.75)*L,z=sign*W*.64,r=paw
   const kneeX=x+(front?.055:-.13),hockX=x+(front?.045:.08)
   mass(x,.045,z,r*(front?1.60:1.70),H*.38,r*(front?1.20:1.28),front?-.23:.31,.045)
   mass((x+kneeX)*.5,-H*.30,z,r*(front?1.08:1.33),H*.29,r*.81,front?.15:-.38,.037)
   mass(kneeX,-H*.54,z,r*.68,H*.19,r*.67,front?.03:.53,.035)
   mass(hockX,-H*.72,z,r*(front?.63:.69),H*.23,r*.56,front?.03:-.34,.035)
   mass(x,-H*.91,z,r*.64,H*.12,r*.60,.12,.033)
   mass(x-r*.21,-H+.066,z,r*1.08,.070,r*.88,.04,.029)
   for(let j=0;j<4;j++)mass(x-r*.99,-H+.047,z+(j-1.5)*r*.42,r*.46,.042,r*.22,.05,.013)
   legs.push({front,sign,x,z,dx:0,dy:0,knee:0})
 }
 const geo=surface(),positions=geo.attributes.position,bind=positions.array.slice(),weights=new Float32Array(positions.count*3)
 const follow=coat(body,geo,(x,y,z)=>paintBody(s,cfg,x,y,z),false,(x,y,z)=>cfg.fiber*(.25+.60*ease(-.48,.26,y)+.34*bell(x+.83,.26)))
 for(let i=0;i<positions.count;i++){
   const x=bind[i*3],y=bind[i*3+1],z=Math.abs(bind[i*3+2]),lower=clamp(-y/H,0,1)
   const l=ease(.36,.62,Math.abs(x))*ease(W*.26,W*.5,z)
   weights[3*i]=l*ease(.12,.98,lower);weights[3*i+1]=l*bell(lower-.52,.24);weights[3*i+2]=l*ease(.05,.35,y+.04)*ease(.34,.62,-x)*bell(x+.78,.30)
 }
 return{legs,pose(){
   for(let i=0;i<positions.count;i++){
    const j=i*3,x=bind[j],y=bind[j+1],z=bind[j+2],l=legs[(x<0?0:2)+(z>0?1:0)]
    const w=weights[j],k=weights[j+1],scap=weights[j+2]
    positions.setXYZ(i,x+l.dx*w+l.knee*k+.19*l.dx*scap,y+l.dy*w+.09*Math.sin(l.dx*4)*scap,z)
   }
   positions.needsUpdate=true;geo.computeVertexNormals();follow?.()
 }}
}
function makeTail(body,s,cfg){
 const root=group(body,cfg.L*.89,.21,0),r=cfg.tailR,len=cfg.tail
 const paths=[];for(let j=0;j<9;j++){const u=j/8;paths.push([u*len*.73,-.55*Math.sin(u*pi*.62)+.19*u**4,0,r*(1-.78*u**3)])}
 const p=stroke(root,new T.MeshStandardMaterial({vertexColors:true,roughness:.91}),paths,64,24)
 const geo=p.shape.geometry,uv=geo.attributes.uv,col=[]
 for(let i=0;i<uv.count;i++){const v=uv.getY(i),u=uv.getX(i),c=new T.Color(cfg.base)
   if(s===32||s===37||s===28)blend(c,ink,1-ease(.15,.34,Math.abs(Math.sin((v*9.7+.12*Math.sin(u*tau))*pi))))
   else if(s===58||s===29)blend(c,ink,Math.max(ease(.83,.96,v),ease(.45,.8,Math.sin(v*87)*Math.sin(u*tau*4))))
   else blend(c,ink,ease(.86,1,v));col.push(c.r,c.g,c.b)
 }geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 if(s===30)ball(root,0x463222,len*.73,-.39,0,.10,.074,.067)
 return{root,p,paths}
}
function maleMane(body,head,cfg){
 if(!cfg)return
 const {mass,surface}=sculpt([-1.52,-.64,-.5],[-.31,.85,.50],.027)
 mass(-.95,.21,0,.52,.49,.355,.10,.04);mass(-1.15,-.09,0,.31,.44,.31,.14,.04)
 coat(body,surface(),(x,y,z)=>blend(new T.Color(0x5c3a22),new T.Color(0xad753c),ease(-.08,.45,y)+.2*noise(x*17,z*11)),false,(x,y,z)=>.065+.055*ease(.22,.5,-y+.15))
 const {mass:ruff,surface:ruffSurface}=sculpt([-.35,-.39,-.51],[.52,.52,.51],.019)
 for(const side of [-1,1]){
   ruff(.11,.16,side*.235,.30,.29,.16,.12,.04)
   ruff(.075,-.065,side*.285,.25,.28,.15,.1,.035)
 }
 ruff(.18,.30,0,.27,.19,.285,0,.04)
 coat(head,ruffSurface(),(x,y,z)=>blend(new T.Color(0x614723),new T.Color(0xb18342),.52+.30*ease(-.10,.28,y)+.33*noise(16*x,17*z)),true,(x,y,z)=>.05+.026*Math.max(0,-y))

}
export function feline(parent,s,ground){
 const cfg=felid[s];if(!cfg)throw Error('Unknown felid: '+s)
 const body=group(parent),hide=makeBody(body,s,cfg),head=group(body,-1.27,cfg.neck+.065,0),{eyes,ears}=makeHead(head,s,cfg)
 if(s===30)maleMane(body,head,cfg)
 const tail=makeTail(body,s,cfg),focus=V(),stride=s===58?1.04:.73;let dist=0
 return{focus,yaw:-.78,aim:cfg.H+.17,size:s===58?4.48:s===32?4.14:4.48,update(t,dt){
  const cycle=t%11,rest=ease(2.3,3.8,cycle)*(1-ease(7.4,9.0,cycle)),speed=cfg.pace*(1-rest)*(s===58?1+.45*Math.max(0,Math.sin(t*.7)):1)
  dist+=dt*speed;const radius=5.0,a=dist/radius,x=-radius*Math.sin(a),z=radius*(1-Math.cos(a))
  parent.position.set(x,ground(x,z),z);parent.rotation.y=a
  const step=dist/stride,bob=.015*(1-rest)*Math.sin(tau*step*2)
  body.position.y=cfg.H+bob
  const scan=rest*Math.sin(t*.78)
  head.rotation.y=.09*Math.sin(t*1.03)+.24*scan
  head.rotation.z=.018*Math.sin(step*tau)-.035*scan
  for(let i=0;i<2;i++){ears[i].rotation.y=(i?1:-1)*(.16+.12*Math.sin(t*1.9+i));eyes[i].scale.y=1-.88*Math.pow(Math.max(0,Math.cos(t*.87+i*.018)),65)}
  for(const l of hide.legs){
    const phase=(step+(l.front?.23:0)+(l.sign>0?.5:0))%1,u=clamp((phase-.67)/.33,0,1)
    l.dx=stride*(phase-.335-u*u*(3-2*u))*(1-rest)
    const lift=.15*Math.sin(u*pi)*(1-rest),wx=x+(l.x+l.dx)*Math.cos(a)+l.z*Math.sin(a),wz=z+l.z*Math.cos(a)-(l.x+l.dx)*Math.sin(a)
    l.dy=ground(wx,wz)-ground(x,z)+lift-bob;l.knee=(l.front?.08:-.08)*Math.sin(u*pi)*(1-rest)
  }
  hide.pose()
  tail.p.bend(tail.paths.map(([x,y,z,r],i)=>[x,y+.045*Math.sin(t*1.7-i*.33)*i/8,.15*Math.sin(t*1.5-i*.36)*i/8,r]))
  focus.copy(head.position).add(V(0,-.015,0)).add(body.position)
 }}
}
