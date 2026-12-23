// Search and filter for the gallery. The page is plain links, so it still works if this does not run.
const $ = id => document.getElementById(id), q = $('q'), show = $('show')
const sections = [...document.querySelectorAll('main section')].map(s => ({ s, n: s.querySelector('small'), cards: [...s.querySelectorAll('a')].map(a => ({ a, tags: a.dataset.t.split(' '), text: a.dataset.f })) }))

function draw() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean), want = show.value; let total = 0
  for (const { s, n, cards } of sections) {
    let count = 0
    for (const { a, tags, text } of cards) {
      const part = tags[0].startsWith('part-'), ok = (!want || (want === 'families' ? !part : want === 'parts' ? part : tags.includes(want))) && words.every(w => text.includes(w))
      a.hidden = !ok; if (ok) count++
    }
    s.hidden = !count; n.textContent = count; total += count
  }
  $('none').hidden = total > 0
  // Kept in the address, so coming back from the editor finds the same view.
  const p = new URLSearchParams(); if (q.value.trim()) p.set('q', q.value.trim()); if (want) p.set('show', want)
  history.replaceState(history.state, '', p.size ? `?${p}` : location.pathname)
}
const p = new URLSearchParams(location.search); q.value = p.get('q') ?? ''; show.value = p.get('show') ?? ''; if (show.selectedIndex < 0) show.value = ''
q.oninput = draw; show.onchange = () => { draw(); scrollTo(0, 0) }
q.form.onsubmit = e => { e.preventDefault(); q.blur() }
$('clear').onclick = () => { q.value = show.value = ''; draw(); q.focus() }
// GitHub Pages now and then refuses a picture when many are asked for at once: ask again, twice at most.
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG') return; const n = +(i.dataset.n ?? 0); if (n < 2) { i.dataset.n = n + 1; setTimeout(() => { i.src = i.src.split('?')[0] + `?${n + 1}` }, 1500 * (n + 1)) } }, true)
draw()
