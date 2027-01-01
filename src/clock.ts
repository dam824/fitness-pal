import { plan, type Assessment, type Kind, type Level, type Plan } from './sport'
export function startRun(
  day: number,
  level: Level,
  kind: Kind,
  initial: string,
  assessment?: Assessment,
) {
  return {
    day,
    level,
    kind,
    initial,
    ...(assessment ? { assessment: { ...assessment } } : {}),
    index: 0,
    elapsed: 0,
    active: 0,
    laps: [] as number[],
    hits: [] as number[],
    skipped: false,
  }
}
export type Run = ReturnType<typeof startRun>
export function tick(r: Run, p: Plan, ms: number) {
  if (ms < 0 || ms > 2500 || !Number.isFinite(ms)) return 'pause'
  while (ms > 0 && r.index < p.steps.length) {
    const end = p.steps[r.index].seconds * 1000
    const dt = Math.min(ms, end - r.elapsed)
    r.elapsed += dt
    r.active += dt
    ms -= dt
    if (r.elapsed >= end) {
      r.elapsed = 0
      r.index++
    }
  }
  return r.index === p.steps.length ? 'end' : 'running'
}
export function hit(r: Run, p: Plan) {
  const s = p.steps[r.index]
  if (!s) return
  if (s.block === 'EMOM') {
    if (r.hits.includes(s.round)) r.hits.splice(r.hits.indexOf(s.round), 1)
    else r.hits.push(s.round)
  } else if (['time', 'amrap'].includes(s.mode) && (!p.rounds || r.laps.length < p.rounds)) {
    const sec = Math.max(1, Math.ceil(r.elapsed / 1000))
    if (!r.laps.length || sec - r.laps.at(-1)! >= 2) r.laps.push(sec)
  }
}
export function result(r: Run, full: boolean) {
  const p = plan(r.day, r.level, r.kind, r.assessment)
  const measured = !!(r.hits.length || r.laps.length)
  const laps = r.laps.map((s, i) => s - (r.laps[i - 1] || 0))
  return {
    kind: r.kind,
    day: r.day,
    level: r.level,
    initial: r.initial,
    done: full && !r.skipped,
    mins: Math.round(r.active / 600) / 100,
    ...(measured
      ? r.kind === 'B'
        ? { minutes: r.hits.length }
        : {
            rounds: laps.length,
            laps,
            time: r.kind === 'C' && laps.length === p.rounds ? r.laps.at(-1) : undefined,
          }
      : {}),
  }
}
export function stamp(s: number) {
  return [Math.floor(s / 60), Math.floor(s % 60)].map((n) => ('' + n).padStart(2, '0')).join(':')
}
