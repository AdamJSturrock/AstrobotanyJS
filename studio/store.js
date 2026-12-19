// Genome serialization helpers for Studio links, shelf and code snippets.
export const bare = g => { const { name, ...rest } = g; return rest }
const key = g => JSON.stringify(bare(g))
export const encode = g => btoa(unescape(encodeURIComponent(key(g)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const decode = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
