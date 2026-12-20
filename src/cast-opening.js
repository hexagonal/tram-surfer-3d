import * as T from 'three'
import { joint, oval, block, taper, ink, white, skin, tongue, teal, pine, gold, cream, sides } from './cast-parts.js'

const { cos, sin, PI, max, min } = Math
const { smoothstep: ease, lerp } = T.MathUtils
const pulse = (t, start, peak, end) => ease(t, start, peak) - ease(t, peak, end)

function detail(parent, x, y, z, line = .006) {
  const node = joint(parent, x, y, z)
  node.inkWidth = line
  return node
}

// Keep the whites and pupils together when squashing into a blink. Brows
// stay independent so the eyes can lead a double take by a couple of frames.
function eyes(head, dog, billie) {
  return sides.map(s => {
    const socket = joint(head, s*(dog ? .137 : .089), dog ? .098 : .179, dog ? -.187 : -.229)
    socket.rotation.y = -s*(dog ? .38 : .22)
    const eye = detail(socket, 0, 0, 0)
    const pupil = detail(eye, 0, 0, dog ? -.058 : -.034, 0)
    const brow = detail(socket, 0, .09, -.028, 0)
    const lid = detail(socket, 0, 0, -.018, 0)
    const size = dog ? 1.24 : 1
    oval(eye, white, 0, 0, 0, .065*size, .067*size, dog ? .061 : .036)
    oval(pupil, ink, 0, 0, 0, .029, .041, .014)
    oval(pupil, 0xffffff, .009, .016, -.013, .01, .013, .005)
    taper(brow, ink, .017, .013, -.053*s, 0, 0, .029*s, .005, 0)
    taper(brow, ink, .013, 0, .029*s, .005, 0, .08*s, -.01, .004)
    taper(lid, ink, .011, .004, -.05*s, 0, 0, .061*s, .027, 0)
    taper(lid, ink, .011, .004, -.05*s, 0, 0, .052*s, -.013, 0)
    if (billie) taper(eye, ink, .014, 0, .03*s, .052, -.021, .088*s, .072, -.02)
    return {s, eye, brow, pupil, lid}
  })
}

function surferFace({head, billie}) {
  const mouth = detail(head, 0, .052, -.219)
  oval(mouth, 0x491737, 0, 0, 0, .089, .064, .029)
  block(mouth, white, 0, .032, -.023, .133, .028, .015)
  oval(mouth, tongue, 0, -.032, -.021, .054, .023, .01)
  const sweat = detail(head, -.17, .09, -.201, .003)
  oval(sweat, 0x35dbf5, 0, 0, 0, .017, .018, .013)
  taper(sweat, 0x35dbf5, .017, 0, 0, .004, 0, 0, .054, 0)
  oval(sweat, white, .004, .002, -.011, .005, .007, .003)
  const gaze = eyes(head, false, billie)
  return (grin, fear, look, blink, wink) => {
    sweat.visible = fear > .6
    sweat.position.y = .14 - .066*fear
    mouth.position.y = .052 + .016*grin
    mouth.scale.set(1 + grin*.16 + .04*fear, .28 + .35*grin + .86*fear, 1)
    mouth.rotation.z = .26*grin - .1*fear
    for (const {s, eye, pupil, brow, lid} of gaze) {
      const shut = max(blink, s === 1 ? wink : 0)
      eye.visible = shut < .8
      lid.visible = !eye.visible
      eye.scale.y = (.93 - .11*grin + .26*fear)*(1 - .96*shut)
      pupil.position.x = .028*look - s*.008
      pupil.position.y = -.01*fear
      pupil.scale.setScalar(1 + .07*grin - .35*fear)
      brow.rotation.z = s*(.12 + .19*grin - .66*fear)
      brow.position.y = .08 + .008*fear + .013*grin*s
    }
  }
}

function dingoFace({head, jaw, legs}) {
  const gaze = eyes(head, true)
  oval(head, 0x491737, 0, -.113, -.282, .127, .044, .15)
  const throat = detail(head, 0, -.11, -.106)
  oval(throat, 0x381127, 0, 0, -.052, .115, .148, .12)
  oval(jaw, cream, 0, -.051, -.154, .132, .063, .197)
  oval(jaw, 0x381127, 0, -.017, -.149, .129, .052, .195)
  const lick = detail(jaw, 0, .013, -.111)
  oval(lick, tongue, 0, .014, -.102, .078, .044, .14)
  oval(lick, 0xff9ca8, .024, .05, -.159, .025, .007, .053)
  oval(head, 0xb799c5, -.029, .028, -.506, .031, .009, .009)
  for (const {foot} of legs) {
    for (const x of [-.034, 0, .034]) {
      oval(foot, cream, x, -.019, -.102, .03, .041, .056)
      taper(foot, ink, .016, 0, x, -.022, -.144, x, -.04, -.172)
    }
  }
  for (const side of gaze) {
    const {s} = side
    const ear = side.ear = detail(head, s*.136, .165, .027, .009)
    taper(ear, gold, .137, 0, 0, 0, 0, s*.126, .328, .091)
    taper(ear, 0x732f40, .084, 0, s*.014, .028, -.068, s*.106, .273, .043)
    taper(ear, 0xff8265, .052, 0, s*.009, .028, -.108, s*.081, .202, -.006)
    for (const [z, h] of [[-.218,.052],[-.276,.075],[-.329,.052],[-.384,.109]]) {
      taper(head, white, .032, 0, s*.094, -.108, z, s*.091, -.108-h, z+.008)
    }
    for (const z of [-.137, -.207, -.279]) {
      taper(jaw, white, .028, 0, s*.103, -.026, z, s*.095, .034, z-.009)
    }
    for (const [x,y,z] of [[.143,-.032,-.29],[.134,-.062,-.33],[.119,-.029,-.371]]) {
      oval(head, 0x653037, s*x, y, z, .008, .008, .008)
    }
  }
  return (open, excitement, squint, shake) => {
    jaw.rotation.x = -open
    throat.rotation.x = -open*.5
    throat.scale.y = .19 + .79*sin(open)
    lick.rotation.x = .27*sin(open) + .12*shake
    lick.scale.z = .48 + .8*sin(open)
    for (const {s, eye, pupil, brow, lid, ear} of gaze) {
      eye.visible = squint < .81
      lid.visible = !eye.visible
      eye.scale.y = (1 + .14*excitement)*(1 - .93*squint)
      eye.scale.z = 1 - .32*squint
      pupil.scale.setScalar(1 - .35*excitement)
      pupil.position.set(-s*.02, .003 + .011*excitement, -.058)
      brow.position.y = .092 + .023*excitement - .022*squint
      brow.rotation.z = s*(.11 + .47*excitement) + .19*shake
      ear.rotation.set(-.19 + .55*excitement + .22*s*shake, 0,
        s*(.19 - .38*excitement - .41*squint) + .073*shake)
    }
  }
}


// The dog can sink into a play bow or stretch forward for a snap without
// sliding his paws. His elbows fold backwards and his hocks fold forwards.
function bracePaws({body, legs}) {
  const p = body.rotation.x
  for (const {front, leg, paw, foot} of legs) {
    const y = body.position.y - .073 - .028*cos(p) + front*.281*sin(p)
    const z = body.position.z - .028*sin(p) + front*(.313 - .281*cos(p))
    const bend = front*Math.acos(T.MathUtils.clamp((y*y + z*z - .216**2 - .186**2)/(.432*.186), -1, 1))
    leg.rotation.x = Math.atan2(z, y) - Math.atan2(.186*sin(bend), .216 + .186*cos(bend)) - p
    paw.rotation.x = bend
    foot.rotation.x = -p - leg.rotation.x - bend
  }
}

function snap(dog, t) {
  const {body, root, tail, head, face} = dog
  const bow = pulse(t, 2.38, 2.74, 3.09) + pulse(t, 3.43, 3.65, 3.94)
  const wide = ease(t, 2.73, 3.09) - ease(t, 3.265, 3.35)
    + ease(t, 3.61, 3.91) - ease(t, 4.055, 4.15)
  const bite = pulse(t, 3.245, 3.35, 3.57) + pulse(t, 4.04, 4.15, 4.43)
  const spring = pulse(t, 3.35, 3.44, 3.63) + pulse(t, 4.15, 4.24, 4.42)
  const pant = sin(21*t)
  root.position.set(1, 0, 2)
  root.rotation.y = .18
  body.position.set(0, .429 - .062*bow + .026*wide, .066*bow - .086*bite)
  body.rotation.x = -.163*bow + .064*wide - .055*bite
  head.rotation.set(.117 + .136*wide - .163*bite + .092*spring,
    .155 + .095*cos(7*t) + .102*wide, .16*cos(5*t) + .32*bow - .23*spring)
  head.scale.set(1 + .137*bite, 1 + .08*wide - .139*bite, 1 + .081*bite)
  tail.rotation.set(.083 + .22*pant, -.19, .93*sin(15*t))
  face(lerp(.36 + .112*pant, 1.32, wide)*(1-bite), wide, max(bite,.4*bow), pant)
  bracePaws(dog)
}

function gallop({body, root, tail, head, legs, face}, t) {
  const phase = 18*(t - 7.8)
  const leap = max(0, cos(phase))
  const catchUp = ease(t, 5.5, 7.8)
  root.position.set(1 + .079*sin(4*t), 0, 1.92 - .39*catchUp - .137*leap)
  root.rotation.y = -.02 + .32*catchUp
  body.position.set(0, .478 + .157*leap**2, 0)
  body.rotation.x = .204*sin(phase) + .137*leap
  head.rotation.set(.2 - body.rotation.x, .094 + .072*sin(phase), .09*sin(2*phase))
  head.scale.setScalar(1)
  tail.rotation.set(.55 + .12*cos(phase), 0, .41*sin(phase*.5))
  face(.809 + .326*cos(phase), leap, 0, sin(phase))
  for (const {front, s, leg, paw, foot} of legs) {
    const step = phase + s*.46
    leg.rotation.x = front*(.93*cos(step) - .21) - .3*sin(step)
    paw.rotation.x = front*(.69 + .37*sin(step))
    // Level each paw through contact. On the airborne extension the
    // forepaws turn up and the hind paws trail.
    const p = body.rotation.x
    const upper = p + leg.rotation.x
    const lower = upper + paw.rotation.x
    foot.rotation.x = -lower + front*leap*.78
    const reach = .028*cos(p) - .281*front*sin(p) + .216*cos(upper) + .186*cos(lower)
    body.position.y = max(body.position.y, reach + .073 + .096*leap)
  }
}


// Point the palm independently of the elbow, so the V sign and the panicked
// spread fingers read in silhouette even when the shoulders swing around.
function hand({forearm, s}, billie) {
  const palm = detail(forearm, 0, -.264, 0)
  const c = billie ? 0xd4824b : skin
  block(palm, billie ? pine : c, 0, -.048, 0, .154, .132, .102)
  if (billie) block(palm, teal, 0, -.048, -.045, .118, .079, .026)
  oval(palm, c, -s*.072, -.052, -.033, .036, .064, .04)
  const fingers = []
  for (let i = 0; i < 4; ++i) {
    const finger = detail(palm, s*(i-1.5)*.036, -.095, -.003, .004)
    const length = [.108,.119,.091,.073][i]
    block(finger, c, 0, -length/2, 0, .038, length + .022, .044)
    fingers.push(finger)
  }
  return {palm, fingers}
}

const down = new T.Vector3(0,-1,0)
const reach = new T.Vector3(), elbow = new T.Vector3(), axis = new T.Vector3()
const lower = new T.Quaternion(), turn = new T.Euler()
function gesture({s, arm, forearm, palm, fingers}, x, y, z, tilt, spread, peace = 0) {
  reach.set(x*s, y, z)
  const d = min(.518, reach.length())
  axis.copy(reach).normalize()
  const length = (.255**2 - .264**2 + d*d)/(2*d)
  elbow.set(.58*s, -.62, .77)
  elbow.addScaledVector(axis, -elbow.dot(axis)).setLength(Math.sqrt(max(0, .255**2 - length**2)))
  elbow.addScaledVector(axis, length)
  lower.setFromUnitVectors(down, reach.sub(elbow).normalize())
  arm.quaternion.setFromUnitVectors(down, elbow.normalize())
  forearm.quaternion.copy(arm.quaternion).invert().multiply(lower)
  palm.quaternion.setFromEuler(turn.set(.05,-.26*s,s*tilt)).premultiply(lower.invert())
  for (let i=0; i<4; i++) {
    const extend = max(spread, i<2 ? peace : 0)
    fingers[i].scale.y = .77 + .56*extend
    fingers[i].rotation.set(2.33*(1-extend), 0,
      s*((i-1.5)*.22*spread + (i<2 ? (i-.5)*.61*peace : 0)))
  }
}

function feet(hero, leg, x, z, y, pitch, yaw) {
  const {hips, skateLeg} = hero
  skateLeg(leg, x-hips.position.x-leg.thigh.position.x, y-hips.position.y,
    z-hips.position.z, pitch, yaw, 1)
}

function poseAtStop(hero, t) {
  const {hips, torso, bag, head, pony, face, limbs} = hero
  const dip = pulse(t, .18, .39, .62)
  const grin = ease(t, .34, .68) - ease(t, 1.58, 1.81)
  const look = ease(t, 1.55, 1.69)
  const shock = ease(t, 1.68, 1.87)
  const flinch = pulse(t, 1.75, 1.9, 2.12)
  const turn = ease(t, 1.9, 2.16)
  const blink = pulse(t, .28, .35, .43) + pulse(t,1.57,1.625,1.69)
  hips.position.set(-.048*grin - .061*shock, .74 - .105*dip + .029*flinch - .082*turn, -.047*shock)
  torso.rotation.set(-.046 - .21*dip + .164*shock, -.136 - .31*grin - .419*look,
    .104*grin + .193*flinch)
  head.rotation.set(.059 + .136*dip - .106*look - .181*turn,
    .39 - .43*grin - .93*look - .454*turn, -.187*grin + .175*flinch)
  bag.rotation.set(-.23 + .19*dip, -.23, -.09 - .21*flinch)
  if (pony) pony.rotation.set(.24*dip - .27*flinch, .47*look, .23*grin)
  face(grin, shock, .54*(1-grin) + .41*look, blink, grin)
  for (const leg of limbs) {
    const {s, skate} = leg
    skate.visible = false
    feet(hero, leg, .214*s, -.129*s, .126, 0, -.214*s)
    const sign = s > 0 ? grin : 0
    gesture(leg, .127 + .098*sign + .288*shock,
      -.439 + .676*sign + .099*(grin-sign) + .492*shock,
      -.141 - .145*sign - .079*shock, .07 + 2.95*sign + 2.21*shock, shock, sign)
  }
}

// On the downbeat Bobby lifts his back heel and Billie lands on four
// wheels per foot. Give the trucks room to spring out while she is airborne.
function start(hero, t) {
  const {billie, hips, torso, head, limbs} = hero
  const set = ease(t, 4.73, 5.03)
  const hop = billie ? pulse(t,4.79,4.977,5.178) : 0
  const deploy = billie ? ease(t,4.931,5.04) : 0
  const load = ease(t, 5.056, 5.302)
  const go = ease(t, 5.29, 5.5)
  const sole = .126 + .161*deploy + .137*hop
  hips.position.set(0, sole + .513 + .052*hop - .111*load + .122*go, .037 - .145*go)
  torso.rotation.set(-.55 - .31*load, 0, 0)
  head.rotation.set(.41,0,0)
  for (const leg of limbs) {
    const {s, skate} = leg
    skate.visible = deploy > .01
    skate.scale.y = deploy
    const back = s < 0 && !billie
    const pitch = back ? -.693*set : 0
    const lift = back ? -.216*sin(pitch) + .098*pulse(t,4.72,4.91,5.057) + .136*go : 0
    const step = .124 + (back ? .212 : .059)*set
    feet(hero, leg, s*(.195 + .034*set), -s*step, sole+lift, pitch, -.095*s)
    gesture(leg, .157, -.16, s*.36, .4, 0)
  }
}

function escape(hero, t) {
  const {hips, torso, bag, head, pony, billie, limbs, face} = hero
  const phase = (billie ? 8.05 : 15.45)*(t - 7.8)
  const stride = cos(phase)
  const glance = pulse(t, 5.96,6.38,6.947)
  const rush = ease(t,7.38,7.8)
  const bend = billie ? .62 : .4
  hips.position.set(billie ? -.114*stride : 0,
    billie ? .668 + .066*stride**2 : .716 + .12*stride**2, 0)
  torso.rotation.set(-bend, -.29*stride - .47*glance, .098*stride + .19*glance)
  head.rotation.set(bend - .065 + .064*cos(2*phase), .14*stride - 1.14*glance, -.12*stride)
  bag.rotation.set(-.58 + .28*sin(2*phase), .3, .27 + .26*stride)
  if (pony) pony.rotation.set(-.42 + .187*cos(2*phase), -.31*sin(phase), -.282*stride)
  face(0, 1, .91*glance, pulse(t, 6.6, 6.667, 6.73), 0)
  for (const leg of limbs) {
    const {s, skate} = leg
    const drive = s*stride
    const pass = s*sin(phase)
    skate.visible = billie
    skate.scale.y = 1
    if (billie) {
      feet(hero, leg, s*(.322 + .169*drive), .056 + .222*drive,
        .287 + .149*max(0,-pass)**3, 0, -.267*s*(1+drive))
    } else {
      const lift = max(0, -pass)
      const pitch = -.81*max(0,drive) + .313*max(0,-drive)
      feet(hero, leg, .169*s, .42*drive, .126 + .237*(1-max(0,pass)) + .21*lift
        + .113*max(0,drive), pitch, -.112*s)
    }
    const throwHand = max(0,drive)*rush
    gesture(leg, .174 + .12*throwHand, -.296 + .33*drive, -.397*drive,
      .45 + 1.59*throwHand, throwHand)
  }
}

export function directOpening(surfers, dingo, skateLeg) {
  for (const hero of surfers) {
    hero.face = surferFace(hero)
    hero.skateLeg = skateLeg
    hero.bag.position.set(hero.billie ? .193 : .257, .063, .248)
    for (const leg of hero.limbs) Object.assign(leg, hand(leg, hero.billie))
  }
  dingo.face = dingoFace(dingo)
  return (g, time) => {
    const t = min(time, 7.8)
    for (const hero of surfers) {
      hero.root.visible = (g.surfer === 'billie') === hero.billie && (t < 2.2 || t >= 4.7)
      if (!hero.root.visible) continue
      if (t < 2.2) poseAtStop(hero, t)
      else if (t < 5.5) start(hero, t)
      else escape(hero, t)
    }
    dingo.root.visible = t >= 2.2 && (t < 4.7 || t >= 5.5)
    if (dingo.root.visible) {
      if (t < 4.7) snap(dingo, t)
      else gallop(dingo, t)
    }
  }
}
