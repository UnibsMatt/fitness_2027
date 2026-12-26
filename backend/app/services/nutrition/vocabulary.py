"""What people call food groups in English and Italian, and which words give a group away."""

from dataclasses import dataclass, field


def _split(value: str) -> tuple[str, ...]:
    return tuple(part.strip() for part in value.split(",") if part.strip())


@dataclass(frozen=True)
class Group:
    names: tuple[str, ...]  # what a user may type
    words: tuple[str, ...] = ()  # words that reveal the group in text we did not curate
    allergens: frozenset[str] = field(default_factory=frozenset)
    tags: frozenset[str] = field(default_factory=frozenset)
    category: str = ""
    literal: bool = False  # ignore LOOKALIKES


def _group(names, words="", allergens="", tags="", category="", literal=False) -> Group:
    names = _split(names)
    return Group(
        names, (*names, *_split(words)), frozenset(_split(allergens)), frozenset(_split(tags)),
        category, literal,
    )  # fmt: skip


CHEESE = (
    "cheese, formaggio, parmesan, parmigiano, grana padano, pecorino, mozzarella, ricotta, feta, "
    "cheddar, gruyere, brie, camembert, mascarpone, gorgonzola, halloumi, paneer, provolone, "
    "emmental, gouda, asiago, fontina, stilton, scamorza, stracciatella, burrata, robiola"
)
DAIRY = CHEESE + (
    ", milk, latte, latticini, dairy, butter, burro, cream, panna, creme fraiche, yogurt, kefir, "
    "ghee, whey, siero, casein, caseina, caseinate, lactose, lattosio, buttermilk, custard, "
    "bechamel, besciamella, quark, dulce de leche, curd, pesto, milk chocolate, ice cream, gelato"
)
GLUTEN = (
    "gluten, glutine, wheat, frumento, grano, flour, farina, bread, pane, breadcrumbs, "
    "pangrattato, "
    "pasta, spaghetti, penne, macaroni, lasagne, lasagna, linguine, fettuccine, tagliatelle, "
    "noodles, vermicelli, orzo, gnocchi, couscous, cous cous, bulgur, semolina, semola, barley, "
    "rye, "
    "segale, spelt, farro, kamut, seitan, malt, malto, beer, birra, ale, lager, stout, oats, oat, "
    "oatmeal, avena, crackers, biscuit, biscotti, cookie, cake, pastry, baguette, ciabatta, "
    "focaccia, pitta, pita, naan, brioche, croutons, soy sauce, worcestershire, stock cube"
)
EGGS = (
    "egg, uova, mayonnaise, maionese, mayo, meringue, meringa, aioli, albumen, albume, tuorlo, "
    "hollandaise, custard, frittata, omelette, brioche, egg noodles"
)
FISH = (
    "fish, pesce, salmon, salmone, cod, merluzzo, baccala, stoccafisso, haddock, tuna, tonno, "
    "sardine, sarde, anchovy, acciuga, alici, mackerel, sgombro, trout, trota, sea bass, seabass, "
    "branzino, spigola, bream, orata, halibut, plaice, sole, sogliola, monkfish, herring, aringa, "
    "pollock, tilapia, swordfish, pesce spada, eel, anguilla, caviar, caviale, surimi, "
    "worcestershire, garum, colatura, bottarga, snapper, hake, nasello, kipper, whitebait"
)
CRUSTACEANS = (
    "crustaceans, crostacei, prawn, shrimp, gambero, gamberetto, gamberone, scampi, scampo, crab, "
    "granchio, lobster, aragosta, astice, langoustine, crayfish, mazzancolla, krill, surimi"
)
MOLLUSCS = (
    "molluscs, mollusc, molluschi, squid, calamari, calamaro, octopus, polpo, cuttlefish, seppia, "
    "mussel, cozza, clam, vongola, oyster, ostrica, scallop, capasanta, snail, lumaca, whelk, "
    "cockle"
)
NUTS = (
    "nuts, frutta a guscio, almond, mandorla, walnut, noce, noci, hazelnut, nocciola, cashew, "
    "anacardo, pecan, pistachio, pistacchio, macadamia, brazil nut, pine nut, pinolo, praline, "
    "marzipan, marzapane, frangipane, gianduia, pesto, amaretti, amaretto, nougat, torrone, granola"
)
PEANUTS = "peanut, arachide, arachidi, groundnut, monkey nuts, satay"
SOY = "soy, soia, soybean, tofu, tempeh, edamame, miso, tamari, teriyaki, hoisin, soy sauce"
SESAME = "sesame, sesamo, tahini, tahina, hummus, halva, gomasio, zaatar"
STOCK = "stock, stock cube, bouillon, broth, brodo, dado"
RED_MEAT = (
    "beef, manzo, bovino, veal, vitello, vitellone, pork, maiale, suino, lamb, agnello, mutton, "
    "goat meat, venison, cervo, boar, cinghiale, bacon, pancetta, guanciale, ham, prosciutto, "
    "speck, "
    "salami, salame, sausage, salsiccia, chorizo, pepperoni, mortadella, bresaola, nduja, lardons, "
    "lardo, steak, mince, minced meat, macinato, meatball, polpette, brisket, oxtail, hamburger, "
    "horse meat, cavallo"
)
POULTRY = "poultry, pollame, chicken, pollo, turkey, tacchino, duck, anatra, goose, oca, quail"
MEAT = (
    f"meat, carne, {RED_MEAT}, {POULTRY}, rabbit, coniglio, gelatin, gelatine, gelatina, lard, "
    "strutto, suet, tallow, liver, fegato, foie gras, dripping, bone broth"
)

ALLERGENS: dict[str, Group] = {
    "milk": _group(
        "milk, dairy, lactose, casein, whey, latte, latticini, lattosio, caseina, cow milk, "
        "latte vaccino, siero di latte",
        DAIRY, "milk", "dairy",
    ),
    "gluten": _group(
        "gluten, glutine, celiac, coeliac, celiachia, celiaco, coeliac disease", GLUTEN, "gluten"
    ),
    "eggs": _group("egg, uova", EGGS, "eggs", "egg"),
    "fish": _group("pesci", FISH, "fish"),
    "crustaceans": _group("crustaceans, crostacei, crustacean", CRUSTACEANS, "crustaceans"),
    "molluscs": _group("molluscs, molluschi, mollusc", MOLLUSCS, "molluscs"),
    "peanuts": _group("peanuts, arachidi, groundnut, monkey nuts", PEANUTS, "peanuts", "peanut"),
    "nuts": _group("tree nuts, frutta a guscio", NUTS, "nuts", "nuts"),
    "soy": _group("soy, soia, soybean, soy beans, semi di soia", SOY, "soy", "soy"),
    "celery": _group("celery, sedano, celeriac, sedano rapa", STOCK, "celery", "celery"),
    "mustard": _group("mustard, senape, mostarda", "", "mustard", "mustard"),
    "sesame": _group("sesame, sesamo, semi di sesamo", SESAME, "sesame"),
    "sulphites": _group(
        "sulphites, sulfites, sulphite, sulfite, solfiti, sulphur dioxide, sulfur dioxide, "
        "anidride solforosa, metabisulphite, metabisulfite",
        "wine, vino, vinegar, aceto, dried apricots, raisins, sultanas", "sulphites",
    ),
    "lupin": _group("lupin, lupini, lupino, lupine", "", "lupin"),
}  # fmt: skip
ALLERGENS["fish"] = Group(("pesci",), _split(FISH), frozenset({"fish"}))

# Clear enough to state "contains X" from an ingredient list. Other groups use their names.
LABEL_WORDS = {
    "milk": _split("milk, latte, butter, burro, cream, panna, cheese, formaggio, yogurt, whey, "
                   "lactose, lattosio, casein"),
    "gluten": _split("gluten, glutine, wheat, frumento, grano, barley, rye, segale, spelt, farro, "
                     "oats, avena, malt"),
    "fish": _split(FISH),
    "crustaceans": _split(CRUSTACEANS),
    "molluscs": _split(MOLLUSCS),
    "nuts": _split("nuts, frutta a guscio, almond, mandorla, walnut, hazelnut, nocciola, cashew, "
                   "pecan, pistachio, pistacchio, macadamia, pine nut"),
    "sesame": _split("sesame, sesamo, tahini, hummus"),
    "soy": _split("soy, soia, tofu, tempeh"),
}  # fmt: skip

MEAT_GROUP = _group("meat, carne", MEAT, "", "meat")
SEAFOOD = _group(
    "fish, pesce, seafood", f"{FISH}, {CRUSTACEANS}, {MOLLUSCS}", "fish, crustaceans, molluscs",
    "fish, seafood, shellfish",
)  # fmt: skip
HONEY = _group("honey, miele", "honeycomb, royal jelly, pappa reale", "", "honey")
RENNET = _group(
    "rennet, animal rennet, caglio",
    "parmesan, parmigiano, grana padano, pecorino, gorgonzola, manchego, gruyere", "",
    "animal_rennet",
)  # fmt: skip

# Asked by name only. A term that names no group is matched as plain text.
GROUPS: tuple[Group, ...] = (
    *(group for name, group in ALLERGENS.items() if name != "fish"),
    MEAT_GROUP,
    SEAFOOD,
    HONEY,
    RENNET,
    # "Nuts" in everyday speech includes peanuts, so the wider reading is the safe one.
    _group("nuts, frutta secca", f"{NUTS}, {PEANUTS}", "nuts, peanuts", "nuts, peanut"),
    _group("shellfish, frutti di mare", f"{CRUSTACEANS}, {MOLLUSCS}", "crustaceans, molluscs",
           "shellfish"),
    _group("prawn, shrimp, gambero, gamberetto, gamberone", "", "", "shrimp"),
    _group("red meat, carne rossa, carni rosse", RED_MEAT, "", "red_meat"),
    _group("white meat, carne bianca, poultry, pollame", POULTRY, "", "poultry"),
    _group("pork, maiale, suino, pig",
           "bacon, ham, prosciutto, pancetta, guanciale, speck, salami, salame, sausage, "
           "salsiccia, "
           "chorizo, pepperoni, mortadella, nduja, lardons, lardo, lard, strutto, gelatin, "
           "gelatine, "
           "gelatina", "", "pork"),
    _group("beef, manzo, bovino", "veal, vitello, steak, brisket, oxtail, bresaola", "", "beef"),
    _group("cheese, formaggio", CHEESE, "", "cheese"),
    _group("yogurt", "", "", "yogurt", literal=True),
    _group("butter, burro", "ghee"),
    _group("cream, panna", "double cream, creme fraiche, custard"),
    _group("wheat, frumento, grano",
           "flour, farina, bread, pane, pasta, spaghetti, couscous, semolina, bulgur, seitan, "
           "breadcrumbs, spelt, farro", "", "wheat"),
    _group("mushroom, funghi, fungo", "porcini, porcino, champignon, shiitake, chanterelle, "
           "portobello, truffle, tartufo", "", "mushroom"),
    _group("legumes, legume, legumi, pulses", "beans, fagioli, lentils, lenticchie, chickpeas, "
           "ceci, peas, piselli, broad beans, fave, tofu, tempeh, hummus, edamame, peanut",
           "soy, peanuts, lupin", "legumes"),
    _group("nightshade, solanacee, solanacea",
           "tomato, potato, pepper, aubergine, eggplant, chilli, paprika", "", "nightshade"),
    _group("allium, alliums", "onion, garlic, leek, shallot, chives, spring onions, scallion", "",
           "allium"),
    _group("citrus, agrumi, citrus fruit, agrume",
           "lemon, lime, orange, grapefruit, mandarin, clementine", "", "citrus"),
    _group("berries, frutti di bosco, bacche",
           "strawberry, raspberry, blueberry, blackberry, cranberry", "", "berries"),
    _group("dried fruit, frutta essiccata, frutta disidratata",
           "raisins, sultanas, currants, prunes, dates, dried apricots, dried figs", "",
           "dried_fruit"),
    _group("seeds, semi", "", "", "seeds"),
    _group("herbs, erbe aromatiche, erbe", "", "", "herbs"),
    _group("chocolate, cioccolato", "cocoa, cacao", "", "chocolate"),
    _group("corn, maize, mais, granturco, sweetcorn, granoturco",
           "polenta, cornmeal, cornflour, corn starch, popcorn", "", "corn"),
    _group("bell pepper, peperoni, peperone, peppers", "red pepper, green pepper", "", "peppers"),
    _group("brassicas, crucifere", "cabbage, broccoli, cauliflower, kale, sprouts", "", "brassica"),
    _group("coconut, cocco", "", "", "coconut"),
    _group("fruit, frutta", "", category="fruit"),
    _group("vegetables, verdura, verdure, ortaggi", "", category="vegetables"),
    _group("cereals, cereali, grains", "", category="grains"),
    _group("alcohol, alcol, alcool", "wine, vino, beer, birra, brandy, rum, vodka, marsala, "
    "sherry, "
           "liqueur, liquore, vermouth, port, whisky"),
    _group("ham, prosciutto", "speck, parma ham"),
    _group("bacon, pancetta", "guanciale, lardons"),
    _group("anchovy, acciuga, alici, alice"),
    _group("olive oil, olio d oliva, olio di oliva, evo oil, olio evo",
           "olio extravergine d oliva, olio extravergine di oliva"),
    _group("wine, vino"),
    _group("sugar, zucchero"),
    _group("vinegar, aceto", "", "", "vinegar"),
    _group("spicy, piccante, chilli, peperoncino", "cayenne, jalapeno, sriracha, tabasco, harissa"),
)  # fmt: skip

# The same food in English and Italian. The catalogue knows its own foods in both languages; this is
# for ingredients of imported recipes, which arrive in English whatever language the user types.
SAME_FOOD: tuple[tuple[str, ...], ...] = tuple(
    _split(names)
    for names in (
        "coriander, cilantro, coriandolo",
        "blue cheese, stilton, roquefort, formaggio erborinato, formaggi erborinati",
        "liver, fegato, fegatini",
        "kidney, rognone",
        "offal, frattaglie, interiora",
        "lamb, agnello",
        "duck, anatra",
        "rabbit, coniglio",
        "veal, vitello",
        "goat cheese, goats cheese, caprino, formaggio di capra",
        "fennel, finocchio, finocchi",
        "artichoke, carciofo, carciofi",
        "asparagus, asparagi, asparago",
        "beetroot, beet, barbabietola, rapa rossa",
        "brussels sprouts, cavoletti di bruxelles",
        "cabbage, cavolo, verza",
        "radish, ravanello, ravanelli",
        "turnip, rapa bianca",
        "leek, porro, porri",
        "pumpkin, squash, zucca",
        "pineapple, ananas",
        "grape, uva",
        "raisins, uvetta, uva passa",
        "cherry, ciliegia, ciliegie",
        "plum, prugna, susina",
        "fig, fico, fichi",
        "pomegranate, melagrana, melograno",
        "watermelon, anguria, cocomero",
        "melon, melone",
        "apricot, albicocca, albicocche",
        "ginger, zenzero",
        "cumin, cumino",
        "turmeric, curcuma",
        "parsley, prezzemolo",
        "mint, menta",
        "sage, salvia",
        "thyme, timo",
        "dill, aneto",
        "tarragon, dragoncello",
        "cinnamon, cannella",
        "nutmeg, noce moscata",
        "saffron, zafferano",
        "capers, capperi, cappero",
        "rocket, arugula, rucola",
        "cucumber, cetriolo, cetrioli",
        "lettuce, lattuga",
        "aubergine, eggplant, melanzana, melanzane",
        "courgette, zucchini, zucchina, zucchine",
        "cauliflower, cavolfiore",
        "shallot, scalogno",
        "spring onion, scallion, cipollotto, cipollotti",
        "chives, erba cipollina",
        "garlic, aglio",
        "onion, cipolla",
        "celery, sedano",
        "lemon, limone",
        "orange, arancia",
        "grapefruit, pompelmo",
        "green beans, fagiolini",
        "peas, piselli",
        "lentils, lenticchie",
        "chickpeas, ceci",
        "beans, fagioli",
        "sweet potato, patata dolce, patate dolci",
        "potato, patata, patate",
        "tomato, pomodoro",
        "olives, olive",
        "mushrooms, funghi",
        "coconut milk, latte di cocco",
        "tuna, tonno",
        "salmon, salmone",
        "octopus, polpo",
        "squid, calamari",
        "mussels, cozze",
        "clams, vongole",
        "crab, granchio",
        "lobster, aragosta",
        "chestnuts, castagne, castagna",
        "vanilla, vaniglia",
        "coffee, caffe",
        "cardamom, cardamomo",
        "fennel seeds, semi di finocchio",
        "bay leaf, bay leaves, alloro, foglie di alloro",
        "oregano, origano",
        "rosemary, rosmarino",
        "basil, basilico",
        "chard, bietola, bietole",
        "chicory, cicoria",
        "lard, strutto",
        "butternut squash, zucca",
        "kale, cavolo nero",
        "snow peas, taccole",
        "aniseed, anice",
        "star anise, anice stellato",
        "liquorice, liquirizia",
        "horseradish, rafano, cren",
        "brown sugar, zucchero di canna",
        "maple syrup, sciroppo d acero",
        "molasses, melassa",
        "quail, quaglia",
        "goose, oca",
        "swordfish, pesce spada",
        "papaya, papaia",
        "passion fruit, frutto della passione, maracuja",
        "gooseberry, uva spina",
        "redcurrants, ribes",
        "prunes, prugne secche",
    )
)

DIETS: dict[str, tuple[Group, ...]] = {
    "omnivore": (),
    "pescatarian": (MEAT_GROUP,),
    "vegetarian": (MEAT_GROUP, SEAFOOD, RENNET),
    "vegan": (MEAT_GROUP, SEAFOOD, RENNET, ALLERGENS["milk"], ALLERGENS["eggs"], HONEY),
}

# Phrases in which a word does not mean what it means alone.
LOOKALIKES: dict[str, tuple[str, ...]] = {
    "milk": _split("soy milk, almond milk, coconut milk, oat milk, rice milk, hazelnut milk, "
                   "cashew milk, plant milk"),
    "latte": _split("latte di cocco, latte di mandorla, latte di soia, latte di riso, "
                    "latte di avena, latte d avena"),
    "yogurt": _split("soy yogurt, coconut yogurt, yogurt di soia"),
    "cream": _split("coconut cream, cream of tartar"),
    "butter": _split("peanut butter, almond butter, cashew butter, hazelnut butter, nut butter, "
                     "cocoa butter, butter beans"),
    "burro": _split("burro di arachidi, burro di cacao, burro di mandorle, burro di nocciole"),
    "egg": _split("egg plant"),
    "olive": _split("olive oil, olio d oliva, olio di oliva, olio extravergine d oliva, "
                    "olio extravergine di oliva"),
    "noce": _split("noce moscata, noce di cocco"),
    "grano": _split("grano saraceno"),
    "wheat": _split("buck wheat"),
    "flour": _split("rice flour, almond flour, corn flour, chickpea flour, coconut flour, "
                    "potato flour, buckwheat flour"),
    "farina": _split("farina di riso, farina di mais, farina di ceci, farina di mandorle, "
                     "farina di cocco, farina di grano saraceno"),
    "noodles": _split("rice noodles, glass noodles"),
    "pasta": _split("corn pasta, pasta di mais, pasta di riso, pasta di legumi"),
    "cake": _split("rice cake"),
    "potato": _split("sweet potato"),
    "patata": _split("patata dolce"),
    "beef": _split("beef tomato"),
    "oyster": _split("oyster mushroom"),
    "semi": _split("semi skimmed"),
    "chestnut": _split("chestnut mushroom, water chestnut"),
    "kidney": _split("kidney bean"),
    "plum": _split("plum tomato"),
    "rennet": _split("vegetable rennet, microbial rennet, vegetarian rennet"),
}  # fmt: skip

FILLERS = frozenset(
    [
        "no",
        "not",
        "any",
        "all",
        "every",
        "the",
        "some",
        "fresh",
        "raw",
        "products",
        "product",
        "allergy",
        "allergies",
        "allergic",
        "intolerance",
        "intolerant",
        "to",
        "anything",
        "everything",
        "with",
        "containing",
        "contains",
        "of",
        "kind",
        "kinds",
        "food",
        "foods",
        "my",
        "i",
        "cow",
        "vaccino",
        "senza",
        "niente",
        "nessun",
        "nessuna",
        "tutti",
        "tutte",
        "tutto",
        "il",
        "lo",
        "la",
        "gli",
        "le",
        "di",
        "del",
        "della",
        "dei",
        "delle",
        "al",
        "alla",
        "ai",
        "prodotti",
        "prodotto",
        "derivati",
        "allergia",
        "intolleranza",
        "allergico",
        "allergica",
        "intollerante",
        "fresco",
        "fresca",
        "freschi",
        "fresche",
        "crudo",
        "cruda",
        "cibi",
    ]
)
