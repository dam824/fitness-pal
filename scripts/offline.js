import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist-v4', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => (f.parentPath + '/' + f.name).slice(7))
  .filter((f) => f != '/sw.js')
  .sort()
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(readFileSync('dist-v4' + f))
const core = files.filter(
  (f) =>
    !f.startsWith('/food/') &&
    !f.startsWith('/licences/') &&
    (!f.startsWith('/portraits/') || f.endsWith('-pose.webp')),
)
const sw = readFileSync('scripts/worker.js', 'utf8')
writeFileSync(
  'dist-v4/sw.js',
  'const version="elan-' +
    hash.digest('hex').slice(0, 16) +
    '",core=' +
    JSON.stringify(core) +
    ';\n' +
    sw,
)
