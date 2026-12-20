import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame, update, input, hint} from './game.js'
import {trampolineZone} from './jump-zones.js'

function clearRoad(speed = 16) {
  return Object.assign(createGame(), {
    speed, objects: [], next: Infinity, yellowAt: Infinity, blueAt: Infinity
  })
}

function runUntil(g, distance) {
  while (!g.over && g.distance < distance) update(g, 1/60)
  assert.equal(g.over, false)
}

const turn = direction => direction < 0 ? 'left' : 'right'

function bothOpenings(t) {
  let seed = 42
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647)
  const openings = new Map()
  for (let i = 0; i < 30 && openings.size < 2; i++) {
    const g = createGame()
    openings.set(g.opening, g)
  }
  assert.deepEqual(new Set(openings.keys()), new Set([-1, 1]))
  return openings.values()
}

function padApproach() {
  const g = createGame()
  const pad = g.objects.find(o => o.type === 'bounce')
  const tram = g.objects.filter(o => o.type === 'tram')[1]
  const roof = g.objects.filter(o => o.type === 'coin' && o.moving && o.z > tram.z)
  g.objects = [pad, tram, ...roof]
  g.next = g.yellowAt = g.blueAt = Infinity
  g.x = g.lane = pad.x
  return {g, pad, tram, roof}
}

for (const fps of [30, 60, 120]) {
  test('both ends and the centre of the trampoline markings reach the roof at ' + fps + ' fps', () => {
    for (const speed of [11.2, 16, 24, 32, 48]) {
      for (const mark of ['entry', 'centre', 'exit']) {
        const {g, pad} = padApproach()
        const zone = trampolineZone(speed, pad.length)
        assert.ok(zone.entry > zone.centre && zone.centre > zone.exit && zone.exit > 0)
        // Approach at a fixed pace so even a stumble speed can be tested
        // at the exact painted position before automatic recovery kicks in.
        update(g, (pad.z - zone[mark]) / (g.speed / 3.6))
        assert.ok(Math.abs(pad.z - zone[mark]) < 1e-6)
        g.speed = speed
        g.lastCoin = g.time
        if (mark === 'centre') assert.match(hint(g), /^↑/)
        input(g, 'jump')
        for (let i = 0; i < 5 * fps && g.ground !== 3 && !g.over; i++) update(g, 1 / fps)
        assert.equal(g.events.filter(e => e === 'bounce').length, 1, speed + ' ' + mark)
        assert.equal(g.ground, 3)
        assert.equal(g.danger, 0)
      }
    }
  })
}

for (const speed of [16, 48]) {
  test('both opening routes guide all three boardings, roll and jump at ' + speed, t => {
    for (const g of bothOpenings(t)) playOpening(g)
  })

  function playOpening(g) {
    const side = g.opening
    g.speed = speed
    const controls = {'←':'left', '→':'right', '↑':'jump', '↓':'roll'}
    const actions = []
    const fleet = new Set()
    while (!g.over && g.distance < 225) {
      for (const o of g.objects) {
        if (o.type === 'tram' && o.z <= 0) fleet.add(o)
      }
      const cue = hint(g)
      if (cue) {
        if (cue.endsWith('Take the ramp')) {
          assert.ok(g.objects.every(o => o.encounter !== 2 || o.type !== 'tram' || o.z + o.length < 0))
          // A later Art Tram Relay can already have coins on its stationary awning.
          assert.ok(!g.objects.some(o => o.type === 'coin' && !o.moving && !o.awning && o.z >= 0),
            'no street coins lead away from the first direct ramp')
        }
        const action = controls[cue[0]]
        actions.push(action)
        update(g, .23)
        input(g, action)
      }
      update(g, 1/30)
    }
    const out = turn(side), back = turn(-side)
    assert.deepEqual(actions, [out, back, back, 'jump', out, 'roll', out, back, 'jump'])
    assert.deepEqual([...fleet].map(o => [o.encounter, o.model, o.x]).sort(), [
      [0, 'W', side], [1, 'Z', -side], [2, 'B2', -side], [2, 'CITY', side],
      [3, 'ART', side], [4, 'E2', -side], [4, 'Z', side]
    ].sort())
    assert.ok(g.time < 60)
    assert.equal(g.danger, 0)
    assert.equal(g.over, false)
    assert.equal(g.events.filter(e => e === 'bounce').length, 1)
    assert.equal(g.events.filter(e => e === 'bell').length, 7)
    assert.equal(g.events.filter(e => e === 'skate').length, 1)
    assert.equal(g.skating, true)
    assert.ok(g.coins >= 38)
    assert.equal(hint(g), '')
  }

  test('moving ramp reaches the roof without a jump and descends safely at ' + speed, () => {
    const g = clearRoad(speed)
    g.rows = 2
    g.next = 18
    g.x = g.lane = g.opening
    update(g, 1/60)
    const row = g.objects.filter(o => o.encounter === 3)
    const ramp = row.find(o => o.type === 'ramp')
    const tram = row.find(o => o.type === 'tram')
    const roof = row.filter(o => o.type === 'coin')
    assert.ok(ramp.moving)
    assert.equal(ramp.x, tram.x)
    assert.equal(ramp.length, 11)
    assert.equal(tram.gangway, ramp.length)
    assert.ok(roof.length >= 10 && roof.length <= 16)
    assert.ok(roof.every(o => o.moving && o.x === tram.x && o.y === 3.96))
    let climbed = false
    const end = 18 + (ramp.length + tram.length) / 1.55
    while (!g.over && g.distance < end + 9) {
      update(g, 1/60)
      if (ramp.z <= 0 && tram.z > 0) {
        climbed = true
        assert.ok(Math.abs(ramp.z + ramp.length - tram.z) < 1e-8)
        assert.ok(Math.abs(g.y + 3 * ramp.z / ramp.length) < 1e-8)
      }
      if (tram.z <= 0 && tram.z + tram.length >= 0) assert.equal(g.y, 3)
    }
    assert.ok(climbed)
    assert.equal(g.over, false)
    assert.equal(g.danger, 0)
    assert.equal(g.y, 0)
    assert.equal(g.coins, roof.length)
    assert.ok(roof.every(o => o.taken))
  })

  test('stepping into the moving ramp wall causes one stumble at ' + speed, () => {
    const g = clearRoad(speed)
    g.rows = 2
    g.next = 18
    runUntil(g, 20)
    assert.equal(hint(g), '')
    input(g, turn(g.opening))
    runUntil(g, 44)
    assert.ok(g.danger > 0)
    assert.equal(g.lane, 0)
    assert.equal(g.coins, 0)
    assert.equal(g.events.filter(e => e === 'hit').length, 1)
  })

  test('opening transfer collects the full roof at ' + speed, () => {
    const g = createGame()
    g.speed = speed
    const tram = g.objects.find(o => o.type === 'tram')
    assert.equal(tram.model, 'W')
    assert.equal(tram.x, g.opening)
    const roof = g.objects.filter(o => o.type === 'coin' && o.moving && o.z < tram.z + tram.length)
    assert.ok(roof.length >= 10 && roof.length <= 16)
    runUntil(g, 33)
    assert.equal(g.y, 3)
    assert.equal(g.coins, 6)
    input(g, turn(g.opening))
    runUntil(g, 33 + (tram.length - 1) / 1.55)
    assert.equal(g.y, 3)
    assert.equal(g.danger, 0)
    assert.ok(roof.every(o => o.taken))
    assert.ok(g.speed <= 48)
  })

  for (const landing of ['early', 'late', 'no jump', 'too soon']) {
    test('trampoline at ' + speed + ' with ' + landing + ' approach', () => {
      const {g, pad, tram, roof} = padApproach()
      assert.equal(tram.model, 'Z')
      assert.equal(pad.x, -g.opening)
      assert.equal(tram.x, pad.x)
      runUntil(g, pad.z - 16)
      g.speed = speed
      g.lastCoin = g.time
      const end = g.distance + (tram.z + tram.length - 1) / 1.55
      const offset = landing === 'too soon' ? -3 : landing === 'early' ? 0 : 3
      runUntil(g, g.distance + pad.z + offset - .7 * speed / 3.6)
      if (landing !== 'no jump') input(g, 'jump')
      let peak = 0
      while (g.distance < end && !g.over) {
        update(g, 1/60)
        peak = Math.max(peak, g.y)
      }
      const success = landing === 'early' || landing === 'late'
      assert.equal(g.events.includes('bounce'), success)
      assert.equal(g.events.includes('hit'), !success)
      assert.equal(peak > 5, success)
      assert.equal(g.coins, success ? roof.length : 0)
      assert.equal(g.y, success ? 3 : 0)
    })
  }
}

test('missing the pad and the roll triggers one catch, then retry starts clean', () => {
  const g = createGame()
  runUntil(g, 55)
  input(g, turn(-g.opening))
  runUntil(g, 94)
  assert.ok(g.danger > 0)
  update(g, 10)
  assert.equal(g.over, true)
  assert.deepEqual(g.events.filter(e => e === 'over' || e === 'hit'), ['hit', 'over'])
  assert.equal(hint(g), '')
  const fresh = createGame()
  assert.equal(fresh.danger, 0)
  assert.equal(fresh.over, false)
  assert.equal(fresh.speed, 16)
  assert.equal(fresh.skating, false)
  assert.equal(fresh.skateTime, 0)
  assert.equal(fresh.score, 0)
  assert.equal(fresh.objects.filter(o => o.type === 'coin' && !o.moving).length, 6)
  assert.deepEqual(fresh.events, [])
})

test('tram and attached roof coins approach faster than stationary scenery', () => {
  const g = createGame()
  const tram = g.objects.find(o => o.type === 'tram')
  const coin = g.objects.find(o => o.type === 'coin' && o.moving)
  const initial = tram.z
  const offset = coin.z - tram.z
  update(g, 1)
  assert.ok(Math.abs(initial - tram.z - g.distance * 1.55) < 1e-8)
  assert.ok(Math.abs(coin.z - tram.z - offset) < 1e-8)
})

test('yellow and blue rewards, speed cap and decay', () => {
  const g = clearRoad(47.5)
  g.objects.push({type:'coin', x:0, y:.96, z:.4, length:0})
  update(g, .04)
  assert.equal(g.speed, 47.75)
  g.objects.push({type:'coin', x:0, y:.96, z:.4, length:0, blue:true})
  update(g, .04)
  assert.equal(g.speed, 48)
  assert.equal(g.score, Math.floor(g.distance) + 30)
  assert.deepEqual(g.events, ['coin', 'skate', 'blue'])
  update(g, 7.9)
  assert.equal(g.speed, 48)
  update(g, 1.1)
  assert.ok(Math.abs(g.speed - 47.8) < .01)
})

test('skates deploy at 24, stay out at 22 and retract below it', () => {
  const g = clearRoad(23.75)
  update(g, .1)
  assert.equal(g.skating, false)
  g.objects.push({type:'coin', x:0, y:.96, z:.4, length:0})
  update(g, 1/60)
  assert.equal(g.speed, 24)
  assert.equal(g.skating, true)
  assert.equal(g.skateTime, 0)
  g.speed = 22
  update(g, .5)
  assert.ok(Math.abs(g.skateTime - .5) < 1e-8)
  assert.deepEqual(g.events, ['coin', 'skate'])
  g.speed = 21.99
  update(g, .1)
  assert.equal(g.skating, false)
  assert.equal(g.skateTime, 0)
  g.speed = 23.5
  update(g, .1)
  assert.equal(g.skating, false)
  g.objects.push({type:'coin', x:0, y:.96, z:.4, length:0, blue:true})
  update(g, .1)
  assert.deepEqual(g.events, ['coin', 'skate', 'blue', 'skate'])
})

test('a high-speed stumble retracts the skates for two seconds, including through a pickup', () => {
  const g = clearRoad(48)
  update(g, .2)
  assert.equal(g.skating, true)
  g.objects.push({type:'sign', x:0, z:0, length:.6})
  update(g, 1/60)
  assert.equal(g.skating, false)
  assert.equal(g.skateTime, 0)
  assert.equal(g.speed, 48 * .7)
  g.objects.push({type:'coin', x:0, y:.96, z:1, length:0})
  update(g, 1.99)
  assert.equal(g.skating, false)
  assert.deepEqual(g.events, ['skate', 'hit', 'coin'])
  update(g, .01)
  assert.equal(g.skating, true)
  assert.equal(g.skateTime, 0)
  g.objects.push({type:'barrier', x:0, z:0, length:.6})
  update(g, 1/60)
  assert.equal(g.over, true)
  assert.equal(g.skating, false)
  assert.equal(g.skateTime, 0)
  assert.deepEqual(g.events, ['skate', 'hit', 'coin', 'skate', 'over'])
})

test('running and skating have identical steering, jump, roll and collision limits', () => {
  const running = clearRoad(23)
  const skating = clearRoad(23)
  skating.skating = true
  for (const g of [running, skating]) {
    g.objects.push({type:'barrier', x:1, z:2, length:.6}, {type:'sign', x:1, z:9, length:.6})
    input(g, 'jump')
    input(g, 'right')
  }
  for (let i = 0; i < 110; i++) {
    for (const g of [running, skating]) {
      if (i === 65) input(g, 'roll')
      update(g, 1/60)
    }
    for (const key of ['x', 'y', 'vy', 'roll', 'distance', 'score']) {
      assert.equal(skating[key], running[key])
    }
  }
  assert.equal(running.skating, false)
  assert.equal(skating.skating, true)
  assert.equal(running.danger, 0)
  assert.equal(skating.danger, 0)
})

test('jump clears a barrier and roll clears a sign', () => {
  const g = clearRoad()
  g.objects.push({type:'barrier', x:0, z:1.5, length:.6}, {type:'sign', x:0, z:6, length:.6})
  input(g, 'jump')
  update(g, 1)
  input(g, 'roll')
  update(g, 1)
  assert.equal(g.danger, 0)
  assert.equal(g.over, false)
})

test('one mistake per obstacle, recovery after 20 seconds, then fatal repeat', () => {
  const g = clearRoad(32)
  function mistake() {
    g.objects.push({type:'barrier', x:0, z:0, length:.6})
    update(g, .25)
  }
  mistake()
  assert.ok(g.speed < 32)
  assert.ok(g.danger > 19)
  assert.equal(g.over, false)
  update(g, 20)
  assert.equal(g.danger, 0)
  mistake()
  mistake()
  assert.equal(g.over, true)
  assert.deepEqual(g.events, ['hit', 'hit', 'over'])
  const distance = g.distance
  update(g, 2)
  assert.equal(g.distance, distance)
})

test('road trails remain single file with separate blue and yellow schedules', t => {
  t.mock.method(Math, 'random', () => .5)
  const g = clearRoad()
  g.zoneDuration = Infinity // Both road schedules pause for the Yarra.
  g.yellowAt = 6
  g.blueAt = 50
  const last = [0, 0]
  const counts = [0, 0]
  while (g.time < 200) {
    const before = new Set(g.objects)
    update(g, .1)
    for (const blue of [false, true]) {
      const line = g.objects.filter(o => !before.has(o) && o.blue === blue)
      if (!line.length) continue
      const i = Number(blue)
      assert.equal(new Set(line.map(o => o.x)).size, 1)
      assert.ok(line.length >= (blue ? 3 : 4) && line.length <= (blue ? 5 : 7))
      const interval = g.time - last[i]
      assert.ok(interval >= (blue ? 45 : 5) && interval <= (blue ? 75 : 9))
      last[i] = g.time
      counts[i]++
    }
  }
  assert.ok(counts[0] >= 22 && counts[1] >= 3)
})

test('even at starting speed a hit slows the runner for three seconds', () => {
  const g = clearRoad()
  g.objects.push({type:'sign', x:0, z:0, length:.6})
  update(g, .1)
  assert.ok(g.speed < 12)
  update(g, 3)
  assert.equal(g.speed, 16)
  assert.ok(g.danger > 16)
})

test('the Yarra follows each four-street shuffle without changing the last-two-streets rule', () => {
  const g = clearRoad()
  const history = []
  assert.equal(g.zone, 'swanston')
  assert.equal(g.zoneDuration, 25)
  assert.equal(g.lastZone, null)
  for (let i = 0; i < 40; i++) {
    if (i % 5 === 4) {
      assert.equal(g.zone, 'yarra')
      assert.equal(g.zoneDuration, 25)
      if (g.lane === 0) input(g, turn(-g.scenes[0].ferry.direction))
    } else {
      history.push(g.zone)
      if (i % 5 === 3) {
        assert.deepEqual(new Set(history.slice(-4)), new Set(['swanston', 'bourke', 'stkilda', 'collins']))
      }
      if (i) assert.ok(g.zoneDuration >= 36 && g.zoneDuration <= 48)
      // Leaving the river restarts traffic even on this isolated road.
      g.objects = []
      g.scenes = []
      g.next = Infinity
    }
    assert.equal(g.visit, history.length - 1)
    assert.ok(!history.slice(-2).includes(g.nextZone))
    const current = g.zone
    const incoming = g.nextZone
    update(g, g.zoneDuration - g.zoneTime - .01)
    assert.equal(g.zone, current)
    update(g, .02)
    assert.equal(g.over, false)
    assert.equal(g.lastZone, history.at(-1))
    assert.equal(g.zone, incoming)
    assert.ok(Math.abs(g.zoneTime - .01) < 1e-7)
  }
})

test('a street change preserves a jump, skating, score, danger and approaching tram', () => {
  const g = clearRoad(24)
  g.zoneTime = 24.8
  g.bonus = 30
  g.coins = 3
  g.danger = 6
  const tram = {type:'tram', moving:true, length:24, x:1, z:30}
  g.objects.push(tram)
  update(g, .1)
  const before = g.skateTime
  input(g, 'jump')
  update(g, .2)
  assert.notEqual(g.zone, 'swanston')
  assert.ok(g.y > 0 && g.jumped)
  assert.ok(Math.abs(g.skateTime - before - .2) < 1e-7)
  assert.equal(g.speed, 24)
  assert.equal(g.coins, 3)
  assert.equal(g.score, 30 + Math.floor(g.distance))
  assert.ok(Math.abs(g.danger - 5.7) < 1e-7)
  assert.equal(g.objects[0], tram)
  assert.ok(Math.abs(tram.z - (30 - g.distance * 1.55)) < 1e-7)
  assert.deepEqual(g.events, ['skate', 'jump'])
})

test('the endless route uses the six tram classes with separate road and roof trails', t => {
  let seed = 42
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647)
  const g = createGame()
  g.yellowAt = g.blueAt = 4
  const kinds = new Set()
  const fleet = new Set()
  const ramps = new Set()
  // Include at least two full street shuffles, even with long rail chains
  // occupying several of the old boarding slots.
  for (let i = 0; i < 4800; i++) {
    // Pass through obstacles without terminating the course inspection.
    for (const o of g.objects) if (o.type !== 'coin' && !['mega', 'yarra'].includes(o.special)) o.hit = true
    if (g.special === 'mega' && g.lane === 0) input(g, 'left')
    if (g.special === 'yarra' && g.lane === 0) input(g, turn(-g.scenes[0].ferry.direction))
    g.speed = i < 1200 ? 16 : 48
    const rows = g.rows
    update(g, .1)
    if (rows !== g.rows) {
      // Use runner distance to compare moving and stationary obstacles.
      const row = g.objects.filter(o => o.encounter === g.rows && o.type !== 'coin')
      for (const o of row) {
        const end = (o.z + o.length) / (o.moving ? 1.55 : 1)
        assert.ok(g.next - end >= 21 - 1e-8, 'clear runway after the longest vehicle')
      }
      const trams = row.filter(o => o.type === 'tram')
      if (trams.length === 2) {
        assert.notEqual(trams[0].x, trams[1].x)
        assert.notEqual(trams[0].model, trams[1].model)
        assert.equal(trams[0].z, trams[1].z)
      }
    }
    assert.ok(g.objects.length < 150)
    for (const o of g.objects) {
      assert.ok(['coin', 'tram', 'sign', 'barrier', 'bounce', 'platform', 'ramp',
        'awning', 'wall', 'fence', 'rail', 'ticket', 'gap', 'mushroom', 'water', 'ferry', 'crate'].includes(o.type))
      if (o.type === 'tram' && o.encounter > 4) {
        fleet.add(o.model)
        if (o.model === 'B2') assert.equal(o.length, 28)
        else if (o.model === 'E2') assert.equal(o.length, 34)
        else assert.ok(o.length >= 22 && o.length <= 26)
        if (o.gangway) ramps.add(o.encounter)
      }
      if (!o.moving && o.type === 'coin' && g.distance < 85) assert.equal(o.x, 0)
      if (o.purple) assert.equal(o.special, 'mega')
    }
    const coins = g.objects.filter(o => o.type === 'coin' && o.z >= 0)
    for (const a of coins) {
      if (!a.moving) {
        const blocked = g.objects.some(o => o.type !== 'coin' && o.x === a.x &&
          o.z / (o.moving ? 1.55 : 1) >= a.z && o.z / (o.moving ? 1.55 : 1) < a.z + 12.99 &&
          o.type !== 'ramp')
        assert.equal(blocked, false, 'each road coin leaves room to change lanes')
      }
      kinds.add(a.moving ? 'roof' : a.purple ? 'purple' : a.blue ? 'blue' : 'yellow')
      for (const b of coins) {
        if (a.x !== b.x || a.blue !== b.blue || a.y !== b.y) {
          // The moving deck or roof can briefly align in depth with a
          // stationary pontoon or awning that reaches the runner much later.
          if ((a.river && b.river) || (a.moving && b.awning) || (b.moving && a.awning)) {
            const arrival = c => c.z / (c.moving ? 1.55 : 1)
            assert.ok(Math.abs(arrival(a) - arrival(b)) >= 1.99)
          } else assert.ok(Math.abs(a.z - b.z) >= 1.99)
        }
      }
    }
  }
  assert.equal(g.over, false)
  assert.deepEqual(kinds, new Set(['roof', 'yellow', 'blue', 'purple']))
  assert.deepEqual(fleet, new Set(['W', 'Z', 'B2', 'CITY', 'ART', 'E2']))
  assert.ok(ramps.size >= 8)
  assert.ok(g.distance > 2000)
})

for (const speed of [16, 48]) {
  test('both sides of a split and both stagger orders are playable at ' + speed, t => {
    let seed = 237
    t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647)
    // Draw post-tutorial rows from the normal generator and replay the
    // same approach with different controls, away from street changes.
    const layouts = new Set()
    for (let i = 0; i < 200 && layouts.size < 3; i++) {
      const g = clearRoad(speed)
      g.rows = 4 + i
      g.next = 22
      g.zoneDuration = Infinity
      update(g, 1/30)
      g.next = Infinity
      g.objects = g.objects.filter(o => o.encounter === 5 + i)
      const gates = g.objects.filter(o => o.split || o.stagger).sort((a, b) => a.z - b.z)
      if (!gates.length) continue
      const [first, second] = gates
      const layout = first.split ? 'split' : first.type
      if (layouts.has(layout)) continue
      layouts.add(layout)
      assert.deepEqual(gates.map(o => o.type).sort(), ['barrier', 'sign'])
      assert.notEqual(first.x, second.x)

      function cross(run, gate, wrong = false) {
        const target = run.distance + gate.z
        const steps = gate.x - run.lane
        for (let j = 0; j < Math.abs(steps); j++) {
          update(run, 7/30)
          input(run, steps > 0 ? 'right' : 'left')
        }
        runUntil(run, target - .36 * speed / 3.6)
        const jump = wrong ? gate.type === 'sign' : gate.type === 'barrier'
        input(run, jump ? 'jump' : 'roll')
        runUntil(run, target + 1)
        assert.equal(run.danger > 0, wrong)
      }

      if (first.split) {
        assert.equal(first.z, second.z)
        assert.deepEqual(g.objects.map(o => o.x).sort(), [-1, 0, 1])
        assert.equal(g.objects.filter(o => o.type === 'tram').length, 1)
        for (const gate of gates) {
          cross(structuredClone(g), gate)
          cross(structuredClone(g), gate, true)
        }
      } else {
        assert.ok((second.z - first.z) / (speed / 3.6) >= 1.4)
        cross(g, first)
        cross(g, second)
      }
    }
    assert.deepEqual(layouts, new Set(['split', 'sign', 'barrier']))
  })
}

for (const speed of [16, 48]) {
  for (const action of ['roll', 'jump', 'stand', 'left', 'right', 'seam']) {
    test('forced roll pair at ' + speed + ' with ' + action, () => {
      const g = createGame()
      runUntil(g, 90)
      const sign = g.objects.find(o => o.forced)
      assert.equal(sign.x, 0)
      const pair = g.objects.filter(o => o.type === 'tram' && o.encounter === sign.encounter)
      assert.deepEqual(pair.map(o => o.x).sort(), [-1, 1])
      assert.equal(pair[0].z, pair[1].z)
      const reward = g.objects.filter(o => o.type === 'coin' && o.encounter === sign.encounter)
      assert.equal(reward.length, 4)
      assert.ok(reward.every(o => !o.moving && o.x === 0 && o.z > sign.z + sign.length))
      assert.ok(pair.every(o => (o.z + o.length) / 1.55 > reward.at(-1).z))
      const start = g.distance + sign.z
      runUntil(g, start - 11)
      g.speed = speed
      g.lastCoin = g.time
      if (action === 'left' || action === 'right') input(g, action)
      runUntil(g, start - .33 * speed / 3.6)
      if (action === 'roll' || action === 'jump') input(g, action)
      if (action === 'seam') g.x = g.lane = .5
      runUntil(g, start + 14)
      assert.equal(g.events.filter(e => e === 'hit').length, action === 'roll' ? 0 : 1)
      assert.equal(g.over, false)
    })
  }
}

function pairCourse(number, g = createGame()) {
  g.yellowAt = g.blueAt = Infinity
  for (let i = 0; i < 100 && g.rows < number; i++) {
    g.objects = []
    update(g, 2)
  }
  const prompt = g.objects.find(o => o.encounter === number && o.forced)
  assert.ok(prompt)
  const pair = g.objects.filter(o => o.type === 'tram' && o.encounter === number)
  assert.equal(new Set([prompt.x, ...pair.map(o => o.x)]).size, 3)
  g.x = g.lane = prompt.x
  runUntil(g, g.distance + prompt.z - 15)
  return {g, prompt}
}

const penalties = g => g.events.filter(e => e === 'hit' || e === 'over')

for (const type of ['tram', 'ferry']) {
  test(type + ' blocks front and side contact even after the first stumble', () => {
    for (const from of [-1, 0, 1]) {
      const g = clearRoad(32)
      g.x = g.lane = from
      const vehicle = {type, encounter: 1, x: 0, z: from ? -2 : 1, length: 34, moving: true}
      g.objects.push(vehicle)
      if (from) input(g, from < 0 ? 'right' : 'left')
      for (let i = 0; i < 15 && !vehicle.hit; i++) update(g, 1/60)
      assert.ok(vehicle.hit && !g.over)
      assert.equal(g.danger, 20)
      assert.equal(g.speed, 32 * .7)
      assert.equal(g.x, g.lane)
      assert.equal(Math.abs(g.x), 1)
      if (from) assert.equal(g.lane, from)

      // The hit flag prevents repeat penalties, but the hull remains solid.
      const inward = g.lane < 0 ? 'right' : 'left'
      for (let attempt = 0; attempt < 4; attempt++) {
        input(g, inward)
        for (let i = 0; i < 12; i++) {
          update(g, 1/60)
          assert.ok(Math.abs(g.x - vehicle.x) >= .5)
        }
        assert.ok(vehicle.z + vehicle.length > 0)
        assert.notEqual(g.lane, vehicle.x)
      }
      assert.deepEqual(penalties(g), ['hit'])
      update(g, 4)
      assert.ok(vehicle.z + vehicle.length < 0)
      input(g, inward)
      update(g, .2)
      assert.equal(g.x, vehicle.x)
    }
  })

  test(type + ' leaves the rider outside on a fatal front or side hit', () => {
    for (const from of [-1, 0, 1]) {
      const g = clearRoad(32)
      g.x = g.lane = from
      g.objects.push({type: 'barrier', encounter: 1, x: from, z: .1, length: .6})
      update(g, .2)
      assert.ok(g.danger > 0)
      g.objects.push({type, encounter: 2, x: 0, z: from ? -2 : 1, length: 34, moving: true})
      if (from) input(g, from < 0 ? 'right' : 'left')
      update(g, .25)
      assert.ok(g.over && !g.fell)
      assert.deepEqual(penalties(g), ['hit', 'over'])
      assert.equal(Math.abs(g.x), 1)
      assert.equal(g.x, g.lane)
      if (from) assert.equal(g.lane, from)
    }
  })
}

test('a late sidestep into either E2 layout bounces back to the centre despite the barrier', t => {
  for (const start of bothOpenings(t)) {
    for (const speed of [16, 32, 48]) checkCollision(structuredClone(start), speed)
  }
  function checkCollision(g, speed) {
    const {prompt} = pairCourse(4, g)
    const pair = g.objects.filter(o => o.type === 'tram' && o.encounter === prompt.encounter)
    assert.equal(pair.find(o => o.x === -g.opening).model, 'E2')
    assert.equal(prompt.type, 'barrier')
    g.speed = speed
    g.lastCoin = g.time
    runUntil(g, g.distance + prompt.z - .5 - .1 * speed / 3.6)
    input(g, turn(-g.opening))
    for (let i = 0; i < 12 && !prompt.hit; i++) update(g, 1/60)
    assert.ok(prompt.z > 0 && prompt.z < 1)
    assert.ok(pair.every(o => o.hit && o.z <= 0 && o.z + o.length > 0))
    assert.equal(g.lane, 0)
    assert.equal(g.x, 0)
    update(g, .5)
    assert.deepEqual(penalties(g), ['hit'])
    assert.equal(g.x, 0)
  }
})

for (const speed of [16, 48]) {
  for (const action of ['jump', 'roll', 'stand']) {
    test('forced barrier at ' + speed + ' with ' + action, () => {
      const {g, prompt} = pairCourse(4)
      g.speed = speed
      g.lastCoin = g.time
      const target = g.distance + prompt.z
      runUntil(g, target - .32 * speed / 3.6)
      input(g, action)
      runUntil(g, target + 14)
      assert.equal(g.events.filter(e => e === 'hit').length, action === 'jump' ? 0 : 1)
    })
  }
}
