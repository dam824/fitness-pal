import {
  arm,
  leg,
  body,
  plate,
  P,
  L,
  G,
  O,
  shoe,
  shadow,
  hand,
  head,
  bell,
  at,
  joint,
  mid,
  angle,
  point,
  ink,
  light,
} from './athlete.mjs'
import { track } from './pilots.mjs'
export function twoLegs(H, ankle = [157, 278], gap = 19) {
  const rearH = at(H, 6, -3),
    F = at(ankle, gap, -4)
  return {
    nearLeg: [H, joint(H, ankle, -1, 65, 62), ankle],
    farLeg: [rearH, joint(rearH, F, -1, 65, 62), F],
    back: shadow(ankle[0] + 7, 290, 38) + shadow(F[0] + 7, 286, 30),
  }
}
function guard(S) {
  const W = at(S, 39, -6)
  return {
    nearArm: [S, joint(S, W), W, 'fist', -138],
    farArm: [at(S, 6, -3), at(S, 34, 32), at(W, 8, -2), 'fist', -130],
  }
}
function chest(S) {
  const p = at(S, 44, -10),
    W = at(p, -9, 10),
    U = at(p, 9, 10)
  return {
    nearArm: [S, joint(S, W), W, 'fist', -171],
    farArm: [at(S, 6, -3), joint(at(S, 6, -3), U), U, 'fist', -170],
    before: bell(p),
  }
}
function rest(S) {
  return {
    nearArm: [S, at(S, -6, 44), at(S, -5, 84), 'loose'],
    farArm: [at(S, 8, -4), at(S, 19, 40), at(S, 24, 80), 'loose', -10],
  }
}
function ahead(S, r) {
  const reach = (p, rot) => [p, point(p, [0, 45], rot), point(p, [0, 86], rot), 'loose', rot]
  return { nearArm: reach(S, r), farArm: reach(at(S, 7, -4), r + 7) }
}
function squat(id) {
  return [0, 0.5, 1].map((d, i) => {
    const H = [156 - 41 * d, 151 + 63 * d],
      S = at(H, 33 * d, -82 + 7 * d),
      held = id === 'goblet'
    return plate(
      body({
        H,
        S,
        ...twoLegs(H),
        ...(held ? chest(S) : i === 0 ? rest(S) : ahead(S, -75 - 14 * d)),
        tilt: -15 * d,
      }) + track(i === 2 ? 'M70 208V166' : 'M70 153V195', [70, i === 2 ? 166 : 195], i === 2 ? 180 : 0),
      [30, 0, 268, 309],
    )
  })
}
export const goblet = squat('goblet'),
  air = squat('air')
export const split = [0, 0.45, 1].map((d, i) => {
  const H = [207 - d * 60, 151 + 58 * d],
    S = at(H, 14 * d, -81 + d),
    A = [213, 278],
    F = [
      [191, 274],
      [102, 256],
      [61, 256],
    ][i]
  const K = joint(H, A, -1, 65, 62),
    rearH = at(H, -6, -2),
    Q = joint(rearH, F, -1, 65, 62)
  return plate(
    body({
      H,
      S,
      farLeg: [rearH, Q, F, i === 0 ? 0 : 71],
      nearLeg: [H, K, A],
      ...guard(S),
      back: shadow(224) + shadow(F[0] + 6, 286, 32),
    }) + (i === 1 ? track('M131 225H82', [82, 225], 90) : ''),
    [21, 0, 272, 310],
  )
})
function bend(kb) {
  return [0, 0.6, 1].map((d, i) => {
    const H = [153 - 31 * d, 151 + 18 * d],
      S = point(H, [0, -82], d * 63),
      W = at(S, kb ? 13 - 14 * d : 19 - 17 * d, 84),
      U = kb ? at(S, 78, 30) : at(W, 13, -4)
    const legs = twoLegs(H, [155, 278], kb ? -43 : 19)
    if (kb) {
      const F = [107, 261],
        q = at(H, 6, -3),
        A = [161, 274]
      legs.nearLeg = [H, joint(H, F, -1, 59, 57), F, 53]
      legs.farLeg = [q, joint(q, A, -1, 65, 62), A]
      legs.back = shadow(166, 290, 39) + shadow(124, 286)
    }
    return plate(
      body({
        H,
        S,
        ...legs,
        nearArm: [S, mid(S, W), W, kb ? 'fist' : 'loose'],
        farArm: [at(S, 6, -3), mid(at(S, 6, -3), U), U, 'loose', kb ? -72 : -6],
        tilt: -d * 15,
        before: kb ? bell(at(W, 0, 7)) : '',
      }) + (i < 2 ? track('M98 154H63', [63, 154], 90) : ''),
      [28, 0, 275, 310],
    )
  })
}
export const hinge = bend(false),
  hinge1 = bend(true)
export const reach = [0, 1, 2].map((i) => {
  const H = [145, 151],
    S = [145, 69]
  return plate(
    body({ H, S, ...twoLegs(H, [145, 278]), ...(i === 0 ? rest(S) : ahead(S, i === 1 ? -85 : -173)) }) +
      (i === 1 ? track('M243 38Q242 -10 199 -25', [199, -25], 112) : ''),
    [20, -52, 272, 362],
  )
})
export const boxer = [0, 1, 2].map((i) => {
  const H = [153, 166],
    S = [162 + i * 3, 85],
    rearH = at(H, -5, -3),
    A = [101, 278],
    F = [216, 274]
  const legs = {
    nearLeg: [H, joint(H, A, -1, 65, 62), A],
    farLeg: [rearH, joint(rearH, F, -1, 65, 62), F],
  }
  const { nearArm, farArm } = guard(S)
  const punch = (p) => [p, at(p, 44, -6), at(p, 84, -20), 'fist', -97]
  return plate(
    body({
      H,
      S,
      ...legs,
      nearArm: i === 1 ? punch(S) : nearArm,
      farArm: i === 2 ? punch(at(S, 7, -4)) : farArm,
      tilt: -5,
      back: shadow(115) + shadow(225, 286),
    }),
    [27, 10, 277, 302],
  )
})
export const march = [0, 1, 2].map((i) => {
  const H = [150, 151],
    S = [150, 69]
  const { nearLeg, farLeg } = twoLegs(H, [148, 278])
  const forward = (p) => [p, at(p, 19, 40), at(p, 59, 39), 'fist', -80]
  const behind = (p) => [p, at(p, -31, 31), at(p, -23, 71), 'fist', -9]
  const lift = (p) => [p, at(p, 44, 48), at(p, 23, 106), 16]
  const Q = at(S, 6, -2)
  return plate(
    body({
      H,
      S,
      nearLeg: i === 1 ? lift(H) : nearLeg,
      farLeg: i === 2 ? lift(at(H, 6, -4)) : farLeg,
      nearArm: i === 1 ? behind(S) : forward(S),
      farArm: i === 1 ? forward(Q) : behind(Q),
      back: shadow(164, 290, 43),
    }),
    [36, 0, 227, 310],
  )
})
