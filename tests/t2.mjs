import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const PG='PGTEST1234567890abcdefgh', BK='BKTEST1234567890abcdefgh', MAP='MAPTEST'
const sheets={
 [BK]:{Gebruikers:[['Gebruikersnaam','Rol','Status','E-mail'],['Jonas','q','actief','jonas@voorbeeld.be'],['Lotte','p','actief','lotte@voorbeeld.be'],['Ruben','p','actief','ruben@voorbeeld.be']]},
 [PG]:{Taken:[['Taak-ID','Activiteit-ID','Activiteit','Taak','Wie','Deadline','Klaar','Klaar op','Notitie','Door','Tijdstip','Verwijderd','Testmodus','Onderdeel','Bron','Klaar door','Voorstel'],
   ["t1",'','','Vaten bestellen','Jonas','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','',''],
   ["t2",'','','Zaal poetsen','Jonas, Lotte','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','Lotte',''],
   ["t3",'','','Affiche maken','Iedereen','2026-12-20','','','','Lotte','2026-12-01T10:00:00.000Z','','','','','','']],
  Activiteiten:[['Activiteit-ID','Datum','Titel']],Onderdelen:[['Sleutel']],Liederen:[['Lied-ID']]}}
const L=(t)=>t.replace(/^'|'$/g,'').replace(/''/g,"'")
function cellRef(a){const m=a.match(/^([A-Z]+)(\d+)$/);let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return [c-1,+m[2]-1]}
function parseRange(r){const i=r.lastIndexOf('!');return [L(r.slice(0,i)),r.slice(i+1)]}
const log=[]
const b=await chromium.launch(); const p=await b.newPage()
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())})
await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}))
await p.route(/googleapis\.com/,async r=>{const u=new URL(r.request().url()),m=r.request().method(),body=r.request().postData();const J=o=>r.fulfill({contentType:'application/json',body:JSON.stringify(o)})
 if(u.pathname.includes('userinfo'))return J({email:'jonas@voorbeeld.be'})
 if(u.pathname==='/drive/v3/files'&&u.searchParams.get('spaces')){const q=u.searchParams.get('q');return J({files:q.includes('pr2-config')?[{id:'CFG'}]:[]})}
 if(u.pathname==='/drive/v3/files/CFG')return J({v:1,kopie:{bron:'X',naam:'Testclub',gid:BK,pgid:PG,map:MAP}})
 if(u.pathname===`/drive/v3/files/${PG}`)return J({parents:['ANDERE_MAP'],trashed:false})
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
await p.getByText('Zaal poetsen',{exact:true}).waitFor()
const T=()=>sheets[PG].Taken
await p.getByRole('checkbox',{name:'Vaten bestellen: afvinken'}).click(); await p.waitForTimeout(1200)
console.log('cel G2 na poging:', JSON.stringify(T()[1][6]), 'writes:', log.length)
console.log((await p.locator('[role=alert]').innerText()))
console.log('vinkje terug af:', await p.getByRole('checkbox',{name:'Vaten bestellen: afvinken'}).count())
await b.close()
