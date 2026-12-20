import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame, hint, input, update} from './game.js'
import {wallLead} from './wall-moves.js'
import {wallPaintEnd} from './wall-scenes.js'

const bonuses = {smash: 400, wallrail: 200, escape: 150, transfer: 250, double: 350, laneway: 400}
const turn = x => x < 0 ? 'left' : 'right'
const count = (g, event) => g.events.filter(e => e === event).length

function until(g, ready, dt = 1/60) {
  while (!ready() && !g.practiceDone && !g.over && g.time < 30) update(g, dt)
  assert.ok(ready(), g.practice + ' at ' + g.time.toFixed(2) + ' s')
}

function finish(g, success = false, points = 0, hits = 0) {
  until(g, () => g.practiceDone)
  assert.equal(g.over, false)
  assert.equal(g.success, success)
  assert.equal(count(g, 'hit'), hits)
  const yellow = count(g, 'coin'), blue = count(g, 'blue')
  assert.equal(g.coins, yellow + blue)
  assert.equal(g.score, Math.floor(g.distance) + 10 * yellow + 20 * blue + points)
  assert.equal(count(g, g.practice), Number(success))
  assert.equal(hint(g), '')
}

function swipe(g, action, fps, delay) {
  for (let i = 0; i < Math.round(fps * delay); i++) update(g, 1/fps)
  input(g, action)
}

// Follow only the visible prompts. Allow a separate reaction time for
// every gesture, including the outward swipe after the upward one.
function follow(g, fps, delay) {
  const dt = 1/fps
  while (!g.practiceDone) {
    until(g, () => /left|right/i.test(hint(g)) || g.practiceDone, dt)
    if (g.practiceDone) return
    const cue = hint(g)
    if (/jump/i.test(cue)) swipe(g, 'jump', fps, delay)
    swipe(g, /left/i.test(cue) ? 'left' : 'right', fps, delay)
    update(g, dt)
  }
}

for (const [kind, points] of Object.entries(bonuses)) {
  test(kind + ' works on either side with separate jump and steering swipes', t => {
    for (const side of [-1, 1]) {
      const random = t.mock.method(Math, 'random', () => side < 0 ? .1 : .9)
      for (const fps of [30, 60, 120]) {
        for (const delay of [.233, .35]) {
          const g = createGame(kind)
          const {walls} = g.scenes[0]
          assert.equal(g.speed, 24)
          assert.equal(g.skating, true)
          assert.equal(walls[0].x, side)
          const n = kind === 'laneway' ? 3 : kind === 'double' ? 2 : 1
          assert.equal(walls.length, n)
          follow(g, fps, delay)
          finish(g, true, points)
          assert.equal(count(g, 'jump'), n)
          assert.equal(count(g, 'wall'), n)
          if (kind === 'wallrail') assert.equal(count(g, 'blue'), 5)
          if (kind === 'transfer') assert.equal(g.coins, 7)
          for (const [i, wall] of walls.entries()) {
            assert.equal(wall.x, i % 2 ? -side : side)
            assert.ok(wall.struckZ >= 0 && wall.struckZ <= wall.length)
            assert.ok(wall.struckY > wall.base)
          }
        }
      }
      random.mock.restore()
    }
  })
}

function lineUp(kind, lead = 0) {
  const g = createGame(kind)
  const [wall] = g.scenes[0].walls
  input(g, turn(wall.x))
  until(g, () => wall.z <= lead)
  return g
}

function kick(g, wall = g.scenes[0].walls[0]) {
  input(g, 'jump')
  update(g, .233)
  input(g, turn(wall.x))
  until(g, () => wall.struckAt != null)
}

for (const fps of [30, 60, 120]) {
  test('the start, middle and end of the painted takeoff work at ' + fps + ' fps', () => {
    const dt = 1/fps
    for (const kind of ['smash', 'escape', 'wallrail', 'transfer']) {
      for (const fraction of [0, .5, 1]) {
        const g = createGame(kind)
        const {walls: [wall], awning} = g.scenes[0]
        if (awning) until(g, () => awning.z <= 0, dt)
        input(g, turn(wall.x))
        until(g, () => wall.z <= wallLead, dt)
        const exit = wallPaintEnd(g) - wall.length
        assert.ok(exit < wallLead)
        until(g, () => wall.z <= wallLead + (exit - wallLead) * fraction, dt)
        input(g, 'jump')
        // Jump and steer together at the first edge. Test a second
        // swipe on the way down for Dingo Smash, even at the far edge.
        const delay = kind === 'smash' ? .6 : .35
        swipe(g, turn(wall.x), fps, fraction ? delay : 0)
        until(g, () => wall.struckAt != null, dt)
        if (kind === 'wallrail' || kind === 'transfer') {
          input(g, turn(-wall.x))
          until(g, () => !g.jumped, dt)
          assert.equal(g.x, 0)
          if (kind === 'wallrail') assert.ok(g.sliding)
          else assert.equal(g.ground, 3)
        }
        finish(g, true, bonuses[kind])
      }
    }
  })
}

test('an outward press just before takeoff works, but each panel only responds once', () => {
  const g = lineUp('escape')
  const [wall] = g.scenes[0].walls
  input(g, turn(wall.x))
  update(g, .1)
  input(g, 'jump')
  until(g, () => wall.struckAt != null)
  assert.ok(g.x * wall.x > 1)
  const first = wall.struckAt
  for (let i = 0; i < 10; i++) {
    input(g, 'jump')
    input(g, turn(wall.x))
    update(g, .05)
  }
  finish(g, true, bonuses.escape)
  assert.equal(g.x, wall.x)
  assert.equal(wall.struckAt, first)
  assert.equal(count(g, 'wall'), 1)
  assert.equal(count(g, 'jump'), 1)
})

test('a jump and an outward swipe must meet at a marked wall', () => {
  for (const miss of ['early', 'late', 'flat', 'jump only', 'expired', 'roll', 'inward']) {
    const g = lineUp('wallrail', miss === 'early' ? 7 : wallLead)
    const [wall] = g.scenes[0].walls
    if (miss === 'late') until(g, () => wall.z + wall.length < 0)
    if (miss !== 'flat') input(g, 'jump')
    update(g, miss === 'expired' ? .6 : .2)
    if (miss === 'roll') input(g, 'roll')
    if (miss !== 'jump only') input(g, turn(miss === 'inward' ? -wall.x : wall.x))
    finish(g)
    assert.equal(count(g, 'wall'), 0, miss)
  }
})

test('Dingo Smash accepts an early step or a jump across onto either awning', t => {
  for (const side of [-1, 1]) {
    const random = t.mock.method(Math, 'random', () => side < 0 ? .1 : .9)
    for (const route of ['early step', 'jump']) {
      const g = createGame('smash')
      const {awning, walls: [wall]} = g.scenes[0]
      assert.equal(awning.x, side)
      until(g, () => awning.z <= (route === 'jump' ? 0 : .6))
      assert.equal(g.ground, 3)
      if (route === 'jump') {
        input(g, 'jump')
        swipe(g, turn(side), 60, .233)
        update(g, .2)
        assert.ok(g.y > 3)
        assert.equal(count(g, 'mural'), 0)
      } else {
        assert.ok(awning.z > 0)
        input(g, turn(side))
      }
      until(g, () => g.x === side && g.y === 3 && !g.jumped)
      assert.equal(count(g, 'mural'), 1)
      until(g, () => wall.z <= (wallLead + wallPaintEnd(g) - wall.length) / 2)
      assert.match(hint(g), /jump/i)
      input(g, 'jump')
      update(g, .6)
      assert.ok(g.y > 3 && g.vy < 0)
      assert.equal(hint(g), 'Steer ' + turn(side))
      input(g, turn(side))
      finish(g, true, bonuses.smash)
      assert.equal(count(g, 'wall'), 1)
      assert.equal(count(g, 'mural'), 1)
    }
    random.mock.restore()
  }
})

test('jumping alone on the prints or from underneath cannot trigger Dingo Smash', () => {
  const g = createGame('smash')
  const {awning} = g.scenes[0]
  until(g, () => awning.z <= 0)
  assert.equal(g.ground, 3)
  input(g, turn(awning.x))
  until(g, () => awning.complete)
  assert.equal(g.success, false)
  const jumpOnly = structuredClone(g)
  until(jumpOnly, () => jumpOnly.scenes[0].walls[0].z <= wallLead)
  input(jumpOnly, 'jump')
  finish(jumpOnly, false, 250)
  assert.equal(count(jumpOnly, 'wall'), 0)
  finish(g, false, 250)
  assert.equal(count(g, 'mural'), 1)
  assert.ok(g.coins > 0)

  const underneath = lineUp('smash')
  input(underneath, 'jump')
  update(underneath, .2)
  input(underneath, turn(underneath.lane))
  finish(underneath)
  assert.equal(underneath.coins, 0)
  assert.equal(count(underneath, 'wall'), 0)
})

test('jumping across still misses the step bonus in the classic Art Tram Relay', () => {
  const g = createGame('art')
  const {awning} = g.scenes[0]
  until(g, () => awning.z <= 0)
  input(g, 'jump')
  swipe(g, turn(awning.x), 60, .233)
  until(g, () => !g.jumped)
  assert.equal(g.x, awning.x)
  assert.equal(g.ground, 3)
  finish(g)
  assert.equal(count(g, 'mural'), 0)
})

test('landing on the road before a fresh jump onto the rail misses the wall transfer', () => {
  const street = createGame('wallrail')
  finish(street)
  assert.equal(street.coins, 0)

  const g = lineUp('wallrail')
  kick(g)
  until(g, () => !g.jumped)
  assert.equal(g.ground, 0)
  input(g, turn(-g.lane))
  update(g, .233)
  input(g, 'jump')
  until(g, () => g.sliding)
  finish(g)
  assert.equal(g.tickets, 0)
  assert.ok(count(g, 'blue') > 0)
})

test('Wall Escape requires the wall and the full barrier lane, with one penalty for a miss', () => {
  finish(createGame('escape'))
  const detour = lineUp('escape')
  kick(detour)
  input(detour, turn(-detour.lane))
  finish(detour)
  assert.equal(detour.lane, 0)

  const miss = lineUp('escape')
  assert.equal(miss.scenes[0].works.length, 3)
  input(miss, 'jump')
  finish(miss, false, 0, 1)
  assert.ok(miss.danger > 0)
})

test('the centre tram stays solid, and a kick without steering rebounds safely beside it', () => {
  for (const kind of ['transfer', 'double']) {
    const g = lineUp(kind)
    const {tram} = g.scenes[0]
    kick(g)
    until(g, () => !g.jumped)
    assert.equal(g.ground, 0)
    assert.ok(tram.z < 0 && tram.z + tram.length > 0)
    const side = g.lane
    const late = structuredClone(g)
    finish(g)
    assert.equal(g.coins, 0)
    for (let attempt = 0; attempt < 3; attempt++) {
      input(late, turn(-side))
      update(late, .233)
      assert.equal(late.x, side)
    }
    finish(late, false, 0, 1)
    assert.equal(late.coins, 0)
  }
})

test('Double Trouble needs the second kick even after a clean landing and awning step', () => {
  const g = lineUp('double')
  const {awning} = g.scenes[0]
  kick(g)
  input(g, turn(-g.lane))
  until(g, () => awning.z <= 0)
  assert.equal(g.ground, 3)
  assert.equal(g.x, 0)
  input(g, turn(awning.x))
  until(g, () => awning.complete)
  finish(g)
  assert.equal(count(g, 'wall'), 1)
  assert.equal(count(g, 'mural'), 0)
})

test('skipping any Laneway panel still allows the remaining kicks but misses the chain', () => {
  for (const skipped of [0, 1, 2]) {
    const g = createGame('laneway')
    for (const [i, wall] of g.scenes[0].walls.entries()) {
      if (i === skipped) continue
      const steps = Math.abs(g.lane - wall.x)
      for (let j = 0; j < steps; j++) {
        input(g, turn(wall.x))
        update(g, .233)
      }
      until(g, () => wall.z <= 0)
      kick(g, wall)
      until(g, () => !g.jumped)
    }
    finish(g)
    assert.equal(count(g, 'wall'), 2)
  }
})

test('normal runs and classic drills ignore steering beyond the outer lane during a jump', () => {
  for (const kind of [null, 'art', 'rail', 'hook', 'switch', 'rush', 'mega', 'yarra']) {
    const g = createGame(kind)
    input(g, 'right')
    update(g, .3)
    input(g, 'jump')
    update(g, .2)
    input(g, 'right')
    update(g, .7)
    assert.equal(g.x, 1)
    assert.equal(g.y, 0)
    assert.equal(count(g, 'jump'), 1)
    assert.equal(count(g, 'wall'), 0)
  }
})
