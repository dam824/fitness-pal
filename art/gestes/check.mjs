import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
import { library } from './library.mjs'

assert.equal(library.length, 25)
const expected = new Set()
for (const movement of library) {
  const { id, selected, sheets, phases, tips } = movement
  assert.ok(tips.length > 0 && tips.length <= 3, id)
  assert.ok(sheets.length >= 2 && sheets.length <= 4, id)
  assert.equal(phases.length, sheets.length, id)
  assert.ok(selected < sheets.length, id)
  assert.equal(new Set(sheets).size, sheets.length, id)
  for (const key of [
    'name',
    'category',
    'breath',
    'muscles',
    'tempo',
    'error',
    'easy',
    'hard',
    'unit',
  ]) {
    assert.ok(movement[key]?.trim(), id + ' • ' + key)
  }
  let camera
  for (const [i, source] of sheets.entries()) {
    const file = id + '-' + i + '.svg'
    expected.add(file)
    const actual = readFileSync('art/gestes/svg/' + file, 'utf8')
    assert.ok(actual === source, file + ' à régénérer avec node art/gestes/build.mjs')
    assert.doesNotMatch(actual, /NaN|undefined|<script|<image|href=|Infinity/, file)
    const view = actual.match(/viewBox="([^"]+)"/)[1]
    camera ??= view
    assert.equal(view, camera, file)
    const [, top, width, height] = view.split(' ').map(Number)
    const raw = await sharp(Buffer.from(actual)).ensureAlpha().extractChannel(3).raw().toBuffer()
    // Les ombres et la ligne de sol sont exclues par le seuil d’opacité.
    let last = 0,
      painted = 0
    for (const [index, alpha] of raw.entries()) {
      if (alpha < 200) continue
      const x = index % width,
        y = Math.floor(index / width)
      assert.ok(x >= 3 && x < width - 3 && y >= 3 && y < height - 3, file + ' coupé')
      painted++
      last = y + top
    }
    assert.ok(painted > 2500, file + ' trop peu de détail')
    assert.ok(last >= 285 && last <= 291, file + ' vérifier le contact au sol, y = ' + last)
  }
}
assert.deepEqual(new Set(readdirSync('art/gestes/svg').filter((f) => f.endsWith('.svg'))), expected)
console.log(library.length + ' mouvements et ' + expected.size + ' positions vérifiés.')
