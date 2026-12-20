import {closing} from './encounters.js'

// A moving gangway and cabin share the tram's closing speed. The pontoons
// and channel stay fixed, so all distances beyond the stern are runner metres.
const gangway = 11, hull = 34
const channelEnd = (gangway + hull) / closing + 14

function prop(g, type, x, z, length, extra) {
  const o = {type, x, z, length, y: 0, encounter: g.rows, special: 'yarra', river: true, ...extra}
  g.objects.push(o)
  return o
}

function launch(g, x, z, length, direction) {
  const ramp = prop(g, 'ramp', x, z, gangway, {moving: true})
  const ferry = prop(g, 'ferry', x, z + gangway, length, {moving: true, gangway, direction})
  return {ramp, ferry}
}

function crossing(g, pace, direction, stagger) {
  const start = 4 * pace
  g.rows++
  const {ramp, ferry} = launch(g, 0, start * closing, hull, direction)
  const stern = (ferry.z + hull) / closing
  const water = prop(g, 'water', 0, stern - 12 / closing, 12 / closing + 14)
  const s = {kind: 'yarra', ramp, ferry, water, open: g.distance,
    start: g.distance + start, end: g.distance + start + channelEnd}
  for (let i = 0; i < 10; i++) {
    prop(g, 'coin', 0, ferry.z + 3 + i * 14 / 9, 0, {moving: true, y: 3.96})
  }
  if (!g.practice) {
    // Take the later gangway directly, or follow the curve from the first
    // roof. Even at 48 km/h there's time to step over after the last gold.
    // Only the centre has a channel. The short boat returns to timber.
    s.second = launch(g, direction, ramp.z + stagger, 26, 0)
    for (let i = 0; i < 6; i++) {
      prop(g, 'coin', direction, ferry.z + 26 + i * 2, 0, {moving: true, y: 3.96, blue: true})
    }
  }
  // The five gold coins mark the remaining open pontoon. In the lesson
  // the painted curve still leads straight to them.
  const side = g.practice ? direction : -direction
  const bonus = g.practice ? stern - 4 : stern + 4
  for (let i = 0; i < 5; i++) prop(g, 'coin', side, bonus + 2 * i, 0, {y: .96})
  g.special = 'yarra'
  g.success = false
  g.scenes.push(s)
  g.waterAt = Infinity
  const afterRamp = channelEnd + Math.max(10, 1.5 * pace)
  if (!g.practice && fitsCrossing(g, afterRamp)) {
    const crate = start + afterRamp
    g.rows++
    s.crate = prop(g, 'crate', direction, crate, .95)
    g.waterAt = g.distance + crate + 1
    g.nextFerrySide = -direction
  }
}

// Allow for one collision with the ferry after the four-second approach.
// Below 16 km/h, recovery can briefly dip under the floor. The extra second
// of clear water absorbs that delay before the three-second street blend.
function fitsCrossing(g, afterRamp) {
  const slowed = Math.max(16, .7 * g.speed) / 3.6
  return g.zoneTime + 4 + afterRamp / slowed < g.zoneDuration - 4
}

export function beginRiver(g) {
  g.next = Infinity
  g.objects = []
  g.scenes = []
  g.sliding = false
  g.clearUntil = 0
  crossing(g, Math.max(16, g.speed) / 3.6, Math.random() < .5 ? -1 : 1, 15)
}

export function riverCue(g) {
  if (!g.practice) return ''
  const {ramp, ferry} = g.scenes[0]
  if (ramp.z > 0 && g.lane) return g.lane < 0 ? '→ Take the gangway' : '← Take the gangway'
  if (g.ground === 3 && !g.lane && ferry.z + ferry.length <= 16) {
    return ferry.direction < 0 ? '← Step onto pontoon' : '→ Step onto pontoon'
  }
  return ''
}

function nextCrossing(g) {
  // Wait for the crate to pass before measuring pace. A stumble must
  // never leave a channel open into the transition back to the street.
  const pace = Math.max(16, g.speed) / 3.6
  if (fitsCrossing(g, channelEnd)) return crossing(g, pace, g.nextFerrySide, 18)
  g.waterAt = Infinity
  if (!fitsCrossing(g, 12)) return
  g.rows++
  prop(g, 'crate', 0, 4 * pace, .95)
  for (let i = 0; i < 5; i++) prop(g, 'coin', 0, 4 * pace + 4 + 2 * i, 0, {y: .96})
}

export function advanceRiver(g) {
  if (g.distance >= g.waterAt) nextCrossing(g)
  const s = g.scenes[0]
  if (!s) return
  const centre = Math.round(g.x) === 0
  const {water, ferry} = s
  if (centre && water.z <= 0 && water.z + water.length >= 0 && g.y <= 0) {
    g.danger = 0
    g.over = g.fell = g.splash = true
    g.success = false
    g.events.push('splash')
    return
  }
  if (g.ground === 3 && ferry.z <= 0) s.boarded = true
  if (s.boarded && !centre && g.y === 0) g.success = true
  if (g.distance <= s.end) return
  s.clearedAt ??= g.time
  if (g.practice && g.time < s.clearedAt + 1.6) return
  g.scenes.shift()
  g.special = null
  if (g.practice) g.practiceDone = true
}
