import {lastTurn, paintLead, reachableWall} from './wall-moves.js'

// Keep the trees clear of the contact panels.
export const wallStreets = {
  smash: 'bourke', wallrail: 'bourke', escape: 'collins',
  transfer: 'bourke', double: 'collins', laneway: 'collins'
}

// Start the prints beyond the eleventh coin, even at 48 km/h. The last
// swipe still leaves room for the kick and rebound above the canopy.
export const relayLength = 60

export function placeWalls(g, s, prop, start, side, closing) {
  s.walls = []
  function wall(x, z, style = 'paint', base = 0, length = base ? 6 : 4.5) {
    s.walls.push(prop('wall', x, z, length, {style, base, enabled: !base}))
  }
  function canopy(x, z, style) {
    s.awning = prop('awning', x, z, 28, {wall: true})
    for (let i = 1; i <= 5; i++) {
      prop('coin', x, z + 2*i, 0, {awning: true, blue: false, y: 3.96})
    }
    wall(x, z + 14, style, 3, style === 'dingo' ? 8 : 6)
    return z + s.awning.length
  }

  if (s.kind === 'art') {
    s.awning.wall = true
    wall(side, s.awning.z + 35, 'dingo', 3, 12)
    return s.awning.z + s.awning.length
  }
  if (s.kind === 'smash') return canopy(side, s.tram.z / closing + 2, 'dingo')
  if (s.kind === 'escape') {
    wall(side, start, 'works')
    s.works = [4.5, 5.75, 7].map(d => prop('barrier', side, start + d, .6))
    return start + 10
  }
  wall(side, start, 'paint', 0, g.practice ? 4.5 : 9)
  if (s.kind === 'laneway') {
    wall(-side, start + 22)
    wall(side, start + 44)
    return start + 54
  }
  if (s.kind === 'wallrail') {
    s.rail = prop('rail', 0, start + 6, 17)
    for (let i = 0; i < 5; i++) {
      prop('coin', 0, start + 13 + 2*i, 0, {blue: true, grind: true, y: 1.86})
    }
    return s.rail.z + s.rail.length
  }

  // Meet the nose .9 s past the first paint. In Double
  // Trouble, wait until even a late rebound can land before the step.
  const double = s.kind === 'double'
  const offset = g.practice ? 6 : .9 * g.speed / 3.6
  s.tram = prop('tram', 0, (start + offset) * closing, double ? 34 : 28,
    {moving: true, model: double ? 'E2' : 'B2'})
  if (double) return canopy(-side, start + 13, 'paint')
  const first = Math.max(9, offset * 1.25)
  for (let i = 0; i < 7; i++) {
    prop('coin', 0, s.tram.z + first + (24-first)*i/6, 0, {moving: true, blue: false, y: 3.96})
  }
  return (s.tram.z + s.tram.length) / closing
}

const direction = x => x < 0 ? 'left' : 'right'

// Reserve a second swipe plus one display frame after jumping on the
// trailing edge of the paint.
export function wallPaintEnd(g, wall = g.scenes[0].walls[0]) {
  const reserve = wall.style === 'dingo' ? .72 : .4
  return wall.length + lastTurn(g, wall) + reserve * g.speed / 3.6
}

export function wallCue(g, s) {
  if (!g.skating) return ''
  const wall = s.walls.find(o => !o.hit && o.struckAt == null && o.z >= lastTurn(g,o))
  const first = s.walls[0]
  if (first.struckAt != null && !s.landed && s.kind !== 'laneway') {
    if (s.kind === 'escape') return s.detour || first.hit ? '' : 'Stay in this lane'
    if (s.kind !== 'smash' && g.lane) return 'Steer ' + direction(-g.lane)
    return ''
  }
  if (!wall) return ''
  if (s.kind === 'art' && (!wall.enabled || g.lane !== wall.x || g.ground < 3)) return ''
  if (!wall.enabled) {
    if (s.ramp?.z > 0 && g.lane) return 'Move ' + direction(-g.lane)
    if (s.awning.z <= 0 && g.ground === 3 && !g.jumped && !g.lane) {
      return 'Step ' + direction(s.awning.x)
    }
    return ''
  }
  if (g.wallMove) return ''
  if (g.lane !== wall.x) return 'Move ' + direction(wall.x)
  if (wall.style === 'dingo' && g.jumped) {
    return reachableWall(g) ? 'Steer ' + direction(wall.x) : ''
  }
  if (wall.z <= paintLead(g,wall) && wall.z + wall.length >= wallPaintEnd(g,wall)) {
    return 'Jump + ' + direction(wall.x)
  }
  return ''
}

export function advanceWalls(g, s, win) {
  const first = s.walls[0]
  if (s.awning?.complete && (first.style === 'dingo' || s.boarded)) s.walls.at(-1).enabled = true
  if (first.struckAt == null) return

  if (first.style === 'dingo') {
    s.smashed = true
    return win(g, 'smash', 'Dingo Smash +150', 150)
  }
  if (s.kind === 'laneway') {
    if (s.walls.every(o => o.struckAt != null)) win(g, 'laneway', 'Laneway +400', 400)
    return
  }
  if (s.kind === 'escape') {
    if (g.lane !== first.x) s.detour = true
    const last = s.works.at(-1)
    if (last.z + last.length < 0 && !s.detour && !last.hit) win(g, 'escape', 'Escape +150', 150)
    return
  }

  // Only the first landing after impact counts. A fresh jump from the
  // street can still start a grind, but cannot earn the wall transfer.
  if (!s.landed && (!g.jumped || g.sliding)) {
    s.landed = true
    if (s.rail) {
      if (g.sliding) win(g, 'wallrail', 'Wall to Rail +200', 200)
      return
    }
    s.boarded = g.ground === 3 && Math.round(g.x) === 0 && !s.tram.hit
    if (s.boarded && s.kind === 'transfer') win(g, 'transfer', 'Tram Transfer +250', 250)
  }
  if (s.kind === 'double' && s.boarded && s.walls[1].struckAt != null) {
    win(g, 'double', 'Double Trouble +350', 350)
  }
}
