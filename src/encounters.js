import {challengeLength, challengeRunout, exitTrail, railCount, railSwitch, roadworks, switchCue} from './challenges.js'
import {megaZone} from './jump-zones.js'
import {advanceWalls, placeWalls, relayLength, wallCue, wallStreets} from './wall-scenes.js'

// Like the regular rows, plan in runner metres. Store absolute start/end
// distances so the reservation survives pickups and retired props.
export const closing = 1.55
export const streets = {
  ...wallStreets,
  art: 'bourke', hook: 'swanston', rail: 'stkilda', mega: 'collins', switch: 'stkilda', rush: 'collins'
}

const megaThreshold = 44
const megaSpeed = 80
const megaDuration = 3
const side = () => Math.random() < .5 ? -1 : 1

function scheduleMega(g, start, visit) {
  // Allow a full four seconds to line up, even at the speed cap. Keep
  // the entire burst (or the slower detour) clear of the street blend.
  const pace = 48 / 3.6
  const open = Math.max(226, g.distance + start - 22, g.scenes.at(-1)?.runout ?? g.clearUntil)
  start = open - g.distance + 4 * pace
  if (g.time + (start - .65) / pace < g.megaAt) return
  const inStreet = g.zoneTime + start / (megaThreshold / 3.6) - (visit > g.visit ? g.zoneDuration : 0)
  if (inStreet + 6.5 > (visit > g.visit ? 36 : g.zoneDuration)) return
  const s = place(g, 'mega', start)
  s.visit = visit
  s.open = open
  // Reserve the full three-second sprint plus time to read the next row.
  s.runout = s.start + megaDuration * megaSpeed / 3.6 + 3.5 * pace
  return s.runout - g.distance
}

export function schedule(g, start) {
  if (g.mega) return
  // The generation horizon can reach ~24 seconds into the next street.
  // Leave room for the four-second cue and acceleration from roof coins.
  const speed = Math.max(16, g.speed)
  const pace = speed / 3.6
  let {zone, visit} = g
  let arrival = g.zoneTime + start / pace
  if (arrival >= g.zoneDuration) {
    arrival -= g.zoneDuration
    zone = g.nextZone
    visit++
  }
  if (arrival < 6 || visit === 0) return
  // A due jump can precede a street's signature encounter. Leave its
  // booking intact so both can fit even on the shortest street.
  if (speed >= megaThreshold) {
    const runout = scheduleMega(g, start, visit)
    if (runout) return runout
  }
  let kind = zone === 'collins' ? (visit < 4 ? 'hook' : null) :
    ['art', 'hook', 'rail'].find(key => streets[key] === zone)
  const spare = visit <= g.booked || !kind
  const shuffle = Math.floor(visit / 4)
  // Keep the first 225 m for the five lessons. Extend the usual 22–28 m
  // gap if necessary so cues don't ask for a turn into a passing tram.
  const previous = g.scenes.at(-1)
  const previousExit = previous?.runout ?? g.clearUntil
  // Introduce the first new challenge directly after the street's
  // signature move. Keep the whole reward and four seconds of approach.
  const debut = spare && !g.lastChallenge
  const follow = debut && previous?.visit === visit && previous.kind !== 'mega' &&
    Math.abs(g.distance + start - previousExit) < .01
  const open = follow ? previous.end + 1.6 * pace :
    Math.max(226, g.distance + start - 22, previousExit)
  start = Math.max(start, open - g.distance + 4 * pace)
  const duration = visit === g.visit ? g.zoneDuration : 36
  const entry = g.zoneTime + start / pace - (visit === g.visit ? 0 : g.zoneDuration)
  const available = (duration - entry - 8) * pace
  // One skate transfer per shuffle, on a clear shopfront. Leave the
  // bonus rail and challenge bookings intact for the next free slot.
  const transfer = spare && g.skating && g.transferShuffle !== shuffle &&
    (zone === 'bourke' || zone === 'collins') && available >= .9 * pace + 28 / closing
  const extra = spare && !debut && !transfer && visit === g.visit && zone !== streets.rail &&
    g.extraShuffle !== shuffle && arrival >= g.extraAt
  let count
  if (transfer) {
    kind = 'transfer'
    if (follow) previous.runout = open
    g.transferShuffle = shuffle
  } else if (extra) {
    if (g.zoneTime + (start + 16) / pace + 8 > g.zoneDuration) return
    kind = 'rail'
    g.extraShuffle = shuffle
  } else if (spare) {
    // Alternate the two new challenges in free slots. A single extra
    // challenge per street keeps boarding routes and ordinary rows in play.
    if (g.challengeVisit === visit) return
    if (debut) kind = Math.random() < .5 ? 'rush' : 'switch'
    else kind = g.lastChallenge === 'switch' ? 'rush' : 'switch'
    if (kind === 'switch') {
      count = railCount(speed, available)
      if (!count) return
    } else if (challengeLength(kind, speed) > available) return
    if (follow) previous.runout = open
    g.lastChallenge = kind
    g.challengeVisit = visit
  } else {
    g.booked = visit
  }
  const roomForSmash = available >= 11 / closing + 2 + relayLength
  const scene = place(g, kind, start, extra, count, roomForSmash)
  scene.open = open
  scene.visit = visit
  const exitPace = Math.min(48, speed + (kind === 'art' ? 2.75 : transfer ? 1.75 : 0)) / 3.6
  scene.runout = scene.end + (spare && !extra && !transfer ? challengeRunout(pace) : 5 * exitPace)
  return scene.runout - g.distance
}

export function place(g, kind, start, extra = false, count, roomForSmash = true) {
  const scene = {kind, extra, start: g.distance + start}
  function prop(type, x, z, length, attributes) {
    const o = {type, x, z, length, y: 0, special: kind, extra, encounter: g.rows, ...attributes}
    g.objects.push(o)
    return o
  }
  let end
  if (kind === 'art' || kind === 'smash') {
    scene.ramp = prop('ramp', 0, start * closing, 11, {moving: true})
    const z = scene.ramp.z + scene.ramp.length
    scene.tram = prop('tram', 0, z, 26, {moving: true, model: 'ART', gangway: scene.ramp.length})
    scene.stepUntil = -1
  }
  if (wallStreets[kind]) {
    end = placeWalls(g, scene, prop, start, side(), closing)
  } else if (kind === 'art') {
    const smash = !g.practice && roomForSmash
    scene.awning = prop('awning', side(), scene.tram.z / closing + 2, smash ? relayLength : 24)
    for (let i = 0; i < 11; i++) {
      prop('coin', scene.awning.x, scene.awning.z + 2 + 2*i, 0, {awning: true, blue: false, y: 3.96})
    }
    end = smash ? placeWalls(g, scene, prop, start, scene.awning.x, closing) :
      scene.awning.z + scene.awning.length
  } else if (kind === 'hook') {
    const outer = side()
    for (const x of [0, outer]) {
      prop('tram', x, start * closing, 24, {moving: true, model: x ? 'Z' : 'W'})
    }
    scene.sign = prop('sign', -outer, start + 2, .8)
    // Even at 48 km/h there are 2.7 seconds to read the gap and cross
    // up to two lanes after the tram tails clear.
    const gate = start + 24 / closing + 36
    const gap = Math.floor(Math.random() * 3) - 1
    const action = Math.random() < .5 ? 'barrier' : 'sign'
    scene.works = [-1, 0, 1].map(x =>
      prop(x === gap ? action : 'fence', x, gate, x === gap ? .6 : .8, {works: true}))
    scene.gate = scene.works[gap + 1]
    end = gate + .8
  } else if (kind === 'switch') {
    end = railSwitch(scene, prop, start, g.speed, count)
  } else if (kind === 'rush') {
    end = roadworks(scene, prop, start, g.speed)
  } else if (kind === 'mega') {
    scene.coin = prop('coin', 0, start, 0, {purple: true, y: .96})
    scene.gap = prop('gap', 0, start + 24, 13)
    scene.mushroom = prop('mushroom', 0, scene.gap.z + scene.gap.length / 2, 0, {y: 3.35})
    end = scene.gap.z + scene.gap.length
  } else {
    scene.rail = prop('rail', side(), start, 15)
    end = start + scene.rail.length + 1
    scene.ticket = prop('ticket', scene.rail.x, end, 0, {y: 3.42})
  }
  scene.end = g.distance + end
  g.scenes.push(scene)
  return scene
}

// The relay is already a success once the mural is earned. Keep just its
// optional wall active until the first kick.
function activeWall(g, s) {
  return s?.walls && (!g.success || s.kind === 'art' && !s.smashed)
}

export function cue(g) {
  const s = g.scenes[0]
  if (activeWall(g, s)) return wallCue(g, s)
  if (g.practice === 'switch' && !g.success) return switchCue(g, s)
  if (g.practice === 'mega') {
    if (!s.coin.taken && s.coin.z > 0 && g.lane) return g.lane < 0 ? '→ Take the bolt' : '← Take the bolt'
    if (!g.mega && s.coin.z < -.65 && s.gap.z > 0 && !g.lane) return '← Take either side →'
    // Lead the stripe slightly to allow a frame for the prompt to appear.
    if (g.mega && !g.lane && !g.jumped && s.gap.z >= megaZone.exit &&
        s.gap.z <= megaZone.entry + .2) return '↑ Jump the gap'
    return ''
  }
  if (g.special !== 'rail' || g.success) return ''
  const pace = g.speed / 3.6
  if (s.rail.z > .4 * pace && g.lane !== s.rail.x) {
    return s.rail.x < 0 ? '← Line up with rail' : '→ Line up with rail'
  }
  if (g.lane === s.rail.x && !g.jumped && s.rail.z > 0 && s.rail.z < .65 * pace) return '↑ Jump onto rail'
  if (g.sliding && s.ticket.z < .63 * pace) return '↑ Jump for ticket'
  return ''
}

function breakChain(g, s) {
  if (s.broken) return
  s.broken = true
  g.chainBrokenUntil = g.time + 1.1
}

// Bind a transfer to its takeoff. A last-frame step on the roof still
// counts when it finishes over the awning. Walking underneath never does.
export function takeoff(g, action) {
  const s = g.scenes[0]
  if (!s) return
  if (s.awning && !s.awning.complete && action === (s.awning.x < 0 ? 'left' : 'right') &&
      g.lane === 0 && g.ground === 3 &&
      !g.jumped && s.awning.z <= 0 && s.tram.z + s.tram.length >= 0) {
    s.stepUntil = g.time + .25
  }
  if (action === 'jump' && (g.sliding || (g.time <= s.graceUntil && Math.round(g.x) === s.grind.x))) {
    // A lane change starts immediately, even before the runner's centre
    // crosses the lane boundary. The jump must be the first input.
    if (s.rails && g.lane !== s.grind.x) breakChain(g, s)
    s.launched = s.grind
    s.graceUntil = -1
    g.sliding = false
  }
}

export function railContact(g, rail) {
  // Capture a descending jump at the lip. A flat approach passes beside it.
  const remaining = rail.z + rail.length
  if (remaining <= 0 || rail.z > .5) return
  const s = g.scenes[0]
  if (g.sliding || (g.jumped && g.vy < 0 && g.y >= .6 && g.y <= 1.1)) {
    if (!g.sliding) s.grindAt = g.time
    if (!g.sliding && s.rails && !s.broken) {
      // The street remains safe, but rejoining later cannot repair a
      // missed link. Only an uninterrupted jump from the previous leg counts.
      if (rail !== s.rails[s.landed] || (s.landed && s.launched !== s.rails[s.landed - 1])) {
        breakChain(g, s)
      } else if (++s.landed > 1) {
        g.events.push('switch')
        g.reward = 'Rail switch!'
        g.rewardUntil = g.time + .75
      }
    }
    s.grind = rail
    g.sliding = true
    g.ground = g.y = .9 * Math.min(1, remaining)
    g.vy = 0
  }
}

function win(g, event, label, points, complete = true) {
  g.success = complete
  g.bonus += points
  g.events.push(event)
  g.reward = label
  g.rewardUntil = g.time + 1.6
  if (!g.practice && (g.special === 'switch' || g.special === 'rush')) exitTrail(g, g.scenes[0])
}

function megaJump(g, s) {
  const {coin, gap, mushroom} = s
  const centre = Math.round(g.x) === gap.x
  if (!coin.taken && centre && Math.abs(coin.z) < .65 && g.y < 1.1) {
    coin.taken = true
    g.coins++
    g.lastCoin = g.time
    g.cruiseSpeed = g.speed
    g.speed = megaSpeed
    g.mega = megaDuration
    g.events.push('mega')
  }
  if ((coin.taken || coin.z <= -.65) && !s.passed) {
    s.passed = true
    // Allow the rest of the 45–75 s window for occupied streets and blends.
    g.megaAt = g.time + 45 + 2 * Math.random()
  }
  if (!s.ready && gap.z <= megaZone.entry) {
    s.ready = true
    if (centre && g.mega && !g.jumped && g.y === 0) g.events.push('megaReady')
  }
  if (gap.z > 0 || gap.z + gap.length < 0) return
  if (centre && g.y <= 0) {
    g.danger = 0
    g.over = g.fell = true
    g.events.push('fall')
    return
  }
  // Either side lane is always safe. Staying over the hole for the
  // whole jump distinguishes a clear from a last-moment detour.
  s.crossing = (s.crossing ?? true) && centre && g.mega > 0 && g.jumped
  if (s.crossing && !mushroom.taken && Math.abs(mushroom.z) < .65 &&
      Math.abs(g.y + .96 - mushroom.y) < .9) {
    mushroom.taken = true
    g.mushroomTime = 0
    g.bonus += 1000
    g.events.push('mushroom')
    g.reward = 'Mushroom +1,000'
    g.rewardUntil = g.time + 1.6
  }
}

export function advanceScene(g, dt) {
  if (g.ticketTime != null) g.ticketTime += dt
  if (g.mushroomTime != null) g.mushroomTime += dt
  if (g.time >= g.rewardUntil) g.reward = ''
  if (g.zone === 'yarra') return
  const pending = g.scenes.at(-1)
  if (pending?.kind === 'mega' && !pending.passed && !g.practice && g.speed < megaThreshold) {
    pending.coin.taken = pending.gap.taken = pending.mushroom.taken = true
    g.scenes.pop()
    if (g.special === 'mega') g.special = null
    // Release the long sprint reservation. Keep new traffic far enough
    // away that cancelling the coin never drops a tram in the kid's path.
    g.next = Math.max(95, pending.coin.z)
  }
  const s = g.scenes[0]
  if (!s) return
  // A pickup or a stumble can change the approach speed after booking.
  // Keep the tram and its roof coins together and align the wall to them.
  if (s.kind === 'transfer' && !g.practice && s.walls[0].z > g.speed / 3.6) {
    s.walls[0].z = s.tram.z / closing - .9 * g.speed / 3.6
  }
  if (!g.special && g.visit >= s.visit && g.distance >= s.open &&
      s.start - g.distance <= 4 * g.speed / 3.6) {
    g.special = s.kind
    g.success = false
  }
  if (!g.special) return

  if (s.kind === 'mega') megaJump(g, s)

  // Smash teaches the kick. Any landing on its awning unlocks the panel,
  // including a jump across from the tram. The relay still needs a step.
  if (s.awning && !s.awning.complete && (s.kind === 'smash' || g.time <= s.stepUntil) &&
      Math.round(g.x) === s.awning.x && !g.jumped && g.ground === 3) {
    s.awning.complete = true
    s.awning.completeTime = g.time
    if (s.kind !== 'double') win(g, 'mural', 'Mural +250', 250, s.kind === 'art')
  }
  if (s.kind === 'hook' && !s.gate.hit) {
    if (s.gate.z <= 36 && !g.roll && !s.gate.turn) {
      for (const o of s.works) o.turn = true
    }
    if (!g.success && g.distance > s.end) win(g, 'hook', 'Hook Turn clear', 0)
  }
  if (s.kind === 'rush' && !g.success && g.distance > s.end && !s.works.at(-1).hit) {
    win(g, 'rush', 'Roadworks +200', 200)
  }
  if (s.rail || s.rails) {
    const lane = Math.round(g.x)
    if (g.sliding && lane !== s.grind.x) g.sliding = false
    if (g.sliding && s.grind.z + s.grind.length <= 0) {
      g.sliding = false
      if (s.rails) {
        // A jump on the frame after the taper should still count. Stepping
        // sideways before takeoff never earns a transfer.
        g.y = g.vy = 0
        s.graceUntil = g.time + .12
      }
    }
    if (!g.jumped) s.launched = null
    if (s.rails && !g.success && !s.broken) {
      const first = s.rails[0]
      if (!s.landed) {
        if (first.z + first.length <= 0) breakChain(g, s)
      } else if (!g.sliding && !s.launched && (g.time > s.graceUntil || lane !== s.grind.x)) {
        breakChain(g, s)
      }
    }
    const launched = s.rails ?
      !s.broken && s.landed === s.rails.length && s.launched === s.rails.at(-1) :
      s.launched === s.rail
    if (s.ticket && launched && !s.ticket.taken && lane === s.ticket.x && Math.abs(s.ticket.z) < .65 &&
        Math.abs(g.y + .96 - s.ticket.y) < .85) {
      s.ticket.taken = true
      g.ticketTime = 0
      g.ticketLane = s.ticket.x
      g.tickets++
      if (s.rails) win(g, 'ticket', 'Switch +350', 350)
      else win(g, 'ticket', 'Ticket +150', 150)
    }
  }
  if (activeWall(g, s)) advanceWalls(g, s, win)
  if (g.distance > s.end) {
    if (s.rails && !g.success && !s.broken) {
      // Let the back edge of the ticket pass before declaring a miss.
      if (s.ticket.z > -.65) return
      breakChain(g, s)
    }
    if (s.kind === 'mega') g.success = !!s.crossing
    s.clearedAt ??= g.time
    if (g.practice && g.time < s.clearedAt + 1.6) return
    g.special = null
    g.scenes.shift()
    if (g.practice) g.practiceDone = true
    else g.clearUntil = s.runout
  }
}
