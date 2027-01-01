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
  shorts,
} from './athlete.mjs'
import { track } from './pilots.mjs'
const centre = 170
const signs = [-1, 1]
const both = (fn) => signs.map(fn).join('')
const flip = (v, sign) => G([centre, 0], G([-centre, 0], v), 0, sign)

function chest(H, r = 0, twist = false, inflation = 0) {
  const S = point(H, [0, -82], r)
  const neutral = head(S, r, 0, !twist),
    face = twist < 0 ? flip(neutral, -1) : neutral
  const half = (side) =>
    G(
      [0, 0],
      P(
        'M-1 -88Q6 -87 10 -91Q14 -89 29 -85Q36 -81 34 -70L31 -59L24 -41L22 -31L24 -27L21 -23L24 -19L23 -9L24 0Q15 3 -1 2Z',
        'url(#tee)',
      ) +
        P(
          'M18 -86L32 -83L31 -62L24 -50L20 -43L21 -32L13 -21L21 -24L11 -14L22 -17L21 -5L18 1L11 0L17 -10L5 -12L16 -29L6 -34L17 -35L18 -48L3 -55L22 -58L27 -67Z',
          '#1336bd',
        ) +
        P('M3 -80L20 -83L14 -78L19 -78L23 -73Q16 -77 3 -77Z', '#4274ff') +
        L('M2 -57L13 -55L21 -58M20 -34L21 -29L17 -25M6 -11L17 -14', '#1232bd', 1.25) +
        L('M24 -76Q30 -74 31 -62M22 -57L20 -44L18 -36M1 -2L21 -4', '#719aff', 0.9),
      0,
      side,
    )
  return (
    face +
    G(
      H,
      half(-1) +
        half(1) +
        P('M-7 -86Q0 -88 7 -85L4 -65L1 -58L-6 -72Z', '#2052f0') +
        P('M-11 -90Q0 -82 11 -90Q8 -78 0 -79Q-9 -80 -11 -90Z', '#1334a9') +
        L('M-12 -89Q-1 -74 12 -89', '#719aff', 0.8) +
        P('M10 -67L16 -74L14 -67ZM15 -67L19 -72L18 -67Z', '#f4f6ff'),
      r,
      twist ? 0.87 : 1 + inflation,
    )
  )
}
function runners(A, side) {
  return G(
    A,
    P('M-8 -8Q0 -4 7 -9L13 -4L22 4Q26 10 20 12L-7 12Q-12 11 -10 3Z', '#fafbf9') +
      P('M-10 5L-7 -5L0 -2L6 -6L14 -2L21 6L10 8L0 6Z', '#adb5c2') +
      P('M-8 -1L0 3L6 -2L8 4L5 7L-9 5ZM11 5L14 0L21 5L15 7Z', '#193fd7') +
      L('M5 -4L12 -2M6 -1L14 1M9 2L15 4', '#fafafa', 1.5) +
      L('M-9 11H-3M1 11.5H5M8 11.5H11M14 11.5Q20 12 23 10', ink, 1.2),
    0,
    side,
  )
}
function legs(H, gap = 25, knee = 0, offset = 0) {
  const hip = G(
    H,
    P('M-23 -7Q0 -3 23 -7L28 16L13 23L0 21L-13 23L-28 16Z', 'url(#air)') +
      L('M-19 -3Q0 0 19 -3', '#575f73', 1.3) +
      L('M0 -3V12', ink, 2),
  )
  return (
    hip +
    both((sign) => {
      const A = [centre + gap * sign, 278]
      const h = at(H, 12 * sign, 3),
        K = at(mid(h, A), knee * sign + offset, 0)
      return shadow(A[0] + 5 * sign) + leg([h, K, A, 0, sign], false, runners(A, sign))
    })
  )
}
function renderBoth(S, poses) {
  return both((s) => {
    const [sh, e, w, k, r] = poses(s)
    return arm([sh, e, w, k, r, s], s === 1, true)
  })
}

export const thruster = [0, 1, 2].map((i) => {
  const H = [centre, i === 0 ? 201 : 151],
    S = at(H, 0, i === 0 ? -76 : -82),
    p = at(S, 0, i === 2 ? -104 : -11)
  const lower = legs(H, 43, i === 0 ? 11 : 3)
  const arms = renderBoth(S, (s) => {
    const sh = at(S, s * 29, 0),
      e = at(S, s * (i === 0 ? 35 : i === 1 ? 37 : 25), i === 2 ? -45 : 39),
      W = at(p, s * 20, 13)
    return [sh, e, W, 'fist', s * 158]
  })
  return plate(
    lower + chest(H) + bell(p) + arms + (i === 1 ? track('M241 69V15', [241, 15], 180) : ''),
    [32, -52, 276, 361],
  )
})
export const wall = [0, 1].map((i) => {
  const H = [centre, 151],
    S = at(H, 0, -82),
    wall =
      P('M65 -38H275V268H65Z', '#d4d8db') +
      L('M65 -38V268H275V-38M65 252H275M65 0H275M65 57H275M65 114H275M65 171H275M65 228H275', '#a5acb6')
  const arms = renderBoth(S, (s) => {
    const sh = at(S, s * 29, 0),
      e = at(S, s * (i ? 58 : 71), i ? -35 : 8),
      W = at(e, i ? -7 * s : 0, -40)
    return [sh, e, W, 'loose', s * 179]
  })
  return plate(
    wall +
      legs(H, 24) +
      chest(H) +
      arms +
      (i === 0
        ? both((s) => track('M' + (centre + 92 * s) + ' 64V12', [centre + 92 * s, 12], 180))
        : ''),
    [36, -50, 268, 360],
  )
})
function chestHands(S) {
  return renderBoth(S, (s) => [at(S, s * 28, 0), at(S, s * 43, 38), at(S, s * 7, 12), 'fist', s * 148])
}
export const breath = [0, 1].map((i) => {
  const H = [centre, 151],
    S = at(H, 0, -82)
  const arms = renderBoth(S, (s) => {
    const sh = at(S, s * (i ? 28 : 31), 0),
      e = at(S, s * (i ? 46 : 50), 38),
      W = at(S, s * (i ? 23 : 26), 26)
    return [sh, e, W, 'loose', s * 102]
  })
  return plate(
    legs(H, 23) +
      chest(H, 0, false, i ? 0 : 0.08) +
      arms +
      both((s) =>
        track(
          'M' + (centre + (i ? 91 : 62) * s) + ' 94H' + (centre + (i ? 62 : 91) * s),
          [centre + (i ? 62 : 91) * s, 94],
          (i ? 90 : -90) * s,
        ),
      ),
    [43, 0, 254, 310],
  )
})
export const side = [0, 1, 2].map((i) => {
  const H = [centre, 151],
    r = i === 2 ? 26 : 0,
    S = point(H, [0, -82], r)
  const arms = renderBoth(S, (s) => {
    const raised = s < 0 && i !== 0,
      sh = point(S, [s * 28, 0], r)
    const a = raised ? 176 + r : i === 2 ? r - 21 : -s * 6
    return [sh, point(sh, [0, 45], a), point(sh, [0, 85], a), 'loose', a]
  })
  return plate(
    legs(H, 32) +
      chest(H, r) +
      arms +
      (i === 1 ? track('M187 -11Q223 -12 246 16', [246, 16], -35) : ''),
    [54, -55, 258, 365],
  )
})
export const shift = [0, 1, 2].map((i) => {
  const H = [centre + [0, 43, -43][i], i ? 185 : 168],
    S = at(H, 0, -82)
  const base = legs(H, 76, i ? 6 : 4, [0, 8, -8][i])
  const c = base + chest(H) + chestHands(S)
  return plate(c + (i === 0 ? track('M222 143H268', [268, 143], -90) : ''), [31, 8, 278, 302])
})
export const rotate = [0, 1, 2].map((i) => {
  const H = [centre, 151],
    S = at(H, 0, -82),
    direction = [0, 1, -1][i],
    pose = (s) => {
      const sh = at(S, s * (i ? 26 : 30), 0),
        e = at(S, s * (i ? 20 : 24) + direction * 12, 37),
        W = at(S, s * -8 + direction * 6, s > 0 ? 13 : 19)
      return [sh, e, W, 'loose', s * 129]
    }
  const arms = renderBoth(S, pose)
  const upper = chest(H, 0, direction) + arms
  const arrow = i === 0 ? '' : track('M115 113Q145 148 225 118', [225, 118], -115)
  return plate(legs(H, 23) + upper + (i === 2 ? flip(arrow, -1) : arrow), [50, 0, 240, 310])
})
