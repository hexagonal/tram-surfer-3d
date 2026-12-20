import * as THREE from 'three'
import {createCast} from './cast.js'
import {createStreet} from './street.js'
import {fallDepth} from './mega-props.js'
import {splashPoint} from './river-props.js'
import {createObjects} from './objects.js'
import {createOpening} from './opening.js'

function palette(zenith, horizon, key, sky, pavement, intensity) {
  return {
    zenith: new THREE.Color(zenith), horizon: new THREE.Color(horizon),
    key: new THREE.Color(key), sky: new THREE.Color(sky),
    pavement: new THREE.Color(pavement), intensity
  }
}

const light = {
  swanston: palette(0x09cacc, 0x92e6dd, 0xfff5e9, 0xffefff, 0xae93ff, 2.5),
  bourke:   palette(0xf07787, 0xffd39e, 0xffe4b1, 0xffe7ef, 0xba86ed, 2.65),
  stkilda:  palette(0x2082e6, 0xb8f8ff, 0xfff6d9, 0xe3faff, 0x86b4fb, 2.55),
  yarra:    palette(0xf32d87, 0xffc38a, 0xffbd6f, 0xffcbd9, 0x7e94ff, 2.57),
  collins:  palette(0x100e42, 0x584e93, 0xffceac, 0xb4aaff, 0x956aff, 2.07)
}

function atmosphere(scene) {
  scene.fog = new THREE.Fog(0, 43, 113)
  const sun = new THREE.DirectionalLight()
  sun.position.set(-8, 12, 6)
  const fill = new THREE.HemisphereLight(0, 0, 1.15)
  scene.add(sun, fill)

  // Screen-space sky. Keep the crescent and cloud silhouettes circular on
  // narrow screens, and shade only the pixels above the city silhouette.
  const uniforms = {
    zenith: {value: new THREE.Color()},
    horizon: {value: scene.fog.color},
    aspect: {value: 1},
    park: {value: 0},
    river: {value: 0},
    night: {value: 0}
  }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 screen;
      void main() {
        screen = position.xy;
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: `
      varying vec2 screen;
      uniform vec3 horizon, zenith;
      uniform float aspect, park, night, river;
      float disc(vec2 p, float r) {
        return 1. - smoothstep(r-.0015, r+.0015, length(p));
      }
      void main() {
        vec2 p = vec2(screen.x*aspect, screen.y);
        vec3 color = mix(horizon, zenith, smoothstep(.32, 1.08, p.y));
        if (river > 0.) {
          vec2 q = p - vec2(-.164, mix(.695,.788,smoothstep(.52,1.19,aspect)));
          vec3 dusk = mix(vec3(1.,.61,.18), vec3(1.,.15,.106), smoothstep(.45,.81,p.y));
          dusk = mix(dusk,vec3(.84,.018,.28),smoothstep(.71,1.,p.y));
          dusk += vec3(.38,.24,.02)*(1.-smoothstep(.07,.47,length(q)));
          dusk = mix(dusk,vec3(1.,.77,.21),.62 * disc(q,.103));
          dusk = mix(dusk,vec3(1.,1.,.72),disc(q,.094));
          // Thin, staggered banks of sunset cloud crossing the solar disc.
          vec2 wisps = vec2(fract(.91*p.x+.07)-.5,p.y-.844);
          float cloud = max(disc(wisps*vec2(.48,8.),.137),
            max(disc((wisps+vec2(.22,.033))*vec2(.74,14.),.144),
                disc((q+vec2(.098,.051))*vec2(.76,20.),.131)));
          color = mix(color,mix(dusk,vec3(1.,.52,.21),.72*cloud),river);
        }
        if (park > 0.) {
          vec2 q = vec2(abs(p.x-.1)-.37, p.y-.76+sign(p.x-.1)*.1);
          q.y *= 1.35;
          float cloud = max(disc(q, .129), max(disc(q+vec2(.13,.036), .089),
                                               disc(q-vec2(.14,-.04), .097)));
          color = mix(color, vec3(1.,.96,.84), park*cloud*step(-.036,q.y));
        }
        if (night > 0.) {
          // Above the towers on desktop, clear of the phone's score badge.
          float wide = smoothstep(.75,1.25,aspect);
          vec2 m = p-mix(vec2(-.188,.84),vec2(-.251,.902),wide);
          float moon = disc(m,.064) * (1.-disc(m-vec2(.026,.018),.056));
          vec2 cell = floor(p*12.);
          vec3 randoms = fract(sin(dot(cell,vec2(43.,17.))+vec3(0.,8.,13.))*541.9);
          vec2 spark = abs(fract(p*12.)-.2-.6*randoms.yz);
          float star = step(.88,randoms.x) * (1.-smoothstep(.03,.085,spark.x+spark.y));
          color = mix(color, vec3(1.,.86,.53), night*max(moon,star));
        }
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    depthWrite: false
  }))
  sky.frustumCulled = false
  sky.renderOrder = 10
  scene.add(sky)

  return (g, blend, aspect) => {
    const a = light[g.zone], b = light[g.nextZone] ?? a
    const weight = zone => (g.zone === zone ? 1-blend : 0) + (g.nextZone === zone ? blend : 0)
    uniforms.aspect.value = aspect
    uniforms.river.value = weight('yarra')
    uniforms.park.value = weight('stkilda')
    uniforms.night.value = weight('collins')
    uniforms.zenith.value.lerpColors(a.zenith, b.zenith, blend)
    scene.fog.color.lerpColors(a.horizon, b.horizon, blend)
    sun.color.lerpColors(a.key, b.key, blend)
    sun.intensity = THREE.MathUtils.lerp(a.intensity, b.intensity, blend)
    fill.color.lerpColors(a.sky, b.sky, blend)
    fill.groundColor.lerpColors(a.pavement, b.pavement, blend)
  }
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false})
  renderer.localClippingEnabled = true
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(59, 1, .12, 185)
  const lighting = atmosphere(scene)
  const street = createStreet(scene)
  const objects = createObjects(scene)
  const actors = new THREE.Group()
  scene.add(actors)
  const cast = createCast(actors)
  const pivot = new THREE.Vector3()
  const fallPose = {}
  let previous, width, height, scale
  let x = 0, lift = 0, speed = 16, chase = 0, rebound = false

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight)
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2600000 / (w*h)))
    if (width !== w || height !== h || scale !== ratio) {
      width = w
      height = h
      scale = ratio
      renderer.setDrawingBufferSize(w, h, ratio)
      camera.aspect = w / h
    }
  }

  let opening
  function renderOpening(game, t) {
    resize()
    opening ??= createOpening(renderer)
    opening(game, t, camera.aspect)
  }

  function render(g, dt) {
    resize()
    // Stay with a wall kick until the rider lands and finishes crossing.
    // Ease down during the long drop so the skates remain in view.
    rebound = g.wallMove?.released || (previous === g && rebound && (g.jumped || g.x !== g.lane))
    const floor = rebound ? Math.min(lift, g.y - 1) : lift
    const target = g.bounce ? Math.min(g.y, g.arcEnd) :
      g.jumped ? Math.max(g.ground, floor, g.y - 1.85) : g.y
    const smooth = (a, b, rate) => previous === g ?
      THREE.MathUtils.damp(a, b, rate, dt) : b
    // Track more closely on narrow phones, still facing down the street.
    const plant = rebound ? 1 : THREE.MathUtils.smoothstep(g.wallMove?.plant ?? 0, 0, .65)
    const wall = plant * (1 - THREE.MathUtils.smoothstep(camera.aspect, .46, .73))
    lift = smooth(lift, target, target > lift ? 12 : 8)
    x = smooth(x, g.x * 3.4 * (.68 + .28 * wall), 12 + 6 * wall)
    speed = smooth(speed, g.speed, 3)
    chase = smooth(chase, Math.min(1, g.danger / 2), 7)
    previous = g

    const portrait = 1 - THREE.MathUtils.smoothstep(camera.aspect, .48, 1.19)
    camera.fov = 59 + 14 * portrait + (speed - 16) / 10
    camera.position.set(x, 4.05 + 1.85 * portrait + lift, 5.8 + 1.15 * portrait)
    // On wide screens, tilt down slightly to keep the dingo's paws in shot.
    camera.rotation.x = -.275 - .035 * (1 - portrait) * chase
    camera.updateProjectionMatrix()
    const blend = THREE.MathUtils.smoothstep(g.zoneTime, g.zoneDuration - 3, g.zoneDuration)
    lighting(g, blend, camera.aspect)
    street(g, blend)
    objects(g,blend)
    // Pivot around the kid's middle. The street occludes the tumble
    // while the chase camera keeps the last playable frame's horizon.
    actors.rotation.set(0,0,0)
    actors.scale.setScalar(1)
    actors.position.set(0,0,0)
    if (g.fell) {
      const t = g.fall ?? 0
      Object.assign(fallPose,g)
      fallPose.ground = -Math.min(.6,3*t)
      fallPose.roll = 0
      cast(fallPose, dt)
      const x = g.x*3.4, y = g.y+.86
      const splash = g.splash && splashPoint(g)
      const size = splash ? 1 : 1-THREE.MathUtils.smoothstep(t,.23,.78)
      actors.scale.setScalar(size)
      actors.rotation.set(-t*7,.48*t,.53*t)
      if (splash) {
        const drift = THREE.MathUtils.smoothstep(t,0,.55)
        actors.rotation.set(-2.75*t,.52*t,.86*t)
        actors.position.set(THREE.MathUtils.lerp(x,splash.x,drift),y+.63*t-7.5*t*t,splash.z*drift)
      } else {
        actors.position.set(x*(1-t),size*(y+.31*Math.sin(Math.PI*t))-.13*t*t,fallDepth(g)*t)
      }
      actors.position.sub(pivot.set(x,y,0).multiplyScalar(size).applyQuaternion(actors.quaternion))
    } else cast(g, dt)
    renderer.render(scene, camera)
  }

  return {render, renderOpening}
}
