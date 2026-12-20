import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D, Vector3} from 'three'
import {track, streetLoop, placeSection} from './curves.js'

test('street block joins match lane positions and tangents across the loop', () => {
  for (const distance of [0, 48, 119.5, streetLoop-.01, streetLoop, 12345]) {
    for (const x of [-3.4, 0, 3.4]) {
      const origin = track(distance, x, 0)
      assert.equal(origin.x, x)
      assert.equal(origin.z, 0)
      assert.equal(origin.yaw, 0)
      const ahead = 48 - distance%48
      const block = track(distance, 0, ahead)
      const end = track((distance+ahead)%streetLoop, x, 48)
      const next = track(distance, x, ahead+48)
      const c = Math.cos(block.yaw), s = Math.sin(block.yaw)
      assert.ok(Math.abs(block.x+c*end.x+s*end.z-next.x) < 1e-9)
      assert.ok(Math.abs(block.z-s*end.x+c*end.z-next.z) < 1e-9)
      assert.ok(Math.abs(block.yaw+end.yaw-next.yaw) < 1e-9)
    }
  }
})

test('mixed carriage lengths stay inside their lane through both turns', () => {
  const mesh = new Object3D(), point = new Vector3()
  for (let distance=0; distance<streetLoop; distance++) {
    for (const x of [-3.4, 0, 3.4]) {
      for (const length of [9, 14, 22, 23, 24, 25, 26]) {
        placeSection(mesh, distance, x, 0, 0, length)
        mesh.updateMatrix()
        for (let d=0; d<=length; d++) {
          const ref = track(distance, x, d)
          point.set(0, 0, length/2-d).applyMatrix4(mesh.matrix)
          const offset = (point.x-ref.x)*Math.cos(ref.yaw) - (point.z-ref.z)*Math.sin(ref.yaw)
          assert.ok(Math.abs(offset)+1.51 < 1.7)
        }
      }
    }
  }
})
