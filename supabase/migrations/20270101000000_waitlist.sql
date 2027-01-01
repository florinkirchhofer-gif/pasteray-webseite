-- Warteliste für pasteray.com
--
-- Niemand hat direkten Zugriff auf die Tabelle, auch nicht zum Eintragen.
-- Alles läuft über die Funktionen unten. Jede (ausser waitlist_count) verlangt ein
-- Geheimnis, das nur die Edge Function "waitlist" kennt. In der Datenbank liegt
-- davon nur der SHA-256-Hash. Ein Service-Key ist nicht nötig.
--
-- Ausführen im Supabase SQL Editor. Danach den Hash eintragen (siehe supabase/README.md).

begin;

-- ============ Tabellen ============
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(email) and length(email) <= 254 and email ~ '^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$'),
  locale text not null check (locale in ('de', 'en')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  -- Versand: begrenzt Mails pro Adresse, verhindert doppelte Start-Mails
  mail_count smallint not null default 0,
  mail_sent_at timestamptz,
  launch_claimed_at timestamptz,
  launch_sent_at timestamptz
);

-- Ein Eintrag pro Anfrage. ip_hash ist ein HMAC, die IP-Adresse selbst wird nie gespeichert.
create table public.waitlist_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);
create index waitlist_attempts_time on public.waitlist_attempts (attempted_at);

-- Nur eine Zeile: SHA-256 (hex) von WAITLIST_SECRET
create table public.waitlist_config (
  only_row boolean primary key default true check (only_row),
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$')
);

alter table public.waitlist enable row level security;
alter table public.waitlist_attempts enable row level security;
alter table public.waitlist_config enable row level security;
revoke all on public.waitlist, public.waitlist_attempts, public.waitlist_config from anon, authenticated;

-- ============ Zähler (öffentlich, liefert nur eine Zahl) ============
create function public.waitlist_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.waitlist where confirmed_at is not null;
$$;

-- ============ Nur für die Edge Function ============
create function public.waitlist_check_secret(p_secret text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.waitlist_config
     where secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  ) then
    raise exception 'Nicht erlaubt' using errcode = '42501';
  end if;
end $$;

-- Eintragen. Ergebnis: confirm (Bestätigungs-Mail senden), already (schon bestätigt, Hinweis-Mail
-- senden), skip (keine Mail, kürzlich erst gesendet), limited (zu viele Anfragen).
-- p_ip_hash = null (Adresse unbekannt): Das Limit pro Anschluss entfällt, das Limit von 150 gilt weiter.
-- "limited" ist absichtlich kein Fehler: Ein Fehler würde das Mitzählen zurückrollen.
create function public.waitlist_join(p_secret text, p_email text, p_locale text, p_ip_hash text)
returns table(status text, entry_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(p_email));
  v_row public.waitlist;
begin
  perform public.waitlist_check_secret(p_secret);
  -- Nacheinander prüfen, sonst liessen sich die Limits mit parallelen Anfragen umgehen
  perform pg_advisory_xact_lock(hashtextextended('waitlist_join', 0));

  if p_ip_hash is not null then
    insert into public.waitlist_attempts (ip_hash) values (p_ip_hash);
  end if;

  -- Höchstens 5 Anfragen pro Anschluss und Stunde (bei null findet der Vergleich nichts)
  if (select count(*) from public.waitlist_attempts a
       where a.ip_hash = p_ip_hash and a.attempted_at > now() - interval '1 hour') > 5
  -- Höchstens 150 angeschriebene Adressen in 24 Stunden (Versandlimit von Infomaniak).
  -- Start-Mails zählen hier nicht mit, siehe supabase/README.md
  or (select count(*) from public.waitlist w
       where w.mail_sent_at > now() - interval '24 hours') >= 150 then
    return query select 'limited'::text, null::uuid;
    return;
  end if;

  insert into public.waitlist (email, locale) values (v_email, p_locale)
  on conflict (email) do nothing;
  select * into v_row from public.waitlist w where w.email = v_email;

  -- Pro Adresse höchstens 5 Mails, dazwischen mindestens 10 Minuten
  if v_row.mail_count >= 5 or v_row.mail_sent_at > now() - interval '10 minutes' then
    return query select 'skip'::text, null::uuid;
    return;
  end if;

  update public.waitlist w
     set mail_count = w.mail_count + 1, mail_sent_at = now()
   where w.id = v_row.id;
  return query select case when v_row.confirmed_at is null then 'confirm' else 'already' end, v_row.id;
end $$;

-- Versand fehlgeschlagen: Mail nicht mitzählen, damit es sofort nochmals geht
create function public.waitlist_mail_failed(p_secret text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.waitlist_check_secret(p_secret);
  update public.waitlist
     set mail_count = greatest(mail_count - 1, 0), mail_sent_at = null
   where id = p_id;
end $$;

-- true = bestätigt (auch beim zweiten Klick), false = Eintrag gibt es nicht mehr
create function public.waitlist_confirm(p_secret text, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.waitlist_check_secret(p_secret);
  update public.waitlist set confirmed_at = coalesce(confirmed_at, now()) where id = p_id;
  return found;
end $$;

-- Abmelden löscht den Eintrag vollständig
create function public.waitlist_unsubscribe(p_secret text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.waitlist_check_secret(p_secret);
  delete from public.waitlist where id = p_id;
end $$;

-- ============ Start-Mail ============
-- Reserviert die nächsten bestätigten Einträge. Reservierte werden nie automatisch nochmals
-- geliefert: Bricht der Versand ab, bekommt jemand eher keine Mail als zwei.
create function public.waitlist_launch_claim(p_secret text, p_limit integer)
returns table(id uuid, email text, locale text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.waitlist_check_secret(p_secret);
  return query
  update public.waitlist w set launch_claimed_at = now()
   where w.id in (
     select n.id from public.waitlist n
      where n.confirmed_at is not null and n.launch_claimed_at is null
      order by n.confirmed_at
      limit least(greatest(p_limit, 0), 20)
      for update skip locked)
  returning w.id, w.email, w.locale;
end $$;

-- p_sent = false gibt die Reservierung frei (Mailserver hat abgelehnt)
create function public.waitlist_launch_result(p_secret text, p_id uuid, p_sent boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.waitlist_check_secret(p_secret);
  update public.waitlist
     set launch_sent_at = case when p_sent then now() end,
         launch_claimed_at = case when p_sent then launch_claimed_at end
   where id = p_id;
end $$;

-- ============ Aufräumen (stündlich) ============
create function public.cleanup_waitlist() returns void
language sql security definer set search_path = '' as $$
  delete from public.waitlist where confirmed_at is null and created_at < now() - interval '7 days';
  delete from public.waitlist where launch_claimed_at < now() - interval '90 days';
  delete from public.waitlist_attempts where attempted_at < now() - interval '1 hour';
$$;

-- ============ Rechte ============
revoke execute on function
  public.waitlist_count(),
  public.waitlist_check_secret(text),
  public.waitlist_join(text, text, text, text),
  public.waitlist_mail_failed(text, uuid),
  public.waitlist_confirm(text, uuid),
  public.waitlist_unsubscribe(text, uuid),
  public.waitlist_launch_claim(text, integer),
  public.waitlist_launch_result(text, uuid, boolean),
  public.cleanup_waitlist()
from public, anon, authenticated;

grant execute on function
  public.waitlist_count(),
  public.waitlist_join(text, text, text, text),
  public.waitlist_mail_failed(text, uuid),
  public.waitlist_confirm(text, uuid),
  public.waitlist_unsubscribe(text, uuid),
  public.waitlist_launch_claim(text, integer),
  public.waitlist_launch_result(text, uuid, boolean)
to anon;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('cleanup-waitlist', '23 * * * *', $$select public.cleanup_waitlist()$$);

commit;
