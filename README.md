# VEGsite

App web vegana in italiano: controlla se un prodotto è vegano, tiene la dispensa (anche dallo scontrino Lidl) e propone ricette per pranzo e cena con filtro sulle calorie.

Non serve nessun account: i dati restano nel browser del telefono. I prodotti vengono cercati su [Open Food Facts](https://world.openfoodfacts.org).

## Pubblicarla con GitHub Pages

1. Crea un repository pubblico, per esempio `VEGsite`, e caricaci tutti i file di questa cartella.
2. Vai su **Settings → Pages → Source: Deploy from a branch**, scegli `main` e `/ (root)`, poi **Save**.
3. Dopo un paio di minuti l'app è su `https://TUONOME.github.io/VEGsite/`.
4. Sul telefono aprila e scegli **"Aggiungi a schermata Home"**.

## Provarla sul computer

```bash
python3 -m http.server 8000
```

Poi apri http://localhost:8000.

## File

- `index.html`: struttura della pagina
- `css/style.css`: stili
- `js/data.js`: ingredienti con valori nutrizionali e ricette
- `js/app.js`: logica
- `CLAUDE.md`: istruzioni per lavorarci con Claude Code

Dati sui prodotti: Open Food Facts, licenza ODbL.

## Crediti

App creata usando [Claude](https://claude.com/claude-code) di Anthropic.
