# Praesidium-React

Nieuwe versie van de Praesidium-app, gebouwd met React. Ze draait naast de huidige app
(lalasl/Quaesor-App) tot ze alles kan wat de huidige app kan.

- Adres: https://lalasl.github.io/Praesidium-React/
- Bij elke wijziging op `main` bouwt GitHub de app opnieuw en zet ze online (tabblad Actions).
- Alles is gratis: GitHub Pages en GitHub Actions voor een openbare repository.

## Stappenplan

1. Basis: menu, startscherm, taken, zoeken, kalender, met voorbeeldgegevens. **(klaar)**
2. Inloggen met Google, een testkopie maken en lezen. Schrijven naar de testkopie: taken afvinken en opmerkingen **(klaar)**, de rest volgt per scherm.
3. Schermen één voor één overzetten, per functie. **(bezig: taken en activiteiten klaar)**
4. Offline werken en installeren als app.
5. Overschakelen zodra alles werkt; de oude app blijft als reserve.

## Opbouw

- `src/components/ui.jsx`: bouwstenen (kaart, label, knop, lijstrij). Eén plek voor de stijl.
- `src/index.css`: kleuren en letters (ontwerptokens).
- `src/pages/`: één bestand per scherm.
- `src/data/`: gegevens en hulpjes voor datums.

Lettertype: Instrument Sans (SIL Open Font License, zie `public/OFL.txt`).
