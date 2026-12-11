# Tests

Alle tests gebruiken verzonnen namen en een nagebootste Google (niets gaat naar het internet).

1. `npm run build` en daarna `npx vite preview --port 4173` (laat draaien).
2. Per test: `node tests/t.mjs` (enz.). Playwright staat globaal in `/opt/node22/lib/node_modules/playwright`.
3. Beveiliging: `bun tests/guard/t.mjs` moet `24/24` geven.

| Test | Wat |
|---|---|
| t.mjs | taken afvinken, opmerkingen |
| t2.mjs | schrijven buiten de testkopie wordt geweigerd |
| t4.mjs | taken toevoegen, aanpassen, verwijderen, rechten |
| t5.mjs | activiteiten, taken overnemen, rechten |
| t6.mjs | lijsten per functie, aanwezigheid schachten |
| t7.mjs | quaestor: boeken, storno, nieuw lid, schulden afbetalen |
| t8.mjs | quaestor: aanwezigheidslijsten, per dag (gebruikt nep.mjs) |
| t9.mjs | quaestor: schuldenlijst, lidpagina, herinneringen, gecontroleerd, gegevens |
| t10.mjs | quaestor: pot (inleg, aspiranten, uitgaven, afsluiten) |
| t7b.mjs | quaestor: geen testkopie, dan geen schrijven (start met `VREEMD=1`) |
| kopie2.mjs | testkopie maken in dezelfde mappenstructuur, origineel blijft ongewijzigd |
| q1.mjs | quaestor in de voorbeeldversie |
| t11.mjs | quaestor: bonnetjes indienen, inboeken, afwijzen, voor iedereen |
| t12.mjs | quaestor: kassa tellen en vergelijken met het kasboek |
| t13.mjs | quaestor: naar kas- en bankboek (herkennen, overnemen, ongedaan maken) |
| t14.mjs | quaestor: verslag (uit de app en uit kas- en bankboek, CSV) |
| t15.mjs | quaestor: boeking aanpassen en wijzigingen |
