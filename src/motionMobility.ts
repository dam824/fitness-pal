import { Matrix4, Vector3, Quaternion } from 'three'
import type { Pose, Frame } from './motion'

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const matrix = () => new Matrix4()
const rad = Math.PI / 180
const rx = (angle: number) => matrix().makeRotationX(angle * rad)
const ry = (angle: number) => matrix().makeRotationY(angle * rad)
const rz = (angle: number) => matrix().makeRotationZ(angle * rad)
const t = (x: number, y: number, z: number) => matrix().makeTranslation(x, y, z)
const pos = (p: Vector3, m: Matrix4) => p.clone().applyMatrix4(m)
function anchor(p: Vector3, q: Vector3, rotation: Matrix4) {
  return t(q.x, q.y, q.z)
    .multiply(rotation)
    .multiply(t(-p.x, -p.y, -p.z))
}
function turn(m: Matrix4, p: Vector3, rotation: Matrix4) {
  return m.clone().multiply(anchor(p, p, rotation))
}
const shoulder = v(18.82, 139.96, 2.14),
  elbow = v(25.44, 115.41, 1.92),
  wrist = v(28.07, 90.48, 9.67)
const hip = v(11, 93.3, -0.4),
  knee = v(15.3, 50.7, 3.1),
  ankle = v(19.6, 7.2, 1.9)
const core = v(0, 106, 0),
  neck = v(0, 150, 1)
const ease = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
const wave = (u: number) => ease(u * 2) * ease(2 - 2 * u)
function align(a: Vector3, b: Vector3, c: Vector3, d: Vector3) {
  const q = new Quaternion().setFromUnitVectors(
    b.clone().sub(a).normalize(),
    d.clone().sub(c).normalize(),
  )
  return anchor(a, c, matrix().makeRotationFromQuaternion(q))
}
// Deux segments articulés à longueur constante, avec un pôle de flexion
// choisi pour chaque activité. Le poignet ou la cheville sert de point cible.
function chain(a: Vector3, b: Vector3, c: Vector3, start: Vector3, target: Vector3, pole: Vector3) {
  const line = target.clone().sub(start),
    length = line.length()
  const u = a.distanceTo(b),
    l = b.distanceTo(c)
  const d = (length * length + u * u - l * l) / (2 * length)
  line.normalize()
  const joint = start
    .clone()
    .addScaledVector(line, d)
    .addScaledVector(pole.projectOnPlane(line).normalize(), Math.sqrt(Math.max(0, u * u - d * d)))
  return [align(a, b, start, joint), align(b, c, joint, target)]
}
function legs(base: Matrix4, x = 19.6, z = 1.9, yaw = 0) {
  const dest = v(x, 7.2, z)
  return [...chain(hip, knee, ankle, pos(hip, base), dest, v(0.1, 0, 1)), anchor(ankle, dest, ry(yaw))]
}
function arms(base: Matrix4, dest: Vector3, pole: Vector3) {
  const [upper, lower] = chain(shoulder, elbow, wrist, pos(shoulder, base), dest, pole)
  return [upper, lower, lower]
}
// Oriente les doigts en conservant le côté de la paume au contact du torse.
function palm(at: Vector3, direction: Vector3, outside: Vector3) {
  function basis(f: Vector3, n: Vector3) {
    const z = f.normalize(),
      x = n.projectOnPlane(z).normalize()
    return matrix().makeBasis(x, z.clone().cross(x), z)
  }
  const rest = basis(v(0, -0.96, 0.28), v(0.98, 0.06, 0.24))
  return anchor(wrist, at, basis(direction, outside).multiply(rest.transpose()))
}
function build(body: Matrix4, base: Matrix4, arm: Matrix4[], leg: Matrix4[], head = body) {
  return [body, base, head, body, arm[0], arm[1], ...leg, arm[2]]
}
function pair(part: (side: number) => Matrix4[]): Pose {
  return { right: part(1), left: part(-1) }
}

function boxer(u: number): Pose {
  const punch = wave(u * 2) - wave(u * 2 - 1)
  return pair((s) => {
    const a = Math.max(0, s * punch)
    const base = t(0, -3.3, 0)
    const body = turn(base, core, ry(-s * punch * 22))
    const root = pos(shoulder, body)
    const guard = v(12, 144, 18)
    const extension = root.clone().add(v(-11, 5, 49.5))
    const dest = guard.lerp(extension, a)
    const arm = arms(body, dest, v(0.64, -1, -0.28))
    return build(body, base, arm, legs(base, 17, 1.9 + s * 16, 8), turn(body, neck, ry(s * punch * 18)))
  })
}
function shift(u: number): Pose {
  const travel = wave(u * 2) - wave(u * 2 - 1),
    depth = Math.abs(travel)
  return pair((s) => {
    const base = t(s * 25 * travel, -7.2 - depth * 21, -1 - 17 * depth)
    const pelvis = turn(base, v(0, 93, 0), rx(12 * depth))
    const body = turn(base, v(0, 93, 0), rx(29 * depth))
    const w = pos(v(4.4, 125, 23), body)
    const arm = arms(body, w, v(0.67, -1, 0))
    arm[2] = palm(w, v(-0.17, 1, 0), v(1, 0, 0))
    return build(body, pelvis, arm, legs(base, 43, 1.9, 14), turn(body, neck, rx(-depth * 15)))
  })
}
function wall(u: number): Pose {
  const lift = wave(u)
  const base = t(0, -3, 0)
  const upper = turn(base, shoulder, rz(52 + 75 * lift).multiply(rx(2)))
  const lower = anchor(elbow, pos(elbow, upper), rz(172 - 10 * lift).multiply(rx(16)))
  const hand = turn(lower, wrist, rx(-13))
  return { right: build(base, base, [upper, lower, hand], legs(base, 17, 20)) }
}
function rotate(u: number): Pose {
  const yaw = 44 * Math.sin(u * Math.PI * 2)
  return pair((s) => {
    const base = t(0, -1.2, 0)
    const body = turn(base, core, ry(yaw * s))
    const w = pos(v(-4, 132 + s * 3, 14), body)
    const arm = arms(body, w, pos(v(0.4, -1, 0.6), ry(yaw * s)))
    // Avant-bras superposés devant le sternum, mains vers les deltoïdes.
    arm[2] = palm(
      w,
      pos(v(-14, 6, -6.5), body).sub(pos(v(0, 0, 0), body)),
      pos(v(-0.3, 0, 1), ry(yaw * s)),
    )
    return build(body, base, arm, legs(base))
  })
}
function side(u: number): Pose {
  const part = (u * 2) % 1
  const lift = ease(part / 0.22) * ease((1 - part) / 0.22)
  const bend = ease((part - 0.18) / 0.28) * ease((0.82 - part) / 0.28)
  return pair((s) => {
    const active = (u < 0.5 ? 1 : -1) * s
    const base = matrix()
    const body = turn(base, core, rz(active * 26 * bend))
    const upper = turn(body, shoulder, rz(active === 1 ? 162 * lift : 18 * bend))
    const lower = turn(
      upper,
      elbow,
      rz(active === 1 ? 12 * lift : 0).multiply(rx(active === 1 ? 15 * lift : 0)),
    )
    const hand = turn(lower, wrist, rx(active === 1 ? -13 * lift : 0))
    return build(body, base, [upper, lower, hand], [base, base, base])
  })
}
function breath(u: number): Pose {
  // Inspiration plus courte que l'expiration. Les mains accompagnent les côtes.
  const b = u < 0.42 ? ease(u / 0.42) : ease((1 - u) / 0.58)
  const base = matrix()
  const body = turn(base, v(0, 114, 0), matrix().makeScale(1 + 0.068 * b, 1 + 0.012 * b, 1 + 0.094 * b))
  const w = pos(v(17, 119, 7), body)
  const arm = arms(body, w, v(0.55, -1, -0.4))
  arm[2] = palm(w, v(-15, 1, 4), v(0, 0, 1))
  return { right: build(body, base, arm, [base, base, base], t(0, 0.45 * b, 0)) }
}

export const mobility: Record<string, (phase: number) => Pose> = {
  boxer,
  shift,
  wall,
  rotate,
  side,
  breath,
}
export const mobilityFrames: Record<string, Frame> = {
  boxer: { angle: -55, span: 187, y: 86, z: 15, alt: 29, duration: 2600, poster: 0.25, width: 134 },
  shift: { angle: 18, span: 185, y: 85, z: 0, alt: 31, duration: 7200, poster: 0.25, width: 124 },
  wall: { angle: 24, span: 214, y: 100, z: 8, alt: 18, duration: 5100, poster: 0.28, width: 149 },
  rotate: { angle: -5, span: 188, y: 88, z: 4, alt: 38, duration: 6900, poster: 0.25, width: 102 },
  side: { angle: -6, span: 227, y: 107, z: 3, alt: 18, duration: 9200, poster: 0.25, width: 183 },
  breath: { angle: 18, span: 191, y: 89, z: 3, alt: 21, duration: 8100, poster: 0.42, width: 105 },
}
