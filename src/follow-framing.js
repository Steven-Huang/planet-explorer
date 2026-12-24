import * as T from 'three'

// Phone-only fit of the animated subject, not of the habitat or companions.
// The projected oriented mesh bounds allow a tall animal to fill the height,
// and a long swimmer to fill the width without forcing a fixed aspect penalty.
export function phoneFraming(subject) {
  const right = new T.Vector3(), up = new T.Vector3(), backward = new T.Vector3()
  const lastDirection = new T.Vector3(), point = new T.Vector3(), origin = new T.Vector3()
  const samples = []
  const measured = {x:0,y:0,z:0,r:0,near:0}
  const eased = {x:0,y:0,z:0,r:0,near:0}
  let last = -Infinity, initialized = false, oldWidth=0, oldHeight=0
  const meshes = []
  subject.traverse(o=>{
    if(!o.isMesh || !o.geometry || o.userData?.fiber) return
    if(!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    if(o.geometry.boundingBox && !o.geometry.boundingBox.isEmpty()) meshes.push(o)
  })
  function invalidate(){last=-Infinity;initialized=false}
  function measure(camera, direction, dt, now) {
    backward.copy(direction).normalize()
    right.set(backward.z,0,-backward.x).normalize()
    up.crossVectors(backward,right).normalize()
    const width=innerWidth,height=innerHeight
    if(oldWidth!==width||oldHeight!==height){invalidate();oldWidth=width;oldHeight=height}
    if(!initialized||now-last>180||lastDirection.dot(backward)<.996){
      subject.updateWorldMatrix(true,true)
      subject.getWorldPosition(origin)
      samples.length=0
      let loX=Infinity,loY=Infinity,loZ=Infinity,hiX=-Infinity,hiY=-Infinity,hiZ=-Infinity
      for(const o of meshes){
        let visible=true
        for(let a=o;a&&a!==subject;a=a.parent) if(!a.visible){visible=false;break}
        if(!visible)continue
        const b=o.geometry.boundingBox
        for(let i=0;i<8;i++){
          point.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(o.matrixWorld).sub(origin)
          const x=point.dot(right),y=point.dot(up),z=point.dot(backward)
          if(!Number.isFinite(x+y+z))continue
          samples.push(x,y,z)
          loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);loZ=Math.min(loZ,z);hiZ=Math.max(hiZ,z)
        }
      }
      if(!samples.length)return null
      measured.x=(loX+hiX)*.5
      measured.y=(loY+hiY)*.5
      measured.z=(loZ+hiZ)*.5
      // Screen top and bottom retain room for the child's controls. Allow a
      // small buffer around shader-driven fins and tails (not all deformation
      // is represented in the CPU geometry).
      const tanV=Math.tan(camera.fov*Math.PI/360),tanH=tanV*camera.aspect
      const widthFill=.9
      const heightFill=Math.min(.76,Math.max(.58,(height-202)/height))
      const softPadding=Math.max(.025,(hiX-loX)*.014,(hiY-loY)*.014)
      // Solve the asymmetric perspective fit rather than just centering the
      // orthographic bounds. A broad head closer to the lens needs different
      // space than a distant tapered tail.
      const kh=tanH*widthFill,kv=tanV*heightFill
      let left=Infinity,rightmost=-Infinity,bottom=Infinity,top=-Infinity
      for(let i=0;i<samples.length;i+=3){
        const x=samples[i],y=samples[i+1],z=samples[i+2]
        left=Math.min(left,x-kh*z);rightmost=Math.max(rightmost,x+kh*z)
        bottom=Math.min(bottom,y-kv*z);top=Math.max(top,y+kv*z)
      }
      measured.x=(left+rightmost)*.5
      measured.y=(bottom+top)*.5
      const r=Math.max((rightmost-left+2*softPadding)/(2*kh)-measured.z,
        (top-bottom+2*softPadding)/(2*kv)-measured.z)
      measured.near=hiZ-measured.z+Math.max(.18,softPadding*2)
      measured.r=Math.max(r,measured.near)
      lastDirection.copy(backward);last=now
      if(!initialized){Object.assign(eased,measured);initialized=true}
    }
    const blend=1-Math.exp(-Math.max(dt,.001)*6)
    for(const k of ['x','y','z'])eased[k]+=(measured[k]-eased[k])*blend
    // Stepping away quickly avoids clipping; stepping closer is eased so the
    // model's walking/swimming cycles never produce a zoom pulse.
    const rBlend=1-Math.exp(-Math.max(dt,.001)*(measured.r>eased.r?18:3.7))
    eased.r+=(measured.r-eased.r)*rBlend
    eased.near=measured.near
    return {right,up,backward,...eased}
  }
  return {measure,invalidate}
}
