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
import { plank, track } from './pilots.mjs'

export const climber = [0, 1, 2].map((i) => {
  const a = plank(),
    { H } = a
  if (i === 1) a.nearLeg = [H, at(H, 57, 29), at(H, -1, 38), 45]
  if (i === 2) a.farLeg = [at(H, 5, -4), at(H, 61, 24), at(H, 2, 32), 43]
  return plate(
    body(a) + (i === 1 ? track('M113 273L149 267', [149, 267], -103) : ''),
    [6, 136, 316, 177],
  )
})
export const pike = [0, 0.55, 1].map((d, i) => {
  const A = [52, 268 - d * 6],
    H = [118 + 40 * d, 158 + 34 * d],
    S = [165 + 67 * d, 211 + 23 * d],
    W = [210, 283],
    Q = at(S, 6, -5),
    U = at(W, 13, -4)
  const F = at(A, 10, -4),
    J = at(H, 6, -4),
    K = mid(H, A, 0.51)
  return plate(
    body({
      A,
      H,
      S,
      nearLeg: [H, K, A, 25 + d * 20],
      farLeg: [J, mid(J, F), F, 25 + d * 20],
      nearArm: [S, i === 0 ? mid(S, W) : joint(S, W), W],
      farArm: [Q, i === 0 ? mid(Q, U) : joint(Q, U), U],
      tilt: -9 + 8 * d,
      back: shadow(74) + shadow(228, 290, 34),
    }) + (i === 0 ? track('M219 194L255 223', [255, 223], -50) : ''),
    [11, 112, 300, 200],
  )
})
function knees(i, cat = false) {
  const H = cat ? [148, 217 - i * 7] : [150, 208],
    S = cat ? [229 - i * 6, 198 - i * 4] : [231, 197],
    K = [148, cat ? 280 : 271],
    A = cat ? [86, 279] : [88, 259],
    W = [230, 283],
    Q = at(S, 6, -4),
    U = at(W, 14, -4),
    r = cat ? 163 : 73
  return {
    H,
    S,
    farLeg: [at(H, 5, -4), at(K, 10, -4), at(A, 9, -4), r],
    nearLeg: [H, K, A, r],
    nearArm: [S, mid(S, W), W],
    farArm: [Q, mid(Q, U), U],
    back: shadow(235, 290, 41) + shadow(83, 290, 37) + (cat ? shadow(150) : ''),
    tilt: cat ? i * 33 : 0,
  }
}
export const cat = [0, 1].map((i) => {
  const a = knees(i, true)
  if (i)
    a.middle = G(
      a.H,
      P('M-3 -18Q28 -56 80 -24L67 -9L32 -2L5 7Z', 'url(#tee)') +
        L('M-3 -18Q29 -56 80 -24', '#0e289a', 1.8),
    )
  return plate(body(a), [24, 129, 288, 184])
})
function touches(bear) {
  return [0, 1, 2].map((i) => {
    const a = bear ? knees(0) : plank(),
      { H, S } = a,
      Q = at(S, 16, 6),
      W = at(S, 0, 26),
      E = at(S, -35, 31)
    const R = at(S, -13, -5),
      V = at(S, -14, 86),
      U = at(S, 21, 81)
    a.nearArm = [R, mid(R, V), V]
    a.tilt = -16
    a.farLeg[2] = at(a.farLeg[2], 15, -4)
    a.before = G(
      Q,
      P('M-16 -4Q9 -12 13 1L15 17Q0 21 -15 17Z', '#102cb3') + L('M-13 14Q0 18 13 14', '#5884ff', 1),
    )
    a.farArm = [Q, mid(Q, U), U]
    if (i === 1) a.nearArm = [R, at(S, -34, 36), at(S, 4, 49), 'loose', -119]
    if (i === 2) a.nearArm = [R, E, W, 'loose', -119]
    return plate(
      body(a) +
        (i === 1
          ? track(
              'M' + (S[0] + 50) + ' 264Q' + (S[0] + 56) + ' 243 ' + (S[0] + 39) + ' 222',
              [S[0] + 39, 222],
              145,
            )
          : ''),
      bear ? [45, 135, 265, 176] : [6, 133, 319, 178],
    )
  })
}
export const tap = touches(false),
  beast = touches(true)
export const lizard = [0, 1, 2].map((i) => {
  const a = plank()
  if (i > 0) {
    a.H = [171, 229]
    a.S = [238, 192]
    a.nearLeg = [a.H, [237, 216], [254, 278]]
    a.farLeg = [at(a.H, 7, -4), [116, 238], [55, 255], 72]
    a.nearArm = [a.S, [220, 237], [205, 283]]
    a.farArm = [
      [236, 196],
      [236, 237],
      [236, 279],
    ]
    if (i === 2) {
      a.nearArm = [[235, 176], [231, 132], [230, 91], 'loose', 178]
      a.farArm = [
        [236, 208],
        [236, 244],
        [236, 279],
      ]
      a.tilt = -52
    }
    a.back = shadow(254, 290, 51) + shadow(61, 286, 31)
  }
  return plate(
    body(a) + (i === 1 ? track('M287 245Q327 170 269 128', [269, 128], 132) : ''),
    [5, 44, 330, 268],
  )
})
function supine(H, S, A, K, raised = false, hold = false) {
  const f = at(H, 5, -4),
    F = at(A, 12, -4),
    Q = at(S, 4, -3)
  const reach = (p, r) => [p, point(p, [0, 45], r), point(p, [0, 86], r), 'loose', r]
  const nearArm = raised ? reach(S, hold ? 107 : -101) : [S, at(S, 42, 11), at(S, 85, 16)]
  const farArm = raised ? reach(Q, hold ? 113 : -96) : [Q, at(Q, 42, 11), at(Q, 85, 16)]
  const r = angle(S, H)
  const contact =
    hold || raised
      ? G(
          H,
          P('M-52 -9Q-36 -14 -18 -14L3 -19L8 16L-30 23Q-44 22 -52 -9Z', '#1239b8') +
            L('M-39 24H-11', '#173fec', 4),
        )
      : ''
  return {
    H,
    S,
    nearLeg: [H, K, A, raised ? -28 : 0],
    farLeg: [f, at(K, 8, -4), F, raised ? -28 : 0],
    nearArm,
    farArm,
    tilt: raised ? 14 : -90 - r,
    back:
      shadow(H[0], 290, 90, 7) +
      contact +
      (!raised ? shadow(A[0] + 15, 290, 42) + shadow(S[0] - 15, 290, 54) : ''),
  }
}
export const bridge = [0, 0.5, 1].map((d) => {
  const S = [79, 267],
    H = [161 - 12 * d, 266 - 42 * d],
    A = [243, 278],
    K = joint(H, A, -1, 64, 62)
  return plate(
    body(supine(H, S, A, K)) + (d < 1 ? track('M144 224V190', [144, 190], 180) : ''),
    [3, 154, 304, 160],
  )
})
export const hollow = [0, 1, 2].map((i) => {
  const H = [214, 266],
    S = i === 2 ? [132, 267] : [136, 242],
    A = i === 0 ? [302, 204] : i === 1 ? [334, 220] : [296, 278],
    K = i === 1 ? mid(H, A) : joint(H, A, -1, 64, 62)
  return plate(body(supine(H, S, A, K, i !== 2, i === 1)), [4, 95, 387, 232])
})
