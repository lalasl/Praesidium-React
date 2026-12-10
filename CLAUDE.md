# Afspraken voor dit project

- Antwoord en schrijf teksten in het Nederlands (Vlaams).
- Niets mag geld kosten: enkel gratis diensten (GitHub Pages, Actions, Google API's binnen het gratis gebruik).
- Gebruik verzonnen namen in voorbeelden en testen.
- Club-specifieke scripts, formules of gegevens horen niet in deze repository; de app blijft algemeen bruikbaar voor andere clubs.
- Enkel niet-gevoelige Google-scopes; de agenda mag nooit openbaar staan.
- Bij het overnemen van de huidige app (lalasl/Quaesor-App) is die app het voorbeeld: neem schermen, volgorde, knoppen, teksten en werking over. Ontwerpfouten van de huidige app mag je verbeteren. Enkel voor nieuwe dingen die niet in de huidige app zitten: eerst een prototype of boomschema tonen.
- Pop-ups enkel als het echt nodig is; anders een eigen pagina of iets in de pagina zelf. "Ongedaan maken" in plaats van "Ben je zeker?".
- Bewaar in de browser altijd met het voorvoegsel `pr2:` (de oude app draait op hetzelfde adres).
- Geen middelpuntjes (·) als scheidingsteken; gebruik komma's of structuur.
- Deze app werkt enkel met een testkopie in de eigen Drive van de gebruiker (pr2-config.json in de app-map). De echte spreadsheets van de huidige app worden enkel gelezen om de kopie te maken en nooit aangepast; clubs.json van de huidige app wordt nooit gewijzigd.

<!-- ASTRYX:START -->
Astryx v0.7.22 · 178 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
