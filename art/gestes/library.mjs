import { tsImport } from 'tsx/esm/api'
import * as front from './front.mjs'
import * as floor from './floor.mjs'
import * as standing from './standing.mjs'
import { strict, row, step } from './pilots.mjs'

const { moves } = await tsImport('../../src/moves.ts', import.meta.url)
const { extraMoves } = await tsImport('../../src/extraMoves.ts', import.meta.url)
// Repères historiques de la planche vectorielle. Le lecteur utilise désormais le modèle 3D.
const movementCovers = {
  strict: 2,
  row: 2,
  step: 0,
  goblet: 2,
  air: 2,
  split: 2,
  hinge1: 2,
  hinge: 2,
  boxer: 1,
  reach: 2,
  march: 2,
  climber: 1,
  pike: 2,
  tap: 2,
  beast: 2,
  cat: 1,
  lizard: 2,
  bridge: 2,
  hollow: 1,
  thruster: 2,
  shift: 2,
  wall: 0,
  rotate: 1,
  side: 2,
  breath: 0,
}
const illustrations = { strict, row, step, ...floor, ...front, ...standing }
export const library = Object.entries(movementCovers).map(([id, selected]) => ({
  id,
  selected,
  sheets: illustrations[id],
  ...moves[id],
}))
const all = library.map((m) => m.id).concat(Object.keys(extraMoves))
if (
  new Set(all).size !== all.length ||
  all.length !== Object.keys(moves).length ||
  all.some((k) => !moves[k])
)
  throw Error('Répartition des fiches incohérente')
