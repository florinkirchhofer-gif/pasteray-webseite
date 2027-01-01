// Erzeugt index.html (Deutsch) und en/index.html (Englisch).
// Texte ändern: hier bearbeiten, dann `node build.mjs` ausführen.
import { writeFileSync, mkdirSync } from 'node:fs'

// Sobald eine Adresse feststeht, hier eintragen. Bei null zeigt die Seite «Bald …» ohne Link.
const LINKS = {
  appStore: null,
  windows: null,
  imprint: { de: 'https://privacy.pasteray.com/impressum.html', en: 'https://privacy.pasteray.com/legal.html' },
  contact: 'support@pasteray.com',
  privacy: { de: 'https://privacy.pasteray.com/de.html', en: 'https://privacy.pasteray.com/' },
}

const SITE = 'https://pasteray.com/'

const page = lang => {
  const t = (de, en) => (lang === 'de' ? de : en)
  const root = lang === 'de' ? '' : '../'
  const other = lang === 'de' ? 'en/index.html' : '../index.html'
  const q = s => t(`«${s}»`, `“${s}”`)

  const download = (href, live, soon) => href ? `<a class="btn" href="${href}">${live}</a>` : `<span class="soon">${soon}</span>`
  const downloads = `<div class="downloads">
      ${download(LINKS.appStore, t('Im App Store laden', 'Get it on the App Store'), t('Bald im App Store', 'Coming soon to the App Store'))}
      ${download(LINKS.windows, t('Windows-App laden', 'Download for Windows'), t('Bald für Windows', 'Coming soon for Windows'))}
    </div>`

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
      ${downloads}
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
    ${downloads}
  </div>
  <div class="legal"><span>© 2027 Pasteray</span><a href="${LINKS.privacy[lang]}">${t('Datenschutz', 'Privacy')}</a><a href="${LINKS.imprint[lang]}">${t('Impressum', 'Legal notice')}</a><a href="mailto:${LINKS.contact}">${t('Kontakt', 'Contact')}: ${LINKS.contact}</a><a href="${other}" hreflang="${t('en', 'de')}">${t('English', 'Deutsch')}</a></div>
</footer>
<script>window.SAMPLES = ${JSON.stringify(samples)}</script>
<script src="${root}assets/demo.js"></script>
</body>
</html>
`
}

mkdirSync(new URL('en/', import.meta.url), { recursive: true })
writeFileSync(new URL('index.html', import.meta.url), page('de'))
writeFileSync(new URL('en/index.html', import.meta.url), page('en'))
