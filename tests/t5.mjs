import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const PG='PGTEST1234567890abcdefgh', BK='BKTEST1234567890abcdefgh', MAP='MAPTEST'
const sheets={
 [BK]:{Gebruikers:[['Gebruikersnaam','Rol','Status','E-mail'],['Jonas','q','actief','jonas@voorbeeld.be'],['Lotte','p','actief','lotte@voorbeeld.be'],['Ruben','p','actief','ruben@voorbeeld.be']]},
 [PG]:{Taken:[['Taak-ID','Activiteit-ID','Activiteit','Taak','Wie','Deadline','Klaar','Klaar op','Notitie','Door','Tijdstip','Verwijderd','Testmodus','Onderdeel','Bron','Klaar door','Voorstel'],
   ["t1",'','','Vaten bestellen','Jonas','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','',''],
   ["t2",'','','Zaal poetsen','Jonas, Lotte','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','Lotte',''],
   ["t3",'','','Affiche maken','Iedereen','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','',''],
   ["o1","A0",'Kerstcantus (19/12/2025)','Vaten bestellen','Ruben','2025-12-15','ja','','','Lotte','','','','','','',''],
   ["o2","A0",'Kerstcantus (19/12/2025)','Liedboekjes','Iedereen','','','','','Lotte','','','','','','','']],
  Activiteiten:[['Activiteit-ID','Agenda-ID','Datum','Titel','Plaats','Notitie','Door','Tijdstip','Verwijderd','Uur','Tot en met'],['A0','','2025-12-19','Kerstcantus','Zaal De Kroon','','Lotte','','','20:00',''],['A1','','2026-12-20','Kerstcantus','Zaal De Kroon','','Lotte','','','20:00','']],Onderdelen:[['Sleutel','Functie','Verantwoordelijke','Helpers','Praesidium','Actief'],['praeses','Praeses','Jonas','','K','ja'],['quaestor','Quaestor','Lotte','','K','ja']],Liederen:[['Lied-ID']]}}
const L=(t)=>t.replace(/^'|'$/g,'').replace(/''/g,"'")
function cellRef(a){const m=a.match(/^([A-Z]+)(\d+)$/);let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return [c-1,+m[2]-1]}
function parseRange(r){const i=r.lastIndexOf('!');return [L(r.slice(0,i)),r.slice(i+1)]}
const log=[]
const b=await chromium.launch(); const p=await b.newPage()
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())})
await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}))
await p.route(/googleapis\.com/,async r=>{const u=new URL(r.request().url()),m=r.request().method(),body=r.request().postData();const J=o=>r.fulfill({contentType:'application/json',body:JSON.stringify(o)})
 if(u.pathname.includes('userinfo'))return J({email:process.env.WIE||'jonas@voorbeeld.be'})
 if(u.pathname==='/drive/v3/files'&&u.searchParams.get('spaces')){const q=u.searchParams.get('q');return J({files:q.includes('pr2-config')?[{id:'CFG'}]:[]})}
 if(u.pathname==='/drive/v3/files/CFG')return J({v:1,kopie:{bron:'X',naam:'Testclub',gid:BK,pgid:PG,map:MAP}})
 if(u.pathname===`/drive/v3/files/${PG}`)return J({parents:[MAP],trashed:false})
 const mm=u.pathname.match(/\/v4\/spreadsheets\/([^/:]+)(.*)$/);const S=sheets[mm[1]],rest=decodeURIComponent(mm[2])
 if(rest===''&&m==='GET')return J({sheets:Object.keys(S).map(t=>({properties:{title:t}}))})
 if(rest===':batchUpdate'){const q=JSON.parse(body);q.requests.forEach(x=>{if(x.addSheet)S[x.addSheet.properties.title]=[]});log.push(['addSheet']);return J({replies:[]})}
 if(rest==='/values:batchGet')return J({valueRanges:u.searchParams.getAll('ranges').map(x=>({values:S[parseRange(x)[0]]}))})
 if(rest==='/values:batchUpdate'){const q=JSON.parse(body);log.push(['update',q.valueInputOption,q.data.map(d=>d.range+'='+JSON.stringify(d.values[0][0]))]);q.data.forEach(d=>{const [t,a]=parseRange(d.range);const [c,rr]=cellRef(a);const T=S[t];while(T.length<=rr)T.push([]);while(T[rr].length<=c)T[rr].push('');T[rr][c]=d.values[0][0]});return J({})}
 if(rest.startsWith('/values/')&&rest.endsWith(':append')){const [t]=parseRange(rest.slice(8,-7));const q=JSON.parse(body);S[t].push(q.values[0]);log.push(['append',t,q.values[0]]);return J({})}
 if(rest.startsWith('/values/')&&m==='PUT'){const [t]=parseRange(rest.slice(8));S[t][0]=JSON.parse(body).values[0];return J({})}
 if(rest.startsWith('/values/')){const [t]=parseRange(rest.slice(8));return J({values:S[t]||[]})}
 console.log('ONBEKEND',m,u.href);return r.fulfill({status:404,body:'{}'})})
await p.goto('http://localhost:4173/Praesidium-React/')
await p.evaluate(()=>sessionStorage.setItem('pr2:tok',JSON.stringify({token:'x',exp:Date.now()+3e6})))
await p.goto('http://localhost:4173/Praesidium-React/#/taken'); await p.reload()
await p.waitForTimeout(1800)
const T=()=>sheets[PG].Taken
const rij=(id)=>T().find(r=>String(r[0]).replace(/^'/,'')===id)
const A=()=>sheets[PG].Activiteiten
const arij=(id)=>A().find(r=>String(r[0]).replace(/^'/,'')===id)
if(!process.env.WIE){
await p.goto('http://localhost:4173/Praesidium-React/#/kalender'); await p.getByText('Kerstcantus').first().waitFor()
console.log('kalender:', (await p.locator('main').innerText()).replace(/\n+/g,' | ').slice(0,200))
await p.getByRole('link',{name:'Activiteit',exact:true}).first().click()
await p.getByLabel(/^Naam/).fill(''); await p.getByLabel('Datum',{exact:true}).fill('14/02/2027'); await p.getByLabel('Datum',{exact:true}).press('Enter'); await p.getByLabel(/Tot en met/).fill('10/02/2027'); await p.getByLabel(/Tot en met/).press('Enter')
await p.getByRole('button',{name:'Toevoegen'}).click()
console.log('fouten:', (await p.locator('form').innerText()).split('\n').filter(x=>/Geef|ligt|vóór|bereik|Kies/i.test(x)).join(' / '))
await p.getByLabel(/^Naam/).fill('Galabal'); await p.getByLabel(/Tot en met/).fill(''); await p.getByLabel(/Tot en met/).press('Enter'); await p.getByLabel(/^Uur/).fill('20:30'); await p.getByLabel(/^Uur/).press('Tab'); await p.getByLabel(/^Plaats/).fill('Feestzaal Ter Heide')
await p.getByRole('button',{name:'Toevoegen'}).click(); await p.waitForTimeout(1200)
console.log('nieuwe activiteit:', JSON.stringify(A()[A().length-1]), '| url', p.url().split('#')[1].slice(0,20))
await p.getByRole('link',{name:'Aanpassen'}).click(); await p.getByLabel(/^Plaats/).fill('Clublokaal'); await p.getByRole('button',{name:'Bewaren'}).click(); await p.waitForTimeout(1000)
console.log('na aanpassen plaats:', A()[A().length-1][4], '| tijdstip gezet:', !!A()[A().length-1][7])
await p.goto('http://localhost:4173/Praesidium-React/#/kalender/A1'); await p.waitForTimeout(500)
console.log('A1 voorstel:', await p.getByText(/had 2 taken/).innerText())
await p.getByRole('button',{name:'Overnemen'}).click(); await p.waitForTimeout(1500)
const nieuw=T().filter(r=>String(r[1]).replace(/^'/,'')==='A1'); console.log('overgenomen:', JSON.stringify(nieuw.map(r=>[r[3],r[4],r[5],r[6],r[15]])))
await p.screenshot({path:'/tmp/act.png',fullPage:true})
await p.getByRole('button',{name:'Ongedaan maken'}).click(); await p.waitForTimeout(1200)
console.log('na ongedaan:', JSON.stringify(T().filter(r=>String(r[1]).replace(/^'/,'')==='A1').map(r=>r[11])), '| voorstel terug:', await p.getByRole('button',{name:'Overnemen'}).count())
await p.goto('http://localhost:4173/Praesidium-React/#/kalender/A0'); await p.waitForTimeout(400)
await p.getByRole('button',{name:/Activiteit verwijderen/}).click(); await p.waitForTimeout(1200)
console.log('A0 weg:', arij('A0')[8], 'taken:', rij('o1')[11], rij('o2')[11], '|', (await p.getByRole('status').first().innerText()).replace(/\n/g,' '))
await p.getByRole('button',{name:'Ongedaan maken'}).click(); await p.waitForTimeout(1200)
console.log('A0 terug:', JSON.stringify(arij('A0')[8]), JSON.stringify(rij('o1')[11]), JSON.stringify(rij('o2')[11]))
} else {
await p.goto('http://localhost:4173/Praesidium-React/#/kalender/A1'); await p.waitForTimeout(1800)
console.log('Ruben op A1: aanpassen', await p.getByRole('link',{name:'Aanpassen'}).count(), 'verwijderen', await p.getByRole('button',{name:/Activiteit verwijderen/}).count(), 'taak toevoegen', await p.getByRole('link',{name:'Taak toevoegen'}).count())
}
await b.close()
