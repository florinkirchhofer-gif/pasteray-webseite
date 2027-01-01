# Warteliste einrichten

1. **Zwei Geheimnisse erzeugen** (Terminal, zweimal ausführen): `openssl rand -hex 32`
2. **Migration** `migrations/20270101000000_waitlist.sql` im Supabase SQL Editor ausführen.
3. **Hash des ersten Geheimnisses** berechnen: `printf %s 'GEHEIMNIS' | shasum -a 256`
   und im SQL Editor eintragen (nur den Hash, nicht das Geheimnis):
   ```sql
   insert into public.waitlist_config (secret_hash) values ('HASH');
   ```
4. **Secrets** setzen (Dashboard → Edge Functions → Secrets):
   `SMTP_USER` = support@pasteray.com, `SMTP_PASS` = Postfach-Passwort,
   `WAITLIST_SECRET` = erstes Geheimnis, `LAUNCH_SECRET` = zweites Geheimnis.
5. **Edge Function** `waitlist` anlegen, Inhalt aus `functions/waitlist/index.ts`,
   danach **Verify JWT ausschalten**.
6. Erst danach den Branch `warteliste` veröffentlichen.

`WAITLIST_SECRET` nicht mehr ändern: Sonst funktionieren Links in bereits verschickten Mails nicht mehr.

## Wenn die alten API-Keys deaktiviert sind

Die Edge Function verwendet `SUPABASE_ANON_KEY`, den alten JWT-Key, den Supabase automatisch bereitstellt.
Ist er deaktiviert (Dashboard → Settings → API Keys), zeigt das Formular «Das hat nicht geklappt»,
und in den Logs der Function steht `waitlist_join: 401 …`.

Dann zusätzlich dieses Secret setzen: `PUBLISHABLE_KEY` = der öffentliche Key `sb_publishable_…`
(derselbe wie in `build.mjs`). Er hat Vorrang vor dem alten Key. Nie `sb_secret_…` oder den Service-Key eintragen.

# Beim App-Store-Start

1. Secret `APP_STORE_URL` setzen (`https://apps.apple.com/…`).
2. `./supabase/launch.sh` schickt Testmails an support@pasteray.com.
3. `./supabase/launch.sh 100` sendet an höchstens 100 Personen. Täglich wiederholen, bis «Fertig» erscheint.

**Am Start-Tag nicht mehr als das Tageslimit erlaubt:** Start-Mails zählen nicht ins 150er-Limit der
Bestätigungs-Mails, laufen aber über dasselbe Postfach. Zusammen müssen sie unter dem Limit von
Infomaniak bleiben (gleitende 24 Stunden, auch normale Mails von support@ zählen):

| Limit bei Infomaniak | Start-Mails pro Tag, bei bis zu 150 Bestätigungen |
|---|---|
| 200 | höchstens 40 |
| 500 | 100 ist sicher, höchstens 300 |

Wie viele Adressen in den letzten 24 Stunden eine Bestätigungs-Mail bekommen haben:
```sql
select count(*) from public.waitlist where mail_sent_at > now() - interval '24 hours';
```

Niemand bekommt die Mail doppelt. Bricht der Versand mittendrin ab, zeigt diese Abfrage, bei wem er unklar ist:
```sql
select email, launch_claimed_at from public.waitlist where launch_claimed_at is not null and launch_sent_at is null;
```
Einträge werden 90 Tage nach der Start-Mail automatisch gelöscht.
