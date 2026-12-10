import './index.css' // eerst: legt de volgorde van de CSS-lagen vast
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { StoreProvider } from './data/store.jsx'
import { Theme } from '@astryxdesign/core/theme'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import nlNL from '@astryxdesign/core/locales/nl-NL.generated.js'
import { themes, defaultThemeSlug } from './astryx-themes'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <InternationalizationProvider locale="nl-BE" messages={{ 'nl-BE': nlNL, nl: nlNL }}
      overrides={{ 'nl-BE': { '@astryx.field.optional': '(optioneel)', '@astryx.field.required': '(verplicht)' }, nl: { '@astryx.field.optional': '(optioneel)', '@astryx.field.required': '(verplicht)' } }}>
      <Theme theme={themes[defaultThemeSlug]} mode="light">
        <HashRouter>
          <StoreProvider>
            <App />
          </StoreProvider>
        </HashRouter>
      </Theme>
    </InternationalizationProvider>
  </StrictMode>
)
