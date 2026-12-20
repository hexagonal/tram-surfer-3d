import {advanceScene, closing, cue, place, railContact, schedule, streets, takeoff} from './encounters.js'
import {trampolineZone} from './jump-zones.js'
import {advanceRiver, beginRiver, riverCue} from './river.js'
import {wallInput, wallJump, wallTarget} from './wall-moves.js'

// Distances are metres, times seconds and HUD speeds km/h.
const lanes = [-1, 0, 1]
const pick = a => a[Math.floor(Math.random() * a.length)]
const models = ['W', 'Z', 'B2', 'CITY', 'ART', 'E2']
const padToTram = 7.6
const directLength = 11
const zones = ['swanston', 'bourke', 'stkilda', 'collins']

function drawZone(g) {
  if (!g.zoneBag.length) g.zoneBag = [...zones]
  // Across a shuffle boundary, keep both recent streets out of the draw.
  const next = pick(g.zoneBag.filter(zone => zone !== g.zone && zone !== g.lastZone))
  g.zoneBag.splice(g.zoneBag.indexOf(next), 1)
  return next
}

function advanceZone(g, dt) {
  g.zoneTime += dt
  if (g.zoneTime + 1e-9 < g.zoneDuration) return
  g.zoneTime = Math.max(0, g.zoneTime - g.zoneDuration)
  if (g.nextZone === 'yarra') {
    // Draw before the interlude so the last two streets still count.
    g.nextZone = drawZone(g)
    g.lastZone = g.zone
    g.zone = 'yarra'
    g.zoneDuration = 25
    beginRiver(g)
    return
  }
  if (g.zone === 'yarra') {
    g.objects = []
    g.scenes = []
    g.special = null
    g.next = Math.max(24, 4 * g.speed / 3.6)
    g.waterAt = Infinity
  } else g.lastZone = g.zone
  g.visit++
  g.zone = g.nextZone
  g.nextZone = g.visit % 4 === 3 ? 'yarra' : drawZone(g)
  g.zoneDuration = 36 + Math.floor(Math.random() * 13)
  // A slower opening can use most of the second street for the five
  // boarding lessons. Allow its special to finish before the next blend.
  if (g.visit === 1 && g.speed < 22) g.zoneDuration = 48
  g.extraAt = g.zoneDuration * (.43 + .1 * Math.random())
}

// Decide after pickups and collisions so a stumble always takes precedence,
// even at the speed cap. Wall kicks require skates at takeoff.
function advanceSkates(g, dt) {
  if (g.speed < 22 || g.time + 1e-9 < g.skateReadyAt) {
    g.skating = false
    g.skateTime = 0
  } else if (g.skating) {
    g.skateTime += dt
  } else if (g.speed >= 24) {
    g.skating = true
    g.events.push('skate')
  }
}

function tramLength(model) {
  if (model === 'B2') return 28
  if (model === 'E2') return 34
  return 22 + Math.floor(Math.random() * 5)
}

function add(g, type, x, z, length, extra = {}) {
  const object = {type, x, z, length, y: 0, encounter: g.rows, ...extra}
  g.objects.push(object)
  return object
}

function trail(g, x, z, count, spacing, blue = false, moving = false) {
  for (let i = 0; i < count; i++) {
    add(g, 'coin', x, z + spacing * i, 0, {
      y: moving ? 3.96 : .96, blue, moving
    })
  }
}

// Schedule encounters in metres travelled by the runner. Trams and roof
// coins start farther away to meet the runner at the planned entry point.
function boarding(g, start, route, x, direction, model) {
  let entry
  if (route === 'transfer') {
    add(g, 'ramp', x, start, 9)
    add(g, 'platform', x, start + 9, 14, {direction})
    x += direction
    entry = start + 13
  } else if (route === 'direct') {
    add(g, 'ramp', x, start * closing, directLength, {moving: true})
    entry = start + directLength / closing
  } else {
    add(g, 'bounce', x, start, 3.4)
    entry = start + padToTram
  }
  const count = 10 + Math.floor(Math.random() * 7)
  const length = tramLength(model)
  const z = entry * closing
  add(g, 'tram', x, z, length, {
    moving: true, model, gangway: route === 'direct' ? directLength : 0, sideExit: route === 'transfer'
  })
  trail(g, x, z + 4, count, (length - 5.5) / (count - 1), false, true)
  return entry + length / closing
}

function emptyTram(g, start, x, model) {
  const length = tramLength(model)
  add(g, 'tram', x, start * closing, length, {moving: true, model})
  return start + length / closing
}

function pair(g, start, open, left, right) {
  const [a, b] = g.rows <= 4 ? [-g.opening, g.opening] : lanes.filter(lane => lane !== open)
  const endA = emptyTram(g, start, a, left)
  const endB = emptyTram(g, start, b, right)
  const challenge = g.rows === 2 ? 'sign' : g.rows === 4 ? 'barrier' : pick(['barrier', 'sign'])
  add(g, challenge, open, start + 3, .8, {forced: true})
  return Math.max(endA, endB)
}

function split(g, start, x, model) {
  const end = emptyTram(g, start, x, model)
  const [a, b] = lanes.filter(lane => lane !== x)
  const low = pick([a, b])
  add(g, 'barrier', low, start + 3, .6, {split: true})
  add(g, 'sign', low === a ? b : a, start + 3, .6, {split: true})
  return end
}

function encounter(g, start) {
  const n = g.rows
  if (n === 1) return boarding(g, start, 'bounce', -g.opening, 0, 'Z')
  if (n === 2) {
    const end = pair(g, start, 0, 'B2', 'CITY')
    // Reward the roll while the two passing trams still flank the runner.
    trail(g, 0, start + 5, 4, 2)
    return end
  }
  if (n === 3) return boarding(g, start, 'direct', g.opening, 0, 'ART')
  if (n === 4) return pair(g, start, 0, 'E2', 'Z')

  const x = pick(lanes)
  const model = pick(models)
  const other = pick(models.filter(m => m !== model))
  if (n % 4 === 0) {
    if (Math.random() < .45) return split(g, start, x, model)
    return pair(g, start, x, model, other)
  }
  if (n % 4 === 3) {
    const end = boarding(g, start, 'direct', x, 0, model)
    if (Math.random() < .5) return end
    const lane = pick(lanes.filter(lane => lane !== x))
    const bareEnd = emptyTram(g, start + directLength / closing, lane, other)
    return Math.max(end, bareEnd)
  }
  if (n % 4 === 2) {
    return boarding(g, start, pick(['bounce', 'transfer']), x, x ? -x : pick([-1, 1]), model)
  }
  // Keep enough roof trails in the rotation to reach Mega Jump even
  // when a special occupies a regular boarding slot.
  const route = Math.random()
  if (route < .25) return boarding(g, start, 'direct', x, 0, model)
  if (route < .42) return emptyTram(g, start, x, model)
  const action = pick(['barrier', 'sign'])
  if (Math.random() < .6) {
    // A late change of lane dodges both obstacles. Staying in either
    // marked lane instead calls for a jump or roll.
    const z = start + Math.max(7.5, 1.5 * g.speed / 3.6)
    const next = pick(lanes.filter(lane => lane !== x))
    add(g, action, x, start, .6, {stagger: true})
    add(g, action === 'sign' ? 'barrier' : 'sign', next, z, .6,
      {stagger: true, leadIn: z - start})
    return z + .6
  }
  add(g, action, x, start, .6)
  return start + .6
}

function extend(g) {
  // Spawn the first pair about 100 m away, once its stationary reward
  // trail will be visibly separate from the approaching Z1 roof coins.
  while (g.next < (g.rows === 1 ? 65 : 105)) {
    // Leave space for the longest boarding and the three-second blend.
    const pace = (g.mega ? g.cruiseSpeed : g.speed) / 3.6
    if (g.nextZone === 'yarra' &&
        (g.next < 3 * pace || g.next + 36 > (g.zoneDuration - g.zoneTime - 3) * pace)) return
    g.rows++
    const specialEnd = g.rows > 4 ? schedule(g, g.next) : null
    g.next = specialEnd ?? encounter(g, g.next) + (g.rows < 3 ? 21 : pick([22, 25, 28]))
  }
}

function roadTrail(g, blue) {
  if (g.mega || g.zone === 'yarra') return false
  // Keep all three boarding lessons free of competing trails in other lanes.
  if (g.objects.some(o => o.type === 'tram' && o.encounter <= 3 && o.z + o.length > 0)) return false
  const count = blue ? pick([3, 4, 5]) : pick([4, 5, 6, 7])
  const lead = g.speed / 3.6 * 3.5
  // Try nearby clear stretches before deferring. Reserve the whole road
  // across all lanes for each line, including the moving roof's approach.
  for (const offset of [0, -3, 3, -6, 6, -9, 9, -12, 12]) {
    const z = lead + offset
    if (z < 7) continue
    const end = z + (count - 1) * 2
    if (g.nextZone === 'yarra' && end > (g.zoneDuration - g.zoneTime - 3.5) * g.speed / 3.6) continue
    if (g.distance + z < g.clearUntil ||
        g.scenes.some(s => g.distance + end >= s.open && g.distance + z <= s.runout)) continue
    const occupied = g.objects.filter(o => {
      const rate = o.moving ? closing : 1
      // Reserve both staggered gates and the crossing between them.
      return o.z / rate - (o.leadIn ?? 0) < end + 2 && o.z + o.length > z - 2
    })
    if (occupied.some(o => o.type === 'coin' || o.split || o.stagger)) continue
    // Leave enough runway to change two lanes or line up a jump.
    const available = lanes.filter(x => !g.objects.some(o =>
      o.type !== 'coin' && o.x === x && o.z / (o.moving ? closing : 1) < end + 13 &&
      o.z + o.length > z - 2))
    if (!available.length) continue
    trail(g, pick(available), z, count, 2, blue)
    return true
  }
  return false
}

export function createGame(practice = null) {
  const g = {
    time: 0, distance: 0, speed: 16, score: 0, coins: 0, bonus: 0,
    skating: false, skateTime: 0, skateReadyAt: 0,
    lane: 0, x: 0, y: 0, ground: 0, vy: 0, jumped: false, bounce: 0, roll: 0,
    danger: 0, over: false, objects: [], events: [],
    lastCoin: 0, yellowAt: 4, blueAt: 45 + Math.random() * 30,
    rows: 0,
    practice, practiceDone: false, success: false, special: null, scenes: [], chainBrokenUntil: 0,
    extraShuffle: -1, extraAt: Infinity,
    visit: 0, booked: 0, clearUntil: 0, sliding: false, ticketTime: null, tickets: 0, reward: '',
    mega: 0, megaAt: 45, mushroomTime: null, fall: 0, fell: false, splash: false, waterAt: 0,
    zone: 'swanston', zoneTime: 0, zoneDuration: 25, lastZone: null, zoneBag: zones.slice(1)
  }
  if (practice) {
    g.zone = g.nextZone = practice === 'yarra' ? 'yarra' : streets[practice]
    g.zoneDuration = Infinity
    g.speed = practice === 'mega' ? 48 : practice === 'switch' || practice === 'rush' ? 32 : 24
    g.skating = true
    g.skateTime = 2
    g.next = g.yellowAt = g.blueAt = Infinity
    g.special = practice
    if (practice === 'yarra') beginRiver(g)
    else place(g, practice, 4 * g.speed / 3.6)
    return g
  }
  // Mirror the five lessons as a group, preserving the two-lane crossing.
  g.opening = pick([-1, 1])
  trail(g, 0, 4, 6, 2)
  g.next = boarding(g, 20, 'transfer', 0, g.opening, 'W') + 22
  extend(g)
  g.nextZone = drawZone(g)
  return g
}

// Teach the opening moves. Use the actual approach speed so the
// prompts still work if the runner collected every coin or just stumbled.
export function hint(g) {
  if (g.over || g.practiceDone) return ''
  if (g.zone === 'yarra') return riverCue(g)
  if (g.special) return cue(g)
  const pace = g.speed / 3.6
  for (const o of g.objects) {
    if (o.encounter > 4 || o.hit) continue
    if (o.type === 'ramp' && g.lane !== o.x) {
      // Wait until both trams flanking the previous sign have passed.
      const approach = o.z / (o.moving ? closing : 1)
      if (approach > .15 * pace && approach < Math.min(2 * pace, 21)) {
        return g.lane < o.x ? '→ Take the ramp' : '← Take the ramp'
      }
    }
    if (o.type === 'tram' && o.encounter === 0 && g.lane === 0 && g.ground === 3 &&
        o.z <= 0 && o.z > -10 * closing) return o.x < 0 ? '← Step onto roof' : '→ Step onto roof'
    if (o.type === 'bounce' && !o.used && o.z < 2.5 * pace && g.ground === 0) {
      if (o.z > .6 * pace && g.lane !== o.x) {
        const arrow = o.x < 0 ? '←' : '→'
        return g.lane ? arrow + ' Move two lanes' : arrow + ' Line up with pad'
      }
      const {entry, exit} = trampolineZone(g.speed, o.length)
      if (o.z <= entry && o.z >= exit && !g.jumped && g.lane === o.x) {
        return '↑ Jump onto pad'
      }
    }
    if (o.forced && o.z > 0 && o.z < 2.5 * pace && g.ground === 0) {
      if (g.lane !== 0 && o.z > 3) return g.lane < 0 ? '→ Move to centre' : '← Move to centre'
      if (g.lane !== 0) continue
      if (o.type === 'sign' && o.z < .5 * pace && !g.roll) return '↓ Roll under sign'
      if (o.type === 'barrier' && o.z + o.length < .64 * pace && !g.jumped) return '↑ Jump the barrier'
    }
  }
  return ''
}

export function input(g, action) {
  if (g.over || g.practiceDone) return
  const walls = g.special && g.scenes[0]?.walls
  if (walls && wallInput(g, action)) return
  takeoff(g, action)
  if (action === 'left') g.lane = Math.max(-1, g.lane - 1)
  if (action === 'right') g.lane = Math.min(1, g.lane + 1)
  if (action === 'jump' && g.y <= g.ground + .01 && !g.bounce && g.vy <= 0) {
    g.roll = 0
    // At 80 km/h the extra lift gives about .35 s to launch over 13 m.
    g.vy = g.mega ? 11.5 : 9.5
    g.jumped = true
    g.events.push('jump')
    if (walls) wallJump(g)
  }
  if (action === 'roll' && !g.bounce) {
    g.roll = .8
    if (g.y > g.ground) g.vy = -14
  }
}

function hit(g, o) {
  if (g.wallMove) g.wallMove = null
  // Only one penalty per encounter, even if knockback crosses another tram.
  if (o.encounter != null) {
    for (const a of g.objects) {
      if (a.encounter !== o.encounter || a.type === 'coin') continue
      a.hit = true
      if (a.special === 'hook' || a.special === 'rush') {
        a.hitTime = g.time
        a.turn = false
      }
    }
  }
  o.hit = true
  g.skateReadyAt = g.time + 2
  if (g.danger > 0) {
    g.over = true
    g.events.push('over')
    return
  }
  g.speed *= .7
  g.danger = 20
  g.events.push('hit')
  if (o.type === 'platform' || o.type === 'ramp') {
    // Push the runner clear of a solid side wall.
    const open = lanes.filter(x => !g.objects.some(a =>
      a.x === x && a.type !== 'coin' && a.type !== 'sign' && a.z <= 1 && a.z + a.length >= 0))
    g.lane = open.sort((a, b) => Math.abs(a - g.x) - Math.abs(b - g.x))[0] ?? g.lane
  }
}

function alongside(o) {
  return o.z <= 0 && o.z + o.length >= 0
}

function vehicleContact(g, o) {
  // A hit spends the row's penalty without removing the roof or walls.
  if (g.y >= 3 - .32 || g.bounce) {
    if (Math.round(g.x) === o.x) g.ground = 3
    return
  }
  // Allow room for the rider's shoulders before the lane seam. At a side
  // impact the nearest free lane is still the one the rider came from.
  if (Math.abs(g.x - o.x) >= .6) return
  // Ignore the row's sign or barrier, but never push a head-on hit
  // through a neighbouring tram or into the raised transfer platform.
  const clear = lanes.filter(x => !g.objects.some(a => a.x === x && alongside(a) &&
    (a.type === 'tram' || a.type === 'ferry' || a.type === 'platform')))
  const lane = clear.sort((a, b) => Math.abs(a - g.x) - Math.abs(b - g.x))[0]
  if (lane != null) g.x = g.lane = lane
  // Resolve contact even on the fatal frame and on later steering attempts.
  if (!o.hit) hit(g, o)
}

function step(g, dt) {
  g.time += dt
  advanceZone(g, dt)
  g.roll = Math.max(0, g.roll - dt)
  g.danger = Math.max(0, g.danger - dt)
  const speed = g.speed
  const boosted = Math.min(g.mega, dt)
  if (g.mega) {
    g.mega -= boosted
    if (g.mega < 1e-9) {
      g.mega = 0
      g.speed = g.cruiseSpeed
    }
  } else if (g.speed < 16) g.speed = Math.min(16, g.speed + 1.6 * dt)
  else if (g.time - g.lastCoin > 8) g.speed = Math.max(16, g.speed - .2 * dt)
  const ds = speed / 3.6 * boosted + g.speed / 3.6 * (dt - boosted)
  g.distance += ds
  g.next -= ds
  g.ground = 0
  for (const o of g.objects) {
    o.z -= ds * (o.moving ? closing : 1)
    if (o.type === 'tram' && !o.rang && o.z < 12) {
      o.rang = true
      g.events.push('bell')
    }
  }
  const target = g.wallMove ? wallTarget(g) : g.lane
  g.x += Math.max(-5 * dt, Math.min(5 * dt, target - g.x))
  // Move both vehicles in a pair before picking the escape lane.
  for (const o of g.objects) {
    if ((o.type === 'tram' || o.type === 'ferry') && alongside(o)) {
      vehicleContact(g, o)
      continue
    }
    if (o.hit || Math.round(g.x) !== o.x) continue
    // A generous lip catches descending jumps, never a flat run or a fall.
    if (o.type === 'bounce' && !o.used && g.jumped && g.vy < 0 && g.y < 1.1 &&
        o.z <= .85 && o.z + o.length >= -.85) {
      g.arcEnd = 3
      g.bounce = g.arcLength = o.z + padToTram + 2.2
      g.arcStart = g.y
      g.jumped = false
      g.roll = 0
      o.used = true
      g.events.push('bounce')
    }
    if (o.type === 'rail') railContact(g, o)
    if (o.z > 0 || o.z + o.length < 0) continue
    if (['platform', 'ramp', 'awning'].includes(o.type)) {
      const top = o.type === 'ramp' ? -o.z / o.length * 3 : 3
      if (g.y < top - .32 && !g.bounce) {
        if (o.type !== 'awning') hit(g, o)
      } else g.ground = Math.max(g.ground, top)
    }
  }
  if (g.bounce) {
    // Land on the roof at any approach speed.
    g.bounce = Math.max(0, g.bounce - ds)
    const t = 1 - g.bounce / g.arcLength
    const lift = 14
    g.y = g.arcStart * (1 - t) + g.arcEnd * t + lift * t * (1 - t)
    g.vy = (g.arcEnd - g.arcStart + lift * (1 - 2 * t)) * ds / (g.arcLength * dt)
  } else if (!g.wallMove || g.wallMove.released) {
    g.vy -= 24 * dt
    g.y += g.vy * dt
  }
  if (g.y <= g.ground) {
    g.y = g.ground
    g.jumped = false
    g.wallJump = null
    g.vy = 0
  }
  for (const o of g.objects) {
    if (g.over) break
    if (o.hit || Math.round(g.x) !== o.x) continue
    // A late step can pass close to a coin while falling beneath the awning.
    if (o.type === 'coin' && !o.purple && (!o.awning || g.ground === 3) && (!o.grind || g.sliding) &&
        Math.abs(o.z) < .65 && Math.abs(g.y + .96 - o.y) < 1.1) {
      o.taken = true
      g.coins++
      g.lastCoin = g.time
      g.bonus += o.blue ? 20 : 10
      g.speed = Math.min(48, g.speed + (o.blue ? .5 : .25))
      g.events.push(o.blue ? 'blue' : 'coin')
    }
    if (o.z <= 0 && o.z + o.length >= 0 &&
      (o.type === 'fence' || ((o.type === 'barrier' || o.type === 'crate') && g.y < .85) ||
       (o.type === 'sign' && (!g.roll || g.y > .15)))) {
      hit(g, o)
    }
  }
  advanceScene(g, dt)
  if (g.zone === 'yarra' && !g.over) advanceRiver(g)
  g.score = Math.floor(g.distance) + g.bonus
  advanceSkates(g, dt)
  if (g.over) return
  g.objects = g.objects.filter(o => !o.taken && o.z + o.length > -12)
  extend(g)
  if (g.time >= g.blueAt && roadTrail(g, true)) g.blueAt = g.time + 45 + Math.random() * 30
  if (g.time >= g.yellowAt && roadTrail(g, false)) g.yellowAt = g.time + 5 + Math.random() * 4
}

export function update(g, dt) {
  while (!g.over && !g.practiceDone && dt > 0) {
    const tick = Math.min(1 / 60, dt)
    step(g, tick)
    dt -= tick
  }
}
