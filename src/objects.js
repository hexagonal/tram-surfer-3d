import * as THREE from 'three'
import {createTram} from './trams.js'
import {brush, createEncounterProps} from './encounter-props.js'
import {createRiverProps} from './river-props.js'
import {createMegaProps} from './mega-props.js'
import {createWallProps} from './wall-props.js'
import {placeJumpMarker} from './jump-markers.js'
import {trampolineZone} from './jump-zones.js'
import {track, placeBetween, placeSection} from './curves.js'

const ink = 0x1a1029, shadow = 0x432764, cream = 0xfff6d7
const gold = 0xffc322, scarlet = 0xf33738, cyan = 0x49ffe4
const paint = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide})

// Batch the flat colours, contour lines and cel shadows of each prop into
// a single mesh. The front edge starts at z=0, facing the camera.
function geometry(draw) {
  const vertices = [], colours = [], colour = new THREE.Color()
  function tri(tint, a, b, c) {
    colour.set(tint)
    for (const point of [a,b,c]) {
      vertices.push(...point)
      colours.push(colour.r, colour.g, colour.b)
    }
  }
  function quad(tint, a, b, c, d) {
    tri(tint, a, b, c)
    tri(tint, a, c, d)
  }
  function face(tint, z, x0, x1, bottom, top, skew = 0) {
    quad(tint, [x0,bottom,z], [x1,bottom,z], [x1+skew,top,z], [x0+skew,top,z])
  }
  function strip(tint, y, x0, x1, near, far, endY = y) {
    quad(tint, [x0,y,-near], [x1,y,-near], [x1,endY,-far], [x0,endY,-far])
  }
  function box(tint, x, radius, bottom, top, length) {
    face(tint, 0, x-radius, x+radius, bottom, top)
    face(ink, -length, x-radius, x+radius, bottom, top)
    strip(tint, top, x-radius, x+radius, 0, length)
    for (const v of [x-radius, x+radius]) {
      quad(shadow, [v,bottom,0], [v,top,0], [v,top,-length], [v,bottom,-length])
    }
  }
  draw({tri, quad, face, strip, box})
  const data = new THREE.BufferGeometry()
  data.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  data.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3))
  return data
}

function hazard({type, length, special}) {
  const high = type === 'sign'
  const rush = special === 'rush'
  const h = high ? 2.48 : .85, b = high ? 1.18 : .14
  return geometry(({tri, face, strip, box}) => {
    strip(shadow, .021, -1.43, 1.57, -.24, length)
    for (const x of [-1.22,1.22]) {
      box(ink, x, .115, .03, b, length * .6)
      face(rush ? cream : gold, .006, x-.07, x+.07, .07, b)
      box(ink, x, .23, .03, .12, length)
    }
    box(ink, 0, 1.47, b, h, length)
    face(cream, .01, -1.4, 1.4, b+.065, h-.065)
    strip(scarlet, h+.005, -1.4, 1.4, .065, length-.065)
    for (let i=0; i<5; i++) {
      const x = -1.39 + i*.54
      face(scarlet, .016, x, x+.28, b+.065, h-.065, .34)
    }
    if (rush) return
    const mid = (h+b)/2, r = (h-b)/2, dir = high ? -1 : 1
    face(ink, .024, -r, r, b, h)
    face(gold, .03, -r*.31, r*.31, mid, mid-dir*r*.74)
    tri(gold, [-r*.78,mid,.03], [r*.78,mid,.03], [0,mid+dir*r*.79,.03])
  })
}

function platform({length, direction}) {
  return geometry(({tri, quad, strip, face}) => {
    strip(shadow, .019, -1.51, 1.72, -.02, length)
    for (const x of [-1.51,1.51]) {
      quad(ink, [x,0,0], [x,3,0], [x,3,-length], [x,0,-length])
      const side = x*1.001
      for (let d=1; d<length; d++) {
        quad(0x474077, [side,.06,-d], [side,2.82,-d],
          [side,2.82,-d-.91], [side,.06,-d-.91])
      }
    }
    // The gap between the runners exposes the end of the transfer deck.
    face(ink, 0, -1.51, 1.51, 0, 3)
    for (const x of [-1,0,1]) {
      face(0x474077,.01,x-.45,x+.45,.12,2.69)
      face(steel,.02,x-.45,x-.38,.12,2.69)
    }
    face(0x1a8c9a,.01,-1.42,1.42,2.78,2.94)
    for (const y of [.39,2.21]) {
      face(ink,.03,-1.48,1.48,y,y+.23)
      face(steel,.04,-1.4,1.4,y+.045,y+.16)
      for (const x of [-.74,.74]) face(chrome,.05,x-.04,x+.04,y+.065,y+.14)
    }
    face(ink, -length, -1.51, 1.51, 0, 3)
    strip(ink, 3.005, -1.51, 1.51, 0, length)
    strip(0x1a8c9a, 3.013, -1.4, 1.4, 0, length)
    for (const x of [-1.29,1.29]) strip(gold, 3.02, x-.108, x+.108, 0, length)
    for (let d=1; d<length; d++) {
      strip(0x0a586c, 3.019, -1.18, 1.18, d, d+.04)
    }
    // The nose draws level 4 m into the platform. Leave the first part
    // unmarked so a sidestep doesn't send the kid into an oncoming cab.
    for (const d of [5.7,8.9,12.1]) {
      const p = (x,z) => [x*direction,3.035,-d-z]
      quad(cream, p(-.91,-.44), p(.1,-.44), p(.1,.44), p(-.91,.44))
      tri(cream, p(.1,-1.27), p(1.07,0), p(.1,1.27))
    }
  })
}

const steel = 0x51476d, chrome = 0xb2bdd1
const stepShadow = new THREE.MeshBasicMaterial({color:0x311458, transparent:true, opacity:.54, depthWrite:false})

// Keep the sightline between the runners clear right up to the headboard.
// The upright posts and knee braces sit underneath each steel channel.
function ramp({length, special}) {
  const ferry = special === 'yarra'
  const height = d => 3*d/length
  return geometry(({quad, strip, face}) => {
    for (const s of [-1,1]) {
      const p = (x,y,d) => [x*s,y,-d]
      const band = (c,x0,x1,a,b,h) => strip(c,height(a)+h,x0*s,x1*s,a,b,height(b)+h)
      strip(shadow,.019,.99*s+.12,1.57*s+.12,0,length)
      for (const x of [.93,1.58]) {
        quad(ink,p(x,0,0),p(x,3,length),p(x,2.81,length),p(x,-.19,0))
        const edge = x === .93 ? .925 : 1.585
        quad(ferry ? 0x133c72 : steel, p(edge,-.125,0),p(edge,-.05,0),
          p(edge,2.95,length),p(edge,2.875,length))
      }
      for (let i=1; i<=4; i++) {
        const d = i*length/4-.23, h = height(d)-.09
        const a = 1.17*s, b = 1.33*s
        face(ink,-d,a,b,0,h)
        face(steel,.005-d,a+.03*s,b-.045*s,.06,h)
        for (const x of [1.17,1.33]) {
          quad(ink,p(x,0,d),p(x,h,d),p(x,h,d+.15),p(x,0,d+.15))
        }
        const leg = .44*h
        quad(ink,p(1.25,.25*h,d),p(1.25,.48*h,d),
          p(1.25,h-leg*3/length,d-leg+.11),p(1.25,h-leg*3/length,d-leg-.09))
      }
      // A recessed channel between bright metal flanges carries the rollers.
      band(ink,.93,1.58,0,length,0)
      band(ferry ? 0x133c72 : 0x063d50,1.09,1.42,.03,length-.04,.008)
      for (const x of [.966,1.441]) {
        band(ferry ? 0x00a4b9 : 0x00bfab,x,x+.104,0,length-.04,.011)
        band(ferry ? 0x79f7ff : 0x31ffe0,x,x+.039,0,length-.04,.016)
      }
      band(ferry ? 0x5bffef : 0x12e9ca,.97,1.54,length-.39,length-.06,.019)
    }
    // Span any setback in the cab, including the E2's recessed roof.
    strip(ink,3.008,-1.55,1.55,length,length+.83)
    strip(gold,3.016,-1.43,1.43,length+.07,length+.7)
  })
}

// The axle spans the incline but the yellow tread stays level. Shape the
// end caps and tyres in profile so they read from both side lanes too.
function liftStep({strip,quad,tri,face}) {
  const deck = (color,r,d,h) => {
    strip(color,h,-r,r,-d+.075,d-.075)
    for (const z of [-d,d]) {
      const inside = z-Math.sign(z)*.075
      quad(color,[-r,h,inside],[r,h,inside],[r-.075,h,z],[-r+.075,h,z])
    }
  }
  deck(ink,.963,.75,0)
  deck(0xe38206,.927,.719,.004)
  deck(0xffce0a,.916,.691,.008)
  strip(0xffff91,.013,-.85,.85,-.694,-.659)
  for (const z of [-.34,0,.34]) {
    strip(0xffef78,.013,-.766,.766,z-.057,z+.033)
    strip(0x38243d,.016,-.766,.766,z-.029,z+.04)
  }
  for (const s of [-1,1]) {
    face(ink,s*.75,-.888,.888,-.24,0)
    face(0x392539,s*.756,-.858,.858,-.207,-.022)
    const p = (x,y,z) => [s*x,y,z]
    quad(ink,p(.963,0,.675),p(.963,0,-.675),p(.963,-.24,-.675),p(.963,-.24,.675))
    for (const end of [-1,1]) {
      quad(ink,p(.888,0,end*.75),p(.963,0,end*.675),
        p(.963,-.24,end*.675),p(.888,-.24,end*.75))
    }
    // A pair of steady headlights remain amber throughout the lift.
    for (const [c,r,z] of [[ink,.102,.76],[0xff990c,.085,.765],[cream,.065,.77]]) {
      const point = i => p(.757+r*Math.cos(i*Math.PI/6),-.115+r*Math.sin(i*Math.PI/6),z)
      for (let i=0; i<12; i++) tri(c,p(.757,-.115,z),point(i),point(i+1))
    }
    for (let i=0; i<12; i++) {
      const wheel = (x,r,j) => p(x,r*Math.sin(j*Math.PI/6),r*Math.cos(j*Math.PI/6))
      const rim = (c,a,b,r) => quad(c,wheel(a,r,i),wheel(b,r,i),wheel(b,r,i+1),wheel(a,r,i+1))
      rim(ink,.942,1.16,.15)
      rim(i===1 ? cream : chrome,.978,1.105,.157)
      rim(ink,1.095,1.359,.245)
      rim(i===1 ? 0xfff6e5 : i<4 ? chrome : steel,1.134,1.32,.249)
      tri(ink,p(1.359,0,0),wheel(1.359,.245,i),wheel(1.359,.245,i+1))
      tri(steel,p(1.364,0,0),wheel(1.364,.153,i),wheel(1.364,.153,i+1))
    }
  }
}

function rollerLights({quad}) {
  for (const s of [-1,1]) {
    for (const [c,w,r] of [[0x037264,.095,.254],[0x00ffbd,.079,.263],[0xeaffeb,.045,.27]]) {
      const p = (u,a) => [s*(1.227+u),r*Math.sin(a),r*Math.cos(a)]
      for (let i=0; i<4; i++) {
        const a = .2+i*.25
        quad(c,p(-w,a),p(w,a),p(w,a+.25),p(-w,a+.25))
      }
    }
  }
}

function guideLights(active) {
  return geometry(({strip}) => {
    for (const x of [-1.255,1.255]) {
      strip(active ? 0x008579 : 0x98641c,.018,x-.128,x+.128,-.318,.318)
      strip(active ? 0x00ffbd : 0xffbf0c,.022,x-.101,x+.101,-.282,.282)
      strip(active ? 0xeaffeb : 0xfffada,.027,x-.064,x+.064,-.242,.242)
    }
  })
}

function pad({length}) {
  return geometry(({tri, quad, face, strip, box}) => {
    strip(shadow, .02, -1.41, 1.55, -.06, length)
    // Three golden coils across the front and one at each rear corner.
    for (const x of [-1, 0, 1]) {
      for (const d of x ? [.24, length-.24] : [.24]) {
        const p = (i, r, y) => [x + r*Math.sin(i*Math.PI/4), y + .016*i, -d + r*Math.cos(i*Math.PI/4)]
        for (let i=0; i<24; i++) {
          const band = (colour, a, b, u, v) =>
            quad(colour, p(i,u,a), p(i+1,u,a), p(i+1,v,b), p(i,v,b))
          band(ink, .027, .056, .23, .23)
          band(i%8 < 4 ? gold : 0xffec40, .056, .119, .23, .23)
          band(0xfff287, .119, .119, .23, .14)
        }
      }
    }
    box(ink, 0, 1.39, .44, .68, length)
    face(0x00a8c2, .01, -1.35, 1.35, .48, .65)
    strip(0x00eddc, .69, -1.35, 1.35, .04, length-.04)
    for (const x of [-.45, .45]) {
      face(0x095478, .02, x-.016, x+.016, .48, .65)
      strip(0x00a8c2, .7, x-.016, x+.016, .04, .31)
    }
    strip(ink, .7, -1.1, 1.1, .31, length-.31)
    strip(0x173bb5, .71, -1.04, 1.04, .39, length-.39)
    const point = i => {
      const a = i*Math.PI/5, r = i%2 ? .45 : 1
      return [.86*r*Math.sin(a), .72, -length/2 - 1.19*r*Math.cos(a)]
    }
    for (let i=0; i<10; i++) tri(cyan, [0, .72, -length/2], point(i), point(i+1))
  })
}

const circle = (i, n, r, z) => [r*Math.sin(i*2*Math.PI/n), r*Math.cos(i*2*Math.PI/n), z]

function coin(blue) {
  const rim = blue ? 0x4eefff : 0xffe124, centre = blue ? 0x0774cf : 0xff970b
  return geometry(({tri, quad}) => {
    // A raised rim, a recessed star and a small hard highlight.
    const bands = [[.414,-.066], [.414,.056], [.376,.078], [.29,.078], [.262,.06], [0,.06]]
    for (let i=0; i<24; i++) {
      const palette = [ink, ink, i<4 || i===20 ? cream : rim, blue ? 0x183885 : 0xa1470b, centre]
      for (let j=0; j<palette.length; j++) {
        const p = (i,j) => circle(i,24,...bands[j])
        quad(palette[j], p(i,j), p(i+1,j), p(i+1,j+1), p(i,j+1))
      }
    }
    const star = i => circle(i,10,i%2 ? .127 : .256,.071)
    for (let i=0; i<10; i++) tri(blue ? cream : 0xfff867, [0,0,.071], star(i), star(i+1))
  })
}

function coinShadow({tri}) {
  const edge = i => {
    const [x,z] = circle(i,16,.39,0)
    return [x,0,z*.76]
  }
  for (let i=0; i<16; i++) tri(shadow, [0,0,0], edge(i), edge(i+1))
}

function glint({quad}) {
  quad(cream, [0,.14,0], [.035,0,0], [0,-.14,0], [-.035,0,0])
  quad(cream, [.12,0,0], [0,.035,0], [-.12,0,0], [0,-.035,0])
}

export function createObjects(scene) {
  const pool = new Map()
  function acquire(key, create) {
    let slot = pool.get(key)
    if (!slot) {
      slot = {models: [], used: 0}
      pool.set(key, slot)
    }
    let mesh = slot.models[slot.used]
    if (!mesh) {
      mesh = slot.models[0]?.clone() ?? create()
      slot.models.push(mesh)
      scene.add(mesh)
    }
    slot.used++
    mesh.visible = true
    return mesh
  }

  const props = createEncounterProps(acquire,geometry,paint)
  const walls = createWallProps(acquire,geometry,paint)

  const mega = createMegaProps(acquire,geometry,paint)
  const river = createRiverProps(scene,acquire,geometry,paint)

  // Locate a point along the rigid coach beneath it. A long car cuts the
  // corner slightly, so using the rail itself would let roof coins slide.
  const trams = new Map()
  const point = new THREE.Vector3()
  const tramKey = o => o.encounter * 3 + o.x
  function onTram(o, offset) {
    const {sections, z} = trams.get(tramKey(o))
    const d = o.z + offset - z
    const section = sections.find(part => d <= part.userData.end) ?? sections.at(-1)
    const {start, end} = section.userData
    point.set(0, 0, (start+end)/2 - d).applyMatrix4(section.matrix)
    return {x: point.x, z: point.z, yaw: section.rotation.y}
  }

  // Render a whole trail per draw, even when several vehicles approach.
  const batch = data => {
    const instances = new THREE.InstancedMesh(data, paint, 128)
    instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    instances.frustumCulled = false
    scene.add(instances)
    return instances
  }
  const coins = batch(coin(false)), blues = batch(coin(true))
  const shadows = batch(geometry(coinShadow)), stars = batch(geometry(glint))
  const warm = batch(guideLights(false)), mint = batch(guideLights(true))
  const batches = [coins, blues, shadows, stars, warm, mint]
  const transform = new THREE.Object3D()
  function stamp(group, x, y, z, pitch = 0, yaw = 0, scale = 1) {
    transform.position.set(x,y,z)
    transform.rotation.set(pitch,yaw,0)
    transform.scale.setScalar(scale)
    transform.updateMatrix()
    group.setMatrixAt(group.count++, transform.matrix)
  }

  // Docks sit proud of the street until the rider reaches the toe.
  // Following the same metres as ground contact keeps the step under
  // both skates throughout a turn without changing the boarding window.
  function lift(mesh, o, g) {
    const [step, shade] = mesh.children
    const {length} = o
    const aligned = !o.hit && Math.round(g.x) === o.x
    if (step.userData.ramp !== o) {
      step.userData.ramp = o
      step.userData.boarded = false
    }
    if (aligned && o.z <= 0 && o.z+length >= 0) step.userData.boarded = true
    const riding = step.userData.boarded
    const d = riding ? Math.min(-o.z,length) : 0
    const parked = riding ? 0 : aligned ? THREE.MathUtils.smoothstep(o.z,.47,1.95) : 1
    // Keep the paint above the inset street rails when the tread is flush.
    step.position.set(0,Math.max(.014,3*d/length+.25*parked),length/2-d)
    step.children[0].visible = riding
    shade.visible = step.position.y > .04
    shade.position.z = step.position.z

    // Three warm lamps chase one another up the channels. On engagement
    // the mint lamps run just ahead of the carriage, clear of the heels.
    const signal = riding ? mint : warm
    mesh.updateMatrix()
    for (let i=0; i<3; i++) {
      const z = riding ? d+.8+i*.88 : .5+(g.time*.91+1-i*.09)%1*(length-1)
      if (z > length-.46) continue
      transform.position.set(0,3*z/length,length/2-z)
      transform.rotation.set(Math.atan(3/length),0,0)
      transform.scale.set(1,1,1)
      transform.updateMatrix()
      transform.matrix.premultiply(mesh.matrix)
      signal.setMatrixAt(signal.count++,transform.matrix)
    }
  }

  let last, collected, bursts = []
  return function update(g,blend=0) {
    for (const slot of pool.values()) slot.used = 0
    for (const mesh of batches) mesh.count = 0
    props.tricks(g)
    if (g.practice === 'laneway') walls.alley(g)
    if (!g.splash) mega.boost(g)
    river.update(g,blend)
    // Place the fleet first, so attached ramps and rewards follow the exact
    // same joints and cab positions regardless of simulation object order.
    trams.clear()
    for (const o of g.objects) {
      const ferry = o.type === 'ferry'
      if ((!ferry && o.type !== 'tram') || o.z - (o.gangway || 0) > 106 || o.z + o.length < -7) continue
      if (o.z + o.length < 0 && Math.abs(g.x-o.x) < .58 && g.y < 2.8) continue
      const relay = o.special === 'art' || o.special === 'smash'
      const key = ferry ? 'ferry'+o.length+o.direction : o.model+o.length+relay
      const tram = acquire(key, () => {
        if (ferry) return river.ferry(o)
        const group = createTram(o.model, o.length)
        if (relay) {
          const stroke = geometry(d => brush(d,o.length))
          group.children[0].add(new THREE.Mesh(stroke.translate(0,0,o.length/2),paint))
        }
        return group
      })
      for (const section of tram.children) {
        const {start, end} = section.userData
        placeSection(section, g.distance, o.x*3.4, o.z, start, end)
        section.updateMatrix()
        if (ferry) section.children[0].scale.y = .91+.17*Math.sin(g.time*11)
      }
      trams.set(tramKey(o), {sections: tram.children, z: o.z})
    }
    for (const o of g.objects) {
      if (o.type === 'tram' || o.type === 'ferry' || o.type === 'water' || o.z > 105 || o.z + o.length < -7) continue
      const x = o.x * 3.4
      if (o.special === 'mega') {
        if (o.type !== 'gap' && o.z < -.82) continue
        const p = mega.place(g,o)
        if (p) {
          if (o.purple) stamp(shadows,p.x,.025,p.z,0,0,1.57)
          for (let i=0; i<5; i++) {
            const [dx,dy] = circle(i+g.time*.62,5,.94,.1)
            stamp(stars,p.x+dx,p.y+dy,p.z,-.3,0,1.12+Math.sin(g.time*9+i*2))
          }
        }
        continue
      }
      if (o.type === 'coin') {
        if (o.z < -1.4) continue
        const p = o.moving ? onTram(o, 0) : track(g.distance, x, o.z)
        const phase = g.time*4 + o.z*.28
        stamp(o.blue ? blues : coins, p.x, o.y+.065*Math.sin(phase), p.z, -.28, p.yaw+.69*Math.cos(phase))
        stamp(shadows, p.x+.08, o.awning ? 3.044 : o.moving ? 3.025 : .025, p.z, 0, p.yaw)
        continue
      }

      // Retire a crossed sign or the tail of a roof directly behind the
      // runner before it can pass between him and the lens.
      const behind = o.z + o.length < 0
      if (Math.abs(g.x-o.x) < .58 && (
        ((o.type === 'sign' || o.type === 'fence') && (o.z < -.08 || (g.over && o.hit && o.z <= 0))) ||
        (behind && g.y < 2.8 && ['platform','ramp'].includes(o.type))
      )) continue

      if (o.type === 'wall') {
        walls.place(g,o)
        continue
      }
      if (o.type === 'awning') {
        props.relay(g,o)
        continue
      }
      if (o.type === 'rail' || o.type === 'ticket') {
        props.slide(g,o)
        continue
      }
      let lower = 0
      if (o.works) {
        const fold = props.works(g,o)
        if (o.type === 'fence' || fold === 1) continue
        lower = fold * (o.type === 'sign' ? 2.5 : .88)
      }
      const key = [o.type, o.length, o.direction, o.moving, o.special].join('/')
      const draw = o.type === 'crate' ? river.crate : o.type === 'bounce' ? pad :
        o.type === 'platform' ? platform : o.type === 'ramp' ? ramp : hazard
      const mesh = acquire(key, () => {
        const prop = new THREE.Mesh(draw(o).translate(0, 0, o.length/2), paint)
        if (o.type === 'ramp') {
          const step = new THREE.Mesh(geometry(liftStep),paint)
          step.add(new THREE.Mesh(geometry(rollerLights),paint))
          const shade = geometry(({strip}) => strip(shadow,.021,-.96,1.04,-.77,.71))
          prop.add(step,new THREE.Mesh(shade,stepShadow))
        }
        return prop
      })
      if (o.special === 'rush') mesh.material = props.rowPaint(g,o)
      if (o.type === 'ramp' && o.moving) {
        placeBetween(mesh, track(g.distance, x, o.z), onTram(o, o.length), o.length)
      } else {
        placeSection(mesh, g.distance, x, o.z, 0, o.length)
        mesh.position.y = -lower
      }
      if (o.type === 'ramp') lift(mesh,o,g)
      if (o.type === 'bounce') {
        if (!o.used) placeJumpMarker(acquire, g, o, trampolineZone(g.speed, o.length))
        // Compress beneath a runner who missed the jump. Even flattened,
        // keep the entire mat above the rails and below the runner's shadow.
        const distance = Math.max(o.z, -o.z-o.length, Math.abs(g.x-o.x)*3.4-1.39)
        const compressed = Math.min(1, (g.y+.027)/.72)
        mesh.scale.y = THREE.MathUtils.lerp(compressed, 1, THREE.MathUtils.smoothstep(distance, .35, 1.2))
      }
    }
    for (const {models, used} of pool.values()) {
      for (let i=used; i<models.length; i++) models[i].visible = false
    }

    if (g !== last) bursts = []
    else if (g.coins > collected) bursts.push({x: g.x*3.4, y: g.y+.95, time: g.time})
    last = g
    collected = g.coins
    while (bursts.length && g.time - bursts[0].time > .32) bursts.shift()
    for (const burst of bursts) {
      const t = (g.time-burst.time)/.32
      for (let i=0; i<7; i++) {
        const [dx,dy] = circle(i,7,.38+t*.63,0)
        stamp(stars, burst.x+dx, burst.y+dy+t*.77, .42, -.4, 0, (1-t)*1.5)
      }
    }
    if (!g.fell && g.mushroomTime != null && g.mushroomTime < .48) {
      const t = g.mushroomTime/.48
      for (let i=0; i<9; i++) {
        const [dx,dy] = circle(i+t,9,.68+1.1*t,0)
        stamp(stars,g.x*3.4+dx,g.y+dy+1.1,.5,-.3,0,(1-t)*(1.73+.53*(i%2)))
      }
    }
    for (const group of batches) group.instanceMatrix.needsUpdate = true
  }
}
