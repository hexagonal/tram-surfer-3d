const lanes = [-1, 0, 1]
const pick = options => options[Math.floor(Math.random() * options.length)]

// Keep the launch marks aligned with the jump at different speeds. A
// small set of lengths and stripe positions also bounds the mesh cache.
function rails(speed, count) {
  const band = Math.round(Math.max(16, speed) / 4) * 4
  const pace = band / 3.6
  const length = Math.max(8, Math.round(1.5 * pace))
  const step = length + .14 * pace
  return {pace, length, step, end: (count - 1) * step + length + .235 * pace}
}

function spacing(speed) {
  return Math.max(7.5, 1.62 * speed / 3.6)
}

export function challengeLength(kind, speed, count = 4) {
  return kind === 'switch' ? rails(speed, count).end : 2 * spacing(speed) + .8
}

// Reserve exactly the layout we draw. Short streets can offer a shorter
// chain without losing the whole slot to a six-rail roll.
export function railCount(speed, available = Infinity) {
  const choices = [4, 5, 6].filter(count => challengeLength('switch', speed, count) <= available)
  if (choices.length) return pick(choices)
}

// The last of six coins sits 18 m past the finish. Leave another 13 m
// clear, and enough time at high speeds to read the next row.
export function challengeRunout(pace) {
  return Math.max(31, 2.8 * pace)
}

export function exitTrail(g, scene) {
  // Reveal one line only after the player commits to the last gate or
  // ticket. Even a late jump can land before the first coin.
  const encounter = scene.ticket?.encounter ?? scene.works[0].encounter
  const x = Math.round(g.x)
  for (let i = 0; i < 6; i++) {
    g.objects.push({type: 'coin', x, y: .96, z: scene.end - g.distance + 8 + 2 * i,
      length: 0, encounter, blue: false, special: scene.kind})
  }
}

export function railSwitch(scene, prop, start, speed, count = railCount(speed)) {
  const {pace, length, step, end} = rails(speed, count)
  scene.rails = []
  scene.landed = 0
  scene.broken = false
  scene.graceUntil = -1
  scene.launched = null
  let x = pick(lanes)
  for (let leg = 1; leg <= count; leg++) {
    const last = leg === count
    const direction = last ? 0 : x ? -x : pick([-1, 1])
    const stripe = (last ? .46 : .57) * pace
    scene.rails.push(prop('rail', x, start + (leg - 1) * step, length, {leg, direction, stripe}))
    x += direction
  }
  scene.ticket = prop('ticket', x, start + end, 0, {y: 3.42})
  return start + end
}

export function switchCue(g, s) {
  if (s.broken) return ''
  const {rails, landed, grind, ticket} = s
  const rail = rails[0]
  const pace = g.speed / 3.6
  if (rail.z > .4 * pace && g.lane !== rail.x) {
    return g.lane < rail.x ? '→ Line up with rail' : '← Line up with rail'
  }
  if (g.lane === rail.x && !g.jumped && rail.z > 0 && rail.z < .65 * pace) return '↑ Jump onto rail'
  if (landed === rails.length) return g.sliding && ticket.z < .63 * pace ? '↑ Jump for ticket' : ''
  if (g.sliding && grind.z + grind.length <= .57 * pace) return '↑ Jump off stripes'
  if (s.launched && g.lane !== rails[landed].x) return g.lane < rails[landed].x ? '→ Switch rails' : '← Switch rails'
  return ''
}

export function roadworks(scene, prop, start, speed) {
  // Adjacent gates never share an opening. If one row offers both
  // actions, the two single openings still require a jump and a roll.
  const middle = pick(lanes)
  const outside = lanes.filter(x => x !== middle)
  const first = pick(outside)
  const split = pick([-1, -1, 0, 1, 2])
  const route = split === 1 ? [middle, null, middle] : [first, middle, pick(outside)]
  const low = 'barrier', high = 'sign'
  const a = pick([low, high]), b = a === low ? high : low
  const fixed = split >= 0 ? [a, b] : pick([[a, b, a], [a, a, b], [a, b, b]])
  const choice = pick([[low, high], [high, low]])
  scene.works = []
  for (const [row, lane] of route.entries()) {
    const z = start + row * spacing(speed)
    const openings = row === split ? outside : [lane]
    const actions = row === split ? choice : [fixed.shift()]
    for (const x of lanes) {
      const index = openings.indexOf(x)
      const type = index < 0 ? 'fence' : actions[index]
      const hinge = x || openings[0]
      scene.works.push(prop(type, x, z, type === 'fence' ? .8 : .6, {works: true, row, hinge}))
    }
  }
  return start + challengeLength('rush', speed)
}
