# Overzetten van de huidige app (lalasl/Quaesor-App) naar deze versie

Elke functie van de huidige app, met waar ze in de nieuwe versie zit. Bewaard wordt altijd in
dezelfde tabbladen en kolommen als de huidige app (zie `src/data/modules.js` en `src/google/schrijven.js`).

Legende: **klaar**, **deels** (werkt, maar zonder een onderdeel van de huidige app), **volgt**.

## Algemeen

| Huidige app | Nieuwe versie | Stand |
|---|---|---|
| Menu: zijmenu met functies en hun onderdelen, gsm-balk met je eigen functie, Meer = hetzelfde menu | menu (`src/data/menu.js`, `src/components/Menu.jsx`) | klaar |
| Functiepagina: kaart met verantwoordelijke en rechten, Wacht op jou, tegels per groep (2 kolommen), taken, over deze functie | Functie | klaar |
| Kop: clublogo, clubnaam met je functie eronder, zoeken | kop | klaar (bel volgt met Meldingen) |
| Aanmelden met Google, club kiezen | Instellingen | klaar (met testkopie) |
| Start / Vandaag | Start | klaar: volgende activiteit met voortgang van de taken, jouw taken (4 + Alle taken), kleine maandkalender, per eigen functie Wacht op jou en tegels. Volgt: Voor iedereen (bonnetje indienen, mijn rekening) voor wie geen functie heeft |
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

Het grootste en meest gevoelige deel; het wordt in blokken overgezet. Tests: t7.mjs (boeken), t8.mjs (aanwezigheid, per dag), t9.mjs (leden, schulden, herinneringen), t10.mjs (pot).

| Huidige app | Stand |
|---|---|
| Boeken (deurverkoop, prijzen, betaalwijzen) | klaar: lid kiezen of nieuw lid, prijs volgens status, cash/Payconiq/overschrijving/later betalen, waarschuwing bij dubbel boeken, annuleren met tegenboeking (storno) en „Ongedaan maken” |
| Aanwezigheid (deurlijst) | klaar: lijst per activiteit (datum, hoofd- en subcategorie), wie binnenkomt zoeken of als nieuwe naam toevoegen, wie al geboekt is staat er vanzelf op (met subcategorie tot 14 dagen ervoor of erna), cijfers (aanwezig, betaald, schuldenlijst, nog niet geboekt), boeken vanuit de lijst, van de lijst halen, notitie, lijst verwijderen met „Ongedaan maken”, lijst van vandaag bovenaan Boeken. Zelfde tabblad Aanwezigheid; de app voegt per wijziging een regel toe (laatste regel telt, zoals de huidige app leest) |
| Potten | klaar: nieuwe pot (naam, datum, categorie, inleg, sponsoring, gratis meedrinkers), lid legt in (met waarschuwing bij dubbel), aspirant of gast (gratis of bijdrage), uitgave (cash uit de pot, overschrijving, Payconiq, voorschot), cijfers, wat kost het de club, indienen (helper) of afsluiten (quaestor) met telling van de envelop, goedkeuren of terug openen, sponsoring, inleg, notitie, heropenen, verwijderen met „Ongedaan maken”, annuleren van een regel (quaestor). Volgt: regels kopiëren voor het kas- en bankboek, „Bereken een goede inleg” |
| Per dag, dagafsluiting | klaar: datum kiezen, cash, Payconiq, overschrijving, later te betalen, totaal ontvangen (om de kassa na te tellen), uitgaven uit de kas, per medewerker, alle boekingen met annuleren, nog niet geboekt met knop Boeken |
| Leden en schulden, schuldenlijst, herinneringen | klaar: totaal openstaand (oud-studenten en studenten apart), zoeken op clubnaam of echte naam (ook leden zonder schuld), filter per status, schuldlimiet (moet afbetalen, boven limiet), pagina per lid (nog te betalen, terug te krijgen, betaald dit werkjaar, wat er moet gebeuren), betaling ontvangen met verdeling over de oudste schulden, één schuld betalen, gecontroleerd aanvinken, herinneringen sturen één voor één (WhatsApp, sms, bellen, eerste herinnering of herhaling, ander bericht, contactgeschiedenis met gereageerd ja/nee en weghalen met „Ongedaan maken”), geschiedenis, betaalde schulden, gegevens (echte naam, status, gsm, geen contact), aanwezigheid. Volgt: schuld aanpassen of schrappen, clubnaam en rekeningnummer van een lid aanpassen, terugbetalen van voorschotten (met de bonnetjes), teksten en rekeningnummer van de herinneringen instellen |
| Verslag | klaar: periode kiezen, kerncijfers per kas- en bankboek (saldo begin, inkomsten, uitgaven, overboekingen, saldo einde) of, zonder boeken, geld via de app, resultaat met en zonder oude schulden, per activiteit en categorie (nog te ontvangen, aanwezig, kostprijs per persoon), openstaande schulden, aanwezigheid, PDF of afdrukken, CSV, samenvatting delen. Volgt: voorraad in het verslag (komt met de voorraad) |
| Bonnetjes en facturen | klaar: bonnetje indienen met foto (iedereen, ook onder Voor iedereen), tekstherkenning van winkel, datum en totaal met voorstellen (zelfde lezer als de huidige app), wie betaalde (ik, iemand anders, de club, nog niet betaald), categorie, foto in Bonnetjes-foto; quaestor: te verwerken, te betalen, terug te betalen, verwerkt, foto bekijken, inboeken als uitgave (clubgeld of voorschot), afwijzen met „Ongedaan maken”; Wacht op jou. Volgt: factuur als PDF, foto naar Google Drive, voorraad op het bonnetje, aanpassen, terugbetalen van voorschotten met verrekenen |
| Wijzigingen | klaar: boeking aanpassen op een eigen pagina (datum, lid of winkel, bedrag, omschrijving, categorie, betaalwijze) met „Ongedaan maken”, elke gewijzigde waarde als regel in het tabblad Wijzigingen, overzicht met filter per soort (enkel de quaestor). Volgt: wijzigingen aan leden en bonnetjes loggen |
| Kassa tellen en evenementkassa | deels: kassa tellen per briefje en munt (vertrekt van de vorige telling, +/− per soort, verschil), vergelijking met wat er hoort te zijn (saldo van het kasboek + cash in de app sinds de laatste regel), telling opslaan in Kassatellingen, opnieuw tellen met „Ongedaan maken”, vorige tellingen met verschil. Volgt: evenementkassa |
| Kas- en bankboek | deels: kas- en bankboek herkennen (tabblad met Kas of Bank, kolommen Datum, IN/UIT of Bedrag), betalingen uit de app die er nog niet in staan (zelfde herkenning als de huidige app: bedrag, datum, naam), aanvinken en overnemen onder de laatste regel met notitie met het ID, In kas-/bankboek aanvinken, „Ongedaan maken” (6 seconden), al overgenomen. Volgt: terugzetten na het schrijven, betaalwijze aanpassen via Details, teller in Wacht op jou |
| Voorraad, verbruik tellen, artikels | volgt |
| Draaiboek, winkellijst | volgt |
