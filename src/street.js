// The street runs towards -Z. Bake the sun and the ink into each block's
// vertex colours so that its hundreds of architectural details draw together.
import {
  Group, Plane, Vector3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial,
} from 'three'
import {riverbank, createWater} from './yarra.js'
import {district} from './scenery.js'
import {streetLoop, track} from './curves.js'

const ink = 0x22193d, shadow = 0x493265, cream = 0xffebba, gold = 0xffb517
const green = 0x008452, pine = 0x063847, paving = 0xe6c5ab
const { sin, cos, PI } = Math
const length = 48
// One-based kerbside positions along each loop, negative on the left.
const yukata = {
  swanston: [3,-7,13], bourke: [-2,5,-7,11,-15], stkilda: [-3,12], collins: [6,-13]
}
// The same offset keeps the cloth, obi and print in a matching set.
const fabrics = [
  [0x3935a3,0xeb3063,0x008f93], [0xff3963,0xffcd32,0xff6741], [0xbafaff,0xfff4db,0xffec8a]
]

function tint(palette, offset) {
  return {palette, offset}
}

function buildBlock(scene, index, zone, clip, boundary, decorations) {
  const mall = zone === 'bourke', park = zone === 'stkilda', night = zone === 'collins'
  const positions = [], colors = [], indices = []
  const color = new Color()
  const ranges = []

  function face(c, ...points) {
    const start = positions.length / 3
    if (typeof c !== 'number') {
      ranges.push({start, end:start+points.length, tint:c})
      c = c.palette[c.offset % c.palette.length]
    }
    color.set(c)
    for (const p of points) {
      positions.push(...p)
      colors.push(color.r, color.g, color.b)
    }
    for (let i = 2; i < points.length; i++) indices.push(start, start+i-1, start+i)
  }

  function floor(c, x, y, z, w, d) {
    const n = Math.ceil(d/2)
    for (let i=0; i<n; i++) {
      const a = z+d/2-d*i/n, b = z+d/2-d*(i+1)/n
      face(c, [x-w/2,y,a], [x+w/2,y,a], [x+w/2,y,b], [x-w/2,y,b])
    }
  }

  function front(c, x, y, z, w, h) {
    face(c, [x-w/2,y,z], [x+w/2,y,z], [x+w/2,y+h,z], [x-w/2,y+h,z])
  }

  function side(c, x, y, z, d, h) {
    const n = Math.ceil(d/2)
    for (let i=0; i<n; i++) {
      const a = z+d/2-d*i/n, b = z+d/2-d*(i+1)/n
      face(c, [x,y,b], [x,y,a], [x,y+h,a], [x,y+h,b])
    }
  }

  // No rear walls or outward faces can be seen from the chase camera.
  function box(c, x, y, z, w, h, d, flank = c, top = c) {
    front(c, x, y, z+d/2, w, h)
    side(flank, x-Math.sign(x)*w/2, y, z, d, h)
    floor(top, x, y+h, z, w, d)
  }

  function disc(c, x, y, z, r, n = 16) {
    const ring = []
    for (let i = 0; i < n; i++) {
      const a = i*2*PI/n
      ring.push([x+r*cos(a),y+r*sin(a),z])
    }
    face(c, ...ring)
  }

  function skyline() {
    // Distant towers stay fixed at the vanishing point beyond the fog.
    if (park) front(0x68a599,0,-17,-116,315,20)
    for (let i = -14; i <= 14; i++) {
      const x = i*6, h = (12 + ((i+15)*11 % 25))*(park ? .64 : 1), z = -122 - (i&1)*8
      if (night) {
        box(i&1 ? 0x1a1742 : 0x2c2360,x,0,z,5.8,h,5)
        for (let y=3; y<h-1; y+=1.6) {
          for (let j=-2; j<=2; j++) {
            if (sin(j+37*y+i*3)<.2) front(j&1 ? 0xffb862 : 0x899aff,x+j,y,z+2.6,.68,.61)
          }
        }
        front(0xff498a,x,h,z,.19,1.3)
        continue
      }
      const style = (i+15)%3
      box([0x7faad5,0xa9c7e4,0x838ac5][style], x, 0, z, 5.8, h, 5, 0x686ab0)
      if (style===1) {
        for (let j=-2; j<=2; j++) front(0x7798d3, x+j, 2, z+2.6, .61, h-2)
        face(0x95b6df,[x-2.9,h,z+2.5],[x+2.9,h,z+2.5],[x+2.9,h+3,z+2.5])
      } else {
        box(0x5a7ebc, x, h, z, 4, style ? .5 : 1.8, 3)
        front(0xd3ebff, x-2, 2, z+2.6, .6, h-2)
        if (h > 23) front(0x5e69a4, x, h+1, z, .28, 4)
        for (let j = 7; j < h; j+=2) front(0x526cb2, x+.65, j, z+2.6, 4.4, .65)
      }
    }
  }

  function road() {
    const line = night ? 0x9588cc : cream
    floor(mall ? 0xe5a05b : park ? 0x89899c : night ? 0x272450 : 0xa597af, 0, 0, -24, 11.4, length)
    for (let lane = -1; lane <= 1; lane++) {
      const x = lane*3.4
      floor(mall ? 0xeeb873 : park ? 0x9e99a5 : night ? 0x363561 : 0xb3a3b5, x, .002, -24, 1.6, length)
      for (const sign of [-1,1]) {
        floor(night ? 0x100e26 : 0x402f53, x+sign*.74, .005, -24, .139, length)
        floor(night ? 0x9dcbff : 0xffe1ad, x+sign*.74+.023, .009, -24, .051, length)
      }
    }
    for (const s of [-1,1]) {
      floor(line, s*5.25, .004, -24, .1, length)
      box(shadow, s*13, 0, -24, 14.7, .18, length, shadow, mall ? 0xfcd28c : park ? 0xa5d42d : night ? 0x413674 : paving)
      floor(line, s*5.78, .186, -24, .25, length)
      floor(mall ? 0xe49740 : park ? 0xe0bc94 : night ? 0x614581 : 0xad8393, s*10.6, .186, -24, 3.6, length)
      for (let z = -2; z > -48; z-=4) {
        floor(line, s*1.7, .008, z, .105, 1.85)
        if (!park && !night) floor(0xc99790, s*7.3, .19, z, 3.1, .055)
      }
    }
  }

  function shop(s, z, i, setback) {
    const x = s*setback
    const h = 7.9 + i%3*2.6
    const wall = tint([0xf39f71, cream, 0xee8565, 0xffcf82], i)
    const awning = tint([green, 0xf8404a, 0x1996ad, 0xff8c19], i)
    box(0x9e5762, x+s*4, .18, z, 8, h, 12, wall, shadow)
    box(ink, x+s*3.8, h, z, 8.6, .19, 12, ink, cream)
    box(cream, x+s*3.8, h+.19, z, 8.6, .3, 12)
    side(ink, x-s*.04, .18, z, 12, 3.8)
    for (let j = -5; j<6; j+=2) {
      side(j===1 ? gold : 0x654774, x-s*.1, .38, z+j, 1.8, 2.35)
      side(0xffc367, x-s*.12, 2.4, z+j, 1.8, .32)
      for (let y = 4.3; y<h-2; y+=2.6) {
        side(ink, x-s*.05, y, z+j, 1.23, 2.1)
        side(0x504472, x-s*.08, y, z+j-.09, .98, 1.77)
        side(cream, x-s*.1, y-.1, z+j, 1.52, .16)
      }
    }
    box(ink, x-s, 2.78, z, 2.4, .34, 12)
    side(awning, x-s*2.23, 2.87, z, 11.93, .27)
    for (let a=z+6; a>z-6; a-=2) {
      face(awning,[x,4,a],[x,4,a-2],[x-s*2.2,3.12,a-2],[x-s*2.2,3.12,a])
    }
    face(awning,[x,4,z+6],[x-s*2.2,3.12,z+6],[x,3.12,z+6])
    side(ink,x-s*.17,4,z,12,.12)
    // Projecting sign with a little sunburst emblem.
    box(ink,x-s*.85,4.32,z+4,1.84,1.9,.29)
    front(awning,x-s*.85,4.42,z+4.17,1.63,1.7)
    disc(cream,x-s*.85,5.28,z+4.2,.57,8)
    disc(awning,x-s*.85,5.28,z+4.22,.24,8)
  }

  function sakura(x,h,z,scale) {
    // A scalloped ink silhouette with overlapping banks of sunlit blossom.
    const clusters = [[-1.82,-.48,.91],[1.68,-.27,.94],[.88,.47,1.08],
      [-.36,.86,1.16],[-1.44,.34,.79],[-.66,-.41,1.16],[.67,-.65,.84]]
    for (const [k,c] of [ink,0xce3976,0xff80ab,0xffbcd2,0xfff1ec].entries()) {
      for (const [dx,dy,r] of clusters) {
        const u=x+(dx-.05*k)*scale, v=h+(dy+.106*k)*scale
        const size = r*scale*[1,.94,.85,.72,.39][k]
        for (let j=0;j<5;j++) {
          const a=j*2*PI/5+dx
          disc(c,u+.54*size*cos(a),v+.49*size*sin(a),z+.46+k*.047,size*.565,9)
        }
      }
    }
    for (const [dx,dy,r] of clusters) {
      const u=x+(dx+.16*cos(dx*5))*scale, v=h+(dy+.18)*scale
      const petal = r<1 ? 0xff8fb7 : 0xf95e98
      for (let j=0;j<5;j++) {
        const a=j*2*PI/5+dx
        disc(petal,u+.16*r*scale*cos(a),v+.16*r*scale*sin(a),z+.68,.12*r*scale,7)
      }
      disc(cream,u,v,z+.71,.086*r*scale,7)
    }
    for (let j=0;j<20;j++) {
      const u=x+1.41*sin(j*4), v=z+1.73*cos(j*2.6)
      floor(j%2 ? 0xff87af : 0xffe1e8,u,.209,v,.11+.07*(j%3),.11)
    }
  }

  function tree(x,z,i) {
    const h = 4.9 + .5*(i%3)
    const r = 2.35 + .19*(i%3)
    const shade = 0x786598
    floor(shade,x,.205,z-.84,2.5,3.1)
    // The afternoon sun throws left-side foliage onto the outer track.
    // Keep the road shadow below the two strips of rail.
    if (x<0) {
      const leaf = (j,y) => {
        const a = j*PI/10 + i
        const radius = r*(j%2 ? .66 : .91)
        return [-5.22+radius*cos(a),y,z-2+radius*sin(a)]
      }
      for (let j=0; j<20; j++) {
        face(shade,[-5.22,.003,z-2],leaf(j,.003),leaf(j+1,.003))
      }
      face(shade,[x,.205,z+.36],[-5.65,.205,z-.41],[-5.65,.205,z-3.08],[x,.205,z-1.36])
    }
    box(ink,x,.18,z,.45,h,.52,ink,0xb26342)
    front(0xf8b14c,x-.035,.2,z+.28,.26,h)
    for (const s of [-1,1]) {
      face(ink,[x,2.2,z+.3],[x,3.1,z+.3],[x+s*1.6,4.2,z],[x+s*1.4,3.7,z])
      face(0xf8b14c,[x,2.57,z+.31],[x,2.95,z+.31],[x+s*1.46,4.03,z])
    }
    if (index===1 && x<0 && z===-42) return sakura(x,h,z,1)
    // Layer serrated silhouettes on the trunk to keep the graphic leaf edges.
    for (let k = 0; k < 4; k++) {
      const c = [ink,0x02634e,0x86c925,0xd2ef29][k]
      const radius = r*[1,.95,.89,.66][k]
      const point = j => {
        const a = j*PI/12 + i
        const size = radius*(j%2 ? .76 : 1)
        return [x+size*cos(a)-k*.115,h+size*sin(a)*.77+k*.16,z+.36+k*.065]
      }
      for (let j = 0; j < 24; j+=2) {
        face(c,[x,h+k*.16,z+.36+k*.065],point(j-1),point(j),point(j+1))
      }
    }
  }

  function stop(s,z) {
    const x = 7*s
    floor(0x795277, x,.207,z-.6,2.35,6)
    for (const j of [-2.6,0,2.6]) {
      box(pine,x+s*.5,.18,z+j,.22,2.85,.21,green)
    }
    box(ink,x,.55,z,.59,.16,4.9,ink,gold)
    box(gold,x+s*.25,.7,z,.12,.39,4.9)
    box(ink,x,2.88,z,2.33,.44,6.4,ink,green)
    box(green,x,2.98,z,2.36,.25,6.44)
    floor(cream,x,2.86,z,2.02,6.1)
    box(pine,x,.18,z+3.6,.12,3.72,.12)
    disc(ink,x,3.74,z+3.76,.55)
    disc(green,x,3.74,z+3.78,.49)
    front(cream,x,3.53,z+3.82,.51,.49)
    front(pine,x,3.71,z+3.86,.38,.21)
    for (const dx of [-.14,.14]) disc(cream,x+dx,3.48,z+3.86,.063,6)
  }

  function person(x,z,i,position) {
    const outfit = yukata[zone].indexOf(position)
    const shirt = tint([0xffac37,0xef658a,0x40adc6,cream,shadow], i)
    const [cloth,obi,print] = outfit<0 ? [] : fabrics.map(palette => tint(palette,outfit))
    const skin = [0xffb17a,0xba6246,0xf08661][i%3]
    const hair = [ink,0x71344d,ink,0xad4930][i%4]
    const dir = -Math.sign(x), pose = i%4
    const h = 1.49 - .055*(i%3)
    const lean = dir*(pose===1 ? .09 : .028)
    const strip = (c,a,b,w,u,d,v,t=.01) =>
      face(c,[x+a-w,b,z+t],[x+a+w,b,z+t],[x+u+v,d,z+t],[x+u-v,d,z+t])
    floor(0x775477,x+.15,.21,z-.12,.69,.48)
    for (const s of [-1,1]) {
      const foot = s*(pose===0 ? .21 : .11)
      const knee = foot*.72 + (pose===0 ? dir*.09 : 0)
      if (outfit<0) {
        strip(ink,s*.081,h-.47,.103,knee,.62,.078)
        strip(ink,knee,.62,.078,foot,.27,.059)
      } else strip(ink,foot,.41,.05,foot,.27,.05)
      front(ink,x+foot+dir*.03,.205,z+.022,.195,.1)
      front(cream,x+foot+dir*.03,.205,z+.025,.195,.03)
      const wave = pose===0 && s===dir
      if (outfit>=0) {
        const wrist = h+(wave ? .15 : -.35)
        strip(cloth,lean+s*.15,h-.01,.085,s*.34,h-.58,.116)
        strip(cloth,s*.32,h-.43,.105,s*.4,wrist,.068,.015)
        disc(print,x+s*.36,h-.33,z+.018,.06,4)
        disc(skin,x+s*.44,wrist,z+.03,.062,6)
        continue
      }
      const elbow = wave ? s*.42 : s*.28
      const hand = wave ? s*.5 : pose===2 ? s*.14 : s*.3
      const wrist = h+(wave ? .19 : pose===2 ? -.32 : -.52)
      const bend = h-(wave ? .08 : .28)
      strip(shirt,lean+s*.15,h-.01,.085,elbow,bend,.063)
      strip(skin,elbow,bend,.054,hand,wrist,.045,.026)
      disc(skin,x+hand,wrist,z+.03,.062,6)
    }
    if (outfit<0) strip(shirt,lean,h,.193,0,h-.55,pose===3 ? .25 : .18,.02)
    else {
      strip(cloth,lean,h,.195,0,h-.42,.195,.02)
      strip(cloth,0,h-.41,.19,0,.35,.267,.021)
      strip(ink,.13,h-.43,.026,-.08,.35,.012,.023)
      for (let j=0;j<4;j++) disc(print,x+.13*cos(j*2),.45+j*.12,z+.025,.065,4)
      strip(print,lean-.12,h,.043,.03,h-.225,.039,.024)
      strip(print,lean+.12,h,.043,-.12,h-.33,.04,.025)
      front(obi,x,h-.475,z+.028,.45,.19)
      front(cream,x,h-.406,z+.029,.45,.035)
    }
    const head = x+lean
    disc(hair,head,h+.155,z+.03,.207,9)
    if (pose===1) disc(hair,head-dir*.14,h+.326,z+.03,.109,7)
    disc(skin,head+dir*.047,h+.107,z+.04,.143,8)
    strip(hair,lean,h+.275,.15,lean-dir*.056,h+.163,.132,.05)
    if (pose===2 && outfit<0) front(gold,head+dir*.066,h+.206,z+.06,.51,.066)
  }

  function dome(x,y,z,r) {
    // Quarter circle swept around the vertical axis. Leave narrow ink ribs.
    const point = (a,b) => [x+r*cos(a)*cos(b),y+r*sin(b),z+r*sin(a)*cos(b)]
    for (let i = 0; i<16; i++) {
      const a = i*PI/8
      for (let j=0; j<5; j++) {
        const b = j*PI/10, t = b+PI/10
        const panel = j===0 ? pine : (i<3 || j===1) ? 0x379067 : 0x87bf52
        face(panel,point(a,b),point(a+.36,b),point(a+.36,t),point(a,t))
        face(ink,point(a+.36,b),point(a+PI/8,b),point(a+PI/8,t),point(a+.36,t))
      }
    }
    box(pine,x,y+r-.1,z,r*.23,r*.27,r*.23)
    box(ink,x,y+r*1.2,z,.115,r*.4,.115)
  }

  function station() {
    const x = 15, z = -43
    box(gold,x,0,z-7,13,10.25,14,0xf29826)
    box(ink,x,10.21,z-7,13.5,.3,14.3)
    box(cream,x,10.51,z-7,13.5,.25,14.3)
    dome(x,10.7,z-5,4.95)
    for (const s of [-1,1]) {
      const post = x+s*5.4
      box(ink,post,0,z,2,11.33,.86)
      box(gold,post,0,z+.11,1.79,11.22,.81)
      front(cream,post-.53,.17,z+.56,.43,10.6)
      for (const y of [4.05,7.16]) {
        front(0xe58026,post+.09,y,z+.58,.94,2.5)
        front(0xffd341,post+.09,y,z+.6,.74,2.23)
      }
      box(0xffcf39,post,10.3,z,2.06,.44,1.44)
      dome(post,11.25,z-.34,1)
    }
    // The arched glass entrance and the triangular pediment.
    for (const [y,c] of [[13.34,ink],[13.05,cream],[12.73,0xf59316]]) {
      const dz = z+13.61-y
      face(c,[x-5,10.12,dz],[x,y,dz],[x+5,10.12,dz])
    }
    disc(ink,x,4.39,z+.15,4.48,32)
    disc(0xffd341,x,4.39,z+.19,4.32,32)
    disc(shadow,x,4.39,z+.22,3.91,32)
    front(ink,x,0,z+.26,7.82,4.4)
    for (let j=-3; j<=3; j++) {
      front(gold,x+j,0,z+.3,.115,4.41+Math.sqrt(15.3-j*j))
    }
    front(gold,x,4.39,z+.35,8.3,.23)
    box(ink,x,3.31,z+.69,9,.61,1.5,pine,green)
    for (let j=-4; j<=4; j++) disc(cream,x+j*.89,3.64,z+1.52,.24,10)
    disc(ink,x,10.2,z+1,1.24,32)
    disc(cream,x,10.2,z+1.04,1.055,32)
    for (let i=0; i<12; i++) {
      const a = i*PI/6
      disc(ink,x+.89*cos(a),10.2+.89*sin(a),z+1.08,.067,4)
    }
    front(ink,x,10.13,z+1.12,.12,.84)
    face(ink,[x-.05,10.12,z+1.12],[x+.06,10.24,z+1.12],[x-.56,10.59,z+1.12])
  }

  function stationWing() {
    box(gold,15,0,-14.5,13,8.7,19)
    for (let z=-6.5; z>-24; z-=3.15) {
      side(ink,8.42,.18,z,2.02,6)
      const arch = [[8.42,6.18,z-1.01]]
      for (let j=1; j<=8; j++) {
        arch.push([8.42,6.18+sin(j*PI/8),z-1.01*cos(j*PI/8)])
      }
      face(shadow,...arch)
      side(0xffce3a,8.33,.18,z,.13,7)
      side(cream,8.33,.18,z-1.4,.4,8.5)
    }
    box(ink,14.75,8.68,-14.5,13.14,.26,19)
    box(cream,14.75,8.94,-14.5,13.14,.32,19)
    box(pine,8,3.26,-14.5,1.8,.29,19,pine,green)
  }

  if (zone === 'yarra') {
    riverbank(index,{box,face,side,front,disc,floor})
  } else {
    if (index < 0) skyline()
    else road()
    if (zone !== 'swanston') district(zone,index,{box,face,side,front,disc,floor,person,sakura,tint})
  }
  if (zone === 'swanston' && index >= 0) {
    if (index === 0) station()
    if (index === 1) stationWing()
    for (const s of [-1,1]) {
      for (let j=0; j<4; j++) {
        const z = -6-j*12
        const i = index*4+j+(s>0?2:0)
        const plaza = index===0 && s>0
        if (!(index===1 && s>0 && j<2)) shop(s,z,i,plaza && j>0 ? 20 : 11)
        if (j === 1 && !plaza && (index%2===0 ? s<0 : s>0)) stop(s,z)
        else if (!plaza || !j) tree(s*7.54,z,i)
        person(s*(6.39+.14*(i%3)),z+4-(s>0 ? 1.36 : 0),i,s*(index*4+j+1))
        person(s*(plaza?10:8.83),z-2,i+2)
        if (plaza) person(12.5,z-3,i+4)
      }
    }
  }

  // Bake the bend in each block's own tangent frame once. Updating
  // only the block transforms keeps bounds and frustum culling valid.
  if (index >= 0) {
    for (let i=0; i<positions.length; i+=3) {
      const point = track(index*length, positions[i], -positions[i+2])
      positions[i] = point.x
      positions[i+2] = point.z
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  if (ranges.length) decorations.push({attribute:geometry.attributes.color, ranges})
  geometry.setIndex(indices)
  const mesh = new Mesh(geometry, new MeshBasicMaterial({
    vertexColors:true, side:DoubleSide, fog:index>=0,
    clippingPlanes:index<0 ? null : [clip], transparent:index<0,
  }))
  // Soften the pavement boundary with a shared colour on either side.
  // Distance to the clipping plane is linear, so only shade vertices.
  if (index>=0) mesh.material.onBeforeCompile = shader => {
    shader.uniforms.edge = boundary
    shader.vertexShader = 'uniform float edge;\n' + shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
       if (position.y < .004 || (position.y >= .18 && position.y <= .19)) {
         float dz = abs((modelMatrix * vec4(position, 1.)).z + edge);
         vColor.rgb = mix(vec3(.31,.22,.32), vColor.rgb, smoothstep(0., 5., dz));
       }`
    )
  }
  scene.add(mesh)
  return mesh
}

export function createStreet(scene) {
  const boundary = {value: 122}
  const decorations = []
  const water = createWater(scene)
  const districts = ['swanston','bourke','stkilda','collins','yarra'].map(zone => {
    const group = new Group(), clip = new Plane(new Vector3(0,0,1))
    const sky = buildBlock(group,-1,zone,clip,boundary,decorations)
    const blocks = Array.from({length:streetLoop/length},(_,i) => buildBlock(group,i,zone,clip,boundary,decorations))
    scene.add(group)
    return {group, zone, sky, blocks, clip}
  })

  // Start each session at a different point in the palettes without
  // drawing from the simulation's RNG. Reuse the baked buffers on retries.
  const color = new Color()
  let previous, variant = Date.now()
  return function update(game, blend = 0) {
    const {distance, zone, nextZone} = game
    if (previous !== game) {
      previous = game
      variant++
      for (const {attribute, ranges} of decorations) {
        for (const {start, end, tint} of ranges) {
          color.set(tint.palette[(variant+tint.offset) % tint.palette.length])
          for (let i=start; i<end; i++) attribute.setXYZ(i,color.r,color.g,color.b)
        }
        attribute.needsUpdate = true
      }
    }
    // Opposite clipping planes reveal the next street from the horizon.
    const edge = 132*(1-blend)**2-10
    boundary.value = edge
    water(game, blend, edge)
    for (const {group, zone:name, sky, blocks, clip} of districts) {
      const current = name === zone
      group.visible = current || (blend>0 && name===nextZone)
      if (!group.visible) continue
      const sign = current ? 1 : -1
      clip.setComponents(0,0,sign,edge*sign)
      sky.material.opacity = current ? 1-blend : blend
      sky.renderOrder = current ? 0 : 1
      // Keep the far pontoons inside the central span on both bends.
      if (name === 'yarra') sky.position.x = track(distance,0,80).x*.5
      // Recycle only after the rear of the station clears the camera.
      for (let i=0; i<blocks.length; i++) {
        const z = (distance + streetLoop - i*length) % streetLoop
        const point = track(distance, 0, z >= 70 ? streetLoop-z : -z)
        blocks[i].position.set(point.x, 0, point.z)
        blocks[i].rotation.y = point.yaw
      }
    }
  }
}
