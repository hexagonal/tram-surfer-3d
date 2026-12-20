import * as THREE from 'three'
import {outline} from './ink.js'
import {track, placeSection} from './curves.js'
import {placeJumpMarker} from './jump-markers.js'
import {megaZone} from './jump-zones.js'

const ink = 0x190e32, violet = 0x8020fc, lilac = 0xe098ff, purple = 0x4a137f
const gold = 0xffc019, sun = 0xfff653, cream = 0xffffde

// Faceted medallion. Keep the raised bolt visible throughout the turn.
function lightning({quad,tri}) {
  const bands = [[.68,-.11],[.68,.05],[.62,.1],[.53,.1],[.49,.07],[0,.07]]
  const p = (i,b) => {
    const [r,z] = bands[b], a = i*Math.PI/16
    return [Math.sin(a)*r,Math.cos(a)*r,z]
  }
  for (let i=0; i<32; i++) {
    const tint = [ink, ink, i<2 || i>=26 ? cream : i<10 || i>=21 ? lilac : 0xa835ff,
      i>10 && i<20 ? lilac : purple, violet]
    for (let j=0; j<5; j++) quad(tint[j],p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1))
  }
  for (const [c,s,z] of [[ink,1.18,.11],[gold,1,.12],[sun,.94,.13]]) {
    const tip = (x,y) => [x*s,y*s,z]
    quad(c,tip(-.32,-.065),tip(-.065,.4),tip(.246,.4),tip(.029,.074))
    quad(c,tip(-.32,-.065),tip(.029,.074),tip(.318,.074),tip(-.048,-.065))
    tri(c,tip(-.048,-.065),tip(.318,.074),tip(-.201,-.475))
  }
}

// A fluted golden stalk and a broad violet cap set with amber diamonds.
function mushroom({quad,tri}) {
  const n = 24
  function band(rows) {
    const p = (i,j) => {
      const [r,h] = rows[j], a = i*2*Math.PI/n
      return [r*Math.sin(a),h,.81*r*Math.cos(a)]
    }
    for (let j=1; j<rows.length; j++) {
      for (let i=0; i<n; i++) {
        const [,,light,shade=light] = rows[j]
        quad(i>2 && i<15 ? shade : light,p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j))
      }
    }
  }
  band([[0,-.61],[.24,-.61,ink],[.35,-.51,ink],[.35,-.46,0xdc641b,ink],
    [.24,-.16,sun,gold],[.27,-.04,gold,0xcb5518],[0,0,ink]])
  band([[0,-.12],[.6,-.12,ink],[.78,-.035,purple,ink],[.8,.04,ink],
    [.77,.11,gold,0xef711e],[.66,.34,violet,purple],[.46,.54,0xab3dff,violet],
    [.23,.64,lilac,0xc16aff],[0,.65,lilac]])
  for (let i=0; i<8; i++) {
    const a = i*Math.PI/4
    const p = (w,h,r) => [Math.sin(a)*r + Math.cos(a)*w, h,
      .81*(Math.cos(a)*r - Math.sin(a)*w)]
    const left = p(-.184,.32,.722), right = p(.184,.32,.722)
    tri(sun,left,right,p(0,.535,.515))
    tri(gold,right,left,p(0,.13,.792))
    tri(cream,left,p(-.064,.32,.748),p(0,.535,.52))
  }
}

// Broken asphalt conceals the rails. Foreshorten the exposed faces of
// the far lip into the black centre so the street can remain continuous.
function gap({strip,quad,tri},length) {
  strip(ink,.038,-1.66,1.66,-.37,length+.37)
  strip(0x060410,.044,-1.49,1.49,0,length)
  for (const s of [-1,1]) {
    const p = (x,d) => [s*x,.053,-d]
    for (let i=0; i<length; i++) {
      const chip = 1.25+.16*Math.sin(13.8*i+s)
      quad(0x39244f,p(1.43,i),p(1.48,i+1),p(chip,i+.78),p(1.31,i+.11))
      quad(gold,p(1.49,i+.11),p(1.62,i+.3),p(1.62,i+.82),p(1.49,i+.63))
      if (i%3===1) {
        tri(ink,p(1.61,i),p(2.01,i+.62),p(1.61,i+.38))
        tri(ink,p(1.82,i+.42),p(2.15,i+.07),p(1.91,i+.56))
      }
    }
    for (let i=0; i<4; i++) {
      const x = i*.36, d = length-.59-.27*Math.cos(i*2+s)
      quad(0x452656,p(x,length),p(x+.34,length),p(x+.29,d),p(x,d-.17))
      quad(gold,p(x,-.3),p(x+.17,-.3),p(x+.35,-.04),p(x+.18,-.04))
      quad(gold,p(x,length+.3),p(x+.17,length+.3),p(x+.35,length+.04),p(x+.18,length+.04))
    }
  }
}

// Even a jump that lands just short should drop back into the gap.
export function fallDepth(g) {
  const gap = g.objects.find(o => o.type === 'gap' && o.z <= 0 && o.z+o.length >= 0)
  return gap ? THREE.MathUtils.clamp(-gap.z-gap.length/2,-1.7,1.7) : -1.7
}

// A brief cartoon impact as the skates disappear below the road.
function impact({tri}) {
  for (let i=0; i<12; i++) {
    const a = i*Math.PI/6
    const ray = (offset,r) => [r*Math.sin(a+offset),r*Math.cos(a+offset),0]
    tri(i%2 ? cream : gold,ray(-.09,.58),ray(.09,.58),ray(0,i%2 ? .96 : 1.21))
  }
}

function streaks({tri,quad}) {
  for (const s of [-1,1]) {
    const p = (x,y,z) => [s*x,y,z]
    for (const [x,y,z,r] of [[.31,.14,2.17,.127],[.48,.75,1.51,.083],[.39,1.21,1.18,.053]]) {
      const a = p(x-r,y,-.32), b = p(x+r,y,-.32), c = p(x+.27,y,z)
      tri(violet,a,b,c)
      tri(lilac,p(x-r*.5,y+.005,-.3),p(x+r*.48,y+.005,-.3),p(x+.19,y+.005,z*.84))
      tri(cream,p(x-r*.25,y+.01,-.27),p(x+r*.16,y+.01,-.27),p(x+.11,y+.01,z*.53))
      tri(violet,p(x+2*r,y,.11),p(x+2.6*r,y,.11),p(x+3*r+.12,y+.09,z*.81))
    }
    quad(violet,p(.54,.36,.12),p(.63,.42,.1),p(.86,.51,.38),p(.74,.49,.36))
    tri(lilac,p(.86,.51,.38),p(.74,.49,.36),p(.98,.72,.63))
  }
}

export function createMegaProps(acquire, geometry, paint) {
  const mesh = (key,draw) => acquire(key, () => new THREE.Mesh(geometry(draw),paint))

  function place(g,o) {
    if (o.type === 'gap') {
      const hole = acquire('gap'+o.length, () => new THREE.Mesh(
        geometry(d => gap(d,o.length)).translate(0,0,o.length/2),paint))
      placeSection(hole,g.distance,o.x*3.4,o.z,0,o.length)
      if (g.mega > 0) placeJumpMarker(acquire, g, o, megaZone)
      return
    }
    const bolt = o.purple
    const pickup = bolt ? mesh('lightning',lightning) :
      acquire('mushroom', () => outline(new THREE.Mesh(geometry(mushroom),paint),.036))
    const p = track(g.distance,o.x*3.4,o.z)
    pickup.position.set(p.x,o.y+.087*Math.sin(g.time*5),p.z)
    pickup.rotation.set(bolt ? -.35 : -.18,p.yaw+.35*Math.sin(g.time*4),.09*Math.cos(g.time*5))
    return pickup.position
  }

  function boost(g) {
    if (g.fell && g.fall>.48 && g.fall<1) {
      const t = (g.fall-.48)/.52
      const burst = mesh('impact',impact)
      burst.position.set(g.x*1.07,.18,.65*fallDepth(g))
      burst.rotation.set(-Math.PI/2,0,t*.31)
      burst.scale.setScalar(1.11*Math.sin(t*Math.PI))
    }
    if (!g.mega || g.fell) return
    const tails = mesh('streaks',streaks)
    tails.position.set(g.x*3.4,g.y,0)
    tails.scale.set(1+.07*Math.sin(31*g.time),g.roll ? .51 : 1,
      (.94+.13*Math.sin(34*g.time))*Math.min(1,g.mega*6))
    tails.rotation.y = -.38*(g.lane-g.x)
  }
  return {place,boost}
}
