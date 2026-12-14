# Agenda – iPhone-app

Een weekagenda in dezelfde stijl als Taken en Maandlasten. Je ziet de hele week van maandag t/m zondag op één scherm, net als in Easy Calendar. Links staan maandag t/m donderdag, rechts vrijdag t/m zondag met wat meer ruimte. Elke soort afspraak heeft een eigen kleur.

Je afspraken staan alleen op je telefoon en gaan niet naar een server.

## Installeren (zelfde manier als Maandlasten)

### 1. De app laten bouwen op GitHub
1. Maak op github.com een **nieuwe repository**, bijvoorbeeld `agenda-app`. *Public* mag gewoon: je afspraken staan niet in de code. Bij *private* heb je per maand een beperkt aantal gratis bouwminuten, maar dat is ruim genoeg.
2. Upload **alle bestanden uit deze map**, ook de map `.github`. Dat gaat het makkelijkst met **GitHub Desktop**. Upload je via de website, controleer dan dat `.github/workflows` erin staat.
3. Ga naar **Actions** → **iPhone-app bouwen (.ipa)** → **Run workflow**.
4. Na ongeveer 5 tot 10 minuten staat onderaan de run een download **Agenda-ipa**. Pak die zip uit: daarin zit **Agenda.ipa**.

### 2. Installeren met Sideloadly
1. Sluit je iPhone aan, open **Sideloadly** en sleep **Agenda.ipa** erin.
2. Vul je **Apple ID** in en klik op **Start**.
3. Op je iPhone: **Instellingen → Algemeen → VPN en apparaatbeheer** → je Apple ID → **Vertrouw** (als dat nog nodig is).

De bundle-ID is `nl.eigen.agenda`. De app staat dus naast Taken en Maandlasten en overschrijft niets.

**Na 7 dagen** (gratis Apple ID) moet je de app opnieuw ondertekenen in Sideloadly, net als bij je andere apps. Je afspraken blijven bewaard.

## Zo gebruik je het

- **Week wisselen:** veeg naar links of rechts over de week, of tik op de pijltjes. Met **Vandaag** ga je terug naar deze week.
- **Afspraak maken:** tik op een dag of op de **+** bovenin.
- **Afspraak wijzigen:** tik op de afspraak. Bij een herhalende afspraak kies je of je alleen deze keer of alle keren aanpast.
- **Kopiëren naar een andere dag:** open de afspraak en tik onderaan op **Kopiëren naar andere dag**.
- **Meerdere dagen** (bijv. vakantie): zet **Hele dag** aan en vul **t/m** in.
- **Soorten en kleuren:** tik op het potloodje links in de kleurenbalk (of ga naar **Instellingen**). Daar wijzig je namen en kleuren, voeg je soorten toe, verwijder je ze of zet je ze in een andere volgorde. Er zijn 15 kleuren, pastel en donker door elkaar, en met **Eigen** kies je elke kleur die je wilt.
- **Filter:** tik bovenin op een soort om alleen die afspraken te zien. Tik nog eens om alles weer te zien.
- **Lijst:** alle afspraken van de komende drie maanden onder elkaar, met een zoekveld.
- **Backup:** maak af en toe een backup via **Instellingen → Backup maken** (bijvoorbeeld naar iCloud Drive).

## Later iets aanpassen
Pas de bestanden in `www/` aan en verhoog `APP_VERSION` bovenin `app.js`. GitHub bouwt dan automatisch een nieuwe versie.

## Mappen
- `www/`: de app zelf (HTML/JS).
- `ios/`: het iPhone-project (Capacitor).
- `.github/workflows/`: de bouwstappen voor de .ipa en (optioneel) voor GitHub Pages.
