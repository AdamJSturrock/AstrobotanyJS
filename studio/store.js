// What you kept and what you thought of it. Lives in this browser; on a local server verdicts are also written to review/verdicts.jsonl.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('astrobotany.' + k)) ?? d } catch { return d } }, write = (k, v) => { try { localStorage.setItem('astrobotany.' + k, JSON.stringify(v)) } catch { /* full or private: carry on without */ } }
export const bare = g => { const { name, ...rest } = g; return rest }
const key = g => JSON.stringify(bare(g))
const verdicts = new Map(read('verdicts', [])), listeners = new Set()
export const VERDICTS = { good: 'Good', weak: 'Weak', broken: 'Broken' }
/** What each mark means. Marks are how the plants that work are told from the ones that do not. */
export const MEANS = { good: 'Good: this one works. Marks help sort good plants from bad', weak: 'Weak: it grows, but is dull, muddled or awkward', broken: 'Broken: floating pieces, holes, spikes, or nothing there' }
export const verdictOf = g => verdicts.get(key(g))
const save = (g, k) => {
  write('verdicts', [...verdicts].slice(-3000)); const v = verdicts.get(k) ?? { verdict: 'cleared' }
  fetch('/__review', { method: 'POST', body: JSON.stringify({ ...v, family: g.family, name: v.name ?? g.name?.common, seed: g.seed, genome: bare(g) }) }).catch(() => {}); listeners.forEach(f => f()); return verdicts.get(k)
}
/** Mark a plant. The same mark again, without a note, takes it off. A new mark keeps the note already written. */
export function judge(g, verdict, note = '') {
  const k = key(g), old = verdicts.get(k); if (old?.verdict === verdict && !note) verdicts.delete(k); else verdicts.set(k, { verdict, note: note || old?.note || '', family: g.family, name: g.name?.common ?? old?.name ?? g.family, at: Date.now() })
  return save(g, k)
}
/** Write why, without changing the mark. */
export const note = (g, text) => { const k = key(g), v = verdicts.get(k); if (!v) return; v.note = text.trim(); return save(g, k) }
export const unmark = g => { const k = key(g); if (verdicts.delete(k)) save(g, k) }
/** Every mark, newest first: { g (the genome), verdict, note, family, name, at }. */
export const marks = () => [...verdicts].map(([k, v]) => ({ ...v, g: JSON.parse(k) })).sort((a, b) => b.at - a.at)
export const judged = kind => [...verdicts].filter(([, v]) => v.verdict === kind).sort((a, b) => b[1].at - a[1].at).map(([k]) => JSON.parse(k))
/** { good, weak, broken } for one family. */
export const tally = family => { const t = { good: 0, weak: 0, broken: 0 }; for (const v of verdicts.values()) if (v.family === family && v.verdict in t) t[v.verdict]++; return t }
export const onVerdict = f => listeners.add(f)
export const encode = g => btoa(unescape(encodeURIComponent(key(g)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const decode = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
