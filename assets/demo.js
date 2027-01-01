// Demo im Hero: «Daten senden» schickt den nächsten Beispieltext vom iPhone zum PC.
{
  const $ = id => document.getElementById(id)
  const send = $('send'), packet = $('packet'), label = send.textContent
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let next = 0

  const add = (list, text) => {
    const li = document.createElement('li')
    li.textContent = text
    list.prepend(li)
    while (list.children.length > 4) list.lastChild.remove()
    if (!calm.matches) li.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' })
  }
  const gibberish = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12))))

  const fly = () => {
    const box = $('demo').getBoundingClientRect()
    const from = send.getBoundingClientRect(), to = $('pc').getBoundingClientRect()
    packet.textContent = gibberish()
    const w = packet.offsetWidth / 2
    const at = (r, y) => [r.left + r.width / 2 - box.left - w, y - box.top]
    const [x1, y1] = at(from, from.top), [x2, y2] = at(to, to.top + 20)
    return packet.animate([
      { opacity: 0, transform: `translate(${x1}px,${y1}px) scale(.7)` },
      { opacity: 1, transform: `translate(${x1}px,${y1 - 40}px)`, offset: .2 },
      { opacity: 1, transform: `translate(${x2}px,${y2}px)`, offset: .85 },
      { opacity: 0, transform: `translate(${x2}px,${y2}px) scale(.8)` },
    ], { duration: 900, easing: 'ease-in-out' }).finished
  }

  send.addEventListener('click', async () => {
    if (send.ariaDisabled === 'true') return
    const text = SAMPLES[next++ % SAMPLES.length]
    send.ariaDisabled = 'true'
    send.textContent = send.dataset.busy
    add($('ios'), text)
    // Zeitlimit: Animationen pausieren in Hintergrund-Tabs
    try { if (!calm.matches) await Promise.race([fly(), new Promise(r => setTimeout(r, 1100))]) } finally {
      add($('pc'), text)
      send.ariaDisabled = 'false'
      send.textContent = label
    }
  })
}
