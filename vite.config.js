import { defineConfig } from 'vite'
import { execSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Elke build krijgt een versie: de code van de wijziging op GitHub en het tijdstip van bouwen.
// De app toont die bij Meer en vergelijkt ze met versie.json online, om te zien of er iets nieuwers is.
let code = (process.env.GITHUB_SHA || '').slice(0, 7)
if (!code) { try { code = execSync('git rev-parse --short HEAD').toString().trim() } catch { code = 'lokaal' } }
// nr = het volgnummer van de bouw op GitHub (1, 2, 3, ...): dat is het versienummer dat de app toont.
const VERSIE = { code, nr: Number(process.env.GITHUB_RUN_NUMBER) || 0, tijd: new Date().toISOString() }

const versieBestand = {
  name: 'versie-bestand',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'versie.json', source: JSON.stringify(VERSIE) }) },
}

// base = de naam van de GitHub-repository, zodat de app werkt op
// https://<gebruiker>.github.io/Praesidium-React/
export default defineConfig({
  base: '/Praesidium-React/',
  define: { __VERSIE__: JSON.stringify(VERSIE) },
  plugins: [react(), tailwindcss(), versieBestand],
})
