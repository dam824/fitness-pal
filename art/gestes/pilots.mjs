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
export const track = (d, tip, r) =>
  L(d, '#fff', 5) + L(d, '#1847ec', 2.2) + G(tip, P('M-6 -5L0 5L6 -5Z', '#1847ec'), r)
export const plank = (depth = 0) => {
  const A = [48 + depth * 23, 259 + depth ** 3 * 6],
    S = [252 + depth * 35, 198 + depth * 56],
    H = at(mid(A, S, 0.608), 0, -1),
    W = [246, 283]
  const nearLeg = [H, mid(H, A, 0.51), A, 72 + depth * 42],
    farLeg = [at(H, 5, -4), mid(at(H, 5, -4), at(A, 10, -4)), at(A, 10, -4), 72 + depth * 42]
  const farS = at(S, 7, -4),
    farW = at(W, 13, -4)
  return {
    H,
    S,
    farLeg,
    nearLeg,
    farArm: [farS, joint(farS, farW), farW],
    nearArm: [S, joint(S, W), W],
    back: shadow(54) + shadow(265, 290, 38) + shadow(164, 290, 145, 7),
    tilt: -6,
  }
}
export const strict = [0, 0.48, 1].map((d, i) =>
  plate(body(plank(d)) + (i < 2 ? track('M247 133V165', [247, 165], 0) : ''), [6, 117, 343, 195]),
)
const standLegs = (H) => ({
  farLeg: [at(H, 5, -3), at(H, 17, 62), [H[0] + 18, 274]],
  nearLeg: [H, at(H, -3, 64), [H[0] - 5, 278]],
})
const bench = G(
  [250, 173],
  P('M7 3H78V117H7Z', '#aaaeb5') +
    P('M7 3L18 -8H89L78 3Z', '#ced1d4') +
    P('M78 3L89 -8V105L78 117Z', '#777e8d') +
    P('M3 0L14 -10H91V0L80 10H3Z', ink) +
    P('M3 0L14 -10H91L80 0Z', '#52596a') +
    L('M14 109H71', '#969aa4', 1.8),
)
export const row = [0, 0.55, 1].map((d, i) => {
  const H = [117, 161],
    S = [192, 127],
    W = [191 - 33 * d, 213 - 61 * d],
    E = joint(S, W),
    F = [268, 166],
    Q = at(S, 4, -4)
  return plate(
    body({
      H,
      S,
      farLeg: [at(H, 6, -3), [173, 209], [169, 274]],
      nearLeg: [H, [132, 219], [107, 278]],
      nearArm: [S, E, W, 'fist'],
      farArm: [Q, joint(Q, F), F],
      tilt: -11,
      back: shadow(125, 290, 47) + shadow(178, 286) + shadow(285, 290, 55) + bench,
      before: bell(at(W, 0, 6)),
    }) + (i < 2 ? track('M176 100Q148 103 138 119', [138, 119], 34) : ''),
    [44, 54, 310, 256],
  )
})
export const step = [0, 1, 2, 3].map((i) => {
  const H = [175, 198],
    S = [256, 194],
    A = [177, 278],
    F = [195, 274],
    W = [250, 283],
    Q = [261, 190],
    U = [264, 279]
  const crouch = {
    H,
    S,
    nearLeg: [H, joint(H, A, -1, 65, 62), A],
    farLeg: [at(H, 6, -6), joint(at(H, 6, -6), F, -1, 65, 62), F],
    nearArm: [S, mid(S, W), W],
    farArm: [Q, mid(Q, U), U],
    back: shadow(196, 290, 44) + shadow(266, 290, 34),
    tilt: -30,
  }
  const stand = {
    H: [189, 151],
    S: [189, 69],
    ...standLegs([189, 151]),
    farArm: [[196, 66], [210, 111], [218, 150], 'loose', -8],
    nearArm: [[189, 69], [179, 113], [180, 154], 'loose'],
    back: shadow(201, 290, 48),
  }
  if (i === 0)
    Object.assign(crouch, {
      farLeg: [at(H, 6, -5), [114, 221], [59, 255], 74],
      back: crouch.back + shadow(61, 286),
    })
  return plate(
    body(i === 3 ? stand : i === 1 ? plank() : crouch) +
      (i === 0
        ? track('M142 264H97', [96, 264], 90)
        : i === 2
          ? track('M72 264H129', [130, 264], -90)
          : ''),
    [0, 0, 340, 310],
  )
})
