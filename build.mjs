// Erzeugt index.html (Deutsch) und en/index.html (Englisch).
// Texte ändern: hier bearbeiten, dann `node build.mjs` ausführen.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Sobald eine Adresse feststeht, hier eintragen. Bei null zeigt die Seite «Bald …» ohne Link.
const LINKS = {
  appStore: null, // solange null, zeigt die Seite die Warteliste statt des App-Store-Knopfs
  windows: null,
  imprint: { de: 'https://privacy.pasteray.com/impressum.html', en: 'https://privacy.pasteray.com/legal.html' },
  contact: 'support@pasteray.com',
  privacy: { de: 'https://privacy.pasteray.com/de.html', en: 'https://privacy.pasteray.com/' },
}

const SITE = 'https://pasteray.com/'

// Öffentliche Angaben zum Supabase-Projekt. Hier nie den Service-Key eintragen.
const SUPABASE = {
  url: 'https://aqqhcclhetjhsliqensw.supabase.co',
  key: 'sb_publishable_USEik0V4EnFhef7_aG6JlA_isyEu7sr',
}
const waitlistScript = root => `<script src="${root}assets/waitlist.js" data-url="${SUPABASE.url}" data-key="${SUPABASE.key}"></script>`

const page = lang => {
  const t = (de, en) => (lang === 'de' ? de : en)
  const root = lang === 'de' ? '' : '../'
  const other = lang === 'de' ? 'en/index.html' : '../index.html'
  const q = s => t(`«${s}»`, `“${s}”`)

  const download = (href, live, soon) => href ? `<a class="btn" href="${href}">${live}</a>` : `<span class="soon">${soon}</span>`
  const windows = download(LINKS.windows, t('Windows-App laden', 'Download for Windows'), t('Bald für Windows', 'Coming soon for Windows'))
  const waitlist = id => `<form class="waitlist" novalidate data-locale="${lang}"
        data-ok="${t('Fast geschafft: Bestätige noch den Link in der Mail, die wir dir gerade geschickt haben.', 'Almost done: confirm the link in the email we just sent you.')}"
        data-invalid="${t('Bitte gib eine gültige E-Mail-Adresse ein.', 'Please enter a valid email address.')}"
        data-limited="${t('Gerade gibt es zu viele Anfragen. Bitte versuche es später nochmals.', 'There are too many requests right now. Please try again later.')}"
        data-error="${t('Das hat nicht geklappt. Bitte versuche es nochmals.', 'That didn’t work. Please try again.')}">
        <label for="${id}">${t('Sag mir Bescheid, wenn Pasteray da ist', 'Let me know when Pasteray is here')}</label>
        <p class="beta-offer"><span aria-hidden="true">🎁</span> ${t('Die ersten 10, die die Beta testen und Feedback geben, bekommen ab dem Start <strong>4 Monate Pro gratis</strong>.', 'The first 10 people to test the beta and share feedback get <strong>4 months of Pro for free</strong> at launch.')}</p>
        <div class="field"><input id="${id}" name="email" type="email" autocomplete="email" maxlength="254" required placeholder="${t('Deine E-Mail', 'Your email')}" aria-describedby="${id}-msg"><button type="submit">${t('Eintragen', 'Notify me')}</button></div>
        <div class="trap" aria-hidden="true"><input name="website" type="text" tabindex="-1" autocomplete="off" aria-label="Website"></div>
        <p class="msg" id="${id}-msg" role="status"></p>
        <p class="fine">${t('Wir nutzen deine E-Mail nur, um dich über den Start zu informieren. Abmelden geht jederzeit.', 'We only use your email to tell you about the launch. Unsubscribe anytime.')} <a href="${LINKS.privacy[lang]}">${t('Datenschutz', 'Privacy')}</a></p>
        <p class="count" data-text="${t('Schon {n} Leute warten auf Pasteray', '{n} people are already waiting for Pasteray')}" hidden></p>
      </form>`
  const cta = id => LINKS.appStore
    ? `<div class="downloads"><a class="btn" href="${LINKS.appStore}">${t('Im App Store laden', 'Get it on the App Store')}</a>${windows}</div>`
    : waitlist(id) + (LINKS.windows ? `<div class="downloads">${windows}</div>` : `<p class="stores">${t('Bald im App Store und für Windows', 'Coming soon to the App Store and for Windows')}</p>`)

  const samples = [
    t('Bahnhofstrasse 12, 8001 Zürich', '350 Fifth Avenue, New York'),
    t('https://de.wikipedia.org/wiki/Lavendel', 'https://en.wikipedia.org/wiki/Lavender'),
    t('Treffpunkt morgen um 9 Uhr beim Haupteingang.', 'Meet tomorrow at 9 by the main entrance.'),
    t('Einkaufsliste: Milch, Brot, Kaffee', 'Shopping list: milk, bread, coffee'),
  ]
  const row = s => `<li>${s}</li>`

  const limits = [
    [t('Zeichen pro Sendung', 'Characters per send'), '500', t('6’000', '6,000')],
    [t('Sichtbarer Verlauf', 'Visible history'), t('3 Einträge', '3 items'), t('unbegrenzt', 'unlimited')],
    [t('Einträge anpinnen', 'Pin items'), '–', '✓'],
    [t('Verlauf durchsuchen', 'Search history'), '–', '✓'],
    [t('Alle Sendewege', 'Every way to send'), '✓', '✓'],
  ]
  const say = v => v === '✓' ? `<span aria-label="${t('ja', 'yes')}">✓</span>` : v === '–' ? `<span aria-label="${t('nein', 'no')}">–</span>` : v

  const faq = [
    [t('Sieht der Server meine Texte?', 'Can the server read my text?'),
     t('Nein. Dein iPhone verschlüsselt den Text, bevor er es verlässt. Den Schlüssel haben nur dein iPhone und dein gekoppelter PC.', 'No. Your iPhone encrypts the text before it leaves the device. Only your iPhone and your paired PC hold the key.')],
    [t('Kann ich an einen Mac senden?', 'Can I send to a Mac?'),
     t('Nein, Pasteray sendet an Windows-PCs. Zwischen iPhone und Mac gibt es bereits die Universelle Zwischenablage von Apple.', 'No, Pasteray sends to Windows PCs. Apple’s Universal Clipboard already covers iPhone and Mac.')],
    [t('Kann ich auch Bilder oder Dateien senden?', 'Can I send images or files?'),
     t('Nein, Pasteray ist für Text und Links gemacht.', 'No, Pasteray is made for text and links.')],
    [t('Kann ich vom PC aufs iPhone senden?', 'Can I send from my PC to my iPhone?'),
     t('Nein, Pasteray sendet in eine Richtung: vom iPhone oder iPad auf den PC.', 'No, Pasteray works in one direction: from your iPhone or iPad to your PC.')],
    [t('Müssen beide Geräte im selben WLAN sein?', 'Do both devices need to be on the same Wi-Fi?'),
     t('Nein. Beide Geräte brauchen nur eine Internetverbindung.', 'No. Both devices just need an internet connection.')],
    [t('Was brauche ich dafür?', 'What do I need?'),
     t('Ein iPhone oder iPad mit iOS bzw. iPadOS 26.4 oder neuer und einen Windows-PC mit der Pasteray-App.', 'An iPhone or iPad with iOS or iPadOS 26.4 or later, and a Windows PC with the Pasteray app.')],
    [t('Was kostet Pro?', 'How much is Pro?'),
     t('Die Preise geben wir zum Start bekannt. Pro wird ein Abo über den App Store.', 'We’ll announce pricing at launch. Pro will be a subscription through the App Store.')],
  ]

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pasteray</title>
<meta name="claude:search" content="${t('Landing Page für Pasteray, eine App, die Text vom iPhone verschlüsselt an einen Windows-PC sendet. Besucher probieren das Senden in einer Demo aus und lesen über Kopplung, Sendewege, Sicherheit und Pro. Lavendelfarbene Produktseite mit Illustrationen.', 'Landing page for Pasteray, an app that sends encrypted text from iPhone to a Windows PC. Visitors try sending in a demo and read about pairing, ways to send, security and Pro. Lavender product page with illustrations.')}">
<meta name="description" content="${t('Pasteray schickt Text vom iPhone mit einem Tipp auf deinen Windows-PC. Ende-zu-Ende verschlüsselt.', 'Pasteray sends text from your iPhone to your Windows PC with one tap. End-to-end encrypted.')}">
<meta name="theme-color" content="#b3b3f0">
<link rel="canonical" href="${SITE}${t('', 'en/')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pasteray">
<meta property="og:url" content="${SITE}${t('', 'en/')}">
<meta property="og:locale" content="${t('de_CH', 'en_US')}">
<meta property="og:title" content="${t('Pasteray: Text vom iPhone auf den PC', 'Pasteray: text from iPhone to PC')}">
<meta property="og:description" content="${t('Ein Tipp, und dein Text ist auf dem Windows-PC. Ende-zu-Ende verschlüsselt. Trag dich in die Warteliste ein.', 'One tap and your text is on your Windows PC. End-to-end encrypted. Join the waitlist.')}">
<meta property="og:image" content="${SITE}assets/share-${lang}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${t('Pasteray auf iPhone und Windows-PC', 'Pasteray on an iPhone and a Windows PC')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" hreflang="de" href="${SITE}">
<link rel="alternate" hreflang="en" href="${SITE}en/">
<link rel="alternate" hreflang="x-default" href="${SITE}en/">
<link rel="icon" href="${root}assets/icon.svg">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body>
<header class="band hero">
  <nav>
    <a class="brand" href="#top"><img src="${root}assets/icon.svg" alt="" width="40" height="40">Pasteray</a>
    <div class="links">
      <a href="#how">${t('So geht’s', 'How it works')}</a>
      <a href="#security">${t('Sicherheit', 'Security')}</a>
      <a href="#pro">Pro</a>
      <a href="#faq">${t('Fragen', 'FAQ')}</a>
    </div>
    <a class="lang" href="${other}" lang="${t('en', 'de')}" hreflang="${t('en', 'de')}">${t('English', 'Deutsch')}</a>
  </nav>
  <div class="stage" id="top">
    <div class="copy">
      <h1>${t('Vom iPhone auf den PC.<br>In einer Sekunde.', 'From iPhone to PC.<br>In a second.')}</h1>
      <p class="lead">${t('Kopiere einen Text auf dem iPhone, tippe einmal, und er ist auf deinem Windows-PC. Ende-zu-Ende verschlüsselt.', 'Copy text on your iPhone, tap once, and it’s on your Windows PC. End-to-end encrypted.')}</p>
      ${cta('email-top')}
    </div>
    <div class="scene" id="demo">
      <div class="laptop">
        <div class="screen">
          <div class="window">
            <div class="bar"><img src="${root}assets/icon.svg" alt="" width="16" height="16">Pasteray<i></i><svg viewBox="0 0 60 12" width="60" height="12" fill="none" stroke="currentColor"><path d="M2 6h9M25.500 1.500h9v9h-9zM49 1.500l9 9m0-9-9 9"/></svg></div>
            <ul id="pc" aria-live="polite">${row(samples[2])}${row(samples[3])}</ul>
          </div>
          <div class="taskbar"><b></b><b></b><b></b><b></b></div>
        </div>
        <div class="base"></div>
      </div>
      <div class="phone">
        <div class="display">
          <div class="status"><span>9:41</span><i></i><svg viewBox="0 0 24 12" width="24" height="12"><rect x=".5" y=".5" width="20" height="11" rx="3.500" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="22" y="4" width="1.500" height="4" rx=".7" fill="currentColor"/></svg></div>
          <strong>${t('Verlauf', 'History')}</strong>
          <small>${t('Heute', 'Today')}</small>
          <ul id="ios">${row(samples[2])}${row(samples[3])}</ul>
          <div class="dock">
            <button id="send" type="button" data-busy="${t('Wird gesendet …', 'Sending…')}">${t('Daten senden', 'Send Clipboard')}</button>
            <em>${t('Ende-zu-Ende verschlüsselt', 'End-to-End Encrypted')}</em>
          </div>
        </div>
      </div>
      <code id="packet" aria-hidden="true"></code>
      <p class="hint">${t('Probier es aus: Tippe auf ', 'Try it: tap ')}${q(t('Daten senden', 'Send Clipboard'))}. <span>${t('Vereinfachte Demo mit Beispieltexten.', 'Simplified demo with sample text.')}</span></p>
    </div>
  </div>
</header>

<main>
<section class="band why">
  <img src="${root}assets/man.webp" width="549" height="586" alt="${t('Illustration: Mann tippt auf seinem iPhone', 'Illustration: a man tapping on his iPhone')}">
  <div>
    <h2>${t('Schluss mit Mails an dich selbst', 'Stop emailing yourself')}</h2>
    <p class="lead">${t('Apple verbindet die Zwischenablage nur zwischen iPhone und Mac. Pasteray schliesst die Lücke für alle mit iPhone und Windows-PC.', 'Apple only shares the clipboard between iPhone and Mac. Pasteray closes the gap for everyone with an iPhone and a Windows PC.')}</p>
    <ul class="mails">
      <li><s>${t('An mich: Link fürs Meeting', 'To me: link for the meeting')}</s><b>${t('Link am iPhone kopieren, am PC öffnen', 'Copy a link on iPhone, open it on your PC')}</b></li>
      <li><s>${t('An mich: Adresse!!', 'To me: address!!')}</s><b>${t('Adresse oder Code übertragen, ohne abzutippen', 'Move an address or code without retyping it')}</b></li>
      <li><s>${t('An mich: Notiz von gestern', 'To me: note from yesterday')}</s><b>${t('Notiz direkt ins Dokument am PC einfügen', 'Paste a note straight into a document on your PC')}</b></li>
    </ul>
  </div>
</section>

<section class="band how" id="how">
  <h2>${t('Einmal koppeln, dann nur noch tippen', 'Pair once, then just tap')}</h2>
  <ol>
    <li><div class="art"><img class="icon" src="${root}assets/icon.svg" width="120" height="120" alt="${t('Pasteray App-Icon', 'Pasteray app icon')}"></div>
      <h3>${t('App installieren', 'Install the app')}</h3><p>${t('Lade Pasteray aufs iPhone und melde dich mit Apple oder per E-Mail-Link an.', 'Get Pasteray on your iPhone and sign in with Apple or an email link.')}</p></li>
    <li><div class="art"><img src="${root}assets/pairing.webp" width="1200" height="801" alt="${t('Illustration: QR-Code auf dem Laptop mit dem iPhone scannen', 'Illustration: scanning a QR code on a laptop with an iPhone')}"></div>
      <h3>${t('PC koppeln', 'Pair your PC')}</h3><p>${t('Öffne die Windows-App und scanne den QR-Code. Oder gib den 8-stelligen Code ein.', 'Open the Windows app and scan the QR code. Or enter the 8-character code.')}</p></li>
    <li><div class="art"><img class="girl" src="${root}assets/girl.webp" width="378" height="279" alt="${t('Illustration: Frau arbeitet am Windows-Laptop', 'Illustration: a woman working on a Windows laptop')}"></div>
      <h3>${t('Kopieren und senden', 'Copy and send')}</h3><p>${t('Kopiere einen Text und tippe auf Senden. Er erscheint sofort auf dem PC.', 'Copy some text and tap send. It appears on your PC right away.')}</p></li>
  </ol>
</section>

<section class="band ways">
  <h2>${t('Sende so, wie es gerade passt', 'Send it whichever way suits you')}</h2>
  <div class="grid">
    <article class="wide light">
      <div class="widget"><div><span><img src="${root}assets/icon.svg" alt="" width="18" height="18">Pasteray</span><u>${t('An PC senden', 'Send to PC')}</u></div><ul>${samples.slice(1).map(row).join('')}</ul></div>
      <h3>${t('Widgets', 'Widgets')}</h3><p>${t('Deine letzten Texte und ein Senden-Knopf auf dem Home-Bildschirm. Auch für den Sperrbildschirm, dort sind Texte verborgen, solange das iPhone gesperrt ist.', 'Your latest text and a send button on the Home Screen. On the Lock Screen too, where text stays hidden while your iPhone is locked.')}</p>
    </article>
    <article class="wide lav">
      <p class="siri">${q(t('Hey Siri, Pasteray an PC senden', 'Hey Siri, send to PC with Pasteray'))}</p>
      <h3>Siri</h3><p>${t('Funktioniert direkt nach der Installation, ohne Einrichtung.', 'Works right after you install the app, with no setup.')}</p>
    </article>
    <article>
      <svg viewBox="0 0 120 90" aria-hidden="true"><path d="M24 90V26a16 16 0 0 1 16-16h40a16 16 0 0 1 16 16v64z" fill="#1a1433"/><path d="M29 90V27a12 12 0 0 1 12-12h38a12 12 0 0 1 12 12v63z" fill="#b3b3f0"/><rect x="17" y="34" width="8" height="24" rx="3" fill="#fff"/><path d="M11 36 3 32m8 14H1m10 10-8 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>
      <h3>${t('Action-Button', 'Action button')}</h3><p>${t('Ein Druck genügt. Ab iPhone 15 Pro.', 'One press is all it takes. iPhone 15 Pro and later.')}</p>
    </article>
    <article>
      <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="16" y="6" width="36" height="36" rx="18" fill="#6a54b8"/><rect x="60" y="6" width="36" height="36" rx="18" fill="#6a54b8"/><rect x="16" y="50" width="36" height="36" rx="18" fill="#6a54b8"/><rect x="60" y="50" width="36" height="36" rx="18" fill="#b3b3f0"/><path d="M72 74l12-12m-9 0h9v9" fill="none" stroke="#1a1433" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h3>${t('Kontrollzentrum', 'Control Center')}</h3><p>${t('Ein eigener Knopf, auch auf dem Sperrbildschirm.', 'A dedicated button, on the Lock Screen too.')}</p>
    </article>
    <article>
      <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="28" y="32" width="50" height="54" rx="12" fill="#b3b3f0"/><path d="M53 62V10M38 24 53 9l15 15" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <h3>${t('Teilen-Menü', 'Share menu')}</h3><p>${t('Aus Safari, Notizen und mehr. Vor dem Senden kannst du den Text noch bearbeiten.', 'From Safari, Notes and more. You can edit the text before you send it.')}</p>
    </article>
    <article>
      <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="16" y="8" width="88" height="30" rx="10" fill="#b3b3f0"/><path d="M60 38v14" stroke="#fff" stroke-width="4"/><rect x="16" y="52" width="88" height="30" rx="10" fill="#fff"/><circle cx="32" cy="23" r="7" fill="#553ca4"/><circle cx="32" cy="67" r="7" fill="#553ca4"/><path d="M46 23h42M46 67h30" stroke="#553ca4" stroke-width="5" stroke-linecap="round"/></svg>
      <h3>${t('Kurzbefehle', 'Shortcuts')}</h3><p>${t('Zwei Aktionen für eigene Automationen: Zwischenablage oder beliebigen Text senden.', 'Two actions for your own automations: send the clipboard or any text.')}</p>
    </article>
  </div>
  <p class="note">${t('Zum Senden der Zwischenablage öffnet sich Pasteray kurz, weil iOS das so verlangt.', 'Pasteray opens briefly when it sends your clipboard, because iOS requires it.')}</p>
</section>

<section class="band safe" id="security">
  <div class="head"><div><h2>${t('Nur du kannst deine Texte lesen', 'Only you can read your text')}</h2>
  <p class="lead">${t('Der Text wird auf dem iPhone verschlüsselt und erst auf deinem PC wieder lesbar. Unterwegs ist er nur Zeichensalat.', 'Text is encrypted on your iPhone and only becomes readable again on your PC. In between, it’s gibberish.')}</p></div>
  <img src="${root}assets/code.webp" width="879" height="595" alt="${t('Illustration: Hand schreibt einen verdeckten Code', 'Illustration: a hand writing a hidden code')}"></div>
  <div class="flow">
    <div><h3>${t('Dein iPhone', 'Your iPhone')}</h3><p>${samples[2]}</p></div>
    <div class="server"><h3>${t('Unser Server', 'Our server')}</h3><p><code>q7Zx0PdL/2vRk9TfWm3uYc8HsE+1nAoJb5Ge</code></p></div>
    <div><h3>${t('Dein PC', 'Your PC')}</h3><p>${samples[2]}</p></div>
  </div>
  <dl>
    <div><dt>AES-256-GCM</dt><dd>${t('Jeder Text wird mit diesem Standard verschlüsselt. Der Schlüssel liegt im iOS-Schlüsselbund und auf deinem gekoppelten PC.', 'Every text is encrypted with this standard. The key is stored in the iOS Keychain and on your paired PC.')}</dd></div>
    <div><dt>${t('Sichere Kopplung', 'Secure pairing')}</dt><dd>${t('Der QR-Code bringt den Schlüssel direkt vom PC aufs iPhone. Koppelst du per Code, handeln die Geräte ihn per Diffie-Hellman aus und du vergleichst zusätzlich sechs Ziffern.', 'The QR code passes the key straight from your PC to your iPhone. If you pair by code, the devices agree on a key using Diffie-Hellman and you also compare six digits.')}</dd></div>
    <div><dt>${t('Nur der letzte Eintrag', 'Only the latest item')}</dt><dd>${t('Jede Sendung überschreibt die vorherige auf dem Server. Nach dem Entkoppeln ist auch sie gesperrt und wird automatisch gelöscht.', 'Each send overwrites the previous one on the server. Once you unpair, that one is locked too and then deleted automatically.')}</dd></div>
  </dl>
  <p><a href="${LINKS.privacy[lang]}">${t('Datenschutzerklärung lesen', 'Read the privacy policy')}</a></p>
</section>

<section class="band pro" id="pro">
  <div>
    <h2>${t('Gratis starten, mit Pro mehr senden', 'Start free, send more with Pro')}</h2>
    <table>
      <thead><tr><th scope="col"><span class="sr">${t('Funktion', 'Feature')}</span></th><th scope="col">${t('Gratis', 'Free')}</th><th scope="col"><mark>Pro</mark></th></tr></thead>
      <tbody>${limits.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${say(b)}</td><td>${say(c)}</td></tr>`).join('')}</tbody>
    </table>
    <p>${t('Pro wird ein Abo über den App Store. Den Preis geben wir zum Start bekannt.', 'Pro will be a subscription through the App Store. We’ll announce the price at launch.')}</p>
  </div>
  <img src="${root}assets/pro.webp" width="1400" height="933" alt="${t('Illustration: Frau mit Krone und iPhone, daneben angepinnte Notiz und Lupe', 'Illustration: a woman with a crown and an iPhone beside a pinned note and a magnifying glass')}">
</section>

<section class="band faq" id="faq">
  <h2>${t('Häufige Fragen', 'Questions and answers')}</h2>
  <div>${faq.map(([a, b], i) => `<details${i ? '' : ' open'}><summary>${a}</summary><p>${b}</p></details>`).join('')}</div>
</section>
</main>

<footer class="band">
  <div class="end">
    <img src="${root}assets/icon.svg" alt="" width="96" height="96">
    <div><h2>${t('Ein Tipp, und der Text ist drüben', 'One tap, and it’s on your PC')}</h2>
    <p>${t('Für iPhone und iPad mit Windows-PC. Auf Deutsch und Englisch, mit VoiceOver und grosser Schrift nutzbar.', 'For iPhone and iPad with a Windows PC. In English and German, with support for VoiceOver and larger text.')}</p></div>
    ${cta('email-end')}
  </div>
  <div class="legal"><span>© 2027 Pasteray</span><a href="${LINKS.privacy[lang]}">${t('Datenschutz', 'Privacy')}</a><a href="${LINKS.imprint[lang]}">${t('Impressum', 'Legal notice')}</a><a href="mailto:${LINKS.contact}">${t('Kontakt', 'Contact')}: ${LINKS.contact}</a><a href="${other}" hreflang="${t('en', 'de')}">${t('English', 'Deutsch')}</a></div>
</footer>
<script>window.SAMPLES = ${JSON.stringify(samples)}</script>
<script src="${root}assets/demo.js"></script>${LINKS.appStore ? '' : '\n' + waitlistScript(root)}
<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "e3502f13ccca48148b7555134f952307"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`
}

// Zielseite für die Links aus den Mails: #confirm=… und #unsubscribe=…
const linkPage = lang => {
  const t = (de, en) => (lang === 'de' ? de : en)
  const root = lang === 'de' ? '' : '../'
  const state = (name, title, text, button) => `<div data-state="${name}" hidden><h1>${title}</h1><p class="lead">${text}</p>${button ? `<button class="btn" type="button">${button}</button>` : `<a class="btn" href="./">${t('Zur Startseite', 'Go to the home page')}</a>`}</div>`
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t('Pasteray Warteliste', 'Pasteray waitlist')}</title>
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#b3b3f0">
<link rel="icon" href="${root}assets/icon.svg">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body class="link">
<main class="band" id="link">
  <img src="${root}assets/icon.svg" alt="Pasteray" width="96" height="96">
  ${state('confirm', t('E-Mail bestätigen', 'Confirm your email'), t('Ein Klick noch, dann sagen wir dir Bescheid, sobald Pasteray da ist.', 'One more click and we’ll let you know as soon as Pasteray is here.'), t('Bestätigen', 'Confirm'))}
  ${state('unsubscribe', t('Von der Warteliste abmelden', 'Leave the waitlist'), t('Wir löschen deine E-Mail-Adresse und schreiben dir nicht mehr.', 'We’ll delete your email address and won’t write to you again.'), t('Abmelden', 'Unsubscribe'))}
  ${state('confirm-done', t('Du bist dabei', 'You’re on the list'), t('Wir schreiben dir, sobald Pasteray da ist.', 'We’ll write to you as soon as Pasteray is here.'))}
  ${state('unsubscribe-done', t('Du bist abgemeldet', 'You’re unsubscribed'), t('Deine E-Mail-Adresse ist gelöscht.', 'Your email address has been deleted.'))}
  ${state('invalid', t('Dieser Link gilt nicht mehr', 'This link is no longer valid'), t('Bestätigungslinks gelten 7 Tage. Trag dich einfach nochmals ein.', 'Confirmation links are valid for 7 days. Just sign up again.'))}
  <p class="msg" role="status" data-error="${t('Das hat nicht geklappt. Bitte versuche es nochmals.', 'That didn’t work. Please try again.')}"></p>
  <noscript><p class="lead">${t('Bitte aktiviere JavaScript oder schreib an support@pasteray.com.', 'Please turn on JavaScript or write to support@pasteray.com.')}</p></noscript>
</main>
${waitlistScript(root)}
</body>
</html>
`
}

// Hängt an jede Datei aus assets/ einen Prüfwert an (?v=…), damit Browser Änderungen sofort laden
const versioned = html => html.replace(/(src|href)="((?:\.\.\/)?(assets\/[\w.-]+))"/g, (_, attr, path, file) =>
  `${attr}="${path}?v=${createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('hex').slice(0, 8)}"`)

mkdirSync(new URL('en/', import.meta.url), { recursive: true })
writeFileSync(new URL('index.html', import.meta.url), versioned(page('de')))
writeFileSync(new URL('en/index.html', import.meta.url), versioned(page('en')))
writeFileSync(new URL('warteliste.html', import.meta.url), versioned(linkPage('de')))
writeFileSync(new URL('en/waitlist.html', import.meta.url), versioned(linkPage('en')))
