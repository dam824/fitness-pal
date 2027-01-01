import { grip } from './equipment'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  CatmullRomCurve3,
  Matrix4,
  Mesh,
  ShaderMaterial,
} from 'three'

// Repères du corps Élan au repos (cm). Une seule géométrie indexée, partagée entre les vues.
// Les arcs et les sections osseuses sont schématiques. Les charnières suivent le rig du corps.
type P = [number, number, number]
type Knot = [number, number, number, number]
function build(closed: number) {
  const points: number[] = [],
    triangles: number[] = [],
    bindings: number[] = []
  let bone = 0,
    sign = 1
  function grid(n: number, rows: number, point: (u: number, v: number) => P) {
    const start = points.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < n; i++) {
        const [x, y, z] = point((i * 2 * Math.PI) / n, j / rows)
        if ((closed === 2 || (closed === 1 && sign > 0)) && bone === 9)
          points.push(...grip(sign * x, y, z))
        else points.push(sign * x, y, z)
        bindings.push(sign * (bone + 1))
        if (!j) continue
        const a = start + n * (j - 1) + i,
          b = start + n * (j - 1) + ((i + 1) % n)
        if (sign > 0) triangles.push(a, b, a + n, b, b + n, a + n)
        else triangles.push(a, a + n, b, b, a + n, b + n)
      }
  }
  function ball(x: number, y: number, z: number, w: number, h = w, d = w, n = 10) {
    grid(n, Math.ceil(n * 0.7), (u, v) => {
      const a = v * Math.PI
      return [x + w * Math.sin(a) * Math.cos(u), y + h * Math.cos(a), z + d * Math.sin(a) * Math.sin(u)]
    })
  }
  function arc(path: Knot[], thin = 1, segments = path.length * 2, n = 9) {
    const c = new CatmullRomCurve3(
      path.map(([x, y, z]) => new Vector3(x, y, z)),
      false,
      'catmullrom',
      0.45,
    )
    const centers = Array.from({ length: segments + 1 }, (_, i) => c.getPoint(i / segments))
    let cross = new Vector3(1, 0, 0)
    const frames = centers.map((_, j) => {
      const axis = c.getTangent(j / segments)
      if (Math.abs(axis.dot(cross)) > 0.98) cross.set(0, 0, 1)
      const b = new Vector3().crossVectors(axis, cross).normalize()
      cross = new Vector3().crossVectors(b, axis)
      return [cross, b]
    })
    grid(n, segments, (u, v) => {
      const j = Math.round(v * segments),
        k = v * (path.length - 1),
        i = Math.min(path.length - 2, Math.floor(k))
      const r =
        (path[i][3] * (1 - k + i) + path[i + 1][3] * (k - i)) * (j === 0 || j === segments ? 0.01 : 1)
      const [a, b] = frames[j]
      return centers[j]
        .clone()
        .addScaledVector(a, r * Math.cos(u))
        .addScaledVector(b, r * Math.sin(u) * thin)
        .toArray()
    })
  }
  // Colonne, disques séparés et apophyses. Courbures cervicale, thoracique et lombaire.
  const spine = (y: number) =>
    y < 117
      ? -1.5 + 2.3 * Math.sin((y - 95) * 0.14)
      : y < 145
        ? -1.4 - 3.1 * Math.sin((y - 117) * 0.115)
        : -0.9 + (y - 145) * 0.4
  // Un canal continu garde la colonne lisible entre les arcs vertébraux.
  for (const [joint, first, last, radius] of [
    [1, 97, 104, 1.18],
    [0, 102, 152, 1.03],
    [2, 150, 159, 0.78],
  ]) {
    bone = joint
    const line: Knot[] = []
    for (let y = first; y <= last; y += 1) line.push([0, y, spine(y) - 0.36, radius])
    arc(line, 1, line.length, 10)
  }
  for (let i = 0; i < 24; i++) {
    const y = i < 5 ? 100 + i * 3.1 : i < 17 ? 115 + (i - 5) * 2.64 : 146 + (i - 17) * 1.8
    const z = spine(y),
      r = i < 5 ? 1.95 : i < 17 ? 1.62 : 1.13
    bone = i < 2 ? 1 : i >= 20 ? 2 : 0
    ball(0, y, z, r, 0.79 * r, r * 0.87, 12)
    arc([
      [0, y + 0.34, z, r * 0.65],
      [0, y, z - r, r * 0.46],
      [0, y - 1.1, z - 1.8 * r, 0.23],
    ])
    arc(
      [
        [-1.95 * r, y, z - r, 0.36],
        [0, y, z - 0.89 * r, 0.54 * r],
        [1.95 * r, y, z - r, 0.36],
      ],
      0.73,
      7,
    )
  }
  bone = 0
  arc(
    [
      [0, 143, 8.35, 1.22],
      [0, 140, 9.3, 1.55],
      [0, 135, 10.5, 1.16],
      [0, 127.5, 11, 1],
      [0, 123, 11, 0.14],
    ],
    0.45,
    16,
  )
  bone = 1
  arc(
    [
      [0, 101, -1.8, 2.4],
      [0, 97, -2.2, 3.8],
      [0, 92, -2.4, 2.2],
      [0, 87, -0.6, 0.4],
    ],
    0.5,
    11,
  )
  bone = 2
  ball(0, 166.4, 5.25, 6.6, 7.6, 8.45, 24)
  ball(0, 161, 4.7, 5.7, 4.8, 6.1, 16)
  arc(
    [
      [0, 160, 11.8, 1.65],
      [0, 158, 12.25, 2.9],
      [0, 155.8, 12.6, 2.5],
    ],
    0.58,
  )
  for (sign of [1, -1]) {
    bone = 2
    arc([
      [5.65, 161, 6.4, 0.72],
      [5.16, 156.4, 7.4, 0.8],
      [4.4, 154.6, 9, 1.05],
      [2.5, 153, 12.4, 0.92],
      [0, 152.7, 13, 1.1],
    ])
    arc([
      [5.2, 161, 6.9, 0.75],
      [5.9, 160, 10.15, 0.62],
      [4.7, 159.3, 12.4, 0.84],
      [1.8, 158.7, 12.7, 0.73],
    ])
    arc(
      [
        [0.12, 163.1, 13.2, 0.56],
        [2.9, 164, 13.6, 0.68],
        [5.5, 162.6, 12, 0.5],
        [5, 160.4, 12.3, 0.51],
        [3, 159.7, 13, 0.4],
        [1.1, 160.1, 13, 0.29],
        [0.48, 162.6, 13.7, 0.35],
      ],
      0.84,
      20,
    )
    arc([
      [0.26, 163.5, 13.5, 0.51],
      [0.5, 161.2, 14.2, 0.48],
      [1.1, 159.6, 14, 0.2],
    ])
    for (let i = 0; i < 6; i++) ball(0.3 + i * 0.51, 155.9, 14 - i * i * 0.06, 0.26, 0.56, 0.27, 6)
    bone = 0
    for (let i = 0; i < 12; i++) {
      const y = 144.1 - i * 2.52,
        r = [6.5, 8.5, 10.2, 11.7, 12.8, 13.35, 13.45, 13.4, 13.1, 12.6, 11.4, 9.6][i]
      const z = spine(y),
        front = Math.min(11, 7 + i * 0.82),
        t = Math.min(1, i * 0.3)
      const path: Knot[] = [
        [1.35, y, z, 0.47],
        [r * 0.45, y + 0.3, z - 1.28, 0.63],
        [r * 0.84, y - 1.2, z + 0.32, 0.63],
        [r, y - 3, 1.6, 0.63],
      ]
      if (i < 10) {
        path.push([r * 0.9, y - 5.3, front * 0.64, 0.63], [r * 0.59, y - 6.9, front - 0.9, 0.53])
        if (i < 7) path.push([r * 0.32, y - 6.3, front - 0.2, 0.49], [0.43, y - 3.05 + t, front, 0.38])
        else
          path.push(
            [r * 0.45, y - 5.7, front - 0.37, 0.35],
            [r * 0.24, y - 5.1 + (i - 7) * 1.8, front, 0.22],
          )
      } else path.push([r * 0.92, y - 5.2, 4.2, 0.18])
      arc(path, 0.64, 26, 8)
    }
    bone = 3
    arc(
      [
        [0.34, 141.8, 8.6, 0.77],
        [5.8, 142.8, 8.95, 0.66],
        [12.1, 144.1, 5.6, 0.58],
        [15.4, 144.8, 4.9, 0.72],
        [19.1, 143.3, 3, 0.99],
      ],
      0.9,
      17,
    )
    arc(
      [
        [18.6, 142.8, 1.8, 0.93],
        [15.2, 141.5, -2, 1.4],
        [10, 140, -5.7, 2.4],
        [9.6, 135, -6, 3.25],
        [9.3, 126.8, -5.6, 0.27],
      ],
      0.19,
      16,
    )
    arc([
      [18.8, 143, 2, 0.8],
      [16.4, 143, -0.8, 1],
      [12, 140, -5, 0.82],
      [7, 139, -6.3, 0.57],
    ])
    bone = 1
    // Les ailes du bassin se déploient autour du sacrum et rejoignent les deux cotyles.
    grid(24, 12, (u, v) => {
      const x = Math.cos(u),
        h = Math.sin(u)
      return [
        8.6 + x * (2.5 + 3.1 * v) + 0.8 * v,
        91 + v * (12.7 + 1.25 * x),
        2.6 + (3.8 * x + 1.35 * x * x) * v + 1.05 * h - 0.7 * v,
      ]
    })
    arc(
      [
        [1, 90.6, 7.9, 0.88],
        [4.7, 91.3, 6.2, 1.12],
        [8.6, 92.9, 2, 1.68],
        [8, 89.7, 0.77, 1.21],
        [6.4, 85.6, 1.9, 1.28],
        [2.4, 87.6, 6, 0.86],
        [0.1, 90.4, 8, 1.05],
      ],
      1,
      22,
    )
    arc(
      [
        [2.6, 100, -2.7, 0.67],
        [7, 104.1, -0.54, 0.87],
        [11.3, 104.65, 2.05, 0.82],
        [14, 103, 7.1, 0.71],
        [12, 98, 8.25, 0.62],
      ],
      1,
      16,
    )
    bone = 4
    ball(18.82, 139.96, 2.14, 2.49, 2.7, 2.55, 14)
    arc(
      [
        [18.9, 141.4, 2, 1.95],
        [20.6, 138, 2.63, 1.9],
        [22.4, 131, 2.56, 1.2],
        [24.9, 119, 2.08, 0.96],
        [25.4, 115.9, 1.91, 2.35],
        [25.4, 114.7, 1.96, 1.84],
      ],
      0.82,
      22,
    )
    for (let i of [-1, 1]) ball(25.44 + i * 1.23, 115.53, 1.95, 1.09, 1.12, 1.3)
    bone = 5
    arc(
      [
        [24.4, 116.7, 1.1, 1.31],
        [24.5, 114.4, 1.15, 1.28],
        [25.36, 108.9, 3.19, 0.7],
        [27.73, 96.4, 6.81, 0.49],
        [28.24, 90.31, 8.37, 0.68],
      ],
      1,
      18,
    )
    arc(
      [
        [26.53, 115.6, 2.48, 1.06],
        [26.85, 113.78, 2.77, 0.91],
        [27, 108.8, 4.73, 0.67],
        [27.48, 96.34, 9.44, 0.78],
        [27.7, 90.41, 11, 1.38],
      ],
      0.85,
      18,
    )
    bone = 9
    for (let i = 0; i < 4; i++) {
      const z = 8.67 + 1.72 * i,
        x = 28.36 - 0.37 * i
      ball(x, 89.25, z, 0.9, 0.98, 0.89, 7)
      ball(x, 87.64, z + 0.3, 0.83, 0.94, 0.87, 7)
      arc(
        [
          [x, 87.3, z, 0.5],
          [x, 84, z + 0.39, 0.34],
          [x - 0.2, 81, z + 0.93, 0.56],
        ],
        1,
        8,
        6,
      )
      const length = [7.1, 9.05, 9.8, 8.9][i]
      for (const [a, b] of [
        [0, 0.45],
        [0.46, 0.78],
        [0.79, 1],
      ]) {
        const point = (f: number, r: number): Knot => [
          x - 0.31 - 2 * f * f,
          81 - length * f,
          z + 1 + 2 * f,
          r,
        ]
        arc([point(a, 0.52), point((a + b) / 2, 0.33), point(b, 0.47)], 1, 7, 6)
      }
    }
    arc(
      [
        [27.2, 89.6, 11.2, 0.68],
        [25.3, 87, 13.36, 0.63],
        [23.6, 84.8, 15.46, 0.55],
        [21, 81.7, 17.1, 0.49],
      ],
      1,
      13,
      7,
    )
    bone = 6
    ball(10, 93.3, 1.7, 2.35, 2.39, 2.3, 13)
    arc(
      [
        [9.42, 93.4, 1.75, 1.8],
        [13.2, 90.7, 2.14, 1.85],
        [13.19, 85.1, 3.6, 1.72],
        [13.84, 68, 4.64, 1.39],
        [14.93, 56, 3.4, 1.66],
        [15.31, 51.58, 2.7, 3.06],
        [15.31, 50.5, 2.7, 2.85],
      ],
      0.85,
      28,
      12,
    )
    for (const i of [-1, 1]) ball(15.31 + i * 1.65, 51.9, 2.6, 1.57, 1.87, 2.4)
    ball(15.4, 51, 6.25, 1.75, 2, 0.76)
    bone = 7
    arc(
      [
        [15.45, 50.45, 2.7, 3.2],
        [15.49, 48.7, 2.7, 3.08],
        [16.04, 44.1, 2.71, 1.9],
        [17.71, 28, 2.14, 1.24],
        [19.1, 11, 1.66, 1.12],
        [19.21, 7.5, 1.86, 1.94],
        [19.3, 6.6, 2.28, 1.76],
      ],
      0.9,
      27,
    )
    arc(
      [
        [18.7, 48.8, 1.6, 0.99],
        [18.45, 45.1, 1.2, 0.82],
        [20.23, 29, 0.46, 0.54],
        [21.4, 12, 0.92, 0.5],
        [21.64, 6, 1.78, 0.93],
      ],
      1,
      19,
    )
    bone = 8
    ball(19.9, 3, 0.66, 2.38, 1.89, 3.07)
    ball(19.92, 5, 3.49, 2.24, 1.83, 2.39)
    for (let i = 0; i < 5; i++) {
      const x = 17 + i * 1.45,
        z = 20.72 - i * 0.95
      ball(18 + i * 1.1, 4, 6, 0.91, 1.48, 2)
      arc(
        [
          [18 + i * 1.1, 4, 6, 0.85],
          [x, 3.56, 9, 0.61],
          [x, 2.3, z - 4, 0.79],
        ],
        1,
        8,
        7,
      )
      arc(
        [
          [x, 2.3, z - 4, 0.65],
          [x + 0.24, 1.8, z - 2, 0.51],
          [x + 0.3, 1.34, z, 0.54],
        ],
        1,
        8,
        7,
      )
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  geo.setAttribute('joint', new Float32BufferAttribute(bindings, 1))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  return geo
}
const cached: BufferGeometry[] = []
export function skeleton(closed = 0) {
  const pose = { value: Array.from({ length: 10 }, () => new Matrix4()) }
  const other = { value: pose.value }
  const state = { value: 0 }
  const material = new ShaderMaterial({
    uniforms: { pose, other, state },
    vertexShader: `
    uniform mat4 pose[10], other[10];
    uniform float state;
    attribute float joint;
    varying vec3 direction;
    varying float depth;
    void main(){
      int k=int(abs(joint))-1;
      mat4 m=joint<0.?other[k]:pose[k];
      vec3 mirror=vec3(state>.5?sign(joint):1.,1.,1.);
      vec3 v=(m*vec4(position*mirror,1.)).xyz*mirror;
      if(state==1.)v.z-=80.;
      if(state==3.)v.y-=3.6*max(0.,1.-abs(position.y-105.)/13.);
      v.y=max(.15,v.y);
      direction=normalMatrix*(mirror*(mat3(m)*(mirror*normal)));
      vec4 view=modelViewMatrix*vec4(v,1.);
      depth=view.z;
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    varying vec3 direction;
    varying float depth;
    void main(){
      vec3 n=normalize(direction);
      float rim=pow(1.-clamp(n.z,0.,1.),1.3);
      float line=pow(max(0.,dot(n,normalize(vec3(-.44,.81,.36)))),3.);
      vec3 core=vec3(.085,.35,.47)+vec3(.25,.36,.41)*(.5+.5*n.y);
      vec3 ice=core+vec3(.79,.74,.72)*rim+vec3(.38,.38,.34)*line;
      gl_FragColor=vec4(ice,1.);
    }`,
  })
  const mesh = new Mesh((cached[closed] ??= build(closed)), material)
  mesh.frustumCulled = false
  return {
    mesh,
    update(m: Matrix4[], mode: number, left = m) {
      other.value = left
      pose.value = m
      state.value = mode
    },
    dispose() {
      material.dispose()
      mesh.geometry.dispose()
    },
  }
}
