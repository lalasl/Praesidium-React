import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const Z=s=>(s+'_'.repeat(24)).slice(0,24)
const id=Object.fromEntries(['CLUB','YEAR','PRAE','QUA','BOEK','ROOT','B','BP','F','FP','AB','VER','DOC'].map(k=>[k,Z('ECHT'+k)]))
const onzichtbaar=new Set((process.env.ONZ||'').split(',').filter(Boolean).map(k=>id[k]))
const files={
 [id.CLUB]:{name:'Clubmap',mimeType:'F',parents:[]},
 [id.YEAR]:{name:'2025-2026 (Pim)',mimeType:'F',parents:[id.CLUB]},
 [id.PRAE]:{name:'Praesidium Testclub 2025-2026',mimeType:'S',parents:[id.YEAR]},
 [id.QUA]:{name:'Quaestor (Lynx)',mimeType:'F',parents:[id.YEAR]},
 [id.BOEK]:{name:'Boekhouding 2025-2026',mimeType:'S',parents:[id.QUA]},
 [id.ROOT]:{name:'Bonnetjes/Facturen',mimeType:'F',parents:[id.QUA]},
 [id.B]:{name:'Bonnetjes',mimeType:'F',parents:[id.ROOT]},[id.BP]:{name:'Betaald',mimeType:'F',parents:[id.B]},
 [id.F]:{name:'Facturen',mimeType:'F',parents:[id.ROOT]},[id.FP]:{name:'Betaald',mimeType:'F',parents:[id.F]},
 [id.AB]:{name:'Ab-actis (Jan)',mimeType:'F',parents:[id.YEAR]},[id.VER]:{name:'vergaderingen',mimeType:'F',parents:[id.AB]},
}
for(const k in files){files[k].mimeType=files[k].mimeType==='F'?'application/vnd.google-apps.folder':'application/vnd.google-apps.spreadsheet'}
const inst={Naam:'Testclub',Kleur:'#123456',Praesidium:{gid:id.PRAE,name:'Praesidium Testclub 2025-2026',gcal:'echteagenda@group.calendar.google.com',gcalName:'Testclub activiteiten',cal:'',calName:''},Bestanden:{root:id.ROOT,name:'Bonnetjes/Facturen',b:id.B,bp:id.BP,f:id.F,fp:id.FP}}
const sheetData={
 [id.BOEK]:{tabs:{Gebruikers:[['Gebruikersnaam','Rol','Status','E-mail'],['Lynx','q','actief','lynx@voorbeeld.be'],['Pim','p','actief','pim@voorbeeld.be']]},meta:[{metadataKey:'quaestor-club',metadataValue:JSON.stringify(inst)}]},
 [id.PRAE]:{tabs:{Onderdelen:[['Sleutel','Functie','Verantwoordelijke','Helpers','Praesidium','Actief','Omschrijving','Map','Tijdstip','Verplicht','Verslagmap','Instellingen'],
   ['quaestor','Quaestor','Lynx','','K','ja','','https://drive.google.com/drive/folders/'+id.QUA,'','ja','',''],
   ['abactis','Ab-actis','Jan','','M','ja','','','','ja',id.VER,''],
   ['vice','Vice','Pim','','K','ja','','','','','','{"exdoc":"https://docs.google.com/document/d/'+id.DOC+'/edit"}']],Taken:[['Taak-ID','Taak','Wie']],Activiteiten:[['Activiteit-ID']]},meta:[]},
}
let n=0;const nieuwId=()=>Z('TEST'+(++n))
let cfg=null;const schrijf=[]
const b=await chromium.launch(); const p=await b.newPage()
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text())})
await p.route('https://accounts.google.com/**',r=>r.fulfill({body:''}))
await p.route(/googleapis\.com/,async r=>{const u=new URL(r.request().url()),m=r.request().method(),body=r.request().postData()||'';const J=(o,st=200)=>r.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)})
 if(m!=='GET')schrijf.push(m+' '+decodeURIComponent(u.pathname)+' '+body.slice(0,160))
 const P=decodeURIComponent(u.pathname)
 if(P==='/__pick'){(u.searchParams.get('ids')||'').split(',').forEach(i=>onzichtbaar.delete(i));return J({})}
 if(P.includes('userinfo'))return J({email:'lynx@voorbeeld.be'})
 if(P==='/drive/v3/files'&&m==='GET'){const q=u.searchParams.get('q');if(q.includes('clubs.json'))return J({files:[{id:'CLUBSJSON'}]});return J({files:cfg?[{id:'CFGFILE'}]:[]})}
 if(P==='/drive/v3/files/CLUBSJSON')return J({clubs:[{gid:id.BOEK,name:'Testclub',color:'#123456'}]})
 if(P==='/drive/v3/files/CFGFILE'&&m==='GET')return J(cfg)
 if(P==='/upload/drive/v3/files'&&m==='POST'){cfg=JSON.parse(body.split('\r\n\r\n')[2].split('\r\n--')[0]);return J({id:'CFGFILE'})}
 if(P==='/upload/drive/v3/files/CFGFILE'&&m==='PATCH'){cfg=JSON.parse(body);return J({})}
 if(P==='/drive/v3/files'&&m==='POST'){const o=JSON.parse(body),i=nieuwId();files[i]={name:o.name,mimeType:o.mimeType,parents:o.parents||['MIJNDRIVE']};return J({id:i,webViewLink:'https://drive/'+i})}
 let mm=P.match(/^\/drive\/v3\/files\/([^/]+)\/copy$/);if(mm){const o=JSON.parse(body),i=nieuwId();files[i]={name:o.name,mimeType:files[mm[1]].mimeType,parents:o.parents};sheetData[i]=JSON.parse(JSON.stringify(sheetData[mm[1]]));return J({id:i})}
 mm=P.match(/^\/drive\/v3\/files\/([^/]+)$/);if(mm){const f=files[mm[1]];if(!f||onzichtbaar.has(mm[1]))return J({error:{message:'File not found'}},404);if(m==='PATCH'){Object.assign(f,JSON.parse(body));return J({})}return J({id:mm[1],...f})}
 mm=P.match(/\/v4\/spreadsheets\/([^/:]+)(.*)$/);if(mm){const S=sheetData[mm[1]],rest=mm[2]
  if(rest===''&&m==='GET'){if(u.searchParams.get('fields').includes('developerMetadata'))return J({developerMetadata:S.meta});return J({sheets:Object.keys(S.tabs).map(t=>({properties:{title:t}}))})}
  if(rest===':batchUpdate'){JSON.parse(body).requests.forEach(q=>{if(q.updateDeveloperMetadata){const k=q.updateDeveloperMetadata.dataFilters[0].developerMetadataLookup.metadataKey;S.meta.find(x=>x.metadataKey===k).metadataValue=q.updateDeveloperMetadata.developerMetadata.metadataValue}});return J({})}
  if(rest==='/values:batchGet')return J({valueRanges:u.searchParams.getAll('ranges').map(x=>({values:S.tabs[x.slice(1,x.lastIndexOf("'"))]||[]}))})
  if(rest==='/values:batchUpdate'){JSON.parse(body).data.forEach(d=>{const t=d.range.slice(1,d.range.lastIndexOf("'")),a=d.range.slice(d.range.lastIndexOf('!')+1),c=a.charCodeAt(0)-65,rr=+a.slice(1)-1;S.tabs[t][rr][c]=d.values[0][0]});return J({})}
  if(rest.startsWith('/values/')){const x=rest.slice(8);return J({values:S.tabs[x.slice(1,x.lastIndexOf("'"))]||[]})}}
 console.log('ONBEKEND',m,u.href);return J({},404)})
await p.goto('http://localhost:4173/Praesidium-React/')
await p.evaluate(()=>sessionStorage.setItem('pr2:tok',JSON.stringify({token:'x',exp:Date.now()+3e6})))
await p.goto('http://localhost:4173/Praesidium-React/#/instellingen'); await p.reload()
const KIES=(process.env.KIES||'').split(',').filter(Boolean).map(k=>id[k])
await p.evaluate((kies)=>{window.google=window.google||{};window.google.picker={ViewId:{FOLDERS:'f'},Feature:{MULTISELECT_ENABLED:1,SUPPORT_DRIVES:2},Response:{ACTION:'a',DOCUMENTS:'d'},Action:{PICKED:'p',CANCEL:'c'},Document:{ID:'id',NAME:'n'},
 DocsView:class{setIncludeFolders(){return this}setSelectFolderEnabled(){return this}setMimeTypes(){return this}setParent(x){window.__start=x;return this}setOwnedByMe(){return this}},
 PickerBuilder:class{setAppId(){return this}setDeveloperKey(){return this}setOAuthToken(){return this}setLocale(){return this}setTitle(t){window.__titel=t;return this}enableFeature(){return this}addView(){return this}setCallback(c){this.c=c;return this}build(){const c=this.c;return {setVisible:async()=>{await fetch('https://www.googleapis.com/__pick?ids='+kies.join(','));c({a:'p',d:kies.map(i=>({id:i,n:'x'}))})}}}}}},KIES)
await p.getByRole('button',{name:'Testkopie maken'}).click()
if(process.env.KIES){await p.getByRole('heading',{name:'Nog één stap voor je testkopie'}).waitFor();console.log('STAP:',(await p.locator('section').first().innerText()).split('\n').slice(1,5).join(' | '));await p.screenshot({path:'/tmp/stap.png'});await p.getByRole('button',{name:'Mappen aanduiden'}).click();console.log('picker titel:',await p.evaluate(()=>window.__titel),'start bij jaar-ouder (Clubmap):',await p.evaluate(()=>window.__start)==="ECHTCLUB________________")}
await p.getByText('Zo staat je testkopie in Drive').waitFor({timeout:15000})
const txt=await p.locator('ul').first().innerText(); console.log(txt)
await p.screenshot({path:'/tmp/boom.png',fullPage:true})
const echteIds=new Set(Object.values(id))
const fout=schrijf.filter(s=>[...echteIds].some(e=>s.split(' ')[1].includes(e)||s.includes('"parents":["'+e)))
console.log('Schrijfacties:',schrijf.length,' naar echte bestanden:',fout.length, fout)
const nb=cfg.kopie.gid, np=cfg.kopie.pgid
const ni=JSON.parse(sheetData[nb].meta[0].metadataValue)
console.log('Praesidium in kopie ->', ni.Praesidium.gid===np, 'agenda:', JSON.stringify(ni.Praesidium.gcal), 'bonnetjesmappen echt?', Object.values(ni.Bestanden).some(v=>echteIds.has(v)), ni.Bestanden.name)
console.log('Onderdelen kopie:', JSON.stringify(sheetData[np].tabs.Onderdelen.slice(1).map(r=>[r[7],r[10],r[11]])))
console.log('origineel ongewijzigd:', JSON.parse(sheetData[id.BOEK].meta[0].metadataValue).Praesidium.gid===id.PRAE, sheetData[id.PRAE].tabs.Onderdelen[1][7].includes(id.QUA))
console.log('plaats kopieën:', files[nb].name,'in',files[files[nb].parents[0]].name,'|',files[np].name,'in',files[files[np].parents[0]].name)
// Probeer daarna vanuit de pagina naar een echt bestand te schrijven via afvinken? -> controle via een rechtstreekse aanval in de pagina:
await b.close()
