{
/* ---------- Utilità ---------- */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`´]/g,"'");
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'x';
const cap=s=>{s=String(s||'').trim().replace(/\s+/g,' ');return s?s[0].toUpperCase()+s.slice(1):s};
const str=x=>typeof x==='string'&&x.trim()!=='null'?x.trim():'';
const fmt=n=>Math.round(n).toLocaleString('it-IT');
const ZX='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
const OCR='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const CATS=['Legumi','Proteine vegetali','Cereali e pasta','Verdura','Frutta','Alternative vegetali','Frutta secca e semi','Conserve e sughi','Condimenti e spezie','Colazione e snack','Bevande','Altro'];
const VLAB={si:'Vegano',no:'Non vegano',forse:'Da verificare',nd:'Senza verdetto'};
const VMIN={si:'sì',no:'no',forse:'?',nd:'–'};
const SRC={locale:'analisi degli ingredienti',off:'Open Food Facts',base:'elenco degli alimenti comuni'};
const LS={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};
/* impronte delle librerie esterne: se un file cambia, il browser si rifiuta di eseguirlo. Vanno aggiornate insieme alla versione */
const SRI={
  [ZX]:'sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB',
  [OCR]:'sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM',
  [PDFJS]:'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e',
  [PDFW]:'sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2',
};
const LOADS={};
const loadScript=src=>LOADS[src]??=new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.integrity=SRI[src];s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{delete LOADS[src];s.remove();ko(new Error('script'))};document.head.append(s)});

/* ---------- Riconoscimento ingredienti ---------- */
const SYN=[];for(const [k,d] of Object.entries(INGR))for(const s of d[2].split('|'))SYN.push([norm(s),k]);
SYN.sort((a,b)=>b[0].length-a[0].length);
function matchKey(name){const n=' '+norm(name).replace(/[^a-z0-9%' ]+/g,' ').replace(/\s+/g,' ')+' ';for(const [s,k] of SYN)if(n.includes(' '+s))return k;return null}
const CATKW=[['Frutta',/\b(mel[ae]|banan|aranc|mandarin|clementin|kiwi|per[ae]\b|uva|fragol|frutti di bosco|mirtill|ananas|limon|pompelm|frutta)/],['Colazione e snack',/\b(biscott|cracker|grissin|tarall|cereali|muesli|granola|fette biscottate|cioccolat|merendin|barrett|patatin|chips|marmellat|confettur|crema spalmabile|fiocchi d'avena|avena)/],['Bevande',/\b(succo|bibita|acqua|birra|vino|caffe|te |tisana|aranciata|cola|spremuta)/],['Verdura',/\b(verdur|ortagg|minestrone|carciof|asparag|finocch|ravanell|rape|barbabietol|germogli)/],['Condimenti e spezie',/\b(sale|zucchero|aceto|senape|ketchup|maionese|dado|brodo|spezi)/]];
function catFor(k,n){if(k)return INGR[k][1];const t=norm(n)+' ';
  if(VEG.test(parole(n))){
    if(/affettat|wurstel|salam|prosciutt|bresaol|mortadell|cotolett|nugget|polpett|salsicc|burger|macinat|straccett|bocconcin|spezzatin|ragu/.test(t))return 'Proteine vegetali';
    if(/formagg|yogurt|latte|panna|mozzarell|burro|bevanda|gelato/.test(t))return 'Alternative vegetali';
  }
  for(const [c,re] of CATKW)if(re.test(t))return c;return 'Altro'}

/* analisi testuale degli ingredienti */
const PQ_DI="cacao|karite|semi|grano|frumento|funghi|ceci|lupini|girasole|piselli";
const PQ_OPT="soia|avena|riso|mandorl[ae]|cocco|anacardi|nocciol[ae]|canapa|farro|kamut|miglio|quinoa|pistacchi[oa]?|arachidi";
const PLANTQ=`vegetal[ei]|vegan[oaie]?|veg|plant[- ]?based|(?:di |d')(?:${PQ_DI})|(?:di |d')?(?:${PQ_OPT})`;
const PLANT_RE=new RegExp(`\\b(latte|bevanda|drink|panna|yogurt|formaggio|formaggi|burro|crema|gelato|gelatina|maionese|ragu|burger|polpette|salsiccia|salsicce|wurstel|cotolett[ae]|bocconcini|affettat[oi]|macinato|straccetti|nuggets|carne|pesce|tonno|salmone|uova|uovo|pollo|mozzarella|ricotta|skyr|grassi|grasso|olio)\\s+(${PLANTQ})\\b`,'g');
const STRIP=[/\b(senza|privo di|priva di|non contiene|free from)\s+[a-z']+(\s+(e|o|ed)\s+[a-z']+){0,2}/g,/\balternativ[ae]\s+(vegetal[ei]|vegan[ae]?)\s+(a|al|allo|alla|ai|agli|alle)\s+[a-z']+/g,/\b(adatto|indicato|idoneo|ideale)\s+(a|ai|per)\s+(vegan[ia]?|vegetarian[ia]?)\b/g];
const TR_RAW=/(pu[oòó] contenere|contiene tracce|tracce di|prodotto in uno stabilimento|stabilimento che (utilizza|lavora|produce)|lavorato in uno stabilimento)[^.;\n]*/gi;
const TRACE_RE=/(puo contenere|contiene tracce|tracce di|tracce|prodotto in uno stabilimento|stabilimento che (utilizza|lavora|produce)|lavorato in uno stabilimento)[^.;\n]*/g;
const W=s=>new RegExp(`\\b(${s})\\b`,'g');
const NONR=[
 [W("latte|latte intero|latte scremato|latte parzialmente scremato|latte in polvere|latticello|siero di latte|siero del latte|siero|proteine del latte|proteine del siero|lattosio|lattoproteine|caseina|caseinati?|lattoalbumina|lattoglobulina|derivati del latte|solidi del latte|burro|burro chiarificato|ghee|grassi? del latte|panna|crema di latte|formaggio|formaggi|mozzarella|parmigiano|grana|pecorino|ricotta|mascarpone|provolone|emmental|gorgonzola|stracchino|scamorza|yogurt|kefir|skyr"),'Latte e derivati'],
 [W("uova|uovo|albume|albumi|tuorlo|tuorli|ovoalbumina|lisozima|e1105|lecitina d'uovo"),'Uova'],
 [W("miele|pappa reale|propoli"),'Prodotti delle api'],
 [W("cera d'api|e901"),"Cera d'api (E901)"],
 [W("gelatina|gelatina animale|e441|collagene|colla di pesce|ittiocolla"),'Gelatina o collagene'],
 [W("carne|carni|manzo|bovino|bovina|vitello|maiale|suino|suina|pollo|tacchino|agnello|cavallo|coniglio|anatra|prosciutto|speck|pancetta|salame|salsiccia|wurstel|mortadella|bresaola|strutto|lardo|sego|grassi? animal[ei]|brodo di carne|estratto di carne"),'Carne o grassi animali'],
 [W("pesce|pesci|tonno|salmone|acciughe|alici|merluzzo|sgombro|sardine|gamberi|gamberetti|crostacei|molluschi|cozze|vongole|lupini di mare|calamari|seppie|polpo|surimi|olio di pesce|estratto di pesce|salsa di pesce|colatura"),'Pesce o frutti di mare'],
 [W("cocciniglia|carminio|acido carminico|e120"),'Cocciniglia (E120)'],
 [W("gommalacca|e904|shellac"),'Gommalacca (E904)'],
 [W("lanolina|e913"),'Lanolina (E913)'],
 [W("caglio|presame"),'Caglio'],
 [W("e542|fosfato osseo"),'Fosfato osseo (E542)']
];
const MAYR=[
 [W("e47[0-5][ab]?|e472[a-f]|e570|mono ?e ?digliceridi|mono- e digliceridi|monodigliceridi|acido stearico"),'Emulsionanti E470–E475/E570: possono essere di origine animale'],
 [W("e631|e627|e635|inosinato|guanilato|ribonucleotidi"),'Esaltatori di sapidità E627/E631/E635: spesso da pesce o carne'],
 [W("vitamina d3|colecalciferolo"),'Vitamina D3: spesso ricavata dal grasso della lana (lanolina)'],
 [W("aromi naturali|aroma naturale"),'Aromi naturali: origine non dichiarata'],
 [W("l-?cisteina|e920"),'L-cisteina (E920)'],
 [W("e966|lattitolo|lactitolo"),'Lattitolo (E966): ricavato dal lattosio']
];
const pretty=w=>w.trim().replace(/^e(\d)/,'E$1');
function analyze(raw){
  let t=' '+norm(raw).replace(/\be[\s\-–]?(\d{3,4}[a-f]?)\b/g,'e$1')+' ';
  const traces=[];t=t.replace(TRACE_RE,m=>{traces.push(m.trim());return ' . '});
  for(const r of STRIP)t=t.replace(r,' ');
  t=t.replace(PLANT_RE,' ');
  const non=[],may=[];
  for(const [re,lab] of NONR){const m=t.match(re);if(m)non.push(`${lab}: ${[...new Set(m.map(pretty))].slice(0,4).join(', ')}`)}
  for(const [re,lab] of MAYR){if(re.test(t))may.push(lab);re.lastIndex=0}
  const raw2=(String(raw).match(TR_RAW)||[]).map(s=>cap(s.trim()));
  return {v:non.length?'no':may.length?'forse':null,non,may,traces:raw2.length?raw2:traces};
}
/* testo degli ingredienti con le parole animali (no) e dubbie (forse) evidenziate.
   Lavora su una copia normalizzata lunga uguale, così le posizioni corrispondono al testo originale. */
function mark(raw){
  let t='';const at=[],blank=m=>'.'+' '.repeat(m.length-1);
  for(let i=0;i<raw.length;i++)for(const c of norm(raw[i])){t+=c;at.push(i)}
  t=t.replace(/\be([\s\-–])(\d{3,4}[a-f]?)\b/g,'e$2$1').replace(TRACE_RE,blank);
  for(const r of STRIP)t=t.replace(r,blank);
  t=t.replace(PLANT_RE,blank);
  const hits=[];
  for(const [rules,v] of [[NONR,'no'],[MAYR,'forse']])for(const [re] of rules)for(const m of t.matchAll(re)){
    let a=at[m.index],b=at[m.index+m[0].length-1]+1;
    if(/^e\d/.test(m[0]))while(/[\da-f]/i.test(raw[b]||''))b++;
    hits.push([a,b,v]);
  }
  hits.sort((x,y)=>x[0]-y[0]||y[1]-x[1]);
  let out='',i=0;
  for(const [a,b,v] of hits){if(a<i)continue;out+=esc(raw.slice(i,a))+`<mark class="${v}">${esc(raw.slice(a,b))}</mark>`;i=b}
  return out+esc(raw.slice(i));
}
/* Nome di un prodotto (non una lista ingredienti): "affettato veg. salame" non è carne.
   "vegano" basta; "veg." e "vegetale" no, perché possono voler dire vegetariano: con uova o latte */
const parole=t=>norm(t).replace(/[^a-z0-9]+/g,' ').trim();
const VEGW='vegan[aeio]?|vegetal[ei]|vegetarian[aeio]|veget|veggie|veg|plant based',VEG=new RegExp(`\\b(${VEGW})\\b`);
function guessV(n,k){
  const t=parole(n);
  if(/\b(vegan[aeio]?|plant based)\b/.test(t)&&!/\b(non vegan|vegetarian)/.test(t))return 'si';
  if(VEG.test(t))return k&&INGR[k][3]==='s'?'si':'forse';
  const a=analyze(n);if(a.v==='no')return 'no';if(k&&INGR[k][3]==='s')return 'si';if(a.v==='forse'||k)return 'forse';return null}

/* ---------- Stato e salvataggio ---------- */
const S={pantry:new Map(),checks:new Map(),spesa:new Map(),review:[],neg:''};
const store={
  init(){for(const k of ['spesa','pantry','checks']){S[k].clear();for(const it of LS.get('dv:'+k)||[])if(it?.id)S[k].set(it.id,it)}draw('pantry');draw('checks')},
  put(kind,...items){for(const it of items)S[kind].set(it.id,it);this.save(kind)},
  del(kind,...ids){for(const id of ids)S[kind].delete(id);this.save(kind)},
  save(kind){draw(kind);LS.set('dv:'+kind,[...S[kind].values()])}
};
function draw(kind){if(kind==='checks')renderHistory();else if(kind==='spesa')renderSpesa();else{renderPantry();renderSpesa()}}

/* ---------- Open Food Facts ----------
   undefined = non raggiungibile, null o lista vuota = prodotto non trovato */
let busy=false; /* l'ultima richiesta è fallita per colpa del servizio, non della connessione */
async function offGet(url){
  for(let giro=0;;giro++){
    const c=new AbortController(),tm=setTimeout(()=>c.abort(),8000);busy=false;
    try{
      const r=await fetch(url,{signal:c.signal});
      if(r.ok)return await r.json();
      if(r.status===404)return null;
      busy=true;if(giro||r.status<500)return undefined;
    }catch(e){busy=e?.name==='AbortError';return undefined}
    finally{clearTimeout(tm)}
    await new Promise(r=>setTimeout(r,1500)); /* spesso è un sovraccarico di un attimo: un solo altro tentativo */
  }
}
const OFF_F='code,product_name,product_name_it,brands,ingredients_text_it,ingredients_text,ingredients_analysis_tags,labels_tags,allergens_tags,traces_tags,nutriscore_grade,nutrient_levels,nutriments,quantity';
async function offProduct(ean){const j=await offGet(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=${OFF_F}`);if(j===undefined)return undefined;return j?.status===1&&j.product?j.product:null}
/* ricerca per nome: il servizio dedicato di Open Food Facts. /cgi/search.pl non va usato: agli anonimi risponde 503.
   La query è in sintassi Lucene, quindi dal testo passano solo lettere, numeri e apostrofi, in minuscolo (AND, OR, NOT) */
const senzaLingua=t=>String(t).replace(/^\w\w:/,'');
async function offCerca(q,quanti){
  const j=await offGet(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q+' countries:"en:italy"')}&langs=it&page_size=${quanti}&fields=code,product_name,product_name_it,brands,labels,allergens,ingredients_text,ingredients_text_it,ingredients_analysis_tags,nutriscore_grade,nutrient_levels,nutriments,quantity`);
  if(j===undefined)return undefined;
  return (Array.isArray(j?.hits)?j.hits:[]).filter(p=>/^\d+$/.test(p.code)&&(p.product_name_it||p.product_name))
    .map(p=>({...p,brands:cap(senzaLingua([].concat(p.brands||'')[0])),labels_tags:p.labels,allergens_tags:p.allergens}));
}
async function offSearch(q){
  q=q.toLowerCase().replace(/[^\p{L}\p{N}']+/gu,' ').trim();if(!q)return [];
  /* "affettato vegano": la parola può mancare dal nome del prodotto, vale anche l'etichetta */
  const senza=q.replace(new RegExp(`\\b(${VEGW})\\b`,'g'),' ').trim();
  return offCerca(senza&&senza!==q?senza+' (veg* OR labels:"en:vegan" OR labels:"en:vegetarian")':q,10);
}
const TRACCE={nuts:'frutta a guscio',milk:'latte',eggs:'uova',soybeans:'soia',gluten:'glutine',peanuts:'arachidi','sesame-seeds':'sesamo',celery:'sedano',mustard:'senape',fish:'pesce',crustaceans:'crostacei',molluscs:'molluschi',lupin:'lupini','sulphur-dioxide-and-sulphites':'solfiti'};
/* ---------- Nutri-Score ----------
   Sul prodotto: ns = lettera, nl = livelli dei nutrienti. In dispensa: ns = {g: lettera, da: 'p' prodotto | 'u' scelta a mano, t: quale prodotto} */
const LETTERA=/^[a-e]$/;
const NUTR={fat:'Grassi','saturated-fat':'Grassi saturi',sugars:'Zuccheri',salt:'Sale'},LIV={low:'pochi',moderate:'medi',high:'molti'};
const livelli=o=>Object.keys(NUTR).filter(k=>Object.hasOwn(LIV,o?.[k]??'')).map(k=>`${NUTR[k]}: ${k==='salt'?{low:'poco',moderate:'medio',high:'molto'}[o[k]]:LIV[o[k]]}`);
const NSNOTA='Il Nutri-Score confronta prodotti dello stesso tipo: A è il migliore, E il peggiore. Non dice se un prodotto è vegano.';
/* stima per gli alimenti semplici, solo se il nome non contiene altro: "riso basmati" sì, "riso soffiato" no */
const COMUNI=new Set('bio biologico biologica biologici biologiche naturale naturali italiano italiana italiani italiane lessati lessate cotti cotte vapore secchi secche scatola barattolo'.split(' '));
function stima(n,k){
  if(!k||!NUTRI[k])return null;const base=parole(INGR[k][0]+' '+INGR[k][2]).split(' ');
  return chiavi(n,'').every(w=>COMUNI.has(w)||base.some(b=>radice(b)===radice(w)||(b.length>4&&w.startsWith(b))))?{g:NUTRI[k][0],da:'s',t:`${NUTRI[k][1]}% dei prodotti simili`}:null;
}
const punteggio=it=>LETTERA.test(it.ns?.g)?it.ns:stima(it.n,it.k);
const bollo=(p,neutro)=>`<span class="ns${p.da==='s'?' stima':''}${neutro?' neutro':''}" data-g="${esc(p.g)}" role="img" aria-label="Nutri-Score ${p.da==='s'?'stimato ':''}${esc(p.g.toUpperCase())}">${esc(p.g.toUpperCase())}</span>`;
const nsDi=r=>LETTERA.test(r.ns)?{g:r.ns,da:'p',t:[r.name,r.brand].filter(Boolean).join(' · ')}:null;
/* ---------- Valori nutrizionali, sempre per 100 g o 100 ml ----------
   v = [kcal, grassi, saturi, carboidrati, zuccheri, fibre, proteine, sale], null dove manca il dato.
   Sul prodotto: nu = {v, u: 'ml' per i liquidi}. In dispensa anche t: quale prodotto, e sim se è solo un prodotto simile */
const NK=['energy-kcal_100g','fat_100g','saturated-fat_100g','carbohydrates_100g','sugars_100g','fiber_100g','proteins_100g','salt_100g'];
const VOCI=['Calorie','Grassi','di cui saturi','Carboidrati','di cui zuccheri','Fibre','Proteine','Sale'];
const valide=v=>Array.isArray(v)&&v.length===8&&v.every((x,i)=>i&&x===null||(typeof x==='number'&&x>=0&&x<=(i?100:905)));
function nutrienti(o,quantita){
  if(!o||typeof o!=='object')return null;
  const num=x=>x===undefined||x===null||x===''||!isFinite(x)?null:Math.round(x*100)/100,v=NK.map(k=>num(o[k]));
  if(v[0]===null&&num(o.energy_100g)!==null)v[0]=Math.round(o.energy_100g/4.184);
  if(!valide(v))return null;
  /* i dati li scrivono gli utenti: se le calorie non tornano con il resto (per esempio kJ al posto di kcal) non si usano */
  if(v[1]!==null&&v[3]!==null&&v[6]!==null){const c=9*v[1]+4*v[3]+4*v[6];if(v[0]>1.6*c+100||v[0]<.5*c-30||v[1]+v[3]+v[6]>105)return null}
  return {v,u:/\d\s*(ml|cl|dl|lt?)\b/i.test(quantita||'')?'ml':'g'};
}
/* valori medi degli alimenti semplici: valgono solo se nel nome non c'è altro ("riso basmati" sì, "riso soffiato" no) */
const MEDI=VALORI.flatMap(([n,s,q,...v])=>s.split('|').map(x=>({s:parole(x),n,v,ok:parole(n+' '+s.replaceAll('|',' ')+' '+q).split(' ')}))).sort((a,b)=>b.s.length-a.s.length);
const LIBERE=new Set('bio biologico biologica biologici biologiche naturale naturali italiano italiana italiani italiane'.split(' '));
function medi(nome){
  const t=` ${parole(nome)} `,m=MEDI.find(x=>t.includes(' '+x.s));if(!m)return null;
  return t.trim().split(' ').every(w=>w.length<3||/\d/.test(w)||VUOTE.has(w)||LIBERE.has(w)||m.ok.some(b=>w===b||(b.length>4&&w.startsWith(b)&&/^h?[aeio]{0,2}$/.test(w.slice(b.length)))))?{v:m.v,u:'g',t:m.n,medi:true}:null;
}
const valoriDi=it=>valide(it.nu?.v)?it.nu:medi(it.n);
const nuDi=r=>valide(r.nu?.v)?{v:r.nu.v,u:r.nu.u,t:[r.name,r.brand].filter(Boolean).join(' · ')}:null;
const grammi=(x,i)=>x.toLocaleString('it-IT',{maximumFractionDigits:i===7?2:1})+' g';
const kcal=n=>`${n.medi||n.sim?'circa ':''}${fmt(n.v[0])} kcal/100 ${n.u==='ml'?'ml':'g'}`;
const tabella=n=>`<table class="valori"><caption>Per 100 ${n.u==='ml'?'ml':'g'}</caption>${n.v.map((x,i)=>x===null?'':`<tr${i===2||i===4?' class="di"':''}><th scope="row">${VOCI[i]}</th><td>${i?grammi(x,i):fmt(x)+' kcal'}</td></tr>`).join('')}</table>`;
const fonteNu=n=>n.medi?`Valori medi di «${n.t}». Sulla confezione possono essere diversi.`:n.sim?`Da un prodotto simile: «${n.t}», su Open Food Facts. Il tuo può essere diverso.`:`Da «${n.t}», su Open Food Facts.`;
function fromOFF(p,ean){
  const name=str(p.product_name_it)||str(p.product_name)||'Prodotto '+ean;
  /* analyze conosce solo l'italiano: su un testo in un'altra lingua il suo silenzio non vale come "vegano" */
  const pulito=t=>str(t).replace(/_/g,''),it=pulito(p.ingredients_text_it),ingr=it||pulito(p.ingredients_text); /* _latte_ = allergene segnato da OFF */
  const tags=p.ingredients_analysis_tags||[],labels=p.labels_tags||[],all=p.allergens_tags||[];
  const a=ingr?analyze(ingr):{v:null,non:[],may:[],traces:[]};
  const AL={'en:milk':'Allergene dichiarato: latte','en:eggs':'Allergene dichiarato: uova','en:fish':'Allergene dichiarato: pesce','en:crustaceans':'Allergene dichiarato: crostacei','en:molluscs':'Allergene dichiarato: molluschi'};
  const alr=all.map(t=>AL[t]).filter(Boolean);
  const vegLabel=labels.some(l=>/vegan/.test(l)&&!/non-vegan/.test(l));
  let v,reasons;
  if(a.v==='no')v='no',reasons=[...a.non,...alr];
  /* dichiarato vegano ma con un allergene animale: di solito è una traccia segnata male. Lo si dice comunque */
  else if(alr.length&&vegLabel&&!tags.includes('en:non-vegan')){
    v=it?'si':'forse';reasons=['Sulla confezione è dichiarato vegano'+(it?' e non ha ingredienti di origine animale.':'.'),`Open Food Facts riporta però ${alr.length===1?'un allergene':'allergeni'} di origine animale (${alr.map(x=>x.split(': ')[1]).join(', ')}): in caso di allergia controlla l'etichetta.`];
  }
  else if(alr.length)v='no',reasons=alr;
  else if(tags.includes('en:non-vegan')){v='no';reasons=['Per Open Food Facts non è vegano.']}
  else if(vegLabel){v='si';reasons=['Sulla confezione è dichiarato vegano.']}
  else if(tags.includes('en:vegan')&&!a.may.length){v='si';reasons=['Nessun ingrediente di origine animale.']}
  else if(a.may.length||tags.includes('en:maybe-vegan')){v='forse';reasons=a.may.length?a.may:['Alcuni ingredienti potrebbero essere di origine animale.']}
  else if(it){v='si';reasons=['Nessun ingrediente di origine animale riconosciuto.']}
  else if(ingr){v='forse';reasons=['Gli ingredienti non sono in italiano, quindi il controllo non è possibile: guarda la confezione.']}
  else{v='nd';reasons=['Su Open Food Facts mancano gli ingredienti di questo prodotto.']}
  const tr=(p.traces_tags||[]).map(t=>{t=t.replace(/^\w+:/,'');return TRACCE[t]||t.replace(/-/g,' ')}).join(', ');
  return {v,name,brand:str(p.brands).split(',')[0]||'',ean,reasons,traces:tr?`Può contenere tracce di ${tr}.`:a.traces.join(' '),ingr:ingr.slice(0,1500),src:'off',q:ean,t:Date.now(),ns:LETTERA.test(p.nutriscore_grade)?p.nutriscore_grade:'',nl:livelli(p.nutrient_levels),nu:nutrienti(p.nutriments,str(p.quantity))};
}

/* ---------- Foto: ridimensiona e leggi il codice a barre ---------- */
async function apriFoto(file){
  try{return await createImageBitmap(file)}catch{return new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=ko;const u=im.src=URL.createObjectURL(file);im.addEventListener('load',()=>URL.revokeObjectURL(u));im.addEventListener('error',()=>URL.revokeObjectURL(u))})}
}
async function prepImage(file,max=1600){
  const src=await apriFoto(file);
  const w0=src.width||src.naturalWidth,h0=src.height||src.naturalHeight,s=Math.min(1,max/Math.max(w0,h0));
  const c=document.createElement('canvas');c.width=Math.round(w0*s);c.height=Math.round(h0*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);
  return c;
}
function lumi(cv,w,rot){
  const s=Math.min(1,w/cv.width),W0=Math.round(cv.width*s),H0=Math.round(cv.height*s);
  const c=document.createElement('canvas');c.width=rot?H0:W0;c.height=rot?W0:H0;const g=c.getContext('2d',{willReadFrequently:true});
  if(rot){g.translate(c.width,0);g.rotate(Math.PI/2)}g.drawImage(cv,0,0,W0,H0);
  const d=g.getImageData(0,0,c.width,c.height).data,l=new Uint8ClampedArray(c.width*c.height);
  for(let i=0,j=0;i<d.length;i+=4,j++)l[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;
  return {l,w:c.width,h:c.height};
}
const EANF=['ean_13','ean_8','upc_a','upc_e'];
async function nativeReader(){try{const f=await BarcodeDetector.getSupportedFormats();return f.includes('ean_13')?new BarcodeDetector({formats:EANF.filter(x=>f.includes(x))}):null}catch{return null}}
async function zxReader(){
  await loadScript(ZX);const Z=window.ZXing,hints=new Map(),rd=new Z.MultiFormatReader();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);hints.set(Z.DecodeHintType.TRY_HARDER,true);rd.setHints(hints);
  return (cv,w,rot)=>{const {l,w:ww,h}=lumi(cv,w,rot);try{return rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(l,ww,h)))).getText()}catch{return null}};
}
async function decodeBarcode(cv){
  const nat=await nativeReader();if(nat){try{const r=await nat.detect(cv);if(r[0]?.rawValue)return r[0].rawValue}catch{}}
  let read;try{read=await zxReader()}catch{return null}
  for(const [w,rot] of [[1200,0],[800,0],[1200,1],[1600,0]]){const c=read(cv,w,rot);if(c)return c;await new Promise(r=>setTimeout(r,0))}
  return null;
}
/* cifra di controllo: scarta le letture sbagliate */
function okEAN(c){if(!/^(\d{8}|\d{12,14})$/.test(c))return false;const d=[...c].map(Number),k=d.pop();return (10-d.reverse().reduce((s,x,i)=>s+x*(i%2?1:3),0)%10)%10===k}

/* ---------- Fotocamera dal vivo ---------- */
const scan={
  el:$('#scan'),video:$('#scanv'),stream:null,run:0,
  msg(t){$('#scanmsg').textContent=t},
  dove:'', /* 'casa' = il prodotto letto va in dispensa, altrimenti si mostra il verdetto */
  async open(dove=''){
    this.dove=dove;
    if(!navigator.mediaDevices?.getUserMedia||!this.el.showModal){$('#f-bar').click();return}
    const id=++this.run,alive=()=>id===this.run&&this.el.open;
    this.el.showModal();this.el.classList.remove('live');$('#b-torch').hidden=true;this.msg('Apertura della fotocamera…');
    let st;
    try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})}
    catch(e){if(alive())this.msg(e?.name==='NotAllowedError'?'Manca il permesso di usare la fotocamera. Attivalo dalle impostazioni del browser, oppure usa una foto.':'La fotocamera non si apre. Prova con una foto.');return}
    if(!alive()){st.getTracks().forEach(t=>t.stop());return}
    this.stream=st;this.video.srcObject=st;try{await this.video.play()}catch{}
    const track=st.getVideoTracks()[0];
    if(track.getCapabilities?.().torch){const b=$('#b-torch');b.hidden=false;b.setAttribute('aria-pressed','false');b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';track.applyConstraints({advanced:[{torch:on}]}).then(()=>b.setAttribute('aria-pressed',on)).catch(()=>{})}}
    this.el.classList.add('live');this.msg('Inquadra il codice a barre');
    const nat=await nativeReader();let zx;
    if(!nat)try{zx=await zxReader()}catch{if(alive())this.msg('Per leggere il codice serve la connessione. Puoi scriverlo a mano.');return}
    const v=this.video,cv=document.createElement('canvas'),t0=Date.now();let last='';
    while(alive()){
      let code=null;
      if(v.videoWidth){
        if(nat)try{code=(await nat.detect(v))[0]?.rawValue}catch{}
        else{const w=v.videoWidth,h=Math.min(v.videoHeight,Math.round(w*.7));cv.width=w;cv.height=h;cv.getContext('2d',{willReadFrequently:true}).drawImage(v,0,(v.videoHeight-h)/2,w,h,0,0,w,h);code=zx(cv,800,0)}
      }
      if(!alive())return;
      if(code&&okEAN(code)){if(code===last){navigator.vibrate?.(40);this.close();if(this.dove)aggiungiEAN(code);else checkEAN(code,{scan:true});return}last=code}
      else if(Date.now()-t0>12e3)this.msg('Codice non leggibile: avvicinati, cerca più luce o scrivilo a mano.');
      await new Promise(r=>setTimeout(r,nat?90:140));
    }
  },
  close(){if(this.el.open)this.el.close()},
  stop(){this.run++;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;this.video.srcObject=null}
};
scan.el.addEventListener('close',()=>scan.stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden)scan.close()});
$('#b-scan').addEventListener('click',()=>scan.open());
$('#b-scanx').addEventListener('click',()=>scan.close());
$('#b-foto').addEventListener('click',()=>{scan.close();$('#f-bar').click()});
$('#b-scrivi').addEventListener('click',()=>{scan.close();if(scan.dove){apriScrivi();return}$('#q').value='';$('#q').focus()});

/* ---------- CONTROLLA ---------- */
let cctl=null;const newC=()=>{cctl?.abort();return cctl=new AbortController()};
const resEl=$('#res');
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* porta il risultato in vista solo se è coperto dalla barra o dalle tab */
function reveal(){const r=resEl.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-84)resEl.scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'})}
function showPending(msg){
  resEl.innerHTML=`<div class="res"><div class="pend"><span class="spin" aria-hidden="true"></span><span style="flex:1">${esc(msg)}</span></div></div>`;
  reveal();
}
const label=r=>r.src==='locale'&&r.v==='si'?'Sembra vegano':VLAB[r.v]||VLAB.nd;
/* icone dei pulsanti: il cestino rimuove, il meno toglie una confezione */
const IC={meno:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
  cestino:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>',
  carrello:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.3 11h10l2.2-8H6.3M9.5 19.5h.01M16.5 19.5h.01"/></svg>'};
const row=(r,attr)=>`<button type="button" ${attr}><span class="mini ${esc(r.v)}" aria-hidden="true">${VMIN[r.v]||'–'}</span><span class="nm"><b>${esc(r.name)}</b><small>${esc([label(r),r.brand].filter(Boolean).join(' · '))}</small></span></button>`;
const SCHEDA=e=>`<a class="lnk" href="https://world.openfoodfacts.org/product/${esc(e)}" target="_blank" rel="noopener" aria-label="Apri la scheda su Open Food Facts">Apri la scheda</a>`;
let cur=null,opt={},found=null;
/* o: come ci si è arrivati → quali strade offrire dopo.
   scan = dalla fotocamera, list = dalla lista dei risultati, q = parole cercate, retry = riprova, solo = nessuna azione */
function showResult(r,o={}){
  cur=r;opt=o;
  const v=r.v||'nd',src=SRC[r.src]?'Fonte: '+SRC[r.src]+(r.fromHist?' · già controllato':''):'';
  const nu=valide(r.nu?.v)?r.nu:r.src==='base'&&v==='si'?medi(r.name):null;
  const why=(r.reasons||[]).map(x=>`<li>${esc(x)}</li>`).join('');
  const acts=[],add=(a,t,p)=>acts.push(`<button class="btn${p?' pri':''}" type="button" data-a="${a}">${t}</button>`);
  if(o.retry)add('retry','Riprova',1);
  else if(v==='nd'&&!o.solo)add('ingr','Incolla gli ingredienti',1);
  if((v==='si'||v==='forse')&&r.src&&r.src!=='locale')add('add','Aggiungi alla dispensa',v==='si');
  if(o.scan)add('scan','Scansiona un altro',v==='no');
  if(o.list)add('list','Torna ai risultati');
  if(o.q)add('find','Cerca tra i prodotti');
  const tracce=r.traces?`<p class="note">${esc(r.traces)}${/latte|uov|pesce|crostacei|molluschi/i.test(r.traces)?' È un avviso per chi è allergico: non cambia il verdetto.':''}</p>`:'';
  /* un riquadro per ogni cosa da leggere: verdetto, ingredienti, valori, Nutri-Score */
  resEl.innerHTML=`<div class="scheda"><article class="res" data-v="${esc(v)}">
    <div class="vb"><strong>${esc(label(r))}</strong></div>
    <div class="rb">
      <div><h3>${esc(r.name||'Prodotto')}</h3>${r.brand||r.ean?`<p class="note">${esc([r.brand,r.ean].filter(Boolean).join(' · '))}</p>`:''}</div>
      ${why?`<ul class="why">${why}</ul>`:''}
      ${r.alt?`<p class="alt"><b>Al suo posto</b> ${esc(r.alt)}</p>`:''}
      ${r.ingr?'':tracce}
      ${acts.length?`<div class="acts">${acts.join('')}</div>`:''}
    </div></article>
    ${r.ingr?`<section class="blocco" aria-labelledby="t-ingr"><h4 class="bt" id="t-ingr">Ingredienti</h4><p class="ingr">${v==='si'?esc(r.ingr):mark(r.ingr)}</p>${tracce}</section>`:''}
    ${nu?`<details class="blocco"><summary>Valori nutrizionali <small>${esc(kcal(nu))}</small></summary>${tabella(nu)}${nu.medi?`<p class="note">${esc(fonteNu(nu))}</p>`:''}</details>`:''}
    ${LETTERA.test(r.ns)?`<details class="blocco"><summary>Nutri-Score ${bollo({g:r.ns},true)}</summary>${Array.isArray(r.nl)&&r.nl.length?`<p class="note">${esc(r.nl.join(' · '))}</p>`:''}<p class="note">${NSNOTA}</p></details>`:''}
    ${src||r.ean?`<footer class="fonte">${src?`<span>${esc(src)}</span>`:''}${r.ean?SCHEDA(r.ean):''}</footer>`:''}</div>`; /* la fonte in fondo: sotto il verdetto disturbava */
  reveal();
}
function showList(q,items,note){
  found={q,items,note};cur=null;
  resEl.innerHTML=`<div class="res"><div class="rb"><h3>Risultati per «${esc(q)}»</h3>${note?`<p class="note">${esc(note)}</p>`:''}</div><ul class="rows">${items.map((r,i)=>`<li>${row(r,`data-i="${i}"`)}</li>`).join('')}</ul></div>`;
  reveal();
}
resEl.addEventListener('click',e=>{
  const i=e.target.closest('[data-i]')?.dataset.i;
  if(i!==undefined&&found){const r=found.items[i];if(!r.fromHist)saveCheck(r);showResult(r,{list:true});return}
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  if(a==='list'&&found)return showList(found.q,found.items,found.note);
  if(!cur)return;
  if(a==='add'){addItems([{n:cur.name,v:cur.v,ns:nsDi(cur),nu:nuDi(cur)}]);toast([cap(cur.name),'Prodotto aggiunto alla dispensa'],'Vedi',()=>{mostra('casa');nav('dispensa',true)})}
  if(a==='scan')scan.open();
  if(a==='find')searchProducts(opt.q);
  if(a==='retry')opt.retry();
  if(a==='ingr')openIngr(cur.ean?cur:null);
});
function saveCheck(r){
  if(!r||r.v==='nd')return;
  const id=r.ean?'e'+r.ean:'n'+slug(r.name);
  S.checks.set(id,{id,q:r.q||'',name:r.name||'',brand:r.brand||'',ean:r.ean||'',v:r.v,reasons:r.reasons||[],traces:r.traces||'',ingr:r.ingr||'',src:r.src||'',ns:r.ns||'',nl:r.nl||[],nu:r.nu||null,t:Date.now()});
  const old=[...S.checks.values()].sort((a,b)=>b.t-a.t).slice(200);
  store.del('checks',...old.map(x=>x.id));
}
/* alternative per gli ingredienti cercati per nome (chiavi = etichette di NONR) */
const ALT={'Latte e derivati':'bevanda e yogurt di soia o avena, panna vegetale, lievito alimentare invece del formaggio grattugiato.','Uova':'farina di ceci e acqua per le frittate, banana schiacciata o semi di lino nei dolci.','Prodotti delle api':"sciroppo d'agave, d'acero o malto di riso.",'Gelatina o collagene':'agar agar.','Carne o grassi animali':'legumi, tofu, seitan o tempeh.','Pesce o frutti di mare':'ceci schiacciati, tofu e alga nori per il sapore di mare.'};
function localName(q){
  const a=analyze(q),k=matchKey(q),r={name:cap(q),src:'base',q};
  if(a.v==='no'&&VEG.test(parole(q)))return {...r,v:'nd',src:'',reasons:['Prodotto non trovato.']}; /* "salame vegano": si cerca tra i prodotti */
  if(a.v==='no')return {...r,v:'no',reasons:a.non,alt:ALT[Object.keys(ALT).find(l=>a.non[0].startsWith(l))]};
  if(a.v==='forse')return {...r,v:'forse',src:'',reasons:a.may};
  if(k)return INGR[k][3]==='s'?{...r,v:'si',reasons:[`${INGR[k][0]}: è un alimento di origine vegetale.`]}:{...r,v:'forse',reasons:[`${INGR[k][0]}: a volte contiene latte, uova o strutto. Controlla gli ingredienti.`]};
  return {...r,v:'nd',src:'',reasons:['Prodotto non trovato.']};
}
const guasto=()=>busy?'Open Food Facts è sovraccarico: riprova tra poco.':'Open Food Facts non è raggiungibile: controlla la connessione e riprova.';
const MESE=2592e6;
async function checkEAN(ean,o={}){
  $('#q').value=ean;
  const h=S.checks.get('e'+ean);if(h&&((Date.now()-h.t<MESE&&h.nu!==undefined)||h.src==='locale')){newC();showResult({...h,fromHist:true},o);return}
  const c=newC();showPending('Ricerca su Open Food Facts…');const p=await offProduct(ean);if(c.signal.aborted)return;
  if(p){const r=fromOFF(p,ean);saveCheck(r);showResult(r,o);return}
  if(h){showResult({...h,fromHist:true},o);return}
  if(p===undefined)showResult({v:'nd',name:'Codice '+ean,reasons:[guasto()]},{...o,retry:()=>checkEAN(ean,o)});
  else showResult({v:'nd',name:'Codice '+ean,ean,reasons:['Il prodotto non è su Open Food Facts. Scrivi o incolla gli ingredienti che leggi sulla confezione per avere il verdetto.']},o);
}
async function checkName(q){
  newC();const n=norm(q),loc=localName(q);
  if(/^e[\s-]?\d{3,4}[a-f]?$/i.test(q)){
    const name='E'+q.replace(/^e[\s-]?/i,'');
    showResult(loc.v==='nd'?{v:'nd',name,reasons:['Non risulta tra gli additivi di origine animale o incerta.']}:{...loc,name,src:''},{solo:true});return;
  }
  const hit=[...S.checks.values()].filter(c=>norm(c.name)===n).sort((a,b)=>b.t-a.t)[0];
  if(hit){showResult({...hit,fromHist:true},{q});return}
  if(loc.v!=='nd'){showResult(loc,{q});return}
  searchProducts(q);
}
const ORD=['si','forse','nd','no']; /* prima i vegani */
async function searchProducts(q){
  const c=newC();showPending('Ricerca su Open Food Facts…');const list=await offSearch(q);if(c.signal.aborted)return;
  if(list?.length){showList(q,list.map(p=>fromOFF(p,String(p.code))).sort((a,b)=>ORD.indexOf(a.v)-ORD.indexOf(b.v)));return}
  const n=norm(q),old=[...S.checks.values()].filter(c=>norm(c.name+' '+c.brand).includes(n)).sort((a,b)=>b.t-a.t).slice(0,10).map(c=>({...c,fromHist:true}));
  if(old.length){showList(q,old,list?'Nessun altro risultato: ecco i prodotti che hai già controllato.':`${busy?'Open Food Facts non risponde':'Senza connessione'}: ecco i prodotti che hai già controllato.`);return}
  showResult({...localName(q),v:'nd',src:'',reasons:[list?'Nessun prodotto con questo nome. Prova con meno parole, oppure incolla gli ingredienti.':guasto()]},list?{}:{retry:()=>searchProducts(q)});
}
/* lista ingredienti: libera, oppure riferita a un prodotto già identificato dal codice */
let ingrOf=null;
function openIngr(r){
  ingrOf=r;$('#ingform').hidden=false;$('#b-ingr').setAttribute('aria-expanded','true');
  $('#inglab').textContent=r?`Ingredienti di «${r.name}»`:'Lista ingredienti';
  $('#ingq').focus({preventScroll:true});$('#ingform').scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'});
}
function closeIngr(){ingrOf=null;$('#ingform').hidden=true;$('#ingq').value='';$('#b-ingr').setAttribute('aria-expanded','false')}
function checkText(q,p){
  newC();const a=analyze(q),reasons=a.v?[...a.non,...a.may]:['Nessun ingrediente di origine animale riconosciuto.'];
  const r={v:a.v||'si',name:p?.name||'Lista ingredienti',brand:p?.brand||'',ean:p?.ean||'',ingr:q.slice(0,1500),reasons,traces:a.traces.join(' '),src:'locale',q:p?.ean||''};
  if(r.ean)saveCheck(r);
  showResult(r);
}
$('#b-ingr').addEventListener('click',()=>$('#ingform').hidden?openIngr(null):closeIngr());
$('#ingform').addEventListener('submit',e=>{e.preventDefault();const t=$('#ingq').value.trim();if(!t)return;const p=ingrOf;closeIngr();checkText(t,p)});
$('#qform').addEventListener('submit',e=>{
  e.preventDefault();const q=$('#q').value.trim();if(!q)return;$('#q').blur();
  const d=q.replace(/[\s-]/g,'');
  if(/^\d{8,14}$/.test(d))return checkEAN(d);
  if(q.length>=25&&(q.split(/[,;]/).length>=3||/ingredient/i.test(q)))return checkText(q);
  checkName(q);
});
$('#ex').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){$('#q').value=b.textContent;$('#qform').requestSubmit()}});
$('#f-bar').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(scan.dove){
    toast('Lettura del codice a barre…');let code=null;try{code=await decodeBarcode(await prepImage(f))}catch{}
    if(code)aggiungiEAN(code);else toast('Codice non leggibile','Riprova',()=>scan.open('casa'));return;
  }
  const c=newC();showPending('Lettura del codice a barre…');
  try{
    const code=await decodeBarcode(await prepImage(f));if(c.signal.aborted)return;
    if(code)return checkEAN(code,{scan:true});
    showResult({v:'nd',name:'Codice non leggibile',reasons:['Avvicinati, inquadra solo il codice e cerca più luce.']},{scan:true});
  }catch{showResult({v:'nd',name:'Foto non leggibile',reasons:['Prova con un\'altra foto.']},{scan:true})}
});
function renderHistory(){
  const n=norm($('#hq').value.trim());
  const all=[...S.checks.values()].sort((a,b)=>b.t-a.t);
  const list=all.filter(c=>!n||norm(c.name+' '+c.brand+' '+c.ean).includes(n)).slice(0,100);
  $('#hcount').textContent=all.length?`${all.length} prodott${all.length===1?'o':'i'} controllat${all.length===1?'o':'i'}`:'';
  $('#ex').hidden=!!all.length;$('#hq').hidden=all.length<6&&!n;
  $('#hlist').innerHTML=list.length?list.map(c=>`<li>${row(c,`data-id="${esc(c.id)}"`)}<button class="x" type="button" data-del="${esc(c.id)}" aria-label="Rimuovi ${esc(c.name)} dalla cronologia">${IC.cestino}</button></li>`).join('')
    :`<li class="empty">${all.length?'Nessun risultato.':'Qui trovi i prodotti che controlli, per ritrovarli subito.<div class="acts"><button class="btn" type="button" data-vai>Controlla un prodotto</button></div>'}</li>`;
}
$('#hq').addEventListener('input',renderHistory);
$('#hlist').addEventListener('click',e=>{
  const d=e.target.closest('[data-del]');if(d){const it=S.checks.get(d.dataset.del);store.del('checks',d.dataset.del);if(it)toast([it.name,'Prodotto rimosso dalla cronologia'],'Annulla',()=>store.put('checks',it));return}
  if(e.target.closest('[data-vai]')){nav('controlla',true);dopoGo=()=>$('#q').focus();return}
  /* il verdetto si apre in Controlla; il tasto indietro riporta qui */
  const b=e.target.closest('[data-id]');if(b){const it=S.checks.get(b.dataset.id);if(it){nav('controlla',true);dopoGo=()=>showResult({...it,fromHist:true})}}
});

/* ---------- DISPENSA ---------- */
function addItems(list){
  const out=new Map();
  for(const x of list){
    const name=cap(x.n);if(!name)continue;
    const id='p'+slug(name),k=x.k!==undefined&&x.k!==null&&INGR[x.k]?x.k:matchKey(name);
    const old=out.get(id)||S.pantry.get(id),q=Math.max(1,x.q|0||1);
    out.set(id,old?{...old,q:(old.q||1)+q,t:Date.now(),...(x.ns?{ns:x.ns}:{}),...(x.nu?{nu:x.nu}:{})}:{id,n:name,k:k||null,c:x.c&&CATS.includes(x.c)?x.c:catFor(k,name),v:x.v||guessV(name,k),q,t:Date.now(),...(x.l?{l:x.l}:{}),...(x.ns?{ns:x.ns}:{}),...(x.nu?{nu:x.nu}:{})});
  }
  if(out.size)store.put('pantry',...out.values());
  return out.size;
}
const SUGG=['ceci','lenticchie','fagioli','tofu','pasta','riso','passata','spinaci','zucchine','cipolla','patate','carote','broccoli','quinoa','avocado','bevanda'];
/* suggerimenti: i più comuni che mancano oppure, mentre si scrive, gli ingredienti che iniziano così */
const frag=()=>$('#addq').value.split(/[,;]/).pop();
function renderSugg(){
  const f=norm(frag()).trim();let ks;
  if(f){
    const rank=k=>{const w=[norm(INGR[k][0]),...norm(INGR[k][2]).split('|')];return w.some(x=>x.startsWith(f))?0:w.some(x=>x.includes(' '+f))?1:9};
    ks=Object.keys(INGR).filter(k=>k!=='spezie').map(k=>[rank(k),k]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  }else{const have=new Set([...S.pantry.values()].map(i=>i.k));ks=SUGG.filter(k=>!have.has(k)&&!(vista==='spesa'&&S.spesa.has(k)))}
  const el=$('#sugg');el.innerHTML=ks.slice(0,10).map(k=>`<button class="chip" type="button" data-k="${k}">+ ${esc(INGR[k][0])}</button>`).join('');
  el.hidden=!ks.length;
}

/* due viste: "In casa" e "Da comprare". La barra in basso è l'unico punto da cui si aggiunge */
let vista='casa',filtroNs='',cercaP=null; /* filtroNs: lettera oppure '-' = senza punteggio; cercaP: null = ricerca chiusa */
function mostra(v){
  vista=v;if(v==='casa')setTimeout(suggerisciGesti,700);$('#d-casa').hidden=v!=='casa';$('#d-spesa').hidden=v!=='spesa';
  for(const b of $$('#dvista button'))b.setAttribute('aria-pressed',b.dataset.d===v);
  barra();
}
function barra(){
  const casa=vista==='casa';$('#dbar').hidden=casa&&!S.pantry.size;
  for(const b of $$('#dbar button'))b.hidden=!casa&&b.dataset.via!=='scrivi';
  $('#dbar [data-via=scrivi] span').textContent=casa?'Scrivi':'Aggiungi alla lista';
}
$('#dvista').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b)mostra(b.dataset.d)});
const VIE={scrivi:()=>apriScrivi(),codice:()=>scan.open('casa'),scontrino:()=>$('#imp').showModal()};
$('#v-dispensa').addEventListener('click',e=>{const b=e.target.closest('[data-via]');if(b)VIE[b.dataset.via]()});
const VUOTA=[['scrivi','Scrivi','Anche più cose insieme, separate da virgola'],['codice','Scansiona il codice','Nome e valori nutrizionali si compilano da soli'],['scontrino','Carica uno scontrino','Tutta la spesa in una volta, da foto o PDF']];
/* sotto ogni riga ci sono le due azioni dei gesti; il pulsante a destra è un cestino se resta una sola confezione, altrimenti toglie una confezione */
function riga(it){
  const p=punteggio(it),nu=valoriDi(it),sotto=[it.v==='no'?'<b class="bad">non vegano</b>':it.v==='forse'?'<b class="meh">da verificare</b>':'',nu?esc(kcal(nu)):''].filter(Boolean).join(' · '),stato=sotto?`<small>${sotto}</small>`:'';
  return `<li class="it" data-id="${esc(it.id)}"><div class="dietro" aria-hidden="true"><span class="az fine">${IC.cestino}<span>Finito, da ricomprare</span></span><span class="az spesa"><span>Metti in lista</span>${IC.carrello}</span></div><div class="fg"><button class="nome" type="button" data-e="${esc(it.id)}" aria-label="${esc(it.n)}${it.q>1?`, ${it.q} confezioni`:''}${p?`, Nutri-Score ${p.da==='s'?'stimato ':''}${p.g.toUpperCase()}`:''}${nu?`, ${esc(kcal(nu))}`:''}. Apri"><span class="nt"><span class="nn">${esc(it.n)}</span>${it.q>1?` <em>×${it.q}</em>`:''}${stato}</span>${p?bollo(p):''}</button><button class="x" type="button" data-p="${esc(it.id)}" aria-label="${it.q>1?`${esc(it.n)}: una confezione in meno`:`Rimuovi ${esc(it.n)} dalla dispensa`}">${it.q>1?IC.meno:IC.cestino}</button></div></li>`;
}
function renderPantry(){
  if(chiusure){ridisegna=true;return} /* una riga si sta chiudendo: si ridisegna quando ha finito */
  const items=[...S.pantry.values()],conta={};$('#gesti').hidden=!items.length||!!LS.get('dv:gesti');
  $('#pcount').textContent=items.length||'';$('#ptools').hidden=!items.length;barra();
  const mancano=senzaValori().length;$('#b-valori').hidden=!mancano;$('#valtxt').textContent=mancano===1?'Mancano a 1 prodotto':`Mancano a ${mancano} prodotti`;
  for(const it of items){const g=punteggio(it)?.g||'-';conta[g]=(conta[g]||0)+1}
  if(filtroNs&&!conta[filtroNs])filtroNs='';
  const lungo=items.length>7;if(!lungo)cercaP=null;
  $('#nsrow').hidden=!items.length||(!lungo&&conta['-']===items.length);$('#cercabox').hidden=cercaP===null;
  $('#nsrow').innerHTML=(lungo?`<button type="button" data-cerca aria-pressed="${cercaP!==null}" aria-label="Cerca in dispensa"><svg class="i" viewBox="0 0 24 24"><path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.200L20.500 20.500"/></svg></button>`:'')
    +[...'abcde'].filter(l=>conta[l]).map(l=>`<button type="button" data-l="${l}" aria-pressed="${filtroNs===l}" aria-label="Nutri-Score ${l.toUpperCase()}: ${conta[l]}">${bollo({g:l})}<span>${conta[l]}</span></button>`).join('')
    +(conta['-']&&conta['-']<items.length?`<button type="button" data-l="-" aria-pressed="${filtroNs==='-'}">Senza Nutri-Score <span>${conta['-']}</span></button>`:'');
  $('#nsnota').textContent=filtroNs==='-'?'Tocca un prodotto per aggiungere la lettera che vedi sulla confezione.':filtroNs?`${NSNOTA} Il bordo tratteggiato indica una stima.`:'';$('#nsnota').hidden=!filtroNs;
  if(!items.length){$('#plist').innerHTML=`<p class="empty">La dispensa è vuota. Aggiungi quello che hai in casa: di ogni prodotto vedi calorie, valori nutrizionali e Nutri-Score.</p><div class="vie">${VUOTA.map(([v,t,s])=>`<button type="button" data-via="${v}">${$(`#dbar [data-via=${v}] svg`).outerHTML}<span><b>${t}</b><small>${s}</small></span></button>`).join('')}</div>`;return}
  const q=norm(cercaP||'').trim(),g={};
  for(const it of items)if((!filtroNs||(punteggio(it)?.g||'-')===filtroNs)&&norm(it.n).includes(q))(g[it.c||'Altro']??=[]).push(it);
  $('#plist').innerHTML=CATS.filter(c=>g[c]).map(c=>`<h2 class="sec">${esc(c)}</h2><ul class="lista">${g[c].sort((a,b)=>a.n.localeCompare(b.n,'it')).map(riga).join('')}</ul>`).join('')
    ||`<div class="empty">«${esc(cercaP)}» non è in dispensa.<div class="acts"><button class="btn" type="button" data-crea>Aggiungi alla dispensa</button></div></div>`;
}
$('#nsrow').addEventListener('click',e=>{
  if(e.target.closest('[data-cerca]')){cercaP=cercaP===null?'':null;$('#pq').value='';renderPantry();$(cercaP===null?'#nsrow [data-cerca]':'#pq').focus();return}
  const l=e.target.closest('[data-l]')?.dataset.l;if(!l)return;const x=$('#nsrow').scrollLeft;
  filtroNs=filtroNs===l?'':l;renderPantry();$('#nsrow').scrollLeft=x;$(`#nsrow [data-l="${l}"]`)?.focus({preventScroll:true});
});
$('#pq').addEventListener('input',e=>{cercaP=e.target.value;renderPantry()});
/* una confezione in meno; se era l'ultima si può rimettere subito tra le cose da comprare */
function finisci(it,tutto){
  if(it.q>1&&!tutto){store.put('pantry',{...it,q:it.q-1});toast([it.n,it.q===2?'Resta 1 confezione':`Restano ${it.q-1} confezioni`],'Annulla',()=>store.put('pantry',it));return}
  store.del('pantry',it.id);toast([it.n,'Prodotto rimosso dalla dispensa'],'Annulla',()=>store.put('pantry',it),'Metti in lista',()=>ricompra(it));
}
const perSpesa=it=>({n:it.n,k:it.k,p:{v:it.v,c:it.c,...(it.ns?{ns:it.ns}:{}),...(it.nu?{nu:it.nu}:{}),...(it.l?{l:it.l}:{})}});
function ricompra(it){
  const l=mettiSpesa([perSpesa(it)]);
  toast([it.n,l.length?'Prodotto aggiunto alla lista della spesa':'Prodotto già nella lista della spesa'],'Vedi',()=>mostra('spesa'));
}
/* finito, da ricomprare: esce dalla dispensa ed entra nella lista della spesa. Un solo Annulla rimette tutto com'era */
function finitoDaRicomprare(it){
  store.del('pantry',it.id);const l=mettiSpesa([perSpesa(it)]);
  toast([it.n,l.length?'Prodotto rimosso e aggiunto alla lista della spesa':'Prodotto rimosso, era già nella lista della spesa'],'Annulla',()=>{store.del('spesa',...l.map(x=>x.id));store.put('pantry',it)},'Vedi',()=>mostra('spesa'));
}
/* in lista senza toglierlo: magari sta per finire */
function inLista(it){
  const l=mettiSpesa([perSpesa(it)]),vedi=['Vedi',()=>mostra('spesa')];
  if(l.length)toast([it.n,'Prodotto aggiunto alla lista della spesa'],'Annulla',()=>store.del('spesa',...l.map(x=>x.id)),...vedi);
  else toast([it.n,'Prodotto già nella lista della spesa'],...vedi);
}
/* una riga che esce si chiude piano; se era l'ultima della sua categoria, si chiude anche il titolo */
let chiusure=0,ridisegna=false;
function chiudiRiga(li,poi){
  if(!li?.isConnected||calm()){poi();return}
  const ul=li.parentElement,els=ul.children.length===1?[ul,ul.previousElementSibling].filter(Boolean):[li];chiusure++;
  const a=els.map(el=>{const s=getComputedStyle(el);el.style.overflow='hidden';el.style.minHeight='0';return el.animate([{height:el.offsetHeight+'px',marginTop:s.marginTop,marginBottom:s.marginBottom,opacity:1},{height:'0px',marginTop:'0px',marginBottom:'0px',opacity:0}],{duration:220,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'})});
  a[0].finished.catch(()=>{}).then(()=>{chiusure--;poi();if(!chiusure&&ridisegna){ridisegna=false;renderPantry()}});
}
$('#plist').addEventListener('click',e=>{
  if(e.timeStamp-sw.fine<450){e.preventDefault();return} /* il dito ha appena fatto scorrere una riga: non è un tocco */
  if(e.target.closest('[data-crea]')){apriScrivi(cercaP);return}
  const m=e.target.closest('[data-e]');if(m){modificaDispensa(S.pantry.get(m.dataset.e));return}
  const b=e.target.closest('[data-p]'),it=S.pantry.get(b?.dataset.p);if(!it)return;
  if(it.q>1)finisci(it);else chiudiRiga(b.closest('.it'),()=>finisci(it));
});

/* ---------- Gesti sulle righe della dispensa ----------
   Verso destra: finito, da ricomprare. Verso sinistra: metti in lista. In verticale la pagina scorre come sempre (touch-action: pan-y).
   Basta superare la soglia, oppure lanciare la riga con un colpo veloce */
const sw={li:null,fine:-1e9,peek:null};
const soglia=li=>Math.min(140,li.offsetWidth*.38);
function scivola(fg,x,poi){
  const da=getComputedStyle(fg).transform;fg.style.transform=x?`translateX(${x}px)`:'';
  if(calm()||da==='none'&&!x){poi?.();return}
  fg.animate([{transform:da},{transform:x?`translateX(${x}px)`:'translateX(0)'}],x?{duration:190,easing:'cubic-bezier(.4,0,1,1)'}:{duration:340,easing:'cubic-bezier(.2,1.1,.3,1.1)'}).finished.then(()=>poi?.(),()=>{});
}
$('#plist').addEventListener('pointerdown',e=>{
  const li=e.target.closest('.it');if(!li||!e.isPrimary||e.button>0||chiusure||(sw.li&&sw.via))return; /* un dito rimasto a metà non blocca il successivo */
  sw.peek?.cancel();Object.assign(sw,{li,fg:li.querySelector('.fg'),id:e.pointerId,x:e.clientX,y:e.clientY,d:0,v:0,t:e.timeStamp,via:false,pronto:false});
});
$('#plist').addEventListener('pointermove',e=>{
  if(!sw.li||e.pointerId!==sw.id)return;
  if(!sw.via){
    const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
    if(Math.abs(dy)>8&&Math.abs(dy)>=Math.abs(dx)){sw.li=null;return}
    if(Math.abs(dx)<10)return;
    sw.via=true;sw.x+=Math.sign(dx)*10;sw.li.classList.add('tira');try{sw.li.setPointerCapture(e.pointerId)}catch{}
  }
  const {li,fg}=sw,w=li.offsetWidth,d=Math.max(-w,Math.min(w,e.clientX-sw.x)),dt=Math.max(8,e.timeStamp-sw.t);
  sw.v=.7*(d-sw.d)/dt+.3*sw.v;sw.d=d;sw.t=e.timeStamp;
  const p=Math.min(1,Math.abs(d)/soglia(li)),pronto=p>=1;
  li.classList.toggle('dx',d>0);li.classList.toggle('sx',d<0);li.style.setProperty('--p',p.toFixed(3));
  if(pronto!==sw.pronto){sw.pronto=pronto;li.classList.toggle('pronto',pronto);if(pronto)try{navigator.vibrate?.(8)}catch{}}
  fg.style.transform=`translateX(${d}px)`;
});
function lascia(e){
  if(!sw.li||e.pointerId!==sw.id)return;
  if(e.type==='lostpointercapture'&&e.target!==sw.li)return; /* quando la riga prende il dito, è il pulsante sotto a perderlo: non vale */
  const {li,fg,d,v,via,pronto}=sw;sw.li=null;if(!via)return;
  sw.fine=e.timeStamp;li.classList.remove('tira');
  const it=S.pantry.get(li.dataset.id),lancio=Math.abs(v)>.5&&Math.abs(d)>40&&Math.sign(v)===Math.sign(d);
  if(e.type!=='pointerup'||!it||!(pronto||lancio)){scivola(fg,0,()=>{li.classList.remove('dx','sx','pronto');li.style.removeProperty('--p')});return}
  LS.set('dv:gesti',1);$('#gesti').hidden=true;li.classList.add('pronto');li.style.setProperty('--p',1);
  if(d>0)scivola(fg,li.offsetWidth,()=>chiudiRiga(li,()=>finitoDaRicomprare(it)));
  else{inLista(it);scivola(fg,0,()=>li.classList.remove('sx','pronto'))}
}
for(const t of ['pointerup','pointercancel','lostpointercapture'])$('#plist').addEventListener(t,lascia);
/* iPhone: touch-action da solo non sempre basta. Se il dito va di lato, la pagina non prova a scorrere */
let t0=null;
$('#plist').addEventListener('touchstart',e=>{const t=e.touches[0];t0=e.touches.length===1&&e.target.closest('.it')?{x:t.clientX,y:t.clientY,lato:null}:null},{passive:true});
$('#plist').addEventListener('touchmove',e=>{
  if(!t0)return;const t=e.touches[0],dx=t.clientX-t0.x,dy=t.clientY-t0.y;
  if(t0.lato===null&&Math.hypot(dx,dy)>5)t0.lato=Math.abs(dx)>Math.abs(dy);
  if(t0.lato&&e.cancelable)e.preventDefault();
},{passive:false});
/* finché non li usi, la prima riga mostra da sola i due gesti, una volta per visita */
let suggerito=false;
function suggerisciGesti(){
  const li=$('#plist .it');if(suggerito||!li||sw.li||LS.get('dv:gesti')||calm()||tab!=='dispensa'||vista!=='casa')return;
  suggerito=true;const fg=li.querySelector('.fg'),k=x=>[{transform:'translateX(0)'},{transform:`translateX(${x}px)`,offset:.3},{transform:`translateX(${x}px)`,offset:.6},{transform:'translateX(0)'}];
  const giro=(c,x)=>{li.classList.remove('dx','sx');li.classList.add(c);li.style.setProperty('--p','.7');sw.peek=fg.animate(k(x),{duration:1100,easing:'cubic-bezier(.4,0,.2,1)'});return sw.peek.finished};
  giro('sx',-84).then(()=>giro('dx',84)).catch(()=>{}).finally(()=>{li.classList.remove('dx','sx');li.style.removeProperty('--p');sw.peek=null});
}

/* finestra per scrivere: resta aperta, così si aggiungono più cose di fila */
let fatti=[]; /* aggiunti da quando è aperta: {tipo, id, prima} per poterli togliere */
function apriScrivi(testo=''){
  fatti=[];drawFatti();$('#aggh').textContent=vista==='casa'?'Cosa hai in casa?':'Cosa devi comprare?';
  $('#addq').value=testo||'';renderSugg();if(!$('#agg').open)$('#agg').showModal();$('#addq').focus();
}
function drawFatti(){
  $('#fatti').innerHTML=fatti.length?`<h3 class="sec">Appena aggiunti</h3><ul class="lista">${fatti.map((x,i)=>`<li><span class="nt">${esc(x.n)}</span><button class="lnk" type="button" data-f="${i}" aria-label="Rimuovi ${esc(x.n)}">Rimuovi</button></li>`).join('')}</ul>`:'';
}
function scrivi(l){
  if(vista==='spesa'){for(const x of mettiSpesa(l))fatti.unshift({tipo:'spesa',id:x.id,n:x.n})}
  else for(const x of l){const id='p'+slug(cap(x.n)),prima=S.pantry.get(id);if(!addItems([x]))continue;fatti=fatti.filter(y=>y.id!==id);const it=S.pantry.get(id);fatti.unshift({tipo:'pantry',id,prima,n:it.n+(it.q>1?` ×${it.q}`:'')})}
  drawFatti();renderSugg();
}
$('#addform').addEventListener('submit',e=>{
  e.preventDefault();const l=$('#addq').value.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
  if(!l.length)return;$('#addq').value='';scrivi(l.map(n=>({n})));
});
$('#addq').addEventListener('input',renderSugg);
$('#sugg').addEventListener('mousedown',e=>e.preventDefault()); /* la tastiera resta aperta */
$('#sugg').addEventListener('click',e=>{
  const b=e.target.closest('[data-k]');if(!b)return;const i=$('#addq'),k=b.dataset.k;
  if(frag().trim()){i.value=i.value.slice(0,i.value.length-frag().length);if(i.value)i.value+=' '}
  scrivi([{n:INGR[k][0],k}]);
});
$('#fatti').addEventListener('click',e=>{
  const i=e.target.closest('[data-f]')?.dataset.f;if(i===undefined)return;const [x]=fatti.splice(i,1);
  if(x.prima)store.put(x.tipo,x.prima);else store.del(x.tipo,x.id);drawFatti();renderSugg();
});
/* con il testo ancora da confermare, "Fatto" lo aggiunge: niente va perso */
$('#b-aggx').addEventListener('click',()=>{if($('#addq').value.trim())$('#addform').requestSubmit();const n=fatti.length;$('#agg').close();if(!n)return;
  const dove=fatti[0].tipo==='spesa'?'alla lista della spesa':'alla dispensa';toast(n===1?[fatti[0].n,`Prodotto aggiunto ${dove}`]:`${n} prodotti aggiunti ${dove}`)});

/* dal codice a barre direttamente in dispensa, passando dalla finestra di conferma */
async function aggiungiEAN(ean){
  let r=S.checks.get('e'+ean),nota='';
  if(!r||r.nu===undefined){
    toast('Ricerca del prodotto…');const p=await offProduct(ean);
    if(p){r=fromOFF(p,ean);saveCheck(r)}else if(!r)nota=p===undefined?guasto()+' Intanto puoi scrivere tu il nome.':'Questo codice non è su Open Food Facts: scrivi tu il nome.';
  }
  toastVia();if(tab!=='dispensa')return;
  if(r&&r.v!=='si')nota=(r.v==='no'?'Attenzione, non è vegano. ':'')+(r.reasons?.[0]||'');
  apriModifica(r?{n:r.name,v:r.v==='nd'?null:r.v,c:catFor(matchKey(r.name),r.name),ns:nsDi(r),nu:nuDi(r)}:{n:'',v:null,c:'Altro'},{titolo:'Aggiungi alla dispensa',nota,ok:'Aggiungi'},x=>{
    addItems([{...x,l:''}]);mostra('casa');toast([x.n,'Prodotto aggiunto alla dispensa'],'Scansiona un altro',()=>scan.open('casa'));
  });
}
$('#b-clear').addEventListener('click',()=>{$('#clearbox').hidden=false;$('#b-clearno').focus();$('#clearbox').scrollIntoView({block:'center'})});
$('#b-clearno').addEventListener('click',()=>{$('#clearbox').hidden=true});
$('#b-clearyes').addEventListener('click',()=>{const all=[...S.pantry.values()];store.del('pantry',...all.map(it=>it.id));$('#clearbox').hidden=true;toast('Dispensa svuotata','Annulla',()=>store.put('pantry',...all))});

/* valori che mancano: si cercano solo quando lo chiede chi usa l'app, con poche richieste. nv = già cercato */
const negDi=it=>{const n=it.l?.split('|')[0];return NEGOZI[n]?n:''};
const senzaValori=()=>[...S.pantry.values()].filter(it=>!it.nv&&!valoriDi(it));
/* il prodotto da cui prendere i valori: proprio quello del Nutri-Score, oppure uno tra quelli con lo stesso nome, se hanno calorie simili */
function trovaValori(n,trovati,neg,ns){
  const k=chiavi(n,neg),veg=VEG.test(parole(n));let c=trovati.filter(r=>r.nu&&combacia(n,k,r));if(!k.length||!c.length)return null;
  const suo=ns?.t&&c.find(r=>nuDi(r).t===ns.t);if(suo)return nuDi(suo);
  if(veg)c=c.filter(r=>r.v==='si'||VEG.test(parole(r.name)));
  c=c.filter(r=>chiavi(r.name,neg).length<=k.length+(k.length>1?1:0)).sort((a,b)=>a.nu.v[0]-b.nu.v[0]);
  const n4=c.length,m=c[n4>>1];if(!m||(!neg&&n4<3))return null;
  /* senza negozio basta che vada d'accordo la metà centrale: nei dati c'è sempre qualche valore sballato */
  const [a,b]=neg?[c[0],c[n4-1]]:[c[n4>>2],c[(3*n4)>>2]];
  return b.nu.v[0]-a.nu.v[0]>.15*m.nu.v[0]+10?null:neg?nuDi(m):{...nuDi(m),sim:1};
}
$('#b-valori').addEventListener('click',async()=>{
  const b=$('#b-valori'),giri=[],neg={};
  for(const it of senzaValori())(neg[negDi(it)]??=[]).push(it);
  /* senza negozio un nome comune ("hummus") coprirebbe gli altri: una richiesta per prodotto. Al massimo 6 per volta: il resto al tocco dopo */
  for(const n in neg)for(let i=0,p=n?12:1;i<neg[n].length;i+=p)giri.push([n,neg[n].slice(i,i+p)]);
  b.disabled=true;$('#valtxt').textContent='Ricerca su Open Food Facts…';let trovati=0,rete=true;
  await Promise.all(giri.slice(0,6).map(async([n,l])=>{
    const q=l.map(it=>chiavi(it.n,n)).filter(k=>k.length).map(gruppo),t=q.length?await offCerca(`(${q.join(' OR ')})${delNegozio(n)}`,n?100:50):[];
    if(t===undefined){rete=false;return}
    const p=prodotti(t);for(const it of l){const ora=S.pantry.get(it.id);if(!ora||valoriDi(ora))continue;const nu=trovaValori(it.n,p,n,it.ns);if(nu)trovati++;S.pantry.set(it.id,{...ora,...(nu?{nu}:{nv:1})})}
  }));
  b.disabled=false;store.save('pantry');
  toast(trovati?`Valori trovati per ${trovati} prodott${trovati===1?'o':'i'}`:rete?'Nessun valore trovato. Tocca un prodotto per cercarlo a mano.':guasto());
});

/* lista della spesa: spuntare = comprato = in dispensa */
function renderSpesa(){
  const l=[...S.spesa.values()].sort((a,b)=>a.t-b.t);
  $('#spesa').hidden=!l.length;$('#svuoto').hidden=!!l.length;$('#scount').textContent=l.length||'';
  $('#slist').innerHTML=l.map(x=>`<li><label><input type="checkbox" data-s="${esc(x.id)}"><span class="nt">${esc(x.n)}</span></label><button class="x" type="button" data-sx="${esc(x.id)}" aria-label="Rimuovi ${esc(x.n)} dalla lista">${IC.cestino}</button></li>`).join('');
}
/* id = chiave INGR quando è l'alimento di base (così non ci sono doppioni), altrimenti il nome */
function mettiSpesa(l){
  const out=[];
  for(const x of l){
    const n=cap(x.n);if(!n||[...S.spesa.values(),...out].some(y=>norm(y.n)===norm(n)))continue;
    const k=x.k&&INGR[x.k]?x.k:matchKey(n),libero=k&&!S.spesa.has(k)&&!out.some(y=>y.id===k);
    out.push({id:libero?k:'n'+slug(n),n,t:Date.now()+out.length,...(x.p?{p:x.p}:{})});
  }
  if(out.length)store.put('spesa',...out);return out;
}
$('#slist').addEventListener('change',e=>{
  const x=S.spesa.get(e.target.dataset.s);if(!x)return;const pid='p'+slug(x.n),old=S.pantry.get(pid);
  store.del('spesa',x.id);addItems([{...x.p,n:x.n,k:x.id}]);
  toast([x.n,'Prodotto spostato in dispensa'],'Annulla',()=>{old?store.put('pantry',old):store.del('pantry',pid);store.put('spesa',x)});
});
$('#slist').addEventListener('click',e=>{const x=S.spesa.get(e.target.closest('[data-sx]')?.dataset.sx);if(x){store.del('spesa',x.id);toast([x.n,'Prodotto rimosso dalla lista della spesa'],'Annulla',()=>store.put('spesa',x))}});
$('#b-share').addEventListener('click',async()=>{
  const text='Lista della spesa:\n'+[...S.spesa.values()].sort((a,b)=>a.t-b.t).map(x=>'- '+x.n).join('\n');
  try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Lista copiata')}}catch(e){if(e?.name!=='AbortError')toast('La lista non si può condividere: riprova')}
});

/* scontrino */
function rStat(msg,busy){
  $('#rstat').innerHTML=msg?`<div class="pend" style="padding:12px 0 0">${busy?'<span class="spin" aria-hidden="true"></span>':''}<span style="flex:1">${esc(msg)}</span></div>`:'';
}
/* Scontrini di qualsiasi supermercato: contano le righe "descrizione … prezzo".
   Righe con un prezzo che non sono prodotti; parole intere, altrimenti "iva" cancella "oliva" */
const SKIP=/\b(totale|subtotale|sub ?tot|tot|scont[oi]|resto|contant[ei]|pagament[oi]|pagato|bancomat|pagobancomat|mastercard|maestro|visa|carta|credito|debito|satispay|ticket|iva|importo|documento|commerciale|scontrino|risparmio|risparmiato|punti|coupon|reso|cauzione|arrotondamento|riscosso|di cui|shopper|sacchett[oi]|vendita|buon[oi] (pasto|spesa|sconto))\b|^(data|ora|cassa|operatore|euro)\b|^(bust[ae]|bors[ae])( (bio|spesa|compost|biodegr|riutil|ortofrutta|grande|piccola|media)|$)|\d{2}[\/.-]\d{2}[\/.-]\d{2,4}/;
const PREZZO=/^(.*?)(?:^|\s|€)\s*(-?\s?\d{1,4}[.,]\d{2}-?)\s*(?:€|eur)?\s*[*#]?\s*(?:[A-Z]{1,2}\d?)?\s*[*#]?$/i;
const num=t=>parseFloat(String(t).replace(/\s/g,'').replace(',','.'));
/* toglie dalla descrizione IVA, codici, formati e quantità; restituisce nome e numero di confezioni */
function descr(t){
  let q=1,m,prima;t=t.trim();
  if(m=t.match(/^(\d{1,3})\s*(?:pz\.?|n[r.]*)?\s*[x×*]\s*(?:€\s*)?\d+[.,]\d{2}(?:\s*€)?(?=\s|$)/i)||t.match(/^(\d{1,2})\s*(?:pz\.?|[x×])\s+(?=\D)/i)||t.match(/^(\d{1,2})[x×](?=[a-zà-ù]{3})/i)){q=+m[1];t=t.slice(m[0].length)}
  t=t.replace(/^\s*\d+[.,]\d+\s*(kg|g|l)\b.*$/i,'').replace(/^[^\p{L}\p{N}]+/u,'').replace(/^\d{5,14}\s+/,'');
  do{prima=t;
    if(m=t.match(/\s+\d+[.,]\d{2}\s*€?\s*[x×*]\s*(\d{1,3})$/i)||t.match(/\s+(\d{1,3})\s*[x×*]\s*€?\s*\d+[.,]\d{2}\s*€?$/i)||t.match(/\s+(\d{1,2})\s+€?\s*\d+[.,]\d{2}$/)){q=+m[1];t=t.slice(0,m.index)}
    t=t.replace(/\s+\d{1,2}([.,]\d{1,2})?\s*%$/,'').replace(/\s+\*?VI\*?$/,'').replace(/\s*€$/,'').replace(/\s+\d{5,14}$/,'')
      .replace(/\s+(?:(?:kg|gr?|lt?|ml|cl)\.?\s?\d+([.,]\d+)?|\d+([.,]\d+)?\s?(?:kg|gr?|lt?|ml|cl|pz)\.?)$/i,'').trim();
  }while(t!==prima);
  return {n:/[a-zà-ù]{3}/i.test(t)?t:'',q:Math.max(1,q)};
}
function parseLocal(txt){
  const m=new Map();let sopra='',ultimo=null,attesa=null;
  for(let line of String(txt).slice(0,60000).split(/\r?\n/)){
    line=line.slice(0,200).replace(/\s+/g,' ').trim();if(!line)continue;
    if(SKIP.test(norm(line))){sopra='';ultimo=attesa=null;continue}
    /* "2 x 0,79" da sola: vale per il prodotto vicino che costa proprio 2 × 0,79 */
    const qt=line.match(/^(\d{1,3})\s*(?:pz\.?|n[r.]*)?\s*[x×*]\s*(?:€\s*)?(\d+[.,]\d{2})\s*€?$/i);
    if(qt){const tot=qt[1]*num(qt[2]);if(ultimo&&Math.abs(ultimo.p-tot)<.011){ultimo.x.q+=qt[1]-1;ultimo=null}else attesa={q:+qt[1],tot};continue}
    const r=line.match(PREZZO);
    if(!r){sopra=/[a-zà-ù]{3}/i.test(line)&&!/^\d+[.,]\d+ ?(kg|g|l)\b/i.test(line)?line:'';continue}
    if(/-/.test(r[2]))continue; /* sconto */
    let {n,q}=descr(r[1]);const p=num(r[2]);
    if(!n&&sopra&&r[1].trim())n=descr(sopra).n; /* nome sulla riga sopra, qui solo quantità o peso */
    sopra='';if(!n)continue;
    if(q===1&&attesa&&Math.abs(attesa.tot-p)<.011)q=attesa.q;attesa=null;
    n=cap(n.toLowerCase());let x=m.get(n);
    if(x)x.q+=q;else{const k=matchKey(n);m.set(n,x={n,o:r[1].trim(),k,c:catFor(k,n),v:guessV(n,k),q})}
    ultimo=q===1?{x,p}:null;
  }
  return [...m.values()].map(x=>({...x,sel:x.v!=='no'}));
}
/* ---------- Negozio e riconoscimento dei prodotti ---------- */
function trovaNegozio(t){
  const righe=String(t).slice(0,60000).split('\n').map(r=>norm(r).replace(/\bsoc(ieta|\.)? ?coop(erativa|\.)?/g,' ').replace(/\s+/g,' ').trim()).filter(r=>r&&!PREZZO.test(r));
  for(const r of righe)for(const id in NEGOZI)if(NEGOZI[id][1].test(r))return id;
  return '';
}
const marchi=id=>id?NEGOZI[id][2].split('|').filter(Boolean):[];
/* parole che contano in un nome, senza "veg", formati e marchi del negozio (nella ricerca il marchio è un campo a parte) */
const VUOTE=new Set('con per del dei dal dello della delle degli alla alle allo agli gusto tipo conf pezzi fresco fresca freschi fresche senza'.split(' '));
function chiavi(n,neg){
  let t=` ${parole(n)} `;for(const m of [NEGOZI[neg]?.[0],...marchi(neg)])if(m)t=t.replaceAll(` ${parole(m)} `,' ');
  return [...new Set(t.replace(new RegExp(`\\b(${VEGW})\\b`,'g'),' ').split(' ').filter(w=>w.length>2&&!/\d/.test(w)&&!VUOTE.has(w)))].slice(0,5);
}
const radice=w=>w.length>4?w.slice(0,-1):w;
/* tutte le parole dello scontrino devono esserci nel nome del prodotto; quelle abbreviate col punto bastano come inizio */
function combacia(n,k,r){
  const p=parole(r.name+' '+(r.brand||'')).split(' '),corte=new Set((norm(n).match(/[a-z]{3,}(?=\.)/g)||[]));
  return k.every(w=>p.some(x=>w.length>4||corte.has(w)?x.startsWith(radice(w)):x===w||(x.length===w.length&&x.slice(0,-1)===w.slice(0,-1))));
}
const gruppo=k=>`(${k.map(w=>w.length>4?`(${w} OR ${radice(w)}*)`:`${w}*`).join(' AND ')})`;
function delNegozio(id){
  if(!id)return '';const n=NEGOZI[id][0],nomi=[...new Set([n,n.toLowerCase(),n.toUpperCase()])],m=[...new Set([...nomi,slug(n),...marchi(id).flatMap(b=>[b,slug(b)])])];
  return ` AND (stores:(${nomi.map(x=>`"${x}"`).join(' OR ')}) OR brands:(${m.map(x=>`"xx:${x}"`).join(' OR ')}))`;
}
const diversi=l=>{const m=new Map();for(const r of l){const k=[parole(r.name),parole(r.brand),r.v,r.ns].join('|');if(!m.has(k))m.set(k,r)}return [...m.values()]};
const prodotti=l=>l.map(p=>fromOFF(p,String(p.code)));
/* confronta una riga con i prodotti trovati: il verdetto cambia solo se tutti quelli che combaciano sono d'accordo */
function abbina(x,trovati,neg){
  const n=x.base.n,k=chiavi(n,neg),veg=VEG.test(parole(n));let c=trovati.filter(r=>combacia(n,k,r));
  if(veg){const v=c.filter(r=>r.v==='si'||VEG.test(parole(r.name)));if(v.length)c=v}
  /* Nutri-Score: solo se il negozio è noto e i prodotti con questo nome hanno tutti la stessa lettera */
  const pari=c.filter(r=>r.ns&&chiavi(r.name,neg).length<=k.length+(k.length>1?1:0));
  if(neg&&pari.length&&pari.every(r=>r.ns===pari[0].ns))x.ns=nsDi(pari[0]);
  x.nu=trovaValori(n,trovati,neg,x.ns);
  c.sort((a,b)=>a.name.length-b.name.length);x.sim=diversi(c).slice(0,6);if(x.base.v==='si')return; /* già certo: serviva solo il punteggio */
  const certi=c.filter(r=>r.v!=='nd'),tutti=v=>certi.every(r=>r.v===v);
  /* un solo prodotto simile non basta, a meno che il nome sia proprio quello */
  const uno=certi.length===1&&!veg&&chiavi(certi[0].name,neg).length!==k.length;
  if(uno||certi.length<(neg?1:3)||!(veg||k.length>1)){if(certi.length&&!x.v)x.v='forse';return}
  if(tutti('si'))x.v=x.base.v==='no'?'forse':'si';
  else if(tutti('no'))x.v=veg?'forse':'no';
  else{x.v='forse';return}
  if(neg&&k.length>1&&new Set(c.map(r=>parole(r.name))).size===1){x.n=c[0].name;x.da=c[0].brand;x.k=matchKey(x.n)||x.base.k;x.c=catFor(x.k,x.n)}
}
/* correzioni fatte a mano: "negozio|nome sullo scontrino" → nome, verdetto e categoria giusti */
const chiaveN=(neg,x)=>`${neg}|${parole(x.base.n)}`;
function impara(l,{n,v,c,ns,nu}){const m=LS.get('dv:nomi')||{};delete m[l];m[l]={n,v,c,...(ns?{ns}:{}),...(nu?{nu}:{})};const k=Object.keys(m);for(const x of k.slice(0,Math.max(0,k.length-500)))delete m[x];LS.set('dv:nomi',m)}
let giroR=0;
async function riconosci(){
  const giro=++giroR,neg=S.neg,noti=LS.get('dv:nomi')||{};
  for(const x of S.review){
    if(!x.mano){
      const m=noti[chiaveN(neg,x)]||noti[chiaveN('',x)];Object.assign(x,x.base,{sim:null,da:'',noto:false,ns:null,nu:null});
      if(typeof m?.n==='string'){const k=matchKey(m.n);Object.assign(x,{n:m.n,k,v:['si','forse','no'].includes(m.v)?m.v:guessV(m.n,k),c:CATS.includes(m.c)?m.c:catFor(k,m.n),ns:LETTERA.test(m.ns?.g)?m.ns:null,nu:valide(m.nu?.v)?m.nu:null,noto:true})}
    }
    if(!x.tocco)x.sel=x.v!=='no';
  }
  /* prima i nomi "veg." e quelli dubbi, poi (se il negozio è noto) gli altri per il Nutri-Score: al massimo due richieste per scontrino */
  const peso=x=>VEG.test(parole(x.base.n))?0:x.v==='si'?3:x.v==='no'?2:1;
  const dubbi=S.review.filter(x=>!x.mano&&!x.noto&&(neg||(x.v!=='si'&&x.v!=='no'))&&chiavi(x.base.n,neg).length).sort((a,b)=>peso(a)-peso(b)).slice(0,24);
  drawReview(dubbi.length?'Riconoscimento dei prodotti…':'');if(!dubbi.length)return;
  const blocchi=[dubbi.slice(0,12),dubbi.slice(12)].filter(b=>b.length);
  const esiti=await Promise.all(blocchi.map(b=>offCerca(`(${b.map(x=>gruppo(chiavi(x.base.n,neg))).join(' OR ')})${delNegozio(neg)}`,100)));
  if(giro!==giroR||!S.review.length)return;
  blocchi.forEach((b,i)=>{if(!esiti[i])return;const t=prodotti(esiti[i]);for(const x of b)if(!x.mano){abbina(x,t,neg);if(!x.tocco)x.sel=x.v!=='no'}});
  drawReview('',esiti.includes(undefined));
}
const VOCE={si:['vegano','ok'],forse:['da verificare','meh'],no:['non vegano','bad']};
const voce=v=>`<b class="${VOCE[v]?.[1]||'boh'}">${VOCE[v]?.[0]||'senza verdetto'}</b>`;
function drawReview(attesa,senzaRete){
  const l=S.review;$('#rrev').hidden=!l.length;$('#impvia').hidden=!!l.length;if(!l.length)return;$('#rtxtbox').hidden=true;
  rStat(attesa||`${l.length===1?'1 prodotto trovato':`${l.length} prodotti trovati`}. Togli la spunta a quelli che non vuoi aggiungere. Per correggere, tocca la matita.${senzaRete?' Open Food Facts non risponde: controlla tu i prodotti da verificare.':''}`,!!attesa);
  $('#rneg').value=S.neg;
  $('#revlist').innerHTML=l.map((x,i)=>`<li><label><input type="checkbox" data-i="${i}" ${x.sel?'checked':''}><span>${esc(x.n)}${x.q>1?` ×${x.q}`:''}<span class="o">${voce(x.v)}${esc([x.da,x.mano?'corretto da te':x.noto?'come l\'altra volta':''].filter(Boolean).map(t=>' · '+t).join(''))}</span>${parole(x.n)!==parole(x.o)?`<span class="o">${esc(x.o)}</span>`:''}</span></label><button class="ico" type="button" data-m="${i}" aria-label="Modifica ${esc(x.n)}"><svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg></button></li>`).join('');
  updRadd();
}
function showReview(list,testo){
  S.neg=trovaNegozio(testo)||(correggendo?S.neg:'');correggendo=false;
  S.review=list.map(x=>({...x,base:{n:x.n,k:x.k,c:x.c,v:x.v}}));riconosci();
}
let correggendo=false; /* si sta ritoccando il testo letto: il negozio scelto resta */
$('#rneg').innerHTML=`<option value="">Non indicato</option>`+Object.entries(NEGOZI).sort((a,b)=>a[1][0].localeCompare(b[1][0],'it')).map(([id,n])=>`<option value="${id}">${esc(n[0])}</option>`).join('');
$('#rneg').addEventListener('change',e=>{S.neg=NEGOZI[e.target.value]?e.target.value:'';riconosci()});
function updRadd(){const n=S.review.filter(x=>x.sel).length;$('#b-radd').textContent=`Aggiungi ${n} alla dispensa`;$('#b-radd').disabled=!n}
$('#revlist').addEventListener('change',e=>{const i=e.target.dataset.i;if(i!==undefined){Object.assign(S.review[i],{sel:e.target.checked,tocco:true});updRadd()}});
$('#revlist').addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;const x=S.review[b.dataset.m];
  apriModifica(x,{neg:S.neg,sim:x.sim,orig:x.o},r=>{
    Object.assign(x,r,{k:matchKey(r.n)||(r.n===x.n?x.k:null),da:'',mano:true});if(!x.tocco)x.sel=x.v!=='no';
    impara(chiaveN(S.neg,x),r);drawReview();$(`#revlist [data-m="${S.review.indexOf(x)}"]`)?.focus();
  });
});
$('#b-radd').addEventListener('click',()=>{const scelti=S.review.filter(x=>x.sel).map(x=>({...x,l:chiaveN(S.neg,x)})),n=addItems(scelti);giroR++;S.review=[];$('#rrev').hidden=true;$('#impvia').hidden=false;$('#rtxtbox').hidden=true;$('#rtxt').value='';rStat('');$('#imp').close();mostra('casa');toast(n===1?[cap(scelti[0].n),'Prodotto aggiunto alla dispensa']:`${n} prodotti aggiunti alla dispensa`)});
$('#b-impx').addEventListener('click',()=>$('#imp').close());
$('#imp').addEventListener('close',()=>{if(!S.review.length)$('#impvia').hidden=false});
$('#b-rcancel').addEventListener('click',()=>{giroR++;S.review=[];$('#rrev').hidden=true;$('#impvia').hidden=false;rStat('')});
function receiptText(t){
  if(!t.trim()){rStat('Incolla prima il testo dello scontrino.');return}
  const l=parseLocal(t);l.length?showReview(l,t):rStat('Nessuna riga con un prezzo: controlla il testo incollato.');
}

/* ---------- Finestra di modifica: righe dello scontrino e prodotti in dispensa ---------- */
const ed={el:$('#edit'),v:null,neg:'',sim:[],salva:null,giro:0};
function edQ(){$('#edq').textContent=ed.q;$('#b-qm').disabled=ed.q<2}
for(const [id,d] of [['b-qm',-1],['b-qp',1]])$('#'+id).addEventListener('click',()=>{ed.q=Math.min(99,Math.max(1,ed.q+d));edQ()});
$('#b-finito').addEventListener('click',()=>{const it=ed.casa;ed.el.close();finisci(it,true)});
$('#b-ricompra').addEventListener('click',()=>{const it=ed.casa;ed.el.close();finitoDaRicomprare(it)});
$('#b-inlista').addEventListener('click',()=>{const it=ed.casa;ed.el.close();inLista(it)});
function edV(v){ed.v=v;for(const b of $$('#edv button'))b.setAttribute('aria-pressed',b.dataset.v===v)}
/* lettera scelta; senza, resta la stima per gli alimenti semplici */
function edNs(ns){
  ed.ns=ns||null;for(const b of $$('#edns button'))b.setAttribute('aria-pressed',b.dataset.l===ed.ns?.g);
  const n=$('#edn').value,s=ed.ns?null:stima(n,matchKey(n));
  $('#ednt').textContent=ed.ns?(ed.ns.t?`Lettera di «${ed.ns.t}», da Open Food Facts.`:'Lettera scelta da te.'):s?`Stima: il ${s.t} ha la lettera ${s.g.toUpperCase()}. Se sulla confezione ne vedi un'altra, toccala.`:'Tocca la lettera che vedi sulla confezione, oppure cerca il prodotto in «Modifica».';
}
/* valori del prodotto scelto; senza, i valori medi se il nome è di un alimento semplice */
function edNu(nu){
  ed.nu=nu||null;const n=ed.nu||medi($('#edn').value);$('#ednubox').hidden=!n&&!ed.casa;
  $('#ednu').innerHTML=n?tabella(n)+`<p class="note">${esc(fonteNu(n))}</p>`:'<p class="note">Mancano i valori di questo prodotto.</p><button class="btn" type="button" id="b-ednu">Cerca il prodotto</button>';
}
$('#ednu').addEventListener('click',e=>{if(!e.target.closest('#b-ednu'))return;$('#edmod').open=true;$('#b-edcerca').click();$('#edn').scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'})});
function edSim(l,msg=''){
  ed.sim=l||[];$('#edsim').innerHTML=(msg?`<p class="note">${esc(msg)}</p>`:'')+(ed.sim.length?`<p class="edl">Quale di questi?</p>`+ed.sim.map((r,i)=>`<button class="simile" type="button" data-s="${i}"><span>${esc(r.name)}</span><span class="o">${voce(r.v)}${r.brand?' · '+esc(r.brand):''}${r.ns?` · Nutri-Score ${esc(r.ns.toUpperCase())}`:''}${r.nu?` · ${fmt(r.nu.v[0])} kcal`:''}</span></button>`).join(''):'');
}
function apriModifica(x,{neg='',sim=null,orig='',titolo='Modifica prodotto',nota='',ok='Salva',casa=null},salva){
  $('#edh').textContent=titolo;$('#b-edok').textContent=ok;$('#edtop').hidden=!casa;ed.casa=casa;ed.q=casa?.q||1;edQ();
  /* in dispensa vengono prima i valori e la modifica resta chiusa; negli altri casi si apre per correggere */
  $('#edmod').open=!casa;$('#edmod').classList.toggle('fisso',!casa);$('#edform').insertBefore($('#edmod'),$(casa?'#edpiede':'#ednubox'));
  Object.assign(ed,{neg,salva});ed.giro++;$('#edn').value=x.n;edV(x.v);ed.nome=parole(x.n);ed.nsMio=ed.nuMio=false;edNs(LETTERA.test(x.ns?.g)?x.ns:null);edNu(valide(x.nu?.v)?x.nu:null);$('#edc').value=CATS.includes(x.c)?x.c:'Altro';
  $('#edo').textContent=nota||(orig?`Sullo scontrino: ${orig}`:'');$('#edo').hidden=!$('#edo').textContent;edSim(sim);ed.el.showModal();ed.el.scrollTop=0;
  if(!calm())ed.el.animate([{transform:'translateY(100%)'},{transform:'translateY(0)'}],{duration:340,easing:'cubic-bezier(.2,.9,.3,1)'});
}
$('#edns').innerHTML=[...'abcde'].map(l=>`<button type="button" data-l="${l}" aria-label="${l.toUpperCase()}">${bollo({g:l})}</button>`).join('');
$('#edc').innerHTML=CATS.map(c=>`<option>${esc(c)}</option>`).join('');
$('#edv').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)edV(b.dataset.v)});
$('#edns').addEventListener('click',e=>{const l=e.target.closest('[data-l]')?.dataset.l;if(l){edNs(ed.ns?.g===l?null:{g:l,da:'u',t:''});ed.nsMio=true}});
/* un altro nome è un altro prodotto: punteggio e valori di prima non valgono più, a meno che li abbia scelti adesso chi usa l'app */
$('#edn').addEventListener('input',()=>{const suo=parole($('#edn').value)===ed.nome;edNs(ed.nsMio||suo?ed.ns:null);edNu(ed.nuMio||suo?ed.nu:null)});
$('#edsim').addEventListener('click',e=>{
  const b=e.target.closest('[data-s]');if(!b)return;const r=ed.sim[b.dataset.s],k=matchKey(r.name);
  $('#edn').value=r.name;edV(r.v==='nd'?null:r.v);edNs(nsDi(r));edNu(nuDi(r));ed.nsMio=ed.nuMio=true;const c=catFor(k,r.name);if(c!=='Altro')$('#edc').value=c;
  for(const x of $$('#edsim .simile'))x.setAttribute('aria-pressed',x===b);
});
$('#b-edcerca').addEventListener('click',async()=>{
  const n=$('#edn').value,k=chiavi(n,ed.neg),giro=++ed.giro;if(!k.length){edSim([],'Scrivi almeno una parola del nome.');return}
  edSim([],'Ricerca su Open Food Facts…');
  let dove=ed.neg,l=await offCerca(gruppo(k)+delNegozio(dove),12);
  if(l&&!l.length&&dove&&giro===ed.giro){dove='';l=await offCerca(gruppo(k),12)}
  if(giro!==ed.giro)return;
  const veg=VEG.test(parole(n)),voto=r=>(combacia(n,k,r)?0:2)+(veg&&r.v!=='si'?1:0);
  edSim(l&&diversi(prodotti(l)).sort((a,b)=>voto(a)-voto(b)).slice(0,8),!l?guasto():!l.length?'Nessun prodotto con questo nome: prova con meno parole.':ed.neg&&!dove?`Niente tra i prodotti ${NEGOZI[ed.neg][0]}: ecco quelli di altri negozi.`:'');
});
$('#edform').addEventListener('submit',e=>{
  e.preventDefault();const n=cap($('#edn').value);if(!n){$('#edn').focus();return}
  const k=matchKey(n);ed.giro++;ed.el.close();ed.salva({n,v:ed.v||guessV(n,k),c:$('#edc').value,ns:ed.nsMio||parole(n)===ed.nome?ed.ns:null,nu:ed.nuMio||parole(n)===ed.nome?ed.nu:null});
});
$('#b-edx').addEventListener('click',()=>ed.el.close());
ed.el.addEventListener('click',e=>{if(e.target===ed.el)ed.el.close()});
/* ---------- Finestra dal basso: si chiude trascinandola giù, come nelle app ----------
   Solo col dito e solo se il contenuto è già in cima: altrimenti il dito fa scorrere il contenuto.
   Chiudere così vale come "Annulla". Nei campi di testo il dito serve a scrivere: lì non si trascina */
function trascinaGiu(dlg){
  let g=null,fine=-1e9;
  dlg.addEventListener('touchstart',e=>{
    const t=e.touches[0];g=e.touches.length===1&&!e.target.closest('input,textarea,select')?{x:t.clientX,y:t.clientY,cima:dlg.scrollTop<=0,mio:null,d:0,v:0,t:e.timeStamp}:null;
  },{passive:true});
  dlg.addEventListener('touchmove',e=>{
    if(!g)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(g.mio===null){if(Math.hypot(dx,dy)<6)return;g.mio=g.cima&&dy>Math.abs(dx);if(g.mio)for(const a of dlg.getAnimations())a.cancel()}
    if(!g.mio)return;if(e.cancelable)e.preventDefault();
    const d=dy>0?dy:dy/4,dt=Math.max(8,e.timeStamp-g.t);g.v=.7*(d-g.d)/dt+.3*g.v;g.d=d;g.t=e.timeStamp;
    dlg.style.transform=`translateY(${d}px)`;dlg.style.setProperty('--b',Math.max(0,1-d/dlg.offsetHeight).toFixed(3));
  },{passive:false});
  const lascia=e=>{
    if(!g?.mio){g=null;return}
    const {d}=g,h=dlg.offsetHeight,v=e.timeStamp-g.t>120?0:g.v;g=null;fine=e.timeStamp; /* fermo prima di lasciare: non è un colpo */
    const pulisci=()=>{dlg.style.transform='';dlg.style.removeProperty('--b')};
    if(d>Math.min(120,h*.25)||(v>.5&&d>30)){
      if(calm()){dlg.close();pulisci();return}
      const a=dlg.animate([{transform:`translateY(${d}px)`},{transform:`translateY(${h}px)`}],{duration:Math.max(120,Math.min(260,(h-d)/Math.max(v,1.2))),easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
      dlg.style.setProperty('--b',0);a.finished.then(()=>{dlg.close();pulisci();a.cancel()},()=>{});
    }else{pulisci();if(!calm())dlg.animate([{transform:`translateY(${d}px)`},{transform:'translateY(0)'}],{duration:340,easing:'cubic-bezier(.2,1.1,.3,1.1)'})}
  };
  dlg.addEventListener('touchend',lascia);dlg.addEventListener('touchcancel',lascia);
  /* il dito che ha trascinato non deve anche premere un pulsante o il fondo */
  dlg.addEventListener('click',e=>{if(e.timeStamp-fine<400){e.stopPropagation();e.preventDefault()}},true);
}
trascinaGiu(ed.el);
ed.el.addEventListener('close',()=>{ed.giro++});
addEventListener('hashchange',()=>{for(const d of [ed.el,$('#agg'),$('#imp')])if(d.open)d.close()});
function modificaDispensa(it){
  if(!it)return;
  apriModifica(it,{casa:it,titolo:it.n,neg:negDi(it)},r=>{
    const id='p'+slug(r.n),altro=id!==it.id&&S.pantry.get(id),nuovo={...it,...r,id,k:matchKey(r.n)||(r.n===it.n?it.k:null),q:ed.q+(altro?altro.q||1:0),nv:r.n===it.n?it.nv:0};
    if(it.l)impara(it.l,r);
    S.pantry.delete(it.id);store.put('pantry',nuovo);
    toast([r.n,'Prodotto modificato'],'Annulla',()=>{S.pantry.delete(id);store.put('pantry',...[it,altro].filter(Boolean))});
  });
}
$('#b-rtxt').addEventListener('click',()=>{$('#rtxtbox').hidden=!$('#rtxtbox').hidden;if(!$('#rtxtbox').hidden)$('#rtxt').focus()});
$('#b-rgo').addEventListener('click',()=>receiptText($('#rtxt').value));
$('#b-rpdf').addEventListener('click',()=>$('#f-rpdf').click());
async function readPdf(file){
  if(!window.pdfjsLib){await loadScript(PDFW);await loadScript(PDFJS);window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW}
  const doc=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,enableXfa:false}).promise;
  let text='';
  for(let p=1;p<=Math.min(doc.numPages,4);p++){
    /* ricompone le righe dalla posizione: alcuni PDF scrivono prima tutti i nomi e poi tutti i prezzi */
    const tc=await (await doc.getPage(p)).getTextContent(),righe=[];
    for(const it of tc.items){
      if(!it.str.trim())continue;const [,,,h,x,y]=it.transform;
      let r=righe.find(r=>Math.abs(r.y-y)<=2.5);if(!r)righe.push(r={y,t:[]});r.t.push({x,h:Math.abs(h)||8,w:it.width,s:it.str});
    }
    for(const r of righe.sort((a,b)=>b.y-a.y)){
      let fine=null;for(const t of r.t.sort((a,b)=>a.x-b.x)){text+=(fine!==null&&t.x-fine>t.h*.12?' ':'')+t.s;fine=t.x+t.w}
      text+='\n';
    }
  }
  return text;
}

/* ---------- Foto dello scontrino: il testo si legge sul telefono, la foto non viene inviata ---------- */
const tela=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return [c,c.getContext('2d',{willReadFrequently:true})]};
const grigi=d=>{const l=new Uint8Array(d.length/4);for(let i=0,j=0;j<l.length;i+=4,j++)l[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;return l};
/* cerca la carta: la zona chiara più grande della miniatura (soglia di Otsu). Dà il riquadro (0–1) e la sagoma, per cancellare lo sfondo */
function trovaCarta(src,W,H){
  const w=150,h=Math.max(1,Math.round(H*w/W)),n=w*h,[,g]=tela(w,h);g.drawImage(src,0,0,w,h);
  const px=g.getImageData(0,0,w,h).data,l=grigi(px),ist=new Array(256).fill(0);let tot=0;for(const v of l){ist[v]++;tot+=v}
  let sotto=0,cont=0,meglio=0,soglia=128;
  for(let i=0;i<256;i++){cont+=ist[i];sotto+=i*ist[i];if(!cont||cont===n)continue;const v=cont*(n-cont)*(sotto/cont-(tot-sotto)/(n-cont))**2;if(v>meglio){meglio=v;soglia=i}}
  const visti=new Uint8Array(n);let top=[];
  for(let i=0;i<n;i++){
    if(visti[i]||l[i]<=soglia)continue;
    const zona=[i];visti[i]=1;
    for(let k=0;k<zona.length;k++){const p=zona[k],x=p%w;for(const [q,ok] of [[p-1,x>0],[p+1,x<w-1],[p-w,p>=w],[p+w,p<n-w]])if(ok&&!visti[q]&&l[q]>soglia){visti[q]=1;zona.push(q)}}
    if(zona.length>top.length)top=zona;
  }
  if(top.length<n*.08)return INTERA;
  /* una parte in ombra resta carta: la zona si allarga dove la luce cambia poco a poco e si ferma ai bordi netti
     e dove cambia il colore (la carta in ombra resta grigia, un tavolo di legno no).
     Prima massimo e poi minimo 3×3, così le scritte non fanno da ostacolo */
  const filtro=(v,f)=>v.map((_,p)=>{const x=p%w,y=p/w|0;let r=v[p];for(let j=Math.max(0,y-1);j<=Math.min(h-1,y+1);j++)for(let i=Math.max(0,x-1);i<=Math.min(w-1,x+1);i++)r=f(r,v[j*w+i]);return r});
  const m=filtro(filtro(l,Math.max),Math.min),dentro=new Uint8Array(n);
  const colore=p=>{const [r,v,b]=px.subarray(p*4,p*4+3),M=Math.max(r,v,b);return M?(M-Math.min(r,v,b))/M:0};
  let tinta=0;for(const p of top){dentro[p]=1;tinta+=colore(p)/top.length}
  for(let k=0;k<top.length;k++){const p=top[k],x=p%w;for(const [q,ok] of [[p-1,x>0],[p+1,x<w-1],[p-w,p>=w],[p+w,p<n-w]])if(ok&&!dentro[q]&&Math.abs(m[q]-m[p])<=9&&colore(q)<=tinta+.15){dentro[q]=1;top.push(q)}}
  /* sagoma piena: tutto ciò che sta tra i bordi della zona, per riga o per colonna */
  const sx=new Array(h).fill(w),dx=new Array(h).fill(-1),su=new Array(w).fill(h),giu=new Array(w).fill(-1);
  for(const p of top){const x=p%w,y=p/w|0;sx[y]=Math.min(sx[y],x);dx[y]=Math.max(dx[y],x);su[x]=Math.min(su[x],y);giu[x]=Math.max(giu[x],y)}
  const [sagoma,k]=tela(w,h),im=k.createImageData(w,h);
  for(let p=0;p<n;p++){const x=p%w,y=p/w|0;if((x>=sx[y]&&x<=dx[y])||(y>=su[x]&&y<=giu[x]))im.data[p*4+3]=255}
  k.putImageData(im,0,0);
  const usate=a=>[a.findIndex(v=>v>=0),a.length-[...a].reverse().findIndex(v=>v>=0)],[x0,x1]=usate(giu),[y0,y1]=usate(dx);
  return {r:[x0/w,y0/h,(x1-x0)/w,(y1-y0)/h],sagoma};
}
const INTERA={r:[0,0,1,1],sagoma:null};
/* carta ritagliata, girata e in bianco e nero. La soglia è la media locale della sola carta: elimina ombre e inchiostro sbiadito */
function pulisciFoto(src,{r:[a,b,c,d],sagoma},gradi,largo){
  const W=src.width||src.naturalWidth,H=src.height||src.naturalHeight,sw=W*c,sh=H*d,quarto=Math.round(gradi/90)*90,lato=quarto%180!==0;
  const s=Math.min(largo/(lato?sh:sw),largo*3.5/(lato?sw:sh)),[cv,g]=tela((lato?sh:sw)*s,(lato?sw:sh)*s),w=cv.width,h=cv.height;
  g.imageSmoothingQuality='high';g.translate(w/2,h/2);g.rotate(gradi*Math.PI/180);g.scale(s,s);g.translate(-W*(a+c/2),-H*(b+d/2));
  g.drawImage(src,0,0);if(sagoma){g.globalCompositeOperation='destination-in';g.drawImage(sagoma,0,0,W,H)}
  const im=g.getImageData(0,0,w,h),o=im.data,l=grigi(o),R=Math.round(w/28),w1=w+1,S=new Uint32Array(w1*(h+1)),N=new Uint32Array(w1*(h+1));
  for(let y=0,i=0;y<h;y++){let t=0,n=0;for(let x=0;x<w;x++,i++){if(o[i*4+3]>250){t+=l[i];n++}const q=(y+1)*w1+x+1;S[q]=S[q-w1]+t;N[q]=N[q-w1]+n}}
  for(let y=0,i=0;y<h;y++){const e=Math.max(0,y-R)*w1,f=Math.min(h,y+R+1)*w1;for(let x=0;x<w;x++,i++){
    const p=Math.max(0,x-R),q=Math.min(w,x+R+1),n=N[f+q]-N[e+q]-N[f+p]+N[e+p],m=n?(S[f+q]-S[e+q]-S[f+p]+S[e+p])/n:0;
    o[i*4]=o[i*4+1]=o[i*4+2]=o[i*4+3]>250&&l[i]<m*.86?0:255;o[i*4+3]=255;
  }}
  g.putImageData(im,0,0);return cv;
}
/* di quanto è storto il testo: con l'angolo giusto le righe scure e quelle vuote si alternano nettamente */
function pendenza(cv){
  const {width:w,height:h}=cv,d=cv.getContext('2d').getImageData(0,0,w,h).data,X=[],Y=[];
  for(let i=0;i<w*h;i++)if(!d[i*4]){X.push(i%w-w/2);Y.push(i/w|0)}
  const voto=gr=>{const t=Math.tan(gr*Math.PI/180),m=Math.ceil(w*Math.abs(t)/2)+1,b=new Float64Array(h+2*m+1);for(let i=0;i<X.length;i++)b[Math.round(Y[i]+X[i]*t)+m]++;let v=0;for(let i=1;i<b.length;i++)v+=(b[i]-b[i-1])**2;return v};
  const cerca=(da,a,passo)=>{let top=0,vt=-1;for(let g=da;g<=a+1e-9;g+=passo){const v=voto(g);if(v>vt){vt=v;top=g}}return top};
  const g=cerca(-10,10,.5);return cerca(g-.4,g+.4,.1);
}
/* errori tipici della lettura: "0, 95", "O,95", "4006" per "400G", "iL" per "1L" */
const correggi=t=>String(t).split('\n').map(r=>r.replace(/[|_~«»“”"]+/g,' ').replace(/(^|[\s-])[oO](?=\s?[.,]\s?\d)/g,'$10').replace(/(\d)\s?([.,])\s?(\d)\s?(\d)(?=\s*(€|eur)?\s*[*#]?\s*[A-Z]?\d?\s*$)/i,'$1$2$3$4')
  .replace(/\b([1-9]\d?0)6(?=\s+\d)/g,'$1G').replace(/\s[1iIl]{1,2}[lL](?=\s+\d)/g,' 1L').trim()).filter(Boolean).join('\n');
async function leggiFoto(file){
  const src=await apriFoto(file),W=src.width||src.naturalWidth,H=src.height||src.naturalHeight,carta=trovaCarta(src,W,H);
  await loadScript(OCR);
  let giro='';
  const lettore=await window.Tesseract.createWorker('ita',1,{workerPath:OCR.replace('tesseract.min','worker.min'),logger:m=>{if(m.status==='recognizing text')rStat(`Lettura dello scontrino${giro}… ${Math.round(m.progress*100)}%`,true)}});
  try{
    await lettore.setParameters({tessedit_pageseg_mode:'6'});
    /* se la carta è più larga che alta può essere fotografata di traverso; se non esce niente si prova la foto intera */
    const prove=(W*carta.r[2]>H*carta.r[3]?[0,90,270]:[0]).map(g=>[carta,g]);if(carta!==INTERA)prove.push([INTERA,0]);
    let testo='',voto=-1;
    for(const [c,g] of prove){
      const dritta=pulisciFoto(src,c,g+pendenza(pulisciFoto(src,c,g,650)),1300),{data}=await lettore.recognize(dritta);
      const t=correggi(data.text),n=parseLocal(t).length;
      if(n*data.confidence>voto){voto=n*data.confidence;testo=t}
      if(n&&data.confidence>=60)break;
      giro=', nuovo tentativo';
    }
    return testo;
  }finally{lettore.terminate();src.close?.()}
}
/* il tipo si decide dal contenuto, non dal nome: passano solo PDF e immagini a pixel (niente SVG, che può contenere codice) */
async function tipoFile(f){
  const t=String.fromCharCode(...new Uint8Array(await f.slice(0,1024).arrayBuffer()));
  return t.includes('%PDF-')?'pdf':/^(\xff\xd8\xff|\x89PNG\r\n|GIF8|BM|RIFF[^]{4}WEBP|[^]{4}ftyp)/.test(t)?'foto':null;
}
async function importa(f){
  if(!f)return;
  if(f.size>30e6){rStat('Questo file è troppo grande: il massimo è 30 MB.');return}
  let tipo=null;try{tipo=await tipoFile(f)}catch{}
  if(!tipo){rStat('Questo file non si può aprire: scegli un PDF o un\'immagine JPEG, PNG o WebP.');return}
  const pdf=tipo==='pdf';
  const tasti=$$('#imp-acts button');if(tasti[0].disabled)return;
  tasti.forEach(b=>b.disabled=true);$('#rrev').hidden=true;$('#impvia').hidden=false;S.review=[];giroR++;correggendo=false;
  rStat(pdf?'Apertura del PDF…':'Preparazione della foto. La prima volta si scaricano circa 3 MB…',true);
  try{
    const t=pdf?await readPdf(f):await leggiFoto(f),l=parseLocal(t);
    $('#rtxt').value=t;$('#rtxtbox').hidden=true;
    if(l.length)showReview(l,t);
    else rStat(pdf?'In questo PDF non ci sono righe leggibili: prova con una foto o uno screenshot.':'I prodotti non si leggono: riprova con più luce, più da vicino e con lo scontrino ben disteso.');
  }catch{rStat(pdf?'Questo PDF non si apre: prova con uno screenshot o incolla il testo.':navigator.onLine?'Questa foto non si legge: provane un\'altra o incolla il testo.':'Per leggere la prima foto serve la connessione: riprova quando sei online.')}
  finally{tasti.forEach(b=>b.disabled=false);if(!$('#imp').open)toast(S.review.length?'Lo scontrino è pronto':'Scontrino non leggibile','Apri',()=>{nav('dispensa');$('#imp').showModal()})}
}
$('#b-rfoto').addEventListener('click',()=>$('#f-rfoto').click());
for(const id of ['#f-rfoto','#f-rpdf'])$(id).addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';importa(f)});
$('#b-rfix').addEventListener('click',()=>{giroR++;correggendo=true;$('#rtxtbox').hidden=false;$('#rrev').hidden=true;rStat('Correggi le righe sbagliate, poi tocca "Leggi lo scontrino".');$('#rtxt').focus()});

/* ---------- Schede, avvisi, avvio ---------- */
const VIEWS=['cronologia','controlla','dispensa'];
let dopoGo=null; /* cosa fare appena la scheda è cambiata */
const pos={};let tab=null;
if('scrollRestoration' in history)history.scrollRestoration='manual';
function go(t){
  if(!VIEWS.includes(t))t='controlla';
  if(t===tab)return;
  if(tab)pos[tab]=scrollY;tab=t;document.body.dataset.scheda=t;scan.close();
  for(const v of VIEWS){$('#v-'+v).hidden=v!==t;$(`[data-tab=${v}]`).setAttribute('aria-current',v===t?'page':'false')}
  window.scrollTo(0,pos[t]||0);
  if(t==='dispensa')setTimeout(suggerisciGesti,700);
  if(dopoGo){const f=dopoGo;dopoGo=null;f()}
}
/* passa dall'indirizzo, così il tasto indietro torna alla scheda precedente; top = ricomincia dall'alto */
function nav(t,top){
  if(top)pos[t]=0;
  if(t===tab)window.scrollTo({top:0,behavior:calm()?'auto':'smooth'});else location.hash=t;
}
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.tab)));
addEventListener('hashchange',()=>go(location.hash.slice(1)));
let tt;const te=$('#toast'),td={id:null,a:null,fine:-1e9};
/* l'avviso esce verso dove l'ha spinto il dito; da solo scende e svanisce */
function toastVia(dx=0,dy=0){
  clearTimeout(tt);if(te.hidden)return;
  const chiudi=()=>{te.hidden=true;te.style.translate=te.style.opacity=''};
  if(calm()){chiudi();return}
  const a=te.animate([{translate:`${dx}px ${dy}px`,opacity:+getComputedStyle(te).opacity},{translate:dx?`${Math.sign(dx)*(te.offsetWidth+60)}px 0`:`0 ${Math.max(0,dy)+28}px`,opacity:0}],{duration:dx||dy?170:220,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  td.a=a;a.onfinish=()=>{if(td.a!==a)return;td.a=null;chiudi();a.cancel()};
}
/* msg = frase, oppure [nome, frase]: il nome va in grassetto. La frase parla del "prodotto", perché genere e numero del nome non si conoscono */
function toast(msg,btn,fn,btn2,fn2){
  const [nome,frase]=Array.isArray(msg)?msg:['',msg];td.a?.cancel();td.a=null;te.style.translate=te.style.opacity='';
  $('#toastmsg').innerHTML=(nome?`<b>${esc(nome)}</b> `:'')+esc(frase);
  for(const [id,t,f] of [['#toastbtn',btn,fn],['#toastbtn2',btn2,fn2]]){const b=$(id);b.hidden=!t;if(t){b.textContent=t;b.onclick=()=>{toastVia();f()}}}
  te.hidden=false;if(!calm())te.animate([{opacity:0,translate:'0 14px',scale:.96},{opacity:1,translate:'0 0',scale:1}],{duration:260,easing:'cubic-bezier(.2,1,.3,1.15)'});
  clearTimeout(tt);te.dataset.durata=btn?6000:3200;tt=setTimeout(toastVia,+te.dataset.durata);
}
/* col dito: di lato o in giù lo manda via; un movimento piccolo lo rimette a posto e il tempo riparte */
te.addEventListener('pointerdown',e=>{if(e.isPrimary&&!td.a)Object.assign(td,{id:e.pointerId,x:e.clientX,y:e.clientY,via:false,dx:0,dy:0,v:0,t:e.timeStamp})});
te.addEventListener('pointermove',e=>{
  if(e.pointerId!==td.id)return;let dx=e.clientX-td.x,dy=e.clientY-td.y;
  if(!td.via){if(Math.hypot(dx,dy)<8)return;td.via=true;td.asse=Math.abs(dx)>Math.abs(dy)?'x':'y';clearTimeout(tt);try{te.setPointerCapture(e.pointerId)}catch{}}
  const dt=Math.max(8,e.timeStamp-td.t);td.t=e.timeStamp;
  if(td.asse==='x'){td.v=.7*(dx-td.dx)/dt+.3*td.v;td.dx=dx;te.style.translate=`${dx}px 0`;te.style.opacity=Math.max(.15,1-Math.abs(dx)/(te.offsetWidth*1.1))}
  else{dy=dy>0?dy:dy/4;td.v=.7*(dy-td.dy)/dt+.3*td.v;td.dy=dy;te.style.translate=`0 ${dy}px`;te.style.opacity=Math.max(.15,1-Math.max(0,dy)/90)}
});
function molla(e){
  if(e.pointerId!==td.id)return;td.id=null;if(!td.via)return;td.fine=e.timeStamp;
  const {dx,dy,v,asse}=td;
  if(asse==='x'&&(Math.abs(dx)>te.offsetWidth*.3||(Math.abs(v)>.5&&Math.sign(v)===Math.sign(dx)))){toastVia(dx,0);return}
  if(asse==='y'&&(dy>26||v>.4)){toastVia(0,dy);return}
  const da={translate:te.style.translate,opacity:te.style.opacity||1};te.style.translate=te.style.opacity='';
  if(!calm())te.animate([da,{translate:'0 0',opacity:1}],{duration:300,easing:'cubic-bezier(.2,1.1,.3,1.1)'});
  tt=setTimeout(toastVia,3000);
}
te.addEventListener('pointerup',molla);te.addEventListener('pointercancel',molla);
te.addEventListener('click',e=>{if(e.timeStamp-td.fine<450){e.stopPropagation();e.preventDefault()}},true);

/* tema: scuro se non si sceglie altro */
const isLight=()=>document.documentElement.dataset.theme==='light';
function themeUI(){$('#b-theme').setAttribute('aria-label',isLight()?'Passa al tema scuro':'Passa al tema chiaro');$('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(document.body).backgroundColor)}
$('#b-theme').addEventListener('click',()=>{const t=isLight()?'dark':'light';document.documentElement.dataset.theme=t;LS.set('dv:theme',t);themeUI()});
themeUI();
go(location.hash.slice(1));store.init();LS.del('dv:f'); /* filtri delle ricette, che non ci sono più */
}
