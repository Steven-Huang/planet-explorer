import * as T from 'three'
import {group,mesh,V,tau,pi,ball,canvas} from './util'
import {sculpt} from './sculpt'
import {patch,mix,line} from './marine-shapes'
import {stroke} from './habitat-shapes'
import {noise,bell,ease} from './dromedary-coat'

function skin(p,box,parts,paint,step=.014){
 const {mass,surface}=sculpt(box[0],box[1],step)
 parts.forEach(a=>mass(...a));const g=surface(),a=g.attributes.position,c=[],uv=[]
 for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),rgb=paint(x,y,z);c.push(rgb.r,rgb.g,rgb.b);uv.push(2.7*x+z*1.4,2.7*y+.5*z)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const tex=canvas(256);tex.fillStyle='#aaa';tex.fillRect(0,0,256,256)
 for(let i=0;i<3400;i++){const x=(i*91.31)%256,y=(i*41.83)%256;tex.strokeStyle=i%3?'#7778':'#eee8';tex.beginPath();tex.moveTo(x,y);tex.lineTo(x-2.4,y+1.9);tex.stroke()}
 const map=new T.CanvasTexture(tex.canvas);map.wrapS=map.wrapT=T.RepeatWrapping
 return mesh(p,g,new T.MeshStandardMaterial({vertexColors:true,bumpMap:map,bumpScale:.014,roughness:.84}))
}
function jewel(p,x,y,z,r,color){
 const a=group(p,x,y,z)
 const s=Math.sign(z);a.rotation.y=-.4*s
 ball(a,0x544039,0,0,0,r*1.18,r*.84,r*.47)
 ball(a,color,0,0,s*r*.24,r*.89,r*.75,r*.44)
 ball(a,0x100e10,-r*.1,0,s*r*.6,r*.52,r*.62,r*.18)
}

export function bipedWalker(parent,id,ground){
 const roo=id===48,body=group(parent),head=group(body),tail=group(body),feet=[]
 const fur=(x,y,z)=>{const n=noise(x*55,y*53+z*28),pale=ease(.13,.39,-x)*ease(.14,.5,y+.08)*(1-ease(.18,.34,Math.abs(z)));return mix(0xa76242,0xe3c39b,.24+.24*n+.68*pale)}
 const rhead=(x,y,z)=>mix(0x8b5b42,0xd3b38e,.35+.22*noise(x*63,y*56)+.38*ease(.02,.09,-y))
 const birdBody=(x,y,z)=>mix(0xb41b1e,0xe43f20,.38+.32*noise(x*22,y*39)).lerp(new T.Color(0xb38835),ease(.05,.27,y)*ease(.16,.45,x))
 const h=roo?1.05:.72
 if(roo){
   skin(body,[[-.90,-.47,-.39],[.80,.92,.39]],[
    [.21,.02,0,.60,.43,.34,-.43,.09],[-.17,.39,0,.36,.43,.24,-.39,.08],
    [-.41,.62,0,.21,.34,.16,.38,.08], [.32,-.20,0,.44,.20,.28,-.54,.10],
   ],fur)
   head.position.set(-.49,.78,0)
   skin(head,[[-.40,-.19,-.19],[.25,.25,.19]],[
    [.036,.02,0,.206,.178,.151,0,.065],[-.146,-.028,0,.204,.103,.1,.23,.061],[-.258,-.065,0,.108,.073,.086,.12,.04]
   ],rhead,.009)
   for(const s of [-1,1]){
    jewel(head,-.077,.066,s*.132,.034,0x493020)
    // The pointed ear is a folded, cupped pinna with a slender root.
    patch(head,40,42,(u,v)=>{const a=tau*v,w=.071*Math.sin(pi*u)**.64,x=.082+.12*u+w*.5*Math.cos(a),
        y=.12+u*.37,z=s*(.083+u*.058+w*Math.sin(a)),color=mix(0x985c44,0xdab38b,.54+.28*Math.cos(a));
      return [x,y,z,color]},true,{roughness:.91})
    line(head,0x67493c,[[-.339,-.072,s*.044,.005],[-.266,-.089,s*.083,.007],[-.181,-.078,s*.088,.002]])
    stroke(body,0xb0784b,[[-.21,.49,s*.16,.072],[-.25,.22,s*.257,.055],[-.48,.03,s*.275,.033],[-.57,.045,s*.278,.028]],36,20)
    for(let j=0;j<4;j++)line(body,0x634a3b,[[-.55,.047,s*(.251+j*.021),.011],[-.62,.031,s*(.251+j*.021),.006],[-.64,.021,s*(.251+j*.021),.001]],10)
   }
   skin(head,[[-.41,-.135,-.095],[-.25,.015,.095]],[[-.33,-.05,0,.063,.043,.062,-.17,.02]],()=>new T.Color(0x403835),.006)
   stroke(tail,0x9c603b,[[.41,-.12,0,.176],[.69,-.38,0,.135],[1.03,-.60,0,.096],[1.42,-.73,0,.053],[1.84,-.72,0,.021],[2.0,-.68,0,.002]],56,28)
 }else{
   skin(body,[[-.73,-.31,-.32],[.70,.43,.32]],[
     [-.05,.045,0,.57,.293,.263,-.07,.065],[.33,.09,0,.28,.21,.21,-.03,.05],[-.43,.08,0,.26,.25,.20,.38,.065]
   ],birdBody)
   const neck=group(body,-.42,.14,0),neckSkin=skin(neck,[[-.31,-.14,-.19],[.19,.67,.19]],[
    [.04,.045,0,.191,.196,.175,.36,.05],[-.09,.265,0,.146,.245,.135,.38,.07],[-.19,.43,0,.109,.20,.105,.17,.045]
   ],(x,y,z)=>{const band=(.5+.5*Math.cos(80*y+5*x+2*Math.abs(z)))**1.9;
   return mix(0xc8701c,0xffbd3b,.58+.15*noise(x*35,y*77)).lerp(new T.Color(0x352821),band*.96*ease(.04,.105,Math.abs(z)+.06))})
   neck.add(head);head.position.set(-.23,.49,0)
   skin(head,[[-.2,-.105,-.12],[.24,.15,.12]],[
    [.002,.011,0,.157,.114,.101,.0,.035],[-.071,-.025,0,.096,.084,.087,.0,.025]
   ],(x,y,z)=>mix(0xe1a640,0xfacd64,.42+.3*ease(-.03,.11,y)+.08*noise(x*79,y*101)),.008)
   // Two tapered mandibles, a flattened shallow crest of individually shaped feathers.
   patch(head,24,32,(u,v)=>{const a=tau*v,r=(1-u);return [-.095-.16*u,-.022+(.028*r)*Math.sin(a)-.037*u,.042*r*Math.cos(a),mix(0x72563b,0xe2b873,1-u)]},true)
   for(let i=0;i<14;i++){const s=(i-6.5)/6.5;
    patch(head,36,10,(u,v)=>[.015+u*(.32-.035*s*s),.104+.069*Math.sin(pi*u)-.046*u,(.064*s+(v-.5)*.029*Math.sin(pi*u))*(1-.58*u),mix(0xe6a125,0xffcf57,.33+.31*Math.sin(u*15))],false,{roughness:.83})
   }
   for(const s of [-1,1]){
    jewel(head,-.064,.017,s*.09,.025,0xe3b445)
    // Scapular/wing coverts overlap as flattened laminae, not side-mounted spheres.
    const wing=group(body,-.12,.08,s*.206);
    for(let j=0;j<3;j++)for(let k=0;k<11;k++){
     const xx=.08*j+.04*k, yy=.10-.077*j-.006*k, len=.26+.019*k;
     patch(wing,21,8,(u,v)=>{const w=.031*Math.sin(pi*u)**.85,bend=.028*Math.sin(pi*u);return [xx+u*len,yy-.19*u+(v-.5)*w*2,s*(.044+ bend +.052*Math.sin(pi*k/10)-.034*j*.35),mix(j===0?0x18543a:j===1?0x34516b:0x463628,j===0?0x297f4d:j===1?0x4b6e8e:0xa7764c,.4+.16*Math.sin(u*29)+.15*Math.cos(v*pi))]},false)
    }
   }
   for(let j=0;j<12;j++){const s=(j-5.5)/5.5,len=1.88-.7*Math.abs(s)**1.8;
    patch(tail,84,10,(u,v)=>{const width=.047*Math.sin(pi*u)**.70,x=.30+len*u,y=.16-.16*u-.20*u**2,z=s*(.08+.08*u)+(v-.5)*width*2;
     const bars=(.5+.5*Math.sin(x*51+8*v+3*s))**3, n=noise(28*x,45*z);
     return [x,y+.014*Math.sin(pi*v),z,mix(0x604332,0xd2b080,.16+.57*bars+.22*n)]},false,{roughness:.91})
   }
   body.userData.neck=neck
 }
 for(const s of [-1,1]){
    const paw=group(parent),z=s*(roo?.21:.125)
    const c=roo?0x725140:0xb79765
    const toes=roo?4:3
    for(let j=0;j<toes;j++){const zz=(j-(toes-1)/2)*.035,len=roo?(j===1?.38:j===2?.30:.20):.14+.045*(j===1);
     stroke(paw,c,[[0,.044,0,.031],[-len*.58,.034,zz*.75,.022],[-len,.026,zz,.013]],20,12)
     line(paw,roo?0x443a32:0x5b4732,[[-len,.027,zz,.014],[-len-.028,.013,zz,.001]])
    }
    if(!roo)line(paw,c,[[0,.043,0,.020],[.085,.025,.01,.014],[.111,.011,.01,.001]])
    const limb=stroke(parent,roo?0xbb8055:0xb9a071,[[.2,h,z,.12],[0,h*.54,z,.065],[.12,.07,z,.037]],38,24)
    feet.push({s,paw,limb,z})
 }
 let distance=0;const focus=V()
 return {focus,aim:h+(roo?.42:.27),size:roo?4.15:4.5,yaw:-.32,update(t,dt){
  const cycle=t%8,peck=roo?0:ease(3,3.6,cycle)*(1-ease(5.25,5.92,cycle))
  distance+=dt*(roo?1.40:.46*(1-ease(2.6,3.0,cycle)*(1-ease(5.9,6.6,cycle))))
  const a=distance/5,x=-5*Math.sin(a),z=5*(1-Math.cos(a)),phase=distance/(roo?1.34:.83),flight=Math.max(0,((phase%1)-.27)/.73)
  parent.position.set(x,ground(x,z),z);parent.rotation.y=a
  const lift=roo?1.54*flight*(1-flight):.022*Math.sin(phase*tau*2)-.11*peck
  body.position.y=h+lift;tail.rotation.z=.10*Math.sin(phase*tau);head.rotation.y=.12*Math.sin(t*1.8)
  if(!roo){const n=body.userData.neck;n.rotation.z=1.85*peck+.08*Math.cos(phase*tau);head.rotation.z=-.52*peck;focus.copy(head.position).applyQuaternion(n.quaternion).add(n.position).add(body.position)}
  else {head.rotation.z=-.08*Math.sin(t*2.5);focus.copy(head.position).add(body.position)}
  for(const {s,paw,limb,z:dz} of feet){
   const f=(phase+(!roo&&s>0?.5:0))%1,u=roo?flight:Math.max(0,(f-.59)/.41),dx=(roo?1.34:.83)*(f-u*u*(3-2*u)-(roo?.13:.30)),dy=ground(x+dx*Math.cos(a)+dz*Math.sin(a),z+dz*Math.cos(a)-dx*Math.sin(a))-parent.position.y
   paw.position.set(dx,dy+(roo?lift*1.02:.12*Math.sin(pi*u)*(1-peck)),dz);paw.rotation.z=roo?.12*Math.sin(pi*flight):.24*Math.sin(pi*u)
   const hy=h+lift-(roo?.04:.17),hx=roo?.20:0,fy=paw.position.y+.035,
   kx=(hx+dx)*.5+(roo?-.25:.115),ky=fy+(hy-fy)*.59,
   ax=roo?dx+.17:dx+.035,ay=fy+(hy-fy)*.21
   limb.bend([[hx,hy,dz,roo?.204:.049],[kx,ky,dz,roo?.116:.026],[ax,ay,dz,roo?.052:.023],[dx,fy,dz,roo?.042:.026]])
  }
 }}
}
