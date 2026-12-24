import { anemone, outcrop } from './reef-habitat'
import { stroke } from './habitat-shapes'
import { stone } from './biome'
import { landScene } from './land'
import * as T from 'three'
import { V, pi, tau, rand, clamp, mesh, group, batch, add, sun, sharedBallGeometry } from './util'
import { isPelagic } from './pelagic'
import { animal } from './animals'
import { phoneFraming } from './follow-framing'
const water = `
uniform float time;
varying vec3 world;
float hash(vec2 p){return fract(sin(dot(mod(p,100.),vec2(41.5,289.1)))*43758.54);}
float noise(vec2 p){
 vec2 q=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+vec2(1)),f.x),f.y);
}
float waves(vec2 p){
 float t=time*.27;
 p+=.48*vec2(sin(p.y*1.25+t),cos(p.x*1.4+t));
 float n=sin(p.x*3.1+t)+sin(p.y*3.5-t)+.8*cos(2.8*p.x+3.1*p.y+t);
 return pow(1.-min(1.,abs(n)*.62),5.);
}
`
const vert = `varying vec3 world;
void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`
function landscape(scene, zone, time, offshore, id) {
  let polar = ['ice', 'cold'].includes(zone),
    ice = zone === 'ice',
    kelp = zone === 'kelp',
    inland = zone === 'estuary' || zone === 'river',
    sea = zone === 'grass' || inland,
    reef = zone === 'reef',
    blue = zone === 'blue'
  let fog = new T.Color(
    zone === 'river'
      ? 0x496c56
      : zone === 'estuary'
        ? 0x467c75
        : polar
          ? 0x156187
          : kelp || sea
            ? 0x037f89
            : reef
              ? 0x007cac
              : blue
                ? 0x08498b
                : 0x035d9e,
  )
  scene.fog = new T.FogExp2(fog, inland ? (id === 47 ? 0.124 : 0.104) : offshore ? 0.095 : 0.072)
  scene.background = fog
  const uni = {
    time,
    fogTint: { value: fog },
    inland: { value: inland ? 1 : 0 },
    sand: {
      value: new T.Color(
        inland
          ? id === 47
            ? 0x938568
            : 0xb29d78
          : polar
            ? 0x4282a0
            : sea
              ? 0xa3c980
              : reef
                ? 0xffdf9b
                : 0x7095ab,
      ),
    },
  }
  mesh(
    scene,
    new T.SphereGeometry(95, 48, 32),
    new T.ShaderMaterial({
      uniforms: uni,
      vertexShader: vert,
      side: T.BackSide,
      depthWrite: false,
      fragmentShader:
        water +
        `
 uniform vec3 fogTint; uniform float inland;
 void main(){
  vec3 d=normalize(world-cameraPosition);
  float u=d.y;vec3 sun=normalize(vec3(-.19,.49,-.86));
  float a=max(0.,dot(d,sun));
  vec3 col=fogTint*mix(.13,1.,smoothstep(-.54,.03,u));
  col=mix(col,mix(vec3(.018,.68,.91),fogTint*2.2,inland),smoothstep(.0,.57,u)*.85);
  vec2 p=(d.xz/max(.06,u))*3.+cameraPosition.xz*.45;
  float n=noise(p*1.3+time*.23)+.46*noise(p*3.3-time*.51);
  float caustic=(waves(p*.77)*.6+.22)*n*n;
  col+=(1.-.57*inland)*smoothstep(.12,.48,u)*caustic*vec3(.52,.88,1.);
  col+=vec3(.47,1.,1.)*(pow(a,16.)*.53+pow(a,120.)*.65)*(.33+max(0.,u));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,
    }),
  )
  const floorY = (x, z) =>
    (offshore ? (kelp ? -4.15 : -7.1) : -3) +
    0.23 * Math.sin(x * 0.72 + z * 0.5) +
    0.16 * Math.cos(x * 0.35 - z * 0.84)
  const ground = new T.PlaneGeometry(100, 100, 170, 170).rotateX(-pi / 2),
    pts = ground.attributes.position
  for (let i = 0; i < pts.count; i++) pts.setY(i, floorY(pts.getX(i), pts.getZ(i)))
  mesh(
    scene,
    ground,
    new T.ShaderMaterial({
      uniforms: uni,
      vertexShader: vert,
      fragmentShader:
        water +
        `
 uniform vec3 fogTint,sand;uniform float inland;
 void main(){
 vec2 p=world.xz;
 float dist=length(world-cameraPosition);
 float n=noise(p*1.74);
 float ripple=sin(p.y*19.+sin(p.x*4.+p.y*5.)+n*3.)*.05;
 vec3 col=sand*(.6+ripple+.36*n+.07*noise(p*59.)+(1.-.74*inland)*(.45*waves(p*1.37)+.24*waves(p*2.1)));
 col*=.98-.46*exp(-dot(p,p)*.62);
 gl_FragColor=vec4(mix(col,fogTint,1.-exp(-(.006+.01*inland)*dist*dist)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  // Thin shafts scatter sunlight in front of distant scenery.
  let shafts = mesh(
    scene,
    new T.SphereGeometry(60, 24, 24),
    new T.ShaderMaterial({
      uniforms: uni,
      side: T.BackSide,
      vertexShader: vert,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fragmentShader:
        water +
        `
 void main(){
 vec3 d=normalize(world-cameraPosition);
 float angle=atan(d.x+.27,1.4-d.z);
 float coord=angle*78./(1.31-d.y)+time*.18;
 float n=noise(vec2(coord,.05*time))*noise(vec2(coord*.24,1.));
 gl_FragColor=vec4(.55,.92,1.,pow(n,2.)*.51*smoothstep(-.64,.45,d.y));}`,
    }),
  )
  shafts.renderOrder = 2
  sun(scene, 2.75, -3, 7, 4)
  scene.add(new T.HemisphereLight(0xd6ffff, 0x57879c, 1.32))
  add(scene, new T.DirectionalLight(0x80fcff, 2.6), 0, 3, -4)
  let spot = V(-0.46, -1.34, -1.97)
  const rocks = [],
    tips = [],
    arms = [],
    leaves = [],
    sponges = [],
    schools = []
  const put = (arr, p, c, x, y, z, s, h = s, d = s) => {
    let o = group(p, x, y, z)
    o.scale.set(s, h, d)
    arr.push([o, c])
    return o
  }
  const colors = reef ? [0xbd4836, 0xcb7144, 0xc67172, 0xd3a25a, 0x915f85] : [0x8f53aa, 0xbf6b82, 0xf7ae6e]
  function branch(parent, c, len, r, depth) {
    put(arms, parent, c, 0, len / 2, 0, r, len, r)
    put(tips, parent, depth ? c : 0xffd5a4, 0, len, 0, r * 0.78)
    if (!depth) return
    for (let s of [-1, 1]) {
      let child = group(parent, 0, len * (0.55 + rand() * 0.45), 0)
      child.rotation.set(rand() * 0.66 - 0.33, rand() * 0.6, s * (0.18 + rand() * 0.57))
      branch(child, c, len * (0.5 + rand() * 0.4), r * 0.74, depth - 1)
    }
  }
  function garden(x, z, size, near = false) {
    const y = floorY(x, z),
      p = group(new T.Group(), x, y - 0.13, z)
    // Keep the portrait camera's line of sight open along each swimming route.
    if (inland) size = Math.min(size, 0.52 + 0.49 * T.MathUtils.smoothstep(Math.hypot(x, z - 3.89), 5, 11))
    if (id === 3 && Math.hypot(x, z - 3.89) < 11) size = Math.min(size, 0.55)
    if ((id === 10 || id === 17) && Math.hypot(x, z) < 9) size = Math.min(size, 0.51)
    const nearChannel = [1, 2, 6, 13, 18, 19].includes(id) && Math.hypot(x, z) < (id === 18 ? 11 : 6)
    p.scale.setScalar(nearChannel ? Math.min(size, id === 6 ? 0.29 : 0.44) : size)
    p.rotation.y = rand() * tau
    const rock = put(
      rocks,
      p,
      inland ? 0x746958 : polar ? 0x386381 : kelp ? 0x46575a : 0x676585,
      0,
      0.09,
      0,
      1,
      0.45 + rand() * 0.6,
      0.78,
    )
    rock.rotation.y = rand()
    if (!polar && !inland && (reef || rand() < (kelp || sea ? 0.1 : 0.23))) {
      for (let i = 0; i < (near ? 5 : 3); i++) {
        let a = group(p, rand() * 1.44 - 0.72, 0.39 + rand() * 0.25, rand() - 0.5)
        a.rotation.y = rand() * pi
        branch(
          a,
          colors[Math.floor(rand() * colors.length)],
          0.42 + rand() * 0.51,
          0.062 + rand() * 0.041,
          near ? 4 : 3,
        )
      }
      for (let i = 0; i < 8; i++) {
        let f = put(
          sponges,
          p,
          i % 2 ? 0x855d6d : 0xd98144,
          rand() - 0.5,
          0.5,
          rand() * 0.4 + 0.57,
          0.09 + rand() * 0.11,
          0.5 + rand() * 0.58,
          0.14,
        )
        f.rotation.z = rand() - 0.5
      }
    }
    if (!polar && zone !== 'open') {
      for (let j = 0; j < (sea ? 4 : 2); j++) {
        let patch = group(p, rand() * 2 - 1, 0.12, rand() * 2 - 1)
        for (let i = 0; i < 12; i++) {
          let tall = (inland ? 0.84 : kelp ? 2.8 : sea ? 1.2 : 0.65) * (0.4 + rand())
          let f = put(
            leaves,
            patch,
            [0x1a694d, 0x598544, 0x95a74a, 0x30795b][i % 4],
            rand() * 0.5 - 0.25,
            0,
            rand() * 0.55 - 0.275,
            0.07 + rand() * 0.05,
            tall,
            0.055,
          )
          f.rotation.set(rand() - 0.5, rand() * pi, rand() - 0.5)
        }
      }
    }
    if (ice && rand() < 0.5) {
      put(
        rocks,
        new T.Group(),
        0xbbfcff,
        x,
        5.8 + rand() * 1.73,
        z,
        2 + rand() * 4,
        1 + rand(),
        2 + rand() * 2,
      )
    }
  }
  for (let i = 0; i < 110; i++) {
    let a = i * 2.4,
      r = 4.4 + Math.pow(rand(), 1.2) * 21
    garden(Math.cos(a) * r, Math.sin(a) * r, (0.55 + rand() * 0.88) * Math.min(r * 0.13, 1.62), r < 9)
  }
  for (let i = 0; i < 8; i++) {
    let a = (i * pi) / 4 + 0.34
    garden(3.3 * Math.cos(a), 3.3 * Math.sin(a), 0.83, true)
  }
  if (ice) {
    put(rocks, new T.Group(), 0xc9f7fe, 2.24, 5.05, -6.54, 3.84, 2.35, 3)
    spot = V(2.24, 2.75, -6.54)
  } else if (kelp || zone === 'cold') {
    garden(1.6, -4.5, 1.28, true)
    spot = V(1.6, kelp ? -0.2 : -1.8, -4.5)
  } else if (zone === 'open' || blue) spot = V(2, 1.55, -5)
  if (id === 1) anemone(scene, time)
  else if (reef && id !== 18) {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 0.44 * Math.sqrt(i)
      garden(r * Math.cos(a), -1.63 + r * Math.sin(a), 0.58, true)
    }
  } else if (sea) {
    for (let i = 0; i < 225; i++) {
      const a = i * 2.4,
        r = Math.sqrt(rand()) * 1.86,
        x = r * Math.cos(a),
        z = r * Math.sin(a) - 0.82
      const h = 1.61 - 0.57 * r + rand() * 0.56 + 0.16 * Math.sin(a * 5)
      const b = put(leaves, new T.Group(), i % 3 === 0 ? 0x8d9841 : 0x53904a, x, -3, z, 0.058, h, 0.011)
      b.rotation.set(rand() * 0.41 - 0.2, a, rand() * 0.79 - 0.4)
    }
  }
  if (id === 13) {
    for (const s of [-1, 1]) {
      stroke(scene, s === 1 ? 0x699439 : 0x416939, [
        [0.242, -1.21, -0.3, 0.047],
        [0.24 + 0.219 * s, -0.926, -0.368, 0.045],
        [0.32 + 0.39 * s, -0.543, -0.494, 0.029],
        [0.14 + 0.488 * s, -0.318, -0.46, 0.002],
      ])
    }
    // The curled tail is the pivot for a seahorse holding fast to a blade.
    stroke(scene, 0x609c48, [
      [0.48, -3.2, -0.32, 0.064],
      [0.242, -1.15, -0.3, 0.045],
      [0.08, -0.846, 0, 0.036],
      [0.052, -0.694, -0.219, 0.035],
      [-0.419, -0.448, -0.246, 0.033],
      [-0.527, -0.015, -0.312, 0.004],
    ])
  }
  if (id === 18 || id === 6) {
    const den = group(scene, id === 18 ? 1.21 : 0, -2.687, -0.247)
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4
      const rock = mesh(
        den,
        outcrop(j),
        new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true }),
        Math.cos(a) * 0.713,
        rand() * (id === 6 ? 0.18 : 0.38),
        Math.sin(a) * 0.657,
      )
      rock.scale.set(0.82, (id === 18 ? 1.49 : 0.73) * (0.69 + 0.29 * rand()), 0.82)
    }
    if (id === 18) {
      const lip = mesh(
        den,
        outcrop(15),
        new T.MeshStandardMaterial({ vertexColors: true }),
        0.112,
        1.63,
        -0.147,
      )
      lip.scale.set(0.718, 0.404, 0.532)
    }
  }
  if (id === 18) spot = V(1.33, -1.32, 0)
  const blade = new T.SphereGeometry(1, 6, 9).translate(0, 1, 0).scale(1, 0.5, 1)
  let mat = new T.MeshStandardMaterial({ side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   vec4 pt=instanceMatrix*vec4(transformed,1.);
   pt.x+=sin(time*1.32+pt.y*2.+pt.z)*position.y*position.y*.33;
   vec4 mvPosition=modelViewMatrix*pt;
   gl_Position=projectionMatrix*mvPosition;`,
      )
  }
  batch(scene, blade, leaves, mat)
  batch(scene, stone(), rocks, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 }))
  batch(scene, new T.CylinderGeometry(0.81, 1, 1, 6), arms)
  batch(scene, new T.IcosahedronGeometry(1, 1), tips)
  batch(
    scene,
    new T.CylinderGeometry(1, 0.59, 1, 10, 1, true),
    sponges,
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
  )
  // A shoal travels past the swimmer.
  const flock = group(scene)
  flock.scale.setScalar(offshore || inland || ice ? 0.35 : 0.58)
  for (let i = 0; i < 68; i++) {
    let x = rand() * 8 - 4,
      y = rand() * 2.5 - 1,
      z = rand() * 2 - 1,
      c = inland
        ? [0x91a79c, 0xbebea7, 0x78877b][i % 3]
        : polar
          ? 0x9acbd4
          : [0xffce29, 0x62cce2, 0xfe9532][i % 3]
    put(schools, new T.Group(), c, x, y, z, 0.205, 0.093, 0.051)
    put(schools, new T.Group(), c, x + 0.214, y, z, 0.047, 0.087, 0.026)
    for (let side of [-1, 1])
      put(schools, new T.Group(), 0x091426, x - 0.13, y + 0.018, z + 0.037 * side, 0.021)
  }
  batch(flock, new T.IcosahedronGeometry(1, 1), schools)
  const particles = new T.BufferGeometry(),
    v = []
  for (let i = 0; i < 1900; i++) v.push(rand() * 40 - 20, rand() * 13 - 4, rand() * 40 - 20)
  particles.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  let dots = new T.Points(
    particles,
    new T.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float time;
 void main(){
 vec3 p=position;
 p.y=mod(p.y+time*.18+4.,13.)-4.;
 p.x+=.55*sin(time*.47+p.y);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(20./-mv.z,1.,11.);}`,
      fragmentShader: `
 void main(){gl_FragColor=vec4(.77,1.,1.,.61*smoothstep(0.,.5,.5-length(gl_PointCoord-.5)));}`,
    }),
  )
  scene.add(dots)
  let bubbles = []
  for (let i = 0; i < 120; i++) {
    let s = 0.015 + rand() * 0.061
    put(
      bubbles,
      new T.Group(),
      0xbcf8ff,
      Math.sin((i % 4) * 1.6) * 4 + rand() * 0.93,
      rand() * 10 - 4,
      Math.cos((i % 4) * 1.6) * 4 + rand() * 0.74,
      s,
    )
  }
  const foam = batch(
    scene,
    new T.SphereGeometry(1, 10, 8),
    bubbles,
    new T.ShaderMaterial({
      uniforms: uni,
      vertexShader: `
 uniform float time; varying vec3 n;
 void main(){
 n=normalMatrix*normal;
 vec4 p=instanceMatrix*vec4(position,1.);
 p.y+=mod(instanceMatrix[3].y+time*.59+4.,10.)-4.-instanceMatrix[3].y;
 p.x+=.11*sin(p.y*3.);
 gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader: `
 varying vec3 n;
 void main(){gl_FragColor=vec4(.7,1.,1.,.04+pow(1.-abs(n.z),2.)+.85*smoothstep(.95,.994,dot(normalize(n),normalize(vec3(-.4,.53,.7)))));}`,
      transparent: true,
      depthWrite: false,
    }),
  )
  foam.frustumCulled = false
  return {
    spot,
    flock,
    update(t) {
      let a = -0.92 + t * 0.19
      flock.position.set(Math.cos(a) * 9, 1.13 + Math.sin(t * 0.57), Math.sin(a) * 9)
      flock.rotation.y = pi / 2 - a
    },
  }
}
export function dive(stop, walking = false) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(49, 1, 0.045, 135)
  const time = { value: 0 },
    subject = group(scene)
  const land = stop.land,
    env = land
      ? landScene(scene, stop.zone, subject, stop.id, time, walking)
      : landscape(scene, stop.zone, time, isPelagic(stop.id) && ![46, 47].includes(stop.id), stop.id)
  const swim = land ? null : animal(subject, stop.id)
  const reefFocus = {
    1: [-0.599, 0.041],
    2: [-1.049, 0.089],
    5: [-0.824, 0.04],
    6: [-0.33, 0.19],
    7: [0, 0.304],
    10: [-0.624, 0.037],
    12: [-0.64, 0.031],
    13: [-0.266, 0.548],
    17: [-0.636, 0.049],
    18: [-1.193, 0.06],
    19: [-0.627, 0.095],
  }[stop.id]
  const swimSize = {
    1: 3.1,
    2: 3.74,
    4: 3.93,
    5: 3.571,
    6: 3.657,
    7: 2.94,
    10: 3.459,
    12: 4.11,
    13: 2.915,
    17: 3.217,
    18: 3.89,
    19: 3.65,
    46: 3.62,
    47: 3.51,
  }[stop.id]
  const flow = V(),
    force = V(),
    targetPos = V()
  const startPitch =
    env.actor?.pitch ??
    (stop.id === 12
      ? 0.339
      : stop.id === 7
        ? 0.638
        : stop.id === 2
          ? 0.484
          : stop.id === 6
            ? 0.732
            : stop.id === 9
              ? 0.201
              : [3, 8].includes(stop.id)
                ? 0.112
                : stop.id === 27
                  ? 0.042
                  : land
                    ? 0.075
                    : stop.id === 12
                      ? 0.41
                      : 0.065)
  const entryY = { 1: -1.05, 2: -0.78, 6: -1.19, 18: -1.34, 19: -0.86 }[stop.id]
  if (entryY !== undefined) subject.position.y = entryY
  let swimAngle = 0,
    cruise = 0
  const companions = []
  const count = { 1: 1, 3: 2, 4: 1, 5: 3, 7: 3, 8: 2, 10: 3, 11: 2, 12: 1 }[stop.id] || 0
  for (let i = 0; i < count; i++) {
    let body = group(scene)
    body.userData.size = 0.54 + rand() * 0.39
    body.scale.setScalar(body.userData.size)
    companions.push({ body, animate: animal(body, stop.id, true) })
  }
  // A narrow viewport moves the follow camera farther away. Compensate
  // only on the subject so the riverbank keeps its normal depth haze.
  const subjectFog = { value: 1 }
  const riverAnimal = stop.id === 46 || stop.id === 47
  // Sunlight focused by the surface moves across both swimmers and reef.
  // Keep the spine-deformation hook installed by the animal rig.
  if (!land) {
    const seen = new Set(),
      focalMaterials = new Set()
    if (riverAnimal)
      subject.traverse((o) => {
        if (o.material) focalMaterials.add(o.material)
      })
    scene.traverse((obj) => {
      const mat = obj.material
      if (!mat?.isMeshStandardMaterial || seen.has(mat)) return
      seen.add(mat)
      const before = mat.onBeforeCompile,
        key = mat.customProgramCacheKey()
      const focusFog = focalMaterials.has(mat)
      mat.customProgramCacheKey = () => key + (focusFog ? '-river-subject' : '-caustic')
      mat.onBeforeCompile = function (shader, renderer) {
        before.call(this, shader, renderer)
        if (focusFog) {
          shader.uniforms.subjectFog = subjectFog
          shader.vertexShader =
            'uniform float subjectFog;\n' +
            shader.vertexShader.replace(
              '#include <fog_vertex>',
              `
            #include <fog_vertex>
            #ifdef USE_FOG
              vFogDepth *= subjectFog;
            #endif`,
            )
        }
        shader.uniforms.waterTime = time
        shader.vertexShader =
          'varying vec3 poolPosition;\n' +
          shader.vertexShader.replace(
            '#include <worldpos_vertex>',
            `
          #include <worldpos_vertex>
          poolPosition=(vec4(-mvPosition.xyz*mat3(viewMatrix),0.)).xyz;
          poolPosition=cameraPosition-poolPosition;`,
          )
        shader.fragmentShader =
          'varying vec3 poolPosition;uniform float waterTime;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          vec2 q=poolPosition.xz*3.1+poolPosition.y*vec2(.84,.67);
          float t=waterTime*.69;
          q+=.73*vec2(cos(q.y*.83+t),sin(q.x*.87+t));
          float lens=sin(2.1*q.x+t)+sin(2.45*q.y-t)+.72*cos(1.3*q.x+2.34*q.y+t);
          float lines=pow(max(0.,1.-.9*abs(lens)),4.);
          float topLight=max(dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)),0.);
          outgoingLight*=(.81+.23*topLight+.52*lines*(.23+topLight))*vec3(.93,1.,1.);
          #include <opaque_fragment>`,
          )
      }
    })
  }
  const landmarks = land
    ? env.landmarks
    : [
        { name: stop.zone, point: env.spot },
        { name: 'school', point: env.flock.position },
        { name: 'bubbles', point: V(-2.68, 0.4, -2.15) },
      ]
  let framing
  const projection = V(),
    ray = new T.Raycaster()
  const dir = V(),
    featureLook=V(),
    shiftDir=V(),
    look = V(),
    keys = new Set(),
    pad = { x: 0, y: 0 }
  const focusView = !!env.actor?.focus
  const pelagic = isPelagic(stop.id)
  const minDist = stop.id === 27 ? 0.235 : focusView ? 0.352 : pelagic ? 0.369 : 0.44
  const landYaw =
    env.actor?.yaw ??
    (focusView
      ? stop.id === 22
        ? -0.765
        : -0.443
      : stop.id === 27
        ? -0.116
        : [27, 45].includes(stop.id)
          ? -0.385
          : -0.73)
  const swimYaw =
    { 46: -0.323, 47: -0.449, 9: -0.934, 16: -0.586, 12: -1.295 }[stop.id] ?? (pelagic ? -0.268 : -0.43)
  let yaw = land ? landYaw : swimYaw,
    pitch = startPitch,
    dist = 1,
    target = 1,
    free = false,
    paused = false,
    t = 0
  function resize() {
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    framing?.invalidate()
  }
  function reset() {
    yaw = land ? landYaw : swimYaw
    pitch = startPitch
    target = 1
    free = false
    framing?.invalidate()
    keys.clear()
    pad.x = pad.y = 0
  }
  function toggle() {
    if (free) {
      reset()
      return
    }
    free = true
    cam.getWorldDirection(dir)
    yaw = Math.atan2(-dir.x, -dir.z)
    pitch = -Math.asin(dir.y)
  }
  function update(_, dt) {
    if (!paused) t += dt
    time.value = t
    if (land) env.actor.update(t, paused ? 0 : dt)
    else {
      env.update(t)
      companions.forEach(({ body, animate }, i) => {
        let jelly = stop.id === 7
        let a = (jelly ? 0.035 : 0.186) * t - 1.61 - i * 0.47
        let r = 6.3 + i * 0.58
        body.position.set(r * Math.cos(a), 0.52 + i * 0.55 + 0.32 * Math.sin(t + i * 2), r * Math.sin(a))
        body.rotation.y = pi / 2 - a
        // Let the shoal fade as it rounds the near side of the orbit.
        const behind = 1 - T.MathUtils.smoothstep(Math.sin(a + swimAngle), -0.48, 0.07)
        body.visible = behind > 0.015
        body.scale.setScalar(body.userData.size * behind)
        animate(t + i * 2.14, paused ? 0 : dt)
      })
      // Balance swimming thrust, quadratic drag, buoyancy and a weak restoring force.
      const pulse = swim(t, paused ? 0 : dt)
      if (!paused) {
        const jelly = stop.id === 7,
          cycle = t * (jelly ? 2.7 : 2)
        targetPos.set(0.54 * Math.cos(t * 0.65) - 0.18, 0.09 * Math.sin(t), 0.41 * Math.sin(0.56 * t))
        const id = stop.id
        // Local stations for bottom dwellers, open routes for cruising swimmers.
        if (id === 1)
          targetPos.set(
            0.481 * Math.sin(1.25 * t),
            -1.206 + 0.318 * Math.cos(t * 1.58),
            -0.313 + 0.34 * Math.cos(t),
          )
        if (id === 2)
          targetPos.set(
            0.45 * Math.sin(t * 0.56),
            -0.883 + 0.419 * Math.cos(t * 0.62),
            0.46 * Math.cos(t * 0.59),
          )
        if (id === 6) targetPos.set(0.131 * Math.cos(t * 0.54), -1.169 + 0.049 * Math.cos(t * 1.4), 0.083)
        if (id === 18) targetPos.set(-0.28 + 0.41 * Math.sin(t * 0.95), -1.34, 0.13)
        if (id === 19) targetPos.set(0.17 * Math.sin(t * 0.617), -0.915 + 0.269 * Math.sin(t * 0.67), 0.27)
        if (id === 7)
          targetPos.set(
            0.31 * Math.cos(t * 0.64),
            0.49 * Math.sin(t * 0.532) + 0.116 * Math.cos(2.7 * t),
            0.29 * Math.cos(0.49 * t),
          )
        if (id === 10 || id === 17) targetPos.y = -0.57 + 0.43 * Math.sin(t * (id === 10 ? 1.3 : 0.82))
        if (id === 5) targetPos.y = 0.744 * Math.sin(t * 1.05)
        if (id === 12) targetPos.y = 0.45 * Math.cos(t * 0.77)
        if (id === 12 || id === 5) subject.rotation.x = 0.165 * Math.sin(0.77 * t)
        if (isPelagic(id))
          targetPos.y =
            { 3: 0.48, 4: 0.53, 8: 0.381, 9: 0.163, 11: 0.396, 16: 0.229, 46: 0.46, 47: 0.331 }[id] *
            Math.sin(t * (id === 4 ? 0.55 : id === 47 ? 1.37 : 0.941))
        force.subVectors(targetPos, subject.position).multiplyScalar(2.4)
        force.y += jelly ? Math.max(0, Math.cos(cycle)) * 2.5 - 0.78 : 0.21 * Math.sin(cycle)
        force.x -= (pulse || 0) * 0.34
        force.addScaledVector(flow, -1.12 - 1.45 * flow.length())
        flow.addScaledVector(force, dt)
        subject.position.addScaledVector(flow, dt)
        subject.rotation.y = 0.29 * flow.z
        subject.rotation.z = -0.35 * flow.y
        if (id === 13) {
          const pivot = V(0.08, -0.846, 0)
          subject.rotation.set(0, 0, 0)
          subject.position.copy(pivot).sub(pivot.clone().applyQuaternion(subject.children[0].quaternion))
        }
        if ([3, 4, 5, 8, 9, 11, 12, 16, 46, 47].includes(stop.id)) {
          // Tail thrust against water resistance sets a moving track for pelagic swimmers.
          const drive = {
            3: 0.41,
            4: 0.19,
            5: 0.568,
            8: 0.318,
            9: 0.154,
            11: 0.233,
            12: 0.293,
            16: 0.376,
            46: 0.379,
            47: 0.43,
          }[id]
          const coast = 0.5 + 0.5 * Math.sin(t * (id === 4 ? 0.51 : id === 5 ? 1.74 : 0.86))
          const turn = id === 4 ? 6.1 : id === 9 ? 5.4 : id === 16 ? 4.76 : id === 5 ? 3.1 : 3.89
          cruise += dt * (drive * (0.81 + 0.38 * coast) + 0.46 * pulse - 0.76 * cruise * Math.abs(cruise))
          swimAngle += (dt * cruise) / turn
          subject.position.x = -turn * Math.sin(swimAngle)
          subject.position.z = turn * (1 - Math.cos(swimAngle))
          subject.rotation.y = swimAngle
          if (id === 46 || id === 47) {
            // Follow the slope of the swimming path at the start of a dive.
            subject.rotation.z = -0.56 * Math.atan2(flow.y, Math.max(0.65, cruise))
          }
          if (isPelagic(id)) subject.rotation.x = 0.057 + 0.083 * Math.sin(0.66 * t + id)
          flow.x = flow.z = 0
        }
      }
    }
    let move = +keys.has('w') - keys.has('s') - pad.y,
      side = +keys.has('d') - keys.has('a') + pad.x
    if (!free) {
      yaw += side * dt
      target = clamp(target - move * dt * 0.45, minDist, 1.86)
      dist += (target - dist) * dt * 8
      const size =
        swimSize ??
        env.actor?.size ??
        (focusView
          ? 3.26
          : pelagic
            ? 3.34
            : land
              ? [27, 45].includes(stop.id)
                ? 4.36
                : [24, 26, 27, 33, 34, 39, 43, 44, 45, 51, 52, 59, 61, 62].includes(stop.id)
                  ? 5.25
                  : 4.41
              : [6, 7, 13].includes(stop.id)
                ? 3.54
                : 4.04)
      let r =
        size *
        dist *
        Math.max(
          1,
          (stop.id === 27
            ? 1.14
            : focusView
              ? stop.id === 23
                ? 1.31
                : 1.16
              : pelagic
                ? 1.32
                : reefFocus
                  ? [2, 6, 12, 19].includes(stop.id)
                    ? 1.25
                    : 1.12
                  : 0.93) / cam.aspect,
        )
      dir.setFromSphericalCoords(r, pi / 2 - pitch, yaw + (land ? subject.rotation.y : swimAngle))
      look.copy(subject.position)
      look.y += land
        ? env.actor.aim - 0.12 - (cam.aspect < 0.8 ? 0.25 : 0)
        : cam.aspect < 0.8
          ? -0.28
          : -0.12
      // Long forward-pointing horns need extra room when grazing.
      if (env.actor?.lead) {
        look.x -= env.actor.lead * Math.cos(subject.rotation.y)
        look.z += env.actor.lead * Math.sin(subject.rotation.y)
      }
      if (focusView || pelagic || reefFocus) {
        const close = T.MathUtils.smoothstep(1 - dist, 0.045, 0.683)
        const pt = focusView
          ? env.actor.focus
          : projection
              .set(
                reefFocus?.[0] ?? (stop.id === 3 ? -1.05 : stop.id === 9 ? -1.12 : -1.065),
                reefFocus?.[1] ?? 0,
                0,
              )
              .applyEuler(subject.children[0].rotation)
        projection.copy(pt).applyQuaternion(subject.quaternion).add(subject.position)
        look.lerp(projection, close)
      }
      if (stop.id === 27) {
        const close = T.MathUtils.smoothstep(1 - dist, 0.055, 0.58)
        const faceX = -(env.actor.head.position.x + env.actor.offset - 0.22) * close
        look.x -= faceX * Math.cos(subject.rotation.y)
        look.z += faceX * Math.sin(subject.rotation.y)
        look.y +=
          (env.actor.head.position.y - env.actor.aim + 0.085 + (cam.aspect < 0.8 ? 0.25 : 0)) * close
      }
      // Only the narrow phone portrait view uses adaptive near framing.
      // Tablet, desktop and landscape retain the previously tuned camera.
      if(innerWidth<=540 && cam.aspect<.85){
        framing ||= phoneFraming(subject)
        const fitted=framing.measure(cam,dir,dt,performance.now())
        if(fitted){
          // Manual close-ups keep the established face/feature focus and
          // retain the original zoom gestures. At default zoom, frame the
          // whole posed animal. The near-depth bound keeps the camera out of
          // the model even if the user zooms in repeatedly.
          featureLook.copy(look)
          look.copy(subject.position)
            .addScaledVector(fitted.right,fitted.x)
            .addScaledVector(fitted.up,fitted.y)
            .addScaledVector(fitted.backward,fitted.z)
          const featureMix = T.MathUtils.smoothstep(1-dist,.04,.35)
          look.lerp(featureLook,featureMix)
          const shift=shiftDir.copy(featureLook).sub(subject.position).dot(fitted.backward)-fitted.z
          const near=Math.max(.2,fitted.near-shift*featureMix)
          r=Math.max(near,fitted.r*dist)
          dir.copy(fitted.backward).multiplyScalar(r)
        }
      }
      if (riverAnimal) subjectFog.value = Math.min(1, swimSize / r)
      cam.position.copy(look).add(dir)
      cam.position.y = land
        ? Math.max(
            stop.zone === 'wetland' ? 0.092 : -Infinity,
            env.height(cam.position.x, cam.position.z) + 0.26,
            cam.position.y,
          )
        : clamp(cam.position.y, -2.04, 4.4)
      cam.lookAt(look)
    } else {
      subjectFog.value = 1
      dir.setFromSphericalCoords(1, pi / 2 - pitch, yaw)
      cam.position
        .addScaledVector(dir, -dt * move * 3.1)
        .addScaledVector(V(Math.cos(yaw), 0, -Math.sin(yaw)), dt * side * 3)
      if (land) {
        cam.position.x = clamp(cam.position.x, -31, 31)
        cam.position.z = clamp(cam.position.z, -30, 34)
        cam.position.y += dt * (keys.has('e') - keys.has('q')) * 3
        const floor = Math.max(
          stop.zone === 'wetland' ? 0 : -Infinity,
          env.height(cam.position.x, cam.position.z),
        )
        cam.position.y = clamp(cam.position.y, floor + 0.54, floor + 13)
      } else {
        cam.position.y = clamp(cam.position.y + dt * (keys.has('e') - keys.has('q')) * 2, -1.83, 3.85)
        cam.position.clampLength(0, 15)
      }
      cam.lookAt(look.copy(cam.position).sub(dir))
      cam.updateMatrixWorld()
      for (let { el, point } of landmarks) {
        projection.copy(point).project(cam)
        let x = (1 + projection.x) * 0.5,
          y = (1 - projection.y) * 0.5
        el.hidden = projection.z >= 1 || projection.z < 0 || x < 0.09 || x > 0.9 || y < 0.15 || y > 0.76
        if (!el.hidden && !el.matches(':hover')) {
          el.style.left = x * 100 + '%'
          el.style.top = y * 100 + '%'
        }
      }
    }
    env.actor?.view?.(yaw, free)
    for (const { body } of companions) {
      const a = cam.position,
        b = body.position
      const along = b.dot(a) / a.lengthSq()
      // Keep the view of the main animal clear when orbiting on a narrow screen.
      body.visible =
        free || along < 0 || b.distanceToSquared(projection.copy(a).multiplyScalar(Math.min(1, along))) > 8
    }
  }
  function dispose() {
    scene.traverse((o) => {
      if (o.shadow) o.shadow.dispose()
      if (o.geometry && o.geometry !== sharedBallGeometry) o.geometry.dispose()
      if (o.isReflector) o.dispose()
      if (o.isInstancedMesh) o.dispose()
      if (o.material) {
        o.material.map?.dispose()
        o.material.normalMap?.dispose()
        o.material.dispose()
      }
    })
  }
  return {
    scene,
    cam,
    resize,
    update,
    landmarks,
    hit(x, y, tolerance=0) {
      const targets=[subject,...companions.map(c=>c.body)]
      const offsets=tolerance?[[0,0],[-tolerance,0],[tolerance,0],[0,-tolerance],[0,tolerance]]:[[0,0]]
      for(const [dx,dy] of offsets){
        ray.setFromCamera({ x: ((x+dx) / innerWidth) * 2 - 1, y: 1 - ((y+dy) / innerHeight) * 2 }, cam)
        if(ray.intersectObjects(targets,true).length)return true
      }
      return false
    },
    keys,
    pad,
    reset,
    toggle,
    dispose,
    get free() {
      return free
    },
    pause() {
      return (paused = !paused)
    },
    drag(x, y) {
      yaw -= x * 0.007
      pitch = clamp(pitch + y * (free ? -0.006 : 0.006), -1.24, 1.29)
    },
    zoom(f) {
      if (free) cam.translateZ(-Math.log(f) * 3)
      else target = clamp(target / f, minDist, 1.86)
    },
    stop() {},
  }
}
