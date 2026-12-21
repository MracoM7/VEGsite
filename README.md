<img src="logo.png" alt="Logo di VEGsite: la scritta veg, nera e sfocata, su fondo verde" width="96">

# VEGsite

App web vegana in italiano, pensata per il telefono: controlla se un prodotto è vegano, tiene la dispensa e propone cosa cucinare con quello che hai.

**[Apri VEGsite](https://mracom7.github.io/VEGsite/)**: non serve un account e non c'è niente da installare. Per usarla come un'app, aprila dal telefono e scegli "Aggiungi a schermata Home".

![Tre schermate di VEGsite: il verdetto su un prodotto, la dispensa e le ricette](docs/schermate.png)

## Cosa fa

- **Controlla**: scrivi il nome di un prodotto, inserisci o fotografa il codice a barre, oppure incolla la lista ingredienti. Ricevi un verdetto (vegano, non vegano, da verificare) con i motivi.
- **Dispensa**: aggiungi quello che hai in casa a mano oppure dallo scontrino digitale Lidl, in PDF o come testo incollato.
- **Ricette**: piatti vegani per pranzo e cena, ordinati in base a cosa hai già. Puoi filtrare per calorie, proteine e ingredienti mancanti, e adattare le porzioni.

## Quanto è affidabile il verdetto

Il verdetto è indicativo: per allergie o dubbi conta sempre l'etichetta. Si basa sui dati di [Open Food Facts](https://it.openfoodfacts.org), compilati dalla comunità, e su un'analisi automatica del testo degli ingredienti.

- Gli additivi di origine incerta, come E471 o gli aromi naturali, danno "da verificare".
- Le diciture "può contenere tracce di…" non rendono un prodotto non vegano.
- Calorie e proteine delle ricette sono stime su valori nutrizionali medi.

## Privacy

Dispensa, cronologia e filtri restano nel browser del tuo dispositivo. Foto e scontrini vengono letti sul dispositivo e non vengono caricati da nessuna parte.

L'app contatta servizi esterni solo per cercare i prodotti (Open Food Facts), caricare il carattere (Google Fonts) e scaricare, quando servono, le librerie che leggono codici a barre e PDF (jsDelivr e cdnjs).

## Sviluppo

HTML, CSS e JavaScript puri: nessun framework, nessuna dipendenza da installare, nessuna build.

```bash
git clone https://github.com/MracoM7/VEGsite.git
cd VEGsite
python3 -m http.server 8000
```

Poi apri <http://localhost:8000>.

| File | Contenuto |
| --- | --- |
| `index.html` | struttura della pagina |
| `css/style.css` | stili, tema chiaro e scuro |
| `js/data.js` | ingredienti con valori nutrizionali, ricette |
| `js/app.js` | logica dell'app |
| `CLAUDE.md` | convenzioni del progetto e istruzioni per Claude Code |

## Crediti

- App creata usando [Claude](https://claude.com/claude-code) di Anthropic.
- Dati sui prodotti: [Open Food Facts](https://world.openfoodfacts.org), licenza [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Lettura di codici a barre e PDF: [ZXing](https://github.com/zxing-js/library) e [PDF.js](https://mozilla.github.io/pdf.js/).
- Carattere: [Arimo](https://fonts.google.com/specimen/Arimo).
