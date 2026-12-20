import * as THREE from 'three'
import { toon } from './ink.js'

const ink = 0x190f27, rubber = 0x332744, cream = 0xffe5a5, gold = 0xffb22b
const glass = 0x6455aa, reflection = 0x382760, light = 0xfffdd9
const paint = toon(0xffffff).clone()
paint.vertexColors = true

// One buffer for the coachwork including the window reflections and lining.
// Each upright face has its own drawing coordinates in metres along and up.
function coachwork() {
  const positions = [], colors = [], tint = new THREE.Color()
  function polygon(color, points) {
    tint.set(color)
    for (let i = 2; i < points.length; i++) {
      positions.push(...points[0], ...points[i - 1], ...points[i])
      for (let j = 0; j < 3; j++) colors.push(tint.r, tint.g, tint.b)
    }
  }
  function face(x, z, endX, endZ, rake = 0, sill = 1.24) {
    const width = Math.hypot(endX - x, endZ - z)
    const dx = (endX - x) / width, dz = (endZ - z) / width
    function point(u, y, depth) {
      const d = depth - rake * Math.max(0, y - sill)
      return [x + dx * u - dz * d, y, z + dz * u + dx * d]
    }
    function shape(color, d, ...uv) {
      polygon(color, uv.map(([u, v]) => point(u, v, d)))
    }
    function rect(color, a, b, low, high, d = 0) {
      shape(color, d, [a, low], [b, low], [b, high], [a, high])
    }
    function disc(color, u, y, r, d) {
      const ring = Array.from({ length: 16 }, (_, i) => {
        const t = i * Math.PI / 8
        return point(u + r * Math.cos(t), y + r * Math.sin(t), d)
      })
      polygon(color, ring)
    }
    return { width, rect, shape, disc }
  }
  function mesh() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    return new THREE.Mesh(geometry, paint)
  }
  return { polygon, face, mesh }
}

function windowPane({ rect, shape }, a, b, bottom, top, front = false) {
  const w = b - a, h = top - bottom
  rect(ink, a, b, bottom, top, .018)
  rect(glass, a + .045, b - .045, bottom + .05, top - .085, .023)
  // Broken skyline along the bottom of the glass.
  shape(reflection, .03, [a+.045, bottom+.05], [b-.045, bottom+.05],
    [b-.045, bottom+h*.44], [a+.045, bottom+h*.25])
  rect(reflection, a + w*.52, a + w*.77, bottom+.06, bottom+h*.56, .031)
  shape(0xadabec, .038, [a+w*.12, bottom+h*.36], [a+w*.21, bottom+h*.4],
    [a+w*.59, top-.09], [a+w*.42, top-.09])
  if (front) {
    shape(ink, .044, [a+w*.31,bottom-.02], [a+w*.39,bottom-.02],
      [a+w*.79,bottom+h*.53], [a+w*.74,bottom+h*.53])
  } else {
    rect(ink, a, b, top-.24, top-.195, .04)
  }
}

const fleet = {
  W: { body: 0x087045, roof: 0xffedbb, route: '1   SOUTH MELB.', vintage: true },
  CITY: { body: 0x881737, roof: 0xfac681, route: '35  CITY CIRCLE', vintage: true },
  ART: { body: 0x3b3adf, roof: 0xffefcf, route: '8  TOORAK', vintage: true },
  Z: { body: 0xff6607, roof: 0xff8429, route: '67  CARNEGIE', lip: -.39 },
  B2: { body: 0x00774c, roof: 0x439b54, route: '19  NTH COBURG', lip: -.20, cars: 2 },
  E2: { body: 0xf5feff, roof: 0xe7f3f6, route: '96  ST KILDA', lip: -.65, cars: 3 }
}
const yellow = 0xffd500, emerald = 0x00ae56, lime = 0xbadd20

// Three dry-brush strokes with split tips and little drops of paint.
function mural({shape, disc}, x, w, y, h, index, depth = .016) {
  const palette = [0xff4461, 0xffbf00, 0x00e8d0, 0xff6d29, 0xff3b9a, 0x6541fe]
  for (let i=0; i<3; i++) {
    const color = palette[(index+i)%palette.length]
    const u = x + i*w*.25, d = depth+i*.002
    const tip = u+w*.43
    shape(color, d, [u,y], [u+w*.18,y], [tip,y+h*.93], [tip-w*.16,y+h*.78])
    shape(color, d, [u+w*.02,y+h*.15], [u+w*.06,y+h*.16], [tip-w*.14,y+h])
    shape(color, d, [u+w*.12,y], [u+w*.24,y], [tip+w*.05,y+h*.85])
  }
  disc(cream, x+w*.88, y+h*.22, h*.064, depth+.008)
  disc(0x00ffca, x+w*.06, y+h*.8, h*.092, depth+.008)
}

// Stagger the mural along the outer half metre of the roof, leaving
// the cream centre uninterrupted beneath the runner and coin trail.
function roofMural(work, length) {
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1
    const z = -2.3 - i*(length-4.3)/6
    function shape(color, depth, ...points) {
      work.polygon(color, points.map(([u,v]) => [
        side*(1.2-v), 3.004+depth, z-side*u
      ]))
    }
    function disc(color, x, y, r, depth) {
      shape(color, depth, ...Array.from({length: 9}, (_, j) => {
        const angle = 2*Math.PI*j/9
        return [x+Math.cos(angle)*r, y+Math.sin(angle)*r]
      }))
    }
    mural({shape,disc}, -.93, 1.86, 0, .46, i, .002)
    disc(i%2 ? 0xff4461 : 0x6541fe, 1.04, .37, .056, .002)
  }
}

const signs = new Map()
function destination(model) {
  if (!signs.has(model)) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const c = canvas.getContext('2d')
    c.fillStyle = '#171224'
    c.fillRect(0, 0, 512, 96)
    c.fillStyle = fleet[model].vintage ? '#fff5c6' : '#ffc345'
    c.font = 'bold 78px sans-serif'
    c.textAlign = 'center'
    c.fillText(fleet[model].route, 256, 76, 488)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 4
    signs.set(model, new THREE.MeshBasicMaterial({ map }))
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(1.65, .255), signs.get(model))
}

function cab(work, tram, model) {
  const {vintage: heritage, body} = fleet[model]
  const span = heritage ? .49 : 1.06
  const nose = -.12, rake = heritage ? 0 : .255
  const front = work.face(-span, nose, span, nose, rake)
  const cheeks = [
    work.face(-1.45, -.62, -span, nose),
    work.face(span, nose, 1.45, -.62)
  ]
  for (const panel of [front, ...cheeks]) {
    const { rect, width, disc } = panel
    rect(ink, 0, width, .21, .47)
    rect(body, 0, width, .46, 1.24)
    rect(heritage ? cream : body, 0, width, 1.24, 2.63)
    rect(ink, 0, width, 2.55, 2.65, .01)
    rect(heritage ? gold : cream, 0, width, heritage ? 1.18 : .62,
      heritage ? 1.21 : .76, .012)
    if (heritage) {
      if (model === 'ART') mural(panel, 0, width, .47, .78, panel === front ? 2 : 0)
      if (model === 'CITY') {
        rect(gold, .034, .055, .51, 1.18, .012)
        rect(gold, width-.055, width-.034, .51, 1.18, .012)
        rect(gold, .034, width-.034, .51, .535, .012)
      }
      windowPane(panel, .035, width-.035, 1.32, 2.47, panel === front)
      const center = width/2
      if (panel === front) {
        disc(ink, center, .83, .256, .03)
        disc(gold, center, .83, .203, .06)
        disc(light, center, .84, .16, .09)
        disc(gold, center, 1.13, .04, .04)
      } else {
        disc(ink, center, .71, .105, .033)
        disc(model === 'CITY' ? gold : 0xff422a, center, .72, .071, .044)
      }
    }
  }
  if (!heritage) {
    for (const cheek of cheeks) {
      cheek.shape(ink, .018, [.03,1.24], [cheek.width-.03,1.24], [.33,2.53])
      cheek.shape(glass, .028, [.096,1.33], [cheek.width-.11,1.33], [.33,2.31])
    }
    for (const x of [0, span]) {
      windowPane(front, x, x+span, 1.24, 2.56, true)
      const lamp = x ? 1.74 : .38
      front.rect(ink, lamp-.26, lamp+.26, .78, 1.07, .018)
      front.rect(light, lamp-.185, lamp+.185, .84, 1.01, .026)
    }
    // Fill the wedges between the sloping screen and the cutaway corners.
    for (const s of [-1, 1]) {
      const x = s*span
      const wedge = [[x,1.24,nose],[x,2.63,nose],[x,2.63,nose-1.39*rake]]
      work.polygon(ink, s < 0 ? wedge : wedge.reverse())
    }
  }

}

function headboard(work, tram, model, lip) {
  const {body, vintage} = fleet[model]
  const board = work.face(-1.49, lip, 1.49, lip)
  const color = model === 'CITY' ? gold : vintage ? cream : body
  board.rect(ink, 0, 2.98, 2.54, 2.81)
  board.shape(ink, 0, [0,2.81], [2.98,2.81], [2.75,3], [.23,3])
  board.shape(color, .008, [.05,2.59], [2.93,2.59], [2.93,2.80], [2.73,2.96], [.25,2.96], [.05,2.80])
  if (model === 'ART') {
    mural(board,.08,.52,2.59,.23,0)
    mural(board,2.38,.52,2.59,.23,2)
  }
  board.rect(ink, .61, 2.37, 2.62, 2.93, .015)
  const sign = destination(model)
  sign.position.set(0, 2.775, lip+.022)
  tram.add(sign)
}

function side(panel, model) {
  const {vintage: heritage, body} = fleet[model]
  const { rect, width, disc } = panel
  rect(ink, 0, width, .36, 2.72)
  rect(body, 0, width, .43, 1.24, .005)
  rect(heritage ? cream : body, 0, width, 1.24, 2.56, .005)
  rect(heritage ? gold : cream, 0, width, heritage ? 1.18 : .62,
    heritage ? 1.21 : .76, .012)
  if (model === 'CITY') rect(gold, 0, width, .485, .515, .013)
  if (model === 'B2') rect(yellow, 0, width, .77, 1.29, .013)
  if (model === 'E2') rect(ink, 0, width, 1.19, 2.55, .013)
  const panels = Math.ceil(width/2)
  for (let i=0; i<panels; i++) {
    const w = width/panels, a = i*w
    if (model === 'ART') mural(panel, a, w, .45, .82, i)
    if (model === 'E2') {
      panel.shape(i%2 ? emerald : lime, .016, [a,.43], [a+w,.43], [a+w*.58,1.18])
      panel.shape(i%2 ? lime : 0x006b46, .017, [a+w*.42,.43], [a+w,.43], [a+w,1.18])
    }
  }
  for (const axle of [2.1, width-2.1]) {
    for (const wheel of [axle-.59, axle+.59]) {
      disc(ink, wheel, .32, .317, -.04)
      disc(0x655674, wheel, .32, .215, -.035)
      disc(rubber, wheel, .32, .12, -.03)
    }
  }
  const doors = heritage ? [width*.39, width*.61] : [1, width/2, width-1]
  let start = .015
  for (const door of [...doors, width+.68]) {
    const end = door-.70
    const count = Math.round((end-start)/(heritage ? 1.04 : 1.38))
    const spacing = (end-start)/Math.max(1,count)
    for (let j=0; j<count; j++) {
      const a = start+j*spacing
      windowPane(panel, a+.045, a+spacing-.045, 1.32, 2.46)
    }
    if (door > width) break
    rect(ink, door-.68, door+.68, .22, 2.53, .025)
    if (model === 'W') {
      rect(rubber, door-.59, door+.59, .52, 2.41, .03)
      for (const offset of [-.51, .48]) rect(gold, door+offset, door+offset+.04, .42, 2.42, .04)
      for (const y of [.24, .41, .58]) rect(gold, door-.65, door+.65, y, y+.047, .045)
    } else {
      for (const a of [door-.625, door+.025]) {
        rect(model === 'E2' ? yellow : cream, a, a+.6, .32, 2.46, .032)
        if (model === 'ART') mural(panel, a, .6, .32, .31, 1, .04)
        rect(ink, a+.07, a+.53, .63, 2.36, .038)
        rect(reflection, a+.114, a+.49, .69, 2.31, .044)
      }
    }
    start = door+.70
  }
}

// The B2 is broad and square. The E2 wraps a swept-back windscreen
// around a narrower cab with two facets between the screen and side wall.
function modernCab(work, model, setback) {
  const e = model === 'E2', body = fleet[model].body
  const r = e ? .9 : 1.19, rake = e ? .35 : .09
  const sill = e ? .96 : 1.24
  const panel = work.face(-r,-.1,r,-.1,rake,sill)
  const {rect,shape} = panel
  rect(body, 0, 2*r, .21, sill)
  rect(e ? ink : body, 0, 2*r, sill, 2.59)
  if (e) {
    rect(ink, 0, 2*r, .85, sill, .006)
    windowPane(panel,.015,1.785,.96,2.56,true)
    shape(0xadc2ce, .012, [0,.5], [1.8,.5], [1.48,.64], [.32,.64])
    rect(ink,.5,1.3,.25,.36,.012)
  } else {
    rect(yellow, 0, 2*r, .77, 1.28, .01)
    rect(ink, 0, 2*r, .425, .765, .01)
    for (const a of [.065,r]) windowPane(panel, a, a+r-.065, 1.32,2.5,true)
  }
  for (const s of [-1,1]) {
    const x = s*r
    const points = (y) => [
      [x,y,-.1-rake*Math.max(0,y-sill)],
      [s*(e ? 1.29 : 1.38),y,-.31-rake*Math.max(0,y-sill)],
      [s*1.45,y,-setback]
    ]
    function band(color, y, h) {
      const lo = points(y), hi = points(h)
      for (let i=0; i<2; i++) {
        const facet = [lo[i], lo[i+1], hi[i+1], hi[i]]
        work.polygon(color, s===1 ? facet : facet.reverse())
      }
    }
    band(body,.21,.77)
    band(e ? ink : yellow,.77,sill)
    band(ink,sill,1.37)
    band(reflection,1.37,2.46)
    band(ink,2.46,2.59)
    const a = s===1 ? 2*r-.58 : .06
    if (e) {
      shape(ink,.016,[a,.75],[a+.52,.75],[a+.52,.96],[a,.96])
      shape(light,.02,[a,.79],[a+.4,.79],[a+.51,.913],[a+.07,.9])
    } else {
      rect(light,a,a+.33,.49,.689,.03)
      rect(gold,a+.36,a+.5,.49,.689,.03)
    }
  }
}

function car(model, length, first) {
  const group = new THREE.Group(), work = coachwork()
  const {body,roof,vintage,lip: offset = -.06} = fleet[model]
  const lip = first ? offset : 0
  const nose = first ? model === 'E2' ? 1.24 : .62 : 0
  function deck(color, left, right, y, z, back) {
    work.polygon(color, [[left,y,z], [right,y,z], [right,y,back], [left,y,back]])
  }
  deck(0x362348,-1.52,1.72,.02,0,-length)
  if (first) {
    if (model !== 'E2') {
      work.face(-1.31,-.01,1.31,-.01).rect(ink,0,2.62,.29,.475)
      deck(rubber,-1.31,1.31,.475,-.01,-.57)
    }
    if (fleet[model].cars) modernCab(work,model,nose)
    else cab(work,group,model)
    headboard(work,group,model,lip)
  }
  work.face(-1.45,-nose,1.45,-nose).rect(ink,0,2.9,.12,2.78)
  work.face(1.45,-length,-1.45,-length).rect(body,0,2.9,.29,2.78)
  for (const s of [-1,1]) {
    const front = s > 0 ? -nose : -length
    const back = s > 0 ? -length : -nose
    side(work.face(s*1.45,front,s*1.45,back),model)

    const a = s > 0 ? lip : -length, b = s > 0 ? -length : lip
    const edge = work.face(s*1.49,a,s*1.49,b)
    edge.rect(ink,0,edge.width,2.54,2.81)
    edge.rect(body,0,edge.width,2.6,2.78,.005)
    if (model === 'CITY') edge.rect(gold,0,edge.width,2.64,2.69,.012)
    const count = Math.ceil(edge.width/1.55)
    for (let i=0; i<count; i++) {
      const w = edge.width/count
      if (model === 'ART') mural(edge,i*w,w,2.58,.22,i)
      const shoulder = model === 'ART' ? [body,0xff4461,0x00dabc,gold][i%4] :
        model === 'E2' ? (i%2 ? emerald : lime) : vintage && model === 'W' ? cream : body
      const z = a-s*w*i
      work.polygon(shoulder, [
        [s*1.49,2.81,z], [s*1.49,2.81,z-s*w], [s*1.26,3,z-s*w], [s*1.26,3,z]
      ])
    }
  }
  deck(ink,-1.26,1.26,3,lip,-length)
  const stripe = model === 'B2' || model === 'CITY' || model === 'E2'
  if (stripe) deck(model==='E2' ? emerald : gold,-1.21,1.21,3.002,lip-.05,-length+.05)
  const half = stripe ? 1.135 : 1.21
  deck(roof,-half,half,3.004,lip-.06,-length+.06)
  if (model === 'ART') roofMural(work, length)
  group.add(work.mesh())
  return group
}

function concertina(length) {
  const work = coachwork(), group = new THREE.Group()
  // Flexible rubber flanges overlap each car slightly to cover the outside
  // edge of the joint while its neighbours rotate through a bend.
  for (let i=0; i<10; i++) {
    const z = .15-i*(length+.30)/10, end = z-(length+.30)/10
    const color = i%2 ? ink : 0x82748e
    work.polygon(color,[[-1.41,2.987,z],[1.41,2.987,z],[1.41,2.987,end],[-1.41,2.987,end]])
    for (const s of [-1,1]) {
      const a = s>0 ? z : end, b = s>0 ? end : z
      work.face(s*1.41,a,s*1.41,b).rect(color,0,z-end,.28,2.987)
    }
    work.polygon(0x362348,[[-1.52,.02,z],[1.72,.02,z],[1.72,.02,end],[-1.52,.02,end]])
  }
  group.add(work.mesh())
  return group
}

export function createTram(model, length) {
  const tram = new THREE.Group()
  const cars = fleet[model].cars ?? 1, joint = .72
  const span = (length-joint*(cars-1))/cars
  let start = 0
  function addSection(group, name, size) {
    const end = start+size
    group.name = name
    group.userData = {start,end}
    for (const child of group.children) child.position.z += size/2
    group.position.z = -(start+end)/2
    tram.add(group)
    start = end
  }
  for (let i=0; i<cars; i++) {
    if (i) addSection(concertina(joint), 'joint'+i, joint)
    addSection(car(model,span,i===0), 'car'+i, span)
  }
  return tram
}
