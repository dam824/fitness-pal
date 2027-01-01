import type { Matrix4, Vector3 } from 'three'
import { loaded, loadedFrames } from './motionLoaded'
import { floorMoves, floorFrames } from './motionFloor'
import { mobility, mobilityFrames } from './motionMobility'

// Centimètres, Y vers le haut, +Z vers l'avant. Les deux chaînes travaillent
// sur le demi-maillage +X. La réflexion de gauche est appliquée après déformation.
export type Pose = {
  right: Matrix4[]
  left?: Matrix4[]
  bell?: Vector3
  bench?: [number, number, number, number, number, number]
}
export type Frame = {
  angle: number
  span: number
  y: number
  z: number
  alt?: number
  duration: number
  poster: number
  width?: number
}
export const cycles: Record<string, (phase: number) => Pose> = { ...loaded, ...floorMoves, ...mobility }
export const frames: Record<string, Frame> = { ...loadedFrames, ...floorFrames, ...mobilityFrames }
