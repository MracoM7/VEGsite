<img src="logo.png" alt="Logo di VEGsite: la scritta veg, nera e sfocata, su fondo verde" width="96">

# VEGsite

Un sito gratuito, in italiano e pensato per il telefono, per chi mangia vegano: controlla se un prodotto è vegano, tiene il conto di cosa hai in dispensa e ti dice cosa puoi cucinare.

**[Apri VEGsite](https://mracom7.github.io/VEGsite/)**

Non serve registrarsi e non c'è niente da installare. Per averlo a portata di mano, aprilo dal telefono e scegli "Aggiungi a schermata Home" dal menu del browser.

![Tre schermate di VEGsite: il verdetto su un prodotto, la dispensa e le ricette](docs/schermate.png)

## Come funziona

### Controlla

Cerca un prodotto in uno di questi modi:

- scrivi il nome, per esempio "latte di soia";
- scrivi il codice a barre o fotografalo;
- incolla la lista ingredienti.

Ricevi un verdetto con i motivi:

| Verdetto | Cosa significa |
| --- | --- |
| **Vegano** | nessun ingrediente di origine animale, oppure il prodotto è dichiarato vegano |
| **Sembra vegano** | nella lista che hai incollato non ho riconosciuto ingredienti animali |
| **Da verificare** | c'è qualcosa di origine incerta, come E471 o gli aromi naturali |
| **Non vegano** | contiene almeno un ingrediente di origine animale |
| **Non so ancora** | il prodotto non si trova o mancano i suoi ingredienti |

I prodotti controllati su Open Food Facts restano nella cronologia, così la volta dopo la risposta è immediata.

### Dispensa

Aggiungi quello che hai in casa scrivendolo, anche più cose separate da virgola, oppure importa lo scontrino digitale di Lidl Plus in PDF o come testo incollato. Prima di aggiungere i prodotti dello scontrino puoi rivederli e togliere quelli che non ti servono.

### Ricette

Trovi ricette vegane per pranzo e cena, con in cima quelle per cui hai già tutto. Puoi filtrarle per calorie, proteine e numero di ingredienti mancanti. Se scegli un intervallo di calorie, le dosi si adattano da sole.

## Quanto è affidabile

Il verdetto è indicativo: **per allergie o dubbi conta sempre l'etichetta**.

- I dati sui prodotti vengono da [Open Food Facts](https://it.openfoodfacts.org), un archivio aperto compilato dalla comunità: possono essere incompleti o non aggiornati.
- Gli ingredienti vengono riconosciuti in automatico dal testo, quindi qualche errore è possibile.
- Le diciture "può contenere tracce di…" non rendono un prodotto non vegano.
- Calorie e proteine delle ricette sono stime su valori nutrizionali medi.

## I tuoi dati

Dispensa, cronologia e filtri restano nel browser del tuo dispositivo e non vengono salvati altrove. Per lo stesso motivo non passano da un telefono all'altro e si perdono se cancelli i dati del browser.

Foto e scontrini vengono letti sul dispositivo e non vengono caricati da nessuna parte. Quando cerchi un prodotto, il nome o il codice viene inviato a Open Food Facts. Il sito scarica inoltre il carattere da Google Fonts e, solo quando servono, gli strumenti per leggere codici a barre e PDF da jsDelivr e cdnjs.

## Crediti

- App creata usando [Claude](https://claude.com/claude-code) di Anthropic.
- Dati sui prodotti: [Open Food Facts](https://world.openfoodfacts.org), licenza [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Lettura di codici a barre e PDF: [ZXing](https://github.com/zxing-js/library) e [PDF.js](https://mozilla.github.io/pdf.js/).
- Carattere: [Arimo](https://fonts.google.com/specimen/Arimo).

## Licenza

Copyright (C) 2026 MracoM7

Il codice è aperto, con licenza [GNU AGPL](LICENSE), versione 3 o successiva: puoi usarlo, studiarlo, modificarlo e ridistribuirlo. Se pubblichi una versione modificata, anche solo come sito, devi rendere disponibile il suo codice con la stessa licenza.
