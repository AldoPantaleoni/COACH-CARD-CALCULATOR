# Artistic Swimming Coach Card — beta web locale

Applicazione web statica per preparare coach card di nuoto artistico, con archivio, competizioni, Hybrid, Acrobatics, TRE, Pair-Acro e stampa. Si apre tramite link su Mac, Windows e iPad. L'utilizzo dal browser richiede soltanto il link. L'aggiunta alla schermata Home è facoltativa.

## Analisi del progetto e scelta tecnica

L'interfaccia proviene da `Coach-Card-Ceramic-Preview.html`. HTML, CSS, cataloghi e logica sono incorporati in `index.html`. Il progetto usa JavaScript nativo e controlli HTML, senza framework e senza dipendenze npm. Le icone riprendono gli asset del progetto esistente.

La build è `npm run build`, richiede Node.js 22 o successivo e produce `dist/`. Copia una lista esplicita di file statici, controlla la sintassi JavaScript, verifica i percorsi relativi e genera una versione della cache offline a partire dal contenuto dei file. Node.js serve allo sviluppo e a GitHub Actions. Gli utenti della beta usano il browser.

Team, categorie, competizioni, coach card complete e incomplete e cronologia Undo continuano a usare `localStorage`, con la chiave esistente `coach-card-ceramic-trial-v1` e il payload `{teamPages, selectedTeamId, undoStack}`. Il tema resta nella chiave separata `coach-card-ceramic-appearance`. I dati sono JSON testuali e di dimensioni contenute, quindi localStorage riutilizza direttamente la struttura attuale.

La pagina carica il proprio HTML, lo script PWA, manifest e icone dallo stesso sito. Cataloghi, font di sistema e logo sono locali. Nessun dato delle coach card viene inviato dal codice dell'app a un server. GitHub Pages serve i file statici. La beta non integra account, API applicative, analytics o sincronizzazione.

## Backup e trasferimento dei dati esistenti

La variante HTML originale è stata aggiornata con gli stessi pulsanti **Export backup** e **Import backup**. Prima di passare dal file locale al sito pubblico, esportare il lavoro dall'app locale, poi importare il JSON nel sito pubblico. Gli indirizzi `file://`, `localhost` e `https://…github.io` hanno archivi separati. La beta pubblica parte vuota per un browser che non l'ha mai utilizzata.

1. Premere **Export backup**. Viene scaricato un file `coach-card-backup-…json` leggibile, contenente i dati attuali e la cronologia Undo.
2. Su iPad, salvare il download in **File**. Se Safari mostra l'anteprima JSON, usare Condividi e Salva su File.
3. Per spostare il lavoro, trasferire il file al dispositivo di destinazione.
4. Premere **Import backup**, scegliere il file e controllare il riepilogo di team, categorie, competizioni e coach card.
5. Premere **Replace local data** per sostituire i dati di questo browser. **Cancel** conserva il progetto corrente. Esportare prima un backup se si vuole conservarlo.

Il formato esportato è un oggetto JSON con `format: "artistic-swimming-coach-card-backup"`, `version: 1`, `exportedAt` e `data`. Sono accettati anche i file progetto `.acproj` JSON di versione 1 con `format: "acrobatic-coach-card-project"` e i vecchi payload JSON contenenti `teamPages`.

La validazione precede la conferma e controlla struttura, tipi, categorie, gruppi Acrobatics, famiglie Hybrid, bonus, identificativi, versioni e cronologia Undo. Le coach card incomplete sono ammesse. La validazione tecnica delle dichiarazioni rimane nell'editor e nel controllo prima della stampa. Il limite di importazione è 20 MB, con un limite alla complessità del documento. Un errore di lettura, validazione o scrittura conserva il progetto corrente. I test coprono anche il fallimento di scrittura per quota esaurita.

I backup sono file leggibili e non cifrati. Conservarli come gli altri documenti del team. La cronologia Undo può contenere versioni precedenti del lavoro. Il repository e la build contengono soltanto codice e cataloghi, senza i dati del browser o i file esportati.

## Avvio locale su Mac e Windows

Aprire un terminale nella cartella che contiene questo README.

```sh
npm test
npm run build
npm run preview
```

Aprire `http://localhost:4173/`. Non occorre eseguire `npm install`, perché il progetto non ha pacchetti da installare. Su Windows si possono usare PowerShell o il terminale di VS Code. Per fermare il server premere Ctrl+C.

Per verificare lo stesso tipo di sottopercorso usato da un sito progetto di GitHub Pages, fermare il server precedente ed eseguire

```sh
npm run preview -- --base=/coach-card-beta/
```

Aprire `http://localhost:4173/coach-card-beta/`. È possibile scegliere un'altra porta, per esempio `npm run preview -- --port=4174`.

`index.html` si può aprire anche direttamente come file locale. Per provare service worker e offline è necessario servirlo tramite HTTPS o localhost.

## Pubblicazione su GitHub Pages

Usare **questa cartella `coach-card-beta` come radice di un nuovo repository dedicato**. Il workflow presume che `package.json`, `index.html` e `.github/` siano nella radice di quel repository. Evitare di pubblicare tutta la cartella di lavoro che contiene anche altre app e documenti.

1. Su GitHub creare un repository **pubblico e vuoto**, per esempio `coach-card-beta`, senza README o altri file iniziali. Con GitHub Free, Pages è disponibile per repository pubblici. Gli utenti della beta apriranno il sito senza un account GitHub.
2. Nel terminale entrare in questa cartella ed eseguire i comandi seguenti. Sostituire `USERNAME` e l'eventuale nome del repository.

```sh
git init -b main
git add .gitignore .github/workflows/pages.yml README.md package.json index.html pwa.js sw.js manifest.webmanifest build.mjs preview.mjs icons tests
git diff --cached --stat
git commit -m "Prepara beta Coach Card con backup e offline"
git remote add origin https://github.com/USERNAME/coach-card-beta.git
git push -u origin main
```

3. Nel repository aprire **Settings → Pages → Build and deployment → Source** e scegliere **GitHub Actions**.
4. Aprire **Actions → Publish Coach Card beta** e verificare il completamento dei job `build` e `deploy`. Se il primo workflow è partito prima di configurare Pages, avviarlo nuovamente con **Run workflow**.
5. Il link viene mostrato in **Settings → Pages** e nell'ambiente **github-pages** dell'esecuzione completata. Il formato sarà `https://USERNAME.github.io/coach-card-beta/`.
6. Ogni push successivo sul branch `main` esegue test, build e pubblicazione. Il workflow può anche essere avviato manualmente. Il token temporaneo del workflow è gestito da GitHub e non richiede credenziali nel progetto.

La `.gitignore` usa una lista di inclusione per i sorgenti della beta. Esclude `dist/`, file di backup, `.env`, file locali e ogni file non esplicitamente ammesso. La build pubblica solo HTML, script PWA, manifest, icone, service worker e `.nojekyll`. Prima del commit controllare comunque l'elenco preparato da Git.

L'interfaccia da modificare per i futuri aggiornamenti della beta è `index.html` in questa cartella. Per portare aggiornamenti della variante locale nella beta, conservare i due script incorporati e i riferimenti relativi a manifest, icone e `pwa.js`, poi eseguire i test e la build. La variante locale esterna alla cartella beta è utile per esportare dati già creati sul suo indirizzo precedente.

## Uso offline e aggiornamenti

Aprire la beta online almeno una volta e attendere **Ready for offline use**. Il service worker conserva solo i file dell'app. Successivamente il browser può riaprire lo stesso indirizzo anche senza connessione. Su iPad è possibile scegliere **Condividi → Aggiungi alla schermata Home** per avere un'icona e una finestra dedicata.

La cache usa un hash della build e il sottopercorso del repository. Un aggiornamento sostituisce la propria cache dei file statici. Il service worker non gestisce i progetti salvati in localStorage. La pagina non ricarica automaticamente mentre si sta lavorando. Per caricare un aggiornamento, riaprire o ricaricare il sito quando si è online. Una scheda già aperta può continuare a usare la versione caricata in precedenza fino al ricaricamento.

## Safari e iPad

L'obiettivo minimo è **iPadOS/Safari 15.4**, che supporta il controllo nativo `<dialog>` e i selettori CSS `:has()` già usati dall'interfaccia. Usare preferibilmente una versione aggiornata di Safari. I campi sono controlli HTML nativi e i controlli frequenti passano a dimensioni touch. Il layout cambia per tablet e schermi piccoli, evitando la semplice riduzione del desktop.

I backup usano File, Blob, link di download e selettore file nativo. Il dialogo di conferma dell'importazione prevede un fallback a `confirm()` se `showModal()` manca. L'app richiede comunque un browser moderno per le altre funzioni dell'editor. Il riordino touch usa pressione prolungata e trascinamento. Il pulsante Copy rende disponibile la duplicazione anche senza Alt-click.

Verifica su un iPad fisico dopo la pubblicazione

- Creare un team, una categoria e una coach card, modificare alcuni campi e riaprire il sito.
- Esportare il JSON in File, poi reimportarlo e controllare il riepilogo. Provare anche Cancel e un file JSON non valido.
- Ruotare l'iPad e provare i selettori Hybrid e Acrobatics, Copy, bonus e riordino touch.
- Attendere la disponibilità offline, chiudere il sito, disattivare la connessione e riaprire lo stesso link o l'icona Home.
- Controllare l'anteprima della stampa di una scheda completa.

La modalità privata, le impostazioni del browser o la cancellazione dei dati del sito possono limitare o rimuovere localStorage e cache. L'app segnala gli errori di scrittura. Il browser e l'app aggiunta alla Home possono avere archivi separati, a seconda della versione e del contesto di Safari. Il file di backup consente di trasferire il lavoro tra questi contesti.

## Verifiche eseguite e limiti

`npm test` verifica il ripristino dei backup, la lettura del formato precedente e `.acproj`, le bozze, i collegamenti con l'archivio, l'annullamento dell'importazione, il limite dei file, i dati malformati e gli errori di quota. Verifica inoltre la navigazione offline sotto un sottopercorso Pages e l'esclusione dalla cache di dati, POST e indirizzi estranei.

È stata eseguita la build. Nel browser locale sono stati provati creazione di team e scheda, download JSON, validazione e ripristino, layout a 768 px e riapertura dalla cache dopo l'arresto del server locale. La verifica su un iPad fisico e l'esecuzione del workflow nell'account GitHub di destinazione restano da effettuare.

La beta pubblica il codice e i cataloghi. I dati dei singoli utenti restano nei loro browser. Non fornisce accesso riservato al sito, collaborazione, sincronizzazione, backup remoti o recupero dopo la perdita di tutti i dati e backup locali. Account, controllo accessi e sincronizzazione richiederebbero un backend. Con i dati esclusivamente locali, il trasferimento avviene tramite file.

## Riferimenti tecnici

- [GitHub — workflow personalizzati per Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub — scelta della fonte di pubblicazione](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [WebKit — dialoghi HTML in Safari 15.4](https://webkit.org/blog/12209/introducing-the-dialog-element/)
