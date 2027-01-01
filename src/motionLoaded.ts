import { Matrix4, Vector3 } from 'three'
import type { Pose, Frame } from './motion'

// Le repère de l'atlas est exprimé en cm. Les deux chaînes travaillent sur le côté +X.
const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
const M = () => new Matrix4()
const rad = Math.PI / 180
const rx = (d: number) => M().makeRotationX(d * rad)
const ry = (d: number) => M().makeRotationY(d * rad)
const rz = (d: number) => M().makeRotationZ(d * rad)
const at = (p: Vector3, m: Matrix4) => p.clone().applyMatrix4(m)
const translate = (p: Vector3) => M().makeTranslation(p.x, p.y, p.z)
const anchored = (p: Vector3, target: Vector3, r: Matrix4) =>
  translate(target)
    .multiply(r)
    .multiply(M().makeTranslation(-p.x, -p.y, -p.z))
const pivot = (m: Matrix4, p: Vector3, r: Matrix4) => m.clone().multiply(anchored(p, p, r))
const weight = (phase: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (phase - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const hip = V(11, 93.3, -0.4),
  knee = V(15.3, 50.7, 3.1),
  ankle = V(19.6, 7.2, 1.9)
const shoulder = V(18.82, 139.96, 2.14),
  elbow = V(25.44, 115.41, 1.92),
  wrist = V(28.07, 90.48, 9.67)
const grip = V(25, 82.6, 11.8),
  neck = V(0, 150.4, 1.5)
const toe = V(19.6, 0.15, 20.3)
// Repère direct ajusté aux bords d'appui du pouce et de l'auriculaire du modèle.
const palmNormal = V(0.8264, 0.07975, 0.5574).normalize()
const fingers = V(0, -0.96, 0.28).projectOnPlane(palmNormal).normalize()
const palmFlat = M().makeBasis(palmNormal.clone().cross(fingers), palmNormal, fingers).transpose()

type Leg = { thigh: Matrix4; calf: Matrix4; foot: Matrix4 }
type Arm = { upper: Matrix4; lower: Matrix4; hand: Matrix4 }
type Trunk = { body: Matrix4; pelvis: Matrix4; head: Matrix4; clavicle: Matrix4 }
function rig(
  { body, pelvis, head, clavicle }: Trunk,
  { upper, lower, hand }: Arm,
  { thigh, calf, foot }: Leg,
) {
  return [body, pelvis, head, clavicle, upper, lower, thigh, calf, foot, hand]
}

// Le repère latéral évite une torsion du coude lorsque la charge dépasse la tête.
function basis(direction: Vector3) {
  const y = direction.normalize()
  const x = V(1, 0, 0).projectOnPlane(y).normalize()
  return M().makeBasis(x, y, x.clone().cross(y))
}
function segment(a: Vector3, b: Vector3, from: Vector3, to: Vector3) {
  const rest = basis(b.clone().sub(a))
  const pose = basis(to.clone().sub(from))
  return anchored(a, from, pose.multiply(rest.transpose()))
}
function solve(start: Vector3, end: Vector3, first: number, last: number, pole: Vector3) {
  const dir = end.clone().sub(start)
  const distance = dir.length()
  dir.normalize()
  const forward = (first * first - last * last + distance * distance) / (2 * distance)
  const height = Math.sqrt(Math.max(0, first * first - forward * forward))
  return start
    .clone()
    .addScaledVector(dir, forward)
    .addScaledVector(pole.projectOnPlane(dir).normalize(), height)
}
function reach(clavicle: Matrix4, hand: Matrix4, pole: Vector3): Arm {
  const a = at(shoulder, clavicle),
    b = at(wrist, hand)
  const e = solve(a, b, shoulder.distanceTo(elbow), elbow.distanceTo(wrist), pole)
  return { upper: segment(shoulder, elbow, a, e), lower: segment(elbow, wrist, e, b), hand }
}
function support(pelvis: Matrix4, foot: Matrix4, opening = 0): Leg {
  const h = at(hip, pelvis),
    a = at(ankle, foot)
  const k = solve(h, a, hip.distanceTo(knee), knee.distanceTo(ankle), V(opening, 0, 1))
  return { thigh: segment(hip, knee, h, k), calf: segment(knee, ankle, k, a), foot }
}
function upperBody(h: Vector3, lean: number, tilt: number, nod: number): Trunk {
  const body = anchored(hip, h, rx(lean))
  const pelvis = anchored(hip, h, rx(tilt))
  return { body, pelvis, head: pivot(body, neck, rx(nod)), clavicle: body }
}
function bend(shin: number, thighAngle: number, lean: number, nod: number) {
  const foot = M()
  const calf = pivot(foot, ankle, rx(shin))
  const thigh = pivot(calf, knee, rx(thighAngle - shin))
  const trunk = upperBody(at(hip, thigh), lean, thighAngle + 0.58 * (lean - thighAngle), nod)
  return { trunk, leg: { foot, calf, thigh } }
}
function swing(clavicle: Matrix4, angle: number, flex = 0): Arm {
  const upper = anchored(shoulder, at(shoulder, clavicle), rx(angle))
  const lower = pivot(upper, elbow, rx(11 - flex))
  const hand = pivot(lower, wrist, rx(-7))
  return { upper, lower, hand }
}

// Un bras sert d'appui, l'autre tire le coude en direction du bassin.
// Le centre de la poignée suit la paume et ne reçoit aucune animation indépendante.
function row(phase: number): Pose {
  const pull = weight(phase, 0, 0.4) - weight(phase, 0.56, 0.99)
  const { trunk, leg } = bend(9, -36, 70, -6)
  const fixed = reach(trunk.clavicle, anchored(wrist, V(25, 54.95, 54), palmFlat), V(0.23, 0, -1))
  const a = at(shoulder, trunk.clavicle)
  const elbowAngle = rad * (2 + 106 * pull)
  const reachYZ = Math.sqrt(shoulder.distanceToSquared(elbow) - 7 ** 2)
  const e = a.clone().add(V(7, -reachYZ * Math.cos(elbowAngle), -reachYZ * Math.sin(elbowAngle)))
  const w = e.clone().add(V(4.5, -Math.sqrt(elbow.distanceToSquared(wrist) - 4.5 ** 2 - 6.1 ** 2), 6.1))
  const hand = anchored(wrist, w, rx(9).multiply(ry(90)))
  const arm = { upper: segment(shoulder, elbow, a, e), lower: segment(elbow, wrist, e, w), hand }
  return {
    right: rig(trunk, arm, leg),
    left: rig(trunk, fixed, leg),
    bell: at(grip, hand),
    bench: [-25, 52, 61, 28, 52, 45],
  }
}

// Pied avant à plat, arrière en béquille sur la pointe. L'épaule chargée reste à l'aplomb du poignet.
function staggered(phase: number): Pose {
  const t = weight(phase, 0, 0.49) - weight(phase, 0.56, 1)
  const { trunk, leg } = bend(5 + 3 * t, -8 - 27 * t, 5 + 46 * t, -4 * t)
  const rearFoot = anchored(toe, V(19.6, 0.15, -15), rx(44))
  const rear = support(trunk.pelvis, rearFoot, 0.06)
  const a = at(shoulder, trunk.clavicle)
  const w = a.clone().add(V(8 - 3 * t, -50.55, 7 - 4 * t))
  const arm = reach(trunk.clavicle, anchored(wrist, w, rx(9).multiply(ry(90))), V(0.18, 0, -1))
  return {
    right: rig(trunk, arm, rear),
    left: rig(trunk, swing(trunk.clavicle, -6), leg),
    bell: at(grip, arm.hand),
  }
}

// Les mains entourent les branches latérales de la poignée. La trajectoire passe
// devant le visage puis revient à la verticale des épaules à la fin de la poussée.
function squat(phase: number, press: boolean): Pose {
  const down = press
    ? weight(phase, 0, 0.32) - weight(phase, 0.34, 0.57)
    : weight(phase, 0, 0.5) - weight(phase, 0.55, 1)
  const up = press ? weight(phase, 0.465, 0.68) - weight(phase, 0.75, 0.98) : 0
  const { trunk, leg } = bend(25 * down, -66 * down, 23 * down, -10 * down)
  const feet = support(trunk.pelvis, pivot(leg.foot, ankle, ry(9)), 0.19)
  trunk.clavicle = pivot(trunk.body, V(1.5, 141, 2.5), rz(8 * up))
  const bell = at(V(0, 141, 27), trunk.body)
  bell.y += 63.9 * up
  bell.z += 9 * Math.sin(Math.PI * up) - 21 * weight(up, 0.69, 1)
  const contact = bell.clone().add(V(8, -4, 0))
  const hand = anchored(grip, contact, rx(-97 - 62 * up))
  const arms = reach(trunk.clavicle, hand, V(0.08 + 0.74 * up, -1, 0.18 + 0.5 * up))
  return { right: rig(trunk, arms, feet), bell }
}

// Les phases gauche et droite partagent la même courbe, décalée d'un demi-cycle.
// En simple appui, le bassin se déplace du côté du pied porteur.
function alternating(phase: number, lunge: boolean): Pose {
  const reverse = phase >= 0.5
  const s = phase * 2 - (reverse ? 1 : 0)
  const lift = Math.sin(Math.PI * s) ** 2
  const step = weight(s, 0, 0.24) - weight(s, 0.76, 1)
  const depth = weight(s, 0.21, 0.49) - weight(s, 0.54, 0.79)
  const slide = lunge ? 9 * step - 6 * depth : 12 * lift
  const release = lunge ? Math.sin(Math.PI * step) : lift
  const h = lunge
    ? V(11, 93.2 - 15 * step - 24 * depth, -0.4 - 19 * step - 9 * depth)
    : V(11, 93.1 - 0.35 * lift, -0.4 + 1 * lift)
  const forward = lunge ? 7 * step + 6 * depth : 0
  const floating = upperBody(
    h.clone().add(V(-slide, 0, 0)),
    forward,
    lunge ? -5 * depth : 0,
    -forward * 0.6,
  )
  const fixed = upperBody(
    h.clone().add(V(slide, 0, 0)),
    forward,
    lunge ? -5 * depth : 0,
    -forward * 0.6,
  )
  const movingFoot = lunge
    ? anchored(toe, V(16, 0.15 + 7 * release, 20.3 - 91 * step), rx(64 * step))
    : anchored(ankle, V(16, 7.2 + 10 * lift, 1.9 + 10 * lift), rx(7 * lift))
  const loadedLeg = support(fixed.pelvis, anchored(ankle, V(16, 7.2, 1.9), M()))
  const freeLeg = support(floating.pelvis, movingFoot)
  const backArm = swing(floating.clavicle, lunge ? -16 * step : 21 * lift, lunge ? 24 * step : 7 * lift)
  const frontArm = swing(fixed.clavicle, lunge ? 16 * step : -25 * lift, lunge ? 5 * step : 24 * lift)
  const active = rig(floating, backArm, freeLeg)
  const resting = rig(fixed, frontArm, loadedLeg)
  return reverse ? { right: resting, left: active } : { right: active, left: resting }
}

export const loaded: Record<string, (phase: number) => Pose> = {
  row,
  goblet: (p) => squat(p, false),
  hinge1: staggered,
  thruster: (p) => squat(p, true),
  split: (p) => alternating(p, true),
  march: (p) => alternating(p, false),
}
export const loadedFrames: Record<string, Frame> = {
  row: { angle: 69, span: 140, y: 54, z: 24, alt: 57, duration: 4500, poster: 0.46, width: 154 },
  goblet: { angle: 51, span: 189, y: 88, z: 9, alt: 26, duration: 4400, poster: 0.48, width: 126 },
  hinge1: { angle: 76, span: 190, y: 86, z: -1, alt: 28, duration: 4700, poster: 0.5, width: 130 },
  thruster: { angle: 57, span: 217, y: 103, z: 12, alt: 30, duration: 5500, poster: 0.68, width: 141 },
  split: { angle: 67, span: 192, y: 87, z: -20, alt: 32, duration: 7000, poster: 0.25, width: 172 },
  march: { angle: 42, span: 190, y: 88, z: 5, alt: 26, duration: 2800, poster: 0.25, width: 132 },
}
