import * as T from 'three'
import { clamp, mesh, pi, V } from './util'
import demUrl from '../assets/elevation.jpg'
import cloudUrl from '../assets/modis.jpg'
import colorUrl from '../assets/world.jpg'
import coastUrl from '../assets/relief.png'

// Advect a NASA Blue Marble satellite cloud mosaic and its shadow together.
export let weatherMap
const skyNoise = `
 uniform sampler2D weather;
 uniform float wind;
 float vapor(vec2 uv){
  float lat=(uv.y-.5)*3.14159;
  float flow=.38-.48*cos(5.*lat);
  vec2 drift=vec2(.17*sin(wind*flow*5.),.001*sin(17.*lat+wind*14.));
  return texture2D(weather,uv-drift).r;
 }`
const tileVert = `
  uniform sampler2D dem,coast;
  uniform float gain,lod;
  attribute vec2 tile;
  varying vec2 st;
  varying vec3 normalV,eastV;
  void main(){
    st=(tile+uv)/vec2(24.,12.);
    vec2 angle=(st-.5)*vec2(6.2831853,3.14159265);
    vec3 n=vec3(sin(angle.x)*cos(angle.y),sin(angle.y),cos(angle.x)*cos(angle.y));
    float height=textureLod(dem,st,lod).r;
    float shelf=smoothstep(0.,.14,textureLod(coast,st,max(0.,lod-1.8)).r);
    vec4 pt=modelViewMatrix*vec4(n*(1.+height*gain+.003*shelf),1.);
    normalV=normalize(normalMatrix*n);
    eastV=normalize(normalMatrix*vec3(cos(angle.x),0.,-sin(angle.x)));
    gl_Position=projectionMatrix*pt;
  }`
const tileFrag =
  skyNoise +
  `
 uniform sampler2D earth,dem;
 uniform float detail,opacity,gain;
 varying vec2 st;
 varying vec3 normalV,eastV;
 void main(){
   // Estimate slopes in the geographic tangent plane. The lighting follows
   // the elevation map independently of the current triangle size.
   vec3 up=normalize(normalV),east=normalize(eastV),north=cross(up,east);
   float radius=max(1.2,5400.*fwidth(st.x)*.62);
   vec2 d=vec2(radius)/vec2(5400.,2700.);
   float dx=texture2D(dem,st+vec2(d.x,0.)).r-texture2D(dem,st-vec2(d.x,0.)).r;
   float dy=texture2D(dem,st+vec2(0.,d.y)).r-texture2D(dem,st-vec2(0.,d.y)).r;
   dx/=max(.32,sin(st.y*3.1415926));
   vec3 n=normalize(up-(east*dx+north*dy)*gain*350./radius);
   vec3 albedo=texture2D(earth,st).rgb;
   float h=texture2D(dem,st).r;
   // Separate sunlit ridgelines, cool shaded slopes and snow above the treeline.
   float alpine=smoothstep(.21,.71,h);
   float snow=smoothstep(.79,.99,h+.13*abs(st.y-.5));
   vec3 rock=mix(vec3(.33,.20,.098),vec3(.42,.36,.315),alpine);
   rock=mix(rock,vec3(.79,.87,.96),snow);
   albedo=mix(albedo,rock,(.33+.61*detail)*smoothstep(.18,.47,h));
   vec3 light=normalize(mix(vec3(-.49,.69,.65),vec3(-.86,.35,.39),detail));
   float sun=max(0.,dot(n,light));
   vec3 lit=albedo*(vec3(.41,.5,.65)+vec3(1.,.95,.78)*sun*1.12);
   lit*=1.-opacity*.19*vapor(st+vec2(-.001,.001));
   float horizon=pow(1.-clamp(up.z,0.,1.),3.);
   lit=mix(lit,vec3(.19,.75,.97),horizon*.68);
   gl_FragColor=vec4(lit,1.);
   #include <colorspace_fragment>
 }`
export async function earthSurface(world, point) {
  const load = new T.TextureLoader()
  const [earth, dem, weather, coast] = await Promise.all(
    [colorUrl, demUrl, cloudUrl, coastUrl].map((x) => load.loadAsync(x)),
  )
  for (let t of [earth, dem, weather, coast]) {
    t.wrapS = T.RepeatWrapping
    t.anisotropy = t === earth ? 4 : 1
  }
  weather.wrapT = T.RepeatWrapping
  weatherMap = weather
  earth.colorSpace = T.SRGBColorSpace
  const uniforms = {
    earth: { value: earth },
    dem: { value: dem },
    weather: { value: weather },
    coast: { value: coast },
    wind: { value: 0 },
    lod: { value: 1.7 },
    gain: { value: 0.08 },
    opacity: { value: 1 },
    detail: { value: 0 },
  }
  const mat = new T.ShaderMaterial({ uniforms, vertexShader: tileVert, fragmentShader: tileFrag })
  const centers = []
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 24; x++)
      centers.push({ x, y, p: point((x + 0.5) * 15 - 180, (y + 0.5) * 15 - 90, 1.025) })
  // All visible tiles share one indexed grid and one draw call per frame.
  const grids = [17, 30, 54, 96, 168, 224].map((n) => {
    const plane = new T.PlaneGeometry(1, 1, n, n)
    const geo = new T.InstancedBufferGeometry()
    geo.index = plane.index
    geo.setAttribute('position', plane.attributes.position)
    geo.setAttribute('uv', plane.attributes.uv)
    geo.setAttribute(
      'tile',
      new T.InstancedBufferAttribute(new Float32Array(centers.length * 2), 2).setUsage(
        T.DynamicDrawUsage,
      ),
    )
    return geo
  })
  const surface = mesh(world, grids[0], mat)
  surface.frustumCulled = false
  const clouds = mesh(
    world,
    new T.SphereGeometry(1.017, 192, 96).rotateY(-pi / 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;varying vec3 n;void main(){st=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        skyNoise +
        `
  varying vec2 st;varying vec3 n;uniform float opacity;
  void main(){
   float a=vapor(st),b=vapor(st+vec2(.0015,-.0025));

   float light=clamp(.8+.45*(a-b)+.16*dot(n,vec3(-.6,.7,.5)),.42,1.);
   gl_FragColor=vec4(vec3(.82,.92,1.)*light+vec3(.16),opacity*a*smoothstep(.03,.28,n.z));
   #include <colorspace_fragment>
  }`,
    }),
  )
  clouds.renderOrder = 2
  const sample = document.createElement('canvas')
  sample.width = sample.height = 1
  const ctx = sample.getContext('2d', { willReadFrequently: true })
  const value = (lon, lat) => {
    ctx.drawImage(dem.image, Math.floor((lon + 180) * 15), Math.floor((90 - lat) * 15), 1, 1, 0, 0, 1, 1)
    return ctx.getImageData(0, 0, 1, 1).data[0] / 255
  }
  const v = V()
  return {
    value,
    coast,
    update(t, zoom, r, w, h, tilt, moving) {
      const detail = T.MathUtils.smoothstep(zoom, 1.45, 6)
      uniforms.wind.value = t * 0.0019
      uniforms.opacity.value = .43 - .36 * detail
      uniforms.lod.value = clamp(Math.log2(6.2 / zoom), 0, 3)
      uniforms.gain.value =
        0.046 + 0.018 * T.MathUtils.smoothstep(zoom, 1, 4) - 0.031 * T.MathUtils.smoothstep(zoom, 4, 14)
      uniforms.detail.value = detail
      const level=zoom < 1.18 ? 0 : zoom < 2.3 ? 1 : zoom < 4 ? 2 : zoom < 7 ? 3 : zoom < 12 ? 4 : 5
      const geom=grids[moving?Math.max(0,level-1):level]
      let count = 0,
        extentX = w / (2 * zoom * r) + 0.24,
        extentY = (h * 0.52) / (zoom * r) + 0.24
      const ca = Math.cos(tilt),
        sa = Math.sin(tilt)
      for (const c of centers) {
        v.copy(c.p).applyQuaternion(world.quaternion)
        if (
          Math.abs(v.x) > extentX ||
          v.z * ca - v.y * sa < -0.24 ||
          Math.abs(v.y * ca + (v.z - 1) * sa) > extentY
        )
          continue
        geom.attributes.tile.setXY(count++, c.x, c.y)
      }
      geom.instanceCount = count
      geom.attributes.tile.needsUpdate = true
      surface.geometry = geom
      return uniforms.gain.value
    },
  }
}
