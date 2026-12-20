import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame, update, input, hint} from './game.js'
import {place} from './encounters.js'
import {megaZone} from './jump-zones.js'

const controls = {'←':'left', '→':'right', '↑':'jump', '↓':'roll'}

function practice(scene, speed) {
  const g = createGame(scene)
  assert.equal(g.special, scene)
  const resize = speed !== g.speed && (scene === 'switch' || scene === 'rush')
  g.speed = speed
  // Match the full run's speed-dependent rail lengths and gate spacing.
  if (resize) {
    g.objects = []
    g.scenes = []
    place(g, scene, 4 * speed / 3.6)
  }
  return g
}

function until(g, ready, dt = 1/60) {
  const limit = g.time + 45
  while (!ready() && !g.over && !g.practiceDone && g.time < limit) update(g, dt)
  assert.ok(ready(), 'unexpected end at ' + g.time.toFixed(2) + 's')
}

// Allow 233 ms between swipes, advancing one display frame at a time.
function react(g, action, dt = 1/60) {
  const frames = Math.round(.233 / dt)
  for (let i = 0; i < frames; i++) update(g, dt)
  input(g, action)
}

function follow(g, action, dt) {
  until(g, () => controls[hint(g)[0]], dt)
  assert.equal(controls[hint(g)[0]], action)
  react(g, action, dt)
}

function finish(g, success = false, dt) {
  until(g, () => g.practiceDone, dt)
  assert.equal(g.over, false)
  assert.equal(g.success, success)
  assert.equal(g.sliding, false)
}

const hits = g => g.events.filter(e => e === 'hit' || e === 'over')
const awards = g => g.events.filter(e => ['ticket', 'mural', 'hook', 'rush', 'transfer'].includes(e))

function seeded(t, seed = 1) {
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647)
}

const turn = x => x < 0 ? 'left' : 'right'
const targetLane = {
  art: s => s.awning.x, hook: s => s.sign.x, rail: s => s.rail.x, yarra: s => s.ferry.direction
}

function mirrored(kind, speed, title, play) {
  test(title + ' on both sides at ' + speed, t => {
    seeded(t)
    const sides = new Set()
    for (let i = 0; i < 30 && sides.size < 2; i++) {
      const g = practice(kind, speed)
      const side = targetLane[kind](g.scenes[0])
      if (sides.has(side)) continue
      sides.add(side)
      play(g, side)
    }
    assert.deepEqual(sides, new Set([-1, 1]))
  })
}

// React to the visible lane, leaving time for a separate swipe for each move.
function steer(g, lane, dt) {
  const steps = lane - g.lane
  for (let i = 0; i < Math.abs(steps); i++) {
    react(g, steps > 0 ? 'right' : 'left', dt)
  }
}

function takeAwning(g) {
  steer(g, 0)
  const awning = g.objects.find(o => o.type === 'awning')
  until(g, () => awning.z <= 0)
  assert.equal(hint(g), '')
  assert.equal(g.ground, 3)
  steer(g, awning.x)
  until(g, () => awning.complete)
}

function reachWorks(g) {
  const trams = g.objects.filter(o => o.special === 'hook' && o.type === 'tram')
  const sign = g.objects.find(o => o.special === 'hook' && o.type === 'sign' && !o.works)
  const works = g.objects.filter(o => o.special === 'hook' && o.works)
  const gate = works.find(o => o.type !== 'fence')
  assert.equal(sign, g.scenes[0].sign)
  assert.deepEqual(trams.map(o => o.x).sort(), [0, -sign.x].sort())
  assert.deepEqual(works.map(o => o.x).sort(), [-1, 0, 1])
  assert.equal(works.filter(o => o.type === 'fence').length, 2)
  assert.equal(hint(g), '')
  steer(g, sign.x)
  until(g, () => sign.z <= .33 * g.speed / 3.6)
  input(g, 'roll')
  until(g, () => gate.turn)
  assert.ok(trams.every(o => o.z + o.length <= 0))
  assert.equal(g.roll, 0)
  assert.ok(gate.z / (g.speed / 3.6) >= 2.5)
  assert.equal(hint(g), '')
  return gate
}

function lineUpAtWorks(g) {
  const gate = reachWorks(g)
  steer(g, gate.x)
  until(g, () => gate.z <= .33 * g.speed / 3.6)
  assert.equal(hint(g), '')
  return gate.type === 'sign' ? 'roll' : 'jump'
}

for (const speed of [16, 32, 48]) {
  mirrored('art', speed, 'Art Tram Relay puts the only coin trail on the awning', g => {
    const awning = g.objects.find(o => o.type === 'awning')
    const coins = g.objects.filter(o => o.type === 'coin')
    assert.ok(coins.length > 0)
    assert.ok(coins.every(o => o.awning && !o.moving && o.x === awning.x && o.y === 3.96 &&
      o.z >= awning.z && o.z <= awning.z + awning.length))
    takeAwning(g)
    assert.match(g.reward, /250/)
    assert.equal(g.ground, 3)
    finish(g, true)
    assert.ok(g.coins > 0 && g.coins <= coins.length)
    assert.equal(g.speed, Math.min(48, speed + g.coins * .25))
    assert.deepEqual(hits(g), [])
    assert.deepEqual(awards(g), ['mural'])
    assert.equal(g.score, Math.floor(g.distance) + g.coins * 10 + 250)
  })

  mirrored('art', speed, 'the roof and street routes miss the awning rewards safely', (start, side) => {
    for (const route of ['opposite', 'roof', 'underneath', 'late']) {
      const g = structuredClone(start)
      if (route === 'opposite') input(g, turn(-side))
      if (route === 'underneath') {
        input(g, turn(side))
        const coin = g.objects.find(o => o.type === 'coin')
        until(g, () => coin.z < .4 * g.speed / 3.6)
        input(g, 'jump')
      }
      if (route === 'late') {
        const tram = g.objects.find(o => o.type === 'tram')
        until(g, () => tram.z + tram.length < 0)
        // Cross under the awning while falling past its edge, close enough
        // for the usual coin pickup radius to reach through the underside.
        update(g, .05)
        input(g, turn(side))
        update(g, .2)
        assert.equal(g.ground, 0)
      }
      finish(g)
      assert.deepEqual(hits(g), [])
      assert.deepEqual(awards(g), [])
      assert.equal(g.coins, 0, route)
      assert.equal(g.score, Math.floor(g.distance))
    }
  })

  test('all six Hook Turn worksites are playable from both entrances at ' + speed, t => {
    seeded(t)
    // Draw real layouts until all combinations appear without depending on
    // how many random numbers the simulation consumes per game.
    const layouts = new Set()
    for (let i = 0; i < 200 && layouts.size < 12; i++) {
      const g = practice('hook', speed)
      const opening = g.objects.find(o => o.works && o.type !== 'fence')
      const key = g.scenes[0].sign.x + ' ' + opening.x + ' ' + opening.type
      if (layouts.has(key)) continue
      layouts.add(key)
      g.danger = 20
      const action = lineUpAtWorks(g)
      const wrong = structuredClone(g)
      input(wrong, action === 'jump' ? 'roll' : 'jump')
      until(wrong, () => wrong.over)
      assert.deepEqual(hits(wrong), ['over'], key)
      input(g, action)
      finish(g, true)
      assert.ok(Math.abs(g.danger - Math.max(0, 20 - g.time)) < 1e-6)
      assert.deepEqual(hits(g), [], key)
      assert.deepEqual(awards(g), ['hook'], key)
      assert.equal(g.score, Math.floor(g.distance))
    }
    const gates = ['-1 sign','0 sign','1 sign','-1 barrier','0 barrier','1 barrier']
    assert.deepEqual(layouts, new Set([-1, 1].flatMap(side => gates.map(gate => side + ' ' + gate))))
  })

  mirrored('hook', speed, 'Hook Turn opens the road after a sign or tram hit', start => {
    for (const action of ['left', 'stand', 'right']) {
      const g = structuredClone(start)
      const gates = g.objects.filter(o => o.works)
      if (action !== 'stand') input(g, action)
      until(g, () => g.danger > 0)
      assert.equal(g.danger, 20)
      assert.equal(g.speed, speed * .7)
      assert.equal(gates.length, 3)
      assert.ok(gates.every(o => o.hit && !o.turn))
      finish(g)
      assert.deepEqual(hits(g), ['hit'])
      assert.deepEqual(awards(g), [])
    }
  })

  test('missing a worksite gate causes one stumble even with a late input at ' + speed, () => {
    const g = practice('hook', speed)
    const action = lineUpAtWorks(g)
    until(g, () => g.danger > 0)
    input(g, action)
    finish(g)
    assert.deepEqual(hits(g), ['hit'])
    assert.deepEqual(awards(g), [])
  })

  mirrored('rail', speed, 'rail slide requires two jumps and punches one ticket', (g, side) => {
    assert.equal(g.scenes[0].ticket.x, side)
    follow(g, turn(side))
    follow(g, 'jump')
    until(g, () => g.sliding)
    follow(g, 'jump')
    until(g, () => g.tickets)
    assert.match(g.reward, /150/)
    finish(g, true)
    assert.deepEqual(hits(g), [])
    assert.deepEqual(awards(g), ['ticket'])
    assert.equal(g.tickets, 1)
    assert.equal(g.ticketLane, side)
    assert.equal(g.score, Math.floor(g.distance) + 150)
    assert.ok(g.speed <= speed)
  })

  mirrored('rail', speed, 'rail slide permits running past, stepping off and riding down', (start, side) => {
    for (const route of ['street', 'miss', 'escape', 'taper']) {
      const g = structuredClone(start)
      if (route !== 'street') input(g, turn(side))
      if (route === 'escape' || route === 'taper') {
        follow(g, 'jump')
        until(g, () => g.sliding)
        if (route === 'escape') {
          input(g, turn(-side))
          update(g, .2)
          assert.equal(g.sliding, false)
        }
      }
      finish(g)
      assert.deepEqual(hits(g), [])
      assert.deepEqual(awards(g), [])
      assert.equal(g.tickets, 0)
      assert.equal(g.score, Math.floor(g.distance))
    }
  })
}

mirrored('art', 48, 'the last step before the art tram roof departs counts', (g, side) => {
  const tram = g.objects.find(o => o.type === 'tram')
  until(g, () => tram.z + tram.length < .35)
  assert.equal(g.ground, 3)
  input(g, turn(side))
  until(g, () => g.success)
  assert.ok(tram.z + tram.length < 0)
  finish(g, true)
  assert.deepEqual(awards(g), ['mural'])
})

test('the dingo can catch the runner at the first Hook Turn gate', () => {
  const g = practice('hook', 32)
  g.danger = 10
  until(g, () => g.over)
  assert.deepEqual(hits(g), ['over'])
  assert.deepEqual(awards(g), [])
})

test('even a well-timed jump cannot clear a tall worksite fence', () => {
  const g = practice('hook', 48)
  reachWorks(g)
  const fence = g.objects.find(o => o.works && o.type === 'fence')
  steer(g, fence.x)
  until(g, () => fence.z < .4 * g.speed / 3.6)
  input(g, 'jump')
  finish(g)
  assert.deepEqual(hits(g), ['hit'])
  assert.deepEqual(awards(g), [])
})

mirrored('rail', 48, 'a single jump from the street through the ticket earns no reward', (g, side) => {
  input(g, turn(side))
  const ticket = g.objects.find(o => o.type === 'ticket')
  until(g, () => ticket.z < .4 * g.speed / 3.6)
  input(g, 'jump')
  until(g, () => ticket.z <= 0)
  assert.ok(Math.abs(g.y + .96 - ticket.y) < .85)
  finish(g)
  assert.equal(g.tickets, 0)
  assert.deepEqual(awards(g), [])
})

function rideFirstRail(g, dt) {
  const scene = g.scenes[0]
  const rail = scene.rails[0]
  assert.equal(scene.landed, 0)
  if (rail.x) follow(g, rail.x < 0 ? 'left' : 'right', dt)
  follow(g, 'jump', dt)
  until(g, () => g.sliding, dt)
  assert.equal(g.lane, rail.x)
  assert.equal(scene.grind, rail)
  assert.equal(scene.landed, 1)
}

function jumpOff(g, dt) {
  const scene = g.scenes[0]
  const rail = scene.grind
  follow(g, 'jump', dt)
  const remaining = rail.z + rail.length
  assert.ok(remaining > 0 && remaining <= rail.stripe)
  assert.ok(g.jumped && !g.sliding)
  assert.equal(scene.launched, rail)
}

function changeRails(g, dt) {
  const scene = g.scenes[0]
  const {grind, grindAt, landed} = scene
  const next = scene.rails[landed]
  jumpOff(g, dt)
  follow(g, grind.direction < 0 ? 'left' : 'right', dt)
  until(g, () => g.sliding, dt)
  assert.equal(g.lane, next.x)
  assert.equal(scene.grind, next)
  assert.ok(scene.grindAt > grindAt)
  assert.equal(scene.landed, landed + 1)
  assert.ok(!scene.broken && g.reward)
  assert.equal(g.events.filter(e => e === 'switch').length, landed)
  assert.equal(g.bonus, 0)
  assert.equal(g.tickets, 0)
}

function rushRows(scene) {
  return [0, 1, 2].map(row => scene.works.filter(o => o.row === row))
}

const openingsIn = row => row.filter(o => o.type !== 'fence')

function rushRoute(scene, choice = 0) {
  return rushRows(scene).map(openingsIn).map(gates => gates[choice] ?? gates[0])
}

function lineUpAtGate(g, gate, dt) {
  steer(g, gate.x, dt)
  until(g, () => gate.z <= .36 * g.speed / 3.6, dt)
  assert.equal(hint(g), '')
  assert.equal(Math.round(g.x), gate.x)
}

function clearGate(g, gate, dt) {
  lineUpAtGate(g, gate, dt)
  input(g, gate.type === 'sign' ? 'roll' : 'jump')
  until(g, () => gate.z + gate.length < 0, dt)
  assert.ok(!gate.hit)
}

for (const [speed, fps] of [[16, 60], [32, 30], [48, 30], [48, 120]]) {
  const dt = 1 / fps

  test('Rail Switch cues link 4–6 rails at ' + speed + ' and ' + fps + ' fps', t => {
    seeded(t)
    const lengths = new Set(), pairs = new Set()
    for (let i = 0; i < 100 && (lengths.size < 3 || pairs.size < 4); i++) {
      const g = practice('switch', speed)
      const {rails, ticket} = g.scenes[0]
      lengths.add(rails.length)
      assert.deepEqual(g.objects.filter(o => o.type === 'rail'), rails)
      for (const [index, rail] of rails.entries()) {
        assert.equal(rail.leg, index + 1)
        assert.ok(rail.stripe > 0 && rail.stripe < rail.length)
        const next = rails[index + 1]
        if (!next) {
          assert.ok(!rail.direction)
          continue
        }
        assert.ok(rail.z + rail.length < next.z)
        assert.equal(rail.direction, next.x - rail.x)
        assert.equal(Math.abs(rail.direction), 1)
        pairs.add(rail.x + ' to ' + next.x)
      }
      assert.equal(ticket.x, rails.at(-1).x)
      assert.ok(ticket.z > rails.at(-1).z + rails.at(-1).length)
      rideFirstRail(g, dt)
      for (let j = 1; j < rails.length; j++) changeRails(g, dt)
      jumpOff(g, dt)
      until(g, () => ticket.taken, dt)
      assert.ok(g.jumped && g.ticketTime != null)
      assert.match(g.reward, /350/)
      finish(g, true, dt)
      assert.deepEqual(hits(g), [])
      assert.deepEqual(g.events.filter(e => ['jump', 'switch', 'ticket'].includes(e)),
        ['jump', ...rails.slice(1).flatMap(() => ['jump', 'switch']), 'jump', 'ticket'])
      assert.equal(g.tickets, 1)
      assert.equal(g.chainBrokenUntil, 0)
      assert.equal(g.score, Math.floor(g.distance) + 350)
    }
    assert.deepEqual(lengths, new Set([4, 5, 6]))
    assert.deepEqual(pairs, new Set(['-1 to 0', '0 to -1', '0 to 1', '1 to 0']))
  })

  test('Roadworks allows both routes through every split at ' + speed + ' and ' + fps + ' fps', t => {
    seeded(t)
    const layouts = new Set()
    for (let i = 0; i < 100 && layouts.size < 4; i++) {
      const start = practice('rush', speed)
      const openings = rushRows(start.scenes[0]).map(row => {
        assert.deepEqual(row.map(o => o.x).sort(), [-1, 0, 1])
        assert.ok(row.every(o => o.works && o.z === row[0].z))
        const gates = openingsIn(row)
        assert.ok(gates.length === 1 || gates.length === 2)
        if (gates.length === 2) assert.deepEqual(gates.map(o => o.type).sort(), ['barrier', 'sign'])
        return gates
      })
      for (const [a, b] of [[0, 1], [1, 2]]) {
        assert.ok(openings[a].every(o => openings[b].every(next => next.x !== o.x)))
      }
      assert.ok(openings.filter(row => row.length === 2).length <= 1)
      const split = openings.findIndex(row => row.length === 2)
      if (layouts.has(split)) continue
      layouts.add(split)
      for (const choice of split === -1 ? [0] : [0, 1]) {
        const g = structuredClone(start)
        const gates = rushRoute(g.scenes[0], choice)
        assert.deepEqual(new Set(gates.map(o => o.type)), new Set(['barrier', 'sign']))
        for (const gate of gates) clearGate(g, gate, dt)
        until(g, () => g.success, dt)
        assert.match(g.reward, /200/)
        finish(g, true, dt)
        assert.deepEqual(hits(g), [])
        assert.deepEqual(awards(g), ['rush'])
        assert.equal(g.score, Math.floor(g.distance) + 200)
      }
    }
    assert.deepEqual(layouts, new Set([-1, 0, 1, 2]))
  })
}

test('both new practice runs start on wheels with four seconds to line up', () => {
  for (const kind of ['switch', 'rush']) {
    const g = createGame(kind)
    assert.ok(g.skating)
    assert.equal(g.speed, 32)
    assert.equal(g.scenes[0].start, 4 * g.speed / 3.6)
  }
})

// In the full run (or after a miss) there are no practice prompts.
function boardFromStreet(g, rail) {
  steer(g, rail.x)
  until(g, () => rail.z < .5 * g.speed / 3.6)
  input(g, 'jump')
  until(g, () => g.sliding)
  assert.equal(g.scenes[0].grind, rail)
}

function jumpForTicket(g) {
  const {ticket} = g.scenes[0]
  until(g, () => ticket.z < .4 * g.speed / 3.6)
  input(g, 'jump')
}

function rideToTicket(g) {
  const scene = g.scenes[0]
  for (const next of scene.rails.slice(scene.grind.leg)) {
    const rail = scene.grind
    until(g, () => rail.z + rail.length < .28 * g.speed / 3.6)
    assert.ok(g.sliding)
    assert.equal(hint(g), '')
    input(g, 'jump')
    steer(g, next.x)
    until(g, () => g.sliding)
    assert.equal(scene.grind, next)
  }
  assert.equal(hint(g), '')
  jumpForTicket(g)
}

function missSwitch(g, landed) {
  const scene = g.scenes[0]
  finish(g)
  assert.ok(scene.broken)
  assert.ok(g.chainBrokenUntil > 0 && g.chainBrokenUntil < g.time)
  assert.equal(scene.landed, landed)
  assert.deepEqual(hits(g), [])
  assert.deepEqual(awards(g), [])
  assert.equal(g.events.filter(e => e === 'switch').length, Math.max(0, landed - 1))
  assert.equal(g.tickets, 0)
  assert.equal(g.bonus, 0)
}

test('missing any part of Rail Switch keeps the road safe but earns no ticket', t => {
  seeded(t)
  for (const miss of ['street', 'sidestep', 'straight jump', 'ride down']) {
    const g = practice('switch', 48)
    const {rails, ticket} = g.scenes[0]
    if (miss === 'street') {
      steer(g, ticket.x)
      jumpForTicket(g)
      until(g, () => ticket.z <= 0)
      assert.ok(Math.abs(g.y + .96 - ticket.y) < .85, 'the jump reaches ticket height')
      missSwitch(g, 0)
      continue
    }
    rideFirstRail(g)
    if (miss === 'sidestep') {
      until(g, () => rails[0].z + rails[0].length < .35 * g.speed / 3.6)
      steer(g, rails[1].x)
    } else if (miss === 'straight jump') jumpOff(g)
    else for (let i = 1; i < rails.length; i++) changeRails(g)
    missSwitch(g, miss === 'ride down' ? rails.length : 1)
  }
})

test('skipping any rail breaks the chain even after grinding all remaining rails', t => {
  seeded(t)
  let start = createGame('switch')
  for (let i = 0; i < 100 && start.scenes[0].rails.length !== 6; i++) start = createGame('switch')
  assert.equal(start.scenes[0].rails.length, 6)
  for (let skip = 0; skip < 6; skip++) {
    const g = structuredClone(start)
    const {rails, ticket} = g.scenes[0]
    if (skip) rideFirstRail(g)
    for (let i = 1; i < skip; i++) changeRails(g)
    until(g, () => rails[skip].z <= 0)
    if (skip + 1 < rails.length) {
      boardFromStreet(g, rails[skip + 1])
      rideToTicket(g)
    } else {
      steer(g, ticket.x)
      jumpForTicket(g)
    }
    until(g, () => ticket.z <= 0)
    assert.equal(g.lane, ticket.x)
    assert.ok(Math.abs(g.y + .96 - ticket.y) < .85)
    missSwitch(g, skip)
  }
})

test('hopping back onto the same rail cannot count twice or restore the chain', t => {
  seeded(t)
  for (const leg of ['first', 'middle', 'last']) {
    const g = practice('switch', 16)
    const scene = g.scenes[0]
    const target = leg === 'first' ? 1 : leg === 'middle' ? 3 : scene.rails.length
    rideFirstRail(g)
    for (let i = 1; i < target; i++) changeRails(g)
    input(g, 'jump')
    until(g, () => g.sliding)
    assert.equal(scene.grind.leg, target)
    assert.ok(scene.broken)
    rideToTicket(g)
    missSwitch(g, target)
  }
})

test('the chain break flashes once on a missed rail or a jump past the final ticket', t => {
  seeded(t)
  for (const last of [false, true]) {
    const g = createGame('switch')
    const scene = g.scenes[0]
    if (last) {
      rideFirstRail(g)
      for (let i = 1; i < scene.rails.length; i++) changeRails(g)
      jumpOff(g)
      input(g, scene.ticket.x === 1 ? 'left' : 'right')
      until(g, () => scene.ticket.z <= 0)
      assert.equal(g.chainBrokenUntil, 0)
    }
    until(g, () => scene.broken)
    if (last) assert.ok(scene.ticket.z <= -.65)
    const expires = g.time + 1.1
    assert.equal(g.chainBrokenUntil, expires)
    missSwitch(g, last ? scene.rails.length : 0)
    assert.equal(g.chainBrokenUntil, expires)
  }
})

test('only a jump before the lane change and within taper grace can transfer', t => {
  seeded(t)
  for (const route of ['steer first', 'late jump', 'grace jump']) {
    const g = createGame('switch')
    const scene = g.scenes[0]
    const [first, second] = scene.rails
    rideFirstRail(g)
    if (route === 'steer first') {
      until(g, () => first.z + first.length < .28 * g.speed / 3.6)
      input(g, first.direction < 0 ? 'left' : 'right')
      input(g, 'jump')
    } else {
      until(g, () => !g.sliding)
      assert.ok(Math.abs(scene.graceUntil - g.time - .12) < 1e-6)
      update(g, route === 'grace jump' ? .1 : .15)
      input(g, 'jump')
      steer(g, second.x)
    }
    until(g, () => g.sliding)
    assert.equal(scene.grind, second)
    if (route === 'grace jump') {
      assert.equal(scene.landed, 2)
      for (let i = 2; i < scene.rails.length; i++) changeRails(g)
      jumpOff(g)
      finish(g, true)
    } else {
      rideToTicket(g)
      missSwitch(g, 1)
    }
  }
})

test('retry starts Rail Switch with fresh progress after a miss and a win', t => {
  seeded(t)
  let g = createGame('switch')
  for (const win of [false, true]) {
    const scene = g.scenes[0]
    rideFirstRail(g)
    changeRails(g)
    if (win) {
      for (let i = 2; i < scene.rails.length; i++) changeRails(g)
      jumpOff(g)
      finish(g, true)
    } else missSwitch(g, 2)
    g = createGame('switch')
    const fresh = g.scenes[0]
    assert.notEqual(scene.rails, fresh.rails)
    assert.equal(fresh.landed, 0)
    assert.ok(!fresh.broken && !fresh.grind && !fresh.launched && !fresh.ticket.taken)
    assert.ok(!g.sliding && !g.success && !g.practiceDone)
    assert.equal(g.tickets, 0)
    assert.equal(g.bonus, 0)
    assert.equal(g.ticketTime, null)
    assert.equal(g.chainBrokenUntil, 0)
    assert.deepEqual(g.events, [])
  }
})

test('a wrong move or tall fence at any Roadworks row costs one stumble or one catch', t => {
  seeded(t)
  for (const row of [0, 1, 2]) {
    for (const fence of [false, true]) {
      const g = createGame('rush')
      const rows = rushRows(g.scenes[0])
      for (const prior of rows.slice(0, row)) clearGate(g, prior.find(o => o.type !== 'fence'))
      const gate = rows[row].find(o => (o.type === 'fence') === fence)
      lineUpAtGate(g, gate)
      input(g, gate.type === 'barrier' ? 'roll' : 'jump')
      const chased = structuredClone(g)
      chased.danger = 10
      until(chased, () => chased.over)
      assert.deepEqual(hits(chased), ['over'])
      assert.deepEqual(awards(chased), [])
      until(g, () => g.danger > 0)
      assert.equal(g.speed, 32 * .7)
      assert.ok(rows.slice(row).flat().every(o => o.hit && o.hitTime === g.time))
      finish(g)
      assert.deepEqual(hits(g), ['hit'])
      assert.deepEqual(awards(g), [])
      assert.equal(g.bonus, 0)
    }
  }
})

test('Mega Jump practice at 30 fps awards one mushroom in mid-air before the landing', () => {
  const g = createGame('mega')
  const {coin, gap, mushroom} = g.scenes[0]
  assert.equal(g.speed, 48)
  assert.equal(coin.purple, true)
  assert.equal(gap.z - coin.z, 24)
  assert.equal(gap.length, 13)
  assert.equal(mushroom.z, gap.z + gap.length / 2)
  until(g, () => hint(g).startsWith('↑'), 1/30)
  assert.equal(g.speed, 80)
  assert.equal(g.coins, 1)
  assert.equal(g.bonus, 0)
  update(g, 7/30)
  input(g, 'jump')
  until(g, () => g.mushroomTime != null, 1/30)
  assert.ok(g.jumped && g.y > 0 && gap.z < 0 && gap.z + gap.length > 0)
  assert.equal(g.success, false)
  assert.equal(g.score, Math.floor(g.distance) + 1000)
  finish(g, true)
  assert.equal(g.y, 0)
  assert.equal(g.speed, 48)
  assert.equal(g.coins, 1)
  assert.equal(g.bonus, 1000)
  assert.deepEqual(g.events, ['mega', 'megaReady', 'jump', 'mushroom'])
})

for (const fps of [30, 60, 120]) {
  test('the whole 7–1 m Mega window clears the gap and catches the mushroom at ' + fps + ' fps', () => {
    const dt = 1 / fps
    const approach = createGame('mega')
    const {gap} = approach.scenes[0]
    const pace = 80 / 3.6
    assert.deepEqual(megaZone, {entry: 7, centre: 4, exit: 1})
    for (let metres = megaZone.entry; metres >= megaZone.exit; metres--) {
      // Align a frame with the requested point rather than overshooting
      // the painted boundary by up to 74 cm on a 30 Hz display.
      until(approach, () => gap.z <= metres + pace * dt, dt)
      if (metres === megaZone.entry) assert.deepEqual(approach.events, ['mega'])
      update(approach, (gap.z - metres) / pace + 1e-10)
      assert.ok(Math.abs(gap.z - metres) < 1e-6)
      assert.deepEqual(approach.events, ['mega', 'megaReady'])
      const g = structuredClone(approach)
      input(g, 'jump')
      finish(g, true, dt)
      assert.equal(g.y, 0)
      assert.equal(g.bonus, 1000)
      assert.deepEqual(g.events, ['mega', 'megaReady', 'jump', 'mushroom'])
    }
  })
}

test('the Mega launch cue stays silent in the air or on a detour at the 7 m mark', () => {
  const early = createGame('mega')
  until(early, () => early.scenes[0].gap.z <= 12)
  input(early, 'jump')
  until(early, () => early.over)
  assert.ok(!early.events.includes('megaReady'))

  const late = createGame('mega')
  until(late, () => late.mega > 0)
  input(late, 'left')
  until(late, () => late.scenes[0].gap.z <= megaZone.entry)
  input(late, 'right')
  until(late, () => late.scenes[0].gap.z <= 3)
  input(late, 'jump')
  finish(late, true)
  assert.deepEqual(late.events, ['mega', 'jump', 'mushroom'])
})

test('either side bypasses the pothole with or without the three-second boost', () => {
  for (const side of ['left', 'right']) {
    for (const collect of [false, true]) {
      const g = practice('mega', 44)
      if (collect) {
        until(g, () => g.mega > 0)
        assert.equal(g.mega, 3)
      }
      input(g, side)
      if (!collect) until(g, () => g.scenes[0].coin.z < -.65)
      assert.ok(g.megaAt - g.time >= 45 && g.megaAt - g.time <= 75)
      if (collect) {
        const start = g.distance
        update(g, 2.99)
        assert.equal(g.speed, 80)
        update(g, .01)
        assert.equal(g.mega, 0)
        assert.equal(g.speed, 44)
        assert.ok(Math.abs(g.distance - start - 3 * 80 / 3.6) < 1e-6)
      }
      finish(g)
      assert.equal(g.coins, Number(collect))
      assert.equal(g.bonus, 0)
      assert.deepEqual(g.events, collect ? ['mega'] : [])
    }
  }
})

test('running into a pothole or jumping at normal top speed ends the run immediately', () => {
  for (const jump of [false, true]) {
    const g = createGame('mega')
    const {gap, coin} = g.scenes[0]
    if (jump) {
      input(g, 'left')
      until(g, () => coin.z < -.65)
      input(g, 'right')
      until(g, () => gap.z < .5)
      assert.equal(g.speed, 48)
      input(g, 'jump')
    }
    until(g, () => g.over)
    assert.ok(g.fell && gap.z <= 0 && gap.z + gap.length > 0)
    assert.equal(g.danger, 0)
    assert.equal(g.bonus, 0)
    assert.deepEqual(g.events, jump ? ['jump', 'fall'] : ['mega', 'megaReady', 'fall'])
    const distance = g.distance
    update(g, 1)
    assert.equal(g.distance, distance)
  }
})

test('the purple coin requires 44 km/h and the whole scene cancels if speed decays', () => {
  // The next ordinary row is due on a street whose first special has passed.
  function nextRow(speed) {
    const g = Object.assign(createGame(), {
      speed, time: 100, lastCoin: 100, distance: 1000, objects: [], rows: 20, next: 102,
      visit: 2, booked: 2, zoneTime: 10, zoneDuration: 40, yellowAt: Infinity, blueAt: Infinity
    })
    update(g, 1/60)
    return g
  }
  assert.ok(!nextRow(43.99).objects.some(o => o.purple))
  const g = nextRow(44)
  assert.ok(g.objects.some(o => o.purple))
  until(g, () => g.special === 'mega')
  until(g, () => g.speed < 44)
  assert.equal(g.special, null)
  assert.ok(!g.objects.some(o => o.special === 'mega'))
  update(g, 7)
  assert.equal(g.over, false)
  assert.equal(g.coins, 0)
})

for (const speed of [16, 24, 48]) {
  mirrored('yarra', speed, 'the ferry points to the five-coin pontoon and allows either exit', (start, side) => {
    const trail = start.objects.filter(o => o.type === 'coin' && !o.moving)
    assert.equal(trail.length, 5)
    assert.ok(trail.every(o => o.x === side))
    for (const exit of [side, -side]) {
      const g = structuredClone(start)
      const {ramp, ferry, water} = g.scenes[0]
      g.danger = 20
      assert.equal(g.zone, 'yarra')
      assert.ok(ramp.moving && ferry.moving && !water.moving)
      until(g, () => g.ground === 3)
      assert.ok(Math.abs(ramp.z + ramp.length - ferry.z) < 1e-6)
      until(g, () => hint(g), 1/30)
      assert.equal(controls[hint(g)[0]], turn(side))
      update(g, 7/30)
      assert.ok(ferry.z + ferry.length > 0)
      input(g, turn(exit))
      finish(g, true)
      assert.equal(g.y, 0)
      assert.ok(Math.abs(g.danger - (20 - g.time)) < 1e-6)
      assert.deepEqual(hits(g), [])
      assert.equal(g.score, Math.floor(g.distance) + g.coins * 10)
      if (exit === side) assert.ok(g.coins > 10 && g.coins <= 15)
      else assert.equal(g.coins, 10)
    }
  })

  mirrored('yarra', speed, 'the empty pontoon safely bypasses the ferry', (g, side) => {
    input(g, turn(-side))
    assert.equal(controls[hint(g)[0]], turn(side))
    finish(g)
    assert.equal(g.coins, 0)
    assert.deepEqual(hits(g), [])
  })
}

test('staying aboard or jumping straight from the stern ends in one splash', () => {
  for (const jump of [false, true]) {
    const g = practice('yarra', 48)
    const {ferry, water} = g.scenes[0]
    if (jump) {
      g.danger = 20
      until(g, () => ferry.z + ferry.length < .5)
      input(g, 'jump')
    }
    until(g, () => g.over)
    assert.ok(g.fell && g.splash && !g.success)
    assert.ok(water.z <= 0 && water.z + water.length > 0)
    assert.equal(g.danger, 0)
    assert.deepEqual(hits(g), [])
    const distance = g.distance
    update(g, 1)
    assert.equal(g.distance, distance)
    assert.equal(g.events.filter(e => e === 'splash').length, 1)
  }
})

for (const speed of [16, 48]) {
  test('both Yarra transitions preserve a jump and pursuit, with a playable crate at ' + speed, () => {
    const g = createGame()
    g.objects = []
    g.next = g.yellowAt = g.blueAt = Infinity
    for (let i = 0; i < 3; i++) update(g, g.zoneDuration - g.zoneTime)
    assert.equal(g.nextZone, 'yarra')
    update(g, g.zoneDuration - g.zoneTime - .2)
    g.speed = speed
    g.lastCoin = g.time
    g.yellowAt = g.blueAt = g.time + 1

    function crossBoundary() {
      const {nextZone, coins, bonus, speed} = g
      const decay = g.time - g.lastCoin > 8 ? .2 * .3 : 0
      g.danger = 20
      input(g, 'jump')
      update(g, .3)
      assert.equal(g.zone, nextZone)
      assert.ok(g.jumped && g.y > 0)
      assert.ok(Math.abs(g.danger - 19.7) < 1e-6)
      assert.ok(Math.abs(g.speed - (speed - decay)) < 1e-6)
      assert.equal(g.coins, coins)
      assert.equal(g.score, Math.floor(g.distance) + bonus)
    }

    crossBoundary()
    const {ferry, crate} = g.scenes[0]
    assert.equal(crate.x, ferry.direction)
    until(g, () => ferry.z + ferry.length < 16)
    steer(g, crate.x)
    until(g, () => crate.z < .35 * g.speed / 3.6)
    assert.ok(g.success && g.danger > 0)
    // Branch at the same crate to compare a jump, a first stumble and a catch.
    const stumble = structuredClone(g)
    stumble.danger = 0
    update(stumble, .6)
    assert.deepEqual(hits(stumble), ['hit'])
    assert.ok(stumble.danger > 19)
    const caught = structuredClone(g)
    update(caught, .6)
    assert.deepEqual(hits(caught), ['over'])
    assert.ok(caught.over && !caught.splash)
    input(g, 'jump')
    update(g, .8)
    steer(g, -crate.x)
    while (!g.over && g.zone === 'yarra' && g.zoneTime < g.zoneDuration - .2) {
      const next = g.scenes[0]?.crate
      if (next && next !== crate && next.x === g.lane) steer(g, -next.x)
      assert.ok(g.objects.every(o => o.river), 'only river props and pickups')
      if (g.zoneTime >= g.zoneDuration - 3) {
        assert.ok(!g.objects.some(o => o.type === 'water' && o.z + o.length >= 0))
      }
      update(g, 1/30)
    }
    assert.deepEqual(hits(g), [])
    crossBoundary()
    assert.notEqual(g.zone, 'yarra')
    assert.ok(g.objects.length && g.objects.every(o => !o.river))
  })
}

function rideSwitchInRun(g) {
  const scene = g.scenes[0]
  assert.equal(hint(g), '')
  boardFromStreet(g, scene.rails[0])
  rideToTicket(g)
  assert.equal(scene.landed, scene.rails.length)
  assert.ok(!scene.broken)
}

function checkExit(g, scene) {
  const coins = g.objects.filter(o => o.special === scene.kind && o.type === 'coin')
  assert.equal(coins.length, 6)
  for (const [i, coin] of coins.entries()) {
    assert.equal(coin.x, g.lane)
    assert.ok(!coin.blue && !coin.moving)
    assert.ok(Math.abs(g.distance + coin.z - scene.end - 8 - 2 * i) < 1e-6)
  }
}

test('only a clean full run reveals gold in the ticket lane or the chosen last gap', t => {
  seeded(t)
  for (const kind of ['switch', 'rush']) {
    // Isolate the same approach for each branch, with full-run rewards.
    let start
    for (let i = 0; i < 100; i++) {
      start = practice(kind, 48)
      if (kind === 'switch' || openingsIn(rushRows(start.scenes[0])[2]).length === 2) break
    }
    if (kind === 'rush') assert.equal(openingsIn(rushRows(start.scenes[0])[2]).length, 2)
    start.practice = null
    assert.equal(start.objects.some(o => o.type === 'coin'), false)
    for (const choice of kind === 'rush' ? [0, 1] : [0]) {
      const g = structuredClone(start)
      const scene = g.scenes[0]
      if (kind === 'switch') rideSwitchInRun(g)
      else for (const gate of rushRoute(scene, choice)) clearGate(g, gate)
      until(g, () => !g.special)
      checkExit(g, scene)
      until(g, () => g.distance > scene.end + 19)
      assert.equal(g.coins, 6)
      assert.equal(g.bonus, (kind === 'rush' ? 200 : 350) + 60)
    }
    // Run straight past the rails or into the first row.
    until(start, () => !start.special)
    assert.equal(start.success, false)
    assert.equal(start.objects.some(o => o.type === 'coin'), false)
    assert.equal(start.bonus, 0)
  }
})

function playRoute(speed, duration, missing) {
  const g = createGame()
  const locations = {art:['bourke'], hook:['collins', 'swanston'], rail:['stkilda'], transfer:['bourke', 'collins']}
  const route = []
  let transfers = 0
  const extras = new Set()
  let nextMega = 45
  // Keep ordinary rows, solid vehicle walls and coin schedules. Suppress
  // only the penalties for hitting a row outside the encounters under test.
  while (!g.over && g.time < duration && missing?.size !== 0) {
    for (const o of g.objects) if (!o.special && o.type !== 'coin') o.hit = true
    g.speed = speed
    update(g, .1)
    if (g.zone === 'yarra') assert.ok(g.objects.every(o => o.special === 'yarra'))
    if (!g.special) continue
    const {special, zone, visit} = g
    const scene = g.scenes[0]
    assert.ok(g.distance > 225 && visit > 0)
    assert.ok((scene.start - g.distance) / (g.speed / 3.6) >= 2.5, 'time to read the approach')
    assert.ok(!g.objects.some(o => !o.special && o.type === 'coin' && o.z > 0 &&
      o.z / (o.moving ? 1.55 : 1) <= scene.end - g.distance), 'no competing coin trail')
    if (special === 'yarra') {
      assert.equal(zone, 'yarra')
      steer(g, 0)
      until(g, () => g.ground === 3 && scene.ferry.z + scene.ferry.length <= 16)
      steer(g, -scene.ferry.direction)
    } else if (special === 'mega') {
      steer(g, 0)
      until(g, () => g.mega > 0)
      assert.ok(g.time >= nextMega, 'respect the previous lightning cooldown')
      nextMega = g.megaAt
      until(g, () => scene.gap.z < 4)
      assert.equal(hint(g), '')
      input(g, 'jump')
      until(g, () => !g.mega)
      assert.ok(g.speed >= 44 && g.speed <= 48)
      assert.ok(scene.mushroom.taken)
    } else if (special === 'switch') {
      transfers += scene.rails.length - 1
      rideSwitchInRun(g)
    } else if (special === 'rush') {
      for (const gate of rushRoute(scene)) clearGate(g, gate)
    } else if (scene.extra) {
      assert.equal(special, 'rail')
      assert.notEqual(zone, 'stkilda')
      const shuffle = Math.floor(visit / 4)
      assert.ok(!extras.has(shuffle), 'at most one bonus rail per shuffle')
      extras.add(shuffle)
    } else {
      assert.ok(locations[special].includes(zone), special + ' on ' + zone)
    }
    if (special === 'art') takeAwning(g)
    if (special === 'transfer') {
      const wall = scene.walls[0]
      steer(g, wall.x)
      until(g, () => hint(g).startsWith('Jump'))
      react(g, 'jump')
      react(g, turn(wall.x))
      until(g, () => wall.struckAt != null)
      react(g, turn(-wall.x))
      until(g, () => g.ground === 3)
    }
    if (special === 'hook') input(g, lineUpAtWorks(g))
    if (special === 'rail') {
      steer(g, scene.rail.x)
      follow(g, 'jump')
      follow(g, 'jump')
    }
    until(g, () => !g.special)
    assert.equal(g.success, true, special)
    if (special === 'switch' || special === 'rush') checkExit(g, scene)
    assert.equal(g.visit, visit)
    assert.ok(g.zoneTime < g.zoneDuration - 3, 'finish before the next street announcement')
    if (targetLane[special]) missing?.delete(special + ' ' + targetLane[special](scene))
    if (special === 'switch') missing?.delete('switch ' + scene.rails.length)
    route.push([zone, special])
  }
  assert.equal(g.practiceDone, false)
  assert.deepEqual(hits(g), [])
  const count = kind => route.filter(([, scene]) => scene === kind).length
  assert.ok(count('art') && count('hook') && count('rail'))
  const reward = {art:'mural', hook:'hook', rail:'ticket', switch:'ticket', rush:'rush', transfer:'transfer'}
  assert.deepEqual(awards(g), route.map(([, kind]) => reward[kind]).filter(Boolean))
  assert.equal(g.events.filter(e => e === 'switch').length, transfers)
  assert.equal(g.tickets, g.events.filter(e => e === 'ticket').length)
  const jumps = count('mega')
  assert.ok(speed >= 44 ? jumps >= 2 : jumps === 0)
  assert.equal(g.events.filter(e => e === 'megaReady').length, jumps)
  assert.equal(g.events.filter(e => e === 'mushroom').length, jumps)
  return {route, extras:extras.size}
}

for (const speed of [16, 32, 48]) {
  test('endless runs fit every chain length and both mirrored routes before the next street at ' + speed, t => {
    seeded(t, 7)
    // Give the scheduler several shuffles to find a long enough street.
    const missing = new Set(['switch 4', 'switch 5', 'switch 6',
      ...Object.keys(targetLane).flatMap(kind => [kind + ' -1', kind + ' 1'])])
    playRoute(speed, 2400, missing)
    assert.deepEqual(missing, new Set())
  })
}

test('fresh runs vary the route and offer rail slides outside St Kilda', t => {
  seeded(t, 42)
  const runs = Array.from({length:3}, () => playRoute(32, 180))
  assert.ok(new Set(runs.map(r => JSON.stringify(r.route))).size > 1)
  assert.ok(runs.some(r => r.extras > 0))
  const challenges = runs.flatMap(r => r.route.map(([, kind]) => kind))
  assert.ok(challenges.includes('switch') && challenges.includes('rush'))
})
