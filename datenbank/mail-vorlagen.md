# Mail-Vorlagen auf Deutsch (Supabase)

Eintragen in Supabase unter **Authentication → Emails → Templates**. Bei jeder Vorlage den Betreff in „Subject“ und den
Text in „Message body“ ersetzen, dann **Save**. `{{ .ConfirmationURL }}` genau so stehen lassen – Supabase setzt dort den Link ein.

## Confirm signup (Konto bestätigen)

**Subject:** Fit the Space: Bitte bestätige dein Konto

```html
<h2>Willkommen bei Fit the Space</h2>
<p>Du hast ein Konto mit dieser E-Mail-Adresse angelegt. Klick auf den Link, um es zu bestätigen:</p>
<p><a href="{{ .ConfirmationURL }}">Konto bestätigen</a></p>
<p>Warst du das nicht? Dann kannst du diese Mail einfach löschen, es passiert nichts.</p>
```

## Reset Password (Passwort vergessen)

**Subject:** Fit the Space: Neues Passwort festlegen

```html
<h2>Neues Passwort für Fit the Space</h2>
<p>Klick auf den Link und leg ein neues Passwort fest (mindestens 10 Zeichen):</p>
<p><a href="{{ .ConfirmationURL }}">Neues Passwort festlegen</a></p>
<p>Hast du das nicht angefordert? Dann lösch diese Mail, dein Passwort bleibt, wie es ist.</p>
```

## Change Email Address (neue E-Mail-Adresse)

**Subject:** Fit the Space: Neue E-Mail-Adresse bestätigen

```html
<h2>Neue E-Mail-Adresse bestätigen</h2>
<p>Klick auf den Link, um deine neue E-Mail-Adresse für Fit the Space zu bestätigen:</p>
<p><a href="{{ .ConfirmationURL }}">Adresse bestätigen</a></p>
```
