import { cycles, frames, type Pose } from './motion'
import { equipment, grip } from './equipment'
import { skeleton } from './skeleton'
import {
  PlaneGeometry,
  DoubleSide,
  Quaternion,
  BufferGeometry,
  BufferAttribute,
  Matrix4,
  Vector3,
  Mesh,
  Scene,
  ShaderMaterial,
  OrthographicCamera,
  WebGLRenderer,
} from 'three'
import { map, names, type Zone } from './anatomy'
import { vertexShader, fragmentShader } from './anatomyShade'

const rad = Math.PI / 180
const rot = (ang: number) => new Matrix4().makeRotationX(ang * rad)
type Point = [number, number, number]
function pivot(matrix: Matrix4, angle: number, pt: Point) {
  const [x, y, z] = pt
  return matrix
    .clone()
    .multiply(new Matrix4().makeTranslation(x, y, z))
    .multiply(rot(angle))
    .multiply(new Matrix4().makeTranslation(-x, -y, -z))
}
const palmOrigin = new Vector3(28.07, 90.48, 9.67)
const elbowBind = new Vector3(25.44, 115.41, 1.92)
const armRoot = new Vector3(18.82, 139.96, 2.14)

function orient(from: Vector3, to: Vector3, rotation: Matrix4) {
  return new Matrix4()
    .makeTranslation(to.x, to.y, to.z)
    .multiply(rotation)
    .multiply(new Matrix4().makeTranslation(-from.x, -from.y, -from.z))
}
function align(start: Vector3, end: Vector3, first: Vector3, last: Vector3) {
  const a = end.clone().sub(start).normalize(),
    b = last.clone().sub(first).normalize()
  return orient(
    start,
    first,
    new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(a, b)),
  )
}
// Deux segments à longueur constante, paume fixe, coude oblique, axe tête-bassin rigide.
function pushup(t: number, pike = false) {
  const wristTarget = new Vector3(25, 3, pike ? 99 : 122)
  const theta = 75.1 + 12.6 * t
  const legAngle = pike ? 43 + 17 * t : theta
  const legs = rot(legAngle).multiply(new Matrix4().makeTranslation(0, 0, -20.3))
  const bend = pike ? 127 - t - legAngle : 0
  const body = pivot(legs, bend, [11, 93.3, -0.4])
  const pelvis = pivot(legs, bend * 0.58, [11, 93.3, -0.4])
  const { upper, lower, palm } = pressArms(body, wristTarget, new Vector3(pike ? 0.75 : 0.45, 0, -1))
  return [body, pelvis, body, body, upper, lower, legs, legs, legs, palm]
}
function pressArms(body: Matrix4, wristTarget: Vector3, elbowAxis: Vector3, wall = false) {
  const root = armRoot.clone().applyMatrix4(body)
  const axis = wristTarget.clone().sub(root)
  const gap = axis.length(),
    u = armRoot.distanceTo(elbowBind),
    l = elbowBind.distanceTo(palmOrigin)
  const along = (u * u - l * l + gap * gap) / (2 * gap)
  axis.normalize()
  const out = elbowAxis.projectOnPlane(axis).normalize()
  const elbow = root
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(out, Math.sqrt(Math.max(0, u * u - along * along)))
  const upper = align(armRoot, elbowBind, root, elbow)
  const lower = align(elbowBind, palmOrigin, elbow, wristTarget)
  const outside = new Vector3(0.8264, 0.07975, 0.5574).normalize()
  const fingers = new Vector3(0, -0.96, 0.28).projectOnPlane(outside).normalize()
  const palm = orient(
    palmOrigin,
    wristTarget,
    rot(wall ? -90 : 0).multiply(
      new Matrix4().makeBasis(outside.clone().cross(fingers), outside, fingers).transpose(),
    ),
  )
  return { upper, lower, palm }
}
function wallPush(t: number) {
  const foot = new Matrix4()
  const body = pivot(foot, 7 + 10 * t, [19.6, 7.2, 1.9])
  const { upper, lower, palm } = pressArms(
    body,
    new Vector3(25, 135, 69.25),
    new Vector3(0.66, -1, 0),
    true,
  )
  return [body, body, body, body, upper, lower, body, body, foot, palm]
}
function calfRaise(t: number) {
  const foot = pivot(new Matrix4(), 27 * t, [19.6, 0.15, 20])
  const body = pivot(foot, -21.5 * t, [19.6, 7.2, 1.9])
  const neck = pivot(body, -4 * t, [0, 150.4, 1.5])
  return [body, body, neck, body, body, body, body, body, foot, body]
}
function armCurl(t: number) {
  const base = new Matrix4()
  const elbow = new Vector3(21.3, 114.72, 3.8)
  const upper = align(armRoot, elbowBind, armRoot, elbow)
  const flex = rot(9 - 134 * t)
  const axis = elbowBind.clone().sub(palmOrigin).normalize()
  const lower = orient(elbowBind, elbow, flex.multiply(new Matrix4().makeRotationAxis(axis, 68 * rad)))
  const hand = pivot(lower, -4, [28.07, 90.48, 9.67])
  return [base, base, base, base, upper, lower, base, base, base, hand]
}
// Repère couché. Les appuis du pont restent fixes pendant tout le cycle.
const hipJoint = new Vector3(11, 93.3, -0.4)
const kneeJoint = new Vector3(15.3, 50.7, 3.1)
const ankleJoint = new Vector3(19.6, 7.2, 1.9)
function supine(bridge: boolean, t: number) {
  const stage = (start: number, end: number) => {
    const u = Math.min(1, Math.max(0, (t - start) / (end - start)))
    return u * u * (3 - 2 * u)
  }
  const raise = bridge ? stage(0, 0.93) : stage(0, 0.35)
  const extend = stage(0.16, 0.76),
    reach = stage(0.31, 0.82)
  const pitch = bridge ? -90 - 27 * raise : -90 + 17 * raise
  const base = new Matrix4().makeTranslation(0, 8.35, 97).multiply(rot(-90))
  const torso = pivot(base, pitch + 90, [0, bridge ? 139 : 116, bridge ? 0 : -5])
  const neck = bridge ? pivot(base, -14, [0, 150, 1]) : pivot(torso, -14 + 22 * raise, [0, 150, 1])
  const armAngle = bridge ? -77 : -98 - 145 * reach
  const arm = pivot(torso, armAngle - pitch, [18.82, 139.96, 2.14])
  const forearm = pivot(arm, bridge ? 8 : 9, [25.44, 115.41, 1.92])
  const hand = pivot(forearm, -4, [28.07, 90.48, 9.67])
  if (bridge) {
    hand
      .multiply(new Matrix4().makeTranslation(...palmOrigin.toArray()))
      .multiply(new Matrix4().makeRotationY(-61 * rad))
      .multiply(new Matrix4().makeTranslation(-palmOrigin.x, -palmOrigin.y, -palmOrigin.z))
  }
  let thigh: Matrix4, calf: Matrix4, foot: Matrix4, pelvis: Matrix4
  if (bridge) {
    const h = hipJoint.clone().applyMatrix4(torso),
      ankle = new Vector3(19.6, 7.2, 37)
    const distance = (a: Vector3, b: Vector3) => Math.hypot(a.y - b.y, a.z - b.z)
    const gap = distance(h, ankle),
      u = distance(hipJoint, kneeJoint),
      l = distance(kneeJoint, ankleJoint)
    const along = (u * u - l * l + gap * gap) / (2 * gap),
      height = Math.sqrt(Math.max(0, u * u - along * along))
    const y = (ankle.y - h.y) / gap,
      z = (ankle.z - h.z) / gap
    const knee = new Vector3(15.3, h.y + y * along + z * height, h.z + z * along - y * height)
    const angle = (a: Vector3, b: Vector3) => Math.atan2(b.z - a.z, b.y - a.y) / rad
    const upper = angle(h, knee) - angle(hipJoint, kneeJoint)
    thigh = orient(hipJoint, h, rot(upper))
    calf = orient(kneeJoint, knee, rot(angle(knee, ankle) - angle(kneeJoint, ankleJoint)))
    pelvis = orient(hipJoint, h, rot(pitch + (upper - pitch) * 0.27))
    foot = orient(ankleJoint, ankle, new Matrix4())
  } else {
    pelvis = pivot(base, -9, [0, 96, 0])
    const up = -184 + 75 * extend,
      down = -87 - 24 * extend
    thigh = pivot(pelvis, up + 99, [11, 93.3, -0.4])
    calf = pivot(thigh, down - up, [15.3, 50.7, 3.1])
    foot = pivot(calf, -10 + 54 * extend, [19.6, 7.2, 1.9])
  }
  return [torso, pelvis, neck, torso, arm, forearm, thigh, calf, foot, hand]
}

function crunch(t: number) {
  // Même base stable que pour le pont, sans déplacer le bassin.
  const [base, pelvis, , , , , thigh, calf, foot] = supine(true, 0)
  const chest = pivot(base, 22 * t, [0, 115, -5])
  const neck = pivot(chest, -14 + 27 * t, [0, 150, 1])
  const arm = pivot(chest, -13 - 25 * t, [18.82, 139.96, 2.14])
  const forearm = pivot(arm, 13, [25.44, 115.41, 1.92])
  const hand = pivot(forearm, -4, [28.07, 90.48, 9.67])
  return [chest, pelvis, neck, chest, arm, forearm, thigh, calf, foot, hand]
}
function squatVariation(overhead: boolean, t: number) {
  const depth = overhead ? t * 0.87 : Math.sin((Math.min(1, t / 0.7) * Math.PI) / 2) * 0.57
  const [torso, pelvis, neck, , , , thigh, calf, foot] = bones('air', depth)
  const shoulder = pivot(torso, overhead ? -16 : 0, [2.3, 142.9, 2.7])
  const upper = pivot(shoulder, (overhead ? -158 : -83) - 25 * depth, [18.82, 139.96, 2.14])
  const forearm = pivot(upper, 15, [25.44, 115.41, 1.92])
  const hand = pivot(forearm, -12, [28.07, 90.48, 9.67])
  return [torso, pelvis, neck, shoulder, upper, forearm, thigh, calf, foot, hand]
}
function frontRaise(t: number) {
  const still = new Matrix4()
  const upper = pivot(still, -88 * t, [18.82, 139.96, 2.14])
  const forearm = pivot(upper, 15 * t, [25.44, 115.41, 1.92])
  const hand = pivot(forearm, -12 * t, [28.07, 90.48, 9.67])
  return [still, still, still, still, upper, forearm, still, still, still, hand]
}
const variations: Record<string, (t: number) => Matrix4[]> = {
  calfRaise,
  frontRaise,
  curl: armCurl,
  crunch,
  wallPush,
  overhead: (t) => squatVariation(true, t),
  halfSquat: (t) => squatVariation(false, t),
}

// Sagittal rotations around actual joints. Both feet are fixed in the world frame.
function bones(id: string, t: number) {
  const squat = id === 'air',
    hip = id === 'hinge',
    raise = id === 'reach'
  const lower = (squat ? 24 : hip ? 7 : 0) * t
  const upper = (squat ? -64 : hip ? -27 : 0) * t
  const lean = (squat ? 25 : hip ? 49 : 0) * t
  const arm = (squat ? -84 : raise ? -149 : hip ? -2 : 0) * t
  const foot = new Matrix4()
  const calf = pivot(foot, lower, [19.6, 7.2, 1.9])
  const thigh = pivot(calf, upper - lower, [15.3, 50.7, 3.1])
  const torso = pivot(thigh, lean - upper, [11, 93.3, -0.4])
  const pelvis = pivot(thigh, (lean - upper) * 0.58, [11, 93.3, -0.4])
  const neck = pivot(torso, -lean * (hip ? 0.08 : 0.4), [0, 150.4, 1.5])
  const shoulder = pivot(torso, raise ? -18 * t : 0, [2.3, 142.9, 2.7])
  const humerus = pivot(shoulder, arm - lean, [18.82, 139.96, 2.14])
  const forearm = pivot(humerus, squat || raise ? 15 * t : hip ? 11 * t : 0, [25.44, 115.41, 1.92])
  const hand = pivot(forearm, squat || raise ? -12 * t : 0, [28.07, 90.48, 9.67])
  return [torso, pelvis, neck, shoulder, humerus, forearm, thigh, calf, foot, hand]
}

// Les gestes bilatéraux utilisent une amplitude (0..1). Les chaînes alternées
// reçoivent la phase normalisée du cycle complet et leurs propres courbes.
export function poseFor(id: string, t: number, active = true): Pose & { mode: number } {
  if (!active) return { right: bones(id, 0), mode: 0 }
  const cycle = cycles[id]
  if (cycle) return { ...cycle(t), mode: 2 }
  if (id === 'strict' || id === 'pike') return { right: pushup(t, id === 'pike'), mode: 1 }
  if (id === 'bridge' || id === 'hollow')
    return { right: supine(id === 'bridge', t), mode: id === 'hollow' ? 3 : 2 }
  if (variations[id])
    return { right: variations[id](t), mode: ['curl', 'wallPush', 'crunch'].includes(id) ? 2 : 0 }
  if (['air', 'hinge', 'reach'].includes(id)) return { right: bones(id, t), mode: 0 }
  throw Error('Aucun geste défini pour ' + id)
}

let meshData: Promise<ArrayBuffer> | undefined
function load() {
  return (meshData ??= fetch('/anatomy/atlas.bin')
    .then(async (response) => {
      if (!response.ok) throw Error('Modèle indisponible')
      const data = await response.arrayBuffer()
      if (new Uint32Array(data, 0, 1)[0] !== 13380) throw Error('Maillage incorrect')
      return data
    })
    .catch((e) => {
      meshData = undefined
      throw e
    }))
}
export async function makeView(canvas: HTMLCanvasElement, id: string) {
  const data = await load()
  const [count, size] = new Uint32Array(data, 0, 2)
  const rest = Float32Array.from(new Int16Array(data, 8, count * 3), (v) => v / 128)
  const position = new BufferAttribute(rest.slice(), 3)
  const ao = new Uint8Array(data, 8 + count * 6, count)
  const weights = new Uint8Array(data, 8 + count * 7, count * 10)
  const index = new Uint16Array(data, 8 + count * 17, size)
  const geometry = new BufferGeometry()
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.setAttribute('position', position)
  geometry.setAttribute('neutral', new BufferAttribute(rest, 3))
  geometry.setAttribute('ao', new BufferAttribute(ao, 1, true))
  geometry.computeVertexNormals()
  const zones = new Float32Array(16)
  const material = new ShaderMaterial({
    uniforms: { zones: { value: zones } },
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  const scene = new Scene()
  const closed = ['row', 'hinge1', 'thruster', 'goblet', 'boxer'].includes(id)
  const rig = skeleton()
  const singleGrip = id === 'row' || id === 'hinge1'
  const gripRig = closed ? skeleton(singleGrip ? 1 : 2) : null
  if (gripRig) {
    gripRig.mesh.visible = false
    scene.add(gripRig.mesh)
  }
  const gear = equipment(scene)
  const framingSpec = frames[id]
  scene.add(mesh, rig.mesh)
  // Plan de contact discret qui rend l'appui des paumes lisible sous tous les angles.
  const wall =
    id === 'wallPush' || id === 'wall'
      ? new Mesh(
          new PlaneGeometry(88, 178),
          new ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: DoubleSide,
            vertexShader: `varying vec2 coord;
    void main(){coord=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader: `varying vec2 coord;
    void main(){
      vec2 border=min(coord,1.-coord)*vec2(88.,178.);
      float edge=1.-smoothstep(.05,.46,min(border.x,border.y));
      float tint=.07+.14*pow(coord.y,3.);
      gl_FragColor=vec4(.47,.86,1.,tint+.34*edge);
    }`,
          }),
        )
      : null
  if (wall) {
    if (id === 'wall') {
      wall.position.set(0, 100, -11)
      wall.scale.set(1.43, 1.12, 1)
    } else wall.position.set(0, 89, 72)
    wall.renderOrder = -1
    scene.add(wall)
  }
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 1000)
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(2.5, Math.max(1.7, devicePixelRatio)))
  let failure = false
  renderer.debug.onShaderError = () => {
    failure = true
  }
  let previous = 0,
    wasActive = false,
    width = 0,
    height = 0
  function deform(t: number, active: boolean) {
    const pose = poseFor(id, t, active)
    const matrices = pose.right
    gear.update(pose)
    const press = pose.mode === 1,
      mirrored = pose.mode >= 2
    const current = active && gripRig ? gripRig : rig
    rig.mesh.visible = current === rig
    if (gripRig) gripRig.mesh.visible = current === gripRig
    current.update(matrices, pose.mode, pose.left)
    const v = new Vector3(),
      p = new Vector3(),
      q = new Vector3()
    for (let i = 0; i < count; i++) {
      v.fromArray(rest, i * 3)
      const side = Math.sign(v.x) || 1
      if (press || mirrored) v.x = Math.abs(v.x)
      const transforms = side < 0 && pose.left ? pose.left : matrices
      if (active && closed && (side > 0 || !singleGrip) && v.y < 82 && weights[i * 10 + 9] > 128)
        v.fromArray(grip(v.x, v.y, v.z))
      p.set(0, 0, 0)
      let sum = 0
      for (let j = 0; j < matrices.length; j++) {
        const influence = weights[i * 10 + j]
        if (!influence) continue
        q.copy(v).applyMatrix4(transforms[j])
        p.addScaledVector(q, influence)
        sum += influence
      }
      p.divideScalar(sum || 1)
      if (press) {
        p.x *= side
        p.z -= 80
        p.y = Math.max(0.15, p.y)
      }
      if (mirrored) {
        p.x *= side
        if (id === 'hollow') {
          const lumbar = Math.max(0, 1 - Math.abs(v.y - 105) / 13)
          p.y -= Math.min(3.6, Math.max(0, p.y - 0.15)) * lumbar
        }
        p.y = Math.max(0.15, p.y)
      }
      position.setXYZ(i, p.x, p.y, p.z)
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
  function paint(
    deg: number,
    filter: Zone | null,
    t = 0,
    motion = false,
    closeup = false,
    highlight = true,
  ) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    if (rect.width !== width || rect.height !== height) {
      width = rect.width
      height = rect.height
      renderer.setSize(width, height, false)
    }
    if (wall) wall.visible = motion
    const show = map[id]
    Object.keys(names).forEach((key, i) => {
      const zone = key as Zone
      zones[i] = !highlight
        ? 0
        : filter
          ? filter === zone
            ? 1
            : 0
          : show.main.includes(zone)
            ? 1
            : show.assist.includes(zone)
              ? 0.5
              : 0
    })
    if (t !== previous || motion !== wasActive) {
      deform(t, motion)
      previous = t
      wasActive = motion
    }
    const press = motion && (id === 'strict' || id === 'pike')
    const floor = motion && ['bridge', 'hollow', 'crunch'].includes(id)
    const pike = press && id === 'pike'
    const long = id === 'hollow'
    const framing: Record<string, number> = { overhead: 222, reach: 222, calfRaise: 196 }
    const spec = motion ? framingSpec : undefined
    const span = spec
      ? Math.max(spec.span, ((spec.width ?? 99) * height) / width)
      : pike
        ? Math.max(116, (172 * height) / width)
        : floor
          ? Math.max(long ? 140 : 82, ((long ? 244 : 163) * height) / width)
          : press
            ? Math.max(108, (190 * height) / width)
            : motion
              ? (framing[id] ?? 186)
              : 186
    const w = (span * width) / height
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = span / 2
    camera.bottom = -span / 2
    camera.zoom = closeup ? (motion ? 1.38 : 1.88) : 1
    const a = deg * rad
    const center: Record<string, number> = {
      air: 16,
      frontRaise: 16,
      halfSquat: 16,
      wallPush: 33,
      curl: 8,
    }
    const offset = spec
      ? spec.z
      : pike
        ? -21
        : floor
          ? long
            ? -15
            : -8
          : press
            ? closeup
              ? 28
              : 6
            : motion
              ? (center[id] ?? 6)
              : 3
    const target = filter ?? show.main[0]
    const focusY =
      target === 'calf'
        ? 42
        : ['quads', 'ham', 'inner'].includes(target)
          ? 69
          : ['glutes', 'hip'].includes(target)
            ? 88
            : ['abs', 'obliques', 'spine'].includes(target)
              ? 110
              : 130
    const level = spec
      ? spec.y
      : pike
        ? 43
        : floor
          ? long
            ? 40
            : 26
          : press
            ? 32
            : closeup && !motion
              ? focusY
              : span / 2 - 5
    camera.position.set(
      400 * Math.sin(a),
      level + (spec?.alt ?? (floor ? 57 : press ? 46 : 17)),
      offset + 400 * Math.cos(a),
    )
    camera.lookAt(0, level, offset)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (failure) throw Error('Shader WebGL indisponible')
  }
  function dispose() {
    wall?.geometry.dispose()
    wall?.material.dispose()
    gripRig?.dispose()
    gear.dispose()
    rig.dispose()
    material.dispose()
    geometry.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { paint, dispose, frame: framingSpec }
}
