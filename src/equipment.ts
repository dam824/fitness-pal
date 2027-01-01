import {
  BoxGeometry,
  CatmullRomCurve3,
  Group,
  Mesh,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Pose } from './motion'

// Enroule les phalanges autour de la prise dans le repère local de la main.
// Même courbure pour le maillage de surface et les petits os de la main.
export function grip(x: number, y: number, z: number) {
  const sign = Math.sign(x)
  if (y >= 82 || Math.abs(x) < 22.5) return [x, y, z]
  const s = Math.min(10, 82 - y)
  const angle = Math.min(3.88, s * 0.405)
  const r = 2.48 + (Math.abs(x) - 27.4 + 0.017 * s * s) * 0.84
  return [sign * (25 + Math.cos(angle) * r), 82 - r * Math.sin(angle), z - 0.17 * s]
}

export function equipment(scene: Scene) {
  const parts: Mesh[] = []
  const bell = new Group(),
    bench = new Group()
  const finish = new ShaderMaterial({
    vertexShader: `varying vec3 n;
    void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n;
    void main(){
      vec3 v=normalize(n);
      float rim=pow(1.-clamp(v.z,0.,1.),2.);
      float intensity=max(0.,dot(v,normalize(vec3(-.6,.7,.4))));
      vec3 color=mix(vec3(.065,.14,.21),vec3(.29,.50,.66),intensity);
      gl_FragColor=vec4(color+vec3(.49,.74,.72)*rim+vec3(.52)*pow(intensity,12.),1.);
    }`,
  })
  function add(
    owner: Group,
    geometry: BoxGeometry | TubeGeometry | SphereGeometry,
    x: number,
    y: number,
    z: number,
  ) {
    const part = new Mesh(geometry, finish)
    part.position.set(x, y, z)
    parts.push(part)
    owner.add(part)
  }
  function update(pose?: Pose) {
    bell.visible = !!pose?.bell
    bench.visible = !!pose?.bench
    if (pose?.bell) {
      if (!bell.children.length) {
        const path = new CatmullRomCurve3(
          [
            [-5, -10],
            [-8, -5],
            [-8, -1],
            [-5, 0],
            [5, 0],
            [8, -1],
            [8, -5],
            [5, -10],
          ].map(([x, y]) => new Vector3(x, y, 0)),
        )
        add(bell, new TubeGeometry(path, 48, 1.55, 14, false), 0, 0, 0)
        add(bell, new SphereGeometry(8, 36, 22), 0, -14, 0)
        scene.add(bell)
      }
      bell.position.copy(pose.bell)
    }
    if (pose?.bench) {
      const [x, y, z, w, h, d] = pose.bench
      if (!bench.children.length) {
        add(bench, new BoxGeometry(w, 5, d), 0, -2.5, 0)
        for (const a of [-1, 1]) {
          add(bench, new BoxGeometry(5, h - 5, 5), 0, -(h + 5) / 2, a * d * 0.35)
          add(bench, new BoxGeometry(w * 0.93, 3, 5), 0, -h + 1.5, a * d * 0.35)
        }
        scene.add(bench)
      }
      bench.position.set(x, y, z)
    }
  }
  return {
    update,
    dispose() {
      parts.forEach((p) => p.geometry.dispose())
      finish.dispose()
    },
  }
}
