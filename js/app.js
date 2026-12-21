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
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const CATS=['Legumi','Proteine vegetali','Cereali e pasta','Verdura','Frutta','Alternative vegetali','Frutta secca e semi','Conserve e sughi','Condimenti e spezie','Colazione e snack','Bevande','Altro'];
const VLAB={si:'Vegano',no:'Non vegano',forse:'Da verificare',nd:'Non so ancora'};
const VMIN={si:'sì',no:'no',forse:'?',nd:'–'};
const SRC={locale:'Analisi degli ingredienti',off:'Open Food Facts',base:'Prodotto di base'};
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
function guessV(n,k){const a=analyze(n);if(a.v==='no')return 'no';if(k&&INGR[k][5]==='s')return 'si';if(a.v==='forse'||k)return 'forse';return null}

/* ---------- Stato e salvataggio ---------- */
const S={pantry:new Map(),checks:new Map(),spesa:new Map(),review:[]};
const store={
  init(){for(const k of ['spesa','pantry','checks']){S[k].clear();for(const it of LS.get('dv:'+k)||[])if(it?.id)S[k].set(it.id,it)}draw('pantry');draw('checks')},
  put(kind,...items){for(const it of items)S[kind].set(it.id,it);this.save(kind)},
  del(kind,...ids){for(const id of ids)S[kind].delete(id);this.save(kind)},
  save(kind){draw(kind);LS.set('dv:'+kind,[...S[kind].values()])}
};
function draw(kind){if(kind==='checks')renderHistory();else if(kind==='spesa')renderSpesa();else{renderPantry();renderSpesa();renderRecipes()}}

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
const OFF_F='code,product_name,product_name_it,brands,ingredients_text_it,ingredients_text,ingredients_analysis_tags,labels_tags,allergens_tags,traces_tags';
async function offProduct(ean){const j=await offGet(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=${OFF_F}`);if(j===undefined)return undefined;return j?.status===1&&j.product?j.product:null}
/* ricerca per nome: il servizio dedicato di Open Food Facts. /cgi/search.pl non va usato: agli anonimi risponde 503.
   La query è in sintassi Lucene, quindi dal testo passano solo lettere, numeri e apostrofi, in minuscolo (AND, OR, NOT) */
const senzaLingua=t=>String(t).replace(/^\w\w:/,'');
async function offSearch(q){
  q=q.toLowerCase().replace(/[^\p{L}\p{N}']+/gu,' ').trim();if(!q)return [];
  const j=await offGet(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q+' countries:"en:italy"')}&langs=it&page_size=10&fields=code,product_name,product_name_it,brands,labels,allergens,ingredients_text,ingredients_text_it,ingredients_analysis_tags`);
  if(j===undefined)return undefined;
  return (Array.isArray(j?.hits)?j.hits:[]).filter(p=>/^\d+$/.test(p.code)&&(p.product_name_it||p.product_name))
    .map(p=>({...p,brands:cap(senzaLingua([].concat(p.brands||'')[0])),labels_tags:p.labels,allergens_tags:p.allergens}));
}
const TRACCE={nuts:'frutta a guscio',milk:'latte',eggs:'uova',soybeans:'soia',gluten:'glutine',peanuts:'arachidi','sesame-seeds':'sesamo',celery:'sedano',mustard:'senape',fish:'pesce',crustaceans:'crostacei',molluscs:'molluschi',lupin:'lupini','sulphur-dioxide-and-sulphites':'solfiti'};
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
    v=it?'si':'forse';reasons=['Sulla confezione è dichiarato vegano'+(it?' e tra gli ingredienti non ce ne sono di origine animale.':'.'),`Open Food Facts riporta però ${alr.length===1?'un allergene':'allergeni'} di origine animale (${alr.map(x=>x.split(': ')[1]).join(', ')}): in caso di allergia controlla l'etichetta.`];
  }
  else if(alr.length)v='no',reasons=alr;
  else if(tags.includes('en:non-vegan')){v='no';reasons=['Open Food Facts lo classifica non vegano.']}
  else if(vegLabel){v='si';reasons=['Sulla confezione è dichiarato vegano.']}
  else if(tags.includes('en:vegan')&&!a.may.length){v='si';reasons=['Nessun ingrediente di origine animale.']}
  else if(a.may.length||tags.includes('en:maybe-vegan')){v='forse';reasons=a.may.length?a.may:['Alcuni ingredienti potrebbero essere di origine animale.']}
  else if(it){v='si';reasons=['Nessun ingrediente di origine animale riconosciuto.']}
  else if(ingr){v='forse';reasons=['Gli ingredienti non sono in italiano e non posso controllarli: guarda la confezione.']}
  else{v='nd';reasons=['Su Open Food Facts mancano gli ingredienti di questo prodotto.']}
  const tr=(p.traces_tags||[]).map(t=>{t=t.replace(/^\w+:/,'');return TRACCE[t]||t.replace(/-/g,' ')}).join(', ');
  return {v,name,brand:str(p.brands).split(',')[0]||'',ean,reasons,traces:tr?`Può contenere tracce di ${tr}.`:a.traces.join(' '),ingr:ingr.slice(0,1500),src:'off',q:ean,t:Date.now()};
}

/* ---------- Foto: ridimensiona e leggi il codice a barre ---------- */
async function prepImage(file,max=1600){
  let src;
  try{src=await createImageBitmap(file)}catch{src=await new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=ko;im.src=URL.createObjectURL(file)})}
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
  async open(){
    if(!navigator.mediaDevices?.getUserMedia||!this.el.showModal){$('#f-bar').click();return}
    const id=++this.run,alive=()=>id===this.run&&this.el.open;
    this.el.showModal();this.el.classList.remove('live');$('#b-torch').hidden=true;this.msg('Apro la fotocamera…');
    let st;
    try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})}
    catch(e){if(alive())this.msg(e?.name==='NotAllowedError'?'Non ho il permesso di usare la fotocamera. Puoi darlo dalle impostazioni del browser, oppure usare una foto.':'Non riesco ad aprire la fotocamera. Prova con una foto.');return}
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
      if(code&&okEAN(code)){if(code===last){navigator.vibrate?.(40);this.close();checkEAN(code,{scan:true});return}last=code}
      else if(Date.now()-t0>12e3)this.msg('Non riesco a leggerlo: avvicinati, cerca più luce o scrivi il codice a mano.');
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
$('#b-scrivi').addEventListener('click',()=>{scan.close();$('#q').value='';$('#q').focus()});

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
const row=(r,attr)=>`<button type="button" ${attr}><span class="mini ${esc(r.v)}" aria-hidden="true">${VMIN[r.v]||'–'}</span><span class="nm"><b>${esc(r.name)}</b><small>${esc([label(r),r.brand].filter(Boolean).join(' · '))}</small></span></button>`;
const SCHEDA=e=>`<a class="lnk" href="https://world.openfoodfacts.org/product/${esc(e)}" target="_blank" rel="noopener">Scheda su Open Food Facts</a>`;
let cur=null,opt={},found=null;
/* o: come ci si è arrivati → quali strade offrire dopo.
   scan = dalla fotocamera, list = dalla lista dei risultati, q = parole cercate, retry = riprova, solo = nessuna azione */
function showResult(r,o={}){
  cur=r;opt=o;
  const v=r.v||'nd',src=r.src?(SRC[r.src]||'')+(r.fromHist?' · già controllato':''):'';
  const why=(r.reasons||[]).map(x=>`<li>${esc(x)}</li>`).join('');
  const acts=[],add=(a,t,p)=>acts.push(`<button class="btn${p?' pri':''}" type="button" data-a="${a}">${t}</button>`);
  if(o.retry)add('retry','Riprova',1);
  else if(v==='nd'&&!o.solo)add('ingr','Incolla gli ingredienti',1);
  if((v==='si'||v==='forse')&&r.src&&r.src!=='locale')add('add','Aggiungi alla dispensa',v==='si');
  if(o.scan)add('scan','Scansiona un altro',v==='no');
  if(o.list)add('list','Torna ai risultati');
  if(o.q)add('find','Cerca tra i prodotti');
  resEl.innerHTML=`<article class="res" data-v="${esc(v)}">
    <div class="vb"><strong>${esc(label(r))}</strong>${src?`<span class="src">${esc(src)}</span>`:''}</div>
    <div class="rb">
      <div><h3>${esc(r.name||'Prodotto')}</h3>${r.brand||r.ean?`<p class="note">${esc([r.brand,r.ean].filter(Boolean).join(' · '))}</p>`:''}</div>
      ${why?`<ul class="why">${why}</ul>`:''}
      ${r.alt?`<p class="alt"><b>Al suo posto</b> ${esc(r.alt)}</p>`:''}
      ${r.traces?`<p class="note">${esc(r.traces)}${/latte|uov|pesce|crostacei|molluschi/i.test(r.traces)?' Le tracce non rendono il prodotto non vegano.':''}</p>`:''}
      ${r.ingr?`<details${v==='no'||v==='forse'?' open':''}><summary>Ingredienti</summary><p class="ingr">${v==='si'?esc(r.ingr):mark(r.ingr)}</p></details>`:''}
      ${acts.length?`<div class="acts">${acts.join('')}</div>`:''}
      ${r.ean?SCHEDA(r.ean):''}
    </div></article>`;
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
  if(a==='add'){addItems([{n:cur.name,v:cur.v}]);toast(`${cap(cur.name)} aggiunto alla dispensa`,'Vedi',()=>nav('dispensa',true))}
  if(a==='scan')scan.open();
  if(a==='find')searchProducts(opt.q);
  if(a==='retry')opt.retry();
  if(a==='ingr')openIngr(cur.ean?cur:null);
});
function saveCheck(r){
  if(!r||r.v==='nd')return;
  const id=r.ean?'e'+r.ean:'n'+slug(r.name);
  S.checks.set(id,{id,q:r.q||'',name:r.name||'',brand:r.brand||'',ean:r.ean||'',v:r.v,reasons:r.reasons||[],traces:r.traces||'',ingr:r.ingr||'',src:r.src||'',t:Date.now()});
  const old=[...S.checks.values()].sort((a,b)=>b.t-a.t).slice(200);
  store.del('checks',...old.map(x=>x.id));
}
/* alternative per gli ingredienti cercati per nome (chiavi = etichette di NONR) */
const ALT={'Latte e derivati':'bevanda e yogurt di soia o avena, panna vegetale, lievito alimentare invece del formaggio grattugiato.','Uova':'farina di ceci e acqua per le frittate, banana schiacciata o semi di lino nei dolci.','Prodotti delle api':"sciroppo d'agave, d'acero o malto di riso.",'Gelatina o collagene':'agar agar.','Carne o grassi animali':'legumi, tofu, seitan o tempeh.','Pesce o frutti di mare':'ceci schiacciati, tofu e alga nori per il sapore di mare.'};
function localName(q){
  const a=analyze(q),k=matchKey(q),r={name:cap(q),src:'base',q};
  if(a.v==='no')return {...r,v:'no',reasons:a.non,alt:ALT[Object.keys(ALT).find(l=>a.non[0].startsWith(l))]};
  if(a.v==='forse')return {...r,v:'forse',src:'',reasons:a.may};
  if(k)return INGR[k][5]==='s'?{...r,v:'si',reasons:[`${INGR[k][0]}: prodotto vegetale di base.`]}:{...r,v:'forse',reasons:[`${INGR[k][0]}: a volte contiene latte, uova o strutto. Controlla gli ingredienti.`]};
  return {...r,v:'nd',src:'',reasons:['Non ho trovato questo prodotto.']};
}
const guasto=()=>busy?'Open Food Facts è sovraccarico in questo momento: riprova tra poco.':'Non riesco a raggiungere Open Food Facts: controlla la connessione e riprova.';
const MESE=2592e6;
async function checkEAN(ean,o={}){
  $('#q').value=ean;
  const h=S.checks.get('e'+ean);if(h&&(Date.now()-h.t<MESE||h.src==='locale')){newC();showResult({...h,fromHist:true},o);return}
  const c=newC();showPending('Cerco su Open Food Facts…');const p=await offProduct(ean);if(c.signal.aborted)return;
  if(p){const r=fromOFF(p,ean);saveCheck(r);showResult(r,o);return}
  if(h){showResult({...h,fromHist:true},o);return}
  if(p===undefined)showResult({v:'nd',name:'Codice '+ean,reasons:[guasto()]},{...o,retry:()=>checkEAN(ean,o)});
  else showResult({v:'nd',name:'Codice '+ean,ean,reasons:['Il prodotto non è su Open Food Facts. Se hai la confezione, copia o scrivi gli ingredienti: li controllo io.']},o);
}
async function checkName(q){
  newC();const n=norm(q),loc=localName(q);
  if(/^e[\s-]?\d{3,4}[a-f]?$/i.test(q)){
    const name='E'+q.replace(/^e[\s-]?/i,'');
    showResult(loc.v==='nd'?{v:'nd',name,reasons:['Non è tra gli additivi animali o di origine incerta che riconosco.']}:{...loc,name,src:''},{solo:true});return;
  }
  const hit=[...S.checks.values()].filter(c=>norm(c.name)===n).sort((a,b)=>b.t-a.t)[0];
  if(hit){showResult({...hit,fromHist:true},{q});return}
  if(loc.v!=='nd'){showResult(loc,{q});return}
  searchProducts(q);
}
const ORD=['si','forse','nd','no']; /* prima i vegani */
async function searchProducts(q){
  const c=newC();showPending('Cerco su Open Food Facts…');const list=await offSearch(q);if(c.signal.aborted)return;
  if(list?.length){showList(q,list.map(p=>fromOFF(p,String(p.code))).sort((a,b)=>ORD.indexOf(a.v)-ORD.indexOf(b.v)));return}
  const n=norm(q),old=[...S.checks.values()].filter(c=>norm(c.name+' '+c.brand).includes(n)).sort((a,b)=>b.t-a.t).slice(0,10).map(c=>({...c,fromHist:true}));
  if(old.length){showList(q,old,list?'Non ho trovato altro: ecco quelli che hai già controllato.':`${busy?'Open Food Facts non risponde':'Senza connessione'}: ecco quelli che hai già controllato.`);return}
  showResult({...localName(q),v:'nd',src:'',reasons:[list?'Non ho trovato prodotti con questo nome. Prova con meno parole, oppure incolla gli ingredienti.':guasto()]},list?{}:{retry:()=>searchProducts(q)});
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
  const c=newC();showPending('Leggo il codice a barre…');
  try{
    const code=await decodeBarcode(await prepImage(f));if(c.signal.aborted)return;
    if(code)return checkEAN(code,{scan:true});
    showResult({v:'nd',name:'Codice non leggibile',reasons:['Avvicinati, inquadra solo il codice e cerca una luce uniforme.']},{scan:true});
  }catch{showResult({v:'nd',name:'Foto non leggibile',reasons:['Prova con un\'altra foto.']},{scan:true})}
});
function renderHistory(){
  const n=norm($('#hq').value.trim());
  const all=[...S.checks.values()].sort((a,b)=>b.t-a.t);
  const list=all.filter(c=>!n||norm(c.name+' '+c.brand+' '+c.ean).includes(n)).slice(0,100);
  $('#hcount').textContent=all.length?`${all.length} prodott${all.length===1?'o':'i'}`:'';
  $('#ex').hidden=!!all.length;$('#hq').hidden=all.length<6&&!n;
  $('#hlist').innerHTML=list.length?list.map(c=>`<li>${row(c,`data-id="${esc(c.id)}"`)}<button class="x" type="button" data-del="${esc(c.id)}" aria-label="Elimina ${esc(c.name)}">×</button></li>`).join('')
    :`<li class="empty">${all.length?'Nessun risultato.':'I prodotti che controlli finiscono qui: la seconda volta la risposta è immediata.'}</li>`;
}
$('#hq').addEventListener('input',renderHistory);
$('#hlist').addEventListener('click',e=>{
  const d=e.target.closest('[data-del]');if(d){const it=S.checks.get(d.dataset.del);store.del('checks',d.dataset.del);if(it)toast('Eliminato dalla cronologia','Annulla',()=>store.put('checks',it));return}
  const b=e.target.closest('[data-id]');if(b){const it=S.checks.get(b.dataset.id);if(it)showResult({...it,fromHist:true})}
});

/* ---------- DISPENSA ---------- */
function addItems(list){
  const out=new Map();
  for(const x of list){
    const name=cap(x.n);if(!name)continue;
    const id='p'+slug(name),k=x.k!==undefined&&x.k!==null&&INGR[x.k]?x.k:matchKey(name);
    const old=out.get(id)||S.pantry.get(id),q=Math.max(1,x.q|0||1);
    out.set(id,old?{...old,q:(old.q||1)+q,t:Date.now()}:{id,n:name,k:k||null,c:x.c&&CATS.includes(x.c)?x.c:catFor(k,name),v:x.v||guessV(name,k),q,t:Date.now()});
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
    const rank=k=>{const w=[norm(INGR[k][0]),...norm(INGR[k][4]).split('|')];return w.some(x=>x.startsWith(f))?0:w.some(x=>x.includes(' '+f))?1:9};
    ks=Object.keys(INGR).filter(k=>!BASE.includes(k)).map(k=>[rank(k),k]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  }else{const have=new Set([...S.pantry.values()].map(i=>i.k));ks=SUGG.filter(k=>!have.has(k))}
  const el=$('#sugg');el.innerHTML=ks.slice(0,8).map(k=>`<button class="chip" type="button" data-k="${k}">+ ${esc(INGR[k][0])}</button>`).join('');
  el.hidden=!ks.length;el.scrollLeft=0;
}
function renderPantry(){
  const items=[...S.pantry.values()];renderSugg();
  const tot=items.reduce((s,i)=>s+(i.q||1),0);
  $('#pcount').textContent=items.length?`${items.length} prodott${items.length===1?'o':'i'} in casa${tot>items.length?` (${tot} confezioni)`:''}.`:'Scrivi cosa hai in casa, anche più cose separate da virgola.';
  $('#ptools').hidden=!items.length;const nv=items.filter(i=>i.v==='no').length;$('#psum').textContent=nv?(nv===1?'1 prodotto non vegano, escluso dalle ricette':`${nv} prodotti non vegani, esclusi dalle ricette`):'';
  if(!items.length){$('#plist').innerHTML=`<div class="empty">La dispensa è vuota. Aggiungi quello che hai e in Ricette trovi subito cosa puoi cucinare.</div>`;return}
  const g={};for(const it of items)(g[it.c||'Altro']??=[]).push(it);
  $('#plist').innerHTML=CATS.filter(c=>g[c]).map(c=>`<div class="grp"><h3 class="sec">${esc(c)}</h3><div class="items">${g[c].sort((a,b)=>a.n.localeCompare(b.n,'it')).map(it=>`<span class="it"><span>${esc(it.n)}</span>${it.q>1?`<em>×${it.q}</em>`:''}${it.v==='no'?'<span class="bad">non vegano</span>':it.v==='forse'?'<span class="meh">?</span>':''}<button class="x" type="button" data-p="${esc(it.id)}" aria-label="${it.q>1?'Togli una confezione di':'Togli'} ${esc(it.n)}">${it.q>1?'−':'×'}</button></span>`).join('')}</div></div>`).join('');
}
$('#addform').addEventListener('submit',e=>{
  e.preventDefault();const v=$('#addq').value;const parts=v.split(/[,;\n]+/).map(s=>s.trim()).filter(Boolean);
  if(!parts.length)return;$('#addq').value='';const n=addItems(parts.map(n=>({n})));
  toast(n===1?`${cap(parts[0])} aggiunto`:`${n} prodotti aggiunti`);
});
$('#addq').addEventListener('input',renderSugg);
$('#sugg').addEventListener('mousedown',e=>e.preventDefault()); /* la tastiera resta aperta */
$('#sugg').addEventListener('click',e=>{
  const b=e.target.closest('[data-k]');if(!b)return;const i=$('#addq'),k=b.dataset.k;
  if(frag().trim()){i.value=i.value.slice(0,i.value.length-frag().length);if(i.value)i.value+=' '}
  addItems([{n:INGR[k][0],k}]);toast(`${INGR[k][0]} aggiunto`);
});
$('#plist').addEventListener('click',e=>{
  const b=e.target.closest('[data-p]');if(!b)return;const it=S.pantry.get(b.dataset.p);if(!it)return;
  if(it.q>1)store.put('pantry',{...it,q:it.q-1});
  else{store.del('pantry',it.id);toast(`${it.n} tolto`,'Annulla',()=>store.put('pantry',it))}
});
$('#b-clear').addEventListener('click',()=>{$('#clearbox').hidden=false;$('#b-clearno').focus()});
$('#b-clearno').addEventListener('click',()=>{$('#clearbox').hidden=true});
$('#b-clearyes').addEventListener('click',()=>{const all=[...S.pantry.values()];store.del('pantry',...all.map(it=>it.id));$('#clearbox').hidden=true;toast('Dispensa svuotata','Annulla',()=>store.put('pantry',...all))});

$('#b-cook').addEventListener('click',()=>nav('ricette',true));

/* lista della spesa: arriva dalle ricette; spuntare = comprato = in dispensa */
function renderSpesa(){
  const l=[...S.spesa.values()].sort((a,b)=>a.t-b.t);
  $('#spesa').hidden=!l.length;
  $('#slist').innerHTML=l.map(x=>`<li><label><input type="checkbox" data-s="${esc(x.id)}"><span>${esc(x.n)}</span></label><button class="x" type="button" data-sx="${esc(x.id)}" aria-label="Togli ${esc(x.n)} dalla spesa">×</button></li>`).join('');
}
function toSpesa(keys){const l=keys.filter(k=>INGR[k]&&!S.spesa.has(k)).map((k,i)=>({id:k,n:INGR[k][0],t:Date.now()+i}));if(l.length)store.put('spesa',...l);return l.length}
$('#slist').addEventListener('change',e=>{
  const x=S.spesa.get(e.target.dataset.s);if(!x)return;const pid='p'+slug(x.n),old=S.pantry.get(pid);
  store.del('spesa',x.id);addItems([{n:x.n,k:x.id}]);
  toast(`${x.n}: comprato, è in dispensa`,'Annulla',()=>{old?store.put('pantry',old):store.del('pantry',pid);store.put('spesa',x)});
});
$('#slist').addEventListener('click',e=>{const x=S.spesa.get(e.target.closest('[data-sx]')?.dataset.sx);if(x){store.del('spesa',x.id);toast(`${x.n} tolto dalla spesa`,'Annulla',()=>store.put('spesa',x))}});
$('#b-share').addEventListener('click',async()=>{
  const text='Da comprare:\n'+[...S.spesa.values()].sort((a,b)=>a.t-b.t).map(x=>'- '+x.n).join('\n');
  try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);toast('Lista copiata')}}catch(e){if(e?.name!=='AbortError')toast('Non riesco a condividere la lista')}
});

/* scontrino */
function rStat(msg,busy){
  $('#rstat').innerHTML=msg?`<div class="pend" style="padding:12px 0 0">${busy?'<span class="spin" aria-hidden="true"></span>':''}<span style="flex:1">${esc(msg)}</span></div>`:'';
}
/* Scontrini di qualsiasi supermercato: contano le righe "descrizione … prezzo".
   Righe con un prezzo che non sono prodotti; parole intere, altrimenti "iva" cancella "oliva" */
const SKIP=/\b(totale|subtotale|sub ?tot|tot|scont[oi]|resto|contant[ei]|pagament[oi]|pagato|bancomat|carta|credito|debito|satispay|ticket|iva|importo|documento|commerciale|scontrino|risparmio|risparmiato|punti|coupon|reso|cauzione|arrotondamento|riscosso|di cui|shopper|sacchett[oi]|vendita|buon[oi] (pasto|spesa|sconto))\b|^(data|ora|cassa|operatore|euro)\b|^(bust[ae]|bors[ae])( (bio|spesa|compost|biodegr|riutil|ortofrutta|grande|piccola|media)|$)|\d{2}[\/.-]\d{2}[\/.-]\d{2,4}/;
const PREZZO=/^(.*?)(?:^|\s|€)\s*(-?\s?\d{1,4}[.,]\d{2}-?)\s*(?:€|eur)?\s*[*#]?\s*(?:[A-Z]{1,2}\d?)?\s*[*#]?$/i;
const num=t=>parseFloat(String(t).replace(/\s/g,'').replace(',','.'));
/* toglie dalla descrizione IVA, codici, formati e quantità; restituisce nome e numero di confezioni */
function descr(t){
  let q=1,m,prima;t=t.trim();
  if(m=t.match(/^(\d{1,3})\s*(?:pz\.?|n[r.]*)?\s*[x×*]\s*(?:€\s*)?\d+[.,]\d{2}(?:\s*€)?(?=\s|$)/i)||t.match(/^(\d{1,2})\s*(?:pz\.?|[x×])\s+(?=\D)/i)){q=+m[1];t=t.slice(m[0].length)}
  t=t.replace(/^\s*\d+[.,]\d+\s*(kg|g|l)\b.*$/i,'').replace(/^[*#\s]+/,'').replace(/^\d{5,14}\s+/,'');
  do{prima=t;
    if(m=t.match(/\s+\d+[.,]\d{2}\s*€?\s*[x×*]\s*(\d{1,3})$/i)||t.match(/\s+(\d{1,3})\s*[x×*]\s*€?\s*\d+[.,]\d{2}\s*€?$/i)||t.match(/\s+(\d{1,2})\s+€?\s*\d+[.,]\d{2}$/)){q=+m[1];t=t.slice(0,m.index)}
    t=t.replace(/\s+\d{1,2}([.,]\d{1,2})?\s*%$/,'').replace(/\s+\*?VI\*?$/,'').replace(/\s*€$/,'').replace(/\s+\d{5,14}$/,'')
      .replace(/\s+(?:(?:kg|gr?|lt?|ml|cl)\.?\s?\d+([.,]\d+)?|\d+([.,]\d+)?\s?(?:kg|gr?|lt?|ml|cl|pz)\.?)$/i,'').trim();
  }while(t!==prima);
  return {n:/[a-zà-ù]{3}/i.test(t)?t:'',q:Math.max(1,q)};
}
function parseLocal(txt){
  const m=new Map();let sopra='',ultimo=null,attesa=null;
  for(let line of String(txt).split(/\r?\n/)){
    line=line.replace(/\s+/g,' ').trim();if(!line)continue;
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
function showReview(list){
  S.review=list;rStat(list.length?`Ho trovato ${list.length} prodott${list.length===1?'o':'i'}: togli la spunta a quelli che non vuoi aggiungere.`:'');
  $('#revlist').innerHTML=list.map((x,i)=>`<li><label><input type="checkbox" data-i="${i}" ${x.sel?'checked':''}><span style="flex:1">${esc(x.n)}${x.q>1?` ×${x.q}`:''}<span class="o">${esc([x.c,x.o].filter(Boolean).join(' · '))}</span></span>${x.v==='no'?'<span class="bad" style="color:var(--tom);font-size:12px;font-weight:600">non vegano</span>':x.v==='forse'?'<span style="color:var(--amb);font-size:12px;font-weight:600">da verificare</span>':''}</label></li>`).join('');
  $('#rrev').hidden=!list.length;updRadd();
}
function updRadd(){const n=S.review.filter(x=>x.sel).length;$('#b-radd').textContent=`Aggiungi ${n} alla dispensa`;$('#b-radd').disabled=!n}
$('#revlist').addEventListener('change',e=>{const i=e.target.dataset.i;if(i!==undefined){S.review[i].sel=e.target.checked;updRadd()}});
$('#b-radd').addEventListener('click',()=>{const n=addItems(S.review.filter(x=>x.sel));S.review=[];$('#rrev').hidden=true;$('#rtxtbox').hidden=true;$('#rtxt').value='';rStat('');toast(`${n} prodotti aggiunti alla dispensa`)});
$('#b-rcancel').addEventListener('click',()=>{S.review=[];$('#rrev').hidden=true;rStat('')});
function receiptText(t){
  if(!t.trim()){rStat('Incolla prima il testo dello scontrino.');return}
  const l=parseLocal(t);l.length?showReview(l):rStat('Non trovo righe con un prezzo: controlla il testo incollato.');
}
$('#b-rtxt').addEventListener('click',()=>{$('#rtxtbox').hidden=!$('#rtxtbox').hidden;if(!$('#rtxtbox').hidden)$('#rtxt').focus()});
$('#b-rgo').addEventListener('click',()=>receiptText($('#rtxt').value));
$('#b-rpdf').addEventListener('click',()=>$('#f-rpdf').click());
async function readPdf(file){
  if(!window.pdfjsLib){await loadScript(PDFW);await loadScript(PDFJS);window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW}
  const doc=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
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
$('#f-rpdf').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  rStat('Apro il PDF…',true);
  try{
    const l=parseLocal(await readPdf(f));l.length?showReview(l):rStat('In questo PDF non trovo righe leggibili: prova a incollare il testo.');
  }catch{rStat('Non riesco ad aprire questo PDF.')}
});

/* ---------- RICETTE ---------- */
const RC=RICETTE.map((r,i)=>{let k=0,p=0;for(const [key,g] of r.i){k+=INGR[key][1]*g/100;p+=INGR[key][2]*g/100}return {...r,id:i,k,p}});
const KP=[['Tutte',0,0],['Fino a 450',0,450],['450–600',450,600],['600–750',600,750],['750–900',750,900]];
/* il pasto segue l'ora e non si salva: di sera si apre sempre su Cena */
const F={min:0,max:0,fit:true,miss:2,prot:false,pers:1,...LS.get('dv:f'),meal:new Date().getHours()<16?'p':'c'};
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
  $('#persn').textContent=F.pers===1?'1 persona':`${F.pers} persone`;$('#b-pmeno').disabled=F.pers<=1;$('#b-ppiu').disabled=F.pers>=8;
  const custom=(F.min||F.max)&&!KP.some(([,a,b])=>a===F.min&&b===F.max);
  $('#f-sum').textContent=[custom?(F.max?`${F.min||0}–${F.max} kcal`:`da ${F.min} kcal`):'',F.miss===99?'qualsiasi ingrediente mancante':F.miss?`max ${F.miss} mancant${F.miss===1?'e':'i'}`:'solo con quello che ho',F.fit?'porzioni adattate':'',F.prot?'20 g di proteine':''].filter(Boolean).join(' · ');
}
function renderRecipes(){
  const have=haveKeys(),empty=!S.pantry.size,cena=F.meal==='c';
  const lo=F.min||0,hi=F.max||Infinity,ranged=!!(F.min||F.max);
  const target=F.min&&F.max?(F.min+F.max)/2:F.max?F.max*.92:F.min?F.min*1.1:0;
  /* tutte quelle che rispettano pasto, calorie e proteine; poi si guarda cosa manca */
  const all=RC.filter(r=>r.m.includes(F.meal)).map(r=>{
    const f=F.fit&&ranged?Math.round(Math.min(1.6,Math.max(.6,target/r.k))*20)/20:1;
    return {r,f,kcal:r.k*f,prot:r.p*f,miss:r.i.filter(([k,,o])=>!o&&!have.has(k)).map(x=>x[0]),used:r.i.filter(([k])=>have.has(k)&&!BASE.includes(k)).length};
  }).filter(x=>x.kcal>=lo-1&&x.kcal<=hi+1&&(!F.prot||x.prot>=20))
    .sort((a,b)=>a.miss.length-b.miss.length||b.used-a.used||Math.abs(a.kcal-target)-Math.abs(b.kcal-target));
  const full=all.filter(x=>!x.miss.length).length;
  $('#b-cook').hidden=empty;$('#b-cook').classList.toggle('full',!!full);$('#cooktxt').textContent=full?`${cena?'Cena':'Pranzo'}: hai già tutto per ${full} ricett${full===1?'a':'e'}`:'Vedi le ricette più vicine alla tua dispensa';
  $('#b-riempi').hidden=!empty;
  let out=empty?all:all.filter(x=>x.miss.length<=F.miss),near=false;
  if(!out.length&&all.length){near=true;out=all.slice(0,6)}
  $('#rcount').textContent=near?`Nessuna con ${F.miss?'al massimo '+F.miss+' ingredient'+(F.miss===1?'e':'i')+' mancant'+(F.miss===1?'e':'i'):'tutti gli ingredienti in casa'}: ecco le più vicine`:`${out.length} ricett${out.length===1?'a':'e'} per ${cena?'cena':'pranzo'}`;
  const open=new Set($$('#rlist details[open]').map(d=>d.dataset.r));
  $('#rlist').innerHTML=out.length?out.map(x=>card(x,have,empty,open)).join(''):`<div class="empty">Nessuna ricetta con questi filtri. Allarga le calorie o togli il minimo di proteine.</div>`;
}
const inSpesa=miss=>miss.every(k=>S.spesa.has(k));
function card({r,f,kcal,prot,miss},have,empty,open){
  const nome=k=>esc(INGR[k][0]);
  const chips=r.i.filter(([k])=>!BASE.includes(k)).map(([k,,o])=>`<li class="${empty?'n':have.has(k)?'':o?'o':'m'}">${nome(k)}${!have.has(k)&&o?' (facoltativo)':''}</li>`).join('');
  const dosi=r.i.map(([k,g,o])=>k==='spezie'?`<li>Sale, pepe, aglio ed erbe: q.b.</li>`:`<li>${nome(k)}${o?' (facoltativo)':''}: <b>${gr(g*f*F.pers)} g</b></li>`).join('');
  const mtxt=empty?'':miss.length?`<span class="st">${miss.length===1?'Manca 1 ingrediente':`Mancano ${miss.length} ingredienti`}</span>`:'<span class="st full">Hai tutto</span>';
  const spesa=!empty&&miss.length?`<div class="manca"><p>Ti ${miss.length===1?'manca':'mancano'}: ${miss.map(k=>nome(k).toLowerCase()).join(', ')}</p><button class="btn" type="button" data-sp="${miss.join(' ')}"${inSpesa(miss)?' disabled':''}>${inSpesa(miss)?'Nella lista della spesa':'Metti nella lista della spesa'}</button></div>`:'';
  return `<article class="rc"><div class="rh"><h3>${esc(r.n)}</h3><div class="kcal">${fmt(kcal)}<small>kcal${f!==1?' · porzione ×'+String(f).replace('.',','):''}</small></div></div>
  <p class="meta">${mtxt}<span>${r.t} min</span><span>${fmt(prot)} g proteine</span></p><ul class="ings">${chips}</ul>
  <details data-r="${r.id}"${open.has(String(r.id))?' open':''}><summary>Dosi e procedimento</summary>${spesa}<p class="per">Dosi per ${F.pers===1?'1 persona':F.pers+' persone'}</p><ul class="dosi">${dosi}</ul><ol>${r.s.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></details></article>`;
}
$('#rlist').addEventListener('click',e=>{
  const b=e.target.closest('[data-sp]');if(!b)return;const n=toSpesa(b.dataset.sp.split(' '));
  renderRecipes();toast(n===1?'Aggiunto alla lista della spesa':`${n} ingredienti nella lista della spesa`,'Vedi',()=>nav('dispensa',true));
});
$('#b-riempi').addEventListener('click',()=>nav('dispensa',true));
for(const [id,d] of [['b-pmeno',-1],['b-ppiu',1]])$('#'+id).addEventListener('click',()=>{F.pers=Math.min(8,Math.max(1,F.pers+d));syncF();renderRecipes()});
$('#f-kp').innerHTML=KP.map(([l,a,b])=>`<button type="button" data-min="${a}" data-max="${b}">${l}</button>`).join('');
$('#f-meal').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.meal=b.dataset.v;syncF();renderRecipes()}});
$('#f-kp').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.min=+b.dataset.min;F.max=+b.dataset.max;syncF();renderRecipes()}});
$('#f-miss').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.miss=+b.dataset.v;syncF();renderRecipes()}});
for(const id of ['kmin','kmax'])$('#'+id).addEventListener('input',()=>{const a=Math.max(0,+$('#kmin').value||0),b=Math.max(0,+$('#kmax').value||0);F.min=a;F.max=b&&b<a?0:b;syncF();renderRecipes()});
$('#f-fit').addEventListener('change',e=>{F.fit=e.target.checked;syncF();renderRecipes()});
$('#f-prot').addEventListener('change',e=>{F.prot=e.target.checked;syncF();renderRecipes()});

/* ---------- Schede, avvisi, avvio ---------- */
const VIEWS=['controlla','dispensa','ricette'];
const pos={};let tab=null;
if('scrollRestoration' in history)history.scrollRestoration='manual';
function go(t){
  if(!VIEWS.includes(t))t='controlla';
  if(t===tab)return;
  if(tab)pos[tab]=scrollY;tab=t;scan.close();
  for(const v of VIEWS){$('#v-'+v).hidden=v!==t;$(`[data-tab=${v}]`).setAttribute('aria-current',v===t?'page':'false')}
  window.scrollTo(0,pos[t]||0);
  const on=t==='ricette'&&$('#f-kp [aria-pressed=true]');if(on)$('#f-kp').scrollLeft=on.offsetLeft-16;
}
/* passa dall'indirizzo, così il tasto indietro torna alla scheda precedente; top = ricomincia dall'alto */
function nav(t,top){
  if(top)pos[t]=0;
  if(t===tab)window.scrollTo({top:0,behavior:calm()?'auto':'smooth'});else location.hash=t;
}
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.tab)));
addEventListener('hashchange',()=>go(location.hash.slice(1)));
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
go(location.hash.slice(1));syncF();store.init();
}
