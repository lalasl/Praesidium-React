// Het Astryx-thema van de app: het neutrale thema van Astryx, met de clubkleur en ons lettertype.
// Na een aanpassing: `npx astryx theme build src/themes/club/clubTheme.js` en daarna `npx astryx theme add club`.
import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const clubTheme = defineTheme({
  name: 'club',
  extends: neutralTheme,
  tokens: {
    // clubkleur voor de hoofdknoppen, selectie en focus (licht, donker)
    '--color-accent': ['#8b1e3f', '#e0789a'],
    '--color-on-accent': ['#ffffff', '#1b0710'],
    // ons eigen lettertype (Instrument Sans, SIL Open Font License, staat in public/)
    '--font-family-body': '"Instrument Sans", system-ui, sans-serif',
    '--font-family-heading': '"Instrument Sans", system-ui, sans-serif',
  },
  components: {
    // Aangeduide personen ("Wie doet het?") in de clubkleur, zoals in de rest van de app.
    'toggle-button': {
      'isPressed:true': { backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)' },
    },
  },
});
