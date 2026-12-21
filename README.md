<img src="logo.png" alt="Logo di VEGsite: la scritta veg, nera e sfocata, su fondo verde" width="96">

# VEGsite

Un sito gratuito, in italiano e pensato per il telefono, per chi mangia vegano: controlla se un prodotto è vegano, tiene il conto di cosa hai in dispensa e ti dice cosa puoi cucinare.

**[Apri VEGsite](https://mracom7.github.io/VEGsite/)**

Non serve registrarsi e non c'è niente da installare. Per averlo a portata di mano, aprilo dal telefono e scegli "Aggiungi a schermata Home" dal menu del browser.

![Tre schermate di VEGsite: il verdetto su un prodotto, la dispensa e le ricette](docs/schermate.png)

## Come funziona

### Controlla

Cerca un prodotto in uno di questi modi:

- inquadra il codice a barre con la fotocamera, oppure scrivilo;
- scrivi il nome di un prodotto, di un ingrediente o di un additivo, per esempio "pesto", "miele" o "E471";
- incolla la lista ingredienti.

Se cerchi per nome vedi subito il verdetto di ogni risultato, con i prodotti vegani in cima. Negli ingredienti, le parole di origine animale o incerta sono evidenziate.

I verdetti possibili:

| Verdetto | Cosa significa |
| --- | --- |
| **Vegano** | nessun ingrediente di origine animale, oppure il prodotto è dichiarato vegano |
| **Sembra vegano** | nella lista che hai incollato non ho riconosciuto ingredienti animali |
| **Da verificare** | c'è qualcosa di origine incerta, come E471 o gli aromi naturali, oppure gli ingredienti non sono in italiano |
| **Non vegano** | contiene almeno un ingrediente di origine animale |
| **Non so ancora** | il prodotto non si trova o mancano i suoi ingredienti |

I prodotti controllati su Open Food Facts restano nella cronologia, così la volta dopo la risposta è immediata.

### Dispensa

Aggiungi quello che hai in casa scrivendolo, anche più cose separate da virgola, con i suggerimenti che compaiono mentre scrivi, oppure importa lo scontrino di qualsiasi supermercato: fotografa quello di carta, carica il PDF o un'immagine (JPEG, PNG, WebP) di quello digitale, oppure incolla il testo. Il negozio viene riconosciuto dallo scontrino e puoi cambiarlo: serve a capire i nomi abbreviati, cercandoli tra i marchi di quel supermercato. Prima di aggiungere i prodotti puoi rivederli, togliere quelli che non ti servono e correggere nome, verdetto e categoria. Le correzioni valgono anche per gli scontrini successivi. I prodotti già in dispensa si modificano toccandone il nome.

In cima trovi il riepilogo dei **Nutri-Score** di quello che hai in casa: tocca una lettera per vedere quali prodotti ce l'hanno. Il punteggio arriva da Open Food Facts quando il prodotto è riconosciuto, oppure lo scegli tu dalla confezione. Per gli alimenti semplici, come ceci o riso, il bordo tratteggiato indica una stima basata sui prodotti simili.

Per una buona lettura fotografa lo scontrino ben disteso, con luce uniforme e con tutte le righe dei prodotti.

### Ricette

Trovi ricette vegane per pranzo e cena, con in cima quelle per cui hai già tutto. Puoi filtrarle per calorie, proteine e numero di ingredienti mancanti. Se scegli un intervallo di calorie, le dosi si adattano da sole, e puoi indicare per quante persone cucini.

Gli ingredienti che mancano si aggiungono con un tocco alla **lista della spesa**, che trovi in Dispensa. Quando spunti qualcosa che hai comprato, passa tra i prodotti in casa.

## Quanto è affidabile

Il verdetto è indicativo: **per allergie o dubbi conta sempre l'etichetta**.

- I dati sui prodotti vengono da [Open Food Facts](https://it.openfoodfacts.org), un archivio aperto compilato dalla comunità: possono essere incompleti o non aggiornati.
- Gli ingredienti vengono riconosciuti in automatico dal testo, quindi qualche errore è possibile.
- Le diciture "può contenere tracce di…" non rendono un prodotto non vegano.
- Calorie e proteine delle ricette sono stime su valori nutrizionali medi.
- Il Nutri-Score confronta prodotti dello stesso tipo e non dice se un prodotto è vegano. Può essere diverso da quello stampato sulla confezione, se i dati su Open Food Facts non sono aggiornati.

## I tuoi dati

Dispensa, lista della spesa, cronologia, correzioni e filtri restano nel browser del tuo dispositivo e non vengono salvati altrove. Per lo stesso motivo non passano da un telefono all'altro e si perdono se cancelli i dati del browser.

Le immagini della fotocamera, le foto e gli scontrini vengono letti sul dispositivo e non vengono caricati da nessuna parte. Quando cerchi un prodotto, il nome o il codice viene inviato a Open Food Facts; lo stesso vale per i nomi dei prodotti letti da uno scontrino, insieme al negozio. Il sito scarica inoltre il carattere da Google Fonts e, solo quando servono, gli strumenti per leggere codici a barre, PDF e foto degli scontrini da jsDelivr e cdnjs.

## Crediti

- App creata usando [Claude](https://claude.com/claude-code) di Anthropic.
- Dati sui prodotti: [Open Food Facts](https://world.openfoodfacts.org), licenza [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Lettura di codici a barre, PDF e foto: [ZXing](https://github.com/zxing-js/library), [PDF.js](https://mozilla.github.io/pdf.js/) e [Tesseract.js](https://github.com/naptha/tesseract.js).
- Carattere: [Arimo](https://fonts.google.com/specimen/Arimo).

## Licenza

Copyright (C) 2026 MracoM7

Il codice è aperto, con licenza [GNU AGPL](LICENSE), versione 3 o successiva: puoi usarlo, studiarlo, modificarlo e ridistribuirlo. Se pubblichi una versione modificata, anche solo come sito, devi rendere disponibile il suo codice con la stessa licenza.
