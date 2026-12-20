import * as T from 'three'
import {createOpeningCast} from './cast.js'
import {createTram} from './trams.js'
import {buildSet} from './opening-set.js'

const {sin, cos, PI, max, min} = Math
const {smoothstep, lerp} = T.MathUtils

// Flatten copies of the posed meshes along the sunlight. One opaque colour
// keeps the silhouettes crisp even where the cast's projected limbs overlap.
function projectShadows(scene, actors) {
  const projected = new T.Group(), copies = new Map()
  const ink = new T.MeshBasicMaterial({color:0x50316f,side:T.DoubleSide})
  projected.matrixAutoUpdate = false
  projected.matrix.set(1,-.56,0,0, 0,0,0,.002, 0,.74,1,0, 0,0,0,1)
  actors.traverse(object => {
    if (!object.material?.isMeshToonMaterial) return
    const copy = new T.Mesh(object.geometry,ink)
    copy.matrixAutoUpdate = false
    copy.matrix = object.matrixWorld
    copies.set(object,copy)
    projected.add(copy)
  })
  scene.add(projected)
  return () => {
    for (const copy of projected.children) copy.visible = false
    actors.traverseVisible(object => {
      const copy = copies.get(object)
      if (copy) copy.visible = true
    })
    projected.matrixWorldNeedsUpdate = true
  }
}

// Short, tapered sparks launched from the closing jaws.
function snapSparks(scene) {
  const rays = new T.Group()
  scene.add(rays)
  const gold = new T.MeshBasicMaterial({color:0xffcd0b})
  const hot = new T.MeshBasicMaterial({color:0xfffee4})
  const shape = new T.ConeGeometry(1,1,4)
  for (let i=0; i<13; i++) {
    const ray = new T.Mesh(shape,i%2 ? gold : hot)
    ray.rotation.set(.36*sin(5*i),0,i*2*PI/13,'ZXY')
    rays.add(ray)
  }
  return (t,muzzle,camera) => {
    const time = t - (t<3.9 ? 3.35 : 4.15)
    rays.visible = time>=0 && time<.20
    if (!rays.visible) return
    muzzle.getWorldPosition(rays.position)
    rays.quaternion.copy(camera.quaternion)
    const f=time/.2
    for (const [i,ray] of rays.children.entries()) {
      const width = (.013+.011*(i%3))*(1-f)
      ray.scale.set(width,(.11+.06*(i%3))*(1-f*f),width)
      ray.position.set(0,.129+f*.38,.054).applyQuaternion(ray.quaternion)
    }
  }
}

export function createOpening(renderer) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(55,1,.035,110)
  scene.background = new T.Color(0x23d6cb)
  scene.fog = new T.Fog(0xb9ecdf,15,87)
  const key = new T.DirectionalLight(0xfff0ce,2.47)
  key.position.set(5.6,10,-7.4)
  const rim = new T.DirectionalLight(0xffe4bc,1.07)
  rim.position.set(-6,3,7)
  const fill = new T.HemisphereLight(0xffeaff,0xa69afa,1.21)
  scene.add(key,rim,fill)
  buildSet(scene)
  const tram = createTram('Z',14)
  tram.rotation.y = PI
  tram.position.x = 3.6
  const actors = new T.Group()
  scene.add(tram,actors)
  const act = createOpeningCast(actors)
  const shadows = projectShadows(scene,actors)
  const sparks = snapSparks(scene)

  // Frame a point on the actor at (u,v), measured from the top left. Use
  // the same lens height on wide screens and fit the action across phones.
  function frame(x,y,z, yaw,radius,eye, roll, height,width, u,v) {
    camera.position.set(x+sin(yaw)*radius,eye,z-cos(yaw)*radius)
    camera.lookAt(x,y,z)
    camera.rotateZ(roll)
    const span = max(height,width/camera.aspect)
    camera.fov = 360/PI * Math.atan(span/(2*Math.hypot(radius,eye-y)))
    camera.setViewOffset(camera.aspect,1,(.5-u)*camera.aspect,.5-v,camera.aspect,1)
  }

  return (game,time,aspect) => {
    const t = min(time,7.8)
    const wide = smoothstep(aspect,.58,1.28)
    const run = max(0,t-5.5)
    const z = -7.25*run
    actors.position.z = z
    tram.position.z = -1.67-5.42*run
    camera.aspect = aspect
    act(game,t)
    if (t<2.2) {
      // The cab gives way to a held pose, then a short dolly-in on the double take.
      const lead = smoothstep(t,.03,.82), recoil = smoothstep(t,1.55,2.16)
      const arc = sin(PI*lead)
      frame((.59+.61*wide)*(1-lead), 1.76-.78*lead+.31*recoil, -.16*lead,
        .21+.26*lead+.14*recoil, 7.44-4.39*lead-.66*recoil,
        .85+.23*lead+.61*recoil-.22*arc, .042-.096*lead+.083*recoil,
        6.56-3.88*lead-1.17*recoil, 5.75-3.93*lead+.07*recoil,
        .5+wide*(.12*lead-.045*recoil), .55-.055*lead-(1-smoothstep(aspect,.48,.68))*.077*lead)
    } else if (t<4.7) {
      const prowl = smoothstep(t,2.2,3.17), next = smoothstep(t,3.49,4.01)
      const dt = t-(t<3.87 ? 3.35 : 4.15)
      const hit = smoothstep(dt,-.105,0)*(1-smoothstep(dt,.025,.25))
      frame(.85,.655+.042*prowl,1.43, -.76-.23*prowl-.18*next,
        2.37-.57*prowl-.15*next-.08*hit, .39+.17*prowl,
        .049-.119*prowl+.17*next+.056*hit,
        1.67-.44*prowl-.087*hit, 1.44-.34*prowl,
        .529+.022*wide+.054*next*(1-wide)-.067*next*wide, .450-.016*hit)
    } else if (t<5.5) {
      const drive = smoothstep(t,4.7,5.5)
      frame(.139,.222,-.079, 1.05+.38*drive,1.22-.14*drive,
        .17+.09*drive, -.087+.155*drive, .82-.07*drive,.98, .445+.055*wide,.49)
    } else {
      // Track along the platform, then bend around to the illustrated
      // three-quarter view with the Z1, clock and both actors in silhouette.
      const turn = smoothstep(run,.02,1.86), kick = smoothstep(run,1.86,2.3)
      const track = sin(run*11)*(1-kick)
      frame(0,.94-.092*turn, z-.18,
        lerp(.28-.18*turn,.92-.62*turn,wide),
        2.39+.21*turn-.57*kick, .58-.24*turn+.033*track,
        -.097+.202*turn-.048*kick+.012*track,
        2.65-.19*turn-.26*kick, 2.31-.29*turn+.27*sin(PI*turn),
        .604+.062*wide-.092*(1-wide)*sin(PI*turn), .5+.025*turn)
    }
    shadows()
    sparks(t,act.muzzle,camera)
    renderer.render(scene,camera)
  }
}
