// Controller and input adapted from Tram Surfer 2 (MIT, 2026 hexagonal).
import { createGame, input, update, hint } from './game.js'
import { createRenderer } from './renderer.js'
import { unlockAudio, startIntro, tickIntro, startAudio, pauseAudio, sound, setMuted, tickAudio } from './audio.js'

const $ = selector => document.querySelector(selector)
const format = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 }).format

function read(key) {
  try { return localStorage.getItem('tram3.' + key) } catch { return null }
}
function save(key, value) {
  try { localStorage.setItem('tram3.' + key, value) } catch { /* Private browsing */ }
}

let best = Number(read('best')) || 0
let game, mode, lastTime, gesture, animation, view
let openingTime = null
const logo = $('#opening img')
logo.src = $('h1 img').src
const caption = $('#caption')
const heldSteering = new Set()

function mute(value) {
  setMuted(value)
  $('#sound').classList.toggle('muted', value)
  $('#sound').ariaLabel = value ? 'Enable sound' : 'Mute sound'
  save('muted', value)
}
mute(read('muted') === 'true')
$('#sound').onclick = () => {
  mute(!$('#sound').classList.contains('muted'))
  $('#sound').blur()
}

function selectSurfer(name) {
  $('#title').dataset.surfer = name
  $('#surfer span').textContent = name === 'billie' ? 'Billie' : 'Bobby'
  $('#surfer').ariaLabel = $('#surfer span').textContent + ', change character'
}
selectSurfer(Math.random() < .5 ? 'billie' : 'surfer')
$('#surfer').onclick = () => selectSurfer($('#title').dataset.surfer === 'billie' ? 'surfer' : 'billie')

const categories = document.querySelectorAll('#categories button')
for (const choice of categories) {
  choice.onclick = () => {
    for (const button of categories) {
      button.setAttribute('aria-pressed', button === choice)
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== choice
    }
  }
}

const wallDrills = Array.from(document.querySelectorAll('#walls button'), button => button.dataset.practice)
const encounters = {}
for (const button of document.querySelectorAll('[data-practice]')) {
  const name = button.dataset.practice
  encounters[name] = button.querySelector('strong').textContent
  button.onclick = () => play(name)
}

function show(next) {
  cancelAnimationFrame(animation)
  heldSteering.clear()
  gesture = null
  mode = next
  const overlay = mode === 'pause' || mode === 'over'
  $('#title').hidden = mode !== 'menu' && mode !== 'chooser'
  $('#chooser').hidden = mode !== 'chooser'
  $('#actions').hidden = $('h1').hidden = mode === 'chooser'
  $('#opening').hidden = mode !== 'opening'
  $('.record').hidden = openingTime !== null || mode === 'chooser' || (mode !== 'menu' && !!game.practice)
  $('#hud').hidden = mode !== 'run'
  $('#pause').hidden = mode !== 'run' && mode !== 'opening'
  $('#overlay').hidden = !overlay
  $('#best').textContent = format(best)
  if (overlay) {
    const index = wallDrills.indexOf(game.practice)
    const nextDrill = $('#next-drill')
    nextDrill.hidden = mode !== 'over' || index < 0
    if (!nextDrill.hidden) {
      const next = (index + 1) % wallDrills.length
      nextDrill.textContent = next ? 'Next drill' : 'Back to drill 1'
      nextDrill.onclick = () => play(wallDrills[next])
    }
    const result = game.success ? 'Success!' : 'Missed!'
    const fall = game.splash ? 'Splash!' : 'Pothole!'
    const outcome = game.fell ? fall : game.practice ? result : 'Chomp!'
    $('#overlay h2').textContent = mode === 'pause' ? 'Paused' : outcome
    $('#home').textContent = game.practice ? 'Choose another' : 'Main menu'
    $('#ticket').hidden = mode !== 'over' || !game.tickets
    if (game.tickets) $('#count').textContent = '× ' + game.tickets
    $('#again').textContent = mode === 'pause' ? 'Resume' : 'Retry'
    $('#results').hidden = openingTime !== null
    $('#results').textContent = encounters[game.practice] || format(game.score) + ' pts  ·  ' +
      Math.floor(game.distance) + ' m  ·  ' + game.coins + (game.coins === 1 ? ' coin' : ' coins')
  }
}
show('menu')

function play(practice = mode === 'over' || mode === 'ending' ? game.practice : undefined) {
  if (mode === 'run' && !practice) return
  if (mode === 'pause') pauseAudio(false)
  else {
    const canvas = $('canvas')
    if (!view && !canvas.getContext('webgl2', { antialias: true })) {
      $('#error').hidden = false
      return
    }
    if (!view) {
      unlockAudio()
      view = createRenderer(canvas)
    }
    game = createGame(practice)
    game.surfer = $('#title').dataset.surfer
    if (mode === 'menu' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      openingTime = 0
      view.renderOpening(game, 0)
      drawTitles(0)
      startIntro(game.surfer)
    } else {
      startAudio(game)
      draw(0)
    }
  }
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  animate()
}

function animate() {
  show(openingTime === null ? 'run' : 'opening')
  lastTime = performance.now()
  animation = requestAnimationFrame(openingTime === null ? frame : openingFrame)
}

// The same clock drives the cut, the lettering and the sound, including on resume.
function drawTitles(time) {
  const hero = game.surfer === 'billie' ? 1 : 0
  const cards = [
    [.8, 1.55, game.surfer, hero ? 'Billie' : 'Bobby', hero],
    [2.2, 3.23, 'dingo', 'Dingo', 2],
    [3.35, 3.94, 'bite1', 'Chomp!', 3],
    [4.15, 4.7, 'bite2', 'Chomp!', 3]
  ]
  const card = cards.find(([start, end]) => time >= start && time < end)
  caption.hidden = !card
  logo.hidden = time < 7.8
  if (!card && logo.hidden) return
  if (card && caption.dataset.card !== card[2]) {
    const [, , name, text, index] = card
    caption.dataset.card = name
    caption.querySelector('strong').textContent = text
    caption.querySelectorAll('path').forEach((path, i) => {
      path.style.display = i === index ? '' : 'none'
      if (i === index) caption.querySelector('svg').ariaLabel = path.ariaLabel
    })
  }
  const [start, end] = card || [7.8, 9]
  const age = time - start
  const settle = 1 + (card ? .16 : .1) * Math.exp(-age * 10) * Math.cos(age * 34)
  const target = card ? caption : logo
  target.style.scale = settle * Math.min(1, (end - time) * 13)
}

function openingFrame(time) {
  openingTime += Math.max(0, time - lastTime) / 1000
  lastTime = time
  if (openingTime >= 9) return skip()
  view.renderOpening(game, openingTime)
  drawTitles(openingTime)
  tickIntro(openingTime)
  animation = requestAnimationFrame(openingFrame)
}

function skip() {
  if (mode !== 'opening') return
  openingTime = null
  startAudio(game)
  draw(0)
  animate()
}

function pause() {
  if (mode !== 'run' && mode !== 'opening') return
  pauseAudio(true)
  show('pause')
}

$('#play').onclick = $('#again').onclick = () => play()
$('#practice').onclick = () => {
  show('chooser')
  $('#categories [aria-pressed=true]').focus()
}
$('#back').onclick = () => show('menu')
$('#skip').onclick = skip
$('#pause').onclick = pause
$('#home').onclick = () => {
  openingTime = null
  show(game.practice ? 'chooser' : 'menu')
  if (game.practice) $(`[data-practice="${game.practice}"]`).focus()
}
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})

const controls = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'roll', KeyS: 'roll'
}
function smashAvailable() {
  return game.practice === 'smash' || (game.special === 'art' && game.skating && game.scenes[0]?.walls?.length)
}
function smashDirection() {
  if (!smashAvailable() || game.jumped || game.ground !== 3) return
  const awning = game.scenes[0]?.awning
  if (awning?.complete && game.lane === awning.x) return awning.x < 0 ? 'left' : 'right'
}

window.addEventListener('keyup', event => heldSteering.delete(event.code))
window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const code = event.code
  if ((code === 'Enter' || code === 'Space') && event.target.closest('button')) return
  if (mode === 'chooser') {
    if (code === 'Escape') show('menu')
    return
  }
  const restart = code === 'KeyR' && mode === 'run' && game.practice && !event.shiftKey
  if (!restart && !controls[code] && !['Enter', 'Escape', 'KeyP'].includes(code)) return
  event.preventDefault()
  if (event.repeat) return
  if (mode === 'menu' && (code === 'ArrowLeft' || code === 'ArrowRight')) {
    $('#surfer').click()
  } else if (code === 'Escape' || code === 'KeyP') {
    if (mode === 'pause') play()
    else pause()
  } else if (mode === 'opening') {
    skip()
  } else if (mode === 'run') {
    if (restart) return play(game.practice)
    const action = controls[code]
    if (!action) return
    if (smashAvailable() && (action === 'left' || action === 'right')) heldSteering.add(code)
    const outward = action === 'jump' && smashDirection()
    input(game, action)
    // Reuse a held step only at takeoff. Key repeats never move another lane.
    if (outward && game.wallJump && [...heldSteering].some(key => controls[key] === outward)) {
      input(game, outward)
    }
  } else if (code === 'Space' || code === 'Enter') play()
})

const surface = $('main')
surface.onpointerdown = e => {
  if (!e.isPrimary || e.target.closest('button')) return
  if (mode === 'opening') return skip()
  if (mode === 'ending') return play()
  if (mode !== 'run') return
  surface.setPointerCapture(e.pointerId)
  gesture = { x: e.clientX, y: e.clientY, id: e.pointerId, outward: smashDirection() }
}
surface.onpointermove = surface.onpointerup = e => {
  if (gesture?.id !== e.pointerId) return
  const dx = e.clientX - gesture.x
  const dy = e.clientY - gesture.y
  // On the awning only, a single swipe can cross both thresholds in either order.
  if (gesture.outward) {
    const across = (gesture.outward === 'left' ? -dx : dx) >= 20
    if (!gesture.jumped && dy <= -20 && dx * game.lane > -20) {
      input(game, 'jump')
      gesture.jumped = true
    }
    if (gesture.jumped) {
      if (across && game.wallJump) input(game, gesture.outward)
      if (across || !game.wallJump || e.type === 'pointerup') gesture = null
      return
    }
    if (across && e.type !== 'pointerup' && dy < 20) return
  }
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return
  input(game, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'roll' : 'jump'))
  gesture = null
}
surface.onpointercancel = surface.onlostpointercapture = e => {
  if (gesture?.id === e.pointerId) gesture = null
}

function frame(time) {
  const delta = Math.max(0, Math.min(.1, (time - lastTime) / 1000))
  lastTime = time
  let dt = delta
  while (dt > 0 && !game.over && !game.practiceDone) {
    const step = Math.min(dt, 1 / 60)
    update(game, step)
    dt -= step
  }
  tickAudio(game)
  for (const event of game.events.splice(0)) {
    if (event !== 'over') sound(event)
  }
  if (game.practice && !game.fell && (game.practiceDone || game.over)) {
    sound('finish')
    draw(delta)
    show('over')
    return
  }
  if (game.over) {
    if (!game.fell) sound('over')
    if (!game.practice && game.score > best) {
      best = game.score
      save('best', best)
    }
    show('ending')
    game.catchTime = 0
    view.render(game, delta)
    animation = requestAnimationFrame(endingFrame)
    return
  }
  draw(delta)
  animation = requestAnimationFrame(frame)
}

// Freeze the track for the tumble or lunge. Retry cancels this frame via show().
function endingFrame(time) {
  const dt = Math.max(0, time - lastTime) / 1000
  lastTime = time
  if (game.fell) {
    game.fall = Math.min(1, game.fall + dt / .7)
  } else {
    const previous = game.catchTime
    game.catchTime = Math.min(1, previous + dt / .55)
    if (previous < .5 && game.catchTime >= .5) sound('chomp')
  }
  view.render(game, dt)
  if (game.fall === 1 || game.catchTime === 1) {
    if (game.fell) sound('over')
    show('over')
  } else animation = requestAnimationFrame(endingFrame)
}

function display(selector, text) {
  const el = $(selector)
  if (el.textContent !== text) el.textContent = text
}

const locations = {
  swanston: 'Swanston St', bourke: 'Bourke St', stkilda: 'St Kilda Rd', collins: 'Collins St', yarra: 'Yarra River'
}

function draw(dt) {
  view.render(game, dt)
  display('#score', format(Math.floor(game.score)))
  display('#coins', format(game.coins))
  display('#distance', Math.floor(game.distance) + ' m')
  display('#speed', game.speed.toFixed(1) + ' km/h')
  const upcoming = !game.practice && game.zoneDuration - game.zoneTime <= 3
  display('.route', upcoming ? 'Next ' + locations[game.nextZone] : locations[game.zone])
  $('.route').classList.toggle('next', upcoming)
  $('#skate').hidden = !game.skating
  const deploy = $('#deploy')
  deploy.hidden = !game.skating || game.skateTime >= 1.6
  if (!deploy.hidden) deploy.style.opacity = Math.min(1, (1.6 - game.skateTime) * 4)
  display('#mega', game.mega > 0 ? 'Boost  ' + Math.ceil(game.mega) + 's' : '')
  display('#danger', game.danger > 0 ? 'Dingo!  ' + Math.ceil(game.danger) + 's' : '')
  const chain = game.special === 'switch' && game.scenes[0]
  const progress = chain && !chain.broken && !chain.ticket.taken
    ? `${encounters.switch} ${chain.landed}/${chain.rails.length}` : ''
  display('#switch-progress', progress)
  const broken = game.time < game.chainBrokenUntil
  display('#special', chain || broken || game.reward || game.special === game.zone ? '' : encounters[game.special] || '')
  display('#reward', broken ? 'Chain broken' : game.reward || '')
  $('#reward').classList.toggle('missed', broken)
  display('#hint', hint(game))
}
