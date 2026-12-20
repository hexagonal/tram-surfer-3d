import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame, input, update} from './game.js'
import {beginRiver} from './river.js'

const turn = x => x < 0 ? 'left' : 'right'
const hits = g => g.events.filter(e => ['hit', 'over', 'splash'].includes(e))

function river(speed) {
  const g = createGame()
  g.speed = speed
  g.zone = 'yarra'
  beginRiver(g)
  return g
}

function until(g, condition) {
  while (!condition() && !g.over && g.zoneTime < 24.9) update(g, 1/30)
  assert.ok(condition(), 'failed to reach target at ' + g.time.toFixed(2) + 's')
}

for (const speed of [16, 24, 48]) {
  test('both Yarra gangways, the roof transfer and the open pontoon at ' + speed, t => {
    for (const side of [-1, 1]) {
      const random = t.mock.method(Math, 'random', () => side < 0 ? .25 : .75)
      const start = river(speed)
      random.mock.restore()
      const {ramp, second} = start.scenes[0]
      assert.equal(second.ferry.x, side)
      assert.equal(second.ramp.x, side)
      assert.ok(second.ramp.z > ramp.z + ramp.length)
      assert.equal(second.ramp.z + second.ramp.length, second.ferry.z)
      assert.deepEqual(start.objects.filter(o => o.x === -side).map(o => o.type), Array(5).fill('coin'))

      for (const [route, gold, blue] of [
        ['timber', 5, 0], ['middle', 15, 0], ['later', 0, 6], ['transfer', 10, 6]
      ]) {
        const g = structuredClone(start)
        const scene = g.scenes[0]
        if (route === 'timber') input(g, turn(-side))
        else if (route === 'later') {
          input(g, turn(side))
          until(g, () => scene.ramp.z + scene.ramp.length < 0)
          assert.equal(g.y, 0)
          assert.ok(scene.second.ramp.z > 0)
        } else {
          until(g, () => g.coins === 10)
          update(g, 7/30) // React to the end of the gold trail.
          input(g, turn(blue ? side : -side))
        }
        if (blue) {
          until(g, () => g.events.includes('blue'))
          assert.equal(g.x, side)
          assert.equal(g.ground, 3)
        }
        until(g, () => !g.special)
        assert.ok(scene.crate.z > 0)
        assert.equal(g.y, 0)
        assert.equal(g.success, route !== 'timber')
        assert.equal(g.coins, gold + blue)
        assert.equal(g.bonus, gold * 10 + blue * 20)
        assert.deepEqual(hits(g), [])
      }
    }
  })
}

test('a fast crossing fits a second ferry pair before the street blend', () => {
  const g = river(48)
  const first = g.scenes[0]
  input(g, turn(-first.ferry.direction))
  until(g, () => !g.special)
  until(g, () => g.special === 'yarra')
  const {ramp, second} = g.scenes[0]
  assert.equal(second.ferry.x, -first.second.ferry.x)
  assert.ok(second.ramp.z - ramp.z > 15)
  input(g, turn(-g.lane))
  until(g, () => g.coins === 15)
  update(g, 7/30)
  input(g, turn(second.ferry.x))
  until(g, () => !g.special)
  assert.equal(g.events.filter(e => e === 'blue').length, 6)
  assert.ok(g.zoneTime < 22 && g.success)
  assert.deepEqual(hits(g), [])
})

test('two passing hulls leave a safe lane after a side impact', () => {
  const g = river(24)
  const {ferry, second} = g.scenes[0]
  input(g, turn(-ferry.direction))
  until(g, () => second.ferry.z <= 0)
  for (let i = 0; i < 3; i++) {
    input(g, turn(ferry.direction))
    update(g, .2)
    assert.ok(ferry.z + ferry.length > 0)
    assert.equal(g.x, -ferry.direction)
    assert.equal(g.lane, -ferry.direction)
  }
  assert.deepEqual(hits(g), ['hit'])
})

test('Yarra practice keeps one gangway and both pontoon exits', () => {
  const g = createGame('yarra')
  assert.equal(g.objects.filter(o => o.type === 'ferry').length, 1)
  assert.equal(g.objects.filter(o => o.type === 'ramp').length, 1)
  assert.ok(g.objects.every(o => !o.blue))
})
