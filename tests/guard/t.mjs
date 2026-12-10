const { magSchrijven, sta, verbied } = await import(new URL('../../src/google/api.js', import.meta.url).href)
const ECHT='ECHTBOEK________________', TEST='TESTKOPIE_______________', MAP='TESTMAP_________________'
verbied([ECHT]); sta([TEST, MAP])
const S='https://sheets.googleapis.com/v4/spreadsheets/', D='https://www.googleapis.com/drive/v3/files'
const J=o=>JSON.stringify(o)
const cases=[
 ['lezen echt', S+ECHT+'/values/x', {}, true],
 ['cellen in testkopie', S+TEST+'/values:batchUpdate', {method:'POST',body:'{}'}, true],
 ['cellen in echte boekhouding', S+ECHT+'/values:batchUpdate', {method:'POST',body:'{}'}, false],
 ['rij toevoegen echt', S+ECHT+'/values/x:append', {method:'POST'}, false],
 ['instellingen echt', S+ECHT+':batchUpdate', {method:'POST'}, false],
 ['onbekend bestand', S+'ANDERBESTAND____________:batchUpdate', {method:'POST'}, false],
 ['echte toch op lijst gezet', (sta([ECHT]), S+ECHT+':batchUpdate'), {method:'POST'}, false],
 ['echt bestand naar prullenbak', D+'/'+ECHT, {method:'PATCH',body:J({trashed:true})}, false],
 ['echt bestand verwijderen', D+'/'+ECHT, {method:'DELETE'}, false],
 ['testmap naar prullenbak', D+'/'+MAP, {method:'PATCH',body:J({trashed:true})}, true],
 ['map maken in echte map', D, {method:'POST',body:J({name:'x',mimeType:'application/vnd.google-apps.folder',parents:[ECHT]})}, false],
 ['map maken in testmap', D, {method:'POST',body:J({name:'x',mimeType:'application/vnd.google-apps.folder',parents:[MAP]})}, true],
 ['nieuwe map bovenaan', D, {method:'POST',body:J({name:'x',mimeType:'application/vnd.google-apps.folder'})}, true],
 ['bestand (geen map) maken', D, {method:'POST',body:J({name:'x'})}, false],
 ['kopie in echte map', D+'/'+ECHT+'/copy', {method:'POST',body:J({parents:[ECHT]})}, false],
 ['kopie zonder map', D+'/'+ECHT+'/copy', {method:'POST',body:J({name:'x'})}, false],
 ['kopie in testmap', D+'/'+ECHT+'/copy', {method:'POST',body:J({parents:[MAP]})}, true],
 ['upload in echte map', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {method:'POST',body:'--b\r\n{"name":"foto.jpg","parents":["'+ECHT+'"]}'}, false],
 ['echt bestand overschrijven', 'https://www.googleapis.com/upload/drive/v3/files/'+ECHT+'?uploadType=media', {method:'PATCH',body:'x'}, false],
 ['clubs.json aanpassen', 'https://www.googleapis.com/upload/drive/v3/files/CLUBSJSON?uploadType=media', {method:'PATCH',body:'{}'}, false],
 ['eigen config maken', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {method:'POST',body:'--b\r\n{"name":"pr2-config.json","parents":["appDataFolder"]}\r\n'}, true],
 ['clubs.json opnieuw maken', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {method:'POST',body:'--b\r\n{"name":"clubs.json","parents":["appDataFolder"]}\r\n'}, false],
 ['agenda', 'https://www.googleapis.com/calendar/v3/calendars/x/events', {method:'POST'}, false],
 ['ander adres', 'https://voorbeeld.be/x', {method:'POST'}, false],
]
let ok=0; for(const [n,u,o,v] of cases){const r=magSchrijven(u,o);console.log(r===v?'OK  ':'FOUT',n.padEnd(32),r?'toegelaten':'geweigerd');if(r===v)ok++}
console.log(ok+'/'+cases.length)
