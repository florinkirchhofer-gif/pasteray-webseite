// Edge Function: waitlist (Warteliste von pasteray.com)
//
// Aktionen (POST, JSON mit "action"):
//   join         E-Mail eintragen, Bestätigungs-Mail senden
//   confirm      Eintrag bestätigen (Link aus der Mail)
//   unsubscribe  Eintrag löschen (Link in jeder Mail, auch Abmelde-Knopf im Mailprogramm)
//   launch       Start-Mail an die nächsten bis zu 20 bestätigten Einträge (nur mit LAUNCH_SECRET)
//
// Secrets (Dashboard -> Edge Functions -> Secrets):
//   SMTP_USER        support@pasteray.com
//   SMTP_PASS        Passwort dieses Postfachs
//   WAITLIST_SECRET  Zufallswert, sein SHA-256-Hash steht in public.waitlist_config
//   LAUNCH_SECRET    anderer Zufallswert, nur für den Start-Versand
//   APP_STORE_URL    erst beim Start setzen
//   PUBLISHABLE_KEY  nur nötig, wenn die alten JWT-Keys im Projekt deaktiviert sind (sb_publishable_…)
// SUPABASE_URL und SUPABASE_ANON_KEY stellt Supabase automatisch bereit.
// Der Service-Key wird nicht verwendet.

import { Buffer } from "node:buffer";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import nodemailer from "npm:nodemailer@6.10.1";

type Locale = "de" | "en";

const env = (name: string, fallback = "") => Deno.env.get(name) || fallback;
const SITE = env("SITE_URL", "https://pasteray.com");
const ORIGINS = [SITE, "https://www.pasteray.com"];
const SECRET = env("WAITLIST_SECRET");
const API = env("SUPABASE_URL");
const KEY = env("PUBLISHABLE_KEY") || env("SUPABASE_ANON_KEY");

// ---------- Datenbank: nur die freigegebenen Funktionen, mit dem öffentlichen Key ----------
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${API}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: KEY,
      // Nur der alte Key ist ein JWT, der neue gehört nicht in den Authorization-Header
      ...(KEY.startsWith("sb_") ? {} : { Authorization: `Bearer ${KEY}` }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_secret: SECRET, ...args }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name}: ${res.status} ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

// ---------- Signierte Links: ohne WAITLIST_SECRET nicht fälschbar ----------
const hmac = (text: string) => createHmac("sha256", SECRET).update(text).digest("base64url");
const token = (purpose: string, id: string) => `${id}.${hmac(`${purpose}:${id}`)}`;

const same = (a: string, b: string) => {
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
};

/** Gibt die ID zurück, wenn der Link echt und für diesen Zweck gemacht ist */
function verify(purpose: string, value: unknown): string | null {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}\.[\w-]{43}$/.test(value)) return null;
  const id = value.slice(0, 36);
  return same(value, token(purpose, id)) ? id : null;
}

// ---------- Mails ----------
const page = (locale: Locale) => `${SITE}/${locale === "de" ? "warteliste.html" : "en/waitlist.html"}`;

const TEXTS = {
  confirm: {
    de: {
      subject: "Bitte bestätige deine E-Mail-Adresse",
      body: "Du möchtest wissen, wann Pasteray da ist. Bestätige dafür kurz deine E-Mail-Adresse.",
      button: "E-Mail bestätigen",
      note: "Das warst nicht du? Dann musst du nichts tun. Wir löschen die Adresse nach 7 Tagen.",
    },
    en: {
      subject: "Please confirm your email address",
      body: "You asked us to let you know when Pasteray is here. Please confirm your email address.",
      button: "Confirm email",
      note: "Wasn’t you? You don’t need to do anything. We’ll delete the address after 7 days.",
    },
  },
  already: {
    de: {
      subject: "Du stehst schon auf der Warteliste",
      body: "Deine E-Mail-Adresse ist bereits bestätigt. Wir schreiben dir, sobald Pasteray da ist.",
      button: "Zu pasteray.com",
      note: "",
    },
    en: {
      subject: "You’re already on the waitlist",
      body: "Your email address is already confirmed. We’ll write to you as soon as Pasteray is here.",
      button: "Go to pasteray.com",
      note: "",
    },
  },
  launch: {
    de: {
      subject: "Pasteray ist da",
      body: "Du kannst Pasteray jetzt im App Store laden und Text mit einem Tipp vom iPhone auf deinen Windows-PC senden.",
      button: "Im App Store laden",
      note: "Das ist die einzige Mail zum Start. Danach löschen wir deine Adresse innerhalb von rund 3 Monaten.",
    },
    en: {
      subject: "Pasteray is here",
      body: "You can now get Pasteray on the App Store and send text from your iPhone to your Windows PC with one tap.",
      button: "Get it on the App Store",
      note: "This is the only launch email. We’ll delete your address within about 3 months.",
    },
  },
};

function message(kind: keyof typeof TEXTS, locale: Locale, email: string, id: string, href: string) {
  const t = TEXTS[kind][locale];
  const unsubscribe = token("unsubscribe", id);
  const leaveUrl = `${page(locale)}#unsubscribe=${unsubscribe}`;
  const leave = locale === "de" ? "Abmelden und Adresse löschen" : "Unsubscribe and delete my address";
  return {
    from: { name: "Pasteray", address: "noreply@pasteray.com" },
    replyTo: "support@pasteray.com",
    to: { name: "", address: email },
    subject: t.subject,
    headers: {
      "List-Unsubscribe": `<${API}/functions/v1/waitlist?unsubscribe=${unsubscribe}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      "Auto-Submitted": "auto-generated",
    },
    text: [t.body, `${t.button}: ${href}`, t.note, `${leave}: ${leaveUrl}`, "Pasteray · support@pasteray.com"]
      .filter(Boolean).join("\n\n"),
    html: `<!DOCTYPE html><html lang="${locale}"><body style="margin:0;padding:32px 20px;background:#ededfc;font:17px/1.5 -apple-system,'Segoe UI',sans-serif;color:#1a1433">
<div style="max-width:480px;margin:auto;background:#fff;border-radius:24px;padding:32px">
<p style="margin:0 0 16px;font-size:24px;font-weight:800">Pasteray</p>
<p style="margin:0 0 24px">${t.body}</p>
<p style="margin:0 0 24px"><a href="${href}" style="display:inline-block;background:#b3b3f0;color:#000;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:16px">${t.button}</a></p>
${t.note ? `<p style="margin:0 0 24px">${t.note}</p>` : ""}
<p style="margin:0;font-size:14px;color:#565070"><a href="${leaveUrl}" style="color:#565070">${leave}</a><br>Pasteray · support@pasteray.com</p>
</div></body></html>`,
  };
}

const mailer = () =>
  nodemailer.createTransport({
    host: env("SMTP_HOST", "mail.infomaniak.com"),
    port: Number(env("SMTP_PORT", "465")), // Supabase sperrt 25 und 587
    secure: true,
    pool: true,
    maxConnections: 1,
    auth: { user: env("SMTP_USER"), pass: env("SMTP_PASS") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

// ---------- Aktionen ----------
type Result = [status: number, body: Record<string, unknown>];
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

async function join(body: Record<string, unknown>, ip: string): Promise<Result> {
  // Honeypot: Dieses Feld sehen nur Bots. So tun, als hätte es geklappt.
  if (body.website) return [200, { ok: true }];

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const locale: Locale = body.locale === "de" ? "de" : "en";
  if (email.length > 254 || !EMAIL.test(email)) return [400, { error: "invalid_email" }];

  // Ohne Adresse würden sich alle Besucher dasselbe Limit teilen, darum dann keines pro Anschluss
  if (!ip) console.warn("join: keine IP-Adresse im Header, Limit pro Anschluss übersprungen");

  const [row] = await rpc<{ status: string; entry_id: string }[]>("waitlist_join", {
    p_email: email,
    p_locale: locale,
    p_ip_hash: ip ? hmac(`ip:${ip}`) : null,
  });
  if (row.status === "limited") return [429, { error: "limited" }];
  if (row.status === "skip") return [200, { ok: true }];

  const id = row.entry_id;
  const kind = row.status === "confirm" ? "confirm" : "already";
  const href = kind === "confirm" ? `${page(locale)}#confirm=${token("confirm", id)}` : SITE;
  const smtp = mailer();
  try {
    await smtp.sendMail(message(kind, locale, email, id, href));
  } catch (error) {
    await rpc("waitlist_mail_failed", { p_id: id });
    throw error;
  } finally {
    smtp.close();
  }
  return [200, { ok: true }];
}

async function confirm(value: unknown): Promise<Result> {
  const id = verify("confirm", value);
  const ok = id !== null && await rpc<boolean>("waitlist_confirm", { p_id: id });
  return ok ? [200, { ok: true }] : [400, { error: "invalid_link" }];
}

async function unsubscribe(value: unknown): Promise<Result> {
  const id = verify("unsubscribe", value);
  if (!id) return [400, { error: "invalid_link" }];
  await rpc("waitlist_unsubscribe", { p_id: id });
  return [200, { ok: true }];
}

async function launch(body: Record<string, unknown>): Promise<Result> {
  const secret = env("LAUNCH_SECRET");
  if (secret.length < 32 || typeof body.secret !== "string" || !same(body.secret, secret)) {
    return [403, { error: "forbidden" }];
  }
  const store = env("APP_STORE_URL");
  if (!store.startsWith("https://apps.apple.com/")) return [400, { error: "APP_STORE_URL fehlt" }];

  const smtp = mailer();
  try {
    // Testlauf: nur an support@, die Warteliste bleibt unberührt
    if (body.test !== false) {
      for (const locale of ["de", "en"] as const) {
        await smtp.sendMail(message("launch", locale, "support@pasteray.com", crypto.randomUUID(), store));
      }
      return [200, { test: true, sent: 2 }];
    }

    const limit = Math.min(20, Math.max(0, Math.floor(Number(body.limit ?? 20)) || 0));
    const rows = await rpc<{ id: string; email: string; locale: Locale }[]>("waitlist_launch_claim", { p_limit: limit });
    let sent = 0;
    let failed = 0;
    for (const row of rows) {
      let delivered = false;
      if (!failed) { // nach dem ersten Fehler nichts mehr senden, nur Reservierungen freigeben
        try {
          await smtp.sendMail(message("launch", row.locale, row.email, row.id, store));
          delivered = true;
        } catch (error) {
          console.error("launch:", (error as Error).message);
        }
      }
      delivered ? sent++ : failed++;
      await rpc("waitlist_launch_result", { p_id: row.id, p_sent: delivered });
    }
    return [200, { sent, failed }];
  } finally {
    smtp.close();
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : SITE,
    "Access-Control-Allow-Headers": "apikey, content-type",
    "Vary": "Origin",
  };
  const reply = ([status, body]: Result) => new Response(JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply([405, { error: "method" }]);

  try {
    if (SECRET.length < 32) throw new Error("WAITLIST_SECRET fehlt oder ist zu kurz");

    // Abmelde-Knopf im Mailprogramm (RFC 8058): Formular-POST mit dem Link aus dem Header
    const oneClick = new URL(req.url).searchParams.get("unsubscribe");
    if (oneClick) return reply(await unsubscribe(oneClick));

    const raw = await req.text();
    if (Buffer.byteLength(raw) > 4096) return reply([413, { error: "too_large" }]);
    let body: Record<string, unknown>;
    try {
      body = Object(JSON.parse(raw));
    } catch {
      return reply([400, { error: "json" }]);
    }

    switch (body.action) {
      case "join": {
        const ip = req.headers.get("cf-connecting-ip")?.trim() ||
          req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "";
        return reply(await join(body, ip));
      }
      case "confirm": return reply(await confirm(body.token));
      case "unsubscribe": return reply(await unsubscribe(body.token));
      case "launch": return reply(await launch(body));
      default: return reply([400, { error: "action" }]);
    }
  } catch (error) {
    console.error((error as Error).message);
    return reply([500, { error: "server" }]);
  }
});
