<img src="logo.png" alt="Logo di VEGsite: la scritta veg, nera e sfocata, su fondo verde" width="96">

# VEGsite

Un sito gratuito, in italiano, per chi mangia vegano. Ti dice se un prodotto è vegano, tiene il conto di cosa hai in casa e ti suggerisce cosa cucinare. È pensato per il telefono.

**[Apri VEGsite](https://mracom7.github.io/VEGsite/)**

Non devi registrarti né installare niente. Per averlo sempre a portata di mano, aprilo dal telefono e scegli "Aggiungi a schermata Home" dal menu del browser.

![Tre schermate di VEGsite: il verdetto su un prodotto, la dispensa e le ricette](docs/schermate.png)

## Come funziona

### Controlla

Cerca un prodotto in uno di questi modi:

- inquadra il codice a barre con la fotocamera, oppure scrivilo;
- scrivi il nome di un prodotto, di un ingrediente o di un additivo, per esempio "pesto", "miele" o "E471";
- incolla la lista ingredienti.

Se cerchi per nome, ogni risultato ha già il suo verdetto e i prodotti vegani sono in cima. Negli ingredienti sono evidenziati quelli di origine animale o incerta.

I verdetti possibili:

| Verdetto | Cosa significa |
| --- | --- |
| **Vegano** | non ha ingredienti di origine animale, oppure è dichiarato vegano |
| **Sembra vegano** | nella lista che hai incollato non risultano ingredienti animali |
| **Da verificare** | c'è qualcosa di origine incerta, come E471 o gli aromi naturali, oppure gli ingredienti non sono in italiano |
| **Non vegano** | contiene almeno un ingrediente di origine animale |
| **Non so ancora** | il prodotto non si trova o mancano i suoi ingredienti |

I prodotti già controllati restano nella cronologia, così li ritrovi subito.

### Dispensa

La dispensa ha due elenchi:

- **In casa**: i tuoi prodotti, divisi per categoria;
- **Da comprare**: la lista della spesa. Quando spunti un prodotto, passa tra quelli in casa.

Per aggiungere prodotti usa la barra in basso:

- **Scrivi**: anche più cose insieme, separate da virgola;
- **Codice**: inquadra il codice a barre;
- **Scontrino**: fotografa quello di carta, carica un PDF o un'immagine (JPEG, PNG, WebP), oppure incolla il testo. Va bene di qualsiasi supermercato.

Tocca un prodotto per modificarlo, cambiare il numero di confezioni o segnarlo come finito. Il tasto − toglie una confezione.

#### Scontrini

- Stendi bene lo scontrino, cerca una luce uniforme e inquadra tutti i prodotti.
- Il negozio viene riconosciuto da solo e puoi cambiarlo. Serve a capire i nomi abbreviati.
- Prima di aggiungere i prodotti puoi rivederli e correggerli. Le correzioni valgono anche per gli scontrini successivi.

#### Nutri-Score

Accanto ai prodotti trovi il Nutri-Score, quando è disponibile su Open Food Facts. Se manca, puoi scegliere tu la lettera che vedi sulla confezione. Il bordo tratteggiato indica una stima, usata per alimenti semplici come ceci o riso. Tocca una lettera in cima all'elenco per vedere solo i prodotti che ce l'hanno.

### Ricette

Trovi ricette vegane per pranzo e cena. In cima ci sono quelle per cui hai già tutto. Puoi filtrarle per calorie, proteine e numero di ingredienti che mancano, e scegliere per quante persone cucini. Se indichi le calorie, le dosi si adattano da sole.

Con un tocco aggiungi alla lista della spesa gli ingredienti che mancano.

## Quanto è affidabile

Il verdetto è indicativo: **per allergie o dubbi conta sempre l'etichetta**.

- I dati sui prodotti vengono da [Open Food Facts](https://it.openfoodfacts.org), un archivio aperto a cui chiunque può contribuire. Possono essere incompleti o non aggiornati.
- Gli ingredienti vengono riconosciuti in automatico: qualche errore è possibile.
- La scritta "può contenere tracce di…" è un avviso per chi è allergico: non cambia il verdetto.
- Calorie e proteine delle ricette sono stime.
- Il Nutri-Score confronta prodotti dello stesso tipo e non dice se un prodotto è vegano. Se è diverso da quello sulla confezione, vale la confezione.

## I tuoi dati

Dispensa, lista della spesa, cronologia, correzioni e filtri restano nel browser del tuo dispositivo. Non passano da un telefono all'altro e si perdono se cancelli i dati del browser.

Foto e scontrini vengono letti sul dispositivo e non vengono caricati da nessuna parte. Il sito usa questi servizi esterni:

- **Open Food Facts** riceve il nome o il codice dei prodotti che cerchi. Quando leggi uno scontrino riceve anche i nomi dei prodotti e il negozio.
- **Google Fonts** fornisce il carattere del sito.
- **jsDelivr e cdnjs** forniscono, solo quando servono, gli strumenti per leggere codici a barre, PDF e foto.

## Crediti

- App creata usando [Claude](https://claude.com/claude-code) di Anthropic.
- Dati sui prodotti: [Open Food Facts](https://world.openfoodfacts.org), licenza [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Lettura di codici a barre, PDF e foto: [ZXing](https://github.com/zxing-js/library), [PDF.js](https://mozilla.github.io/pdf.js/) e [Tesseract.js](https://github.com/naptha/tesseract.js).
- Carattere: [Arimo](https://fonts.google.com/specimen/Arimo).

## Licenza

Copyright (C) 2026 MracoM7

Il codice è aperto, con licenza [GNU AGPL](LICENSE), versione 3 o successiva. Puoi usarlo, studiarlo, modificarlo e ridistribuirlo. Se pubblichi una versione modificata, anche solo come sito, devi rendere pubblico il suo codice con la stessa licenza.
