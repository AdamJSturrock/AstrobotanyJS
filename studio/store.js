// What you kept and what you thought of it. Lives in this browser; on a local server verdicts are also written to review/verdicts.jsonl.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('astrobotany.' + k)) ?? d } catch { return d } }, write = (k, v) => { try { localStorage.setItem('astrobotany.' + k, JSON.stringify(v)) } catch { /* full or private: carry on without */ } }
export const bare = g => { const { name, ...rest } = g; return rest }
const key = g => JSON.stringify(bare(g))
const verdicts = new Map(read('verdicts', [])), listeners = new Set()
export const VERDICTS = { good: 'Good', weak: 'Weak', broken: 'Broken' }
export const verdictOf = g => verdicts.get(key(g))
export function judge(g, verdict, note = '') {
  const k = key(g), old = verdicts.get(k); if (old?.verdict === verdict && !note) verdicts.delete(k); else verdicts.set(k, { verdict, note, family: g.family, name: g.name.common, at: Date.now() })
  write('verdicts', [...verdicts].slice(-3000)); const v = verdicts.get(k) ?? { verdict: 'cleared' }
  fetch('/__review', { method: 'POST', body: JSON.stringify({ ...v, family: g.family, name: g.name.common, seed: g.seed, genome: bare(g) }) }).catch(() => {}); listeners.forEach(f => f()); return verdicts.get(k)
}
export const judged = kind => [...verdicts].filter(([, v]) => v.verdict === kind).sort((a, b) => b[1].at - a[1].at).map(([k]) => JSON.parse(k))
/** { good, weak, broken } for one family. */
export const tally = family => { const t = { good: 0, weak: 0, broken: 0 }; for (const v of verdicts.values()) if (v.family === family) t[v.verdict]++; return t }
export const onVerdict = f => listeners.add(f)
export const encode = g => btoa(unescape(encodeURIComponent(key(g)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const decode = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
