// Runner metres relative to the two edges of a marked panel.
export const wallLead = 3.1
export const wallTail = 1.6

// In the chase, keep the timing of a 24 km/h transfer across the whole
// skating range. The longer Dingo panel allows a second swipe on descent.
export function paintLead(g, wall) {
  if (g.practice) return wallLead
  return (wall.base ? .56 : .465) * g.speed / 3.6
}

export function lastTurn(g, wall) {
  if (g.practice) return wallTail - wall.length
  return -(wall.base ? .66 : .435) * g.speed / 3.6
}

const contact = 4.55 / 3.4 // skates reach the wall at 5.55 m
const hold = .11

function smooth(t) {
  return t * t * (3 - 2 * t)
}

export function reachableWall(g) {
  const jump = g.wallJump
  if (!jump || !g.jumped || g.roll || !g.skating || jump.side !== g.lane) return
  // In Smash, accept a turn from just before the prints until landing
  // or the last reachable part of the panel, whichever comes first.
  const smash = g.special === 'smash' || g.special === 'art'
  if (!smash && g.time - jump.at > .45 + 1e-9) return
  return g.scenes[0].walls.find(o => o.x === jump.side && o.base === jump.base &&
    o.enabled && !o.hit && o.struckAt == null && o.z <= paintLead(g,o) + (smash ? 1.2 : 0) &&
    o.z >= lastTurn(g,o))
}

function approach(g) {
  const wall = reachableWall(g)
  if (!wall) return
  const duration = Math.max(.21, wall.z * 3.6 / g.speed)
  // A last-moment turn can start centimetres above the awning. Limit
  // the downward tangent so the approach curve stays above its surface.
  const vy = Math.max(g.vy, -3 * (g.y - wall.base) / duration)
  g.wallMove = {
    wall, side: wall.x, plant: 0, at: g.time, duration,
    x: g.x, y: g.y, vy
  }
  g.wallJump = null
}

// Called on an actual takeoff, so changing lanes in the air or falling off
// an awning cannot turn into a wall jump.
export function wallJump(g) {
  g.wallJump = null
  if (g.skating && g.lane && Math.round(g.x) === g.lane) {
    g.wallJump = {at: g.time, side: g.lane, base: g.ground}
    const buffer = g.special === 'smash' || g.special === 'art' ? .35 : .2
    if (g.outward?.side === g.lane && g.time - g.outward.at <= buffer + 1e-9) approach(g)
  }
  g.outward = null
}

export function wallInput(g, action) {
  const side = action === 'left' ? -1 : action === 'right' ? 1 : 0
  const move = g.wallMove
  if (move && !move.released) {
    // Queue one inward step while the skates are committed to the wall.
    if (side === -move.side) g.lane = 0
    return true
  }
  if (side && side === g.lane && g.skating) {
    if (g.jumped) approach(g)
    else g.outward = {side, at: g.time}
  } else if (action !== 'jump') {
    g.outward = null
    g.wallJump = null
  }
  return false
}

// Supply a lateral target to the usual lane controller. Only the approach
// and plant own height. The kick uses normal gravity and collision checks.
export function wallTarget(g) {
  const m = g.wallMove
  const {wall, side} = m
  const age = g.time - m.at
  if (wall.struckAt == null) {
    const t = Math.min(1, age / m.duration)
    m.plant = smooth(t)
    // Match takeoff velocity, easing to rest at the same foothold even
    // when a player presses out on the way down.
    const rise = wall.base + 1.55 - m.y
    g.y = m.y + rise * m.plant + m.vy * m.duration * t * (1 - t) ** 2
    g.vy = 6 * t * (1 - t) * rise / m.duration + m.vy * (1 - t) * (1 - 3 * t)
    if (t < 1 || wall.z > 0) return m.x + (side * contact - m.x) * m.plant
    if (wall.z + wall.length < 0) {
      g.wallMove = null
      return g.lane
    }
    wall.struckAt = g.time
    wall.struckZ = -wall.z
    wall.struckY = g.y
    g.events.push('wall')
  }
  const flight = g.time - wall.struckAt - hold
  if (flight < 0) return side * contact
  if (!m.released) {
    m.released = true
    g.vy = wall.base ? 8 : 12.5
  }
  m.plant = 1 - smooth(Math.min(1, flight / .21))
  if (!m.plant) g.wallMove = null
  return g.lane + side * (contact - 1) * m.plant
}
