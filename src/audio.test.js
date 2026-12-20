import { test } from 'node:test'
import assert from 'node:assert/strict'

// Record Web Audio events against a manually advanced clock. The tests infer
// tempo from the snare on beats two and four, independent of the lead pattern.
function harness(t, seed) {
  const notes = [], fades = [], loops = []
  const param = {
    setValueAtTime() {}, exponentialRampToValueAtTime() {},
    linearRampToValueAtTime(level) { this.level = level },
    setTargetAtTime(value) { fades.push(value) }
  }
  const node = () => ({
    connect(target) { this.output = target; return target },
    gain: {...param}, delayTime: {}, frequency: {}, start() {}, stop() {}
  })
  const ctx = {
    currentTime: 0, sampleRate: 128,
    createGain: node, createConvolver: node, createBiquadFilter: () => ({
      ...node(), Q: {}, frequency: { setTargetAtTime(value) { this.value = value } }
    }),
    createBufferSource() {
      return {
        ...node(),
        start(time) {
          if (this.loop) loops.push(this)
          else notes.push({time, noise: this.output.output.frequency.value, level: this.output.gain.level, source: this})
        },
        stop(time) { this.stopAt = time }
      }
    },
    createPeriodicWave: (_, partials) => partials,
    createBuffer: () => ({ getChannelData: () => new Float32Array(128) }),
    resume() { this.running = true },
    suspend() { this.running = false },
    createOscillator() {
      const note = node()
      note.frequency = {...param, setValueAtTime(f) { note.pitch = f }}
      note.setPeriodicWave = wave => { note.wave = wave }
      note.start = time => notes.push({time, pitch: note.pitch ?? note.frequency.value, wave: note.wave, level: note.output.gain.level})
      return note
    }
  }
  globalThis.window = {AudioContext: function () { return ctx }}
  t.after(() => { delete globalThis.window })
  t.mock.method(Math, 'random', () => (seed = seed * 16807 % 2147483647) / 2147483647)
  const game = {speed: 16, zone: 'swanston', nextZone: 'bourke', zoneTime: 0, zoneDuration: 25}
  return {ctx, notes, game, fades, loops}
}

async function setup(t, seed = 2) {
  const state = harness(t, seed)
  const audio = await import('./audio.js?' + encodeURIComponent(t.name))
  const {ctx, game, notes} = state
  function advance(seconds) {
    for (let i = 0; i < seconds * 60; i++) {
      if (ctx.running) {
        ctx.currentTime += 1 / 60
        game.zoneTime += 1 / 60
        if (game.skating) game.skateTime += 1 / 60
      }
      audio.tickAudio(game)
    }
  }
  audio.startAudio(game)
  function snares() {
    // Treat the three short bursts of a synthesised clap as one backbeat.
    return notes.filter(n => n.pitch === 213 || n.noise === 1650)
      .map(n => n.time).filter((time, i, times) => !i || time - times[i-1] > .1)
  }
  return {...state, audio, advance, snares}
}

// The first seeded stream starts in hip-hop, the second in city pop.
for (const [style, seed, slow, fast] of [['hip-hop',2,72,88], ['city pop',1,90,104]]) {
  test(style + ' tempo follows speed including collision slowdown', async t => {
    const {game, advance, snares} = await setup(t, seed)
    function check(expected) {
      advance(2)
      const start = snares().length
      advance(6)
      const beats = snares().slice(start)
      assert.ok(beats.length >= 3)
      for (let i = 1; i < beats.length; i++) {
        const measured = 120 / (beats[i] - beats[i-1])
        assert.ok(Math.abs(measured - expected) < .1, measured + ' vs ' + expected)
      }
    }
    game.zoneDuration = 90
    check(slow + (fast - slow) * (16 - 11.2) / (48 - 11.2))
    game.speed = 48
    check(fast)
    game.speed = 11.2
    check(slow)
  })
}

test('style switches on a bar after 90 seconds and returns after another 90', async t => {
  const {advance, notes, game} = await setup(t)
  game.zoneDuration = 240
  advance(190)
  const firstClap = notes.find(n => n.noise === 1650)
  assert.ok(firstClap.time > 90 && firstClap.time < 95)
  const resumedSnare = notes.find(n => n.time > firstClap.time && n.pitch === 213)
  assert.ok(resumedSnare.time > 180 && resumedSnare.time < 188)
})

test('fresh runs generate distinct arrangements', async t => {
  const {advance, notes, game, audio} = await setup(t)
  const runs = new Set()
  for (let i = 0; i < 5; i++) {
    notes.length = 0
    audio.startAudio(game)
    advance(5)
    runs.add(notes.filter(n => n.pitch).map(n => n.pitch).join(','))
  }
  assert.equal(runs.size, 5)
})

test('all five locations change the arrangement without restarting the drum clock', async t => {
  const {game, advance, notes, snares} = await setup(t)
  const zones = ['swanston','bourke','stkilda','yarra','collins','swanston']
  const solos = []
  game.zoneDuration = 9
  for (const [i, zone] of zones.entries()) {
    Object.assign(game, {zone, nextZone: zones[i + 1], zoneTime: 0})
    const start = notes.length
    advance(6)
    solos.push(notes.slice(start).filter(n => !n.wave && n.pitch > 250))
    advance(3)
  }
  assert.equal(new Set(solos.map(group => group.map(n => n.pitch).join())).size, 6)
  assert.notDeepEqual(solos[0].map(n => n.pitch), solos[5].map(n => n.pitch))
  const beats = snares()
  assert.ok(beats.length > 31)
  for (let i = 1; i < beats.length; i++) assert.ok(beats[i] - beats[i-1] <= 120 / 74)
})

test('pause freezes scheduling, mute controls master gain, game over stops music and retry starts fresh', async t => {
  const {audio, advance, notes, ctx, fades, game} = await setup(t)
  advance(1)
  audio.pauseAudio(true)
  assert.equal(ctx.running, false)
  const previous = notes.length
  advance(2)
  assert.equal(notes.length, previous)
  audio.pauseAudio(false)
  audio.setMuted(true)
  assert.equal(fades.at(-1), 0)
  advance(2)
  assert.ok(notes.length > previous)
  audio.setMuted(false)
  assert.ok(fades.at(-1) > 0)
  audio.sound('over')
  const ended = notes.length
  advance(3)
  assert.equal(notes.length, ended)
  audio.startAudio(game)
  advance(1)
  assert.ok(notes.length > ended)
})

test('skate deployment clicks then plays a rising four-note flourish', async t => {
  const {audio, notes} = await setup(t)
  notes.length = 0
  audio.sound('skate')
  const [click, snap, ...rise] = notes
  assert.equal(click.noise, 3900)
  assert.ok(click.level <= .24 && snap.level <= .12 && rise.every(n => n.level <= .1))
  assert.ok(snap.pitch > 0)
  assert.equal(rise.length, 4)
  assert.ok(rise.every((note, i) => !i || note.pitch > rise[i - 1].pitch))
  assert.ok(rise.at(-1).time < .4)
})

async function skate(t) {
  const state = await setup(t)
  const {audio, game, notes} = state
  Object.assign(game, {skating:true, skateTime:0, speed:24, y:0, ground:0, x:0, objects:[]})
  audio.sound('skate')
  const landings = () => notes.filter(n => n.noise === 650 || n.noise === 1250)
  return {...state, landings}
}

test('cruising on skates stays quiet through speed and surface changes', async t => {
  const {game, advance, loops, landings} = await skate(t)
  advance(12)
  game.speed = 48
  game.y = game.ground = 3
  game.objects.push({type:'tram', x:0, z:-1, length:12})
  advance(12)
  assert.equal(loops.length, 0)
  assert.equal(landings().length, 0)
})

test('skate landings play one short accent at least four seconds after deployment or the last accent', async t => {
  const {game, advance, ctx, landings, loops} = await skate(t)
  function jump() {
    game.jumped = true
    advance(.5)
    game.jumped = false
    advance(.1)
  }
  advance(3.3)
  jump()
  assert.equal(landings().length, 0)
  jump()
  assert.equal(landings().length, 1)
  advance(3.2)
  jump()
  assert.equal(landings().length, 1)
  game.bounce = 1
  advance(.5)
  game.bounce = 0
  game.y = game.ground = 3
  game.objects.push({type:'tram', x:0, z:-1, length:12})
  advance(6)
  assert.deepEqual(landings().map(n => n.noise), [650, 1250])
  for (const {source, level, time} of landings()) {
    assert.ok(level > 0 && level < .07)
    assert.ok(Math.abs(source.stopAt - time - .2) < .001)
    assert.ok(source.stopAt < ctx.currentTime)
  }
  assert.equal(loops.length, 0)
})

test('muting, losing skates and retrying do not replay a missed landing', async t => {
  const {audio, game, advance, landings} = await skate(t)
  function move(y) {
    game.y = y
    advance(.2)
  }
  advance(5)
  move(1)
  audio.setMuted(true)
  move(0)
  audio.setMuted(false)
  advance(.2)
  move(1)
  game.skating = false
  move(0)
  game.skating = true
  move(1)
  audio.sound('over')
  game.y = 0
  audio.startAudio(game)
  advance(.2)
  assert.equal(landings().length, 0)
})

test('rail transfer and clean roadworks cues are short one-offs', async t => {
  const {audio, notes, loops, advance} = await setup(t)
  notes.length = 0
  audio.sound('switch')
  const [scrape, strike, ring] = notes
  assert.equal(scrape.noise, 2450)
  assert.ok(scrape.source.stopAt < .2 && strike.pitch < ring.pitch)
  assert.ok(notes.every(n => n.level < .1))
  notes.length = 0
  audio.sound('rush')
  const tones = notes.filter(n => n.level > .05)
  assert.equal(tones.length, 3)
  assert.ok(tones[0].pitch < tones[1].pitch && tones[1].pitch < tones[2].pitch)
  assert.ok(tones[2].time < .13)
  audio.sound('finish')
  const count = notes.length
  advance(4)
  assert.equal(notes.length, count)
  assert.equal(loops.length, 0)
})

test('the Mega launch cue plays two short rising chimes without a loop', async t => {
  const {audio, notes, loops, ctx} = await setup(t)
  notes.length = 0
  audio.sound('megaReady')
  const tones = notes.filter(n => n.level > .05)
  assert.equal(tones.length, 2)
  assert.equal(tones[0].time, ctx.currentTime)
  assert.ok(tones[0].pitch < tones[1].pitch)
  assert.ok(tones[1].time > tones[0].time && tones[1].time - tones[0].time < .1)
  assert.ok(notes.every(n => n.level < .1))
  assert.equal(loops.length, 0)
})

test('opening cues follow both bites, the selected shoes and the logo freeze', async t => {
  const {ctx, notes, loops, game, fades} = harness(t, 7)
  const audio = await import('./audio.js?' + encodeURIComponent(t.name))
  for (const hero of ['surfer', 'billie']) {
    notes.length = 0
    const start = ctx.currentTime
    audio.startIntro(hero)
    assert.equal(ctx.running, true)
    const bells = notes.length
    assert.ok(bells > 0)
    audio.pauseAudio(true)
    audio.tickIntro(.8)
    assert.equal(notes.length, bells)
    audio.pauseAudio(false)
    for (let i = 1; i < 900; i++) {
      ctx.currentTime = start + i / 100
      audio.tickIntro(i / 100)
    }
    const bursts = hz => notes.filter(n => n.noise === hz).map(n => n.time)
    assert.deepEqual(bursts(2900), [start + 3.35, start + 4.15])
    assert.deepEqual(bursts(3900), hero === 'billie' ? [start + 5] : [])
    assert.deepEqual(bursts(3800), [start + 7.8])
    assert.equal(loops.length, 0)
    audio.startAudio(game)
    assert.equal(fades.at(-1), 0)
  }
  audio.startIntro('billie')
  audio.startAudio(game)
  const afterSkip = notes.length
  audio.tickIntro(5)
  assert.equal(notes.length, afterSkip)
})
