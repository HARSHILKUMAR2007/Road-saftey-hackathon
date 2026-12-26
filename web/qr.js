// A small QR code maker for short web addresses (up to 53 letters), so phones can join by scanning.
export function qr(text) {
  const N = 29, data = new TextEncoder().encode(text); if (data.length > 53) throw new Error('address too long')
  // Bits: byte mode, length, data, end marker, padding (55 data bytes, level L)
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1) }
  put(4, 4); put(data.length, 8); for (const b of data) put(b, 8); put(0, Math.min(4, 440 - bits.length)); while (bits.length % 8) bits.push(0)
  for (let k = 0; bits.length < 440; k ^= 1) put(k ? 0x11 : 0xec, 8)
  const bytes = []; for (let i = 0; i < 440; i += 8) bytes.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0))
  // Error correction: 15 Reed-Solomon bytes
  const exp = [], log = []; for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x *= 2; if (x > 255) x ^= 0x11d }
  const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0); let gen = [1]
  for (let i = 0; i < 15; i++) gen = [...gen, 0].map((c, j) => c ^ (j ? mul(gen[j - 1], exp[i]) : 0))
  const ec = Array(15).fill(0); for (const b of bytes) { const f = b ^ ec.shift(); ec.push(0); for (let j = 0; j < 15; j++) ec[j] ^= mul(gen[j + 1], f) }
  const all = [...bytes, ...ec].flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => (b >> i) & 1))
  // Fixed patterns
  const M = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) M[r][c] = v }
  for (const [R, C] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) set(R + r, C + c, +(r >= 0 && r < 7 && c >= 0 && c < 7 && (r % 6 === 0 || c % 6 === 0 || (r > 1 && r < 5 && c > 1 && c < 5))))
  for (let i = 8; i < N - 8; i++) M[6][i] = M[i][6] = +(i % 2 === 0)
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) M[22 + r][22 + c] = +(Math.max(Math.abs(r), Math.abs(c)) !== 1)
  M[N - 8][8] = 1
  const FORMAT = ['111011111000100', '111001011110011', '111110110101010', '111100010011101', '110011000101111', '110001100011000', '110110001000001', '110100101110110'] // level L, masks 0 to 7
  const MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2]
  const format = (m, A) => { for (let i = 0; i < 15; i++) { const v = +FORMAT[m][i]; if (i < 6) A[8][i] = v; else if (i < 8) A[8][i + 1] = v; else if (i === 8) A[7][8] = v; else A[14 - i][8] = v; if (i < 7) A[N - 1 - i][8] = v; else A[8][N - 15 + i] = v } }
  format(0, M)
  // Try all eight masks and keep the one that is easiest to scan (the standard's four penalty rules)
  const draw = m => { const A = M.map(r => [...r]); let k = 0; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (A[r][x] === null) A[r][x] = (all[k++] ?? 0) ^ +(MASK[m](r, x) === 0) } } format(m, A); return A }
  const penalty = A => {
    let p = 0; const lines = [...A, ...A.map((_, c) => A.map(r => r[c]))]
    for (const L of lines) { const s = L.join(''); for (const run of s.match(/0{5,}|1{5,}/g) ?? []) p += run.length - 2; for (let i = 0; i + 11 <= N; i++) { const q = s.slice(i, i + 11); if (q === '10111010000' || q === '00001011101') p += 40 } }
    for (let r = 0; r + 1 < N; r++) for (let c = 0; c + 1 < N; c++) if (A[r][c] === A[r][c + 1] && A[r][c] === A[r + 1][c] && A[r][c] === A[r + 1][c + 1]) p += 3
    return p + 10 * Math.floor(Math.abs((A.flat().reduce((a, b) => a + b, 0) / N / N) * 100 - 50) / 5)
  }
  const best = MASK.map((_, m) => draw(m)).sort((a, b) => penalty(a) - penalty(b))[0]
  return `<svg viewBox="-3 -3 ${N + 6} ${N + 6}" class="qr" role="img" aria-label="${text}"><path fill="#fff" d="M-3-3h${N + 6}v${N + 6}H-3z"/><path fill="#17171a" shape-rendering="crispEdges" d="${best.flatMap((row, r) => row.map((v, c) => (v ? `M${c} ${r}h1v1h-1z` : ''))).join('')}"/></svg>`
}
