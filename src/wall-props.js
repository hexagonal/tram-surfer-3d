import * as THREE from 'three'
import {placeSection} from './curves.js'
import {paintLead} from './wall-moves.js'
import {wallPaintEnd} from './wall-scenes.js'
import {blade,poster,takeoffPaint,lanewayPrint} from './wall-paint.js'

const ink = 0x211331, cream = 0xffefbe, gold = 0xffbe19, pink = 0xff287c, mint = 0x15ffca
const kerb = 5.55

// Local +Z is the near end. Build back into the shops from the contact
// plane at X=0. Mirroring the whole bay puts the corner on either kerb.
function building({face,quad,strip},r,base,night) {
  const brick = night ? 0x65316a : 0xdf6645
  const sun = night ? 0xb65a95 : 0xff9961
  const trim = night ? 0x9a87dc : cream
  const side = (col,x,a,b,y,h) =>
    quad(col,[x,y,a],[x,y,b],[x,h,b],[x,h,a])
  face(ink,r,0,4.56,0,base+9)
  face(brick,r+.01,.09,4.48,.16,base+8.9)
  side(brick,.05,-r,r,0,base+9)
  for (let j=0;j<30;j++) {
    const y = base+.3*j
    face(0x511e45,r+.018,.09,4.48,y,y+.022)
    for (let x=.14+.45*(j%2);x<4.45;x+=.9) face(sun,r+.021,x,x+.031,y+.022,y+.3)
    side(0x511e45,.044,-r,r,y,y+.022)
    if (y>4.6) for (let z=-r+.45*(j%2);z<r-.04;z+=.9) side(sun,.04,z,z+.03,y+.02,y+.3)
  }
  for (const y of [base+4.97,base+8.73]) {
    for (const [tint,x,h] of [[ink,-.16,-.18],[trim,-.19,-.065],[sun,-.2,.09]]) {
      face(tint,r-x,x,4.56,y+h,y+.18)
      side(tint,x,-r,r-x,y+h,y+.18)
    }
  }
  for (const x of [.44,2.56]) {
    face(ink,r+.027,x,x+1.41,base+5.53,base+8.36)
    face(0x4b3365,r+.037,x+.1,x+1.24,base+5.73,base+8.18)
    face(trim,r+.044,x,x+1.4,base+7.56,base+7.64)
    face(trim,r+.05,x-.12,x+1.55,base+5.42,base+5.6)
  }
  for (let i=0;i<4;i++) {
    const z = (i-1.5)*r/2
    side(ink,.03,z-.72,z+.72,base+5.53,base+8.36)
    side(night && i%2 ? gold : 0x46365e,.02,z-.57,z+.54,base+5.74,base+8.1)
    side(trim,.01,z-.69,z+.69,base+7.56,base+7.64)
    side(trim,-.08,z-.8,z+.8,base+5.43,base+5.63)
    if (base) {
      side(ink,.03,z-r/4,z+r/4,.02,base)
      side(0x513563,.02,z-r/4+.1,z+r/4-.1,.2,base-.33)
      side(gold,.01,z-r/4+.1,z+r/4-.1,1.99,2.37)
    }
  }
  face(ink,r+.024,0,4.55,base+.07,base+.27)
  face(ink,r+.025,.12,.65,base+.26,base+4.8)
  face(pink,r+.036,.22,.55,base+.27,base+4.8)
  face(mint,r+.045,.22,.4,base+.34,base+4.8)
  strip(0x4c3159,.012,-.52,.1,-r,r)
}

// Three ripped tracks. Their white edges fold away from the poster to
// reveal the backing paper, with a few loose flaps catching the light.
function gouges({quad,tri},paper) {
  for (let i=-1;i<=1;i++) {
    for (const [tint,x,w] of [[ink,-.009,.097],[cream,-.015,.081],
      [paper ? 0x702137 : 0x0d327a,-.021,.051],[paper ? 0xe78257 : mint,-.027,.033]]) {
      const point = (j,s) => {
        const z = .112*j-.97+.09*i
        const fray = .79+.25*Math.sin(13*j+i*4+s)
        return [x,.18*i-.04*z+s*w*fray*Math.sin(j*Math.PI/22),z]
      }
      for (let j=0;j<22;j++) quad(tint,point(j,1),point(j,-1),point(j+1,-1),point(j+1,1))
    }
    const z = .72-i*.29, y = .18*i-.04*z, flap = .09+.05*i
    tri(cream,[-.03,y,z],[-.04,y-.064,z+.25],[-.12,y-flap,z+.08])
    tri(paper ? pink : gold,[-.04,y-.064,z+.25],[-.12,y-flap,z+.08],[-.15,y-.11,z+.23])
  }
}

function flash({tri}) {
  for (const [tint,x,r] of [[ink,-.032,1],[gold,-.037,.95],[0xfffa5a,-.042,.79],[0xffffff,-.047,.62]]) {
    const ray = i => {
      const a = i*Math.PI/10, d = r*(i%2 ? .32 : .67+.16*Math.sin(i*5))
      return [x,d*Math.sin(a),1.55*d*Math.cos(a)]
    }
    for (let j=0;j<20;j++) tri(tint,[x,0,0],ray(j),ray(j+1))
  }
}

function fragments({tri},paper) {
  for (let i=0;i<24;i++) {
    const tint = [pink,cream,paper ? 0xfe8719 : mint,0xffee26][i%4]
    tri(tint,[0,0,0],[0,0,0],[0,0,0])
    tri(i%3 ? 0xfff8df : ink,[0,0,0],[0,0,0],[0,0,0])
  }
}

// One moving buffer for the whole spray, tumbling around the fold of
// each scrap. The leading pieces carry some of the skater's momentum.
function scatter(mesh,t) {
  const p = mesh.geometry.attributes.position
  for (let i=0;i<24;i++) {
    const a = i*2.4, v = 2+i%7*.62
    const x = -.06-t*(.52+i%5*.69)
    const y = t*(3.79+v*Math.sin(a)-10*t), z = t*(1.39*v*Math.cos(a)-2.3)
    const r = (.067+i%4*.024)*THREE.MathUtils.smoothstep(t,.075,.16)*
      (1-THREE.MathUtils.smoothstep(t,.25,.63))
    const u = a+t*(9+i%8), c = r*Math.cos(u), s = r*Math.sin(u)
    const j = i*6
    p.setXYZ(j,x,y+c,z+s)
    p.setXYZ(j+1,x-r,y-s,z+c*1.64)
    p.setXYZ(j+2,x+.3*r,y-.55*c,z-.55*s)
    p.setXYZ(j+3,x,y+c,z+s)
    p.setXYZ(j+4,x+.3*r,y-.55*c,z-.55*s)
    p.setXYZ(j+5,x-r*.95,y+.56*s,z-c)
  }
  p.needsUpdate = true
}

export function createWallProps(acquire,geometry,paint) {
  let badge, unfinished
  const posters = {}

  function wall(o,r,night) {
    const bay = new THREE.Mesh(geometry(d => building(d,r,o.base,night)),paint)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.68,3.68),badge ??= blade())
    sign.position.set(2.5,o.base+2.55,r+.074)
    const print = new THREE.Mesh(new THREE.PlaneGeometry(2*r-.13,4.45),posters[o.style] ??= poster(o.style,true))
    print.rotation.y = Math.PI/2
    print.position.y = o.base+2.49
    bay.add(sign,print)
    return bay
  }

  function strike(bay,o,time) {
    const paper = o.style === 'dingo'
    const cut = acquire('gouge'+paper,() => {
      const tear = new THREE.Mesh(geometry(d => gouges(d,paper)),paint)
      const bits = new THREE.Mesh(geometry(d => fragments(d,paper)),paint)
      bits.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage)
      bits.frustumCulled = false
      tear.add(new THREE.Mesh(geometry(flash),paint),bits)
      return tear
    })
    const t = time-o.struckAt
    cut.position.copy(bay.position)
    cut.rotation.copy(bay.rotation)
    cut.scale.copy(bay.scale)
    cut.position.y = o.struckY+.8
    cut.translateZ((o.length/2-o.struckZ)*bay.scale.z)
    const [burst,bits] = cut.children
    burst.visible = t<.26
    if (burst.visible) {
      burst.position.z = Math.max(-.81,o.z+o.struckZ)
      burst.scale.setScalar((.65+.2*Math.sin(t*22))*(1-THREE.MathUtils.smoothstep(t,.1,.26)))
    }
    bits.visible = t>.075 && t<.63
    if (bits.visible) scatter(bits,t)
  }

  function place(g,o) {
    const night = g.zone === 'collins', r = o.length/2+1.9
    const bay = acquire(['wall',o.style,night,o.length].join('/'),() => wall(o,r,night))
    placeSection(bay,g.distance,kerb*o.x,o.z,o.length/2-r,o.length/2+r)
    // A rigid wall spans the chord of the bend. Close its few centimetres
    // of daylight at the skates as the rider moves alongside.
    const plane = kerb*o.x + Math.tan(bay.rotation.y)*bay.position.z
    bay.position.x = THREE.MathUtils.lerp(plane,bay.position.x,
      THREE.MathUtils.smoothstep(Math.abs(bay.position.z),r-1,r+1))
    bay.scale.x = o.x
    if (o.style === 'dingo') {
      bay.children[1].material = o.enabled ? posters.dingo : (unfinished ??= poster('dingo',false))
    }
    if (o.struckAt != null) strike(bay,o,g.time)
    const lead = paintLead(g,o), end = o.length-wallPaintEnd(g,o)
    if (!g.practice && (!g.skating || !o.enabled || o.hit)) return
    if (o.z+end > -6 && (!o.base || g.y > 2.6 || o.z > lead)) {
      const mark = acquire('wallPrints',() => new THREE.Mesh(
        new THREE.PlaneGeometry(3.4,1).rotateX(-Math.PI/2),takeoffPaint()))
      placeSection(mark,g.distance,o.x*3.4,o.z,-lead,end)
      mark.position.y = o.base+.037
      mark.scale.z *= lead+end
      mark.scale.x = o.x
    }
  }

  function alley(g) {
    const s = g.scenes[0]
    if (!s) return
    // Short sections hug both kerbs through the bend. Keep the passive
    // paste-ups recessed behind the pink edge of each playable wall.
    for (let i=0;i<6;i++) {
      const z = s.start - 12 + i*11 - g.distance
      if (z < -18) continue
      for (const x of [-1,1]) {
        const tram = i%2 === (x>0 ? 1 : 0)
        const row = acquire('laneway'+tram,() => new THREE.Mesh(
          new THREE.PlaneGeometry(11,8).rotateY(Math.PI/2),lanewayPrint(tram)))
        placeSection(row,g.distance,6*x,z,0,11)
        row.position.y = 4
      }
    }
  }
  return {place,alley}
}
