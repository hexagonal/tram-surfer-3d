import * as THREE from 'three'

// MeshToonMaterial samples the ramp at (N · L + 1) / 2. Nearest filtering
// keeps the divide between sky-lit shadow, midtone and sunlight crisp.
const ramp = new THREE.DataTexture(new Uint8Array([
  0, 0, 0, 0, 0, 0, 0, 0, 150, 150, 150, 255, 255, 255, 255, 255
]), 16, 1, THREE.RedFormat)
ramp.needsUpdate = true

const palette = new Map()
export function toon(color) {
  const key = color?.isColor ? color.getHex() : color
  if (!palette.has(key)) {
    palette.set(key, new THREE.MeshToonMaterial({ color, gradientMap: ramp }))
  }
  return palette.get(key)
}

const ink = new THREE.MeshBasicMaterial({ color: 0x140d22, side: THREE.BackSide })
export function outline(mesh, thickness = 0.02) {
  const { geometry, scale } = mesh
  if (!geometry.boundingBox) geometry.computeBoundingBox()

  // Grow about the geometry's actual centre, including off-centre pivots.
  // Sharing the geometry also lets static scenery batch the ink separately.
  const shell = new THREE.Mesh(geometry, ink)
  const size = geometry.boundingBox.getSize(new THREE.Vector3()).multiply(scale)
  const center = geometry.boundingBox.getCenter(new THREE.Vector3())
  for (const axis of ['x', 'y', 'z']) {
    if (size[axis]) shell.scale[axis] += 2 * thickness / Math.abs(size[axis])
  }
  shell.position.copy(center).sub(center.multiply(shell.scale))
  mesh.add(shell)
  return mesh
}
