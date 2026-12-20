import * as THREE from 'three'
import {track} from './curves.js'

const ink = 0x1a112e, rubber = 0x36284e, cream = 0xfff4d9
const blue = 0x133c72, teal = 0x008d99, mint = 0x5bffef, white = 0xfffdf4
const gold = 0xffc332, coral = 0xff4c38, wood = 0x9f4f41
const level = -.32

// A board carries the dark flotation cell below it, including both cut
// faces. Fit partial boards against the exact edges of moving channels.
function plank({strip,quad,face},i) {
  const tint = [0xe59658,0xeba467,0xe49659,0xf1ae6a,0xe29860,0xf3ac63][i]
  for (const z of [-.5,.5]) {
    face(ink,z,-1.64,1.64,-.5,-.008)
    face(wood,z*1.001,-1.59,1.59,-.11,-.024)
  }
  strip(ink,-.008,-1.64,1.64,-.5,.5)
  strip(tint,0,-1.58,1.58,-.469,.469)
  strip(0xffcd82,.002,-1.58,1.58,-.47,-.412)
  for (const s of [-1,1]) {
    const x = 1.64*s
    quad(rubber,[x,-.52,.5],[x,-.008,.5],[x,-.008,-.5],[x,-.52,-.5])
    strip(wood,.003,1.32*s,1.39*s,-.06,.062)
    strip(0xffce8b,.004,1.32*s,1.39*s,-.074,-.034)
    const a = (.29+.145*i)*s+.17, z = .2*s
    quad(i%2 ? 0xd88553 : 0xffbc72,[a,.003,z],[a-.68,.003,z+.05],
      [a-.44,.003,z+.085],[a+.24,.003,z+.058])
  }
}

function cleat({box,strip}) {
  strip(wood,.005,-.13,.25,-.1,.71)
  box(ink,0,.125,0,.07,.57)
  box(rubber,0,.085,.07,.2,.53)
  strip(cream,.204,-.09,.09,-.1,.67)
  strip(ink,.211,-.068,.068,.03,.53)
  strip(gold,.217,-.063,.063,.14,.42)
}

function lip({strip,quad}) {
  strip(ink,.009,-1.63,1.63,-.51,0)
  for (let i=-4; i<4; i++) {
    const x = i*.39
    quad(gold,[x,.014,.46],[x+.19,.014,.46],[x+.37,.014,.05],[x+.18,.014,.05])
  }
}

function pontoons(scene,geometry,paint) {
  const clip = new THREE.Plane()
  const surface = paint.clone()
  surface.clippingPlanes = [clip]
  // Meet the same muted tint as the pavement at the moving join.
  const edgeUniform = {value:132}
  surface.onBeforeCompile = shader => {
    shader.uniforms.edge = edgeUniform
    shader.vertexShader = 'uniform float edge;\n'+shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
       float dz = abs((modelMatrix*instanceMatrix*vec4(position,1.)).z + edge);
       vColor.rgb = mix(vec3(.31,.22,.32), vColor.rgb, smoothstep(0.,3.8,dz));`
    )
  }
  const boards = Array.from({length:6},(_,i) => {
    const batch = new THREE.InstancedMesh(geometry(d => plank(d,i)),surface,128)
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    batch.frustumCulled = false
    scene.add(batch)
    return batch
  })
  const fitting = new THREE.InstancedMesh(geometry(cleat),surface,64)
  fitting.frustumCulled = false
  scene.add(fitting)
  const transform = new THREE.Object3D()
  const step = .65
  return function draw(g,blend,mesh) {
    const current = g.zone === 'yarra'
    const visible = current || (g.nextZone === 'yarra' && blend>0)
    for (const batch of boards) batch.visible = visible
    fitting.visible = visible
    if (!visible) return
    // Match street.js as the join sweeps towards the camera.
    const edge = 132*(1-blend)**2-10
    edgeUniform.value = edge
    if (current) clip.setComponents(0,0,1,edge)
    else clip.setComponents(0,0,-1,-edge)
    fitting.count = 0
    for (const batch of boards) batch.count = 0
    for (let lane=-1; lane<=1; lane++) {
      const cuts = []
      for (const o of g.objects) {
        if (o.x !== lane || (o.type !== 'water' && o.type !== 'ferry')) continue
        cuts.push([o.z,o.z+o.length])
        if (o.type === 'water') {
          for (const end of [0,1]) {
            const z = o.z+end*o.length
            if (z < -8 || z > 110 || g.objects.some(a => a.type === 'ferry' &&
                a.x === lane && z > a.z && z < a.z+a.length)) continue
            const p = track(g.distance,3.4*lane,z)
            const line = mesh('river-edge',lip)
            line.position.set(p.x,0,p.z)
            line.rotation.y = p.yaw+end*Math.PI
          }
        }
      }
      cuts.sort((a,b) => a[0]-b[0])
      function lay(start,end) {
        for (let i=Math.floor((g.distance+start)/step); i*step < g.distance+end; i++) {
          const z = i*step-g.distance
          const near = Math.max(z,start), far = Math.min(z+step,end)
          if (far-near < .001) continue
          const batch = boards[(i%6+6)%6]
          const p = track(g.distance,lane*3.4,(far+near)/2)
          transform.position.set(p.x,0,p.z)
          transform.rotation.y = p.yaw
          transform.scale.z = far-near+.002
          transform.updateMatrix()
          batch.setMatrixAt(batch.count++,transform.matrix)
          if (lane && i%14===lane*3+4 && far-near>.64) {
            const q = track(g.distance,lane*4.92,near)
            transform.position.set(q.x,0,q.z)
            transform.scale.z = 1
            transform.updateMatrix()
            fitting.setMatrixAt(fitting.count++,transform.matrix)
          }
        }
      }
      let cursor = -9
      for (const [a,b] of cuts) {
        lay(cursor,Math.min(a,116))
        cursor = Math.max(cursor,b)
      }
      lay(cursor,116)
    }
    for (const batch of boards) batch.instanceMatrix.needsUpdate = true
    fitting.instanceMatrix.needsUpdate = true
  }
}

// A low-profile river catamaran. Taper each sponson in plan towards
// the bow. The gangway leaves both bow lights and life rings exposed.
function vessel({strip,quad,face,tri},length,direction = 1) {
  // The short blue ferry continues straight through to its pontoon.
  const trim = direction ? teal : 0x1352c7
  const stripe = direction ? coral : 0x48edff
  const p = (x,y,d) => [x,y,-d]
  const side = (x,a,b,y,h,c) => quad(c,p(x,y,a),p(x,y,b),p(x,h,b),p(x,h,a))
  for (const s of [-1,1]) {
    const q = (x,y,z) => p(s*x,y,z)
    function hull(c,y,h,w) {
      quad(c,q(1.1,y,.02),q(w,y,1.96),q(w,h,1.96),q(1.1,h,.02))
      side(w*s,1.96,length,y,h,c)
      quad(ink,q(1.1,y,.02),q(.69,y,1.96),q(.69,h,1.96),q(1.1,h,.02))
      side(.69*s,1.96,length,y,h,ink)
    }
    hull(blue,-.57,.11,1.54)
    hull(stripe,.11,.25,1.54)
    hull(cream,.25,.58,1.54)
    hull(ink,.58,.72,1.57)
    hull(trim,.72,.85,1.53)
    strip(cream,.86,.64*s,1.54*s,.93,length)
    side(ink,1.34*s,1.02,length-.24,.8,2.81)
    side(cream,1.35*s,1.05,length-.31,.94,2.65)
    side(trim,1.36*s,1.06,length-.32,1.09,1.31)
    side(blue,1.36*s,1.06,length-.32,2.46,2.74)
    for (let a=1.14; a<length-2; a+=2) {
      side(ink,1.36*s,a,a+1.81,1.34,2.51)
      side(0x6851a3,1.366*s,a+.07,a+1.74,1.41,2.42)
      quad(0x36285f,q(1.37,1.41,a+.07),q(1.37,1.41,a+1.74),
        q(1.37,1.91,a+1.74),q(1.37,1.62,a+.07))
      quad(0xffab96,q(1.374,1.71,a+.25),q(1.374,1.83,a+.57),
        q(1.374,2.42,a+1.18),q(1.374,2.42,a+.74))
    }
    for (let z=3.1; z<length; z+=5) {
      side(ink,s*1.55,z-.22,z+.22,-.05,1.02)
      side(0x584571,s*1.56,z-.15,z+.11,.05,.91)
    }
    // Raised corner posts, navigation lights and striped life rings
    // identify the vessel even with the gangway lowered across its bow.
    const lamp = s<0 ? coral : mint
    for (const d of [.24,3.07]) {
      face(ink,-d,1.2*s,1.53*s,2.75,3.9)
      face(cream,-d+.01,1.25*s,1.48*s,3,3.81)
      face(ink,-d+.02,1.17*s,1.56*s,3.69,3.95)
      face(lamp,-d+.03,1.21*s,1.52*s,3.73,3.91)
    }
    side(ink,1.5*s,.24,3.07,3,3.6)
    side(trim,1.51*s,.28,3.02,3.04,3.54)
    side(ink,1.525*s,.24,3.07,3.59,3.8)
    side(direction ? cream : stripe,1.535*s,.24,3.07,3.63,3.75)
    strip(cream,3.78,1.2*s,1.52*s,.24,3.07)
    const ring = (i,r,d) => q(1.32+.75*r*Math.sin(i*Math.PI/8),3.36+.75*r*Math.cos(i*Math.PI/8),d)
    for (let i=0; i<16; i++) {
      tri(ink,ring(i,.45,.16),ring(i+1,.45,.16),ring(i,0,.16))
      quad(i%4<2 ? coral : white,ring(i,.393,.14),ring(i+1,.393,.14),ring(i+1,.206,.14),ring(i,.206,.14))
      tri(teal,ring(i,.163,.12),ring(i+1,.163,.12),ring(i,0,.12))
    }
  }
  face(ink,-1,-1.35,1.35,.3,2.76)
  face(cream,-.98,-1.29,1.29,.79,2.68)
  face(trim,-.96,-1.29,1.29,.82,1.39)
  anchor({quad,tri})
  face(blue,-.95,-1.25,1.25,1.42,2.62)
  for (const x of [-.81,0,.81]) {
    face(0x8878cc,-.92,x-.36,x+.36,1.52,2.5)
    face(0xffb49e,-.91,x-.33,x-.14,1.7,2.5,.32)
  }
  face(ink,-length,-1.54,1.54,-.5,2.99)
  face(ink,-.23,-1.54,1.54,2.73,3)
  face(stripe,-.21,-1.46,1.46,2.78,2.94)
  strip(ink,3,-1.54,1.54,.23,length)
  strip(cream,3.005,-1.48,1.48,.31,length-.08)
  for (const s of [-1,1]) {
    side(ink,1.54*s,.23,length,2.73,3)
    side(stripe,1.545*s,.34,length-.09,2.79,2.94)
    strip(trim,3.009,1.22*s,1.42*s,.37,length-.14)
    strip(direction ? gold : stripe,3.011,1.08*s,1.16*s,.36,length-.14)
  }
  for (let d=3; d<length; d+=3) strip(0xe0a984,3.01,-1.06,1.06,d,d+.042)
  if (!direction) {
    for (const d of [4,6,length-4,length-2]) {
      for (const s of [-1,1]) {
        quad(trim,p(0,3.018,d),p(.84*s,3.018,d-.87),p(.84*s,3.018,d-.32),p(0,3.018,d+.55))
        quad(stripe,p(0,3.018,d+.55),p(.84*s,3.018,d-.32),p(.84*s,3.018,d-.13),p(0,3.018,d+.74))
      }
    }
    return
  }
  // A painted arc sweeps to the open side under the final roof coins.
  const point = (i,w) => p(direction*(1.42*i*i+w),3.018,length-14+8*i)
  for (let j=0; j<12; j++) {
    const a = j/12, b = (j+1)/12
    quad(teal,point(a,-.23),point(a,.14),point(b,.14),point(b,-.23))
    quad(gold,point(a,-.4),point(a,-.29),point(b,-.29),point(b,-.4))
  }
}

// Frame the anchor in the gap between the two lift channels.
function anchor({quad,tri}) {
  const p = (x,v) => [.37*x,1.09+.36*v,-.95]
  const ring = (i,r) => p(Math.sin(i*Math.PI/8)*r,.52+Math.cos(i*Math.PI/8)*r)
  for (let i=0; i<16; i++) {
    quad(cream,ring(i,.23),ring(i+1,.23),ring(i+1,.104),ring(i,.104))
  }
  quad(cream,p(-.074,.32),p(.074,.32),p(.074,-.62),p(-.074,-.62))
  quad(cream,p(-.34,.23),p(.34,.23),p(.34,.099),p(-.34,.099))
  for (const s of [-1,1]) {
    quad(cream,p(0,-.48),p(s*.47,-.26),p(s*.53,-.4),p(0,-.66))
    tri(cream,p(s*.32,-.27),p(s*.66,-.067),p(s*.61,-.43))
  }
}

function crate({box,face,strip,quad},length) {
  strip(0x5e3042,.012,-1.47,1.55,-.16,length+.06)
  for (const x of [-.96,0,.96]) {
    box(ink,x,.48,0,.85,length)
    face(0xd8742e,.01,x-.424,x+.424,.06,.79)
    for (const h of [.22,.43,.64]) face(wood,.018,x-.41,x+.41,h,h+.04)
    strip(0xffce70,.86,x-.43,x+.43,.06,length-.06)
    for (const s of [-1,1]) {
      const p = (a,b) => [x+s*a,b,.028]
      quad(0xffbb53,p(-.405,.08),p(-.224,.08),p(.408,.77),p(.226,.77))
      face(cream,.033,x+.26*s,x+.387*s,.09,.16)
    }
  }
}

function wake({tri}) {
  for (const s of [-1,1]) {
    const p = (x,d,y) => [x*s,y,-d]
    for (let i=0; i<9; i++) {
      const d = i*.88, x = 1.08+Math.min(i*.18,.44)
      tri(i%2 ? white : mint,p(x-.22,d,-.31),p(x+.31,d+1,-.27),p(x+.08,d+.49,.11))
      tri(white,p(x-.19,d,-.24),p(x+.07,d+1.49,-.27),p(x+.47,d+1.19,-.21))
    }
  }
}

// Sloping walls of a broken splash crown and a second ring of spray.
// Scale each phase separately so that the foam expands while the jets fall.
function crown({quad,tri}) {
  const p = (angle,r,y) => [r*Math.sin(angle),y,r*Math.cos(angle)]
  for (let i=0; i<14; i++) {
    const a = i*Math.PI/7, b = a+Math.PI/7, h = 1+.58*Math.sin(8*i)
    const tip = p((a+b)/2,1.24,h)
    const l = p(a,.82,.32), r = p(b,.82,.32)
    quad(i%2 ? 0x02d6e3 : 0x009abf,p(a,.56,0),p(b,.56,0),r,l)
    tri(i%2 ? mint : 0x43e5fd,l,r,tip)
    tri(white,l,p((a+b)/2,.79,.28),tip)
  }
}

function ripple({quad}) {
  for (let i=0; i<40; i++) {
    const p = (j,r) => [r*Math.sin(j*Math.PI/20),0,r*Math.cos(j*Math.PI/20)]
    if (i%8!==2) quad(i%3 ? white : mint,p(i,.81),p(i,1),p(i+1,1),p(i+1,.87))
  }
}

function drop({tri}) {
  for (let i=0; i<6; i++) {
    const p = j => [.075*Math.sin(j*Math.PI/3),0,.075*Math.cos(j*Math.PI/3)]
    tri(i%2 ? mint : white,p(i),p(i+1),[0,.16,0])
    tri(0x00d5f6,p(i),p(i+1),[0,-.08,0])
  }
}

export function splashPoint(g) {
  const gap = g.objects.find(o => o.type === 'water' && o.z <= 0 && o.z+o.length >= 0)
  return {
    x: (gap?.x ?? g.x)*3.4,
    z: gap ? THREE.MathUtils.clamp(-gap.z-gap.length/2,-1.1,1.1) : -.8
  }
}

export function createRiverProps(scene,acquire,geometry,paint) {
  const deck = pontoons(scene,geometry,paint)
  const mesh = (key,draw) => acquire(key, () => new THREE.Mesh(geometry(draw),paint))
  function update(g,blend) {
    deck(g,blend,mesh)
    if (!g.splash || !g.fell || g.fall<.24) return
    const t = (g.fall-.24)/.76
    const {x,z} = splashPoint(g)
    const foam = mesh('crown',crown)
    foam.position.set(x,level-.02,z)
    const radius = .35+.91*t
    foam.scale.set(radius,1.38*Math.max(0,Math.sin(t*Math.PI*1.17)),radius)
    const wave = mesh('ripple',ripple)
    wave.position.set(x,level+.038,z)
    wave.scale.setScalar(radius*1.55)
    for (let i=0; i<19; i++) {
      const bead = mesh('drop',drop)
      const d = (1+.73*Math.sin(i*19))*t+.49, a = i*2.4
      const h = (7+2.9*Math.cos(i*4))*t-8.25*t*t
      bead.position.set(x+Math.sin(a)*d,level+h,z+Math.cos(a)*d)
      bead.scale.setScalar(1.38-.66*t)
      bead.rotation.set(.54*Math.cos(a),0,-.54*Math.sin(a))
    }
  }

  function ferry(o) {
    const group = new THREE.Group()
    const body = new THREE.Mesh(geometry(d => vessel(d,o.length,o.direction)),paint)
    body.geometry.translate(0,0,o.length/2)
    body.userData = {start:0,end:o.length}
    const foam = new THREE.Mesh(geometry(wake),paint)
    foam.position.z = o.length/2
    body.add(foam)
    group.add(body)
    return group
  }

  return {update,ferry,crate:o => geometry(d => crate(d,o.length))}
}
