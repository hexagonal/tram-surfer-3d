import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toon, outline } from './ink.js'
import { joint, shape, oval, block, taper, ink, white, skin, tongue, scarlet,
  crimson, teal, pine, gold, cream, sides } from './cast-parts.js'
import { directOpening } from './cast-opening.js'

const { sin, cos, PI, max, min } = Math
const { lerp, smoothstep } = T.MathUtils

function bake(root) {
  const mat = toon(0xffffff).clone()
  mat.vertexColors = true
  root.traverse(j => {
    if (!j.parts) return
    const mesh = new T.Mesh(mergeGeometries(j.parts), mat)
    j.add(j.inkWidth === 0 ? mesh : outline(mesh, j.inkWidth ?? .014))
    delete j.parts
  })
}

function wheels(shoe, billie) {
  const frame = joint(shoe, 0, -.105)
  if (billie) {
    // Twin trucks leave the central grind block clear. Keep the deployed
    // contact height identical to the three-wheel skate.
    block(frame, ink, 0, -.031, -.068, .129, .064, .45)
    for (const s of sides) {
      block(frame, pine, 0, -.072, -.068+s*.1375, .096, .088, .18)
      block(frame, teal, 0, -.046, -.068+s*.1375, .112, .036, .18)
    }
    for (const z of [-.26, -.151, .015, .124]) {
      const axle = (r, width, c) => shape(frame,
        new T.CylinderGeometry(r, r, width, 16).rotateZ(PI/2), c, 0, -.12, z)
      axle(.052, .08, 0xff574d)
      axle(.029, .105, ink)
      axle(.012, .114, white)
    }
    return frame
  }
  block(frame, ink, 0, -.032, -.068, .146, .068, .435)
  for (const s of sides) {
    block(frame, 0x09e6ef, .077*s, -.039, -.068, .028, .06, .416)
  }
  for (const z of [-.231, -.068, .095]) {
    const axle = (r, width, c) => shape(frame,
      new T.CylinderGeometry(r, r, width, 16).rotateZ(PI/2), c, 0, -.094, z)
    axle(.077, .095, 0x00f6ff)
    axle(.078, .043, 0xffc718)
    axle(.057, .118, ink)
    axle(.036, .132, 0xffc718)
    axle(.014, .14, white)
  }
  return frame
}

// A pair of tapered speed lines and flicks from each rear wheel. Bake once
// and bank them across the previous lane as the kid cuts into the next one.
function skateStreak(scene, side) {
  const points = [], colors = []
  function slash(x, y, z, dx, dy, dz, width, color) {
    points.push(x-width, y, z, x+width, y, z, x+dx, y+dy, z+dz)
    const c = new T.Color(color)
    for (let i = 0; i < 3; i++) colors.push(c.r, c.g, c.b)
  }
  slash(0, 0, 0, .1*side, 0, 1.5, .067, 0x00efd9)
  slash(0, .005, 0, .054*side, 0, .96, .033, 0xeaffff)
  slash(.075*side, .01, .13, .16*side, 0, .98, .02, 0x03ffff)
  slash(.03*side, .015, .02, .18*side, .17, .28, .038, 0xffd32a)
  slash(-.01*side, .02, .04, -.13*side, .13, .37, .027, 0xeeffff)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.Mesh(geom, new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide}))
  scene.add(mesh)
  return mesh
}

// A two-link leg solved from the ankle up. Rotate the knee plane outwards
// first, then undo both joints at the shoe so all wheels meet the road.
const angle = new T.Euler(), hipQ = new T.Quaternion(), shinQ = new T.Quaternion()
const flatQ = new T.Quaternion(), toeQ = new T.Quaternion()
function skateLeg(leg, x, y, z, slope, yaw, weight) {
  const { thigh, shin, shoe } = leg
  const a = .332, b = .338, d = min(a+b, Math.hypot(x, y, z))
  const knee = -Math.acos(min(1, (d*d-a*a-b*b)/(2*a*b)))
  const pitch = Math.atan2(-z, Math.hypot(x, y)) + Math.atan2(-b*sin(knee), a+b*cos(knee))
  hipQ.setFromEuler(angle.set(pitch, 0, Math.atan2(x, -y), 'ZXY'))
  shinQ.setFromEuler(angle.set(knee, 0, 0))
  flatQ.setFromEuler(angle.set(slope, yaw, 0, 'XYZ'))
  toeQ.multiplyQuaternions(hipQ, shinQ).invert().multiply(flatQ)
  thigh.quaternion.slerp(hipQ, weight)
  shin.quaternion.slerp(shinQ, weight)
  shoe.quaternion.slerp(toeQ, weight)
}

function pose(j, weight, x, y, z) {
  j.quaternion.slerp(hipQ.setFromEuler(angle.set(x, y, z, 'ZYX')), weight)
}

// A rolling or stumbling foot can pitch either way. Find its lowest edge
// while blending out of the IK on the road or the level lift step.
function footFloor({shoe, skate}, billie, deploy) {
  // A flattened wheel frame can sit above the toe. When the wheels are
  // stowed, use the actual outer dimensions of the sneaker sole instead.
  const foot = deploy ? skate : shoe
  foot.updateWorldMatrix(true, false)
  const m = foot.matrixWorld.elements
  const x = m[1], y = m[5], z = m[9]
  if (!deploy) {
    const half = billie ? .21 : .184
    return m[13] - .117*y - .068*z - half*Math.abs(z) - .112*Math.abs(x)
  }
  if (billie) return m[13] - .12*y + min(-.26*z, .124*z)
    - .052*Math.hypot(y,z) - .04*Math.abs(x)
  return m[13] - .094*y + min(-.231*z, .095*z)
    - .078*Math.hypot(y,z) - .0475*Math.abs(x)
}

function dressKid(hips, torso, bag, head, limbs, closeUp) {
  oval(hips, 0x242043, 0, 0, 0, .225, .132, .16)
  taper(torso, scarlet, .23, .18, 0, 0, 0, 0, .41, 0)
  oval(torso, scarlet, 0, .37, 0, .245, .155, .176)
  oval(torso, scarlet, 0, .075, 0, .247, .135, .235)
  oval(torso, crimson, 0, -.008, 0, .227, .074, .2)
  // Hood with a dark fold down the back.
  oval(torso, crimson, 0, .366, .186, .231, .14, .145, .4)
  oval(torso, scarlet, 0, .42, .15, .26, .127, .168)
  taper(torso, crimson, .052, 0, -.115, .433, .303, .065, .386, .32)
  block(torso, teal, 0, .246, .269, .084, .685, .05, closeUp ? .78 : -.78)
  block(torso, teal, 0, .244, -.191, .074, .657, .045, closeUp ? .78 : -.78)
  block(bag, pine, 0, -.11, .015, .337, .236, .143)
  block(bag, teal, 0, -.11, .05, .31, .22, .134)
  block(bag, 0x00dfb2, 0, -.06, .122, .33, .12, .042)
  block(bag, pine, 0, -.126, .122, .075, .075, .038)
  block(bag, 0xffcf39, 0, -.119, .147, .052, .036, .02)

  oval(head, skin, 0, .158, -.032, .225, .228, .218)
  oval(head, ink, 0, .217, .061, .264, .25, .249)
  for (const s of sides) {
    oval(head, skin, s*.222, .12, -.023, .062, .076, .05)
    if (!closeUp) {
      oval(head, white, s*.087, .177, -.221, .06, .072, .03)
      oval(head, ink, s*.076, .172, -.249, .02, .034, .01)
      block(head, ink, s*.089, .245, -.222, .127, .028, .038, s*.38)
    }
    taper(head, ink, .09, 0, s*.141, .337, -.07, s*.276, .199, -.167)
    taper(head, ink, .077, 0, s*.16, .143, .173, s*.24, .05, .275)
  }
  if (!closeUp) {
    oval(head, ink, 0, .055, -.206, .096, .076, .034)
    oval(head, tongue, 0, .026, -.232, .065, .034, .013)
    block(head, white, 0, .099, -.238, .13, .031, .014)
  }
  // A jagged, windswept silhouette, with warm planes visible from the chase camera.
  for (const [x,y,z] of [
    [-.36,.26,.23],[-.409,.398,.18],[-.28,.535,.18],[-.098,.584,.08],
    [.133,.494,.18],[.334,.41,.104],[.355,.256,.17],
    [-.304,.134,.29],[-.194,.411,.422],[.078,.39,.394],[.285,.162,.3],
    [-.161,.204,-.268],[.036,.257,-.29],
  ]) {
    taper(head, ink, .123, 0, x*.36, .28, z*.37, x,y,z)
  }
  oval(head, 0x4e2832, -.023, .359, .188, .181, .1, .13)
  taper(head, 0x4e2832, .068, 0, -.06, .37, .257, -.297, .325, .297)
  taper(head, 0x4e2832, .054, 0, .084, .372, .277, .205, .297, .299)

  for (const {s, arm, forearm, thigh, shin, shoe} of limbs) {
    oval(arm, scarlet, 0, -.104, 0, .116, .2, .113)
    taper(forearm, scarlet, .093, .115, 0, .03, 0, 0, -.139, 0)
    oval(forearm, crimson, 0, -.136, 0, .099, .055, .105)
    taper(forearm, skin, .074, .058, 0, -.14, 0, 0, -.271, 0)
    if (!closeUp) {
      block(forearm, skin, 0, -.313, 0, .141, .15, .151)
      oval(forearm, skin, -s*.054, -.286, -.057, .047, .067, .057)
    }
    taper(thigh, 0x39316a, .123, .145, 0, .019, 0, 0, -.266, 0)
    taper(thigh, 0x27204d, .145, .147, 0, -.239, 0, 0, -.279, 0)
    oval(thigh, skin, 0, -.292, 0, .087, .124, .087)
    taper(shin, skin, .089, .064, 0, 0, 0, 0, -.29, 0)
    taper(shin, white, .097, .087, 0, -.2, 0, 0, -.34, 0)
    oval(shin, white, 0, -.209, 0, .113, .058, .104)
    block(shoe, teal, 0, -.081, -.068, .21, .061, .354)
    block(shoe, white, 0, -.053, -.068, .224, .071, .368)
    oval(shoe, white, 0, -.007, -.073, .106, .085, .17)
    block(shoe, teal, 0, .014, .036, .184, .108, .128)
    for (const z of [-.16,-.066,.032]) block(shoe, ink, 0, -.111, z, .181, .012, .02)
  }
}

// A flat print on the back panel. Bake the feather shapes into the jacket
// so the bird stays sharp at close range without a separate texture or draw.
function magpie(torso) {
  function print(c, layer, ...xy) {
    const path = new T.Shape()
    path.moveTo(xy[0], xy[1])
    for (let i = 2; i < xy.length; i += 2) path.lineTo(xy[i], xy[i+1])
    shape(torso, new T.ShapeGeometry(path).scale(.001, .001, 1), c, 0, .05, .192 + .0015*layer)
  }
  // Tail, flight feathers, breast and upturned bill.
  print(ink, 0, -164,48, -55,134, 10,121, -68,17, -112,0, -106,18, -144,15, -135,34)
  print(white, 1, -147,47, -94,78, -104,59, -75,73, -106,32, -94,54, -130,30, -111,52)
  print(ink, 0, 13,146, -89,74, -83,94, -133,87, -115,113, -175,127, -146,146,
    -197,183, -153,186, -199,247, -151,230, -178,302, -125,270, -125,331,
    -66,276, -26,249, -8,207, 25,191)
  for (const [x,y] of [[-117,305],[-163,283],[-180,235],[-179,178],[-156,131],[-119,95]]) {
    print(white, 1, -17,184, x*.62-5, y*.62+49, x,y, x*.57-2, y*.57+95)
  }
  print(ink, 2, -102,80, -62,128, -6,161, 36,213, 54,273, 78,298, 105,302, 126,291,
    197,319, 139,269, 125,244, 126,188, 99,142, 59,113, 8,98, -44,102)
  print(white, 3, -48,125, 11,185, 44,226, 67,204, 98,205, 122,218, 114,168,
    89,189, 71,174, 49,184, 14,144, 17,164)
  print(white, 3, 130,284, 178,309, 133,272)
  print(white, 3, 87,276, 94,285, 103,285, 107,276, 100,269, 92,269)
  print(ink, 3, 30,118, 49,89, 76,82, 55,84, 58,65, 42,84, 12,112)
}

// Sweep cross-sections along a curved lock, with a crisp dye line at a bend.
function lock(joint, base, tip, rings) {
  const axis = new T.Vector3(0,0,1)
  const points = rings.map(([x,y,z]) => new T.Vector3(x,y,z))
  const vertices = [], faces = []
  const n = 9
  for (let i=0; i<points.length; i++) {
    const dir = points[min(points.length-1,i+1)].clone().sub(points[max(0,i-1)]).normalize()
    const side = dir.clone().cross(axis).normalize()
    const up = dir.clone().cross(side)
    for (let k=0; k<n; k++) {
      const t = k*2*PI/n, r = rings[i][3]
      const v = points[i].clone().addScaledVector(side,r*cos(t)).addScaledVector(up,r*.92*sin(t))
      vertices.push(...v.toArray())
      const a = i*n+k, b = i*n+(k+1)%n
      if (i) faces.push(a-n,b-n,a, b-n,b,a)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const g = geo.toNonIndexed()
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
  shape(joint,g,base,0,0,0)
  const dye = new T.Color(tip)
  for (let i=12*n; i<g.attributes.position.count; i++) dye.toArray(g.attributes.color.array, i*3)
}

function dressBillie(hips, torso, bag, head, limbs, closeUp) {
  const brown = 0xd4824b, yellow = 0xffcb00, blue = 0x404fe0, navy = 0x212374
  const coral = 0xff545a, plum = 0x39234c, violet = 0x663f80, pad = 0x45384c
  oval(hips, navy, 0, 0, 0, .226, .125, .166)
  shape(torso, new RoundedBoxGeometry(.49, .454, .378, 2, .069), yellow, 0, .244, 0)
  oval(torso, ink, 0, .008, 0, .237, .061, .201)
  block(torso, ink, 0, .007, .185, .387, .063, .04)
  block(torso, ink, 0, .17, -.187, .353, .25, .032)
  for (const s of sides) {
    block(torso, ink, s*.132, .316, -.184, .066, .266, .033, -s*.35)
    block(torso, yellow, s*.117, .119, -.205, .044, .141, .016, s*.79)
  }
  block(torso, yellow, 0, .244, -.207, .024, .447, .016)
  taper(torso, ink, .17, .222, 0,.421,0, 0,.55,0)
  taper(torso, yellow, .176, .225, 0,.425,0, 0,.536,0)
  block(torso, ink, 0, .474, -.214, .049, .126, .041)
  block(torso, white, 0, .472, -.236, .027, .063, .022)
  magpie(torso)
  block(bag, ink, .031, -.019, -.039, .214, .065, .106)
  block(bag, ink, 0, -.083, .012, .324, .163, .131)
  block(bag, coral, 0, -.098, .047, .321, .156, .114)
  block(bag, crimson, 0, -.071, .107, .283, .019, .009)
  for (const s of sides) block(bag, white, s*.061, -.077, .117, .029, .049, .016)

  oval(head, brown, 0, .155, -.036, .226, .228, .219)
  oval(head, plum, 0, .23, .058, .265, .252, .247)
  for (const s of sides) {
    oval(head, brown, s*.222, .119, -.023, .062, .076, .05)
    oval(head, white, s*.243, .069, -.06, .023, .023, .021)
    if (!closeUp) {
      oval(head, white, s*.091, .174, -.227, .064, .052, .028)
      oval(head, ink, s*.087, .177, -.253, .028, .04, .012)
      oval(head, white, s*.087-.011, .193, -.265, .009, .012, .006)
      block(head, ink, s*.1, .222, -.241, .14, .018, .024, s*.19)
      block(head, plum, s*.092, .262, -.218, .122, .024, .034, s*.38)
    }
    taper(head, plum, .096, 0, s*.165,.32,-.069, s*.215,.061,-.17)
    taper(head, ink, .087, 0, s*.14,.213,.178, s*.192,.081,.23)
    taper(head, plum, .087, 0, s*.077,.269,.222, s*.163,.074,.239)
    taper(head, violet, .039, 0, s*.083,.316,.237, s*.108,.187,.298)
    taper(head, violet, .061, 0, s*.161,.317,.167, s*.22,.168,.205)
  }
  if (!closeUp) {
    oval(head, ink, 0, .071, -.221, .088, .048, .025)
    block(head, white, 0, .082, -.241, .129, .028, .017, .079)
    oval(head, tongue, 0, .047, -.239, .039, .015, .009)
  }
  taper(head, plum, .116, 0, .132,.345,-.126, -.055,.233,-.287)
  taper(head, plum, .102, 0, .042,.369,-.117, .267,.243,-.182)
  taper(head, plum, .099, 0, -.101,.338,-.14, -.31,.143,-.225)
  taper(head, violet, .067, 0, -.041,.394,-.137, -.312,.248,-.243)
  for (const x of [.17,.218]) block(head, white, x, .313, -.189, .031, .103, .036, -.53)
  const pony = joint(head, -.092, .396, .19)
  oval(head, teal, -.091, .396, .189, .135, .109, .116)
  lock(pony, plum, coral, [[0,0,0,.058],[-.111,.136,.098,.121],[-.267,.166,.192,.126],
    [-.397,.091,.267,.093],[-.49,-.094,.309,0]])
  lock(pony, ink, coral, [[0,0,0,.054],[-.103,.123,.094,.105],[-.19,.127,.196,.099],
    [-.269,.062,.314,.076],[-.329,-.117,.426,0]])
  lock(pony, plum, violet, [[0,0,0,.057],[-.083,.171,.038,.092],[-.19,.246,.113,.097],
    [-.347,.267,.16,.065],[-.469,.206,.202,0]])
  lock(pony, plum, plum, [[0,0,0,.056],[-.006,.14,.048,.092],[-.034,.242,.074,.081],
    [-.095,.327,.073,.046],[-.194,.397,.068,0]])
  lock(pony, violet, plum, [[0,0,0,.053],[-.125,.171,.156,.075],[-.251,.211,.224,.074],
    [-.411,.18,.258,.055],[-.546,.101,.302,0]])

  for (const {s, arm, forearm, thigh, shin, shoe} of limbs) {
    oval(arm, yellow, 0, -.087, 0, .126, .18, .125)
    taper(arm, ink, .131, .119, 0,-.126,0, 0,-.231,0)
    taper(arm, white, .132, .123, 0,-.134,0, 0,-.222,0)
    oval(forearm, yellow, 0, -.045, 0, .126, .134, .126)
    taper(forearm, ink, .107, .081, 0,-.12,0, 0,-.168,0)
    taper(forearm, brown, .072, .058, 0,-.152,0, 0,-.282,0)
    taper(forearm, teal, .08, .076, 0,-.216,0, 0,-.278,0)
    if (!closeUp) {
      block(forearm, pine, 0,-.301,0,.145,.123,.152)
      block(forearm, teal, s*.057,-.295,0,.046,.09,.125)
      block(forearm, brown, 0,-.363,0,.126,.064,.127)
      oval(forearm, brown, -s*.055,-.317,-.053,.043,.06,.059)
    }
    taper(thigh, blue, .123,.145, 0,.018,0, 0,-.235,0)
    taper(thigh, navy, .146,.146, 0,-.223,0, 0,-.252,0)
    block(thigh, navy, s*.128,-.152,0,.07,.143,.178)
    block(thigh, blue, s*.143,-.115,0,.075,.061,.189)
    oval(thigh, ink, 0,-.297,0,.101,.122,.1)
    taper(shin, brown, .088,.065, 0,0,0, 0,-.284,0)
    taper(shin, ink, .098,.09, 0,.024,0, 0,-.083,0)
    block(shin, pad, 0,-.013,-.073,.174,.165,.088)
    block(shin, pad, s*.082,-.033,.015,.045,.059,.071)
    taper(shin, white, .098,.086, 0,-.209,0, 0,-.34,0)
    block(shoe, white, 0,-.067,-.068,.222,.084,.419)
    block(shoe, white, 0,-.008,-.068,.209,.095,.395)
    block(shoe, white, 0,.042,.033,.203,.173,.178)
    block(shoe, teal, 0,.066,.034,.216,.056,.183)
    block(shoe, white, 0,.074,-.053,.211,.058,.058)
    shape(shoe, new T.BoxGeometry(.115,.019,.124).rotateX(-.24), ink, 0,.047,-.114)
    for (const z of [-.156,-.115,-.074]) block(shoe, white, 0, .088+z*.24, z, .128,.024,.023)
    for (const f of sides) {
      shape(shoe, new T.BoxGeometry(.024,.051,.119).rotateX(-.27), teal, f*.1, .005,-.094)
      shape(shoe, new T.BoxGeometry(.026,.048,.13).rotateX(.61), teal, f*.099, .008,-.018)
      block(shoe, ink, f*.105,.068,-.036,.02,.031,.039)
    }
    for (const z of [-.19,-.083,.024,.103]) block(shoe, ink, 0,-.11,z,.18,.012,.022)
  }
  return pony
}

function rigSurfer(root, billie, streaks) {
  const hips = joint(root)
  const torso = joint(hips)
  const bag = joint(torso, -.22, .062, .243)
  const head = joint(torso, 0, .485, -.045)
  const limbs = sides.map((s, i) => {
    const arm = joint(torso, s*.204, .384)
    const forearm = joint(arm, 0, -.255)
    const thigh = joint(hips, s*.119)
    const shin = joint(thigh, 0, -.332)
    const shoe = joint(shin, 0, -.338)
    const skate = wheels(shoe, billie)
    return { s, arm, forearm, thigh, shin, shoe, skate, streak:streaks?.[i] }
  })
  const pony = (billie ? dressBillie : dressKid)(hips, torso, bag, head, limbs, !streaks)
  return {root, billie, hips, torso, bag, head, limbs, pony}
}

function makeRunner(root, strap, streaks, billie) {
  const {hips, torso, bag, head, limbs, pony} = rigSurfer(root, billie, streaks)

  // The step stays horizontal between the sloping tracks. Let the knees
  // take the first lift and shift weight without moving either foot.
  function rideLift(g, deploy) {
    const sway = sin(5*g.time)
    const brace = 1 - smoothstep(g.ground, 0, .55)
    const sole = max(billie ? .116 : .117, .105 + .172*deploy) + .01
    hips.position.set(.03*sway, sole + .56 - .09*brace, .045)
    hips.rotation.set(0, 0, 0)
    torso.rotation.set(-.21 - .16*brace, .045*sway, -.065*sway)
    head.rotation.set(.16 + .12*brace, -.035*sway, .04*sway)
    bag.rotation.set(-.33 - .23*brace, billie ? -.18 : -.41, -.28 + .08*sway)
    if (pony) pony.rotation.set(.065*cos(8*g.time), -.12*sway, .055*sway)
    for (const leg of limbs) {
      const {s, arm, forearm} = leg
      skateLeg(leg, s*.36 - hips.position.x - leg.thigh.position.x,
        sole - hips.position.y, 0, 0, -.18*s, 1)
      arm.rotation.set(-.3, 0, s*(1.27 - .28*brace))
      forearm.rotation.x = .32
    }
  }

  // Plant the feet at opposite ends of a diagonal stance. The shoulders
  // counter the arm circles while the soles stay level with the rail.
  function balance(t, deploy, slope) {
    const spin = 8.7*t, sway = sin(spin), rise = Math.tan(slope)
    const sole = lerp(.125, .287, deploy) / cos(slope)
    hips.position.set(.056*sway, sole + .343 + .025*cos(2*spin), .07)
    hips.rotation.set(0, 0, 0)
    torso.rotation.set(-.62, .08 + .12*cos(spin), -.16*sway)
    head.rotation.set(.49, -.1, .13*sway)
    bag.rotation.set(-.76 + .13*sway, -.41, -.37)
    for (const leg of limbs) {
      const {s, arm, forearm} = leg
      const z = s*.108
      skateLeg(leg, s*.213 - hips.position.x - leg.thigh.position.x, sole - z*rise - hips.position.y,
        z - hips.position.z, slope, -.52 - s*.14, 1)
      arm.rotation.set(spin + .57 + (s < 0 ? PI : 0), 0, s*.97)
      forearm.rotation.x = .36
    }
  }

  // Roll the outside leg through 90 degrees and point the toes up the
  // wall. Equal and opposite thigh and calf angles keep the wheels flush
  // as the knee compresses, then straighten the leg to push off.
  function wallKick(g, deploy) {
    const {side, plant, wall} = g.wallMove
    const contact = wall.struckAt == null ? 0 : g.time - wall.struckAt
    const press = smoothstep(contact, 0, .065)
    const push = smoothstep(contact, .065, .14)
    const bend = .5 + .35*press - .61*push
    const roll = .23, toe = 1.04
    const reach = .119*cos(roll) + .67*cos(bend) + .105 + .172*deploy
    hips.position.x = lerp(hips.position.x, side*(1 - reach), plant)
    hips.position.y = lerp(hips.position.y, .8 - .119*sin(roll) - .068*sin(toe), plant)
    hips.position.z = lerp(hips.position.z, .068*cos(toe), plant)
    pose(hips, plant, 0, 0, side*roll)
    pose(torso, plant, -.36, side*.51, side*(.39 + .17*push))
    pose(head, plant, .24, side*.23, -side*.32)
    pose(bag, plant, -.58, -.23, -.22 + side*.38)
    for (const {s, arm, forearm, thigh, shin, shoe} of limbs) {
      if (s === side) {
        pose(thigh, plant, bend, -s*toe, s*(PI/2 - roll))
        shin.rotation.x = lerp(shin.rotation.x, -2*bend, plant)
        pose(shoe, plant, bend, 0, 0)
        pose(arm, plant, -.51, 0, s*(1.32 - .38*push))
        forearm.rotation.x = lerp(forearm.rotation.x, .53, plant)
      } else {
        pose(thigh, plant, 1.53, -s*.62, s*.5)
        shin.rotation.x = lerp(shin.rotation.x, -2.07, plant)
        pose(shoe, plant, -.35, s*.36, 0)
        pose(arm, plant, -.45, 0, s*(1.74 + .35*push))
        forearm.rotation.x = lerp(forearm.rotation.x, .3, plant)
      }
    }
  }

  // Keep the last push through retraction. The simulation resets its timer
  // as soon as the speed threshold is crossed.
  let beat = 0
  return (g, phase, bank, caught, deploy, railSlope, onStep) => {
    const turn = smoothstep(caught, 0, .42)
    const yank = smoothstep(caught, .49, .68)
    const jolt = sin(PI * smoothstep(caught, .49, .99))
    const stride = cos(phase)*(1-yank)
    const lift = max(0, g.y - g.ground)
    const air = max(yank, min(1, lift*2.25))
    const roll = g.roll ? 1 - g.roll/.8*(1-turn) : 0
    const tuck = min(1, roll*9, (1-roll)*9)
    const trip = max(0, g.danger-19.36)/.64*(1-turn)
    const panic = max(trip, turn, min(1, max(0, g.danger-18.7)*3))
    const wobble = sin(18*g.time)*trip
    root.position.set(g.x*3.4, g.y + .39*jolt + .11*turn, .16*yank)
    const trick = !g.roll && !panic && g.lane === g.x
    const slide = trick && g.sliding && !air
    const riding = trick && onStep && !air && !g.jumped
    const glide = slide || riding ? 0 : deploy*(1-air)*(1-tuck)*(1-panic)
    if (g.skating) beat = 6.4*g.skateTime
    for (const {skate, streak} of limbs) {
      skate.visible = deploy > .01
      skate.scale.y = deploy
      streak.visible = !onStep && glide > .72
    }
    root.scale.setScalar(1 - (.16 + .065*deploy)*tuck)
    if (pony) {
      // Blend the two cadences as the wheels extend and retract.
      const bounce = lerp(sin(phase*2), sin(beat*2), glide)
      const sway = lerp(sin(phase), sin(beat), glide)
      const tilt = lerp(cos(phase*2), cos(beat*2), glide)
      // Fold the tail sideways through a roll so it clears the road.
      pony.rotation.set(lerp(.11*bounce - .32*air, 1.2, tuck),
        (-.18*sway - .4*bank)*(1-tuck),
        lerp(.1*tilt + .16*bank, 1.16, tuck))
      pony.scale.setScalar(1 - .14*tuck)
    }
    if (billie) bag.position.set(-.083, .018, .193)
    else bag.position.set(-.22, .062, .243)
    if (slide) return balance(g.time, deploy, railSlope)
    if (riding) return rideLift(g, deploy)

    hips.position.x = 0
    // Centre the somersault on the curled torso instead of the hip socket.
    const theta = -2*PI*roll
    hips.position.y = T.MathUtils.lerp(.799 + .029*stride*stride,
      .612 - .396*sin(theta) - .228*cos(theta) + .15*max(0, sin(theta))**3, tuck)
    hips.position.z = tuck*(.396*cos(theta) - .228*sin(theta))
    hips.rotation.set(theta, -.46*bank + .14*stride + .67*panic, -.32*bank + .34*wobble, 'YXZ')
    torso.rotation.set(-.264 - .71*tuck + .33*trip - .16*air, -.334*stride + .62*panic, .073*stride)
    head.rotation.set(.19 - .4*tuck + .044*cos(phase*2), .18*stride + 1.19*panic, .11*panic)
    bag.rotation.set(-.34 - .28*sin(2*phase) - .45*air, -.41, -.3 + .17*stride)
    if (billie) {
      bag.rotation.y = lerp(-.18, -.41, turn)
      bag.rotation.z += .16*(1-turn)
    }
    if (turn) {
      hips.rotation.y = lerp(hips.rotation.y, .02, turn)
      torso.rotation.y = lerp(torso.rotation.y, .19, turn)
      torso.rotation.z += .29*jolt
      head.rotation.y += .99*turn
      head.rotation.x += .24*jolt
      bag.position.x = lerp(bag.position.x, -.35, turn)
      bag.position.z = lerp(bag.position.z, .243, turn) + .14*yank
      bag.localToWorld(strap.set(-.12, -.16, .06))
    }
    // Flick the trailing heel out, then settle back into the jump.
    const kick = trick && g.ticketTime != null && g.jumped ?
      smoothstep(g.ticketTime, 0, .085) * (1-smoothstep(g.ticketTime, .17, .36))*air : 0
    if (kick) {
      torso.rotation.z -= .36*kick
      head.rotation.z += .21*kick
    }
    const push = glide ? cos(beat) : 0
    const edge = Math.abs(bank)
    const sway = -.122*push*(1-edge) + .098*bank
    const ride = .664 + .034*push*push - .044*edge
    if (glide) {
      hips.position.x = sway*glide
      hips.position.y = lerp(hips.position.y, ride, glide)
      hips.rotation.y *= 1-glide
      hips.rotation.z *= 1-glide
      torso.rotation.set(lerp(torso.rotation.x, -.62, glide),
        lerp(torso.rotation.y, .38*push - .46*bank, glide),
        lerp(torso.rotation.z, .27*push - .61*bank, glide))
      head.rotation.set(lerp(head.rotation.x, .46, glide),
        lerp(head.rotation.y, -.29*push, glide), .12*glide*bank)
      bag.rotation.x = lerp(bag.rotation.x, -.65 + .16*sin(2*beat), glide)
    }
    for (const leg of limbs) {
      const {s, arm, forearm, thigh, shin, shoe, skate, streak} = leg
      const swing = stride*s
      const bound = .3 + .935*swing
      const knee = -.16 - .724*(1-s*sin(phase+.265))
      const reach = T.MathUtils.lerp(-.28 - .98*swing, -.47 - .79*s, air)
      arm.rotation.set(reach*(1-tuck)+.12*tuck, 0, s*(.365+air*.64+panic*.81))
      forearm.rotation.x = .92 - .49*swing - .29*air + .35*tuck
      thigh.rotation.set(lerp(lerp(bound, .51+1.11*s, air), 2.03, tuck),
        0, s*(.08 + air*.21 + .24*trip))
      shin.rotation.x = T.MathUtils.lerp(T.MathUtils.lerp(knee, -1.09, air), -2.17, tuck)
      shoe.rotation.set(-.48*(bound + knee)*(1-tuck)*(1-air), 0, 0)
      if (kick) {
        arm.rotation.x *= 1-kick
        arm.rotation.z += s*(.83+.42*s)*kick
        if (s < 0) {
          thigh.rotation.y = -.91*kick
          thigh.rotation.z -= .34*kick
          shin.rotation.x -= 1.08*kick
          shoe.rotation.x += .54*kick
        }
      }
      if (!glide) continue

      const drive = s*push, forward = bank*s < 0
      const x = lerp(s*(.335+.188*drive), bank*(forward ? .26 : .13), edge)
      const z = lerp(.043+.217*drive, forward ? -.227 : .294, edge)
      const step = max(0, -s*sin(beat))**3 * .115*(1-edge)
      const yaw = -.28*s*(1+drive)*(1-edge) - .7*bank
      skateLeg(leg, x-sway-s*.119, .287+step-ride, z, 0, yaw, glide)
      arm.rotation.x = lerp(arm.rotation.x, -.36+1.17*drive, glide)
      arm.rotation.z = lerp(arm.rotation.z, s*(.64-.43*drive+.48*edge), glide)
      forearm.rotation.x = lerp(forearm.rotation.x, .71+.47*drive, glide)
      if (streak.visible) {
        skate.localToWorld(streak.position.set(0, -.139, .108))
        streak.rotation.set(0, -.94*bank+.18*s*drive, 0)
        streak.scale.set(1+edge*.65, 1+.39*sin(54*g.time+s),
          (.83+.36*edge+g.speed*.005) * (1-step*5))
      }
    }
    if (g.wallMove?.plant && !g.roll) wallKick(g, deploy)
    if ((deploy || g.roll) && glide < 1 && lift < .4) {
      const floor = min(footFloor(limbs[0], billie, deploy), footFloor(limbs[1], billie, deploy))
      const correction = max(0, g.ground + .01 - floor)
      root.position.y += correction
      if (turn) strap.y += correction
      for (const {streak} of limbs) if (streak.visible) streak.position.y += correction
    }
  }
}

function rigDingo(root, closeUp) {
  const body = joint(root)
  oval(body, gold, 0, 0, .014, .226, .233, .482)
  oval(body, cream, 0, -.08, -.229, .204, .226, .265)
  const head = joint(body, 0, .21, -.368)
  oval(head, gold, 0, .034, -.021, .254, .248, .254)
  oval(head, cream, 0, -.048, -.22, .154, .107, .265)
  oval(head, ink, 0, -.005, -.452, .083, .062, .069)
  const jaw = joint(head, 0, -.098, -.133)
  if (!closeUp) {
    oval(jaw, cream, 0, -.051, -.142, .12, .057, .186)
    oval(jaw, ink, 0, -.019, -.127, .116, .051, .18)
    oval(jaw, tongue, 0, .026, -.203, .073, .043, .173)
  }
  const tail = joint(body, 0, .085, .392)
  taper(tail, gold, .078, .14, 0, 0, 0, 0, .308, .252)
  taper(tail, cream, .142, 0, 0, .304, .248, 0, .627, .276)
  const legs = []
  for (const s of sides) {
    if (!closeUp) {
      taper(head, gold, .131, 0, s*.138,.157,.022, s*.273,.49,.108)
      taper(head, 0x633236, .078, 0, s*.16,.186,-.038, s*.251,.432,.052)
      oval(head, white, s*.149, .101, -.189, .082, .088, .071)
      oval(head, ink, s*.179, .102, -.239, .026, .036, .026)
    }
    taper(head, cream, .1, 0, s*.147,-.061,-.044, s*.345,-.153,.117)
    taper(head, gold, .115, 0, s*.122,.022,.093, s*.301,.022,.258)
    taper(head, gold, .084, 0, s*.046,.204,.057, s*.06,.335,.211)
    taper(body, gold, .124, 0, s*.088,.12,-.218, s*.174,.308,.014)
    if (!closeUp) {
      for (const z of [-.239,-.304,-.374]) {
        taper(head, white, .033, 0, s*.088,-.111,z, s*.088,-.206,z)
      }
    }
    for (const front of sides) {
      const leg = joint(body, s*.137, -.028, -.281*front)
      const paw = joint(leg, 0, -.216)
      oval(leg, gold, 0, -.092, 0, .091, .17, .098)
      taper(paw, gold, .076, .049, 0, 0, 0, 0, -.181, 0)
      const foot = closeUp ? joint(paw, 0, -.186) : paw
      oval(foot, cream, 0, closeUp ? 0 : -.186, -.031, .076, .065, .113)
      legs.push({s, front, leg, paw, foot})
    }
  }

  return {root, body, head, jaw, tail, legs}
}

function makeDingo(root, strap) {
  const {body, head, jaw, tail, legs} = rigDingo(root, false)
  return (g, caught, ground) => {
    const t = g.time + .55*caught
    const beat = 16*t
    const fade = max(0, 2-g.danger)*(1-smoothstep(caught, 0, .21))
    const pounce = max(0, sin(4*t))**6
    const snap = max(pounce, smoothstep(caught, 0, .45))
    root.position.set(g.x*3.4 - 1.02 + .1*cos(5*t) + .68*caught,
      ground + (g.y-ground)*caught, 1.46 + fade*1.9 - .21*snap - .41*caught)
    root.rotation.y = -.48 + .09*cos(4*t)
    body.position.y = .475 + .09*cos(beat) + .1*snap
    body.rotation.x = .158*sin(beat) + .16*snap
    head.rotation.set(.18 - body.rotation.x, -.464 + .18*cos(5*t), .086*sin(beat))
    jaw.rotation.x = -.66 - .21*sin(beat) + .57*snap
    if (caught) {
      const leap = smoothstep(caught, .06, .47)
      const bite = smoothstep(caught, .43, .53)
      root.rotation.y = lerp(root.rotation.y, -.97, leap)
      body.rotation.x = lerp(body.rotation.x, .24, leap)
      head.rotation.y = lerp(head.rotation.y, -.22, leap)
      jaw.rotation.x = lerp(jaw.rotation.x, -1.25 + 1.17*bite, smoothstep(caught, 0, .2))
      // Pin the closing jaws to the flying satchel even on a mid-air hit.
      const teeth = head.localToWorld(new T.Vector3(0, -.144, -.358))
      root.position.addScaledVector(strap.sub(teeth), leap)
      if (caught < .47) root.position.y = max(ground, root.position.y)
    }
    tail.rotation.set(.247*sin(beat), .43*sin(9*t), .34*cos(9*t))
    for (const {s, front, leg, paw} of legs) {
      const swing = cos(beat+s*.49)
      leg.rotation.x = front*(.99*swing + .146) + .34*snap
      paw.rotation.x = -front*(.52 + .44*sin(beat+s*.49))
    }
  }
}

// The close-ups share the same costumes, proportions and joint pivots as
// gameplay, with independently posed facial features and hands.
export function createOpeningCast(parent) {
  const actors = joint(parent)
  const surfers = [false, true].map(billie => rigSurfer(joint(actors), billie))
  const dingo = rigDingo(joint(actors), true)
  const play = directOpening(surfers, dingo, skateLeg)
  play.muzzle = joint(dingo.head, 0, -.136, -.455)
  bake(actors)
  return play
}

export function createCast(scene) {
  const actors = joint(scene)
  const kid = joint(actors)
  const dog = joint(actors)
  const strap = new T.Vector3()
  const billie = joint(actors)
  billie.visible = false
  const streaks = sides.map(s => skateStreak(scene, s))
  const runKid = makeRunner(kid, strap, streaks, false)
  const runBillie = makeRunner(billie, strap, streaks, true)
  const chase = makeDingo(dog, strap)
  bake(actors)
  const shadow = new T.Mesh(new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({color:0x311458, transparent:true, opacity:.62, depthWrite:false}))
  shadow.rotation.x = -PI/2
  shadow.scale.set(.41, .52, 1)
  const dogShadow = shadow.clone()
  scene.add(shadow, dogShadow)

  let phase = 0, bank = 0, deploy = 0, previous
  return (g, dt) => {
    if (g !== previous) {
      phase = bank = deploy = 0
      previous = g
    }
    const caught = g.over && g.danger && !g.fell ? g.catchTime ?? 1 : 0
    phase += dt * min(19, 9 + g.speed*.16)
    bank = T.MathUtils.damp(bank, Math.sign(g.lane-g.x), 15, dt)
    deploy = g.skating ? smoothstep(g.skateTime, 0, .19) : max(0, deploy-dt*7)
    const railSlope = g.sliding && g.ground < .9 ? Math.atan(-.9) : 0
    const onStep = !g.sliding && g.ground < 3 && g.objects.some(o =>
      o.type === 'ramp' && !o.hit && o.x === Math.round(g.x) && o.z <= 0 && o.z + o.length >= 0)
    billie.visible = g.surfer === 'billie'
    kid.visible = !billie.visible
    const run = billie.visible ? runBillie : runKid
    run(g, phase, bank, caught, deploy, railSlope, onStep)
    shadow.position.set(g.x*3.4, g.ground+.032, 0)
    shadow.rotation.x = -PI/2 + railSlope
    shadow.scale.set(onStep ? .48 : .41, onStep ? .31 : .52, 1)
    shadow.visible = !g.fall
    dog.visible = dogShadow.visible = g.danger > 0
    if (dog.visible) {
      const ground = g.sliding ? 0 : g.ground
      chase(g, caught, ground)
      dogShadow.position.set(dog.position.x, ground+.03, dog.position.z)
    }
  }
}
