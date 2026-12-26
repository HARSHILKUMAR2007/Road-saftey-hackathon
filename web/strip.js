// The road strip: one picture of where the clue, the danger and the brake fell, in metres before the crash.
import { decel } from './physics.js'
import { t } from './text.js'

const CLUE = '<path d="M0-10 10 0 0 10-10 0Z"/>', DANGER = '<path d="M0-9 10 8H-10Z"/>', YOU = '<path d="M0-13 7-4V10H-7V-4Z"/>'
export function strip(sc, f, s) {
  const W = innerWidth < 600 ? 340 : 560, L = 14, R = W - 20, at = x => sc.v * (f.crash - x), far = at(sc.clue.t), X = m => R - (Math.max(0, m) / (far + 2)) * (R - L)
  const you = s.tap === null ? null : at(s.tap), stop = you === null ? 0 : s.avoided ? Math.max(1, you - sc.v ** 2 / (2 * decel(sc))) : 0
  const r = Math.round, n = x => X(x).toFixed(1), fill = { c: r(far), d: r(at(f.onset)), l: r(at(f.last)), y: r(you ?? 0) }
  return `<svg class="strip" viewBox="0 0 ${W} 78" role="img" aria-label="${t(you === null ? 'strip_alt0' : 'strip_alt', fill)}">
    <rect class="s-road" y="26" width="${W}" height="26" rx="4"/><path class="s-dash" d="M8 39H${n(at(f.last))}"/>
    <rect class="s-late" x="${n(at(f.last))}" y="26" width="${(R - X(at(f.last))).toFixed(1)}" height="26"/>
    ${you === null ? '' : `<rect class="${s.avoided ? 's-ok' : 's-bad'}" x="${n(you)}" y="35" width="${Math.max(6, X(stop) - X(you)).toFixed(1)}" height="8" rx="4"/>`}
    <g class="s-clue" transform="translate(${n(far)} 13)">${CLUE}</g><g class="s-danger" transform="translate(${n(at(f.onset))} 13)">${DANGER}</g>
    ${you === null ? '' : `<g class="s-you" transform="translate(${n(you)} 66)">${YOU}</g>`}
    <path class="s-crash" d="M${R - 8} 31l16 16m0-16-16 16"/></svg>`
}
export const key = (braked = true) => `<ul class="key"><li><svg viewBox="-12 -12 24 24" class="s-clue">${CLUE}</svg>${t('key_clue')}</li><li><svg viewBox="-12 -12 24 24" class="s-danger">${DANGER}</svg>${t('key_danger')}</li>${braked ? `<li><svg viewBox="-12 -14 24 26" class="s-you">${YOU}</svg>${t('key_you')}</li>` : ''}<li><svg viewBox="0 0 22 22"><rect class="s-late" y="4" width="22" height="14" rx="2"/></svg>${t('key_late')}</li></ul>`
