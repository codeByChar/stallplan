# Stallplan einrichten (GitHub Pages + Supabase)

Dauer: etwa 30 Minuten. Am Computer geht es leichter als am Handy.

Was wofür da ist:
- **GitHub Pages** liefert die Dateien der App aus (die Webseite). Daten speichert es nicht.
- **Supabase** ist die gemeinsame Datenbank. Dort liegen Eier, Hühner, Dienstplan usw.
- **config.js** verbindet beides: Sie sagt der Webseite, wo die Datenbank ist.

---

## Teil A: Datenbank (Supabase)

1. Auf https://supabase.com ein kostenloses Konto anlegen.
2. **New project** anlegen. Name z. B. `stallplan`, Region **Frankfurt (eu-central-1)**. Das Datenbank-Passwort sicher notieren (brauchst du später nicht für die App).
3. Links **SQL Editor** öffnen, den kompletten Inhalt von `supabase.sql` hineinkopieren, **Run** drücken. Ergebnis sollte „Success“ sein.
4. Gemeinsames Hof-Login anlegen:
   1. Links **Authentication → Users → Add user → Create new user**.
   2. E-Mail (z. B. eure gemeinsame Adresse) und ein gutes Passwort eintragen.
   3. Häkchen bei **Auto Confirm User** setzen, speichern.
5. Fremde Anmeldungen abschalten: **Authentication → Sign In / Providers** (heißt je nach Version leicht anders) → **Allow new users to sign up** ausschalten, speichern.
6. Adresse und Key holen: **Project Settings → API Keys** bzw. **Data API**.
   - **Project URL**, z. B. `https://abcd1234.supabase.co`
   - **Publishable key** (beginnt mit `sb_publishable_`), bei älteren Projekten **anon public**.
   - Den **Secret key** bzw. **service_role** NIE verwenden. Der darf nie in die Webseite.
7. `config.js` öffnen und die beiden Werte eintragen.

## Teil B: Webseite (GitHub Pages)

1. Auf https://github.com anmelden → **New repository**.
2. Name: `stallplan`. Sichtbarkeit: **Public** (GitHub Pages ist für private Repos nur im Bezahl-Abo dabei). Erstellen.
3. **Add file → Upload files**. Alle Dateien aus diesem Ordner hineinziehen:
   `index.html`, `config.js`, `manifest.json`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`.
   (`supabase.sql`, `kalender.ts` und diese Anleitung dürfen mit hoch, stören nicht.)
   Unten **Commit changes** drücken.
4. **Settings → Pages**. Bei **Source**: „Deploy from a branch“, Branch **main**, Ordner **/ (root)**, **Save**.
5. Nach 1–2 Minuten steht oben die Adresse, z. B. `https://DEINNAME.github.io/stallplan/`.

## Teil C: Aufs Handy

1. Link öffnen, mit dem Hof-Login anmelden.
2. Unter **Mehr** die 5 Namen eintragen. Danach die Reihenfolge möglichst nicht mehr ändern (siehe unten).
3. Oben „Ich bin …“ wählen. Das merkt sich jedes Handy selbst.
4. Aufs Home-Bildschirm legen:
   - iPhone (Safari): Teilen-Symbol → **Zum Home-Bildschirm**.
   - Android (Chrome): Menü ⋮ → **Zum Startbildschirm hinzufügen** bzw. **App installieren**.
5. Erinnerungen: siehe Teil D.

## Teil D: Kalender-Abo (Erinnerungen)

Einmal einrichten (nur du, ca. 5 Minuten):

1. In Supabase links **Edge Functions → Deploy a new function → Via Editor**.
2. Name genau: `kalender`. Den kompletten Inhalt von `kalender.ts` hineinkopieren, **Deploy** drücken.
3. Die Function öffnen → Reiter **Details** (bzw. Settings) → **Verify JWT** / „Enforce JWT verification“ **ausschalten**, speichern.
   Warum: Kalender-Apps können sich nicht anmelden. Geschützt ist das Abo stattdessen durch einen langen Zufalls-Code (Token) im Link.
4. In der Stallplan-App: **Mehr → Kalender-Link erstellen** (einmal für alle).

Dann jede Person auf ihrem Handy:

- **iPhone:** In der App „Ich bin …“ wählen → **Mehr → iPhone: Abonnieren** → „Abonnieren“ bestätigen.
  Wichtig: Beim Abonnieren den Schalter **„Hinweise entfernen“ / „Remove Alerts“ AUSschalten**, sonst kommen keine Erinnerungen.
  Unter Einstellungen → Kalender → Accounts → Abonnierte Kalender kann man „Aktualisieren: Jede Stunde“ wählen.
- **Android (Google Kalender):** **Link kopieren** → am Computer calendar.google.com → links „Weitere Kalender“ **+** → **Per URL** → einfügen.
  Google ruft abonnierte Kalender nur alle paar Stunden ab, und es übernimmt die eingebauten Erinnerungen meist nicht. Deshalb im Google Kalender beim Stalldienst-Kalender in den Einstellungen eine Benachrichtigung einstellen.

Testen: Im Browser den kopierten Link öffnen. Es sollte eine Datei mit Text wie `BEGIN:VCALENDAR` kommen. Kommt „Kein Zugriff“, stimmt der Token nicht. Kommt ein Fehler 401, ist „Verify JWT“ noch an.

Wenn jemand den Link weitergegeben hat: **Mehr → Neuen Link erzeugen**. Dann funktionieren alle alten Abos nicht mehr, und jede Person muss neu abonnieren.

---

## Gut zu wissen

- **Ist das sicher, obwohl das Repo öffentlich ist?** Ja, für diesen Zweck. Im Code steht nur der Publishable key, und der ist dafür gedacht, öffentlich zu sein. Die Daten schützt die Regel aus `supabase.sql`: Nur wer mit dem Hof-Login angemeldet ist, darf lesen und schreiben.
- **Leute ändern:** Der Plan wird aus der Reihenfolge der Namen berechnet. Löscht oder ergänzt ihr jemanden, wird alles neu verteilt. Es gehen keine Daten verloren, aber andere sind dran. Einzelne Tage tauscht ihr besser über **Plan → auf Dienst tippen**.
- **Supabase-Gratisprojekte** werden nach etwa einer Woche ohne jede Nutzung pausiert. Bei täglicher Nutzung passiert das nicht. Falls doch: im Supabase-Dashboard auf **Restore** klicken.
- **Änderungen am Code:** Datei in GitHub öffnen → Stift-Symbol → ändern → **Commit changes**. Nach 1–2 Minuten ist die neue Version online.
