import * as THREE from 'three'
import {placeSection} from './curves.js'

function marker(mega) {
  // Bake the paint and treads together so there is just one surface above
  // the rails. Mipmaps keep the narrow tread cuts stable on the approach.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  const colour = mega ? '#8010f7' : '#006cff'
  c.fillStyle = colour
  c.fillRect(0, 0, 512, 512)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(256, 256)
    c.scale(side, 1)
    if (mega) {
      c.shadowColor = '#ffb2ff'
      c.shadowBlur = 24
      c.fillStyle = '#fffaff'
      c.fillRect(236, -264, 12, 528)
      c.shadowBlur = 0
    }

    // Mirrored sneaker soles, toes slightly out, with a break at the arch.
    c.translate(76, 0)
    c.scale(1, mega ? .94 : 1.16)
    c.rotate(.09)
    c.fillStyle = '#fff'
    c.fill(new Path2D('M-43 49C-42 7 -62 -11 -62 -73C-62 -141 -36 -177 0 -177C39 -177 62 -133 62 -77C62 -25 43 9 43 49Z M-45 59H45V126Q45 177 0 177Q-45 177 -45 126Z'))
    c.fillStyle = colour
    c.fill(new Path2D('M-30 49C-30 8 -48 -19 -48 -73C-48 -127 -29 -159 0 -159C30 -159 48 -122 48 -77C48 -30 30 6 30 49Z'))
    for (const y of [78, 111]) c.fillRect(-31, y, 62, 15)
    c.fillStyle = '#fff'
    for (const [y, w] of [[-136, 21], [-102, 35], [-68, 39], [-34, 34], [0, 26]]) {
      c.fillRect(-w, y, 2*w, 18)
    }
    c.restore()
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const plane = new THREE.PlaneGeometry(mega ? 3.2 : 3, 1).rotateX(-Math.PI/2)
  return new THREE.Mesh(plane, new THREE.MeshBasicMaterial({map}))
}

export function placeJumpMarker(acquire, g, o, zone) {
  const mega = o.type === 'gap'
  const mesh = acquire(mega ? 'megaPrints' : 'padPrints', () => marker(mega))
  placeSection(mesh, g.distance, o.x*3.4, o.z, -zone.entry, -zone.exit)
  mesh.scale.z *= zone.entry - zone.exit
  mesh.position.y = .018
  if (mega) {
    // One pulse at entry, back to deep violet by the centre of the soles.
    const pulse = o.z <= zone.entry ? THREE.MathUtils.smoothstep(o.z, zone.centre, zone.entry) : 0
    mesh.material.color.setRGB(1 + 1.8*pulse, 1 + 15*pulse, 1 + .2*pulse)
  }
}
