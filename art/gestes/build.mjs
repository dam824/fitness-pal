import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { library } from './library.mjs'

const background = '#ebece8',
  gap = 6,
  size = 320,
  line = 320,
  width = 1440
const labels = [],
  grid = []
const raster = (source, width, height) =>
  sharp(Buffer.from(source), { density: 200 })
    .resize({ width, height, fit: 'contain', background })
    .flatten({ background })
    .png()
    .toBuffer()
const sheet = (width, height) => sharp({ create: { width, height, channels: 3, background: '#fff' } })
mkdirSync('qa', { recursive: true })
mkdirSync('art/gestes/svg', { recursive: true })
for (const [j, { id, name, sheets, selected, phases }] of library.entries()) {
  const title =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="44"><text font-family="sans-serif" font-weight="bold" font-size="21" x="12" y="30" fill="#1847ec">' +
    String(j + 1).padStart(2, '0') +
    '</text><text x="66" y="30" font-size="21" font-family="sans-serif" font-weight="bold" fill="#191e28">' +
    name +
    '</text></svg>'
  labels.push({ input: Buffer.from(title), top: j * line, left: 0 })
  const step = width / sheets.length
  for (const [i, svg] of sheets.entries()) {
    writeFileSync('art/gestes/svg/' + id + '-' + i + '.svg', svg)
    labels.push({ input: await raster(svg, step - gap, 227), top: j * line + 44, left: i * step + 3 })
    const caption =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      step +
      '" height="42"><text text-anchor="middle" x="' +
      step / 2 +
      '" y="24" font-family="sans-serif" font-size="15" fill="#202738">' +
      phases[i] +
      '</text></svg>'
    labels.push({ input: Buffer.from(caption), top: j * line + 271, left: i * step })
  }
  grid.push({
    input: await raster(sheets[selected], size - gap, size - gap),
    top: Math.floor(j / 5) * size + 3,
    left: (j % 5) * size + 3,
  })
}
await sheet(width, line * library.length)
  .composite(labels)
  .png()
  .toFile('qa/gestes.png')
await sheet(size * 5, size * 5)
  .composite(grid)
  .png()
  .toFile('qa/gestes-25.png')
