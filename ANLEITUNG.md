# El Patron Ink: Kunden-App und Studio-App

**Stand:** Datenbank läuft im eigenen Supabase-Projekt nhbkcfrmoodvpdnonmld (Frankfurt), `config.js` ist ausgefüllt.
Online über GitHub Pages: Kunden-App `https://elpatronink.github.io/`, Studio-App `https://elpatronink.github.io/studio/`.
Kunden bekommen die App am einfachsten über den Link mit `?app` am Ende: Dann öffnet sich sofort die Installations-Anleitung (z. B. für den Instagram-Profil-Link).

**Studio-Konto anlegen:** In Supabase unter Authentication > Users > Add user > Create new user (E-Mail + Passwort, „Auto confirm“ an). Danach im SQL Editor:
```sql
insert into public.tt_admins(user_id) select id from auth.users where email = 'DEINE@EMAIL.de' on conflict do nothing;
```

**Passwort vergessen:** Damit der Link aus der E-Mail funktioniert, in Supabase unter Authentication > URL Configuration die Site URL auf `https://elpatronink.github.io/studio/` setzen und bei Redirect URLs `https://elpatronink.github.io/**` eintragen.

**Push-Benachrichtigungen:** Kunden schalten sie unter „Meine Termine“ ein (bzw. direkt nach dem Buchen), das Studio unter „Anfragen“. Versand über die Edge Function `tt-push` in Supabase, ausgelöst durch Datenbank-Trigger. iPhone nur in der installierten App (iOS 16.4+).

**Kunden antworten:** In der Studio-App bei jedem Termin die Knöpfe WhatsApp / E-Mail / SMS. Der Text enthält Termin, Status und einen Link, der beim Kunden direkt „Meine Termine“ öffnet.

---

## Ursprüngliche Anleitung

Zwei installierbare Web-Apps (PWA), die dieselbe Datenbank nutzen:

| App | Adresse nach dem Online-Stellen | Für wen |
|---|---|---|
| Kunden-App | `https://deine-adresse/` | Kunden: Termin buchen, Galerie, Meine Termine, Studio-Infos |
| Studio-App | `https://deine-adresse/studio/` | Tattoowierer: Kalender, Anfragen, Galerie, Zeiten & Terminarten, Design |

Beide lassen sich auf dem Handy wie eine App installieren und bekommen ein eigenes Symbol:
- **iPhone (Safari):** Teilen-Knopf > „Zum Home-Bildschirm“.
- **Android (Chrome):** Menü ⋮ > „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.

Ohne Datenbank laufen beide Apps im **Demo-Modus**: Alles bleibt nur im eigenen Browser, die Studio-Anmeldung nimmt jede E-Mail an. So kannst du alles ausprobieren, bevor du etwas einrichtest.

---

## Einrichten (ca. 20 Minuten, kostenlos)

### 1. Datenbank bei Supabase anlegen
1. Auf <https://supabase.com> kostenlos registrieren und **New project** anlegen. Region: *Central EU (Frankfurt)*, damit die Daten in der EU liegen.
2. Links **SQL Editor** öffnen, den kompletten Inhalt von `supabase.sql` einfügen und **Run** drücken.
3. Links **Authentication > Users > Add user > Create new user**: E-Mail und Passwort für den Tattoowierer anlegen („Auto confirm“ anhaken).
4. Wieder im **SQL Editor** diese Zeile mit der richtigen E-Mail ausführen, damit das Konto Studio-Rechte bekommt:
   ```sql
   insert into public.tt_admins(user_id) select id from auth.users where email = 'studio@example.com' on conflict do nothing;
   ```
5. **Authentication > Sign In / Providers**: „Allow new users to sign up“ ausschalten. Dann kann sich niemand sonst ein Konto anlegen.
6. **Project Settings > API**: *Project URL* und den *anon public* Key kopieren.

### 2. Apps mit der Datenbank verbinden
Die Datei `config.js` öffnen und die beiden Werte eintragen:
```js
window.TT_CONFIG = {
  supabaseUrl: "https://abcdefgh.supabase.co",
  supabaseAnonKey: "eyJhbGciOi..."
};
```
Der anon Key darf öffentlich sein. Wer was sehen darf, regelt die Datenbank selbst: Kunden sehen nur belegte Zeiten (ohne Namen) und ihren eigenen Termin per Code + E-Mail. Alles andere sieht nur das angemeldete Studio-Konto.

### 3. Online stellen (z. B. Netlify, kostenlos)
1. Auf <https://app.netlify.com/drop> gehen.
2. Den ganzen Ordner `tattoo-apps` in das Fenster ziehen. Fertig, du bekommst sofort eine Adresse wie `https://irgendwas.netlify.app`.
3. Unter *Domain settings* kannst du einen schöneren Namen wählen oder eine eigene Domain verbinden (z. B. `termine.deinstudio.de`).

Alternativ geht jedes Hosting mit HTTPS (Vercel, GitHub Pages, eigener Webspace). Wichtig ist HTTPS, sonst lassen sich die Apps nicht installieren.

### 4. Loslegen
1. `…/studio/` öffnen, mit dem Studio-Konto anmelden, die Studio-App installieren.
2. Unter **Design** Logo, Farben, Schriften, Aufbau und Texte einstellen. Rechts siehst du live, wie die Kunden-App aussieht. **Speichern** nicht vergessen.
3. Unter **Zeiten & Arten** Öffnungszeiten, Terminarten, Kontaktdaten eintragen.
4. Unter **Galerie** Bilder hochladen.
5. Den Link zur Kunden-App auf Instagram, Google und der Website teilen.

---

## Was die Apps können

**Kunden-App**
- Terminart wählen (Dauer und Preis/Anzahlung stehen dabei), dann im Monatskalender sehen, an welchen Tagen etwas frei ist (grün = frei, gelb = fast voll), Uhrzeit wählen.
- Name, E-Mail, Telefon, Idee, Körperstelle, Größe und Referenzbilder schicken. Danach gibt es einen Buchungscode.
- „Meine Termine“: Stand ansehen, absagen, mit dem Studio Vorlagen und Entwürfe austauschen.
- Galerie mit Filter nach Stil, Studio-Infos mit Öffnungszeiten und Kontakt.
- Zwei Kunden können nicht dieselbe Zeit buchen: Die Datenbank prüft das beim Absenden.

**Studio-App**
- Wochenkalender (am Handy Tagesansicht) mit allen Terminen, farbig nach Status. Termin antippen: Details, Bestätigen/Absagen, interne Notiz, Entwürfe schicken.
- Termine selbst eintragen (Telefon, Instagram) oder Zeiten blockieren, einzelne Tage mit einem Tipp schließen.
- Anfragen-Liste mit Zähler für neue Anfragen.
- Galerie pflegen: hochladen, Titel und Stil, Reihenfolge, löschen.
- Design: 6 fertige Stile, 4 Farben frei wählbar, 10 Überschrift- und 5 Textschriften, Kopfbereich (links, mittig, Banner mit Titelbild), Logo und Logo-Größe, Navigation unten oder oben, Bereiche ein-/ausblenden, umsortieren und umbenennen, Terminarten als Kacheln oder Liste, Kartenstil, Abstände, Ecken, Galerie-Spalten, alle Texte.

---

## Noch offen für den echten Betrieb
- **Impressum und Datenschutzerklärung** (Pflicht in Deutschland). Am einfachsten als Link im Bereich „Studio“ unter „Über uns“ oder auf der Website. Die Datenbank liegt bei Supabase in Frankfurt; mit Supabase einen Auftragsverarbeitungsvertrag (DPA) abschließen.
- **E-Mail-Benachrichtigungen** (z. B. „Neue Anfrage“ ans Studio, „Termin bestätigt“ an den Kunden) sind noch nicht eingebaut. Das Studio sieht neue Anfragen in der App (Zähler bei „Anfragen“). Lässt sich später mit Supabase + einem Mail-Dienst wie Resend ergänzen.
- **Anzahlung online bezahlen** (PayPal/Stripe) ist nicht eingebaut.
- Kostenloser Supabase-Plan: Projekte ohne Nutzung werden nach 7 Tagen pausiert; bei regelmäßigen Buchungen passiert das nicht. Für ein Geschäft lohnt sich ggf. der Pro-Plan.

## Dateien
- `index.html` Kunden-App · `studio/index.html` Studio-App
- `shared/core.js` gemeinsamer Code (Daten, Kalender, Chat, Design) · `shared/app.css` gemeinsames Aussehen · `shared/supabase.js` Supabase-Bibliothek (2.120.0)
- `config.js` Verbindung zur Datenbank · `supabase.sql` Datenbank-Einrichtung
- `manifest.webmanifest`, `studio/manifest.webmanifest`, `sw.js`, `icons/` machen die Apps installierbar
