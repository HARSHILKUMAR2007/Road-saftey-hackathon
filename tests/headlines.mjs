// How well does the crash-report reader do on real news? Run: node tests/headlines.mjs tests/headlines-1.txt
import { readFileSync } from 'node:fs'
import { readCrash } from '../web/scenes.js'
const rows = readFileSync(process.argv[2], 'utf8').split('\n').filter(l => l.includes(' | ') && !l.startsWith('#')).map(l => l.split(' | '))
const EITHER = { headon: ['overtake', 'wrongside'], onfoot: ['elder', 'ball'] }
const n = { right: 0, missed: 0, wrong: 0, refused: 0, invented: 0 }
for (const [want, text] of rows) {
  const q = readCrash(text), got = q.matched ? q.type : '-', ok = got === want || (EITHER[want] ?? []).includes(got)
  const k = want === '-' ? (ok ? 'refused' : 'invented') : ok ? 'right' : got === '-' ? 'missed' : 'wrong'; n[k]++
  if (!ok) console.log(`${k.padEnd(9)} wanted ${want}, got ${got}: ${text}`)
}
const known = n.right + n.missed + n.wrong, vague = n.refused + n.invented
console.log(`\n${rows.length} headlines\nSays what happened (${known}): right road ${n.right}, "can't tell" ${n.missed}, wrong road ${n.wrong}\nToo vague or another kind (${vague}): correctly "can't tell" ${n.refused}, built a road anyway ${n.invented}`)
