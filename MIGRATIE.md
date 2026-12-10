# Overzetten van de huidige app (lalasl/Quaesor-App) naar deze versie

Elke functie van de huidige app, met waar ze in de nieuwe versie zit. Bewaard wordt altijd in
dezelfde tabbladen en kolommen als de huidige app (zie `src/data/modules.js` en `src/google/schrijven.js`).

Legende: **klaar**, **deels** (werkt, maar zonder een onderdeel van de huidige app), **volgt**.

## Algemeen

| Huidige app | Nieuwe versie | Stand |
|---|---|---|
| Menu: zijmenu met functies en hun onderdelen, gsm-balk met je eigen functie, Meer = hetzelfde menu | menu (`src/data/menu.js`, `src/components/Menu.jsx`) | klaar |
| Functiepagina: kaart met verantwoordelijke en rechten, tegels per groep, taken, over deze functie | Functie | klaar |
| Aanmelden met Google, club kiezen | Instellingen | klaar (met testkopie) |
| Start / Vandaag | Start | deels (je eigen functie staat erop; kasgrafiek is nog een voorbeeld) |
| Zoeken | Zoeken | deels (zoekt in activiteiten, taken, leden, liederen) |
| Meldingen, Wijzigingen (onderaan het menu) | menu | volgt |
| Account, accounts en helpers | Meer | volgt |
| Hulp vragen, hulpvragen | | volgt |
| Instellingen van de club | | volgt |
| Offline werken, installeren als app | | volgt (stap 4 van het stappenplan) |

## Praesidium

| Huidige app | Nieuwe versie | Stand |
|---|---|---|
| Kalender: lijst, activiteit toevoegen, aanpassen, verwijderen | Kalender | klaar |
| Kalender: maandweergave | Kalender | volgt |
| Google-agenda koppelen, "in mijn agenda zetten" | | volgt (aparte, veilige stap) |
| Inschrijvingen, prijs en max. plaatsen bij een activiteit | Ab-actis, Inschrijvingen | deels (lijst klaar; instellingen bij de activiteit volgen) |
| Taken: afvinken, opmerkingen, toevoegen, aanpassen, verwijderen, overnemen | Taken | klaar |
| Taakvoorstellen (een taak voorstellen aan de verantwoordelijke) | | volgt |
| Functies en hun pagina's | Functie | klaar |
| Praeses: te laat, komende activiteiten, praesidium, werkjaar, cantus voorzitten | Functie, Praeses | klaar (cantusprogramma zonder Google Doc) |
| Praeses: geld | | volgt (met de boekhouding) |
| Vice: schachten, opdrachten, aanwezigheid, doop en schachtenweek, shiften | Functie, Vice | klaar |
| Vice: examen | | volgt |
| Ab-actis: communicatie, inschrijvingen | Functie, Ab-actis | klaar |
| Ab-actis: vergaderingen en verslagen (Google Docs) | Functie, Ab-actis | deels (enkel bekijken) |
| Ab-actis: foto's | | volgt |
| Procantor: liederen, aangeleerd, overhoren, stand delen | Functie, Procantor | klaar |
| Relatio publicatis: sponsors, posts, werkopdrachten, shiften | Functie, RP | klaar |
| Sportpraeses: sport, inschrijvingen, uitslagen | Functie, Sport | klaar (ploegen indelen volgt) |
| Dominus morum: regels, straffen, schachten opvolgen | Functie, Dominus morum | klaar |
| Ledenlijst (met import) | Meer, Ledenlijst | deels (import uit een bestand volgt) |
| Functies instellen (wie, helpers, rechten) | | volgt |

## Quaestor (boekhouding)

Alles hieronder volgt. Het is het grootste en meest gevoelige deel, en wordt in kleine stappen overgezet.

| Huidige app | Stand |
|---|---|
| Boeken (deurverkoop, prijzen, betaalwijzen) | klaar: lid kiezen of nieuw lid, prijs volgens status, cash/Payconiq/overschrijving/later betalen, waarschuwing bij dubbel boeken, annuleren met tegenboeking (storno) en „Ongedaan maken” |
| Aanwezigheid (deurlijst) | volgt |
| Potten | volgt |
| Per dag, dagafsluiting | deels: boekingen per dag met totalen per betaalwijze en annuleren; dagafsluiting volgt |
| Leden en schulden, schuldenlijst, herinneringen | deels: schulden per persoon en betaling ontvangen (oudste schuld eerst); ledenbeheer en herinneringen volgen |
| Verslag | volgt |
| Bonnetjes en facturen (met foto's in Drive) | volgt |
| Wijzigingen | volgt |
| Kassa tellen, evenementkassa | volgt |
| Kas- en bankboek | volgt |
| Voorraad, verbruik tellen, artikels | volgt |
| Draaiboek, winkellijst | volgt |
