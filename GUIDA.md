# Guida al sito — come è fatto e come modificarlo

## 1. La scelta: HTML + CSS puro, pubblicato su GitHub Pages

Le due opzioni realistiche erano:

| | **HTML/CSS puro** (scelto) | **Jekyll / Hugo** (academicpages, al-folio, quello di Komoltsev) |
|---|---|---|
| Cosa installi | Niente. Un editor di testo e il browser. | Ruby + Jekyll (o Hugo), dipendenze, a volte rompono dopo un aggiornamento |
| Come vedi le modifiche | Doppio clic su `index.html` | Comando `bundle exec jekyll serve` |
| Cosa impari | Come funziona davvero una pagina web | Soprattutto la struttura del template |
| Punto debole | Header e footer sono **copiati in ogni pagina**: se aggiungi una voce al menu la cambi in 4 file | Più potente (pubblicazioni da file BibTeX, blog), ma più "magia" da capire |

Il sito di Keivan Amini è il template **academicpages** (Jekyll); quello di Komoltsev è fatto con **Hugo**.
Per 4 pagine e 6 articoli il puro HTML basta e lo capisci tutto. Se un giorno avrai 30 articoli e vorrai generarli da un `.bib`, migrare a Jekyll è facile: il contenuto lo riusi.

## 2. Struttura dei file

```
sito/
├── index.html          ← Home: foto, bio, interessi, news
├── publications.html   ← Articoli e proceedings
├── talks.html          ← Talk, poster e galleria foto
├── cv.html             ← CV in breve + link al PDF
├── .nojekyll           ← file vuoto: dice a GitHub di non elaborare il sito con Jekyll
└── assets/
    ├── css/style.css   ← TUTTO l'aspetto grafico (colori, font, spaziature)
    ├── img/            ← foto (profile.jpg = foto profilo)
    └── files/          ← metti qui cv.pdf (e slide in PDF)
```

Regola mentale: **i file `.html` dicono COSA c'è, `style.css` dice COME appare.**

## 3. Vedere il sito sul tuo computer

Apri la cartella `sito` nel Finder e fai doppio clic su `index.html`. Si apre nel browser.
Dopo ogni modifica: salva il file e ricarica la pagina (Cmd+R).

Editor consigliato: **VS Code** (gratis). Apri la cartella `sito` con *File → Open Folder*.
Con l'estensione *Live Server* la pagina si ricarica da sola a ogni salvataggio.

## 4. Le basi dell'HTML in 2 minuti

Un file HTML è testo con dei **tag** che aprono e chiudono: `<p>un paragrafo</p>`.
Quelli che trovi nel sito:

- `<h1>`, `<h2>` → titoli
- `<p>` → paragrafo
- `<strong>` → grassetto, `<em>` → corsivo
- `<a href="https://...">testo</a>` → link
- `<img src="assets/img/foto.jpg" alt="descrizione">` → immagine
- `<ul><li>...</li></ul>` → elenco
- `<!-- testo -->` → **commento**: non appare sul sito. Ho lasciato commenti in italiano dove devi intervenire.

`class="..."` collega un elemento a uno stile in `style.css` (es. `class="pub-title"`).

## 5. Modifiche tipiche

**Aggiungere una news** — in `index.html`, sezione NEWS, copia una riga e mettila in cima:
```html
<li><span class="date">Jan 2027</span> <div>Testo della news con <a href="https://...">link</a>.</div></li>
```

**Aggiungere un articolo** — in `publications.html` copia un intero blocco `<li> ... </li>` e cambia i campi.
Il tuo nome va in `<span class="me">L. Passarella</span>` (così appare in grassetto).

**Cambiare la foto profilo** — sostituisci `assets/img/profile.jpg` con un'altra immagine quadrata (circa 600×600 px), stesso nome.

**Caricare il CV** — salva il PDF come `assets/files/cv.pdf`. Il bottone nella pagina CV punterà lì.

**Cambiare il colore** — in `style.css`, in cima, modifica `--accent: #1f4e8c;`. Cambia ovunque.
Ci sono valori separati per la modalità scura (`prefers-color-scheme: dark`).

**Aggiungere una pagina** (es. Teaching) — duplica `cv.html`, rinominala `teaching.html`, cambia il contenuto
e aggiungi `<a href="teaching.html">Teaching</a>` nel `<nav>` di **tutte** le pagine.

## 6. Pubblicarlo su GitHub Pages (gratis)

1. Crea un account su github.com se non l'hai.
2. Crea un nuovo repository **pubblico** chiamato esattamente `TUOUSERNAME.github.io`
   (es. se l'username è `lucapassarella`, il repo è `lucapassarella.github.io`).
3. Nel repository: *Add file → Upload files*, trascina **il contenuto** della cartella `sito`
   (non la cartella stessa: `index.html` deve stare nella radice). Commit.
   Attenzione: `.nojekyll` è un file nascosto; nel Finder lo vedi con Cmd+Shift+. — se non riesci a caricarlo, il sito funziona lo stesso.
4. *Settings → Pages → Build and deployment*: Source = *Deploy from a branch*, Branch = `main`, cartella `/ (root)`. Salva.
5. Dopo 1–2 minuti il sito è su `https://TUOUSERNAME.github.io`.

Per le modifiche successive puoi ricaricare i file dal sito di GitHub, oppure (meglio, quando ti va di imparare)
usare **GitHub Desktop**: modifichi in locale, fai *Commit* e *Push*, e il sito si aggiorna.

**Dominio personale** (come komoltsev.com): opzionale, ~10–15 €/anno. Si collega in *Settings → Pages → Custom domain*. Prima fai funzionare la versione `github.io`.

## 7. Dopo la pubblicazione

- Metti il link al sito su INSPIRE (profilo autore → URL), ORCID (*Websites & social links*) e nella firma email.
- Ricordati di aggiornare "Last updated" nel footer.

## 8. Icone accanto ai link

Le icone vengono da due librerie gratuite caricate nel `<head>` di `index.html`:
- **Font Awesome** (fontawesome.com/icons): email, GitHub, LinkedIn, X, ecc. Es. `<i class="fa-brands fa-linkedin"></i>`
- **Academicons** (jpswalsh.github.io/academicons): ORCID, INSPIRE, Google Scholar, arXiv. Es. `<i class="ai ai-arxiv"></i>`

Per aggiungere un link con icona copia una riga del blocco `<div class="links">` e cambia la classe dell'icona.
Le icone si scaricano da internet: offline non le vedi, ma il sito funziona lo stesso.
Se vuoi le icone anche in altre pagine, copia le due righe `<link ...>` delle icone anche nel loro `<head>`.

## 9. Animazione di sfondo

Ci sono due animazioni in `assets/js/`, scritte in JavaScript semplice (Canvas 2D, senza librerie):
- `bg-mr.js`: curve massa–raggio di stelle adroniche (blu) e stelle di quark (rosa), con i vincoli NICER/HESS.
- `bg-merger.js`: due stelle di neutroni che spiraleggiano e si fondono, con onde gravitazionali e il chirp h(t).

Si sceglie in fondo a `index.html`: una riga `<script>` è attiva, l'altra è dentro un commento `<!-- -->`.
In cima a ogni file c'è il blocco `CONFIG` con i parametri (velocità, opacità, durata...): cambia un numero, salva, ricarica.
Chi ha attivato "riduci movimento" nel sistema operativo vede un'immagine ferma.

**Figura M–R sotto la foto** (`assets/js/mr-figure.js`): disegna nel `<canvas id="mr-canvas">` della home.
Mostra prior → osservazioni → posterior dello scenario a due famiglie. I valori finali (POST) e i vincoli (DATA)
sono in cima al file e vengono dalla tesi. Se cambi la larghezza della foto, cambia anche `.intro .side` in `style.css`.
Sul telefono la figura è nascosta. `bg-mr.js` (la vecchia versione a tutto schermo) non è più usato: puoi cancellarlo.
