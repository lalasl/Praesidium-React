// Dezelfde Google-koppeling als de huidige app. Deze waarden zijn openbaar (geen geheimen).
// Omdat beide apps dezelfde koppeling gebruiken, ziet deze app dezelfde clubs en spreadsheets.
export const CLIENT_ID = '965258565656-gslnafrvbhgd4qnlfr442v9dshvsq77k.apps.googleusercontent.com'

// Enkel niet-gevoelige rechten: bestanden die de app zelf opende, de eigen app-map en het eigen e-mailadres.
export const SCOPE = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
  'openid',
  'email',
].join(' ')
