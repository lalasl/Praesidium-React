import { CLIENT_ID, SCOPE } from './config.js'

const KEY = 'pr2:tok'

function bewaard() {
  try {
    const t = JSON.parse(sessionStorage.getItem(KEY))
    if (t && t.exp > Date.now() + 60_000) return t.token
  } catch { /* niets */ }
  return null
}

let gisBelofte = null
function laadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (!gisBelofte) {
    gisBelofte = new Promise((ok, fout) => {
      const s = document.createElement('script')
      s.src = 'https://accounts.google.com/gsi/client'
      s.async = true
      s.onload = () => ok()
      s.onerror = () => { gisBelofte = null; fout(new Error('Google is niet bereikbaar. Controleer je internet.')) }
      document.head.appendChild(s)
    })
  }
  return gisBelofte
}

// Vraagt een toegangssleutel aan Google. Met stil=true zonder venster (lukt als je eerder toestemming gaf).
export async function haalToken({ stil = false, hint = '' } = {}) {
  const b = bewaard()
  if (b) return b
  await laadGis()
  return new Promise((ok, fout) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      ...(hint ? { login_hint: hint } : {}),
      callback: (r) => {
        if (r.error) return fout(new Error(r.error_description || r.error))
        try { sessionStorage.setItem(KEY, JSON.stringify({ token: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 })) } catch { /* privémodus */ }
        ok(r.access_token)
      },
      error_callback: (e) => fout(new Error(e?.type === 'popup_closed' ? 'Aanmelden afgebroken.' : 'Aanmelden lukte niet.')),
    })
    client.requestAccessToken({ prompt: stil ? '' : 'select_account' })
  })
}

export function afmelden() {
  const b = bewaard()
  try { sessionStorage.removeItem(KEY); localStorage.removeItem('pr2:hint') } catch { /* niets */ }
  if (b && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(b, () => {})
}

export const heeftToken = () => !!bewaard()
