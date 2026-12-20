import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame, hint, input, update} from './game.js'
import {place, schedule} from './encounters.js'
import {paintLead} from './wall-moves.js'
import {wallPaintEnd} from './wall-scenes.js'

const turn = side => side < 0 ? 'left' : 'right'
const count = (g, event) => g.events.filter(e => e === event).length

function until(g, ready, dt = 1/60) {
  const limit = g.time + 25
  while (!ready() && !g.over && g.time < limit) update(g, dt)
  assert.ok(ready(), g.special + ' at ' + g.time.toFixed(2) + ' s, ' + g.speed + ' km/h')
}

// Isolate a regular street without forcing Practice rules or fixing the
// speed after placement. Awning and roof coins still accelerate the rider.
function street(speed) {
  return Object.assign(createGame(), {
    speed, skating: speed >= 24, zone: 'bourke', zoneDuration: Infinity,
    next: Infinity, yellowAt: Infinity, blueAt: Infinity,
    visit: 1, distance: 400, rows: 9, objects: [], scenes: []
  })
}

function approach(kind, speed) {
  const g = street(speed)
  const s = place(g, kind, 4 * speed / 3.6)
  Object.assign(s, {visit: g.visit, open: g.distance, runout: s.end + 60})
  return g
}

function lineUp(g, dt) {
  const {awning, walls: [wall]} = g.scenes[0]
  if (awning) {
    until(g, () => awning.z <= 0, dt)
    assert.equal(hint(g), '')
    assert.equal(wall.enabled, false)
  }
  input(g, turn(wall.x))
  until(g, () => wall.z <= paintLead(g,wall), dt)
}

function finish(g, bonus, success = true) {
  until(g, () => !g.scenes.length)
  assert.equal(g.success, success)
  assert.equal(g.over, false)
  assert.equal(g.danger, 0)
  assert.equal(g.bonus, bonus + 10 * g.coins)
  assert.equal(g.score, Math.floor(g.distance) + g.bonus)
  assert.equal(hint(g), '')
}

for (const fps of [30, 60, 120]) {
  test('both chase walls work across the painted window at ' + fps + ' fps', t => {
    const dt = 1 / fps
    for (const side of [-1, 1]) {
      const random = t.mock.method(Math, 'random', () => side < 0 ? .1 : .9)
      for (const kind of ['art', 'transfer']) {
        const art = kind === 'art'
        for (const speed of [24, 32, 40, 48]) {
          const ready = approach(kind, speed)
          lineUp(ready, dt)
          assert.equal(hint(ready), 'Jump + ' + turn(side))
          if (art) {
            assert.equal(ready.success, true)
            assert.equal(ready.coins, 11)
            assert.equal(ready.bonus, 360)
          }
          for (const fraction of [0, .5, 1]) {
            const g = structuredClone(ready)
            const [wall] = g.scenes[0].walls
            const lead = paintLead(g,wall)
            const exit = wallPaintEnd(g,wall) - wall.length
            assert.ok((lead-exit) * 3.6/g.speed >= .49)
            until(g, () => wall.z <= lead + fraction * (exit-lead), dt)
            input(g, 'jump')
            if (fraction) update(g, Math.round(fps * (art ? .6 : .35)) * dt)
            if (art) assert.equal(hint(g), 'Steer ' + turn(side))
            input(g, turn(side))
            until(g, () => wall.struckAt != null, dt)
            assert.ok(wall.struckZ >= 0 && wall.struckZ <= wall.length)
            if (art) {
              assert.equal(hint(g), '')
              assert.equal(g.reward, 'Dingo Smash +150')
            } else {
              assert.equal(hint(g), 'Steer ' + turn(-side))
              update(g, .35)
              input(g, turn(-side))
            }
            until(g, () => !g.jumped, dt)
            assert.equal(g.ground, 3)
            assert.equal(g.lane, art ? side : 0)
            finish(g, art ? 400 : 250)
            assert.equal(count(g, 'wall'), 1)
            assert.equal(count(g, art ? 'smash' : 'transfer'), 1)
            if (art) assert.equal(count(g, 'mural'), 1)
            else if (fraction < 1) assert.equal(g.coins, 7)
          }
        }
      }
      random.mock.restore()
    }
  })
}

test('the relay keeps its step award with or without skates or a second jump', () => {
  for (const speed of [16, 22, 48]) {
    const ready = approach('art', speed)
    assert.equal(ready.skating, speed === 48)
    lineUp(ready, 1/60)
    assert.equal(ready.coins, 11)
    assert.equal(ready.skating, speed !== 16)
    for (const route of ['ride', 'jump', 'kick']) {
      const g = structuredClone(ready)
      if (speed === 16) assert.equal(hint(g), '')
      if (route !== 'ride') input(g, 'jump')
      if (route === 'kick') input(g, turn(g.lane))
      const kick = speed !== 16 && route === 'kick'
      finish(g, kick ? 400 : 250)
      assert.equal(count(g, 'mural'), 1)
      assert.equal(count(g, 'smash'), Number(kick))
      assert.equal(count(g, 'wall'), Number(kick))
    }
  }
})

test('the chase requires a roof step even when jumping across lands on the awning', () => {
  for (const below of [false, true]) {
    const g = approach('art', 32)
    const {awning, walls: [wall]} = g.scenes[0]
    if (!below) {
      until(g, () => awning.z <= 0)
      input(g, 'jump')
    }
    input(g, turn(wall.x))
    until(g, () => wall.z <= paintLead(g,wall))
    assert.equal(g.ground, below ? 0 : 3)
    assert.equal(hint(g), '')
    assert.equal(wall.enabled, false)
    input(g, 'jump')
    input(g, turn(wall.x))
    finish(g, 0, false)
    assert.equal(count(g, 'wall'), 0)
  }
})

test('either outer lane bypasses the transfer safely and the tram sides stay solid', () => {
  for (const speed of [24, 48]) {
    const ready = approach('transfer', speed)
    for (const side of [-1, 1]) {
      const g = structuredClone(ready)
      input(g, turn(side))
      until(g, () => g.scenes[0].tram.z <= 0)
      const late = structuredClone(g)
      finish(g, 0, false)
      for (let i=0; i<3; i++) {
        input(late, turn(-side))
        update(late, .2)
        assert.equal(late.x, side)
      }
      assert.equal(count(late, 'hit'), 1)
      assert.equal(late.bonus, 0)
    }
  }
})

test('transfer timing follows a change of speed during the approach', () => {
  for (const [start, speed] of [[48, 34], [24, 32], [32, 16]]) {
    const g = approach('transfer', start)
    update(g, .3)
    g.speed = speed
    lineUp(g, 1/30)
    const {walls: [wall]} = g.scenes[0]
    input(g, 'jump')
    input(g, turn(wall.x))
    if (speed >= 24) {
      until(g, () => wall.struckAt != null)
      input(g, turn(-wall.x))
    }
    finish(g, speed >= 24 ? 250 : 0, speed >= 24)
  }
})

test('a transfer preserves the extra grind and respects street and skate limits', () => {
  for (const zone of ['bourke', 'collins']) {
    const g = Object.assign(street(32), {
      zone, booked: 1, lastChallenge: 'switch', extraAt: 15, zoneTime: 13, zoneDuration: 48
    })
    const first = schedule(g, 40)
    assert.equal(g.scenes[0].kind, 'transfer')
    assert.ok(first > 40)
    schedule(g, first)
    assert.equal(g.scenes[1].kind, 'rail')
    assert.equal(g.scenes[1].extra, true)
    assert.ok(g.scenes[1].open >= g.scenes[0].runout)
  }
  for (const [speed, zoneTime] of [[16, 10], [32, 25]]) {
    const g = Object.assign(street(speed), {booked: 1, zoneTime, zoneDuration: 36})
    schedule(g, 40)
    assert.ok(!g.scenes.some(s => s.kind === 'transfer'))
  }
})
