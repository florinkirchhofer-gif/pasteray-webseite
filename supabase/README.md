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

# Beim App-Store-Start

1. Secret `APP_STORE_URL` setzen (`https://apps.apple.com/…`).
2. `./supabase/launch.sh` schickt Testmails an support@pasteray.com.
3. `./supabase/launch.sh 150` sendet an höchstens 150 Personen. Täglich wiederholen, bis «Fertig» erscheint.

Niemand bekommt die Mail doppelt. Bricht der Versand mittendrin ab, zeigt diese Abfrage, bei wem er unklar ist:
```sql
select email, launch_claimed_at from public.waitlist where launch_claimed_at is not null and launch_sent_at is null;
```
Einträge werden 90 Tage nach der Start-Mail automatisch gelöscht.
