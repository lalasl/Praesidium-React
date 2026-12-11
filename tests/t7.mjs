import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const PG='PGTEST1234567890abcdefgh', BK='BKTEST1234567890abcdefgh', MAP='MAPTEST'
const sheets={
 [BK]:{Gebruikers:[['Gebruikersnaam','Rol','Status','E-mail'],['Jonas','q','actief','jonas@voorbeeld.be'],['Lotte','p','actief','lotte@voorbeeld.be'],['Ruben','p','actief','ruben@voorbeeld.be']],
  Leden:[['Naam','Status','Telefoon','Herinnerd','ID (niet aanpassen)','Testmodus','Rekeningnummer','Echte naam'],['Bram','Schacht','','','m1','','',''],['Fien','Actief Student','','','m2','','',''],['Proef','Schacht','','','m9','Ja','','']],
  Prijzen:[['Hoofdcategorie','Subcategorie','Oud Student','Actief Student','Schacht'],['Cantus','',5,5,2],['Cantus','Kerstcantus',8,7,3]],
  Categorieën:[['Hoofdcategorie','Subcategorie','Uitleg'],['Cantus','Kerstcantus','iets'],['Cantus','Introcantus'],['Lidgeld','']],
  Boekingen:[['ID','Datum','Lid','Omschrijving','Hoofdcategorie','Subcategorie','Betaalwijze','Bedrag','Type','Verwijst naar','Ingevoerd door','Tijdstip','Rol','Voorgeschoten door','Gecontroleerd','Testmodus','In kas-/bankboek'],
   ["'s1",'01/11/2026','Fien','','Cantus','Introcantus','Schuldenlijst',5,'Boeking','','Lotte',"'2026-11-01T20:00:00.000Z",'Quaestor','','','',false],
   ["'s2",'02/11/2026','Fien','','Lidgeld','','Schuldenlijst',20,'Boeking','','Lotte',"'2026-11-02T20:00:00.000Z",'Quaestor','','','',false],
   ["'x1",'02/11/2026','Proef','','Cantus','','Cash',1,'Boeking','','Lotte',"'2026-11-02T20:00:00.000Z",'Quaestor','','','Ja',false]]},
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
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}})
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())})
await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}))
await p.route(/googleapis\.com/,async r=>{const u=new URL(r.request().url()),m=r.request().method(),body=r.request().postData();const J=o=>r.fulfill({contentType:'application/json',body:JSON.stringify(o)})
 if(u.pathname.includes('userinfo'))return J({email:process.env.WIE||'jonas@voorbeeld.be'})
 if(u.pathname==='/drive/v3/files'&&u.searchParams.get('spaces')){const q=u.searchParams.get('q');return J({files:q.includes('pr2-config')?[{id:'CFG'}]:[]})}
 if(u.pathname==='/drive/v3/files/CFG')return J({v:1,kopie:{bron:'X',naam:'Testclub',gid:BK,pgid:PG,map:MAP}})
 if(u.pathname===`/drive/v3/files/${BK}`)return J({parents:[process.env.VREEMD?'ANDERS':MAP],trashed:false})
 if(u.pathname===`/drive/v3/files/${PG}`)return J({parents:[MAP],trashed:false})
 const mm=u.pathname.match(/\/v4\/spreadsheets\/([^/:]+)(.*)$/);const S=sheets[mm[1]],rest=decodeURIComponent(mm[2])
 if(rest===''&&m==='GET')return J({sheets:Object.keys(S).map(t=>({properties:{title:t}}))})
 if(rest===':batchUpdate'){const q=JSON.parse(body);q.requests.forEach(x=>{if(x.addSheet)S[x.addSheet.properties.title]=[]});log.push(['addSheet']);return J({replies:[]})}
 if(rest==='/values:batchGet')return J({valueRanges:u.searchParams.getAll('ranges').map(x=>({values:S[parseRange(x)[0]]}))})
 if(rest==='/values:batchUpdate'){const q=JSON.parse(body);log.push(['update',q.valueInputOption,q.data.map(d=>d.range+'='+JSON.stringify(d.values[0][0]))]);q.data.forEach(d=>{const [t,a]=parseRange(d.range);const [c,rr]=cellRef(a);const T=S[t];while(T.length<=rr)T.push([]);while(T[rr].length<=c)T[rr].push('');T[rr][c]=d.values[0][0]});return J({})}
 if(rest.startsWith('/values/')&&rest.endsWith(':append')){const [t]=parseRange(rest.slice(8,-7));const q=JSON.parse(body);S[t].push(q.values[0]);log.push(['append',t,q.values[0]]);return J({})}
 if(rest.startsWith('/values/')&&m==='PUT'){const [t,a]=parseRange(rest.slice(8));const v=JSON.parse(body).values;const r0=+(a.match(/^[A-Z]+(\d+)/)||[0,1])[1]-1;log.push(['put',t,a,u.searchParams.get('valueInputOption'),v]);v.forEach((x,i)=>{S[t][r0+i]=x});return J({})}
 if(rest.startsWith('/values/')){const [t]=parseRange(rest.slice(8));return J({values:S[t]||[]})}
 console.log('ONBEKEND',m,u.href);return r.fulfill({status:404,body:'{}'})})
await p.goto('http://localhost:4173/Praesidium-React/')
await p.evaluate(()=>sessionStorage.setItem('pr2:tok',JSON.stringify({token:'x',exp:Date.now()+3e6})))
await p.goto('http://localhost:4173/Praesidium-React/#/functie/quaestor'); await p.reload()
await p.waitForTimeout(1800)
const T=()=>sheets[PG].Taken
const rij=(id)=>T().find(r=>String(r[0]).replace(/^'/,'')===id)
const tab=(t)=>sheets[PG][t]||[]
const kol=(t,r,k)=>{const h=tab(t)[0];return r[h.indexOf(k)]}

const B=()=>sheets[BK].Boekingen
const U='http://localhost:4173/Praesidium-React/'
console.log('tekst quaestor:', (await p.locator('main').innerText()).replace(/\n+/g,' | ').slice(0,300))
await p.goto(U+'#/functie/quaestor/bk'); await p.waitForTimeout(800)
await p.getByRole('button',{name:/^Lid/}).click(); await p.waitForTimeout(200)
console.log('leden in lijst:', await p.getByRole('option').allInnerTexts())
await p.getByRole('option',{name:/Bram/}).click(); await p.waitForTimeout(200)
await p.getByRole('combobox',{name:/Subcategorie/}).click(); await p.getByRole('option',{name:'Kerstcantus'}).click(); await p.waitForTimeout(200)
console.log('prijs:', await p.getByLabel('Bedrag in euro').inputValue())
await p.getByLabel(/^Omschrijving/).fill('=zonder formule')
await p.getByRole('button',{name:'Payconiq'}).click()
await p.getByRole('button',{name:'Boeken',exact:true}).click(); await p.waitForTimeout(1200)
const r=B()[B().length-1]
console.log('rij:', JSON.stringify(r))
console.log('put:', JSON.stringify(log.filter(x=>x[0]==='put').map(x=>[x[1],x[2],x[3]])))
await p.getByRole('button',{name:'Ongedaan maken'}).click(); await p.waitForTimeout(500)
console.log('direct na ongedaan, rijen:', B().length)
await p.waitForTimeout(6800)
const st=B()[B().length-1]
console.log('storno:', JSON.stringify(st))
// nieuw lid met later betalen
await p.getByRole('button',{name:'Nieuw lid'}).click()
await p.getByLabel('Naam van het nieuwe lid').fill('Wout')
await p.getByRole('combobox',{name:/^Status/}).click(); await p.getByRole('option',{name:'Actief Student'}).click()
await p.getByRole('button',{name:'Later betalen'}).click()
await p.getByRole('button',{name:'Boeken',exact:true}).click(); await p.waitForTimeout(1200)
console.log('leden:', JSON.stringify(sheets[BK].Leden.slice(-1)), 'boeking:', JSON.stringify(B()[B().length-1].slice(2,9)))
// schulden van Fien afbetalen: 7 euro, oudste eerst
await p.goto(U+'#/functie/quaestor/sd'); await p.waitForTimeout(600)
console.log('schulden:', (await p.locator('main').innerText()).replace(/\n+/g,' | '))
await p.getByRole('link',{name:/Fien/}).click(); await p.waitForTimeout(400); await p.getByRole('button',{name:'Betaling ontvangen'}).click()
await p.getByLabel('Bedrag in euro').fill('30'); await p.getByRole('button',{name:'Betaling opslaan'}).click(); await p.waitForTimeout(300)
console.log('te veel:', await p.getByText('meer dan wat openstaat').count())
await p.getByLabel('Bedrag in euro').fill('7'); await p.getByRole('button',{name:'Overschrijving'}).click(); await p.getByRole('button',{name:'Betaling opslaan'}).click(); await p.waitForTimeout(1200)
console.log('afbetalingen:', JSON.stringify(B().slice(-2).map(x=>[x[2],x[3],x[4],x[6],x[7],x[8],x[9]])))
console.log('nog:', await p.getByText(/Nog te betalen/).textContent())
// per dag: annuleren van de schuld met betalingen mag niet
await p.goto(U+'#/functie/quaestor/bd'); await p.waitForTimeout(500)
await p.getByRole('button',{name:'di 3 nov'}).count()
console.log('dagknoppen:', await p.getByRole('button',{name:/nov|dec/}).allInnerTexts())
console.log('fouten:', await p.getByText(/niet bewaard/).count())
// guard: de boekhouding is geen testkopie
await b.close()
