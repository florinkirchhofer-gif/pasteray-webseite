#!/bin/bash
# Start-Mail an die Warteliste senden.
#   ./supabase/launch.sh            Testlauf: je eine Mail (de, en) an support@pasteray.com
#   ./supabase/launch.sh 100        sendet echt, an höchstens 100 Personen
# Am nächsten Tag nochmals ausführen, bis "Fertig" erscheint (Tageslimit von Infomaniak).
set -euo pipefail
url="${WAITLIST_URL:-https://aqqhcclhetjhsliqensw.supabase.co/functions/v1/waitlist}"
read -rsp "LAUNCH_SECRET: " secret; echo
post() { printf '{"action":"launch","secret":"%s",%s}' "$secret" "$1" | curl -sS --max-time 160 -H 'Content-Type: application/json' -d @- "$url"; echo; }

if [ $# -eq 0 ]; then post '"test":true'; exit; fi
[[ "$1" =~ ^[0-9]+$ ]] || { echo "Anzahl als Zahl angeben, z. B. 100"; exit 1; }
read -rp "Wirklich an bis zu $1 Personen senden? (ja) " answer
[ "$answer" = ja ] || exit 1

left=$1
while [ "$left" -gt 0 ]; do
  n=$(( left < 20 ? left : 20 ))
  result=$(post "\"test\":false,\"limit\":$n"); echo "$result"
  [[ "$result" =~ \"sent\":([0-9]+),\"failed\":([0-9]+) ]] || { echo "Abgebrochen."; exit 1; }
  sent=${BASH_REMATCH[1]}; failed=${BASH_REMATCH[2]}
  [ "$failed" -eq 0 ] || { echo "Mailserver hat abgelehnt. Später nochmals ausführen."; exit 1; }
  [ "$sent" -eq "$n" ] || { echo "Fertig: alle bestätigten Einträge sind angeschrieben."; exit; }
  left=$(( left - sent ))
done
echo "Limit von $1 erreicht. Morgen nochmals ausführen."
