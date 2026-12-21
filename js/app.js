{
/* ---------- Utilità ---------- */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`´]/g,"'");
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'x';
const cap=s=>{s=String(s||'').trim().replace(/\s+/g,' ');return s?s[0].toUpperCase()+s.slice(1):s};
const str=x=>typeof x==='string'&&x.trim()!=='null'?x.trim():'';
const arr=x=>Array.isArray(x)?x.map(str).filter(Boolean):[];
const fmt=n=>Math.round(n).toLocaleString('it-IT');
const ZX='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const CATS=['Legumi','Proteine vegetali','Cereali e pasta','Verdura','Frutta','Alternative vegetali','Frutta secca e semi','Conserve e sughi','Condimenti e spezie','Colazione e snack','Bevande','Altro'];
const VLAB={si:'Vegano',no:'Non vegano',forse:'Da verificare',nd:'Non so ancora'};
const VMIN={si:'sì',no:'no',forse:'?',nd:'–'};
const SRC={locale:'Analisi degli ingredienti',off:'Open Food Facts',claude:'Claude, dalla foto',web:'Claude, ricerca web',testo:'Claude, dagli ingredienti',base:'Prodotto di base'};
const LS={get(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};
const LOADS={};
const loadScript=src=>LOADS[src]??=new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete LOADS[src];s.remove();ko(new Error('script'))};document.head.append(s)});

/* ---------- Riconoscimento ingredienti ---------- */
const SYN=[];for(const [k,d] of Object.entries(INGR))for(const s of d[4].split('|'))SYN.push([norm(s),k]);
SYN.sort((a,b)=>b[0].length-a[0].length);
function matchKey(name){const n=' '+norm(name).replace(/[^a-z0-9%' ]+/g,' ').replace(/\s+/g,' ')+' ';for(const [s,k] of SYN)if(n.includes(' '+s))return k;return null}
const CATKW=[['Frutta',/\b(mel[ae]|banan|aranc|mandarin|clementin|kiwi|per[ae]\b|uva|fragol|frutti di bosco|mirtill|ananas|limon|pompelm|frutta)/],['Colazione e snack',/\b(biscott|cracker|grissin|tarall|cereali|muesli|granola|fette biscottate|cioccolat|merendin|barrett|patatin|chips|marmellat|confettur|crema spalmabile|fiocchi d'avena|avena)/],['Bevande',/\b(succo|bibita|acqua|birra|vino|caffe|te |tisana|aranciata|cola|spremuta)/],['Verdura',/\b(verdur|ortagg|minestrone|carciof|asparag|finocch|ravanell|rape|barbabietol|germogli)/],['Condimenti e spezie',/\b(sale|zucchero|aceto|senape|ketchup|maionese|dado|brodo|spezi)/]];
function catFor(k,n){if(k)return INGR[k][3];const t=norm(n)+' ';for(const [c,re] of CATKW)if(re.test(t))return c;return 'Altro'}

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
 [W("pesce|pesci|tonno|salmone|acciughe|alici|merluzzo|sgombro|sardine|gamberi|gamberetti|crostacei|molluschi|cozze|vongole|calamari|seppie|polpo|surimi|olio di pesce|estratto di pesce|salsa di pesce|colatura"),'Pesce o frutti di mare'],
 [W("cocciniglia|carminio|acido carminico|e120"),'Cocciniglia (E120)'],
 [W("gommalacca|e904|shellac"),'Gommalacca (E904)'],
 [W("lanolina|e913"),'Lanolina (E913)'],
 [W("caglio|presame"),'Caglio'],
 [W("e542|fosfato osseo"),'Fosfato osseo (E542)']
];
const MAYR=[
 [W("e47[0-5][ab]?|e472[a-f]|e570|mono ?e ?digliceridi|mono- e digliceridi|monodigliceridi|acido stearico"),'Emulsionanti E470–E475/E570: possono essere di origine animale'],
 [W("e631|e627|e635|inosinato|guanilato|ribonucleotidi"),'Esaltatori di sapidità E627/E631/E635: spesso da pesce o carne'],
 [W("vitamina d3|colecalciferolo"),'Vitamina D3: spesso ricavata dalla lanolina'],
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
function guessV(n,k){const a=analyze(n);if(a.v==='no')return 'no';if(k&&INGR[k][5]==='s')return 'si';if(a.v==='forse'||k)return 'forse';return null}

/* ---------- Stato e salvataggio ---------- */
const S={pantry:new Map(),checks:new Map(),loaded:{},ai:'wait',sample:null,lim:null,off:!self.claude,review:[],aiRec:null};
function setSync(t,c){const e=$('#sync');e.textContent=t;e.className='sync'+(c?' '+c:'')}
const store={
  mode:'wait',cols:{},q:{},
  async init(){
    let db=null,user=null,uid=null;
    try{[db,user]=await Promise.all([self.claude?.use?.('db')??null,self.claude?.use?.('user')??null])}catch{}
    try{uid=user?await user.id():null}catch{}
    if(!db||!uid){this.local();return}
    this.mode='db';setSync('Caricamento…');
    const tm=setTimeout(()=>{if(!S.loaded.pantry)setSync('Dati non raggiungibili','warn')},10000);
    for(const kind of ['pantry','checks']){
      const col=db.collection(`data/users/${uid}/lists/${kind}`);this.cols[kind]=col;
      col.onSnapshot(snap=>{
        const m=S[kind];m.clear();
        for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}
        if(!snap.metadata.fromCache&&!S.loaded[kind]){S.loaded[kind]=true;this.migrate(kind);if(kind==='pantry'){clearTimeout(tm);setSync('Sincronizzato','ok')}}
        draw(kind);
      },e=>{clearTimeout(tm);setSync('Sincronizzazione interrotta','warn');if(['revoked','not_granted','capability_disabled'].includes(e?.code))this.local()});
    }
  },
  local(){
    this.mode='local';
    for(const k of ['pantry','checks']){const a=LS.get('dv:'+k)||[];S[k].clear();for(const it of a)if(it?.id)S[k].set(it.id,it);draw(k)}
    setSync(self.claude?'Solo locale':'Sul telefono',self.claude?'warn':'ok');
  },
  put(kind,item){S[kind].set(item.id,item);draw(kind);this.flush(kind,item.id)},
  del(kind,id){S[kind].delete(id);draw(kind);this.flush(kind,id)},
  flush(kind,id){
    if(this.mode!=='db'){LS.set('dv:'+kind,[...S[kind].values()]);return}
    const key=kind+'/'+id;
    this.q[key]=(this.q[key]||Promise.resolve()).then(async()=>{
      const it=S[kind].get(id),ref=this.cols[kind].doc(id);
      try{it?await ref.set(it):await ref.delete()}
      catch(e){toast(e?.code==='quota_exceeded'?'Spazio pieno: elimina qualche voce.':'Modifica non salvata: riprova.')}
    });
  },
  async migrate(kind){
    const a=LS.get('dv:'+kind);if(!a?.length)return;
    for(const it of a)if(it?.id&&!S[kind].has(it.id)){S[kind].set(it.id,it);this.flush(kind,it.id)}
    LS.del('dv:'+kind);draw(kind);
  }
};
function draw(kind){if(kind==='pantry'){renderPantry();renderRecipes()}else renderHistory()}

/* ---------- Claude ---------- */
function aiUI(){
  const on=S.ai==='on',img=on&&!!S.lim?.images;
  $$('[data-ai]').forEach(e=>e.hidden=!on);$$('[data-ai-img]').forEach(e=>e.hidden=!img);
  $('#imp-note').textContent=on?(img?"Carica lo scontrino digitale dell'app Lidl Plus (screenshot o PDF) oppure incolla il testo: lo legge Claude e ti fa rivedere i prodotti prima di aggiungerli.":"Carica il PDF dello scontrino o incolla il testo: lo legge Claude e ti fa rivedere i prodotti prima di aggiungerli."):"Carica il PDF dello scontrino digitale Lidl Plus o incolla il testo: riconosco le righe con il prezzo e ti faccio rivedere i prodotti.";
}
function aiMsg(e){
  const c=e?.code;
  if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(c)){S.ai='off';aiUI();return 'Claude non è disponibile qui.'}
  if(c==='images_unavailable'){if(S.lim)S.lim={...S.lim,images:null};aiUI();return 'Da qui non posso inviare foto a Claude.'}
  if(c==='rate_limited')return e.reason==='usage_limit'?'Hai raggiunto il limite di utilizzo di Claude: riprova più tardi.':'Troppe richieste ravvicinate: riprova tra poco.';
  if(c==='image_rejected')return 'Foto non valida: prova con un\'altra.';
  if(c==='session_expired')return 'Sessione scaduta: accedi di nuovo a Claude.';
  if(c==='invalid_json'||c==='empty_completion')return 'Risposta non valida: riprova.';
  if(c==='refused')return 'Claude non ha risposto a questa richiesta.';
  if(c==='prompt_too_large')return 'Testo troppo lungo: incollane una parte.';
  return 'Qualcosa è andato storto: riprova.';
}
const RULES=`Regole: un prodotto è vegano se non contiene nulla di origine animale (carne, pesce, crostacei, latte e derivati, uova, miele e prodotti delle api, gelatina, collagene, cocciniglia E120, gommalacca E904, cera d'api E901, lanolina, caglio, ecc.). Le diciture "può contenere tracce di…" NON rendono il prodotto non vegano: riportale nel campo "tracce". Additivi di origine incerta (E471/E472 mono e digliceridi, aromi naturali, vitamina D3, E631/E627/E635) portano a "dubbio" solo se non ci sono ingredienti animali certi e la confezione non dichiara il prodotto vegano. Una certificazione o dicitura vegana (V-Label, "vegan", "100% vegetale") vale come vegano. Scrivi in italiano.`;
const FMT=`{"nome":"nome del prodotto","marca":"marca o null","ean":"codice a barre o null","verdetto":"vegano | non_vegano | dubbio | sconosciuto","motivi":["frase breve per ogni ingrediente o motivo rilevante, al massimo 5"],"tracce":"testo o null","ingredienti":"lista ingredienti trascritta (max 700 caratteri) o null"`;
const P_LABEL=ean=>`Nella foto c'è la confezione di un prodotto alimentare (lista ingredienti, fronte o codice a barre). Leggi gli ingredienti e stabilisci se il prodotto è vegano.${ean?` Codice a barre: ${ean}.`:''} Se gli ingredienti non si leggono, usa "sconosciuto" e spiegalo nei motivi.\n${RULES}\nRispondi solo con un oggetto JSON:\n${FMT}}`;
const P_WEB=(q,ean)=>`Cerca sul web il prodotto alimentare ${ean?`con codice a barre EAN ${ean}`:`chiamato ${JSON.stringify(q)}`} venduto in Italia (fonti preferite: Open Food Facts, sito del produttore, Lidl o altri supermercati) e trova la sua lista ingredienti. Poi stabilisci se è vegano.\n${RULES}\nSe non trovi il prodotto con certezza, usa "sconosciuto".\nRispondi solo con un oggetto JSON:\n${FMT},"fonti":[{"titolo":"titolo della pagina","url":"https://..."}]}`;
const P_TEXT=t=>`Ecco la lista ingredienti di un prodotto alimentare:\n"""${t.slice(0,4000)}"""\nStabilisci se il prodotto è vegano.\n${RULES}\nRispondi solo con un oggetto JSON:\n${FMT}}`;
function fromAI(j,src,ean,q){
  j=j&&typeof j==='object'&&!Array.isArray(j)?j:{};
  const v={vegano:'si',non_vegano:'no',dubbio:'forse'}[str(j.verdetto)]||'nd';
  const e=String(str(j.ean)||ean||'').replace(/\D/g,'');
  return {v,name:str(j.nome)||q||'Prodotto',brand:str(j.marca),ean:/^\d{8,14}$/.test(e)?e:'',reasons:arr(j.motivi).slice(0,6),traces:str(j.tracce),ingr:str(j.ingredienti).slice(0,1500),src,
    sources:(Array.isArray(j.fonti)?j.fonti:[]).map(f=>({t:str(f?.titolo).slice(0,90),u:str(f?.url)})).filter(f=>/^https:\/\//.test(f.u)).slice(0,4),q:q||'',t:Date.now()};
}

/* ---------- Open Food Facts (solo quando la pagina può raggiungerlo) ---------- */
async function offGet(url){
  if(!S.off)return undefined;
  const c=new AbortController(),tm=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(url,{signal:c.signal});if(!r.ok)return r.status===404?null:undefined;return await r.json()}
  catch(e){if(e?.name!=='AbortError')S.off=false;return undefined}
  finally{clearTimeout(tm)}
}
const OFF_F='code,product_name,product_name_it,brands,ingredients_text_it,ingredients_text,ingredients_analysis_tags,labels_tags,allergens_tags,traces_tags';
async function offProduct(ean){const j=await offGet(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=${OFF_F}`);if(j===undefined)return undefined;return j?.status===1&&j.product?j.product:null}
async function offSearch(q){const j=await offGet(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=8&lc=it&tagtype_0=countries&tag_contains_0=contains&tag_0=italy&fields=code,product_name,product_name_it,brands`);return Array.isArray(j?.products)?j.products.filter(p=>p.code&&(p.product_name_it||p.product_name)):j===undefined?undefined:[]}
function fromOFF(p,ean){
  const name=str(p.product_name_it)||str(p.product_name)||'Prodotto '+ean;
  const ingr=str(p.ingredients_text_it)||str(p.ingredients_text);
  const tags=p.ingredients_analysis_tags||[],labels=p.labels_tags||[],all=p.allergens_tags||[];
  const a=ingr?analyze(ingr):{v:null,non:[],may:[],traces:[]};
  const AL={'en:milk':'Allergene dichiarato: latte','en:eggs':'Allergene dichiarato: uova','en:fish':'Allergene dichiarato: pesce','en:crustaceans':'Allergene dichiarato: crostacei','en:molluscs':'Allergene dichiarato: molluschi'};
  const alr=all.map(t=>AL[t]).filter(Boolean);
  const vegLabel=labels.some(l=>/vegan/.test(l)&&!/non-vegan/.test(l));
  let v,reasons;
  if(a.v==='no'||alr.length){v='no';reasons=[...a.non,...alr]}
  else if(tags.includes('en:non-vegan')){v='no';reasons=['Open Food Facts lo classifica non vegano.']}
  else if(vegLabel&&!a.may.length){v='si';reasons=['Sulla confezione è dichiarato vegano.']}
  else if(tags.includes('en:vegan')&&!a.may.length){v='si';reasons=['Nessun ingrediente di origine animale.']}
  else if(a.may.length||tags.includes('en:maybe-vegan')){v='forse';reasons=a.may.length?a.may:['Alcuni ingredienti potrebbero essere di origine animale.']}
  else if(ingr){v='si';reasons=['Nessun ingrediente di origine animale riconosciuto.']}
  else{v='nd';reasons=['Su Open Food Facts mancano gli ingredienti di questo prodotto.']}
  const tr=(p.traces_tags||[]).map(t=>t.replace(/^\w+:/,'').replace(/-/g,' ')).join(', ');
  return {v,name,brand:str(p.brands).split(',')[0]||'',ean,reasons,traces:tr?'Può contenere: '+tr:a.traces.join(' '),ingr:ingr.slice(0,1500),src:'off',sources:[],q:ean,t:Date.now()};
}

/* ---------- Foto: ridimensiona e leggi il codice a barre ---------- */
async function prepImage(file,max=1600){
  let src;
  try{src=await createImageBitmap(file)}catch{src=await new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=ko;im.src=URL.createObjectURL(file)})}
  const w0=src.width||src.naturalWidth,h0=src.height||src.naturalHeight,s=Math.min(1,max/Math.max(w0,h0));
  const c=document.createElement('canvas');c.width=Math.round(w0*s);c.height=Math.round(h0*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));return {canvas:c,blob};
}
function lumi(cv,w,rot){
  const s=Math.min(1,w/cv.width),W0=Math.round(cv.width*s),H0=Math.round(cv.height*s);
  const c=document.createElement('canvas');c.width=rot?H0:W0;c.height=rot?W0:H0;const g=c.getContext('2d',{willReadFrequently:true});
  if(rot){g.translate(c.width,0);g.rotate(Math.PI/2)}g.drawImage(cv,0,0,W0,H0);
  const d=g.getImageData(0,0,c.width,c.height).data,l=new Uint8ClampedArray(c.width*c.height);
  for(let i=0,j=0;i<d.length;i+=4,j++)l[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;
  return {l,w:c.width,h:c.height};
}
async function decodeBarcode(cv,quick){
  if('BarcodeDetector' in window){try{const r=await new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']}).detect(cv);if(r[0]?.rawValue)return r[0].rawValue}catch{}}
  if(quick)return null;
  try{await loadScript(ZX)}catch{return null}
  const Z=window.ZXing;if(!Z)return null;
  const hints=new Map();hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);hints.set(Z.DecodeHintType.TRY_HARDER,true);
  const rd=new Z.MultiFormatReader();rd.setHints(hints);
  for(const [w,rot] of [[1200,0],[800,0],[1200,1],[1600,0]]){
    const {l,w:ww,h}=lumi(cv,w,rot);
    try{return rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(l,ww,h)))).getText()}catch{}
    await new Promise(r=>setTimeout(r,0));
  }
  return null;
}

/* ---------- CONTROLLA ---------- */
let cctl=null;const newC=()=>{cctl?.abort();return cctl=new AbortController()};
const resEl=$('#res');
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
/* porta il risultato in vista solo se è coperto dalla barra o dalle tab */
function reveal(){const r=resEl.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-84)resEl.scrollIntoView({block:'start',behavior:calm()?'auto':'smooth'})}
function showPending(msg,stop){
  resEl.innerHTML=`<div class="res"><div class="pend"><span class="spin" aria-hidden="true"></span><span style="flex:1">${esc(msg)}</span>${stop?'<button class="btn" type="button" id="b-stop">Ferma</button>':''}</div></div>`;
  $('#b-stop')?.addEventListener('click',()=>{cctl?.abort();resEl.innerHTML=''});
  reveal();
}
let cur=null;
function showResult(r){
  cur=r;
  const v=r.v||'nd',lab=r.src==='locale'&&v==='si'?'Sembra vegano':VLAB[v];
  const src=r.src?(SRC[r.src]||'')+(r.fromHist?' · già controllato':''):'';
  const why=(r.reasons||[]).map(x=>`<li>${esc(x)}</li>`).join('');
  const srcs=(r.sources||[]).filter(s=>/^https:\/\//.test(s.u)).map(s=>`<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t||new URL(s.u).hostname)}</a>`).join('');
  const canWeb=S.ai==='on'&&S.lim?.webSearch,canImg=S.ai==='on'&&S.lim?.images,canAI=S.ai==='on';
  const acts=[];
  if(r.name&&r.src!=='locale'&&v!=='nd'||r.src==='base')acts.push('<button class="btn pri" type="button" data-a="add">Aggiungi alla dispensa</button>');
  if(r.ean)acts.push(`<a class="btn" href="https://world.openfoodfacts.org/product/${esc(r.ean)}" target="_blank" rel="noopener">Apri su Open Food Facts</a>`);
  if(r.src==='locale'&&r.ingr&&canAI)acts.push('<button class="btn" type="button" data-a="text">Chiedi conferma a Claude</button>');
  if((v==='nd'||r.src==='base'||r.fromHist)&&canWeb&&(r.ean||r.q))acts.push('<button class="btn" type="button" data-a="web">'+(r.fromHist?'Ricontrolla sul web':'Cerca sul web con Claude')+'</button>');
  if(v==='nd'&&canImg)acts.push('<button class="btn" type="button" data-a="photo">Fotografa gli ingredienti</button>');
  resEl.innerHTML=`<article class="res" data-v="${v}">
    <div class="vb"><strong>${esc(lab)}</strong>${src?`<span class="src">${esc(src)}</span>`:''}</div>
    <div class="rb">
      <div><h3>${esc(r.name||'Prodotto')}</h3>${r.brand||r.ean?`<p class="note">${esc([r.brand,r.ean].filter(Boolean).join(' · '))}</p>`:''}</div>
      ${why?`<ul class="why">${why}</ul>`:''}
      ${r.traces?`<p class="note">Tracce: ${esc(r.traces)} — non rendono il prodotto non vegano.</p>`:''}
      ${r.note?`<p class="note">${esc(r.note)}</p>`:''}
      ${r.ingr&&r.src!=='locale'?`<details><summary>Ingredienti</summary><p class="ingr">${esc(r.ingr)}</p></details>`:''}
      ${srcs?`<p class="srcs">Fonti: ${srcs}</p>`:''}
      ${acts.length?`<div class="acts">${acts.join('')}</div>`:''}
    </div></article>`;
  reveal();
}
resEl.addEventListener('click',e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a||!cur)return;
  if(a==='add'){addItems([{n:cur.name,v:cur.v==='nd'?null:cur.v}]);toast(`${cap(cur.name)} aggiunto alla dispensa`,'Vedi',()=>go('dispensa'))}
  if(a==='text')claudeText(cur.ingr);
  if(a==='web')claudeWeb(cur.q||cur.name,cur.ean);
  if(a==='photo')$('#f-lab').click();
});
function saveCheck(r){
  if(!r||r.v==='nd')return;
  const id=r.ean?'e'+r.ean:'n'+slug(r.name);
  const doc={id,q:r.q||'',name:r.name||'',brand:r.brand||'',ean:r.ean||'',v:r.v,reasons:r.reasons||[],traces:r.traces||'',ingr:r.ingr||'',src:r.src||'',sources:r.sources||[],t:Date.now()};
  store.put('checks',doc);
  if(S.checks.size>200){const old=[...S.checks.values()].sort((a,b)=>a.t-b.t)[0];if(old)store.del('checks',old.id)}
}
async function claudeImage(blob,ean,msg){
  const c=newC();showPending(msg||'Claude sta leggendo l\'etichetta…',true);
  try{const j=await S.sample.json(P_LABEL(ean),{images:[blob],signal:c.signal});const r=fromAI(j,'claude',ean);saveCheck(r);showResult(r)}
  catch(e){if(e?.code==='cancelled')return;showResult({v:'nd',name:'Lettura non riuscita',reasons:[aiMsg(e)],src:''})}
}
async function claudeWeb(q,ean){
  const c=newC();showPending(ean?`Claude cerca il codice ${ean} sul web…`:'Claude cerca il prodotto sul web…',true);
  try{const j=await S.sample.json(P_WEB(q,ean),{webSearch:true,signal:c.signal});const r=fromAI(j,'web',ean,q);if(!r.ean&&ean)r.ean=ean;saveCheck(r);
    if(r.v==='nd'){r.reasons=r.reasons.length?r.reasons:['Non ho trovato il prodotto con certezza.'];r.note=S.lim?.images?'Prova a fotografare la lista ingredienti.':'Incolla la lista ingredienti nel campo qui sopra.'}
    showResult(r)}
  catch(e){if(e?.code==='cancelled')return;showResult({v:'nd',name:q||ean,ean,reasons:[aiMsg(e)],src:''})}
}
async function claudeText(t){
  const c=newC();showPending('Claude controlla gli ingredienti…',true);
  try{const j=await S.sample.json(P_TEXT(t),{signal:c.signal});const r=fromAI(j,'testo',null,'');if(!r.ingr)r.ingr=t;showResult(r)}
  catch(e){if(e?.code==='cancelled')return;toast(aiMsg(e))}
}
function localName(q){
  const a=analyze(q),k=matchKey(q);
  if(a.v==='no')return {v:'no',name:cap(q),reasons:a.non,src:'base',q};
  if(k&&INGR[k][5]==='s'&&!a.v)return {v:'si',name:cap(q),reasons:[`${INGR[k][0]}: prodotto vegetale di base.`],src:'base',q};
  if(k)return {v:'forse',name:cap(q),reasons:a.may.length?a.may:[`${INGR[k][0]}: a volte contiene latte, uova o strutto. Controlla gli ingredienti.`],src:'base',q};
  return {v:'nd',name:cap(q),reasons:['Non conosco questo prodotto.'],src:'',q};
}
async function checkEAN(ean){
  $('#q').value=ean;
  const h=S.checks.get('e'+ean);if(h){showResult({...h,fromHist:true});return}
  if(S.off){const c=newC();showPending('Cerco su Open Food Facts…');const p=await offProduct(ean);if(c.signal.aborted)return;
    if(p){const r=fromOFF(p,ean);saveCheck(r);showResult(r);return}}
  if(S.ai==='on'&&S.lim?.webSearch)return claudeWeb(null,ean);
  showResult({v:'nd',name:'Codice '+ean,ean,reasons:[S.off?'Il prodotto non è su Open Food Facts.':'Da qui non posso consultare il database dei prodotti.'],note:'Incolla la lista ingredienti nel campo qui sopra, oppure aprilo su Open Food Facts.',src:''});
}
async function checkName(q){
  const n=norm(q);
  const hit=[...S.checks.values()].filter(c=>norm(c.name).includes(n)||norm(c.q)===n).sort((a,b)=>b.t-a.t)[0];
  if(hit){showResult({...hit,fromHist:true});return}
  const loc=localName(q);
  if(loc.v!=='nd'){showResult(loc);return}
  if(S.off){const c=newC();showPending('Cerco su Open Food Facts…');const list=await offSearch(q);if(c.signal.aborted)return;
    if(list?.length){showPicks(list);return}}
  if(S.ai==='on'&&S.lim?.webSearch)return claudeWeb(q,null);
  loc.note=S.ai==='on'&&S.lim?.images?'Fotografa la lista ingredienti oppure incollala qui sopra.':'Incolla la lista ingredienti nel campo qui sopra.';
  showResult(loc);
}
function showPicks(list){
  cur=null;
  resEl.innerHTML=`<div class="res"><div class="rb"><h3>Quale di questi?</h3><div class="picks">${list.map(p=>`<button type="button" data-ean="${esc(p.code)}">${esc(p.product_name_it||p.product_name)}<span class="note"> · ${esc(str(p.brands).split(',')[0]||p.code)}</span></button>`).join('')}</div></div></div>`;
  $$('.picks button').forEach(b=>b.addEventListener('click',()=>checkEAN(b.dataset.ean)));
  reveal();
}
function checkText(q){
  const a=analyze(q);
  const reasons=a.v?[...a.non,...a.may]:['Nessun ingrediente di origine animale riconosciuto.'];
  showResult({v:a.v||'si',name:'Lista ingredienti',ingr:q,reasons,traces:a.traces.join(' '),src:'locale',q:''});
}
$('#qform').addEventListener('submit',e=>{
  e.preventDefault();const q=$('#q').value.trim();if(!q)return;$('#q').blur();
  const d=q.replace(/[\s-]/g,'');
  if(/^\d{8,14}$/.test(d))return checkEAN(d);
  if(q.length>=25&&(q.split(/[,;]/).length>=3||/ingredient/i.test(q)))return checkText(q);
  checkName(q);
});
$('#ex').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){$('#q').value=b.textContent;$('#qform').requestSubmit()}});
$('#b-bar').addEventListener('click',()=>$('#f-bar').click());
$('#b-lab').addEventListener('click',()=>$('#f-lab').click());
$('#f-bar').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const c=newC();showPending('Leggo il codice a barre…');
  try{
    const {canvas,blob}=await prepImage(f);const code=await decodeBarcode(canvas);if(c.signal.aborted)return;
    if(code)return checkEAN(code);
    if(S.ai==='on'&&S.lim?.images)return claudeImage(blob,null,'Codice non trovato: Claude prova a leggere la foto…');
    showResult({v:'nd',name:'Codice non leggibile',reasons:['Avvicinati, inquadra solo il codice e cerca una luce uniforme.'],src:''});
  }catch{showResult({v:'nd',name:'Foto non leggibile',reasons:['Prova con un\'altra foto.'],src:''})}
});
$('#f-lab').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  newC();showPending('Preparo la foto…');
  try{const {canvas,blob}=await prepImage(f,2000);const code=await decodeBarcode(canvas,true).catch(()=>null);claudeImage(blob,code)}
  catch{showResult({v:'nd',name:'Foto non leggibile',reasons:['Prova con un\'altra foto.'],src:''})}
});
function renderHistory(){
  const n=norm($('#hq').value.trim());
  const all=[...S.checks.values()].sort((a,b)=>b.t-a.t);
  const list=all.filter(c=>!n||norm(c.name+' '+c.brand+' '+c.ean).includes(n)).slice(0,100);
  $('#hcount').textContent=all.length?`${all.length} prodott${all.length===1?'o':'i'}`:'';
  $('#ex').hidden=!!all.length;$('#hq').hidden=all.length<6&&!n;
  $('#hlist').innerHTML=list.length?list.map(c=>`<li><button type="button" data-id="${esc(c.id)}"><span class="mini ${esc(c.v)}" aria-hidden="true">${VMIN[c.v]||'–'}</span><span class="nm"><b>${esc(c.name)}</b><small>${esc([VLAB[c.v],c.brand].filter(Boolean).join(' · '))}</small></span></button><button class="x" type="button" data-del="${esc(c.id)}" aria-label="Elimina ${esc(c.name)}">×</button></li>`).join('')
    :`<li class="empty">${all.length?'Nessun risultato.':'I prodotti che controlli finiscono qui: la seconda volta la risposta è immediata.'}</li>`;
}
$('#hq').addEventListener('input',renderHistory);
$('#hlist').addEventListener('click',e=>{
  const d=e.target.closest('[data-del]');if(d){const it=S.checks.get(d.dataset.del);store.del('checks',d.dataset.del);if(it)toast('Eliminato dalla cronologia','Annulla',()=>store.put('checks',it));return}
  const b=e.target.closest('[data-id]');if(b){const it=S.checks.get(b.dataset.id);if(it)showResult({...it,fromHist:true})}
});

/* ---------- DISPENSA ---------- */
function addItems(list){
  let n=0;
  for(const x of list){
    const name=cap(x.n);if(!name)continue;
    const id='p'+slug(name),k=x.k!==undefined&&x.k!==null&&INGR[x.k]?x.k:matchKey(name);
    const old=S.pantry.get(id),q=Math.max(1,x.q|0||1);
    const it=old?{...old,q:(old.q||1)+q,t:Date.now()}:{id,n:name,k:k||null,c:x.c&&CATS.includes(x.c)?x.c:catFor(k,name),v:x.v||guessV(name,k),q,t:Date.now()};
    store.put('pantry',it);n++;
  }
  return n;
}
const SUGG=['ceci','lenticchie','fagioli','tofu','pasta','riso','passata','spinaci','zucchine','cipolla','patate','carote','broccoli','quinoa','avocado','bevanda'];
function renderPantry(){
  const items=[...S.pantry.values()],have=new Set(items.map(i=>i.k));
  $('#sugg').innerHTML=SUGG.filter(k=>!have.has(k)).slice(0,8).map(k=>`<button class="chip" type="button" data-k="${k}">+ ${esc(INGR[k][0])}</button>`).join('');
  $('#suggbox').hidden=!$('#sugg').innerHTML;
  const tot=items.reduce((s,i)=>s+(i.q||1),0);
  $('#pcount').textContent=items.length?`${items.length} prodott${items.length===1?'o':'i'} in casa${tot>items.length?` (${tot} confezioni)`:''}.`:'Scrivi cosa hai in casa, anche più cose separate da virgola.';
  $('#ptools').hidden=!items.length;const nv=items.filter(i=>i.v==='no').length;$('#psum').textContent=nv?(nv===1?'1 prodotto non vegano, escluso dalle ricette':`${nv} prodotti non vegani, esclusi dalle ricette`):'';
  if(!items.length){$('#plist').innerHTML=`<div class="empty">La dispensa è vuota. Aggiungi quello che hai e in Ricette trovi subito cosa puoi cucinare.</div>`;return}
  const g={};for(const it of items)(g[it.c||'Altro']??=[]).push(it);
  $('#plist').innerHTML=CATS.filter(c=>g[c]).map(c=>`<div class="grp"><h3 class="sec">${esc(c)}</h3><div class="items">${g[c].sort((a,b)=>a.n.localeCompare(b.n,'it')).map(it=>`<span class="it"><span>${esc(it.n)}</span>${it.q>1?`<em>×${it.q}</em>`:''}${it.v==='no'?'<span class="bad">non vegano</span>':it.v==='forse'?'<span class="meh">?</span>':''}<button class="x" type="button" data-p="${esc(it.id)}" aria-label="${it.q>1?'Togli una confezione di':'Togli'} ${esc(it.n)}">${it.q>1?'−':'×'}</button></span>`).join('')}</div></div>`).join('');
}
$('#addform').addEventListener('submit',e=>{
  e.preventDefault();const v=$('#addq').value;const parts=v.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
  if(!parts.length)return;const n=addItems(parts.map(n=>({n})));$('#addq').value='';
  toast(n===1?`${cap(parts[0])} aggiunto`:`${n} prodotti aggiunti`);
});
$('#sugg').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)addItems([{n:INGR[b.dataset.k][0],k:b.dataset.k}])});
$('#plist').addEventListener('click',e=>{
  const b=e.target.closest('[data-p]');if(!b)return;const it=S.pantry.get(b.dataset.p);if(!it)return;
  if(it.q>1)store.put('pantry',{...it,q:it.q-1});
  else{store.del('pantry',it.id);toast(`${it.n} tolto`,'Annulla',()=>store.put('pantry',it))}
});
$('#b-clear').addEventListener('click',()=>{$('#clearbox').hidden=false;$('#b-clearno').focus()});
$('#b-clearno').addEventListener('click',()=>{$('#clearbox').hidden=true});
$('#b-clearyes').addEventListener('click',()=>{const all=[...S.pantry.values()];for(const it of all)store.del('pantry',it.id);$('#clearbox').hidden=true;toast('Dispensa svuotata','Annulla',()=>all.forEach(it=>store.put('pantry',it)))});

$('#b-cook').addEventListener('click',()=>go('ricette'));

/* scontrino */
let rctl=null;
function rStat(msg,busy){
  $('#rstat').innerHTML=msg?`<div class="pend" style="padding:12px 0 0">${busy?'<span class="spin" aria-hidden="true"></span>':''}<span style="flex:1">${esc(msg)}</span>${busy?'<button class="btn" type="button" id="b-rstop">Ferma</button>':''}</div>`:'';
  $('#b-rstop')?.addEventListener('click',()=>{rctl?.abort();rStat('')});
}
const KEYLIST=Object.entries(INGR).map(([k,d])=>`${k} (${d[0]})`).join(', ');
const P_RECEIPT=t=>`Ti passo uno scontrino di supermercato (probabilmente Lidl Italia, anche lo scontrino digitale dell'app Lidl Plus)${t?', il testo è in fondo':', nelle immagini'}.
Estrai SOLO i prodotti alimentari e le bevande acquistati. Ignora sacchetti, detersivi, igiene, casa, cauzioni, sconti, punti, totali, IVA e pagamenti.
Le descrizioni sono abbreviate e in maiuscolo: trasformale in un nome italiano chiaro e breve (es. "BEV.SOIA S/ZUCCH." → "Bevanda di soia senza zuccheri", "CECI LESS." → "Ceci lessati").
Se lo stesso prodotto compare più volte o con "2 x", somma la quantità.
Per ogni prodotto indica:
- "chiave": la chiave di questo elenco che corrisponde all'ingrediente, oppure null: ${KEYLIST}
- "categoria": una tra ${CATS.join(', ')}
- "vegano": "si", "no" o "forse" (latte vaccino, formaggi, yogurt, burro, uova, carne, salumi, pesce, miele → "no"; frutta, verdura, legumi, cereali e pasta secca, prodotti dichiarati vegani o vegetali → "si"; prodotti da forno, dolci, sughi o piatti pronti di cui non conosci gli ingredienti → "forse")
- "qta": numero di confezioni
Rispondi solo con un array JSON, per esempio:
[{"nome":"Ceci lessati","originale":"CECI LESSATI","chiave":"ceci","categoria":"Legumi","vegano":"si","qta":2}]${t?`\n\nSCONTRINO:\n"""\n${t.slice(0,12000)}\n"""`:''}`;
function normRev(j){
  return (Array.isArray(j)?j:[]).map(x=>{
    const n=cap(str(x?.nome));if(!n)return null;
    let k=str(x.chiave);if(!INGR[k])k=matchKey(n);
    const v=['si','no','forse'].includes(x.vegano)?x.vegano:guessV(n,k);
    return {n,o:str(x.originale),k:k||null,c:CATS.includes(x.categoria)?x.categoria:catFor(k,n),v,q:Math.max(1,Math.min(99,parseInt(x.qta)||1)),sel:v!=='no'};
  }).filter(Boolean);
}
const SKIP=/totale|subtotale|sconto|resto|contanti|pagamento|pagato|bancomat|carta|iva|importo|lidl|p\.? ?iva|documento|commerciale|cassa|scontrino|risparmio|punti|coupon|reso|cauzione|sacchett|shopper|busta|data|ora |n\. ?doc|vendita|euro$/i;
function parseLocal(txt){
  const m={};
  for(let line of String(txt).split(/\r?\n/)){
    line=line.trim();if(!line||SKIP.test(line)||/^\d+([,.]\d+)?\s*(x|kg|pz)/i.test(line))continue;
    const r=line.match(/^(.*?[a-zA-Z].*?)\s+-?\d+[,.]\d{2}\s*(€|eur)?\s*[A-Z*]?\s*$/i);if(!r)continue;
    let n=r[1].replace(/\s+\d{1,2}([,.]\d+)?\s*%$/,'').replace(/\s{2,}.*$/,'').trim();if(n.length<3)continue;
    n=cap(n.toLowerCase());const k=matchKey(n);
    if(m[n])m[n].q++;else m[n]={n,o:r[1].trim(),k,c:catFor(k,n),v:guessV(n,k),q:1};
  }
  return Object.values(m).map(x=>({...x,sel:x.v!=='no'}));
}
function showReview(list){
  S.review=list;rStat(list.length?`Ho trovato ${list.length} prodott${list.length===1?'o':'i'}: togli la spunta a quelli che non vuoi aggiungere.`:'');
  $('#revlist').innerHTML=list.map((x,i)=>`<li><label><input type="checkbox" data-i="${i}" ${x.sel?'checked':''}><span style="flex:1">${esc(x.n)}${x.q>1?` ×${x.q}`:''}<span class="o">${esc([x.c,x.o].filter(Boolean).join(' · '))}</span></span>${x.v==='no'?'<span class="bad" style="color:var(--tom);font-size:12px;font-weight:600">non vegano</span>':x.v==='forse'?'<span style="color:var(--amb);font-size:12px;font-weight:600">da verificare</span>':''}</label></li>`).join('');
  $('#rrev').hidden=!list.length;updRadd();
}
function updRadd(){const n=S.review.filter(x=>x.sel).length;$('#b-radd').textContent=`Aggiungi ${n} alla dispensa`;$('#b-radd').disabled=!n}
$('#revlist').addEventListener('change',e=>{const i=e.target.dataset.i;if(i!==undefined){S.review[i].sel=e.target.checked;updRadd()}});
$('#b-radd').addEventListener('click',()=>{const n=addItems(S.review.filter(x=>x.sel));S.review=[];$('#rrev').hidden=true;$('#rtxtbox').hidden=true;$('#rtxt').value='';rStat('');toast(`${n} prodotti aggiunti alla dispensa`)});
$('#b-rcancel').addEventListener('click',()=>{S.review=[];$('#rrev').hidden=true;rStat('')});
async function receiptAI(text,imgs){
  rctl?.abort();const c=rctl=new AbortController();$('#rrev').hidden=true;rStat('Claude sta leggendo lo scontrino…',true);
  try{const o={signal:c.signal};if(imgs)o.images=imgs;const j=await S.sample.json(P_RECEIPT(text),o);const list=normRev(j);
    if(!list.length){rStat('Non ho trovato prodotti alimentari in questo scontrino.');return}showReview(list)}
  catch(e){if(e?.code==='cancelled')return;if(text){const l=parseLocal(text);if(l.length){showReview(l);toast(aiMsg(e)+' Ho letto le righe da solo.');return}}rStat(aiMsg(e))}
}
function receiptText(t){
  if(!t.trim()){rStat('Incolla prima il testo dello scontrino.');return}
  if(S.ai==='on')return receiptAI(t,null);
  const l=parseLocal(t);l.length?showReview(l):rStat('Non trovo righe con un prezzo: controlla il testo incollato.');
}
$('#b-rtxt').addEventListener('click',()=>{$('#rtxtbox').hidden=!$('#rtxtbox').hidden;if(!$('#rtxtbox').hidden)$('#rtxt').focus()});
$('#b-rgo').addEventListener('click',()=>receiptText($('#rtxt').value));
$('#b-rimg').addEventListener('click',()=>$('#f-rimg').click());
$('#b-rpdf').addEventListener('click',()=>$('#f-rpdf').click());
$('#f-rimg').addEventListener('change',async e=>{
  const files=[...e.target.files].slice(0,S.lim?.images?.maxCount||4);e.target.value='';if(!files.length)return;
  rStat('Preparo le immagini…',true);
  try{const imgs=[];for(const f of files)imgs.push((await prepImage(f,2000)).blob);receiptAI(null,imgs)}
  catch{rStat('Non riesco ad aprire queste immagini.')}
});
async function readPdf(file){
  if(!window.pdfjsLib){await loadScript(PDFW);await loadScript(PDFJS);window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW}
  const doc=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  let text='';const imgs=[];
  for(let p=1;p<=Math.min(doc.numPages,4);p++){
    const pg=await doc.getPage(p),tc=await pg.getTextContent();let y=null,line='';
    for(const it of tc.items){const yy=it.transform[5];if(y!==null&&Math.abs(yy-y)>2){text+=line.trim()+'\n';line=''}line+=it.str+' ';y=yy}
    text+=line.trim()+'\n';
    if(imgs.length<3){const vp=pg.getViewport({scale:1.7}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;imgs.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.86)))}
  }
  return {text,imgs};
}
$('#f-rpdf').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  rStat('Apro il PDF…',true);
  try{
    const {text,imgs}=await readPdf(f);const priced=text.split('\n').filter(l=>/\d+[,.]\d{2}/.test(l)).length;
    if(S.ai==='on'){if(priced>=3)return receiptAI(text,null);if(S.lim?.images&&imgs.length)return receiptAI(null,imgs.slice(0,S.lim.images.maxCount||3))}
    const l=parseLocal(text);l.length?showReview(l):rStat('In questo PDF non trovo righe leggibili: prova con uno screenshot o incolla il testo.');
  }catch{rStat('Non riesco ad aprire questo PDF.')}
});

/* ---------- RICETTE ---------- */
const RC=RICETTE.map((r,i)=>{let k=0,p=0;for(const [key,g] of r.i){k+=INGR[key][1]*g/100;p+=INGR[key][2]*g/100}return {...r,id:i,k,p}});
const KP=[['Tutte',0,0],['Fino a 450',0,450],['450–600',450,600],['600–750',600,750],['750–900',750,900]];
const F=Object.assign({meal:new Date().getHours()<16?'p':'c',min:0,max:0,fit:true,miss:2,prot:false},LS.get('dv:f')||{});
function haveKeys(){const s=new Set(BASE);for(const it of S.pantry.values())if(it.k&&it.v!=='no')s.add(it.k);return s}
const gr=g=>g<20?Math.round(g):Math.round(g/5)*5;
function syncF(){
  LS.set('dv:f',F);
  $$('#f-meal button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===F.meal));
  $$('#f-kp button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.min===F.min&&+b.dataset.max===F.max));
  $$('#f-miss button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===F.miss));
  if(document.activeElement!==$('#kmin'))$('#kmin').value=F.min||'';
  if(document.activeElement!==$('#kmax'))$('#kmax').value=F.max||'';
  $('#f-fit').checked=F.fit;$('#f-prot').checked=F.prot;
  const custom=(F.min||F.max)&&!KP.some(([,a,b])=>a===F.min&&b===F.max);
  $('#f-sum').textContent=[custom?(F.max?`${F.min||0}–${F.max} kcal`:`da ${F.min} kcal`):'',F.miss===99?'qualsiasi ingrediente mancante':F.miss?`max ${F.miss} mancant${F.miss===1?'e':'i'}`:'solo con quello che ho',F.fit?'porzioni adattate':'',F.prot?'20 g di proteine':''].filter(Boolean).join(' · ');
}
function renderRecipes(){
  const have=haveKeys(),empty=!S.pantry.size;
  const lo=F.min||0,hi=F.max||Infinity,ranged=!!(F.min||F.max);
  const target=F.min&&F.max?(F.min+F.max)/2:F.max?F.max*.92:F.min?F.min*1.1:0;
  const out=[];
  for(const r of RC){
    if(!r.m.includes(F.meal))continue;
    let f=1;if(F.fit&&ranged){f=Math.min(1.6,Math.max(.6,target/r.k));f=Math.round(f*20)/20}
    const kcal=r.k*f,prot=r.p*f;
    if(kcal<lo-1||kcal>hi+1||(F.prot&&prot<20))continue;
    const miss=r.i.filter(([k,,o])=>!o&&!have.has(k)).map(x=>x[0]),used=r.i.filter(([k])=>have.has(k)&&!BASE.includes(k)).length;
    if(!empty&&miss.length>F.miss)continue;
    out.push({r,f,kcal,prot,miss,used});
  }
  const sorter=(a,b)=>a.miss.length-b.miss.length||b.used-a.used||Math.abs(a.kcal-target)-Math.abs(b.kcal-target);
  out.sort(sorter);
  const full=out.filter(x=>!x.miss.length).length;
  $('#b-cook').hidden=empty;$('#b-cook').classList.toggle('full',!!full);$('#cooktxt').textContent=full?`${F.meal==='p'?'Pranzo':'Cena'}: hai già tutto per ${full} ricett${full===1?'a':'e'}`:'Vedi le ricette più vicine alla tua dispensa';
  let near=[];
  if(!out.length&&!empty&&F.miss<99)near=RC.filter(r=>r.m.includes(F.meal)).map(r=>{let f=1;if(F.fit&&ranged){f=Math.min(1.6,Math.max(.6,target/r.k));f=Math.round(f*20)/20}return {r,f,kcal:r.k*f,prot:r.p*f,miss:r.i.filter(([k,,o])=>!o&&!have.has(k)).map(x=>x[0]),used:r.i.filter(([k])=>have.has(k)&&!BASE.includes(k)).length}}).filter(x=>x.kcal>=lo-1&&x.kcal<=hi+1&&(!F.prot||x.prot>=20)).sort(sorter).slice(0,6);
  $('#rcount').textContent=empty?`${out.length} ricette · la dispensa è vuota, le mostro tutte`:near.length?`Nessuna con ${F.miss?'al massimo '+F.miss+' ingredient'+(F.miss===1?'e':'i')+' mancant'+(F.miss===1?'e':'i'):'tutti gli ingredienti in casa'}: ecco le più vicine`:`${out.length} ricett${out.length===1?'a':'e'} per ${F.meal==='p'?'pranzo':'cena'}`;
  if(near.length){$('#rlist').innerHTML=near.map(card).join('');return}
  $('#rlist').innerHTML=out.length?out.map(card).join(''):`<div class="empty">Nessuna ricetta con questi filtri. Allarga le calorie, accetta più ingredienti mancanti${S.ai==='on'?' o chiedi idee a Claude':''}.</div>`;
}
function card({r,f,kcal,prot,miss}){
  const have=haveKeys();
  const chips=r.i.filter(([k])=>!BASE.includes(k)).map(([k,,o])=>`<li class="${have.has(k)?'':o?'o':'m'}">${esc(INGR[k][0])}${!have.has(k)&&o?' (facoltativo)':''}</li>`).join('');
  const dosi=r.i.map(([k,g,o])=>k==='spezie'?`<li>Sale, pepe, aglio ed erbe: q.b.</li>`:`<li>${esc(INGR[k][0])}${o?' (facoltativo)':''}: <b>${gr(g*f)} g</b></li>`).join('');
  const mtxt=miss.length?`<span class="st">${miss.length===1?'Manca 1 ingrediente':`Mancano ${miss.length} ingredienti`}</span>`:'<span class="st full">Hai tutto</span>';
  return `<article class="rc"><div class="rh"><h3>${esc(r.n)}</h3><div class="kcal">${fmt(kcal)}<small>kcal${f!==1?' · porzione ×'+String(f).replace('.',','):''}</small></div></div>
  <p class="meta">${mtxt}<span>${r.t} min</span><span>${fmt(prot)} g proteine</span></p><ul class="ings">${chips}</ul>
  <details><summary>Dosi e procedimento</summary><ul class="dosi">${dosi}</ul><ol>${r.s.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details></article>`;
}
$('#f-kp').innerHTML=KP.map(([l,a,b])=>`<button type="button" data-min="${a}" data-max="${b}">${l}</button>`).join('');
$('#f-meal').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.meal=b.dataset.v;syncF();renderRecipes()}});
$('#f-kp').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.min=+b.dataset.min;F.max=+b.dataset.max;syncF();renderRecipes()}});
$('#f-miss').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.miss=+b.dataset.v;syncF();renderRecipes()}});
for(const id of ['kmin','kmax'])$('#'+id).addEventListener('input',()=>{const a=Math.max(0,+$('#kmin').value||0),b=Math.max(0,+$('#kmax').value||0);F.min=a;F.max=b&&b<a?0:b;syncF();renderRecipes()});
$('#f-fit').addEventListener('change',e=>{F.fit=e.target.checked;syncF();renderRecipes()});
$('#f-prot').addEventListener('change',e=>{F.prot=e.target.checked;syncF();renderRecipes()});

/* idee da Claude */
let actl=null;
async function aiRecipes(again){
  actl?.abort();const c=actl=new AbortController();
  const items=[...S.pantry.values()].filter(i=>i.v!=='no').map(i=>i.n);
  const lo=F.min||(F.max?Math.max(250,F.max-250):400),hi=F.max||(F.min?F.min+250:800);
  $('#aibox').innerHTML=`<div class="rc ai"><div class="pend" style="padding:0"><span class="spin" aria-hidden="true"></span><span style="flex:1">Claude sta pensando a 3 ricette con la tua dispensa…</span><button class="btn" type="button" id="b-astop">Ferma</button></div></div>`;
  $('#b-astop').addEventListener('click',()=>{actl?.abort();$('#aibox').innerHTML=''});
  const P=`Sei un cuoco vegano italiano attento alla nutrizione. Proponi 3 ricette VEGANE diverse tra loro per ${F.meal==='p'?'pranzo':'cena'}, per 1 porzione, ciascuna tra ${lo} e ${hi} kcal${F.prot?', con almeno 20 g di proteine':''}, pronte in massimo 40 minuti.
${items.length?`Usa il più possibile questi ingredienti che ho in dispensa: ${items.join(', ')}.`:'La dispensa è vuota: usa ingredienti comuni da discount italiano.'}
Considera sempre disponibili: olio extravergine, sale, pepe, aglio, spezie secche, erbe, aceto, acqua. Puoi aggiungere al massimo 2 ingredienti che non ho, segnandoli con "inDispensa": false.
Calcola kcal e proteine con valori nutrizionali standard (pesi a crudo, legumi in scatola sgocciolati).
Rispondi solo con un array JSON:
[{"nome":"...","minuti":25,"kcal":580,"proteine":24,"ingredienti":[{"nome":"pasta secca","grammi":80,"inDispensa":true}],"passaggi":["...","..."]}]`;
  try{
    const o={signal:c.signal};if(again)o.cache=false;
    const j=await S.sample.json(P,o);
    const list=(Array.isArray(j)?j:[]).map(x=>({n:str(x?.nome),t:+x?.minuti||0,k:+x?.kcal||0,p:+x?.proteine||0,ing:(Array.isArray(x?.ingredienti)?x.ingredienti:[]).map(i=>({n:str(i?.nome),g:+i?.grammi||0,h:i?.inDispensa!==false})).filter(i=>i.n),s:arr(x?.passaggi)})).filter(x=>x.n&&x.ing.length).slice(0,3);
    if(!list.length)throw {code:'invalid_json'};
    $('#aibox').innerHTML=`<div class="rinfo" style="margin-top:0"><span class="note">Idee di Claude · valori stimati</span><span class="acts"><button class="btn" type="button" id="b-aimore">Altre idee</button><button class="btn" type="button" id="b-aiclose">Chiudi</button></span></div><div class="rlist">${list.map(x=>`<article class="rc ai"><div class="rh"><h3>${esc(x.n)} <span class="tag">Claude</span></h3><div class="kcal">${fmt(x.k)}<small>kcal</small></div></div>
      <p class="meta">${x.t?`<span>${fmt(x.t)} min</span>`:''}<span>${fmt(x.p)} g proteine</span></p><ul class="ings">${x.ing.map(i=>`<li class="${i.h?'':'m'}">${esc(i.n)}</li>`).join('')}</ul>
      <details><summary>Dosi e procedimento</summary><ul class="dosi">${x.ing.map(i=>`<li>${esc(i.n)}${i.g?`: <b>${fmt(i.g)} g</b>`:''}</li>`).join('')}</ul><ol>${x.s.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details></article>`).join('')}</div>`;
    $('#b-aimore').addEventListener('click',()=>aiRecipes(true));
    $('#b-aiclose').addEventListener('click',()=>{$('#aibox').innerHTML=''});
  }catch(e){if(e?.code==='cancelled')return;$('#aibox').innerHTML=`<div class="empty">${esc(aiMsg(e))}</div>`}
}
$('#b-ai').addEventListener('click',()=>aiRecipes(false));

/* ---------- Schede, avvisi, avvio ---------- */
const VIEWS=['controlla','dispensa','ricette'];
function go(t){
  if(!VIEWS.includes(t))t='controlla';
  for(const v of VIEWS){$('#v-'+v).hidden=v!==t;$(`[data-tab=${v}]`).setAttribute('aria-current',v===t?'page':'false')}
  window.scrollTo(0,0);
  const on=t==='ricette'&&$('#f-kp [aria-pressed=true]');if(on)$('#f-kp').scrollLeft=on.offsetLeft-16;
}
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.tab)));
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS.includes(h))go(h)});
let tt;
function toast(msg,btn,fn){
  const el=$('#toast'),b=$('#toastbtn');$('#toastmsg').textContent=msg;b.hidden=!btn;
  if(btn){b.textContent=btn;b.onclick=()=>{el.hidden=true;fn()}}
  el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,btn?6000:3200);
}
/* tema: scuro se non si sceglie altro */
const isLight=()=>document.documentElement.dataset.theme==='light';
function themeUI(){$('#b-theme').setAttribute('aria-label',isLight()?'Passa al tema scuro':'Passa al tema chiaro');$('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(document.body).backgroundColor)}
$('#b-theme').addEventListener('click',()=>{const t=isLight()?'dark':'light';document.documentElement.dataset.theme=t;LS.set('dv:theme',t);themeUI()});
themeUI();
go(location.hash.slice(1));syncF();renderPantry();renderRecipes();renderHistory();aiUI();
store.init();
(async()=>{
  let s=null;try{s=await self.claude?.use?.('sample')}catch{}
  if(!s){S.ai='off';aiUI();return}
  S.sample=s;try{S.lim=await s.limits()}catch{S.lim=null}
  S.ai='on';aiUI();if(cur)showResult(cur);
})();
}
