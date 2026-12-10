import { API_KEY, APP_ID } from './config.js'
import { haalToken } from './auth.js'

// Het keuzevenster van Google Drive. Pas als je een map hier zelf aanduidt, mag de app
// er de naam en de plaats van zien. Schrijven blijft geweigerd (zie api.js).

let laden = null
function laadPicker() {
  if (window.google?.picker) return Promise.resolve()
  if (!laden) {
    laden = new Promise((ok, fout) => {
      const go = () => window.gapi.load('picker', { callback: ok, onerror: () => fout(new Error('Het keuzevenster van Google kon niet geladen worden.')) })
      if (window.gapi?.load) return go()
      const s = document.createElement('script')
      s.src = 'https://apis.google.com/js/api.js'
      s.onload = go
      s.onerror = () => { laden = null; fout(new Error('Google is niet bereikbaar. Controleer je internet.')) }
      document.head.appendChild(s)
    })
  }
  return laden
}

// Laat je één of meer mappen aanduiden. start: ID van een map om in te beginnen (mag leeg).
export async function kiesMappen({ start = '', titel = 'Duid de mappen aan' } = {}) {
  const token = await haalToken({ stil: true })
  await laadPicker()
  const P = window.google.picker
  const MAP = 'application/vnd.google-apps.folder'
  const zicht = (ouder) => {
    const v = new P.DocsView(P.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes(MAP)
    if (ouder) { try { v.setParent(ouder) } catch { /* niets */ } }
    return v
  }
  return new Promise((ok) => {
    const b = new P.PickerBuilder()
      .setAppId(APP_ID).setDeveloperKey(API_KEY).setOAuthToken(token)
      .setLocale('nl').setTitle(titel)
      .enableFeature(P.Feature.MULTISELECT_ENABLED)
    try { b.enableFeature(P.Feature.SUPPORT_DRIVES) } catch { /* niets */ }
    if (start) b.addView(zicht(start))
    b.addView(zicht('')).addView(new P.DocsView(P.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes(MAP).setOwnedByMe(false))
    b.setCallback((d) => {
      const a = d[P.Response.ACTION]
      if (a === P.Action.PICKED) ok((d[P.Response.DOCUMENTS] || []).map((x) => ({ id: x[P.Document.ID], naam: x[P.Document.NAME] })))
      else if (a === P.Action.CANCEL) ok([])
    }).build().setVisible(true)
  })
}
