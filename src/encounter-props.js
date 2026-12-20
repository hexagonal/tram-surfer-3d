import * as THREE from 'three'
import {track, placeSection} from './curves.js'
import {mural} from './mural.js'

const ink = 0x1a1029, shadow = 0x432764, cream = 0xfff6d7
const pink = 0xff3277, cyan = 0x00ffce, gold = 0xffc322, orange = 0xff5c12

// Pick up the roof stroke beyond the yellow lift, then split the tip.
export function brush({quad,tri}, length) {
  const end = length-.9
  const p = (x,z,y) => [x + .24*Math.sin(z*.59),3+y,-z]
  for (const [tint,x,r,y] of [[pink,.08,.67,.023],[ink,0,.58,.026],[cyan,0,.44,.03]]) {
    for (let i=0; i<24; i++) {
      const a = i*end/24, b = (i+1)*end/24
      quad(tint,p(x-r,a,y),p(x+r,a,y),p(x+r,b,y),p(x-r,b,y))
    }
    tri(tint,p(x-r,end,y),p(x+r,end,y),p(x+r*.8,end+.81,y))
    tri(tint,p(x-r,end,y),p(x-r*.28,end,y),p(x-r,end+.55,y))
  }
}

function awning({strip,face,quad}, length, start, total) {
  const edge = -1.61
  // A cantilever with scalloped valance. Leave the track beneath it open.
  strip(ink,3,edge,2.5,0,length)
  strip(0x047076,3.008,-1.53,2.42,.07,length-.07)
  strip(cyan,3.016,-1.53,-1.29,.07,length-.07)
  strip(gold,3.016,2.1,2.42,.07,length-.07)
  strip(ink,2.69,edge,2.5,0,length)
  face(ink,0,edge,2.5,2.54,3)
  for (let i=0; i<10; i++) {
    const x = edge+i*.41
    face(i%2 ? pink : cream,.01,x,x+.41,2.6,2.93)
  }
  for (let i=0; i<length; i++) {
    strip(0x083e60,3.012,-1.29,2.1,i,i+.048)
    const p = (d,y,x=edge) => [x,y,-i-d]
    quad(ink,p(0,3),p(1,3),p(1,2.55),p(0,2.55))
    quad(i%2 ? pink : cream,p(0,2.93,-1.62),p(1,2.93,-1.62),
      p(1,2.62,-1.62),p(0,2.62,-1.62))
    if (i%4 === 0) {
      face(ink,-i,2.24,2.5,.02,2.73)
      face(gold,.01-i,2.3,2.39,.08,2.7)
      quad(ink,[2.4,1.76,-i],[2.4,2,-i],[.94,2.76,-i],[.62,2.76,-i])
    }
  }
  // A single brushstroke swells under the coin line and curls up to the
  // painted panel. Keep the edge nearest the tram open for the landing.
  for (let d=0; d<length; d+=.5) {
    for (const [c,r,y] of [[pink,.72,3.017],[ink,.59,3.023],[cyan,.46,3.029]]) {
      const p = (t,s) => {
        const u = start+t
        const tip = THREE.MathUtils.smoothstep(u, total-5, total)
        const centre = .18+.47*Math.sin(u*.6-.9)+.78*tip
        const width = r*(.92-.55*tip+.16*Math.sin(u*.86))
        return [centre+s*width,y,-t]
      }
      const end = Math.min(length,d+.5)
      quad(c,p(d,-1),p(d,1),p(end,1),p(end,-1))
    }
  }
}

function fence({box,face,quad}) {
  // Outer edge is the hinge. Mirror in the opposite lane.
  box(ink,-1.58,1.58,.13,2.71,.19)
  face(0xed5713,.012,-3.08,-.08,.21,2.61)
  face(0x4c2e4c,.018,-3.01,-.15,.31,2.51)
  for (let i=0; i<11; i++) face(0xe95816,.026,-2.98+i*.26,-2.87+i*.26,.28,2.52)
  for (const y of [.33,2.05]) {
    face(ink,.04,-3.09,-.07,y-.045,y+.52)
    face(gold,.05,-3.06,-.1,y,y+.47)
    for (let i=0; i<5; i++) face(ink,.06,-3.04+i*.56,-2.77+i*.56,y,y+.47,.27)
  }
  for (const s of [-1,1]) {
    const p = (x,y,z) => [x-1.58,1.41+s*y,z]
    for (const [c,r,d] of [[ink,.19,.067],[cream,.12,.08]]) {
      quad(c,p(-.72,-.65+r,d),p(-.72,-.65-r,d),p(.72,.65-r,d),p(.72,.65+r,d))
    }
  }
  for (const x of [-2.92,-.22]) {
    box(ink,x,.13,2.71,2.95,.18)
    face(gold,.01,x-.09,x+.09,2.72,2.91)
  }
}

function crew({box,face,tri}) {
  for (const s of [-1,1]) {
    const x = s*.135
    box(ink,x,.103,.02,.89,.25)
    face(0x39487d,.008,x-.076,x+.076,.15,.76)
    box(ink,x,.137,.01,.14,.32)
    face(gold,.01,x-.1,x+.1,.051,.12)
  }
  box(ink,0,.283,.8,1.42,.27)
  face(orange,.01,-.25,.25,.84,1.38)
  face(cream,.02,-.25,.25,.96,1.05)
  for (const x of [-.17,.1]) face(cream,.025,x,x+.07,1.05,1.38)
  box(ink,0,.21,1.42,1.85,.28)
  face(0xdc814e,.01,-.18,.18,1.44,1.73)
  face(ink,.023,-.21,.17,1.55,1.65)
  tri(cream,[-.15,1.63,.03],[-.06,1.63,.03],[-.16,1.56,.03])
  face(ink,.03,-.29,.25,1.67,1.76)
  face(gold,.04,-.25,.21,1.7,1.76)
  face(gold,.04,-.18,.18,1.74,1.88)
  face(cream,.05,-.13,-.06,1.77,1.86)
  face(ink,.03,.25,.38,.82,1.35,-.09)
  face(orange,.04,.28,.35,.97,1.3,-.07)
}

function signal({face,tri}) {
  face(ink,.042,-.84,0,-.095,.095)
  face(orange,.05,-.59,0,-.061,.062)
  face(cream,.055,-.51,-.42,-.061,.062)
  face(ink,.055,-.78,-.72,-.26,.67)
  face(cream,.062,-.86,-.65,-.1,.1)
  tri(ink,[-.75,.68,.06],[-1.38,.51,.06],[-.75,.21,.06])
  tri(gold,[-.78,.64,.07],[-1.26,.5,.07],[-.78,.27,.07])
}

function rail({quad,strip,face}, {length, stripe = 4.8}, landing) {
  const span = length-1
  const rim = landing ? 0xff508f : cyan
  const takeoff = length-stripe
  strip(shadow,.018,-.34,.62,0,length)
  for (let i=.23; i<span; i+=2.6) {
    // Anchor the posts to wide footplates, including the sides seen from
    // the other lanes as the rider passes the stop.
    strip(ink,.13,-.31,.31,i-.08,i+.36)
    strip(gold,.136,-.26,.26,i-.04,i+.31)
    for (const s of [-1,1]) {
      const p = (x,y,z) => [s*x,y,-i-z]
      quad(ink,p(.31,.02,-.08),p(.31,.13,-.08),p(.31,.13,.36),p(.31,.02,.36))
      quad(ink,p(.16,.13,0),p(.16,.78,0),p(.16,.78,.29),p(.16,.13,.29))
      quad(0x125063,p(.164,.16,.04),p(.164,.68,.04),p(.164,.68,.25),p(.164,.16,.25))
    }
    face(ink,-i,-.16,.16,0,.78)
    face(landing ? pink : 0x138387,-i+.01,-.11,.11,.1,.78)
    face(cream,-i+.02,-.105,-.037,.1,.78)
    face(ink,-i+.08,-.31,.31,.02,.13)
    face(orange,-i+.09,-.26,.26,.06,.107)
  }
  face(ink,0,-.53,.53,.61,.9)
  face(rim,.012,-.46,.46,.68,.845)
  for (const s of [-1,1]) {
    const p = (z,y,x=.53) => [s*x,y,-z]
    quad(ink,p(0,.61),p(0,.9),p(span,.9),p(span,.61))
    quad(landing ? 0xc52776 : 0x03959c,p(.06,.67,.535),p(.06,.84,.535),p(span,.84,.535),p(span,.67,.535))
    quad(ink,p(span,.61),p(span,.9),p(length,.025),p(length,0))
  }
  strip(ink,.9,-.53,.53,0,span)
  strip(rim,.909,-.46,.46,.06,span)
  strip(ink,.916,-.36,.36,.98,takeoff)
  strip(landing ? 0x7c1752 : 0x006f7a,.921,-.31,.31,1,takeoff-.06)
  // A separate toe, heel and three tread bars on each alternating sole.
  const steps = takeoff < 7.4 ? [1.45] : [1.45,takeoff*.5]
  for (const start of steps) {
    for (const s of [-1,1]) {
      const d = start+(s>0?.54:0)
      const tread = (a,b,u,v) => {
        const p = (x,z) => [s*(.15+x+z*.035),.93,-d-z]
        quad(cream,p(-u,a),p(u,a),p(v,b),p(-v,b))
      }
      tread(0,.51,.074,.105)
      for (let i=0; i<3; i++) tread(.64+.19*i,.76+.19*i,.113,.113)
      tread(1.2,1.64,.126,.074)
    }
  }
  // Stretch the hatching to the actual takeoff mark.
  strip(ink,.918,-.53,.53,takeoff,span)
  const count = Math.max(3,Math.round((span-takeoff)/.76))
  const pitch = (span-takeoff)/count
  for (let i=0; i<count; i++) {
    const d = takeoff+i*pitch, a = d+.46*pitch, b = d+.99*pitch
    quad(gold,[-.48,.928,-d],[.48,.928,-a],[.48,.928,-b],[-.48,.928,-d-.53*pitch])
  }
  strip(ink,.9,-.53,.53,span,length,.025)
  strip(rim,.91,-.45,.45,span,length,.035)
}

// Sharp flecks of hot metal catch the light as the soles touch down.
// Keep the spray behind the heels so the next takeoff stays visible.
function sparks({quad,tri}, landing) {
  for (const s of [-1,1]) {
    const p = (x,y,z) => [s*x,y,z]
    const flash = landing ? pink : cyan
    tri(flash,p(.12,.03,0),p(.41,.04,.11),p(.85,.05,1.29))
    tri(cream,p(.2,.05,.08),p(.35,.06,.16),p(.68,.08,.99))
    tri(gold,p(.22,.02,.07),p(.4,.02,.11),p(1.09,.48,.59))
    tri(cream,p(.27,.05,.09),p(.34,.05,.11),p(.86,.39,.5))
    tri(gold,p(.19,.07,.36),p(.37,.07,.37),p(.28,.09,1.54))
    quad(cream,p(.53,.17,.39),p(.65,.33,.49),p(.66,.52,.53),p(.57,.39,.46))
    quad(gold,p(.78,.13,.56),p(.91,.11,.65),p(1.15,.15,.8),p(.96,.18,.67))
  }
}

function ticket(punched) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 240
  const c = canvas.getContext('2d')
  c.lineJoin = 'round'
  c.strokeStyle = '#1a1029'
  c.lineWidth = 14
  function shape(fill,d,w) {
    const path = new Path2D(d)
    c.fillStyle = fill
    c.fill(path)
    c.lineWidth = w
    c.stroke(path)
  }
  shape('#ffdf88','M37 12H443L469 40V91A29 29 0 0 0 469 149V200L443 228H37L11 200V149A29 29 0 0 0 11 91V40Z',17)
  c.strokeStyle = '#008989'
  shape('#fff6c7','M52 35H429L445 51V75Q390 120 445 165V189L429 205H52L35 189V165Q90 120 35 75V51Z',9)
  c.strokeStyle = '#1a1029'
  c.setLineDash([7,12])
  c.stroke(new Path2D('M322 15V225'))
  c.setLineDash([])
  shape('#34ffcf','M124 164V82Q124 62 143 62H244Q263 62 263 82V164L248 181H138Z',9)
  shape('#fff7db','M137 85H250V125H137Z M174 85V125 M212 85V125 M193 62L164 45H222L193 62 M148 181L139 198 M239 181L248 198 M125 148H263',7)
  shape('#ffdf26','M208 148A15 15 0 1 1 178 148A15 15 0 1 1 208 148',7)
  const punch = new Path2D('M343 79L370 100H383L405 79L401 119L409 131L391 144L383 162H369L362 144L344 131L351 119Z')
  if (punched) c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#ffbd33'
  c.fill(punch)
  c.globalCompositeOperation = 'source-over'
  c.strokeStyle = punched ? '#1a1029' : '#f37336'
  c.stroke(punch)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(new THREE.PlaneGeometry(1.95,.975),
    new THREE.MeshBasicMaterial({map,alphaTest:.5}))
}

export function createEncounterProps(acquire, geometry, paint) {
  const mesh = (key, draw) => acquire(key, () => new THREE.Mesh(geometry(draw),paint))
  const lane = 3.4
  let art
  // Street-level runners can pass under the awning without losing the
  // camera to its ceiling. Only clip the part between the kid and lens.
  const under = paint.clone()
  under.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0,0,-1),-.62)]
  function locate(node,g,x,z,y=0) {
    const p = track(g.distance,x,z)
    node.position.set(p.x,y,p.z)
    node.rotation.y = p.yaw
  }

  function relay(g,o) {
    const {length,z,x} = o
    // The full relay follows the bend in short shopfronts. Overlap the
    // joints slightly so daylight never shows through the outside edge.
    const span = length > 28 ? 20 : length
    for (let start=0; start<length; start+=span) {
      const canopy = acquire('awning'+length+'/'+start, () =>
        new THREE.Mesh(geometry(d => awning(d,span,start,length)).translate(0,0,span/2),paint))
      placeSection(canopy,g.distance,x*lane,z,start,start+span)
      if (span < length) canopy.scale.z *= 1.013
      canopy.scale.x = x
      canopy.material = g.x*x > .44 && g.y < 2.6 ? under : paint
    }
    if (o.wall) return

    art ??= mural()
    const panel = acquire('mural', () => art.panel)
    panel.material = art.prints[Number(!!o.complete)]
    locate(panel,g,x*6.91,z+length,5.85)
    panel.rotation.y -= x*.42
    const t = Math.min(1,(g.time-(o.completeTime ?? 0))/.42)
    panel.scale.setScalar(1+(o.complete ? .14*Math.sin(Math.PI*t) : 0))
  }

  // Keep the stacked silhouettes apart. Let each row come out of the
  // violet shade as the previous one drops below the chase camera.
  const shade = new THREE.Color(0x8873ad)
  const preview = []
  function rowPaint(g,o) {
    if (!o.row || o.hit) return paint
    const ahead = g.objects.find(a => a.encounter === o.encounter && a.row === o.row-1)
    if (!ahead || ahead.z <= 0) return paint
    const mat = preview[o.row] ??= paint.clone()
    mat.color.lerpColors(paint.color,shade,THREE.MathUtils.smoothstep(ahead.z,0,6))
    return mat
  }

  function works(g,o) {
    const elapsed = o.hit ? g.time-o.hitTime : 0
    const fold = THREE.MathUtils.smoothstep(elapsed,.1,.98)
    if (o.type !== 'fence') return fold
    // Each fence has a crew member on its own kerb. If the opening is on
    // the outside, the middle fence folds towards it, then slides across
    // once the striped sign or bar has retracted below the street.
    const s = o.hinge ?? (o.x || g.objects.find(a =>
      a.encounter === o.encounter && a.works && a.type !== 'fence').x)
    const slide = o.x ? 1 : THREE.MathUtils.smoothstep(elapsed,.98,1.58)
    const gate = mesh('fence',fence)
    locate(gate,g,s*(1.58+lane*slide),o.z)
    gate.scale.x = s
    gate.rotation.y -= s*fold*Math.PI/2
    const worker = mesh('crew',crew)
    locate(worker,g,s*5.54,o.z-.84,.17)
    worker.scale.x = s
    const arm = mesh('signal',signal)
    gate.material = worker.material = arm.material = rowPaint(g,o)
    locate(arm,g,s*5.32,o.z-.86,1.46)
    arm.scale.x = s
    arm.rotation.z = s*(.76-2.1*fold+.09*Math.sin(6*g.time))
  }

  const dimmed = paint.clone()
  function slide(g,o) {
    const x = lane*o.x
    if (o.type === 'ticket') {
      if (o.z < -.65) return
      // Only a complete chain earns the ticket.
      // Reveal it on contact and keep it for the jump off the taper.
      let pop = 1
      if (o.special === 'switch') {
        const s = g.scenes[0]
        if (s?.ticket !== o || s.broken || s.landed !== s.rails.length ||
            !(g.sliding || s.launched === s.rails.at(-1) || g.time <= s.graceUntil)) return
        pop = Math.min(1,(g.time-s.grindAt)/.19)
      }
      const card = acquire('ticket', () => ticket(false))
      const bounce = Math.sin(Math.PI*pop)
      locate(card,g,x,o.z,o.y+.095*Math.sin(g.time*5)-.42*(1-pop)+.29*bounce)
      card.scale.setScalar(.8+.2*pop+.24*bounce)
      card.rotation.z = .2+.12*Math.cos(g.time*4)
      card.rotation.y += .36*Math.sin(g.time*3)
      return
    }
    const landing = o.special === 'switch' && !o.direction
    const key = ['rail',o.length,o.stripe,landing].join('/')
    const bar = acquire(key, () =>
      new THREE.Mesh(geometry(d => rail(d,o,landing)).translate(0,0,o.length/2),paint))
    const chain = g.scenes[0]
    if (chain?.broken && chain.rails?.[o.leg-1] === o) {
      dimmed.color.lerpColors(paint.color,shade,THREE.MathUtils.smoothstep(
        g.time, g.chainBrokenUntil-1.1, g.chainBrokenUntil-.85))
      bar.material = dimmed
    } else bar.material = paint
    // A missed landing goes past the side of the rail. Keep the camera
    // and runner on their normal line rather than intersecting the steel.
    const bypass = g.sliding ? 0 : (1-THREE.MathUtils.smoothstep(Math.abs(g.x-o.x),.07,.45)) *
      (1-THREE.MathUtils.smoothstep(o.z,0,1.5)) * (1-THREE.MathUtils.smoothstep(g.y,0,.64))
    placeSection(bar,g.distance,x+(o.x || -o.direction || 1)*bypass,o.z,0,o.length)
  }

  // Both effects follow the rider. At full speed the rail can be well
  // behind the camera before the punched ticket finishes spinning away.
  function tricks(g) {
    if (g.sliding) {
      const s = g.scenes[0], landing = s.grind === s.rails?.at(-1)
      const t = (g.time-s.grindAt)/.28
      if (t < 1 && !s.broken) {
        const spray = mesh('sparks'+landing,d => sparks(d,landing))
        spray.position.set(g.x*lane,g.y+.035,.04)
        const size = (.6+.4*Math.sin(Math.PI*t))*(1-THREE.MathUtils.smoothstep(t,.53,1))
        spray.scale.setScalar(size*(landing ? 1.22 : 1))
      }
    }
    if (g.ticketTime != null && g.ticketTime < .63) {
      const t = g.ticketTime/.63
      const card = acquire('punched', () => ticket(true))
      if (g.ticketLane) card.position.set(g.ticketLane*(1.8-t*.91),3.88+2.4*t,.36)
      else card.position.set(1,4.95+1.45*t,.36)
      card.rotation.z = .17+t*.43
      card.scale.setScalar((g.ticketLane ? 1 : .85) *
        (1+.2*Math.sin(t*Math.PI)-THREE.MathUtils.smoothstep(t,.57,1)))
    }
  }
  return {relay,works,slide,rowPaint,tricks}
}
