import * as T from 'three'
import { mesh, group, pi, tau, canvas, clamp } from './util'
import galaxy from '../assets/galaxy.jpg'
import p0 from '../assets/planet0.jpg'
import p1 from '../assets/planet1.jpg'
import p2 from '../assets/planet2.jpg'
import p3 from '../assets/world.jpg'
import p4 from '../assets/planet4.jpg'
import p5 from '../assets/planet5.jpg'
import p6 from '../assets/planet6.jpg'
import p7 from '../assets/planet7.jpg'
import p8 from '../assets/planet8.jpg'
import moonUrl from '../assets/moon.jpg'
import moonHeight from '../assets/moon-height.jpg'
export const planets = [
  [
    '太阳',
    'Sun',
    '恒星',
    0,
    '一颗会自己发光的星',
    '太阳的中心不断发生核聚变，释放出光和热。阳光飞到地球大约要 8 分 20 秒。我们看到的太阳，其实是八分多钟前的样子。',
  ],
  [
    '水星',
    'Mercury',
    '岩石行星',
    87.97,
    '跑得最快的小个子',
    '我是离太阳最近、也是八颗行星中最小的一颗。地球过一个季节的工夫，我就能绕太阳跑完一圈。我的表面布满了撞击坑。',
  ],
  [
    '金星',
    'Venus',
    '岩石行星',
    224.7,
    '被厚厚云层包裹',
    '我的大气里有大量二氧化碳，热量很难散出去。虽然水星离太阳更近，我的表面却更热。我自转的方向和地球相反。',
  ],
  [
    '地球',
    'Earth',
    '岩石行星',
    365.26,
    '蓝色的生命家园',
    '从太空看，我的大部分表面是蓝色的海洋。液态水、空气和适宜的温度，让生命在这里繁衍。月球是我的天然卫星。',
  ],
  [
    '火星',
    'Mars',
    '岩石行星',
    686.98,
    '红色的沙漠世界',
    '岩石和尘土里有许多氧化铁，就像铁生了锈，让我看起来红彤彤的。两极的白色冰盖里有水冰，也有冻结的二氧化碳。',
  ],
  [
    '木星',
    'Jupiter',
    '气态巨行星',
    4332.59,
    '巨大的风暴之眼',
    '我比太阳系里其他任何行星都大。深浅相间的条带是向不同方向流动的云。转动我，找找大红斑，它是一场持续了很久的巨大风暴。',
  ],
  [
    '土星',
    'Saturn',
    '气态巨行星',
    10759.22,
    '用冰块串成的光环',
    '我的光环由无数冰块和少量岩石、尘埃组成。每一块都在绕我飞行。拖动看看，从侧面看过去，光环像一条细线。',
  ],
  [
    '天王星',
    'Uranus',
    '冰巨行星',
    30688.5,
    '躺着转圈的行星',
    '我的自转轴倾斜得很厉害，几乎是侧躺着绕太阳转。我的两极有时会连续很多个地球年都能见到太阳。',
  ],
  [
    '海王星',
    'Neptune',
    '冰巨行星',
    60182,
    '最遥远的蓝色行星',
    '我是八颗行星里离太阳最远的一颗。这里阳光微弱，大气中却有非常强的风。我绕太阳一圈，地球已经绕了大约 165 圈。',
  ],
 ['月球','Moon','地球的天然卫星',27.32,'月亮为什么总是同一张脸？','我自己不发光，月光是我反射的阳光。我绕地球走一圈的时间，刚好够我自己转一圈，所以从地球看，我总是差不多同一面朝着你。拖动看看我的背面，能找到多少个撞击坑？'],
].map(([name, en, kind, days, title, story], id) => ({ name, en, kind, days, title, story, id }))
const tints = [
  '#ff6400',
  '#b6cee9',
  '#ffbe61',
  '#09cdff',
  '#ff662d',
  '#ffb767',
  '#ffda94',
  '#42edff',
  '#367aff','#dbdfec',
]
const $ = (s) => document.querySelector(s)
// The solar flare texture contains only small arcs. Its underlying falloff
// and the planetary glows are evaluated at full resolution in the shader.
function solarFlares() {
  const g = canvas(768)
  g.globalCompositeOperation = 'lighter'
  for (let j = 0; j < 5300; j++) {
    const a = Math.random() * tau,
      d = 151 + Math.random() ** 4 * 30
    g.strokeStyle = Math.random() > 0.6 ? '#ffc34532' : '#ff551518'
    g.beginPath()
    g.arc(384 + d * Math.cos(a), 384 + d * Math.sin(a), Math.random() ** 3 * 13, 0.1, 4.4)
    g.stroke()
  }
  const flare = new T.CanvasTexture(g.canvas)
  flare.colorSpace = T.SRGBColorSpace
  return flare
}

const sunlight = new T.Vector3(-0.78, 0.34, 0.54).normalize()
function atmosphere(root, i) {
  const star = i === 0
  const material = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(tints[i]) },
      sunlight: { value: sunlight },
      ...(star ? { flare: { value: solarFlares() }, spin: { value: 0 } } : {}),
    },
    defines: star ? { SOLAR_FLARES: 1 } : {},
    transparent: true,
    depthWrite: false,
    // Expand from the sphere's centre in view space. Under this orthographic
    // camera, one local radius has the same projection as the sphere's limb.
    vertexShader: `
      varying vec2 radial;
      void main() {
        radial = position.xy;
        vec4 centre = modelViewMatrix[3];
        centre.xy += radial * length(modelViewMatrix[0].xyz);
        gl_Position = projectionMatrix * centre;
      }`,
    fragmentShader: `
      varying vec2 radial;
      uniform vec3 tint, sunlight;
      #ifdef SOLAR_FLARES
        uniform sampler2D flare;
        uniform float spin;
      #endif
      void main() {
        float r = length(radial);
        float d = max(0., r - 1.);
        vec3 color = tint;
        #ifdef SOLAR_FLARES
          float c = cos(spin), s = sin(spin);
          vec4 arcs = texture2D(flare, .5 + .2 * mat2(c, -s, s, c) * radial);
          float alpha = .59 * exp(-9. * d) + .41 * exp(-2.25 * d);
          color = mix(color, arcs.rgb, arcs.a * .65);
          alpha += (1. - alpha) * arcs.a;
        #else
          float light = dot(radial / max(r, .001), sunlight.xy);
          float alpha = (.41 * exp(-25. * d) + .16 * exp(-4.5 * d) + .05 * exp(-2. * d))
            * (.71 + .33 * light);
        #endif
        alpha *= 1. - smoothstep(1.65, 2.45, r);
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }`,
  })
  // The opaque sphere masks the interior. Draw before transparent rings so
  // their invisible texels cannot truncate the glow in the orbital view.
  const halo = mesh(root, new T.PlaneGeometry(5, 5), material)
  halo.renderOrder = -1
  return halo
}
function planet(scene, i, tex) {
  const root = group(scene),
    tilt = group(root)
  tilt.rotation.z = [0.13, 0, -0.08, -0.32, -0.36, -0.07, 0.39, 1.7,-.45,0][i]
  let body = mesh(
    tilt,
    new T.SphereGeometry(1, 120, 80),
    new T.ShaderMaterial({
      uniforms: {
        albedo: { value: tex },
        sunlight: { value: sunlight },
        tint: { value: new T.Color(tints[i]) },
        star: { value: i === 0 ? 1 : 0 },
      },
      vertexShader: `varying vec2 st; varying vec3 n;void main(){st=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D albedo;uniform vec3 tint,sunlight;uniform float star;varying vec3 n;varying vec2 st;
  void main(){
  vec3 N=normalize(n);
  float edge=pow(1.-abs(N.z),3.);
  vec3 color=texture2D(albedo,st).rgb;
  float diff=dot(N,sunlight);
  color*=.064+1.4*smoothstep(-.38,.83,diff);
  color+=edge*(.48*tint+.06)*(.64+max(0.,diff));
  if(star>.5)color=texture2D(albedo,st).rgb*vec3(1.55,1.14,1.)+vec3(1.,.73,.23)*edge;
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
  }`,
    }),
  )
  body.rotation.y = i === 3 ? -0.85 : i === 5 ? -2.78 : 0
  let ring = null
  if (i === 6 || i === 7) {
    ring = mesh(
      tilt,
      new T.RingGeometry(1.19, 2.15, 224),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p;
    void main(){float r=length(p);float band=.7+.17*sin(57.*r)+.09*sin(r*262.)+.09*cos(314.*r);
    float light=1.-smoothstep(.18,.85,p.x)*step(0.,p.y)*.45;
    gl_FragColor=vec4(${i === 6 ? 'vec3(1.,.87,.69)' : 'vec3(.6,.96,1.)'}*light*(.64+.45*band),${i === 6 ? '(r>1.79&&r<1.85?.12:1.)*band*smoothstep(1.19,1.48,r)' : 'r>1.58&&r<1.63?.36:.0'});}`,
      }),
    )
    ring.rotation.x = i === 6 ? 1.225 : 1.43
  }
  const halo = i === 9 ? null : atmosphere(root, i)
  return { root, body, halo, ring }
}
// Render all the paths and the asteroid belt in the orbital plane. Their
// buffers are persistent, so orbiting the camera only changes matrices.
function makePaths(plane){
 const circle = new T.BufferGeometry().setFromPoints(Array.from({length:384},(_,j)=>{
   const a=tau*j/384
   return new T.Vector3(Math.cos(a), Math.sin(a),0)
 }))
 const paths=planets.map((_,i)=>{
   const line=new T.LineLoop(circle,new T.LineBasicMaterial({
    color:i===3?0x63ddff:i===9?0xc7dfff:0xd1efff,transparent:true,opacity:i===3?.7:i===9?.52:.29,depthWrite:false
   }))
   plane.add(line)
   line.visible=i>0
   return line
 })
 let seed=91
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const positions=[],sizes=[]
 for(let i=0;i<5900;i++){
   const a=random()*tau,r=1+(random()+random()-1)*.071
   positions.push(Math.cos(a)*r,Math.sin(a)*r,(random()-.5)*.023)
   sizes.push(.75+random()**4*3.25)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('diameter',new T.Float32BufferAttribute(sizes,1))
 const pointSize={value:1}
 const belt=new T.Points(geo,new T.ShaderMaterial({
   uniforms:{pointSize},transparent:true,depthWrite:false,
   vertexShader:`uniform float pointSize; attribute float diameter; void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=diameter*pointSize;}`,
   fragmentShader:`void main(){gl_FragColor=vec4(.83,.86,.94,.6*(1.-smoothstep(.28,.5,length(gl_PointCoord-.5))));}`
 }))
 plane.add(belt)
 return {paths,belt,pointSize}
}
export async function solar(open){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,-50000,50000)
 cam.position.z=4000
 const plane=group(scene)
 const {paths,belt,pointSize}=makePaths(plane)
 const loader=new T.TextureLoader()
 const skyImage = new Image()
 skyImage.src = galaxy
 const fullUrls=[p0,p1,p2,p3,p4,p5,p6,p7,p8,moonUrl]
 // The web atlas uses 768px overview textures. Planet detail upgrades to original-resolution textures on demand.
 const previewUrls=typeof __WEB_SOLAR_PREVIEWS__!=='undefined'?__WEB_SOLAR_PREVIEWS__:null
 const [textures,height]=await Promise.all([
  Promise.all((previewUrls||fullUrls).map(url=>loader.loadAsync(url))),
  previewUrls?Promise.resolve(null):loader.loadAsync(moonHeight),
  skyImage.decode().catch(()=>{})
 ])
 const bodies=textures.map((map,i)=>{
   map.colorSpace=T.SRGBColorSpace
   const b=planet(scene,i,map)
   if(i===9){
     b.body.material=new T.MeshStandardMaterial({map,bumpMap:height,bumpScale:.038,roughness:1})
     b.body.rotation.y=-pi/2
   }
   const label=document.createElement('button')
   label.className='planetLabel'
   label.dataset.planet=i
   label.setAttribute('aria-label',planets[i].name+'，查看星球知识')
   label.innerHTML=i===3?'地球 <span>进入探索 ›</span>':planets[i].name
   label.onclick=()=>open(i)
   $('#planetLabels').append(label)
   return {...b,label,i,center:new T.Vector3(),size:0}
 })
 const detailLoads=new Map()
 function upgradeDetail(id){
   if(!previewUrls||id<0||detailLoads.has(id))return
   const task=Promise.all([loader.loadAsync(fullUrls[id]),id===9?loader.loadAsync(moonHeight):Promise.resolve(null)]).then(([map,bump])=>{
     map.colorSpace=T.SRGBColorSpace
     const mat=bodies[id].body.material
     const previous=mat.uniforms?.albedo?.value||mat.map
     if(mat.uniforms?.albedo)mat.uniforms.albedo.value=map
     else{mat.map=map; if(bump)mat.bumpMap=bump; mat.needsUpdate=true}
     previous?.dispose()
   }).catch(()=>detailLoads.delete(id)) // Keep the overview texture if a detail request fails; retry on next view.
   detailLoads.set(id,task)
 }
 scene.add(new T.AmbientLight(0xc3d3ff,.53))
 const light=new T.DirectionalLight(0xfff6e5,4.8)
 light.position.set(-.82,.41,.62)
 scene.add(light)
 $('#planetary').style.backgroundImage='url('+galaxy+')'
 let w,h,portrait,mode='atlas',focus=-1,speed=1,days=0,paused=false
 let azimuth=0,elevation=0,spin=0,tip=0,zoom=1,goal=1,offsetX=0,offsetY=0,anchorX=0,anchorY=0
 let homePitch,vertical,moonRadius,atlasArea=null
 let focusArea=null,focusAreaTime=-Infinity,focusFit=0,focusFitId=-1
 const ringQ=new T.Quaternion(),ringX=new T.Vector3(),ringY=new T.Vector3()
 const lessonPanel=$('#lesson')
 function updateFocusArea(){
   if(mode!=='focus'||!w)return
   // Reserve actual control/card rectangles, including responsive safe-area
   // top and bottom margins. The same geometry works for phone and iPad.
   const header=document.querySelector('header').getBoundingClientRect()
   const card=lessonPanel.getBoundingClientRect()
   const margin=Math.max(10,Math.min(24,w*.022))
   let left=margin,right=w-margin,top=Math.max(margin,header.bottom+margin*.65),bottom=h-margin
   if(portrait)bottom=Math.min(bottom,card.top-margin*.65)
   else right=Math.min(right,card.left-margin*.8)
   if(right-left<40||bottom-top<40)return
   focusArea={x:(left+right)/2,y:(top+bottom)/2,width:right-left,height:bottom-top}
   focusAreaTime=performance.now()
 }
 if(typeof ResizeObserver!=='undefined'){
   const observer=new ResizeObserver(updateFocusArea)
   observer.observe(lessonPanel)
   observer.observe(document.querySelector('header'))
 }
 function fitFocusedBody(body,dt){
   if(!focusArea||performance.now()-focusAreaTime>180)updateFocusArea()
   const area=focusArea||{x:portrait?w/2:w*.27,y:portrait?h*.3:h*.5,width:portrait?w*.9:w*.47,height:portrait?h*.45:h*.8}
   const i=body.i
   // Match the visible sphere and limb lighting. The bright solar glow needs
   // extra room; its faint feathered tail intentionally continues into space.
   let extentX=i===0?1.34:i===9?1.02:1.075
   let extentY=extentX
   if(body.ring){
     body.ring.getWorldQuaternion(ringQ)
     ringX.set(1,0,0).applyQuaternion(ringQ)
     ringY.set(0,1,0).applyQuaternion(ringQ)
     const ringRadius=i===6?2.15:1.66
     extentX=Math.max(extentX,ringRadius*Math.hypot(ringX.x,ringY.x))
     extentY=Math.max(extentY,ringRadius*Math.hypot(ringX.y,ringY.y))
   }
   const wanted=Math.max(8,Math.min(area.width/(2*extentX),area.height/(2*extentY))*.98)
   if(focusFitId!==i||!focusFit||wanted<focusFit||matchMedia('(prefers-reduced-motion:reduce)').matches){
      focusFit=wanted;focusFitId=i
   }else focusFit+=(wanted-focusFit)*(1-Math.exp(-Math.max(.012,dt)*10))
   body.root.position.set(area.x-w/2,h/2-area.y,0)
   body.root.scale.setScalar(focusFit*zoom)
 }


 function layout(){
   if(!w)return
   const motion=mode==='motion'
   // The static directory keeps a few quiet arcs and the Earth-Moon orbit
   // as spatial context. Full orbital paths + belt stay in the public demo.
   plane.visible=mode!=='focus'
   belt.visible=motion
   for(let i=0;i<paths.length;i++){
     paths[i].visible=motion?i>0:[3,5,8,9].includes(i)
     paths[i].material.opacity=motion?(i===3?.7:i===9?.52:.29):(i===9?.25:.085)
   }
   if(mode==='focus')return
   const ratio=motion?h*.79/w:portrait?.5*h/w:.69
   homePitch=Math.acos(Math.min(.79,ratio))
   vertical=ratio/Math.cos(homePitch)
   if(!motion){
     const head=document.querySelector('header').getBoundingClientRect()
     const dock=$('#spaceTools').getBoundingClientRect()
     const caption=$('#caption').getBoundingClientRect()
     const margin=Math.max(9,Math.min(28,w*.028))
     const top=Math.max(head.bottom+10,70)
     const bottom=Math.min(dock.top-8,caption.height>0?caption.top-8:h-95)
     const rows=portrait?[[0,1,2],[3,4,5],[6,7,8]]:[[0,1,2,3,4],[5,6,7,8]]
     const rowHeight=Math.max(45,(bottom-top)/rows.length)
     atlasArea={top,bottom,left:margin,right:w-margin}
     const proportions=[.42,.12,.18,.27,.15,.33,.205,.19,.195]
     const verticalLimits=[.35,.11,.17,.24,.15,.27,.20,.19,.19]
     rows.forEach((row,j)=>{
       const cell=(w-2*margin)/row.length
       row.forEach((id,k)=>{
         const b=bodies[id]
         const x=margin+(k+.5)*cell
         const y=top+(j+.36)*rowHeight
         b.center.set(x-w*.5,(h*.5-y)/ratio,0)
         b.size=Math.min(cell*proportions[id],rowHeight*verticalLimits[id])
         b.labelTop=top+(j+.82)*rowHeight-24
         b.radius=b.center.distanceTo(bodies[0].center)
         paths[id].position.copy(bodies[0].center)
         paths[id].scale.setScalar(b.radius)
       })
     })
     const earth=bodies[3].size
     bodies[9].size=Math.max(7,earth*.30)
     moonRadius=earth*(portrait?1.75:1.64)
   }else{
     atlasArea=null
     const sizes=[.053,.012,.019,.021,.016,.035,.026,.022,.021]
     for(let i=0;i<=8;i++){
       const b=bodies[i]
       b.size=Math.min(w,h)*sizes[i]
       b.radius=i?(i+1)*.052*w:0
       if(!i)b.center.set(0,0,0)
       paths[i].position.copy(bodies[0].center)
       paths[i].scale.setScalar(b.radius)
     }
     belt.position.copy(bodies[0].center)
     belt.scale.setScalar((bodies[4].radius+bodies[5].radius)/2)
     const earth=bodies[3].size
     bodies[9].size=Math.max(5,earth*.43)
     moonRadius=Math.max(earth*2.18,17)
   }
   paths[9].scale.set(moonRadius,moonRadius/vertical,1)
 }
 function resize(){
  w=innerWidth;h=innerHeight;portrait=w/h<.93
  cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix()
  layout()
  focusArea=null;focusFit=0
  updateFocusArea()
 }
 function reset(){
  spin=tip=azimuth=elevation=offsetX=offsetY=anchorX=anchorY=0
  goal=zoom=1
  for(const b of bodies)b.root.rotation.set(0,0,0)
 }
 function labels(){
   if(mode==='motion'){for(const b of bodies)b.label.hidden=true;return}
   const occupied=[]
   const compact=w<=720
   const home=Math.abs(azimuth)<.035&&Math.abs(elevation)<.035&&Math.abs(zoom-1)<.025&&Math.abs(offsetX)+Math.abs(offsetY)<3
   const area=atlasArea||{top:70,bottom:h-100,left:8,right:w-8}
   for(const id of [0,1,2,3,4,5,6,7,8,9]){
     const b=bodies[id],{root,label}=b,r=root.scale.x
     const x=w*.5+root.position.x,y=h*.5-root.position.y
     const half=compact?34:43,high=48
     const gap=(id===6?1.24:1)*r-7
     const spots=[]
     if(home&&id!==9)spots.push([x,Math.min(area.bottom-high+3,y+r*(id===6?1.24:1)-6)])
     if(home&&id===9)spots.push([x+half+r-5,Math.max(area.top-3,y-high*.5+5)],[x,y-r-high+8],[x+half*.65,y+4])
     spots.push([x,y+gap],[x,y-gap-high],[x+gap+half,y-high/2],[x-gap-half,y-high/2])
     let ok=false
     if(x+r>0&&x-r<w&&y+r>0&&y-r<h)for(let [u,v] of spots){
       u=clamp(u,half+area.left,area.right-half)
       if(v<area.top-6||v+high>area.bottom+5||Math.abs(u-x)>Math.max(half+r+18,w*.13))continue
       if(occupied.some(([a,b,c,d])=>Math.abs(u-a)<half+c-7&&v<b+d-7&&v+high>b+7))continue
       // Allow the transparent hit target to overlap its own planet's edge,
       // but keep visible lettering away from other bodies or Saturn's ring.
       if(bodies.some(({root:o,i})=>i!==id&&Math.hypot(Math.max(0,Math.abs(w*.5+o.position.x-u)-half+10),Math.max(0,Math.abs(h*.5-o.position.y-v-high*.5)-10))<o.scale.x*(i===6?1.22:.82)))continue
       occupied.push([u,v,half,high])
       label.style.transform='translate3d('+u+'px,'+v+'px,0) translateX(-50%)'
       ok=true;break
     }
     if(label.hidden===ok)label.hidden=!ok
   }
 }
 function update(t,dt){
   if(mode==='motion'&&!paused)days+=dt*speed*19
   const old=zoom
   zoom*=Math.exp(Math.log(goal/zoom)*-Math.expm1(-dt*13))
   if(Math.abs(zoom-goal)<.0002)zoom=goal
   if(mode!=='focus'){
     // Keep the point under the pointer stationary while magnifying.
     const change=zoom/old
     offsetX=anchorX+(offsetX-anchorX)*change
     offsetY=anchorY+(offsetY-anchorY)*change
     offsetX=clamp(offsetX,-w*.5*Math.max(0,zoom-1),w*.5*Math.max(0,zoom-1))
     offsetY=clamp(offsetY,-h*.5*Math.max(0,zoom-1),h*.5*Math.max(0,zoom-1))
   }
   azimuth+=spin*dt;elevation=clamp(elevation+tip*dt,-1.52,1.52)
   spin*=Math.exp(-dt*8);tip*=Math.exp(-dt*8)
   if(mode!=='focus'){
    if(mode==='motion')for(let i=1;i<=8;i++){
     const angle=days*tau/planets[i].days-.46-i*2.4
     bodies[i].center.set(Math.cos(angle)*bodies[i].radius,Math.sin(angle)*bodies[i].radius,0)
    }
    const moonAngle=mode==='motion'?days*tau/planets[9].days+.3:portrait?1.00:.82
    paths[9].position.copy(bodies[3].center)
    bodies[9].center.set(moonRadius*Math.cos(moonAngle),moonRadius*Math.sin(moonAngle)/vertical,0).add(bodies[3].center)
    plane.position.set(offsetX,offsetY,0)
    plane.rotation.set(homePitch+elevation,0,azimuth,'XYZ')
    plane.scale.set(zoom,zoom*vertical,zoom)
    plane.updateMatrixWorld(true)
    pointSize.value=Math.sqrt(zoom)*Math.min(devicePixelRatio,2)
    const moon=bodies[9].body
    moon.rotation.set(homePitch+elevation,0,azimuth+moonAngle)
   }
   for(const entry of bodies){
     const {root,body,halo,label,i,center,size}=entry
     root.visible=mode!=='focus'||focus===i
     if(mode==='focus')label.hidden=true
     if(!root.visible)continue
     if(!paused&&i!==9)body.rotation.y+=(i===2||i===7?-1:1)*dt*(i===0?.023:.088)
     if(i===0)halo.material.uniforms.spin.value=t*.014
     if(mode==='focus'){
      root.rotation.set(elevation,azimuth,0)
      fitFocusedBody(entry,dt)
     }else{
      root.position.copy(center).applyMatrix4(plane.matrixWorld)
      root.scale.setScalar(size*zoom)
     }
   }
   if(mode!=='focus')labels()
 }
 return {scene,cam,resize,reset,update,
  get mode(){return mode},
  select(m,id=-1){
   mode=m;focus=id;paused=false
   if(mode==='focus')upgradeDetail(id)
   focusArea=null;focusFit=0;focusFitId=-1
   layout();reset();updateFocusArea()
   bodies[9].body.rotation.set(0,-pi/2,0)
  },
  pause(){return paused=!paused},
  setSpeed(value){speed=value},
  hit(x,y){
    if(mode==='focus')return -1
    let best=-1,z=-Infinity
    for(const {root,i} of bodies){
      const rx=x-w/2-root.position.x,ry=h/2-y-root.position.y,r=root.scale.x
      const ring=i===6?Math.hypot(rx*Math.cos(.39)+ry*Math.sin(.39),(ry*Math.cos(.39)-rx*Math.sin(.39))/.339)/r:0
      if((Math.hypot(rx,ry)<Math.max(mode==='motion'?(i===9?14:17):24,r)||ring>1.23&&ring<2.17)&&root.position.z>z){
        z=root.position.z;best=i
      }
    }
    return best
  },
  stop(){spin=tip=0},
  drag(dx,dy,dt){
    const k=mode==='focus'?.01:pi/Math.max(350,Math.min(w,h)*1.16*Math.sqrt(zoom))
    const a=dx*k,b=dy*k
    azimuth+=a;elevation=clamp(elevation+b,-1.52,1.52)
    spin=clamp(a/dt,-2,2);tip=clamp(b/dt,-2,2)
  },
  zoom(f,x=w/2,y=h/2){
   anchorX=x-w/2;anchorY=h/2-y
   goal=clamp(goal*f,.58,mode==='focus'?2.1:mode==='motion'?6:4)
  }
 }
}
