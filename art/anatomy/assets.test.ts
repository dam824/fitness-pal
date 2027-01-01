import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { moves } from '../../src/moves'
import { map, names } from '../../src/anatomy'
import sharp from 'sharp'

test('Une carte et une planche de secours disponibles pour chaque fiche', async () => {
  assert.deepEqual(Object.keys(map).sort(), Object.keys(moves).sort())
  const used = new Set()
  for (const [id, m] of Object.entries(map)) {
    assert.ok(m.main.length > 0 && m.action.length > 20, id)
    assert.ok(Number.isFinite(m.angle))
    const zones = [...m.main, ...m.assist]
    assert.equal(zones.length, new Set(zones).size, id)
    for (const z of zones) {
      assert.ok(names[z], id)
      used.add(z)
    }
    const plate = await sharp('public/anatomy/' + id + '.webp').metadata()
    assert.equal(plate.width, 728, id)
    assert.equal(plate.height, 740, id)
    assert.equal(plate.hasAlpha, true, id)
  }
  assert.equal(used.size, Object.keys(names).length)
})
test('Le modèle local contient 13 380 sommets pondérés et des triangles valides', () => {
  const data = readFileSync('public/anatomy/atlas.bin')
  const n = data.readUInt32LE(0),
    triIndices = data.readUInt32LE(4)
  assert.equal(n, 13380)
  assert.equal(triIndices % 3, 0)
  assert.equal(data.byteLength, 8 + 17 * n + 2 * triIndices)
  const weights = 8 + 7 * n
  for (let i = 0; i < n; i++) {
    let sum = 0
    for (let j = 0; j < 10; j++) sum += data[weights + i * 10 + j]
    assert.ok(Math.abs(255 - sum) <= 5, 'pondération du sommet ' + i + ' = ' + sum)
  }
  for (let i = 0; i < triIndices; i++) assert.ok(data.readUInt16LE(8 + 17 * n + 2 * i) < n)
})
import { animated, pose, portrait } from '../../src/anatomy'
import { phaseImage } from '../../src/moves'
test('Toutes les vignettes et positions renvoient à un rendu local', async () => {
  assert.equal(new Set(animated).size, animated.length)
  for (const [id, m] of Object.entries(moves)) {
    const assets = [portrait(id), ...m.phases.map((_, i) => phaseImage(id, i))]
    if (animated.includes(id)) assets.push(pose(id))
    for (const asset of assets) {
      const meta = await sharp('public' + asset).metadata()
      assert.ok(meta.width >= 200 && meta.height >= 160, asset)
    }
  }
})

import { poseFor } from '../../src/anatomyRenderer'
import { frames, cycles } from '../../src/motion'
import { Vector3 } from 'three'

test('Chaque exercice possède une boucle 3D distincte, continue et sans inversion du maillage', () => {
  assert.deepEqual([...animated].sort(), Object.keys(moves).sort())
  assert.deepEqual(Object.keys(frames).sort(), Object.keys(cycles).sort())
  const fingerprints = new Set<string>()
  const reference = [
    [0, 113, 8],
    [0, 95, 0],
    [0, 173, 2],
    [18.82, 139.96, 2.14],
    [25.44, 115.41, 1.92],
    [28.07, 90.48, 9.67],
    [15.3, 50.7, 3.1],
    [19.6, 7.2, 1.9],
    [19, 0.2, 20],
    [27, 74, 14],
  ]
  for (const id of animated) {
    const sample = (phase: number) => {
      const p = poseFor(id, frames[id] ? phase : (1 - Math.cos(phase * Math.PI * 2)) / 2)
      const transforms = [...p.right, ...(p.left ?? p.right)]
      assert.equal(transforms.length, 20, id)
      return transforms.map((m, i) => {
        const det = m.determinant()
        assert.ok(
          det > 0.99 && det < 1.2 && m.elements.every(Number.isFinite),
          id + ' / articulation ' + i,
        )
        const [x, y, z] = reference[i % 10]
        return new Vector3(x, y, z).applyMatrix4(m)
      })
    }
    const start = sample(0)
    let previous = start,
      amplitude = 0
    const signature: number[] = []
    for (let i = 1; i <= 360; i++) {
      const frame = sample(i / 360)
      frame.forEach((v, j) => {
        const distance = v.distanceTo(start[j])
        amplitude = Math.max(amplitude, distance)
        assert.ok(v.distanceTo(previous[j]) < 18, id + ' discontinuité ' + i + ' / ' + j)
        if (i === 360) assert.ok(distance < 0.01, id + ' fin de boucle')
        if (i % 45 === 0) signature.push(...v.toArray().map((n) => Math.round(n * 10)))
      })
      previous = frame
    }
    assert.ok(amplitude > 1, id + ' immobile')
    const key = signature.join()
    assert.ok(!fingerprints.has(key), 'Animation dupliquée ' + id)
    fingerprints.add(key)
  }
})
test('Les accessoires suivent les mains pendant la traction et le développé', () => {
  for (const id of ['row', 'hinge1', 'thruster', 'goblet'])
    for (let i = 0; i < 101; i++) {
      const p = poseFor(id, i / 100)
      assert.ok(p.bell)
      const contact = new Vector3(25, 82.6, 11.8).applyMatrix4(p.right[9])
      const expected = p.bell.clone()
      if (id === 'thruster' || id === 'goblet') expected.add(new Vector3(8, -4, 0))
      assert.ok(contact.distanceTo(expected) < 0.1, id)
      if (id === 'row') assert.ok(p.bench && p.left)
    }
})
