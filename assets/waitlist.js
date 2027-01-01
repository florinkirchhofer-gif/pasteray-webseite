// Warteliste: Formular, öffentlicher Zähler und die Seite für Links aus den Mails.
{
  const { url, key } = document.currentScript.dataset
  const MIN_COUNT = 10 // darunter bleibt der Zähler unsichtbar

  const post = (path, body) => fetch(url + path, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const call = body => post('/functions/v1/waitlist', body)

  const forms = document.querySelectorAll('.waitlist')
  for (const form of forms) {
    const input = form.elements.email, button = form.querySelector('button'), msg = form.querySelector('.msg')
    const fail = name => {
      msg.textContent = form.dataset[name]
      input.ariaInvalid = String(name === 'invalid')
      if (name === 'invalid') input.focus()
    }
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (button.disabled) return
      input.value = input.value.trim()
      if (!input.checkValidity()) return fail('invalid')
      button.disabled = true
      try {
        const res = await call({ action: 'join', email: input.value, locale: form.dataset.locale, website: form.elements.website.value })
        if (res.ok) {
          input.ariaInvalid = 'false'
          msg.textContent = form.dataset.ok
          form.querySelector('.field').hidden = true
        } else fail({ 400: 'invalid', 429: 'limited' }[res.status] ?? 'error')
      } catch { fail('error') } finally { button.disabled = false }
    })
  }

  if (forms.length) post('/rest/v1/rpc/waitlist_count', {}).then(async res => {
    const n = res.ok ? await res.json() : 0
    if (!(n >= MIN_COUNT)) return
    for (const el of document.querySelectorAll('.count')) {
      el.textContent = el.dataset.text.replace('{n}', n.toLocaleString(document.documentElement.lang === 'de' ? 'de-CH' : 'en-US'))
      el.hidden = false
    }
  }).catch(() => {})

  const link = document.getElementById('link')
  if (link) {
    const [, action, token] = location.hash.match(/^#(confirm|unsubscribe)=([\w.-]+)$/) ?? []
    const show = name => { for (const el of link.querySelectorAll('[data-state]')) el.hidden = el.dataset.state !== name }
    const msg = link.querySelector('.msg')
    show(action ?? 'invalid')
    // Erst der Klick löst etwas aus: Virenscanner öffnen Links in Mails oft automatisch
    for (const button of link.querySelectorAll('button')) button.addEventListener('click', async () => {
      button.disabled = true
      msg.textContent = ''
      try {
        const res = await call({ action, token })
        if (res.ok || res.status === 400) {
          show(res.ok ? `${action}-done` : 'invalid')
          history.replaceState(null, '', location.pathname)
        } else msg.textContent = msg.dataset.error
      } catch { msg.textContent = msg.dataset.error } finally { button.disabled = false }
    })
  }
}
