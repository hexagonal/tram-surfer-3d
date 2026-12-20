import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const ink = 0x151027, white = 0xfff5d9, skin = 0xffb568, tongue = 0xff5781
export const scarlet = 0xff2817, crimson = 0xa70d25, teal = 0x00c1a2, pine = 0x00675f
export const gold = 0xff9c08, cream = 0xffdf92, sides = [-1, 1]

export function joint(parent, x = 0, y = 0, z = 0) {
  const j = new T.Group()
  parent.add(j)
  j.position.set(x, y, z)
  return j
}

// Bake the shapes in joint space so each bone has one fill and one ink pass.
export function shape(j, geometry, color, x, y, z) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.translate(x, y, z)
  const c = new T.Color(color)
  const rgb = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  ;(j.parts ??= []).push(g)
}

export function oval(j, c, x, y, z, w, h, d, tilt = 0) {
  shape(j, new T.SphereGeometry(1, 12, 8).scale(w, h, d).rotateX(tilt), c, x, y, z)
}

export function block(j, c, x, y, z, w, h, d, angle = 0) {
  shape(j, new RoundedBoxGeometry(w, h, d, 1, .024).rotateZ(angle), c, x, y, z)
}

// Taper between two points. A zero end radius gives a swept lock of hair.
export function taper(j, c, r, end, x, y, z, a, b, d) {
  const dir = new T.Vector3(a-x, b-y, d-z)
  const g = new T.CylinderGeometry(end, r, dir.length(), 9)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
  shape(j, g, c, (x+a)/2, (y+b)/2, (z+d)/2)
}
