// Atelier Élan — coordonnées d’illustration 2D, en unités de planche.
// Les points d’articulation sont tracés à la main. Le relief et les contacts sont des tracés locaux.
export const ink = '#192133',
  coal = '#232837',
  skin = '#c37956',
  light = '#eca576',
  shade = '#974e38',
  hair = '#23212a'
export const at = (a, x = 0, y = 0) => [a[0] + x, a[1] + y]
export const mid = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t)
export const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const angle = (a, b) => (Math.atan2(a[0] - b[0], b[1] - a[1]) * 180) / Math.PI
export const turn = (p, r) => [
  p[0] * Math.cos((r * Math.PI) / 180) - p[1] * Math.sin((r * Math.PI) / 180),
  p[0] * Math.sin((r * Math.PI) / 180) + p[1] * Math.cos((r * Math.PI) / 180),
]
export const point = (o, p, r) => at(o, ...turn(p, r))
export const joint = (a, b, dir = 1, u = 45, v = 41) => {
  const d = len(a, b),
    k = (u * u - v * v + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, u * u - k * k)) * dir
  return at(mid(a, b, k / d), (h * (a[1] - b[1])) / d, (h * (b[0] - a[0])) / d)
}
export const P = (d, c = ink, stroke = 'none', w = 1) =>
  '<path d="' + d + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + w + '"/>'
export const L = (d, c = ink, w = 1) => P(d, 'none', c, w)
export const G = (p, content, r = 0, sx = 1, sy = 1) =>
  '<g transform="translate(' +
  p +
  ') rotate(' +
  r +
  ') scale(' +
  sx +
  ' ' +
  sy +
  ')">' +
  content +
  '</g>'
export const O = (p, w, h, c) =>
  '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + w + '" ry="' + h + '" fill="' + c + '"/>'
const grad = (id, colors, x2 = 1, y2 = 0) =>
  '<linearGradient id="' +
  id +
  '" x2="' +
  x2 +
  '" y2="' +
  y2 +
  '">' +
  colors
    .map((c, i) => '<stop offset="' + i / (colors.length - 1) + '" stop-color="' + c + '"/>')
    .join('') +
  '</linearGradient>'
const ref = (id) => 'url(#' + id + ')'
export const defs =
  '<defs>' +
  grad('flesh', ['#ae573c', '#e4976a', '#f7b487', '#e59468', '#bf6444']) +
  grad('shadow', ['#753b34', '#ad5d40', '#c87853']) +
  grad('frontShade', ['#ad573c', '#d4835e', '#f2a779', '#d37952']) +
  grad('tee', ['#102699', '#1847ed', '#285fff', '#1237c5']) +
  grad('sleeve', ['#112ca4', '#1d4fff', '#3973ff'], 0.15, 1) +
  grad('air', ['#10162a', '#292f41', '#3b4154']) +
  grad('kb', ['#3a4255', '#161c2b', '#353c52'], 0.3, 1) +
  '<radialGradient id="blur"><stop offset="0" stop-color="#333942" stop-opacity=".25"/><stop offset="1" stop-color="#333942" stop-opacity="0"/></radialGradient></defs>'
export const shadow = (x, y = 290, w = 31, h = 4) => O([x, y], w, h, ref('blur'))
export function plate(content, view = [0, 0, 360, 315], base = 290) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    view.join(' ') +
    '" stroke-linecap="round" stroke-linejoin="round">' +
    defs +
    L('M' + (view[0] + 10) + ' ' + (base + 0.5) + 'h' + (view[2] - 20), '#a8b1b8', 0.8) +
    content +
    '</svg>'
  )
}
export function head(S, r, tilt = 0, front = false) {
  const supine = S[1] > 264 && r < -70
  const shift = supine ? turn([-4, 10], -r) : [0, 0]
  const neck =
    P('M-13 3Q-12 -7 -8 -9L-6 -26L10 -22L11 -11L17 -6L11 7Z', ref('flesh')) +
    P('M-9 -9L-5 -24L12 -24L11 -11L16 -7L9 -8L1 -14L3 -5Z', shade)
  const face = front
    ? P(
        'M-14 -34Q-15 -47 0 -49Q15 -48 14 -33Q18 -36 15 -27L13 -26L10 -18Q0 -7 -10 -18L-13 -26Q-18 -26 -16 -34Z',
        ref('flesh'),
      ) +
      P('M-13 -32L-12 -39Q2 -44 9 -41L12 -33L14 -31Q18 -49 9 -50Q6 -55 -8 -51Q-18 -49 -14 -32Z', hair) +
      P('M-13 -31L-8 -23Q0 -27 8 -23L13 -31L11 -20Q0 -5 -11 -20Z', hair) +
      L('M-10 -32L-4 -31M4 -31L10 -32M-7 -30h2M5 -30h2', hair, 1.45) +
      L('M0 -31L-2 -26H1', shade, 1) +
      L('M-3 -21H3', skin, 1)
    : P(
        'M-6 -28Q-11 -45 4 -48Q18 -51 22 -41L23 -33L22 -31L26.5 -25.6Q26.7 -24 23 -24L22 -17Q20 -13 12 -16L3 -20L-2 -22Z',
        ref('flesh'),
      ) +
      P('M22 -30L20 -29L19 -27L20 -24L25 -25L23 -23L22 -22L14 -23L13 -26Z', '#d58159') +
      P(
        'M-8 -23Q-14 -35 -11 -41Q-9 -47 -3 -48L-6 -50Q1 -50 7 -53L6 -51Q22 -55 24 -46Q24 -41 18 -41Q9 -43 6 -37L6 -30L3 -28L2 -32Q-1 -36 -4 -32L-3 -26Z',
        hair,
      ) +
      P('M-10 -39Q-6 -47 4 -46L0 -44Q13 -51 21 -47Q15 -47 9 -44Q3 -44 -2 -39Z', '#393744') +
      P('M3 -34L6 -33L9 -25L13 -23L17 -23L20 -22L23 -22L22 -16Q21 -12 14 -14Q8 -16 3 -22Z', hair) +
      P('M-3 -27Q-7 -35 0 -34Q5 -33 4 -27Q0 -22 -3 -27Z', '#dd865d') +
      L('M-2 -31Q1 -33 1 -29L0 -28', shade, 0.9) +
      L('M15 -32Q17 -33 21 -33M18 -30L20 -30', hair, 1.6) +
      L('M19 -20H22', light, 0.8)
  return G(S, G([0, 0], neck, tilt * 0.62, 1, 1.08) + G(shift, face, tilt), r)
}
export function torso(H, S, tilt = 0) {
  const r = angle(S, H),
    v = len(S, H) / 82
  return (
    head(S, r, tilt) +
    G(
      H,
      P(
        'M-20 1Q-17 -11 -17 -19L-19 -22L-18 -31Q-23 -48 -23 -64Q-22 -80 -12 -88Q-5 -86 9 -89L17 -85Q25 -78 24 -65Q25 -57 20 -52Q16 -39 17 -26L19 -21L17 -19L20 -12L18 -8L19 3Q0 7 -20 1Z',
        ref('tee'),
      ) +
        P(
          'M-20 1L-16 -19L-19 -22L-18 -31Q-22 -53 -21 -68L3 -70Q10 -59 -10 -54L-14 -39L-10 -25L9 -12L-11 -20L-10 -14L6 -7L-10 -10L-7 -2Z',
          '#102aab',
        ) +
        P(
          'M24 -64Q22 -52 10 -54L15 -50L17 -29L11 -23L17 -25L19 -22L6 -14L17 -18L18 -12L9 -10L19 -9L19 3L12 3L8 -38L4 -48Z',
          '#153bbc',
        ) +
        L('M-15 -11Q-14 -34 -19 -54M-18 -3Q-8 1 17 -1M-10 -88Q5 -85 16 -86', '#5683ff', 0.85) +
        L('M8 -88L17 -86L19 -82', '#0c238f', 2.4) +
        P('M15 -71L20 -77L18 -71ZM19 -71L22 -75L21 -71Z', '#f4f6ff'),
      r,
      1,
      v,
    )
  )
}
export function shorts(H, r = 0) {
  return G(
    H,
    P('M-19 -11Q0 -6 19 -9L18 3Q19 17 10 19L-13 21Q-30 14 -24 1Z', ref('air')) +
      P('M-20 -11Q0 -7 19 -9L19 -5Q0 -3 -22 -7Z', ink) +
      L('M-22 -5L-24 0', '#687183', 1),
  )
}
export function shoe(A, r = 0, far = false, x = 1) {
  return G(
    A,
    P(
      'M-7 -9Q0 -5 5 -10L7 -5L13 -2L23 3L29 3Q33 5 31 10L25 12L-9 12Q-12 8 -10 1Z',
      far ? '#838b9c' : '#f9faf7',
    ) +
      P('M-9 1L-6 -5L4 0L11 -4L18 1L13 7L-9 7Z', far ? '#323b50' : '#a2aab9') +
      P('M-10 0L-4 0L1 4L-3 8L-11 7ZM2 7L11 0L15 0L8 7Z', '#193fd7') +
      L('M12 -2L8 1M15 0L12 3M18 2L15 5', '#fafaf9', 1.25) +
      P('M-11 6Q-3 7 11 7Q28 9 31 5L31 9Q29 12 21 12L-10 12Z', far ? '#bbc0c6' : '#fff') +
      L('M-10 11.5H-3M1 11.5H5M8 11.5H11M14 11.5Q28 12 31 9', ink, 1.2),
    r,
    x,
  )
}
export function leg([H, K, A, r = 0, x = 1], far = false, foot = shoe(A, r, far, x)) {
  const f = ref(far ? 'shadow' : 'flesh')
  const upper = G(
    H,
    P('M-15 9Q-19 22 -11 43L-9 60Q-10 74 1 74Q11 75 11 62Q20 40 17 20L14 3Z', f) +
      P('M-13 32L6 40Q-11 42 -5 60L-1 67L-9 65Z', far ? '#814336' : shade) +
      L('M11 55L8 58', shade, 1),
    angle(H, K),
    x,
    len(H, K) / 66,
  )
  const lower = G(
    K,
    P('M-8 -1Q-21 17 -10 33L-7 54L-7 64L6 64L5 49L9 16L10 -1Q4 -8 -8 -1Z', f) +
      P('M-8 3Q-15 25 -4 32L-3 19L1 42L-5 49L-11 33Q-18 17 -8 3Z', far ? '#874132' : shade) +
      P('M-10 38Q0 41 7 38L7 53L8 62L-9 62L-8 52Z', far ? '#bac1ce' : '#fdfdfa') +
      L('M-9 41Q0 44 6 41M-9 44Q0 47 6 44', '#2145c2', 1.65),
    angle(K, A),
    x,
    len(K, A) / 62,
  )
  const shorts = G(
    H,
    P(
      'M-21 -2Q-8 -10 16 -3Q22 12 20 24L21 36Q-5 41 -18 36L-18 28Q-24 21 -21 -2Z',
      far ? '#191f30' : ref('air'),
    ) +
      P('M-20 11L-13 20L-12 36L-18 36Z', ink) +
      P('M14 -2L20 16L18 33L11 10L3 6Z', '#252b3a') +
      L('M-14 3L-9 17L-8 34M-17 33Q-4 37 19 33', '#575f73', 0.9) +
      P('M9 29L15 24L13 29ZM14 29L17 26L17 29Z', '#d9dfea'),
    angle(H, K),
    x,
    len(H, K) / 66,
  )
  return lower + upper + shorts + foot
}
export function bell(p, r = 0, flip = false) {
  return G(
    p,
    L('M-8 21Q-23 -1 -9 -1H9Q23 -1 8 21', ink, 6.8) +
      L('M-11 15Q-20 0 -10 -2M10 -2Q19 0 11 15', '#61687a', 1.6) +
      P('M-10 43Q-23 34 -15 20Q-11 12 0 12Q11 12 15 20Q23 34 10 43Z', ref('kb')) +
      L('M-14 24Q-12 16 -2 16', '#808797', 1.35) +
      O([0, 28], 8, 8, '#37405b') +
      L(
        'M-2 25Q-2 22 0 22Q3 22 3 25Q3 27 0 28Q-3 27 -2 25ZM0 28Q4 29 3 32Q0 35 -3 32Q-4 29 0 28',
        '#eee',
        1.2,
      ),
    r,
    1,
    flip ? -1 : 1,
  )
}
export function hand(W, kind = 'flat', r = 0, far = false, x = 1) {
  const f = ref(far ? 'shadow' : 'flesh'),
    line = far ? '#6c372e' : shade
  const shape =
    kind === 'flat'
      ? P('M-5 -3Q-8 7 -2 7H24Q26 4 22 4L17 2L10 1L4 -3Z', f) +
        L('M4 3L9 5H14M14 3L18 5H23M17 2L20 4H24', line, 0.8)
      : kind === 'fist'
        ? P('M-5 -3L-9 3Q-10 11 -7 12L6 13Q10 10 8 5L6 0L4 -3Z', f) +
          L('M-5 8L-5 12M-1 9L-1 12M3 9L3 12M6 4Q2 3 1 6L5 7', line, 1)
        : P('M-5 -3L-6 7L-4 21Q-2 24 -1 21Q1 25 3 22L5 17L6 10L9 14Q11 14 10 11L7 3L4 -3Z', f) +
          L('M-1 11V21M2 12V21M5 8V16', line, 0.85)
  return G(W, shape, r, x)
}
export function arm([S, E, W, kind = 'flat', r = 0, x = 1], far = false, front = false) {
  const f = ref(far ? (front ? 'frontShade' : 'shadow') : 'flesh')
  const up = G(
    S,
    P('M-10 2Q-17 17 -11 28L-7 46Q-5 54 4 51Q10 50 9 41Q15 34 12 22L10 2Z', f) +
      P('M-11 17L5 18L-5 26L-5 41L-8 46L-11 31Z', far ? '#763935' : shade) +
      L('M9 39L4 39L2 36', far ? '#71352f' : shade, 1),
    angle(S, E),
    x,
    len(S, E) / 45,
  )
  const fore = G(
    E,
    P('M-7 -2Q-14 8 -9 20L-5 38L-5 43L5 43L8 25Q15 5 6 -2Q-1 -5 -7 -2Z', f) +
      P('M-8 3Q-10 18 -1 23L-2 35L-5 39L-10 17Q-12 8 -8 3Z', far ? '#7f4036' : shade) +
      (far ? '' : P('M-6 30L7 30L6 36L-6 36Z', ink) + L('M-4 32H1', '#565e70', 1.3)),
    angle(E, W),
    x,
    len(E, W) / 41,
  )
  const sleeve = G(
    S,
    P('M-14 1Q-14 -14 0 -14Q14 -14 14 3L15 18Q0 21 -15 18Z', far ? '#1131ae' : ref('sleeve')) +
      P('M-14 0Q-12 -11 3 -14L-9 -5L-11 18L-15 18Z', '#0e289a') +
      L('M-13 15Q0 18 13 15', '#7396ff', 0.9),
    angle(S, E),
    x,
  )
  return up + (front ? sleeve + fore : fore + sleeve) + hand(W, kind, r, far && !front, x)
}
export function body({
  H,
  S,
  farLeg,
  nearLeg,
  farArm,
  nearArm,
  tilt = 0,
  back = '',
  middle = '',
  before = '',
  after = '',
  between = '',
  armsBehind = false,
}) {
  const r = angle(S, H)
  const lower = shorts(H, r) + leg(nearLeg)
  return (
    back +
    leg(farLeg, true) +
    arm(farArm, true) +
    (armsBehind ? lower : '') +
    torso(H, S, tilt) +
    middle +
    (armsBehind ? '' : lower) +
    before +
    arm(nearArm) +
    after
  )
}
