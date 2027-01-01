import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Pose, Frame } from './motion'

// Toutes les distances sont exprimées en centimètres dans le repère du maillage.
const rad = Math.PI / 180
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const rx = (a: number) => new Matrix4().makeRotationX(a * rad)
const ry = (a: number) => new Matrix4().makeRotationY(a * rad)
const rz = (a: number) => new Matrix4().makeRotationZ(a * rad)
const pos = (a: Vector3, m: Matrix4) => a.clone().applyMatrix4(m)
const hip = v(11, 93.3, -0.4),
  axis = v(0, 93.3, -0.4)
const knee = v(15.3, 50.7, 3.1),
  ankle = v(19.6, 7.2, 1.9)
const shoulder = v(18.82, 139.96, 2.14),
  elbow = v(25.44, 115.41, 1.92),
  wrist = v(28.07, 90.48, 9.67)
const neck = v(0, 150.4, 1.5)
const floorHand = v(19.4, 3.2, 46)
const straightFoot = v(19.6, 20.6, -82.75)
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ramp = (t: number, a: number, b: number) => {
  const u = clamp((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const blend = (from: Matrix4, to: Matrix4, t: number) =>
  new Matrix4().makeRotationFromQuaternion(
    new Quaternion().setFromRotationMatrix(from).slerp(new Quaternion().setFromRotationMatrix(to), t),
  )
function place(origin: Vector3, target: Vector3, rotation: Matrix4) {
  return new Matrix4()
    .makeTranslation(target.x, target.y, target.z)
    .multiply(rotation)
    .multiply(new Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z))
}
function align(start: Vector3, end: Vector3, a: Vector3, b: Vector3) {
  const turn = new Quaternion().setFromUnitVectors(
    end.clone().sub(start).normalize(),
    b.clone().sub(a).normalize(),
  )
  return place(start, a, new Matrix4().makeRotationFromQuaternion(turn))
}
// Le coude ou le genou se déplace sur le cercle d'intersection des deux
// sphères de portée. Les longueurs ne changent pas en changeant d'appui.
function hinge(a: Vector3, b: Vector3, u: number, l: number, dir: Vector3) {
  const ab = b.clone().sub(a)
  const length = ab.length()
  ab.normalize()
  const distance = (u * u - l * l + length * length) / (2 * length)
  const offset = Math.sqrt(Math.max(0, u * u - distance * distance))
  return a
    .clone()
    .addScaledVector(ab, distance)
    .addScaledVector(dir.projectOnPlane(ab).normalize(), offset)
}
const finger = v(0, -0.96, 0.28).normalize()
const outside = v(0.98, 0.06, 0.24).projectOnPlane(finger).normalize()
const palm = new Matrix4().makeBasis(outside.clone().cross(finger), outside, finger).transpose()
function support(body: Matrix4, target = floorHand, hand = palm, hint = v(0.3, 0, -1)) {
  const s = pos(shoulder, body)
  const e = hinge(s, target, shoulder.distanceTo(elbow), elbow.distanceTo(wrist), hint)
  return [align(shoulder, elbow, s, e), align(elbow, wrist, e, target), place(wrist, target, hand)]
}
function footChain(h: Vector3, a: Vector3, pitch: number, flare = 0) {
  const dir = v(flare, a.z - h.z, h.y - a.y)
  const k = hinge(h, a, hip.distanceTo(knee), knee.distanceTo(ankle), dir)
  return [align(hip, knee, h, k), align(knee, ankle, k, a), place(ankle, a, rx(pitch))]
}
function assembly(torso: Matrix4, pelvis: Matrix4, head: number, arms: Matrix4[], legs: Matrix4[]) {
  const neckPose = torso.clone().multiply(place(neck, neck, rx(head)))
  return [torso, pelvis, neckPose, torso, arms[0], arms[1], ...legs, arms[2]]
}
function pair(side: (sign: number) => Matrix4[]): Pose {
  return { right: side(1), left: side(-1) }
}
// Deux demi-cycles identiques. La main ou le pied revient à son appui
// avant que le membre opposé commence à se déplacer.
function alternate(t: number, side: (u: number, active: boolean) => Matrix4[]): Pose {
  const sign = t < 0.5 ? 1 : -1
  const u = 0.25 - Math.abs((t % 0.5) - 0.25)
  return pair((s) => side(u, sign === s))
}

function climber(t: number) {
  return alternate(t, (u, active) => {
    const drive = ramp(u, 0.016, 0.232),
      k = active ? drive : 0
    const h = v(
      (active ? -1 : 1) * drive,
      44.4 + 0.55 * drive + 4.5 * Math.sin(Math.PI * drive),
      -1.6 * Math.sin(Math.PI * drive),
    )
    const torso = place(axis, h, rx(75.2 + 0.65 * drive + 5.4 * Math.sin(Math.PI * drive)))
    const a = straightFoot.clone().lerp(v(17, 21, -4), k)
    a.y += 4 * Math.sin(k * Math.PI)
    a.x += 3 * Math.sin(k * Math.PI)
    return assembly(
      torso,
      torso,
      -3,
      support(torso),
      footChain(pos(hip, torso), a, 75 - 41 * k, 12 * Math.sin(Math.PI * k)),
    )
  })
}
function touch(t: number, bear: boolean) {
  return alternate(t, (u, active) => {
    const load = ramp(u, 0, 0.136)
    const lift = active ? ramp(u, 0.049, 0.229) : 0
    const h = v((active ? -1 : 1) * load * 4.2, bear ? 53.7 : 44.4, bear ? -0.8 : 0)
    const torso = place(axis, h, rx(bear ? 86.3 : 75.2))
    const a = bear ? v(16, 20.6, -43) : v(24, 20.6, -81.5)
    const legs = footChain(pos(hip, torso), a, 75)
    const pelvis = bear ? place(axis, h, rx(61)) : torso
    const target = floorHand.clone().lerp(v(-8, 36.5, 55), lift)
    target.y += 1.8 * Math.sin(lift * Math.PI)
    target.z += 2 * Math.sin(lift * Math.PI)
    const hand = rz(-30 * lift)
      .multiply(ry(-103 * lift))
      .multiply(rz(-179 * lift))
      .multiply(palm)
    const arms = support(torso, target, hand, v(0.24, -1.2 * lift, -1))
    return assembly(torso, pelvis, -5, arms, legs)
  })
}

function cat(t: number) {
  const round = ramp(Math.min(t, 1 - t), 0.023, 0.46)
  const h = v(0, 46.94, -0.7)
  const pelvis = place(axis, h, rx(74 - 52 * round))
  const lumbar = v(0, 103, 0)
  const torso = place(lumbar, pos(lumbar, pelvis), rx(79.3 + 10 * round))
  const legs = footChain(pos(hip, pelvis), v(16, 6.8, -44), 145)
  const arms = support(torso, v(19.4, 3.2, 45.3))
  return { right: assembly(torso, pelvis, -3 + 31 * round, arms, legs) }
}

// Pas arrière décomposés. Les mains sont fixées avant que le premier
// pied ne quitte le sol. Le premier pied reculé est le premier ramené.
function step(t: number) {
  const u = Math.min(t, 1 - t)
  const down = ramp(u, 0.018, 0.218)
  const crouch = ramp(u, 0.218, 0.476)
  const passage = Math.sin(Math.PI * (ramp(u, 0.226, 0.336) + ramp(u, 0.35, 0.47))) ** 2
  const h = v(
    0,
    92.5 - 43.5 * down - 4.6 * crouch + 3 * passage,
    24 * (1 - down) - 1.4 * down + 1.4 * crouch - 0.9 * passage,
  )
  const pitch = down * 80.3 - 5.1 * crouch + 3.7 * passage
  const torso = place(axis, h, rx(pitch))
  const pelvis = place(axis, h, rx(down * 43 + 32.2 * crouch))
  const s = pos(shoulder, torso)
  const w = wrist
    .clone()
    .sub(shoulder)
    .lerp(v(-0.3, -51.2, 1), down)
  const floor = v(18.5, 3.2, 46)
  const extra = Math.sin(Math.PI * down)
  w.z += 16 * extra
  w.x -= 8 * extra
  const target = s
    .clone()
    .add(w.setLength(51.24))
    .lerp(floor, ramp(down, 0.991, 1))
  const arms = support(torso, target, blend(new Matrix4(), palm, ramp(down, 0.44, 1)))
  return pair((sign) => {
    const first = t < 0.5 ? sign < 0 : sign > 0
    const back = first ? ramp(u, 0.226, 0.336) : ramp(u, 0.35, 0.47)
    const start = v(25, 7.2, 25.9)
    const a = start.lerp(straightFoot, back)
    a.y += 10 * Math.sin(Math.PI * back)
    a.x += 5 * Math.sin(Math.PI * back)
    const legs = footChain(
      pos(hip, pelvis),
      a,
      75 * back,
      18 * (1 - back) * down + 15 * Math.sin(Math.PI * back),
    )
    return assembly(torso, pelvis, -21 * down + 16 * crouch, arms, legs)
  })
}

function lizard(t: number) {
  return alternate(t, (u, active) => {
    const advance = ramp(u, 0.007, 0.117),
      open = ramp(u, 0.129, 0.229)
    const side = active ? 1 : -1
    const passage = Math.sin(Math.PI * advance) ** 2
    const h = v(
      -2.8 * side * open,
      44.4 - 6.5 * advance + 3.5 * passage,
      1.6 * advance - 0.6 * open - 1.6 * passage,
    )
    const lumbar = v(0, 103, 0)
    const pelvis = place(axis, h, rx(75.2 - 20 * advance).multiply(ry(8 * side * open)))
    const anchorSpine = pos(lumbar, pelvis)
    const contactSide = pos(shoulder.clone().sub(lumbar), ry(-60 * open))
    const radius = Math.hypot(contactSide.y, contactSide.z)
    const pitch =
      (Math.acos((54.15 - anchorSpine.y) / radius) - Math.atan2(contactSide.z, contactSide.y)) / rad
    const torso = place(lumbar, anchorSpine, rx(pitch).multiply(ry(60 * side * open)))
    const k = active ? advance : 0
    const a = straightFoot.clone().lerp(v(35, 7.2, 42), k)
    a.x += 10 * Math.sin(k * Math.PI)
    a.y += 8 * Math.sin(k * Math.PI)
    const legs = footChain(pos(hip, pelvis), a, 75 * (1 - k), k * 14 + 31 * Math.sin(k * Math.PI))
    const anchor = v(16, 3.2, 46)
    let arms = support(torso, anchor)
    if (active && open > 0) {
      // L'ouverture est un arc dans le plan des épaules. L'avant-bras
      // suit le même arc et le poignet se déplie dès la levée de la main.
      const s = pos(shoulder, torso)
      const yaw = 73 * (1 - ramp(open, 0.14, 0.83))
      const arc = ry(-yaw)
        .multiply(rz(177 * open))
        .multiply(ry(yaw))
      const neutralShoulder = v(18.82, 54.15, 45.1)
      const w = anchor.clone().sub(neutralShoulder)
      const e = hinge(v(), w, shoulder.distanceTo(elbow), elbow.distanceTo(wrist), v(0.3, 0, -1))
      const armBase = align(shoulder, elbow, v(), e)
      const foreBase = align(elbow, wrist, e, w)
      const carry = new Matrix4().makeTranslation(s.x, s.y, s.z).multiply(arc)
      const hand = blend(palm, rx(16), ramp(open, 0.06, 0.53))
      arms = [armBase, foreBase, place(wrist, w, hand)].map((m) => carry.clone().multiply(m))
    }
    return assembly(torso, pelvis, -4 - 10 * advance, arms, legs)
  })
}

export const floorMoves: Record<string, (phase: number) => Pose> = {
  step,
  climber,
  tap: (t) => touch(t, false),
  beast: (t) => touch(t, true),
  cat,
  lizard,
}
export const floorFrames: Record<string, Frame> = {
  step: { angle: 69, span: 198, width: 203, y: 87, z: 0, alt: 39, duration: 6400, poster: 0.34 },
  climber: { angle: 72, span: 111, width: 204, y: 34, z: -4, alt: 58, duration: 3200, poster: 0.25 },
  tap: { angle: 33, span: 109, width: 195, y: 35, z: -3, alt: -75, duration: 4000, poster: 0.25 },
  beast: { angle: 36, span: 107, width: 164, y: 35, z: 13, alt: -75, duration: 4400, poster: 0.25 },
  cat: { angle: 83, span: 104, width: 164, y: 39, z: 8, alt: 41, duration: 5800, poster: 0.5 },
  lizard: { angle: 61, span: 181, width: 221, y: 71, z: 6, alt: 53, duration: 10900, poster: 0.25 },
}
