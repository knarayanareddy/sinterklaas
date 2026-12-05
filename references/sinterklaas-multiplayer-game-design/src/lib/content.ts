// SERVER-ONLY content (contains quiz answers). Never import from client components.

export interface Question {
  c: string;
  q: string;
  a: string;
  w: [string, string, string];
  f: string;
}

export const QUESTIONS: Question[] = [
  // ---- Sinterklaas ----
  { c: "Sinterklaas", q: "Where does Sinterklaas supposedly live the rest of the year?", a: "Spain", w: ["Lapland", "Belgium", "Turkey"], f: "Folklore says he sails from Spain by steamboat (stoomboot) every November, linked to oranges and mandarins." },
  { c: "Sinterklaas", q: "On which evening are presents exchanged (pakjesavond)?", a: "5 December", w: ["6 December", "24 December", "11 November"], f: "It's the eve of 6 December, the feast day of Saint Nicholas." },
  { c: "Sinterklaas", q: "Who wrote 'Sint Nikolaas en zijn knecht' (1848), giving us the modern Sint with steamboat and horse?", a: "Jan Schenkman", w: ["Dick Bruna", "Multatuli", "Hans Brinker"], f: "Schenkman was an Amsterdam schoolteacher on the Anjeliersgracht." },
  { c: "Sinterklaas", q: "In which city did the very first physical intocht take place, in 1934?", a: "Amsterdam", w: ["Rotterdam", "Utrecht", "Den Haag"], f: "Amsterdam 1934. Parents shivered with their kids on the quay." },
  { c: "Sinterklaas", q: "What do kids leave in their shoe for Sint's horse?", a: "A carrot", w: ["A stroopwafel", "A herring", "A tulip"], f: "Carrot, hay or sugar cubes for the horse, plus a drawing for Sint." },
  { c: "Sinterklaas", q: "What is 'strooigoed'?", a: "Sweets and cookies scattered by the Pieten", w: ["Straw bedding for the horse", "A rhyming poem", "A chimney broom"], f: "Strooien = to scatter. Kruidnoten, schuimpjes and candy fly through the air." },
  { c: "Sinterklaas", q: "What is a 'surprise' on pakjesavond?", a: "A gift hidden in a homemade creation", w: ["A surprise party", "A fake letter from Sint", "A secret name draw"], f: "Cardboard bicycle, giant coffee cup... the gift is small, the creativity is huge." },
  { c: "Sinterklaas", q: "Since 1985, the national intocht boat is called...", a: "Pakjesboot 12", w: ["Pakjesboot 7", "De Zwarte Parel", "Stoomboot Nijntje"], f: "Pakjesboot 12 is a historic steam ship, in daily life the Hydrograaf." },
  { c: "Sinterklaas", q: "The real Saint Nicholas was bishop of Myra, in present-day...", a: "Turkey", w: ["Spain", "Italy", "Norway"], f: "Myra is today's Demre in southern Turkey. Patron saint of children and sailors." },
  { c: "Sinterklaas", q: "Complete the song: 'Zie ginds komt de ___ uit Spanje weer aan'", a: "stoomboot", w: ["fiets", "tram", "luchtballon"], f: "Zie ginds komt de stoomboot — the most famous Sinterklaas song." },
  { c: "Sinterklaas", q: "What is 'lootjes trekken'?", a: "Drawing names to see who gives who a gift", w: ["Pulling Sint's sleigh ropes", "Picking Piet costumes", "A lottery for chocolate letters"], f: "Secret Santa, Dutch style — with poems attached." },
  { c: "Sinterklaas", q: "A chocolate letter traditionally shows...", a: "The first letter of your name", w: ["Always the letter S", "A random letter", "The first letter of your surname"], f: "Get an M if you're Marieke. Eat the letter, keep the guilt." },
  { c: "Sinterklaas", q: "Which kids' TV show follows Sint's arrival day by day?", a: "Het Sinterklaasjournaal", w: ["Het Klokhuis", "Sesamstraat", "Dagelijkse Kost"], f: "The Sinterklaasjournaal is a news show where Sint's helpers cause daily chaos." },
  { c: "Sinterklaas", q: "Besides sailors and children, Saint Nicholas is the patron saint of which city?", a: "Amsterdam", w: ["Groningen", "Maastricht", "Madrid"], f: "The Sint-Nicolaaskerk stands right opposite Amsterdam Centraal." },
  { c: "Sinterklaas", q: "Traditional pepernoten are...", a: "Soft, chewy and irregular", w: ["Hard, round and marble-sized", "Filled with jam", "Made entirely of liquorice"], f: "The hard, round ones are kruidnoten, but even the Dutch mix up the names." },
  { c: "Sinterklaas", q: "The national intocht usually happens on the first Saturday after...", a: "Sint-Maarten (11 November)", w: ["1 November", "Black Friday", "5 December"], f: "Mid-November. Then it's three weeks of shoe-setting." },
  // ---- Amsterdam ----
  { c: "Amsterdam", q: "About how many canals does Amsterdam have?", a: "About 165", w: ["About 16", "About 65", "About 1,650"], f: "Roughly 165 canals and well over 1,000 bridges. The canal ring is UNESCO World Heritage." },
  { c: "Amsterdam", q: "Which famous Rembrandt hangs in the Rijksmuseum?", a: "De Nachtwacht (The Night Watch)", w: ["Sunflowers", "The Scream", "Girl with a Pearl Earring"], f: "The Night Watch is from 1642." },
  { c: "Amsterdam", q: "The 'dam' in Amsterdam refers to...", a: "A dam in the river Amstel", w: ["A dam in the IJ lake", "A famous baker called Dam", "A giant wooden shoe"], f: "Amstel-dam. Locals say 'Mokum' too." },
  { c: "Amsterdam", q: "How do you traditionally eat Hollandse Nieuwe herring?", a: "Raw, held by the tail, head back", w: ["Fried with chips", "Baked in a pie", "Dipped in chocolate"], f: "Optional onions and pickles. Seagulls will stare you down." },
  { c: "Amsterdam", q: "Roughly how many bikes are fished out of Amsterdam's canals each year?", a: "About 15,000", w: ["About 15", "About 150", "About 1.5 million"], f: "Estimates say 12,000-15,000. Many are 'kutfietsen'." },
  { c: "Amsterdam", q: "Amsterdam Centraal (opened 1889) stands on...", a: "Three artificial islands", w: ["A former windmill field", "A giant old ship", "Solid granite"], f: "Built in the IJ on man-made islands, designed by Pierre Cuypers." },
  { c: "Amsterdam", q: "What was the 17th-century Dutch tulip craze called?", a: "Tulpenmanie", w: ["Bollenbeurs", "Kaaskoorts", "Gouden Bol"], f: "In 1637 single bulbs cost more than a canal house. Then the market collapsed." },
  { c: "Amsterdam", q: "Which beer brewery started in Amsterdam in 1864?", a: "Heineken", w: ["Grolsch", "Bavaria", "Brand"], f: "Gerard Heineken bought the brewery 'De Hooiberg' in 1864." },
  { c: "Amsterdam", q: "About how much of the Netherlands lies below sea level?", a: "About a quarter", w: ["About 2%", "About half", "Almost all"], f: "Hence the name: Nederland = low land. Thanks, dikes!" },
  { c: "Amsterdam", q: "Where does the stroopwafel come from?", a: "Gouda", w: ["Amsterdam", "Maastricht", "Edam"], f: "Invented in Gouda around 1784. Place it on your hot coffee!" },
  { c: "Amsterdam", q: "Anne Frank's hiding place is on which canal?", a: "Prinsengracht", w: ["Herengracht", "Keizersgracht", "Singel"], f: "Prinsengracht 263. A museum today." },
  // ---- Famous Dutchies ----
  { c: "Famous Dutchies", q: "Who made the legendary 'Cruijff turn' at the 1974 World Cup?", a: "Johan Cruijff", w: ["Ruud Gullit", "Dennis Bergkamp", "Arjen Robben"], f: "He fooled a Swedish defender. Number 14, total football." },
  { c: "Famous Dutchies", q: "How many F1 world titles did Max Verstappen win in 2021-2024?", a: "4", w: ["1", "2", "7"], f: "Four in a row for the orange army, 'Super Max'!" },
  { c: "Famous Dutchies", q: "Who painted 'Girl with a Pearl Earring'?", a: "Johannes Vermeer", w: ["Rembrandt", "Van Gogh", "Mondriaan"], f: "Vermeer of Delft, around 1665." },
  { c: "Famous Dutchies", q: "Who created Miffy (Nijntje)?", a: "Dick Bruna", w: ["Hergé", "Roald Dahl", "Anton Pieck"], f: "Dick Bruna drew Nijntje in 1955 using few lines and bright colours." },
  { c: "Famous Dutchies", q: "Which Dutch gymnast, 'the Flying Dutchman', won 2012 Olympic gold on the horizontal bar?", a: "Epke Zonderland", w: ["Sven Kramer", "Pieter van den Hoogenband", "Max Verstappen"], f: "His high-flying releases were unreal." },
  { c: "Famous Dutchies", q: "Which Dutch striker was nicknamed 'the non-flying Dutchman'?", a: "Dennis Bergkamp", w: ["Marco van Basten", "Robin van Persie", "Wesley Sneijder"], f: "He was afraid of flying, so he travelled to away games by car and train." },
  { c: "Famous Dutchies", q: "Which Dutch DJ hosts the radio show 'A State of Trance'?", a: "Armin van Buuren", w: ["Tiësto", "Martin Garrix", "Afrojack"], f: "Armin is from Leiden and has been on air since 2001." },
  { c: "Famous Dutchies", q: "Which long-serving Dutch PM was nicknamed 'Teflon Mark'?", a: "Mark Rutte", w: ["Wim Kok", "Jan Peter Balkenende", "Dries van Agt"], f: "Nothing stuck. He famously cycled to work, and ran the Netherlands from 2010 to 2024." },
  { c: "Famous Dutchies", q: "Queen Máxima was born in which country?", a: "Argentina", w: ["Spain", "Colombia", "The Netherlands"], f: "Born in Buenos Aires. Sint speaks Dutch with a Spanish heart, Máxima the other way round." },
  { c: "Famous Dutchies", q: "The Dutch skating tour through 11 cities of Friesland on natural ice is called...", a: "Elfstedentocht", w: ["Vierdaagse", "Dam tot Damloop", "Hollandsche Rijn"], f: "Last held in 1997. The whole country prays for frost." },
  { c: "Famous Dutchies", q: "Which club plays at the Johan Cruijff ArenA?", a: "Ajax", w: ["PSV", "Feyenoord", "AZ"], f: "The stadium was renamed after Cruijff in 2018." },
  { c: "Famous Dutchies", q: "In 1988 the Dutch won which trophy, helped by Van Basten's famous volley?", a: "The European Championship", w: ["The World Cup", "The Olympic gold", "The Champions League"], f: "Gullit, Van Basten, Rijkaard: the golden orange generation." },
  // ---- Language ----
  { c: "Dutch language", q: "What does 'gezellig' mean?", a: "Cozy, sociable, good vibes", w: ["Expensive", "Tired", "Gazelle-like"], f: "The Dutch word for 'we're having a nice time together'. Works for a pub, a lamp or a person." },
  { c: "Dutch language", q: "What does 'Het regent pijpenstelen' mean?", a: "It's pouring with rain", w: ["There is smoke", "Something very rare", "A pipe is broken"], f: "Literally: 'it's raining pipe stems'." },
  { c: "Dutch language", q: "'Doe maar gewoon, dan doe je al gek genoeg' means...", a: "Just act normal, that's crazy enough", w: ["Do it like a fool", "Do it quickly", "Do whatever you like"], f: "A classic Dutch saying about not sticking your head above the 'maaiveld' (ground level)." },
  { c: "Dutch language", q: "'Pindakaas' literally translates to...", a: "Peanut cheese", w: ["Peanut bread", "Nut paste", "Peanut cake"], f: "Yes, Dutch peanut butter is 'peanut cheese'." },
  { c: "Dutch language", q: "What is a 'kaaskop' (cheese head)?", a: "Playful nickname for a Dutch person", w: ["A cheese seller", "A hat", "A round Gouda"], f: "Often used by Belgians and Germans, and sometimes proudly by the Dutch." },
  { c: "Dutch language", q: "'Appeltje eitje' means...", a: "Piece of cake", w: ["A healthy breakfast", "Mixed fruit", "A difficult riddle"], f: "Little apple, little egg. Easy!" },
  { c: "Dutch language", q: "What is 'hagelslag'?", a: "Chocolate sprinkles you eat on bread", w: ["A hailstorm warning", "Salty herring sauce", "A chocolate letter"], f: "Dutch breakfast: bread, butter, chocolate sprinkles. The Dutch eat more of these than anyone." },
  { c: "Dutch language", q: "'Een gegeven paard niet in de bek kijken' means...", a: "Don't be picky about a gift", w: ["Always check horse teeth", "Feed horses carefully", "Don't ride other people's horses"], f: "Don't look a gift horse in the mouth: handy on pakjesavond." },
  { c: "Dutch language", q: "On Koningsdag (27 April), the Dutch wear...", a: "Orange", w: ["Red, white and blue", "Black", "Green"], f: "The whole country becomes a giant orange flea market (vrijmarkt)." },
  { c: "Dutch language", q: "'Dat is andere koek' means...", a: "That's a different story", w: ["That's a different bakery", "That's a bad cake", "Give me more cake"], f: "Literally: 'that is different cake'." },
];

export const RHYMES: { w: string; h: string }[] = [
  { w: "SCHOEN", h: "doen · toen · groen" },
  { w: "SINT", h: "kind · wind · blind" },
  { w: "PIET", h: "niet · verdriet · lied" },
  { w: "BOOT", h: "rood · brood · groot" },
  { w: "KAAS", h: "baas · gaas · haas" },
  { w: "GRACHT", h: "nacht · kracht · macht" },
  { w: "KLOMP", h: "romp · pomp · plomp" },
  { w: "TAART", h: "baard · waard · aard" },
  { w: "FIETS", h: "niets · iets · riets" },
  { w: "STOOM", h: "droom · boom · room" },
  { w: "PAARD", h: "waard · aard · baard" },
  { w: "ZAK", h: "dak · pak · gebrak" },
];

export interface Punish {
  t: string;
  s: 1 | 2;
}

export const PUNISHMENTS: Punish[] = [
  { s: 1, t: "Sing the first line of 'Sinterklaas kapoentje' like a dramatic opera star." },
  { s: 1, t: "Say 'gezellig!' after every sentence until the next round." },
  { s: 1, t: "Do a Cruijff turn (full spin) and announce: 'Ik ben een legende.'" },
  { s: 1, t: "Pedal an imaginary bike for 20 seconds, ringing: 'Tring tring! Aan de kant!'" },
  { s: 1, t: "Speak in an over-the-top Amsterdam accent till next round: 'Ouwe, lekker belangrijk, gozer!'" },
  { s: 1, t: "Strike a windmill pose and stay frozen until the next round starts." },
  { s: 1, t: "Let the player on your left read one terrible Sinterklaasgedicht about you." },
  { s: 1, t: "Order a stroopwafel in your sexiest radio voice." },
  { s: 1, t: "Eat an imaginary Hollandse Nieuwe herring by the tail. Loudly. With feeling." },
  { s: 1, t: "Give a 15-second royal wave and say 'Dank u wel, dank u wel!' like the king." },
  { s: 1, t: "Shake your head disapprovingly and say 'Nou nou nou...' before every answer next round." },
  { s: 1, t: "Tell everyone about your most embarrassing moment, in the form of a two-line poem." },
  { s: 2, t: "Call yourself 'Sukkel' every time you speak until the next round." },
  { s: 2, t: "Roast yourself in two lines ending with the word 'kaaskop'." },
  { s: 2, t: "Walk of shame while everyone shouts 'Flikker op!' (lovingly)." },
  { s: 2, t: "Do your best Rutte: say 'Ik heb daar geen actieve herinnering aan' after every sentence next round." },
  { s: 2, t: "Shout 'Kutfiets!' every time someone says 'bike' or 'fiets' until the next round." },
  { s: 2, t: "Apologise to the group in Dunglish and swear once in Dutch ('Verdomme!') for dramatic effect." },
  { s: 2, t: "Whisper 'Mijn fiets is gejat...' tearfully like your bike was just stolen." },
  { s: 2, t: "Take a sip of water every time somebody says 'Piet' until the next round." },
];

export const NICKNAMES: { nl: string; en: string; s: 1 | 2 }[] = [
  { s: 1, nl: "Mafkees", en: "Dork" },
  { s: 1, nl: "Pannenkoek", en: "Pancake (fool)" },
  { s: 1, nl: "Kaaskop", en: "Cheesehead" },
  { s: 1, nl: "Sufferd", en: "Dummy" },
  { s: 1, nl: "Dropje", en: "Liquorice drop" },
  { s: 1, nl: "Oliebol", en: "Fritter ball" },
  { s: 1, nl: "Klompendief", en: "Clog thief" },
  { s: 1, nl: "Haringhap", en: "Herring bite" },
  { s: 1, nl: "Poffertje", en: "Mini pancake" },
  { s: 1, nl: "Kneus", en: "Dud" },
  { s: 2, nl: "Droplul", en: "Liquorice dummy" },
  { s: 2, nl: "Sukkel", en: "Numpty" },
  { s: 2, nl: "Zeikerd", en: "Whiner" },
  { s: 2, nl: "Klojo", en: "Klutz" },
  { s: 2, nl: "Lulletje Rozenwater", en: "Silly Billy" },
  { s: 2, nl: "Kwast", en: "Prat" },
  { s: 2, nl: "Oen", en: "Twit" },
  { s: 2, nl: "Slappeling", en: "Wimp" },
  { s: 2, nl: "Eikel", en: "Jerk" },
];

export const EXCLAMATIONS: { nl: string; en: string; s: 1 | 2 }[] = [
  { s: 1, nl: "Jeetje mina!", en: "Gosh!" },
  { s: 1, nl: "Verdorie!", en: "Darn it!" },
  { s: 1, nl: "Sjonge jonge!", en: "Well, well!" },
  { s: 1, nl: "Allemachtig!", en: "Almighty!" },
  { s: 1, nl: "Nou nou nou!", en: "Well well well!" },
  { s: 1, nl: "Krijg nou wat!", en: "Well I'll be!" },
  { s: 1, nl: "Hè bah!", en: "Yuck!" },
  { s: 1, nl: "Potjandorie!", en: "Blimey!" },
  { s: 1, nl: "Ach, joh!", en: "Aw, come on!" },
  { s: 2, nl: "Verdomme!", en: "Damn it!" },
  { s: 2, nl: "Wat een sukkel!", en: "What a numpty!" },
  { s: 2, nl: "Rot op!", en: "Piss off!" },
  { s: 2, nl: "Flikker op!", en: "Get lost!" },
  { s: 2, nl: "Lul niet!", en: "Don't talk crap!" },
  { s: 2, nl: "Klote!", en: "Crap!" },
  { s: 2, nl: "Kutfiets!", en: "Crappy bike!" },
];
