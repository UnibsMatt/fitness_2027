"""Italian for every English text the backend sends. `{name}` matches any value.

Informal "tu", short sentences. The glossary is in docs/I18N.md.
"""

MONTHS = {
    "January": "gennaio", "February": "febbraio", "March": "marzo", "April": "aprile",
    "May": "maggio", "June": "giugno", "July": "luglio", "August": "agosto",
    "September": "settembre", "October": "ottobre", "November": "novembre",
    "December": "dicembre",
}  # fmt: skip

# Food units as (English singular, English plural): (Italian singular, Italian plural).
_UNITS = {
    ("apple", "apples"): ("mela", "mele"),
    ("banana", "bananas"): ("banana", "banane"),
    ("cake", "cakes"): ("galletta", "gallette"),
    ("can", "cans"): ("lattina", "lattine"),
    ("carrot", "carrots"): ("carota", "carote"),
    ("clove", "cloves"): ("spicchio", "spicchi"),
    ("date", "dates"): ("dattero", "datteri"),
    ("egg", "eggs"): ("uovo", "uova"),
    ("fillet", "fillets"): ("filetto", "filetti"),
    ("kiwi", "kiwis"): ("kiwi", "kiwi"),
    ("lemon", "lemons"): ("limone", "limoni"),
    ("mandarin", "mandarins"): ("mandarino", "mandarini"),
    ("medium potato", "medium potatoes"): ("patata media", "patate medie"),
    ("medium tomato", "medium tomatoes"): ("pomodoro medio", "pomodori medi"),
    ("onion", "onions"): ("cipolla", "cipolle"),
    ("orange", "oranges"): ("arancia", "arance"),
    ("peach", "peaches"): ("pesca", "pesche"),
    ("pear", "pears"): ("pera", "pere"),
    ("slice", "slices"): ("fetta", "fette"),
    ("tbsp", "tbsp"): ("cucchiaio", "cucchiai"),
}
UNITS = {english: italian for pair, italian in _UNITS.items() for english in pair}

WEEKDAYS = {
    "Monday": "lunedì", "Tuesday": "martedì", "Wednesday": "mercoledì", "Thursday": "giovedì",
    "Friday": "venerdì", "Saturday": "sabato", "Sunday": "domenica",
    "Mon": "lun", "Tue": "mar", "Wed": "mer", "Thu": "gio", "Fri": "ven", "Sat": "sab",
    "Sun": "dom",
}  # fmt: skip

# Allergens, diets and meal slots as they appear inside other messages.
WORDS = {
    "gluten": "glutine", "crustaceans": "crostacei", "eggs": "uova", "fish": "pesce",
    "peanuts": "arachidi", "soy": "soia", "milk": "latte", "nuts": "frutta a guscio",
    "celery": "sedano", "mustard": "senape", "sesame": "sesamo", "sulphites": "solfiti",
    "lupin": "lupini", "molluscs": "molluschi",
    "allergy": "allergia", "intolerance": "intolleranza",
    "breakfast": "colazione", "morning snack": "spuntino di metà mattina", "lunch": "pranzo",
    "afternoon snack": "merenda", "dinner": "cena",
    "drained": "sgocciolati", "each": "ciascuna", "to taste": "quanto basta",
}  # fmt: skip

MUSCLES = {
    "abs": "addominali", "ankles": "caviglie", "arms": "braccia", "back": "schiena",
    "balance": "equilibrio", "biceps": "bicipiti", "calves": "polpacci", "chest": "petto",
    "core": "core", "glutes": "glutei", "grip": "presa", "hamstrings": "femorali",
    "heart": "cuore", "hip flexors": "flessori dell'anca", "hips": "anche", "legs": "gambe",
    "obliques": "obliqui", "quads": "quadricipiti", "rear shoulders": "deltoidi posteriori",
    "shoulders": "spalle", "triceps": "tricipiti", "upper back": "parte alta della schiena",
}  # fmt: skip

ACCOUNT = {
    "An account with this email already exists.": "Esiste già un account con questa email.",
    "Email or password is incorrect.": "Email o password non corretta.",
    "Please sign in.": "Accedi per continuare.",
    "Your current password is incorrect.": "La password attuale non è corretta.",
    "Your password is incorrect.": "La password non è corretta.",
    "This link has expired or was already used. Ask for a new one.":
        "Il link è scaduto o è già stato usato. Richiedine uno nuovo.",
    "If that address has an account, a reset link is on its way.":
        "Se a questo indirizzo è associato un account, ti stiamo inviando un link.",
    "Your session has expired. Reload the page and try again.":
        "La sessione è scaduta. Ricarica la pagina e riprova.",
    "Finish setting up your profile first.": "Prima completa il tuo profilo.",
    "Too many attempts. Wait a moment.": "Troppi tentativi. Aspetta un momento.",
    "Not Found": "Non trovato",
    "Method Not Allowed": "Metodo non consentito",
    "There was an error parsing the body": "Non è stato possibile leggere la richiesta.",
    "Reset your Fiveplate password": "Reimposta la tua password di Fiveplate",
    "Open this link within {minutes} minutes to choose a new password:\n\n{link}\n\n"
    "If you didn't ask for this, you can ignore this email.":
        "Apri questo link entro {minutes} minuti per scegliere una nuova password:\n\n{link}\n\n"
        "Se non l'hai richiesto tu, puoi ignorare questa email.",
}  # fmt: skip

# Pydantic's own messages that a user could meet, and ours.
VALIDATION = {
    "Field required": "Campo obbligatorio",
    "Unknown timezone": "Fuso orario sconosciuto",
    "Choose exactly {count} training days": "Scegli esattamente {count} giorni di allenamento",
    "value is not a valid email address: {reason}": "L'indirizzo email non è valido",
    "String should have at least {count} character": "Inserisci almeno {count} carattere",
    "String should have at least {count} characters": "Inserisci almeno {count} caratteri",
    "String should have at most {count} character": "Inserisci al massimo {count} carattere",
    "String should have at most {count} characters": "Inserisci al massimo {count} caratteri",
    "List should have at least {count} item after validation, not {done}":
        "Seleziona almeno {count} elemento",
    "List should have at least {count} items after validation, not {done}":
        "Seleziona almeno {count} elementi",
    "List should have at most {count} item after validation, not {done}":
        "Seleziona al massimo {count} elemento",
    "List should have at most {count} items after validation, not {done}":
        "Seleziona al massimo {count} elementi",
    "Input should be greater than {limit}": "Il valore deve essere maggiore di {limit}",
    "Input should be greater than or equal to {limit}": "Il valore deve essere almeno {limit}",
    "Input should be less than {limit}": "Il valore deve essere minore di {limit}",
    "Input should be less than or equal to {limit}": "Il valore deve essere al massimo {limit}",
    "Input should be a finite number": "Inserisci un numero valido",
    "Input should be a valid number": "Inserisci un numero valido",
    "Input should be a valid number, unable to parse string as a number":
        "Inserisci un numero valido",
    "Input should be a valid integer": "Inserisci un numero intero",
    "Input should be a valid integer, unable to parse string as an integer":
        "Inserisci un numero intero",
    "Input should be a valid integer, got a number with a fractional part":
        "Inserisci un numero intero",
    "Input should be a valid string": "Inserisci un testo",
    "Input should be a valid boolean": "Scegli sì o no",
    "Input should be a valid boolean, unable to interpret input": "Scegli sì o no",
    "Input should be a valid list": "Il valore deve essere un elenco",
    "Input should be a valid dictionary": "Dati non validi",
    "Input should be a valid dictionary or object to extract fields from": "Dati non validi",
    "Input should be a valid date": "Inserisci una data valida",
    "Input should be a valid date in the format YYYY-MM-DD, {reason}": "Inserisci una data valida",
    "Input should be a valid date or datetime, {reason}": "Inserisci una data valida",
    "Input should be a valid UUID, {reason}": "Identificativo non valido",
    "UUID input should be a string, bytes or UUID object": "Identificativo non valido",
    "Input should be {options}": "Valore non ammesso. Valori possibili: {options}",
    "Extra inputs are not permitted": "Campo non previsto",
    "JSON decode error": "Dati non leggibili",
}  # fmt: skip

SAFETY = {
    "Train with a qualified coach or a guardian present, and share this plan with them.":
        "Allenati con un istruttore qualificato o con un genitore o tutore presente, e condividi "
        "questo piano con loro.",
    "Growing bodies need plenty of food. This app never sets calorie limits.":
        "Un corpo in crescita ha bisogno di mangiare a sufficienza. Questa app non impone mai "
        "limiti di calorie.",
    "You told us about a health condition, injury, pregnancy or medication. "
    "Ask your doctor or physiotherapist to look over this plan before you start.":
        "Ci hai segnalato un problema di salute, un infortunio, una gravidanza o dei farmaci. "
        "Prima di iniziare, fai controllare questo piano dal tuo medico o fisioterapista.",
    "Ask your doctor to look over this plan before you start.":
        "Prima di iniziare, fai controllare questo piano dal tuo medico.",
    "Contains {allergen} ({kind})": "Contiene {allergen} ({kind})",
    "Contains {allergen} ({kind}): {food}": "Contiene {allergen} ({kind}): {food}",
    "Allergens not confirmed": "Allergeni non confermati",
    "Allergens not confirmed: {food}": "Allergeni non confermati: {food}",
    "Not vegetarian": "Non vegetariano",
    "Not vegetarian: {food}": "Non vegetariano: {food}",
    "Not vegan": "Non vegano",
    "Not vegan: {food}": "Non vegano: {food}",
    "Not pescatarian": "Non adatto a una dieta pescetariana",
    "Not pescatarian: {food}": "Non adatto a una dieta pescetariana: {food}",
    "You exclude {term}": "Hai escluso: {term}",
    "You exclude {term}: {food}": "Hai escluso {term}: {food}",
    "This recipe doesn't fit your food rules. {reasons}.":
        "Questa ricetta non rispetta le tue regole alimentari. {reasons}.",
    "{food} doesn't fit your food rules. {reasons}.":
        "{food} non rispetta le tue regole alimentari. {reasons}.",
    "Swap this ingredient for a safe one first. {reasons}.":
        "Prima sostituisci questo ingrediente con uno sicuro. {reasons}.",
    "Nothing else fits your food rules for this meal.":
        "Per questo pasto nient'altro rispetta le tue regole alimentari.",
    "No recipe we have fits your food rules for {slot} on {days}, so we left it open. "
    "Pick something you know is safe.":
        "Nessuna delle nostre ricette rispetta le tue regole alimentari per {slot} di {days}, "
        "quindi il pasto è rimasto libero. Scegli qualcosa che sai essere sicuro.",
    'We don\'t recognise "{term}" from your exclusions. Check the spelling, or look '
    "over the ingredients yourself.":
        "Non riconosciamo «{term}» tra le tue esclusioni. Controlla come è scritto oppure "
        "verifica tu gli ingredienti.",
    "Recipes leave out your allergens, but brands differ. Always read the label, "
    "including the “may contain” line.":
        "Le ricette escludono i tuoi allergeni, ma le marche sono diverse. Leggi sempre "
        "l'etichetta, compresa la dicitura «può contenere».",
    "Check the label for {allergens}": "Controlla in etichetta: {allergens}",
}  # fmt: skip

TRAINING = {
    "Foundation": "Fondamenta",
    "Consistency": "Costanza",
    "Development": "Sviluppo",
    "Progression": "Progressione",
    "Consolidation": "Consolidamento",
    "Learn the movements and make training a habit.":
        "Impara i movimenti e fai dell'allenamento un'abitudine.",
    "Same movements, a little more work.": "Gli stessi movimenti, con un po' più di lavoro.",
    "New variations of the lifts you know.": "Nuove varianti degli esercizi che conosci.",
    "Your fullest training weeks, if recovery allows.":
        "Le settimane più intense, se il recupero lo permette.",
    "Back to your first exercises, to see how far you've come.":
        "Torni ai primi esercizi, per vedere quanta strada hai fatto.",
    "Show up for your sessions": "Fai i tuoi allenamenti",
    "Learn good technique": "Impara la tecnica corretta",
    "Cook from your plan": "Cucina seguendo il tuo piano",
    "Log a starting point": "Registra il punto di partenza",
    "Build strength step by step": "Aumenta la forza un passo alla volta",
    "Refine your technique": "Affina la tecnica",
    "Settle into a routine": "Trova la tua routine",
    "Try new exercise variations": "Prova nuove varianti",
    "Track what improves": "Segui i tuoi miglioramenti",
    "Check your recovery": "Controlla il recupero",
    "Adjust volume to how you feel": "Regola il volume in base a come ti senti",
    "Review each lift": "Rivedi ogni esercizio",
    "Adapt your schedule": "Adatta il tuo calendario",
    "Compare with month one": "Confronta con il primo mese",
    "Keep the habits that work": "Tieni le abitudini che funzionano",
    "Read your final report": "Leggi il resoconto finale",
    "Upper body and core": "Parte superiore e core",
    "Lower body and mobility": "Parte inferiore e mobilità",
    "Full body and core": "Total body e core",
    "Upper body, pull focus": "Parte superiore, focus trazioni",
    "Lower body, hinge focus": "Parte inferiore, focus stacchi",
    "Easy conditioning and mobility": "Cardio leggero e mobilità",
    "Upper, lower and full body": "Parte superiore, inferiore e total body",
    "Upper and lower, twice": "Parte superiore e inferiore, due volte",
    "Upper and lower with an easy day": "Parte superiore e inferiore con un giorno leggero",
    # Load advice.
    "Stop while your form is still good. Shorter is fine.":
        "Fermati finché l'esecuzione è ancora buona. Va bene anche durare meno.",
    "Stop with 2 or 3 good reps left.": "Fermati quando ne avresti ancora 2 o 3 fatte bene.",
    "Pick a band you could move 4 more times.":
        "Scegli un elastico con cui faresti ancora 4 ripetizioni.",
    "Pick a load you could lift 4 more times.":
        "Scegli un carico con cui faresti ancora 4 ripetizioni.",
    "You reported pain last time. Go lighter, or swap this exercise. Stop if it hurts.":
        "L'ultima volta hai segnalato dolore. Usa meno carico o cambia esercizio. Se fa male, "
        "fermati.",
    "Recovery week: keep it light and smooth.":
        "Settimana di scarico: lavora leggero e con movimenti fluidi.",
    "Go a little lighter while you recover.": "Usa un po' meno carico mentre recuperi.",
    "A touch lighter, so every set reaches {reps}.":
        "Un po' più leggero, per arrivare a {reps} in ogni serie.",
    "Great control. Ask your coach before adding weight.":
        "Ottimo controllo. Chiedi al tuo istruttore prima di aumentare il carico.",
    "You reached {reps} in every set. Add {kg} kg.":
        "Sei arrivato a {reps} in tutte le serie. Aggiungi {kg} kg.",
    "Same load as last time. Aim for {reps} good reps.":
        "Stesso carico dell'ultima volta. Punta a {reps} ripetizioni fatte bene.",
    # Weekly adaptation.
    "You reported pain. Swap what hurts, and see a professional if it stays.":
        "Hai segnalato dolore. Sostituisci ciò che fa male e, se continua, rivolgiti a un "
        "professionista.",
    "Your recovery was low.": "Il tuo recupero è stato scarso.",
    "Your energy was low.": "La tua energia era bassa.",
    "You slept {hours} hours a night on average.": "Hai dormito in media {hours} ore a notte.",
    "Your sessions felt close to maximal.": "Gli allenamenti ti sono sembrati quasi al limite.",
    "No sessions were planned.": "Non c'erano allenamenti in programma.",
    "You did {done} of {planned} sessions, so the plan waits for you.":
        "Hai fatto {done} allenamenti su {planned}, quindi il piano ti aspetta.",
    "Some sets were left out. The same targets again will help.":
        "Hai saltato alcune serie. Ripetere gli stessi obiettivi ti aiuterà.",
    "The week felt hard enough already.": "La settimana è stata già abbastanza impegnativa.",
    "There's no recovery information yet, so the plan stays level.":
        "Non ci sono ancora dati sul recupero, quindi il piano resta invariato.",
    "You trained consistently and recovered well.":
        "Ti sei allenato con costanza e hai recuperato bene.",
    # Errors.
    "Exercise not found.": "Esercizio non trovato.",
    "Workout not found.": "Allenamento non trovato.",
    "Exercise not found in this workout.": "Esercizio non trovato in questo allenamento.",
    "This workout is planned for a later day. Move it to today to start now.":
        "Questo allenamento è previsto per un altro giorno. Spostalo a oggi per iniziare ora.",
    "Log the previous set first.": "Registra prima la serie precedente.",
    "Set not found.": "Serie non trovata.",
    "Log at least one set before you finish.": "Registra almeno una serie prima di terminare.",
    "Only workouts you haven't started can be moved.":
        "Puoi spostare solo gli allenamenti non ancora iniziati.",
    "Choose a day in the same week.": "Scegli un giorno della stessa settimana.",
    "Choose today or a later day.": "Scegli oggi o un giorno successivo.",
    "There is already a workout on that day.": "In quel giorno c'è già un allenamento.",
    "Remove the logged sets before you swap this exercise.":
        "Rimuovi le serie registrate prima di cambiare esercizio.",
    "That exercise isn't a suitable replacement here.":
        "Questo esercizio non è adatto come sostituto.",
    "Choose a range of up to {days} days.": "Scegli un intervallo di massimo {days} giorni.",
    "You already have an active challenge.": "Hai già un percorso in corso.",
    "You don't have an active challenge.": "Non hai un percorso in corso.",
    "That week isn't part of your challenge.": "Questa settimana non fa parte del tuo percorso.",
    "This week can't be reviewed right now.":
        "In questo momento non puoi fare la revisione di questa settimana.",
    "Start a challenge to get a report.": "Inizia un percorso per avere un resoconto.",
    "You don't have a challenge to print yet.": "Non hai ancora un percorso da stampare.",
}  # fmt: skip

PROFILE = {
    "Check your date of birth.": "Controlla la data di nascita.",
    "Fiveplate is for people aged {age} and over.": "Fiveplate è per chi ha almeno {age} anni.",
    "A parent or guardian needs to agree before you start.":
        "Prima di iniziare serve il consenso di un genitore o tutore.",
    "Gym sessions last at least {minutes} minutes.":
        "Gli allenamenti in palestra durano almeno {minutes} minuti.",
    "Choose a session of at most {minutes} minutes for now.":
        "Per ora scegli un allenamento di massimo {minutes} minuti.",
    "You can't log a day that hasn't happened yet.":
        "Non puoi registrare un giorno che deve ancora arrivare.",
    "Body measurements are only available to adults.":
        "Le misure corporee sono disponibili solo per i maggiorenni.",
}  # fmt: skip

PROGRESS = {
    "Notification not found.": "Notifica non trovata.",
    "Your 20-week report is ready": "Il tuo resoconto di 20 settimane è pronto",
    "See how far you've come.": "Guarda quanta strada hai fatto.",
    "Your weekly meal plan is ready": "Il tuo piano pasti settimanale è pronto",
    "Seven days of meals from {date}.": "Pasti per sette giorni, a partire da: {date}.",
    "Today's workout is ready": "L'allenamento di oggi è pronto",
    "Did you train yesterday?": "Ieri ti sei allenato?",
    "Log {title}, or leave it. Rest counts too.":
        "Registra l'allenamento «{title}» oppure lascia stare. Anche il riposo conta.",
    "Week {count} review is available": "La revisione della settimana {count} è disponibile",
    "Two minutes now shape next week's plan.":
        "Bastano due minuti per definire il piano della prossima settimana.",
    "Your Sunday prep checklist is ready": "La lista per la preparazione della domenica è pronta",
    "Cook ahead now for easier weekdays.":
        "Cucina in anticipo e avrai giorni feriali più leggeri.",
    "Workouts done": "Allenamenti completati",
    "Planned meals eaten": "Pasti del piano consumati",
    "Days with 1.5 litres of water": "Giorni con 1,5 litri d'acqua",
    "Days with sleep logged": "Giorni con il sonno registrato",
    "You completed {count} training session.": "Hai completato {count} allenamento.",
    "You completed {count} training sessions.": "Hai completato {count} allenamenti.",
    "You lifted {kg} kg in total.": "Hai sollevato in totale {kg} kg.",
    "Your {exercise} went up by {kg} kg.": "Esercizio «{exercise}»: hai aggiunto {kg} kg.",
}  # fmt: skip

MEALS = {
    "We couldn't find that meal.": "Non troviamo questo pasto.",
    "You've already had this meal. Untick it to change it.":
        "Hai già consumato questo pasto. Togli la spunta per modificarlo.",
    "There is no meal planned here yet.": "Qui non c'è ancora un pasto in programma.",
    "We couldn't find that recipe.": "Non troviamo questa ricetta.",
    "We couldn't find that ingredient.": "Non troviamo questo ingrediente.",
    "Choose a different food or amount.": "Scegli un alimento o una quantità diversa.",
    "We couldn't find that food.": "Non troviamo questo alimento.",
    "That week is over. Plan this week or a later one.":
        "Quella settimana è passata. Pianifica questa o una successiva.",
    "You can plan up to {weeks} weeks ahead.":
        "Puoi pianificare al massimo {weeks} settimane in anticipo.",
    "These take longer than your {minutes} minutes, because nothing quicker fits your rules: "
    "{titles}.":
        "Queste ricette richiedono più dei tuoi {minutes} minuti, perché nessuna più veloce "
        "rispetta le tue regole: {titles}.",
    "{raw} for {count} (assumed)": "{raw} per {count} persone (ipotesi)",
    # External sources.
    "{source} isn't answering right now. Try again in a minute.":
        "{source} non risponde al momento. Riprova tra un minuto.",
    "USDA search isn't set up on this server. It needs an API key.":
        "La ricerca USDA non è configurata su questo server. Serve una chiave API.",
    "A barcode has 8 to 14 digits.": "Un codice a barre ha da 8 a 14 cifre.",
    "That is not a recipe id.": "Identificativo della ricetta non valido.",
    "That is not a USDA food id.": "Identificativo dell'alimento USDA non valido.",
    "TheMealDB doesn't have this recipe any more.": "TheMealDB non ha più questa ricetta.",
    "Open Food Facts doesn't know this barcode.":
        "Open Food Facts non conosce questo codice a barre.",
    "USDA doesn't have this food any more.": "USDA non ha più questo alimento.",
    "Unnamed product": "Prodotto senza nome",
}  # fmt: skip

SHOPPING = {
    "Dry weight": "Peso a secco",
    "Raw weight": "Peso a crudo",
    "Raw, shelled weight": "Peso a crudo, sgusciato",
    "Drained weight": "Peso sgocciolato",
    "About {count} {unit}": "Circa {count} {unit}",
    "About {count} {unit} ({size} g {kind})": "Circa {count} {unit} ({size} g {kind})",
    "Juice of about {count} {unit}": "Succo di circa {count} {unit}",
    "Plus: {measures}": "In più: {measures}",
    "Recipe says: {measures}": "La ricetta indica: {measures}",
    "We couldn't find that shopping list.": "Non troviamo questa lista della spesa.",
    "That's a lot of extras. Remove some before adding more.":
        "Hai molte aggiunte. Rimuovine qualcuna prima di inserirne altre.",
    "We couldn't find that item.": "Non troviamo questo articolo.",
    "This comes from your meal plan. Tick it off, or change the meal instead.":
        "Questo viene dal tuo piano pasti. Spuntalo oppure cambia il pasto.",
}  # fmt: skip

_DETAIL = "{title}: {count} portion for {days}. Full amounts: {amounts}."
_DETAILS = "{title}: {count} portions for {days}. Full amounts: {amounts}."
_IT_DETAIL = "{title}: {count} porzione per {days}. Quantità totali: {amounts}."
_IT_DETAILS = "{title}: {count} porzioni per {days}. Quantità totali: {amounts}."
_LATER = " Keep back what you add later. {note}."
_IT_LATER = " Tieni da parte ciò che aggiungi dopo. {note}."

PREP = {
    _DETAIL: _IT_DETAIL,
    _DETAILS: _IT_DETAILS,
    _DETAIL + _LATER: _IT_DETAIL + _IT_LATER,
    _DETAILS + _LATER: _IT_DETAILS + _IT_LATER,
    "Wash, peel and chop the vegetables": "Lava, pela e taglia le verdure",
    "{amounts}. Wash your hands first, and leave salad, herbs and berries whole.":
        "{amounts}. Prima lavati le mani e lascia interi insalata, erbe aromatiche e frutti di "
        "bosco.",
    "Keep chopped vegetables covered until you cook them.":
        "Tieni coperte le verdure tagliate fino alla cottura.",
    "Portion, label and chill: {titles}": "Dividi in porzioni, etichetta e raffredda: {titles}",
    "Divide into portions so it cools fast. Write the eat-by day on each box.":
        "Dividi in porzioni per farle raffreddare in fretta. Scrivi su ogni contenitore entro "
        "quando consumarlo.",
    "Fridge ({days}): eat by {weekday}.": "Frigo ({days}): da consumare entro {weekday}.",
    "Freezer ({days}): thaw in the fridge overnight.":
        "Congelatore ({days}): scongela in frigo durante la notte.",
    "Contains rice: chill within 1 hour, or freeze straight away.":
        "Contiene riso: metti in frigo entro 1 ora o congela subito.",
    "Shallow boxes, lids ajar until cool, then into a fridge at 4 °C or below.":
        "Contenitori bassi, coperchio socchiuso finché si raffredda, poi in frigo a 4 °C o meno.",
    "Freeze the later portions of: {titles}.": "Congela le porzioni per dopo di: {titles}.",
    "Rice first: chill it within 1 hour of cooking.":
        "Prima il riso: mettilo in frigo entro 1 ora dalla cottura.",
    "Keep the fridge at 4 °C or below.": "Tieni il frigo a 4 °C o meno.",
    "Cool cooked food in shallow boxes and chill it within 1 to 2 hours.":
        "Fai raffreddare il cibo cotto in contenitori bassi e mettilo in frigo entro 1 o 2 ore.",
    "Chill rice within 1 hour and eat it within 1 day.":
        "Metti il riso in frigo entro 1 ora e consumalo entro 1 giorno.",
    "Label each box with what it is and its eat-by day.":
        "Su ogni contenitore scrivi cosa contiene ed entro quando consumarlo.",
    "Freeze portions on prep day, not when they are about to run out.":
        "Congela le porzioni il giorno della preparazione, non quando stanno per scadere.",
    "Reheat until steaming all the way through, and only once.":
        "Riscalda finché è fumante anche al centro, e una volta sola.",
    "Cook raw fish within 1 day of buying and raw meat within 2 days, or freeze it. Keep it on "
    "the lowest shelf, and use a separate board and knife.":
        "Cuoci il pesce crudo entro 1 giorno dall'acquisto e la carne cruda entro 2 giorni, "
        "oppure congelali. Tienili sul ripiano più basso e usa tagliere e coltello separati.",
    "Buy these within a day of cooking, or freeze them raw on Sunday: {raw}.":
        "Compra questi al massimo un giorno prima di cuocerli, oppure congelali crudi la "
        "domenica: {raw}.",
    "Nothing planned": "Niente in programma",
    "Make it on the day.": "Preparalo il giorno stesso.",
    "Make it on the day, about {minutes} min.":
        "Preparalo il giorno stesso, circa {minutes} min.",
    "Move it from the freezer to the fridge the night before.":
        "La sera prima spostalo dal congelatore al frigo.",
    "Reheat until steaming, unless you eat it cold straight from the fridge.":
        "Riscalda finché è fumante, a meno che tu lo mangi freddo di frigo.",
    "We couldn't find that task.": "Non troviamo questa attività.",
}  # fmt: skip

MESSAGES: dict[str, str] = {
    **WEEKDAYS, **WORDS, **MUSCLES, **ACCOUNT, **VALIDATION, **SAFETY, **TRAINING, **PROFILE,
    **PROGRESS, **MEALS, **SHOPPING, **PREP,
}  # fmt: skip
