// Repeat a full left/right sweep with the four street blocks. Keep the
// forward component at ~unit speed by integrating 1 - lateralSpeed²/2.
// At this amplitude the arc length error is under 4 mm per 100 m.
export const streetLoop = 192
const frequency = 2 * Math.PI / streetLoop
const amplitude = 3.9
const slope = amplitude * frequency

function centre(s) {
  const phase = frequency*s
  const lateral = slope*Math.sin(phase)
  return {
    x: amplitude*Math.cos(phase),
    z: -s*(1-slope*slope/4) - slope*slope*Math.sin(2*phase)/(8*frequency),
    yaw: Math.atan2(lateral, 1-lateral*lateral/2)
  }
}

// Distance along the track and z ahead of the runner are both positive
// forwards. Return Three.js coordinates in the runner's tangent frame.
export function track(distance, x, z) {
  const s = distance % streetLoop
  const origin = centre(s), point = centre(s+z)
  const dx = point.x-origin.x, dz = point.z-origin.z
  const c = Math.cos(origin.yaw), t = Math.sin(origin.yaw)
  const yaw = point.yaw - origin.yaw
  return {
    x: c*dx - t*dz + x*Math.cos(yaw),
    z: t*dx + c*dz - x*Math.sin(yaw),
    yaw
  }
}

// Geometry is centred longitudinally. Scale along its length to span
// the two points, even on the inside and outside lanes of a bend.
export function placeBetween(mesh, near, far, length) {
  const dx = near.x-far.x, dz = near.z-far.z
  mesh.position.x = (near.x+far.x)/2
  mesh.position.z = (near.z+far.z)/2
  mesh.rotation.y = Math.atan2(dx, dz)
  mesh.scale.z = Math.hypot(dx, dz)/length
}

export function placeSection(mesh, distance, x, z, start, end) {
  const near = track(distance, x, z+start), far = track(distance, x, z+end)
  placeBetween(mesh, near, far, end-start)
  // Keep short sections joined exactly. For a long rigid tram, split
  // the error between its ends and midpoint (at most 18 cm for 26 m).
  if (end-start > 15) {
    const mid = track(distance, x, z+(start+end)/2)
    mesh.position.x = (mesh.position.x + mid.x)/2
    mesh.position.z = (mesh.position.z + mid.z)/2
  }
}
