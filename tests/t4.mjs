import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const PG='PGTEST1234567890abcdefgh', BK='BKTEST1234567890abcdefgh', MAP='MAPTEST'
const sheets={
 [BK]:{Gebruikers:[['Gebruikersnaam','Rol','Status','E-mail'],['Jonas','q','actief','jonas@voorbeeld.be'],['Lotte','p','actief','lotte@voorbeeld.be'],['Ruben','p','actief','ruben@voorbeeld.be']]},
 [PG]:{Taken:[['Taak-ID','Activiteit-ID','Activiteit','Taak','Wie','Deadline','Klaar','Klaar op','Notitie','Door','Tijdstip','Verwijderd','Testmodus','Onderdeel','Bron','Klaar door','Voorstel'],
   ["t1",'','','Vaten bestellen','Jonas','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','',''],
   ["t2",'','','Zaal poetsen','Jonas, Lotte','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','Lotte',''],
   ["t3",'','','Affiche maken','Iedereen','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','','']],
  Activiteiten:[['Activiteit-ID','Datum','Titel','Uur','Plaats'],['A1','2026-12-20','Kerstcantus','20:00','Zaal De Kroon']],Onderdelen:[['Sleutel','Functie','Verantwoordelijke','Helpers','Praesidium','Actief'],['praeses','Praeses','Jonas','','K','ja'],['quaestor','Quaestor','Lotte','','K','ja']],Liederen:[['Lied-ID']]}}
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
if(!process.env.WIE){
await p.goto('http://localhost:4173/Praesidium-React/#/kalender/A1'); await p.getByText('Kerstcantus').first().waitFor()
await p.getByRole('link',{name:'Taak toevoegen'}).click()
console.log('standaard deadline:', await p.getByLabel('Klaar vóór').inputValue())
await p.getByRole('button',{name:'Bewaren'}).click()
console.log('lege titel ->', await p.getByText('Vul in wat er moet gebeuren.').first().innerText())
await p.getByRole('button',{name:'Drank kopen'}).click()
await p.getByRole('button',{name:'Ruben',exact:true}).click(); await p.getByRole('button',{name:'Lotte',exact:true}).click()
await p.getByRole('combobox',{name:/Voor welke functie/}).click(); await p.getByRole('option',{name:/Quaestor/}).click()
await p.getByLabel(/^Notitie/).fill('=bij de Colruyt')
await p.screenshot({path:'/tmp/form.png',fullPage:true})
await p.getByRole('button',{name:'Bewaren'}).click(); await p.waitForTimeout(1200)
const nw=T()[T().length-1]; console.log('nieuwe rij:', JSON.stringify(nw))
console.log('url:', p.url().split('#')[1])
// aanpassen van t2: Wie naar enkel Jonas -> Klaar door (Lotte) moet weg
await p.goto('http://localhost:4173/Praesidium-React/#/taken/t2'); await p.getByRole('link',{name:'Aanpassen'}).click()
await p.getByLabel('Wat moet er gebeuren?').fill('Zaal grondig poetsen'); await p.getByRole('button',{name:'Lotte',exact:true}).click()
await p.getByRole('button',{name:'Bewaren'}).click(); await p.waitForTimeout(1200)
console.log('t2 na aanpassen:', JSON.stringify(rij('t2').slice(3,6)), 'klaar door:', JSON.stringify(rij('t2')[15]), 'onderdeel:', JSON.stringify(rij('t2')[13]))
await p.getByRole('button',{name:'Taak verwijderen'}).click(); await p.waitForTimeout(900)
console.log('verwijderd:', rij('t2')[11], '| scherm:', (await p.getByRole('status').first().innerText()).replace(/\n/g,' '))
await p.screenshot({path:'/tmp/weg.png'})
await p.getByRole('button',{name:'Ongedaan maken'}).click(); await p.waitForTimeout(900)
console.log('terug:', JSON.stringify(rij('t2')[11]), '| titel zichtbaar:', await p.getByRole('heading',{name:'Zaal grondig poetsen'}).count())
} else {
await p.goto('http://localhost:4173/Praesidium-React/#/taken/t1'); await p.getByText('Vaten bestellen').first().waitFor()
console.log('Ruben ziet Aanpassen:', await p.getByRole('link',{name:'Aanpassen'}).count(), 'Verwijderen:', await p.getByRole('button',{name:'Taak verwijderen'}).count())
await p.goto('http://localhost:4173/Praesidium-React/#/taken/t1/aanpassen'); await p.waitForTimeout(500)
console.log('rechtstreeks:', (await p.locator('main').innerText()).replace(/\n/g,' ').slice(0,160))
await p.goto('http://localhost:4173/Praesidium-React/#/kalender/A1'); await p.waitForTimeout(400); await p.getByRole('link',{name:'Taak toevoegen'}).click(); await p.waitForTimeout(300)
console.log('Ruben ziet functieveld:', await p.getByRole('combobox',{name:/Voor welke functie/}).count())
}
await b.close()
