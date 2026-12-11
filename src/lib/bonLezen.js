// Leest winkel, datum, totaal en artikelen uit de tekst van een kasticket.
// Overgenomen uit de huidige app (parseBon), zodat het lezen precies hetzelfde werkt.
/* eslint-disable */
export const SHOPS=['Colruyt','Delhaize','Aldi','Lidl','Carrefour','Albert Heijn','Jumbo','Spar','OKay','Action','Makro','Hanos','Bidfood','Kruidvat','Brico','Hubo','Gamma','Ikea','Hema','Zeeman','Intermarché','Cora','Match','Prik & Tik','Drinks & Food','Mediamarkt','Coolblue','Bol.com','Decathlon','Blokker','Trafic','Dreamland','Standaard Boekhandel','Club','Fnac','Vanden Borre','Krëfel','Total','Shell','Q8','Esso','Lukoil','Proxy','Panos','Exki','McDonald','Quick','Burger King','Domino','Pizza Hut','Brasserie','Frituur','Bakkerij'];

export function parseBon(txt,itxt){
 const IL=itxt?String(itxt).split(/\r?\n/).map(s=>s.replace(/[|{}\[\]“”"]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean):null;
 const L=String(txt||'').split(/\r?\n/).map(s=>s.replace(/[|{}\[\]“”"]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
 const NUM=/(-?)\s?(\d{1,5})\s?[.,]\s?(\d{2})(?![\d%])/g;
 const nums=s=>{const o=[];let m;NUM.lastIndex=0;while((m=NUM.exec(s)))o.push(Math.round((+(m[2]+'.'+m[3]))*100)/100*(m[1]?-1:1));return o};
 const low=s=>s.toLowerCase();
 const BAD=/(sub\s?-?tota|btw|tva|vat|netto|excl|basis|wisselgeld|teruggave|terug\b|retour|gespaard|korting|leeggoed|goederen|food inc|aantal|items|artikelen|stuks|ticket ?nummer|kassa ?nr)/i;
 const PAYW=/(bancontact|maestro|visa|mastercard|payconiq|contant|cash|kaart|v ?pay|debit|totaal betaald|betaald)/i;
 // ---- totaal: kandidaten met score
 const cand=new Map(),add=(v,s)=>{if(!(v>0&&v<100000))return;const k=v.toFixed(2);cand.set(k,(cand.get(k)||0)+s)};
 L.forEach((l,i)=>{const ll=low(l);const n=nums(l);
  const nx=()=>{for(let j=i+1;j<Math.min(L.length,i+3);j++){const m=nums(L[j]);if(m.length)return m}return []};
  if(/te\s?betalen|a payer|à payer|to pay/i.test(ll)){(n.length?n:nx()).forEach((v,k,a)=>add(v,k===a.length-1?6:2))}
  else if(PAYW.test(ll)&&!/teruggave|wisselgeld/i.test(ll)){n.forEach((v,k,a)=>add(v,k===a.length-1?4:1))}
  else if(/\btota(a)?l\b|totale|\btotal\b/i.test(ll)&&!BAD.test(ll)){(n.length?n:nx()).forEach((v,k,a)=>add(v,k===a.length-1?4:1))}
  if(/€\s?\d/.test(l))n.forEach(v=>add(v,1))});
 const all={};L.forEach(l=>{if(!BAD.test(l))nums(l).forEach(v=>{if(v>0){const k=v.toFixed(2);all[k]=(all[k]||0)+1}})});
 for(const [k,c] of Object.entries(all))if(c>1&&cand.has(k))cand.set(k,cand.get(k)+c);
 let total=null,best=-1;for(const [k,s] of cand){const v=+k;if(s>best||(s===best&&v>total)){best=s;total=v}}
 if(total==null){let b=null;L.forEach(l=>{if(BAD.test(l))return;nums(l).forEach(v=>{if(v>0&&v<10000&&(b==null||v>b))b=v})});total=b}
 // ---- datum
 let date='';const dates=[],now=new Date(),ok=(y,mo,d)=>mo>=1&&mo<=12&&d>=1&&d<=31&&y>=2000&&new Date(y,mo-1,d)<=new Date(now.getTime()+864e5);
 for(const l of L){let m=l.match(/\b(20\d{2})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/),y,mo,d;
  if(m){y=+m[1];mo=+m[2];d=+m[3]}else{m=l.match(/\b(\d{1,2})\s?[-\/.]\s?(\d{1,2})\s?[-\/.]\s?(\d{4}|\d{2})\b/);if(m){d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=2000;else if(y<2000)y=2000+(y%100)}}
  if(m&&ok(y,mo,d)){const x=`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(!dates.includes(x))dates.push(x);if(!date)date=x}}
 // ---- winkel
 const T=low(L.join(' ')),norm=s=>low(s).replace(/[^a-z0-9]/g,'');let shop='';
 const shops=[],sh=x=>{x=String(x||'').replace(/[^\wÀ-ÿ&'. -]/g,'').trim().slice(0,60);if(x&&!shops.some(y=>low(y)===low(x)))shops.push(x)};
 const TN=norm(T);for(const s of SHOPS){if(TN.includes(norm(s))&&norm(s).length>=4){shop=s;break}}if(shop)sh(shop);
 {const co=L.find(l=>/\b(bv|bvba|nv|n\.v\.|srl|sprl|vzw|comm\.?v|cvba|gmbh|ltd|sa)\b\.?\s*$/i.test(l)&&/[a-z]{3}/i.test(l));if(co)sh(co.replace(/\b(bvba|bv|nv|n\.v\.|srl|sprl|vzw|comm\.?v|cvba|gmbh|ltd|sa)\b\.?\s*$/i,''));const w=T.match(/(?:www\.)([a-z0-9-]{3,})\.(?:be|nl|com|eu|fr)/);if(w)sh(w[1].replace(/-/g,' ').replace(/^./,c=>c.toUpperCase()))}
 if(!shop){const co=L.find(l=>/\b(bv|bvba|nv|n\.v\.|srl|sprl|vzw|comm\.?v|bvba|cvba|gmbh|ltd|sa)\b\.?\s*$/i.test(l)&&/[a-z]{3}/i.test(l));if(co)shop=co.replace(/\b(bvba|bv|nv|n\.v\.|srl|sprl|vzw|comm\.?v|cvba|gmbh|ltd|sa)\b\.?\s*$/i,'').trim()}
 if(!shop){const w=T.match(/(?:www\.)([a-z0-9-]{3,})\.(?:be|nl|com|eu|fr)/);if(w)shop=w[1].replace(/-/g,' ').replace(/^./,c=>c.toUpperCase())}
 if(!shop){const SKIP=/(algemene|voorwaarden|ticket|pro ?forma|tussenrekening|kasticket|kassa|welkom|bienvenue|datum|tel\.?|btw|tva|factuur|rekening|bedankt|merci|quality|instituut|prijzen|openingsuren)/i;
  for(const l of L.slice(0,8)){const a=(l.match(/[A-Za-zÀ-ÿ]/g)||[]).length;if(a>=3&&a/l.length>.6&&!SKIP.test(l)){shop=l;break}}}
 shop=shop.replace(/[^\wÀ-ÿ&'. -]/g,'').trim().slice(0,60);
 // ---- artikelen
 const items=[];
 (IL||L).forEach(l=>{if(/te\s?betalen|tota(a)?l|btw|netto|wisselgeld|teruggave|ticketnummer|openingsuren|ter info|\btel\b|\d{1,2}[.:]\d{2}\s?-\s?\d{1,2}[.:]\d{2}|\d{3}\s?\d{2}\s?\d{2}\s?\d{2}/i.test(l)||PAYW.test(l))return;
  const n=nums(l);if(!n.length)return;const v=n[n.length-1];if(!(Math.abs(v)<10000))return;
  let name=l.replace(/^[^A-Za-zÀ-ÿ]*/,'').replace(/^[A-Za-z]{1,2}\b\s+(?=[A-Z0-9]{3,6}\s*[\/|])/,'').replace(/^[A-Z0-9]{3,6}\s*[\/|]\s*/,'').replace(/^[A-Za-z]{1,2}\b\s+(?=\d)/,'').replace(/^\d+\s*[\/|]?\s*/,'');
  const cut=name.search(/[\s~+]-?\d{1,5}\s?[.,]\s?\d{2}(?![\d%])/);if(cut>0)name=name.slice(0,cut);
  name=name.replace(/^\d+\s?[xX*]\s?/,'').replace(/[^\wÀ-ÿ%&,.'\/ -]/g,'').replace(/\s+/g,' ').trim();
  const letters=(name.match(/[A-Za-zÀ-ÿ]/g)||[]).length;if(letters<3||letters/name.length<.45||!/[A-Za-zÀ-ÿ]{4,}/.test(name))return;
  if(total!=null&&Math.abs(v)===total&&/totaal|total/i.test(l))return;items.push({n:name.slice(0,60),v,l})});
 const amounts=[...cand.entries()].sort((a,b)=>b[1]-a[1]||b[0]-a[0]).map(x=>+x[0]);Object.keys(all).map(Number).sort((a,b)=>b-a).forEach(v=>{if(!amounts.includes(v))amounts.push(v)});
 if(shop)sh(shop);if(shop&&shops[0]!==shop){shops.splice(shops.indexOf(shop),1);shops.unshift(shop)}
 return{shop,date,total,items,amounts:amounts.slice(0,8),dates:dates.slice(0,4),shops:shops.slice(0,4)}}
