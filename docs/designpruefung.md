# Designprüfung – Fit the Space

Stand: 19.12.2026 · Version 198 · Prompt 199 · Es wurde nur geprüft, nichts an der App geändert.

**Geprüft:** Startbild, Film, Wunsch, Anpassen (Box, Köcher, Konsole, Leiste), Auswahl der Bauschritte, Druckerwahl, Kasten, Wand, Export,
Chat, Foto-Fenster, Anmeldung, „Modell ändern“ ohne Datei, Warnung „zu groß“.
Laptop 1280 × 800 und Handy 390 × 844 hell; Laptop und Handy 320 × 568 dunkel (dort nur der Hauptweg mit der Box).

**Nicht geprüft:** echtes Handy und Safari, Vorlesefunktion, geladene Modelle und Suchtreffer, Kamera-Ansicht, Foto-Erkennung, Bereich nach dem
Anmelden. Die Chat-Antworten im Bild sind Beispieltexte, es wurde nichts an den KI-Dienst geschickt.

**Stand Prompt 200:** Die Punkte 3, 5, 6, 7, 9, 12, 14, 16, 17, 20, 21 und 22 sind behoben. In Prompt 201 kamen 1, 2 und 18 dazu (flacher Kopf, Variante A). In Prompt 202 kam 10 dazu (untere Leiste, Variante A), damit sind auch dort alle Knöpfe mindestens 44 px breit. In Prompt 203 kam 11 dazu (Filmauswahl in zwei Reihen, Variante A), von 15 ist die Lücke über dem Film weg. In Prompt 204 kam 8 dazu (Chatfenster; seit Prompt 205 Variante A, leer nur das Eingabefeld). „Neu beginnen“ ist seit Prompt 205 am Handy wieder unten, kurz „+ Neu“. In Prompt 206 kam 4 dazu (Zusätze nur noch bei „Maße“, Variante A). In Prompt 207 kam 13 dazu (Stückzahl zeigt die echte Anzahl im Kasten, Variante C). In Prompt 208 kam 15 dazu (Film oben, Auswahl darunter, Variante C; Handy quer bleibt auf Liobas Wunsch unverändert). In Prompt 209 kam 19 dazu (Überschriften 13 px, drei Stufen für die Ecken, Variante A). Damit sind alle 22 Punkte abgearbeitet.

## Das ist gut

- Eigener, wiedererkennbarer Stil: Aufkleber-Titel, harte Ränder, Grün und Gelb. Startbild und Filme passen dazu.
- Grün steht fast überall für „aktiv“ oder „nächster Schritt“, Gelb nur für Warnungen.
- Alle normalen Texte sind gut lesbar (Kontrast mindestens 4,5 : 1), hell und dunkel. Ausnahme: Punkt 22.
- Die Warnung „Länge zu groß“ steht direkt am Feld und ist sofort verständlich.
- Nirgends seitliches Scrollen, auch nicht bei 320 px. Keine Fehler in der Konsole.
- Kein verbotenes Wort aus der Wortliste in den geprüften Ansichten.

## Stört stark

| Nr. | Was | Vorschlag |
|---|---|---|
| 1 | **Laptop, Anpassen:** Der Kopf braucht 193 von 800 px. Die Vorschau ist deshalb unten abgeschnitten, Prüfung und „In den Kasten legen“ sieht man erst nach dem Scrollen. | In Schritt 2 und 3 ein flacherer Kopf: Titel kleiner, Schritte daneben. Startbild und Wunsch bleiben groß. |
| 2 | **Handy, Anpassen:** Kopf, Vorschau und untere Leiste lassen wenig Platz. Bei 320 px ist nach dem Öffnen kein einziges Maßfeld zu sehen. | Wie Punkt 1 ein flacherer Kopf, dazu die Vorschau auf kleinen Handys niedriger. |
| 3 | **Bedienung mit der Tastatur, hell:** Der grüne Rahmen um den gewählten Knopf ist kaum zu sehen (Kontrast 1,5 : 1, nötig sind 3 : 1). Dunkel ist er gut. | Im hellen Modus schwarzer statt grüner Rahmen. |
| 4 | **Zusätze doppelt:** Deckel, Stapelrand und Beschriftung stehen bei „Maße“ und noch einmal in „+ Bauschritt hinzufügen“, mit anderen Namen („Mit Deckel“ / „Deckel“, „Stapelbar (Stapelrand)“ / „Stapelrand“). Widerspricht der Regel aus Prompt 170. | Nur an einer Stelle zeigen, am besten bei „Maße“. |
| 5 | **Handy, kleine Knöpfe:** Vorgabe sind 44 px Höhe. Gemessen: „Einzelteil / Kasten“ 30, „Ändern“ 30, Teile-Liste 31, „In den Kasten legen“ 34, Knöpfe im Kasten 35, STL / 3MF 35, Zusätze und Bauschritte 36. | Alle auf mindestens 44 px. |

## Stört etwas

| Nr. | Was | Vorschlag |
|---|---|---|
| 6 | Schatten und Rand der Kästen laufen rechts an der unteren Leiste vorbei nach unten durch. | Leiste etwas breiter machen, damit sie den Schatten abdeckt. |
| 7 | Handy: Beim Scrollen schaut Inhalt hinter der Vorschau hervor, oben, an den runden Ecken und am rechten Rand. | Hintergrund hinter der Vorschau ganz abdecken. |
| 8 | Laptop, Wunsch: Das leere Chatfenster ist eine große leere Fläche. Öffnet man „Neu bauen“, wächst es mit und das Eingabefeld rutscht aus dem Bild. | Leer nur so hoch wie nötig, oder mit einer Begrüßung und Beispielen füllen. |
| 9 | Dunkel: Die Wände des Kastens in der 3D-Ansicht sind fast unsichtbar. | Kanten heller zeichnen. |
| 10 | Handy, untere Leiste: bis zu sechs Knöpfe, vier davon nur mit Symbol. „✕ Neu“ wirkt wie „Schließen“. | „Neu beginnen“ und „So geht’s“ woanders unterbringen, unten nur Rückgängig, Wiederholen, Zurück, Weiter. |
| 11 | Handy: sehr kleine Schrift (10 px) beim Umschalter „Einzelteil / Kasten“ und in der Filmauswahl. Dort abgeschnitten: „Modell ä…“, „Foto un…“. | Mindestens 12 px, Filmauswahl zum Wischen oder in zwei Reihen. |
| 12 | „Kein Drucker gewählt“ und daneben „Ändern“. Die Warnung verweist auf „Drucker“, der Bereich heißt aber „Laufende Prüfung“. | Knopf „Drucker wählen“, solange keiner gewählt ist. |
| 13 | Im Kasten liegen zwei Boxen, links steht weiter „Stückzahl 1“. | Im Kasten ausblenden oder klar als „nur dieses Teil“ benennen. |
| 14 | „Modell ändern“ ohne geladene Datei: „Weiter“ ist grün und führt in einen leeren Export. | „Weiter“ erst aktiv, wenn ein Modell geladen ist. |
| 15 | Handy, Film: viel leere Fläche über und unter dem Bild. | Bild und Text nach oben rücken, oder höheres Bild. |

## Feinschliff

| Nr. | Was | Vorschlag |
|---|---|---|
| 16 | Die Karte „Datenbank und meine Projekte“ hat als einzige kein Symbol. | Symbol ergänzen. |
| 17 | Hell: Beim aktiven Schritt verschmelzen schwarzer Knopf und schwarzer Schatten, er wirkt verformt. | Schatten weglassen oder grün. |
| 18 | Handy: Das Zeichen im Kopf stößt an den Knopf „Schritt 2 von 3 · Anpassen“. | Zeichen kleiner oder nach rechts. |
| 19 | Überschriften derselben Ebene sind mal 11 px („Eingaben“), mal 13 px („Deine Bauteile“, „Kasten“). Dazu neun verschiedene Eckenradien im CSS, im Design sind drei vorgesehen. | Eine Größe je Ebene, wenige Radien. |
| 20 | Köcher, Konsole, Leiste: Die Legende zeigt „Gegenstand“ mit schwarzem Punkt, gezeichnet ist er hellgrau, im Köcher kaum zu erkennen. Beim Fuß heißt dasselbe „Beispiel“. | Grauer Punkt und überall „Beispiel“. |
| 21 | Die Online-Suche schlägt englische Wörter vor („z. B. holder, box, hook“), die App ist sonst deutsch. | Sagen, warum: „am besten auf Englisch, z. B. …“. |
| 22 | Der graue Beispieltext in Eingabefeldern ist etwas zu blass (4,0 : 1 statt 4,5 : 1). | Den vorhandenen Grauton für Nebentext nehmen. |

## Bilder

Die Nummern in den Bildern gehören zu den Nummern in den Tabellen.

![Laptop, Anpassen](../prompt-log-bilder/199-laptop-anpassen.png)
![Laptop, Bauschritte](../prompt-log-bilder/199-laptop-bauschritte.png)
![Laptop, Wunsch](../prompt-log-bilder/199-laptop-wunsch.png)
![Handy](../prompt-log-bilder/199-handy.png)
![Dunkel, Kasten](../prompt-log-bilder/199-dunkel-kasten.png)

## Vorschlag für die Reihenfolge

1. **Ohne Gestaltungsfrage, kann direkt behoben werden:** 3, 5, 6, 7, 9, 12, 14, 16, 17, 20, 21, 22
2. **Mit Varianten zur Auswahl:** 1 und 2 zusammen (Kopf), 4 (Zusätze), 8 (Chatfenster), 10 (untere Leiste), 11 und 15 (Film am Handy), 13, 18, 19
