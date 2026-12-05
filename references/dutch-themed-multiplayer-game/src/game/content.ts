import type { Bi } from "./types";

// Server-side content banks. Never import this from client components,
// otherwise the quiz answers ship to the browser.

export interface QuizQ {
  q: string;
  options: string[];
  answer: number;
  fact: string;
}

export const QUIZ: QuizQ[] = [
  {
    q: "Which Dutch legend gave his name to the move where you fake a pass and drag the ball behind your standing leg?",
    options: ["Johan Cruijff", "Ruud Gullit", "Dennis Bergkamp", "Arjen Robben"],
    answer: 0,
    fact: "The Cruijff Turn debuted at the 1974 World Cup. Cruijff also said: 'Elk nadeel heb z'n voordeel.'",
  },
  {
    q: "In which year did Max Verstappen win his first Formula 1 world title?",
    options: ["2019", "2020", "2021", "2022"],
    answer: 2,
    fact: "Decided on the very last lap in Abu Dhabi. The Dutch grandstands turned into one big orange traffic cone.",
  },
  {
    q: "Which body part did Vincent van Gogh famously damage?",
    options: ["His ear", "His nose", "His thumb", "His big toe"],
    answer: 0,
    fact: "Part of his left ear. The Van Gogh Museum in Amsterdam is much safer for your own ears.",
  },
  {
    q: "'De Nachtwacht' (The Night Watch) by Rembrandt hangs in which Amsterdam museum?",
    options: ["Rijksmuseum", "Stedelijk Museum", "Hermitage Amsterdam", "Het Scheepvaartmuseum"],
    answer: 0,
    fact: "It's huge. Almost 4 by 4.5 meters. Don't touch it, tourists.",
  },
  {
    q: "Spy and dancer Mata Hari was born in which Dutch city?",
    options: ["Leeuwarden", "Rotterdam", "Maastricht", "Zwolle"],
    answer: 0,
    fact: "Born Margaretha Zelle in Leeuwarden, Friesland. Her stage name is Malay for 'eye of the day'.",
  },
  {
    q: "What is Miffy, the little white rabbit created by Dick Bruna, called in Dutch?",
    options: ["Nijntje", "Konijntje", "Pluisje", "Haasje"],
    answer: 0,
    fact: "Nijntje comes from 'konijntje' (little rabbit). Bruna drew her in 1955.",
  },
  {
    q: "Epke Zonderland won Olympic gold in London 2012 on which apparatus?",
    options: ["Horizontal bar", "Rings", "Pommel horse", "Floor"],
    answer: 0,
    fact: "He's nicknamed 'The Flying Dutchman' for his death-defying release moves.",
  },
  {
    q: "Which Dutch DJ hosts the radio show 'A State of Trance'?",
    options: ["Armin van Buuren", "Tiësto", "Martin Garrix", "Hardwell"],
    answer: 0,
    fact: "A State of Trance started in 2001 and has fans in basically every country.",
  },
  {
    q: "On which date is Koningsdag (King's Day) celebrated?",
    options: ["27 April", "30 April", "5 May", "5 December"],
    answer: 0,
    fact: "King Willem-Alexander's birthday. Everyone wears orange and sells their old junk on the street.",
  },
  {
    q: "Queen Máxima was born in which country?",
    options: ["Argentina", "Spain", "Belgium", "Brazil"],
    answer: 0,
    fact: "She learned fluent Dutch, which impressed the Dutch more than any palace could.",
  },
  {
    q: "From which country does Sinterklaas arrive by steamboat every November?",
    options: ["Spain", "Italy", "Turkey", "Belgium"],
    answer: 0,
    fact: "Sinterklaas sails from Spain with his Pieten. The whole country sings 'Zie ginds komt de stoomboot'.",
  },
  {
    q: "What is the name of Sinterklaas' white horse in the Sinterklaasjournaal?",
    options: ["Amerigo", "Bokito", "Brutus", "Fernando"],
    answer: 0,
    fact: "Amerigo walks over the rooftops. Kids leave a carrot in their shoe for him.",
  },
  {
    q: "On which evening is Pakjesavond (the big gift night) celebrated?",
    options: ["5 December", "6 December", "24 December", "25 December"],
    answer: 0,
    fact: "Sinterklaas' name day is 6 December, but the Dutch open presents the night before. Efficient!",
  },
  {
    q: "What do Dutch kids traditionally put in their shoe for Sinterklaas' horse?",
    options: ["A carrot", "A stroopwafel", "A herring", "A tulip"],
    answer: 0,
    fact: "'Sinterklaas kapoentje, leg wat in mijn schoentje...' is the famous song to go with it.",
  },
  {
    q: "Which Amsterdam football club is named after a Greek hero and plays in the Johan Cruijff ArenA?",
    options: ["Ajax", "Feyenoord", "PSV", "AZ"],
    answer: 0,
    fact: "Ajax. Their fans are called 'F-Side' or 'Joden' depending on who you ask. Don't ask.",
  },
  {
    q: "Which market in De Pijp is Amsterdam's most famous street market?",
    options: ["Albert Cuyp Market", "Grote Markt", "Markthal", "Binnenhof Market"],
    answer: 0,
    fact: "Fresh stroopwafels, haring, cheese and shouting vendors since 1905.",
  },
  {
    q: "What's the name of the big square in Amsterdam with the Royal Palace on it?",
    options: ["De Dam", "Leidseplein", "Rembrandtplein", "Plein 1813"],
    answer: 0,
    fact: "'Amsterdam' literally means 'dam on the river Amstel'.",
  },
  {
    q: "In the 1630s the Dutch went absolutely bonkers for which flower?",
    options: ["Tulips", "Roses", "Sunflowers", "Daffodils"],
    answer: 0,
    fact: "Tulipmania! A single rare bulb could cost as much as a canal house. Today it's still a hobby for the Dutch.",
  },
  {
    q: "What does the Dutch word 'gezellig' mean?",
    options: [
      "Cozy, convivial, together",
      "Very expensive",
      "Bicycle-friendly",
      "Raining sideways",
    ],
    answer: 0,
    fact: "Untranslatable. A candle at 4 pm in November, with friends, is peak gezellig.",
  },
  {
    q: "What is 'hagelslag'?",
    options: [
      "Chocolate sprinkles you put on bread",
      "A hailstorm warning",
      "A type of herring",
      "A stroopwafel flavor",
    ],
    answer: 0,
    fact: "Literally 'hail strike'. Dutch people eat it on buttered bread for breakfast. Yes, really.",
  },
  {
    q: "What does the Dutch curse 'Sodemieter op!' mean?",
    options: ["Get lost! / Buzz off!", "Good luck!", "Pass me the salt", "Welcome home!"],
    answer: 0,
    fact: "A mild, very Dutch way of telling someone to scram. Use at your own risk at Sinterklaas.",
  },
  {
    q: "'Krijg de pip!' is a Dutch expression meaning...",
    options: ["Drat you! / Go to blazes!", "Congratulations!", "Pass the pepper", "Great job!"],
    answer: 0,
    fact: "The 'pip' is a poultry disease. The Dutch really do curse with farm animal diseases.",
  },
  {
    q: "'Mallemoer!' is used as...",
    options: [
      "An exclamation of surprise or annoyance",
      "A greeting for mothers",
      "A type of cheese",
      "A bicycle brand",
    ],
    answer: 0,
    fact: "A classic grandma expletive, the Dutch version of 'Holy cow!'",
  },
  {
    q: "Which of these is a classic Dutch nickname for a clumsy person?",
    options: ["Kluns", "Tompouce", "Poffertje", "Bitterbal"],
    answer: 0,
    fact: "A kluns trips over a bike, a canal and a tram, all before lunch.",
  },
  {
    q: "'Doe maar gewoon, dan doe je al gek genoeg' means...",
    options: [
      "Just act normal, that's crazy enough already",
      "Always dress in orange",
      "Don't tell the neighbours",
      "Cycle faster, you slowpoke",
    ],
    answer: 0,
    fact: "The unofficial Dutch national motto. Standing out? Nee, joh.",
  },
  {
    q: "What is a 'verjaardagskring' (birthday circle)?",
    options: [
      "Everyone sits in a circle of chairs and congratulates the whole family",
      "A circle of bikes",
      "A cheese-rolling contest",
      "A type of cake",
    ],
    answer: 0,
    fact: "Yes, you must shake hands with and congratulate everyone: 'Gefeliciteerd met je moeder!'",
  },
  {
    q: "Why is orange the Dutch national color?",
    options: [
      "The Royal House of Orange-Nassau",
      "Because of carrots",
      "Because of hagelslag",
      "Because of the tulip fields",
    ],
    answer: 0,
    fact: "It goes back to William of Orange. The 'orange carrot' origin story is mostly a myth.",
  },
  {
    q: "'Het regent pijpenstelen' means...",
    options: ["It's pouring rain", "It's snowing lightly", "It's sunny", "There's a pipe leaking"],
    answer: 0,
    fact: "Literally 'it's raining pipe stems'. The Dutch have lots of words for rain, and plenty of practice.",
  },
  {
    q: "What does 'Iemand een oor aannaaien' (sew an ear onto someone) mean?",
    options: [
      "To tell someone a tall tale",
      "To give someone a haircut",
      "To tickle someone",
      "To invite someone to dinner",
    ],
    answer: 0,
    fact: "Basically 'pulling someone's leg', but with more sewing.",
  },
  {
    q: "'Dat is een wassen neus' (that's a wax nose) means...",
    options: [
      "It's a meaningless formality",
      "It's very expensive",
      "It's very beautiful",
      "It's from Madame Tussauds",
    ],
    answer: 0,
    fact: "A wax nose looks real but does nothing. Like most meetings.",
  },
  {
    q: "'Daar komt de aap uit de mouw' means...",
    options: [
      "The truth finally comes out",
      "Time to go to the zoo",
      "Someone is hiding a snack",
      "It's getting cold",
    ],
    answer: 0,
    fact: "Literally 'there the monkey comes out of the sleeve'.",
  },
  {
    q: "Which trio led the Netherlands to the Euro 1988 title and starred at AC Milan?",
    options: [
      "Gullit, Van Basten, Rijkaard",
      "Cruijff, Neeskens, Krol",
      "Kluivert, Seedorf, Davids",
      "Robben, Sneijder, Van Persie",
    ],
    answer: 0,
    fact: "Van Basten's volley against the USSR in the final is still a Dutch national treasure.",
  },
  {
    q: "Which Dutch artist drew impossible staircases that loop forever?",
    options: ["M.C. Escher", "Piet Mondriaan", "Johannes Vermeer", "Hieronymus Bosch"],
    answer: 0,
    fact: "Escher was born in Leeuwarden, like Mata Hari. Leeuwarden: small city, big talent.",
  },
  {
    q: "Which Dutch master painted 'Girl with a Pearl Earring'?",
    options: ["Johannes Vermeer", "Rembrandt", "Frans Hals", "Jan Steen"],
    answer: 0,
    fact: "It hangs in the Mauritshuis in The Hague. Not in Amsterdam, sorry!",
  },
  {
    q: "What is 'zoute drop'?",
    options: ["Salty licorice", "A rainy day", "Cheese with pepper", "A type of fish"],
    answer: 0,
    fact: "Foreigners gag. Dutch grandmas smile and ask for another.",
  },
  {
    q: "Amsterdam is the capital of the Netherlands. In which city does the government actually sit?",
    options: ["The Hague (Den Haag)", "Rotterdam", "Utrecht", "Haarlem"],
    answer: 0,
    fact: "Very Dutch compromise: the king works in The Hague but lives in Den Haag too, and the Palace on the Dam is for ceremonies.",
  },
  {
    q: "Which Dutch city has the biggest port in Europe?",
    options: ["Rotterdam", "Amsterdam", "Eindhoven", "Groningen"],
    answer: 0,
    fact: "Rotterdam. Amsterdam does the canals, Rotterdam does the cranes.",
  },
  {
    q: "The Elfstedentocht is a legendary 200 km skating race through eleven cities in which province?",
    options: ["Friesland", "Zeeland", "Limburg", "Drenthe"],
    answer: 0,
    fact: "It needs 15 cm of natural ice, so the whole country holds its breath every winter.",
  },
];

export interface FakeReal {
  phrase: string;
  real: boolean;
  meaning: string;
}

export const FAKEREAL: FakeReal[] = [
  { phrase: "Zo gek als een deur", real: true, meaning: "'Crazy as a door': completely bonkers." },
  { phrase: "Met de deur in huis vallen", real: true, meaning: "'Fall into the house with the door': to blurt something out without warming up." },
  { phrase: "Dat slaat als een tang op een varken", real: true, meaning: "'That hits like pliers on a pig': it makes absolutely no sense." },
  { phrase: "Een gegeven paard moet je niet in de bek kijken", real: true, meaning: "Don't look a gift horse in the mouth. Perfect for Pakjesavond." },
  { phrase: "Hoge bomen vangen veel wind", real: true, meaning: "Tall trees catch a lot of wind: the successful attract criticism." },
  { phrase: "Een kat in de zak kopen", real: true, meaning: "To buy a cat in a bag: to buy something without checking it." },
  { phrase: "Iemand in de maling nemen", real: true, meaning: "To take someone into the grinder: to pull their leg." },
  { phrase: "Hij is zo scherp als een stroopwafel", real: false, meaning: "Fake! Invented by Pieten. A stroopwafel is not sharp. It's sticky." },
  { phrase: "Dat is geen hagelslag van mijn brood", real: false, meaning: "Fake! Sounds Dutch, tastes sweet, means nothing." },
  { phrase: "Ik word hier een klomp van", real: false, meaning: "Fake! You may become a lot of things, but not a clog." },
  { phrase: "Zo blij als een haring in de regen", real: false, meaning: "Fake! Herrings are always in the rain. Nobody's blissful about it." },
  { phrase: "Je moet de tulp niet voor de fiets spannen", real: false, meaning: "Fake! The real one involves a horse and a cart." },
  { phrase: "Je moet de Sint niet in zijn mijter kijken", real: false, meaning: "Fake! But please don't peek in his mitre." },
  { phrase: "Zo stijf als een bitterbal", real: false, meaning: "Fake! A bitterbal is hot and gooey inside." },
  { phrase: "Hij fietst met zijn kaas op de bagagedrager", real: false, meaning: "Fake! Though honestly, someone's done it." },
];

export const LIKELY: string[] = [
  "cycle into a canal and still say 'alles gezellig!'",
  "bring their own tupperware to a free buffet",
  "ask for a discount on Pakjesavond",
  "eat a whole raw herring in one bite and brag about it",
  "argue about right-of-way with a tram",
  "only have a free slot in their agenda in three weeks",
  "complain about the weather during a heatwave",
  "steal the last bitterbal at the borrel",
  "cry during 'Zie ginds komt de stoomboot'",
  "love the Sinterklaas poems more than the presents",
  "ride a bike with three people and a Christmas tree on it",
  "wear orange head to toe on a random Tuesday",
  "put hagelslag on literally everything",
  "yell 'FIETSPAD!' at a lost tourist",
  "become King or Queen of the Netherlands by accident",
  "start every sentence with 'Nou ja...'",
  "be late for Pakjesavond because the train was 'vertraagd'",
  "lose their bike for the tenth time this year",
  "turn a birthday circle into a debate",
  "wrap a present badly on purpose to save paper",
  "get a speeding ticket... on a bike",
  "say 'doe maar gewoon' while doing something absolutely wild",
  "haggle with Sinterklaas himself",
  "eat salty licorice and pretend to love it",
  "win the Elfstedentocht in sandals",
];

export const POEM_STARTS: { start: string; hint: string }[] = [
  { start: "{name} fietst door de stad met veel gemak,", hint: "dak · zak · pak · vak" },
  { start: "Ach lieve {name}, wat een kaaskop ben jij,", hint: "blij · mij · bij · vrij" },
  { start: "Sinterklaas zegt: {name} was dit jaar erg stout,", hint: "oud · koud · goud · fout" },
  { start: "{name} bestelt een bitterbal en geeft geen cent,", hint: "kent · bent · vent · ent" },
  { start: "Toen {name} zijn cadeau open maakte, riep iedereen: 'Hoho!'", hint: "zo · hallo · ho · bro" },
  { start: "Op de Dam stond {name} te dansen in de regen,", hint: "tegen · zegen · wegen · gekregen" },
  { start: "{name} zegt altijd 'gezellig', maar is stiekem boos,", hint: "doos · roos · poos · kroos" },
  { start: "Piet klom het dak op, helemaal voor {name},", hint: "te · mee · twee · vee" },
];

export const PUNISHMENTS: Bi[] = [
  { nl: "De Cruijff-Draai", en: "Perform a full Cruijff turn in the room. If you fall over, do it again." },
  { nl: "Klompen-Gang", en: "Walk like you're wearing giant wooden clogs, loudly, until the next round starts." },
  { nl: "De Sint-Stem", en: "Speak in a slow, deep, wise Sinterklaas voice until the next round ends." },
  { nl: "De Haring-Mime", en: "Mime eating a raw herring with onions. Full facial agony. 10 seconds." },
  { nl: "Scheveningen!", en: "Say 'Scheveningen' five times fast, pronouncing the 'sch' like a true Dutchman." },
  { nl: "Verjaardagskring-Verhaal", en: "Tell the most boring story about your commute, birthday-circle style, for 20 seconds." },
  { nl: "Een Gedicht voor de Sint", en: "Improvise a two-line rhyming poem about the person on your left." },
  { nl: "Fietsbel-Concert", en: "Say 'kring-kring!' every time anyone laughs until the next round." },
  { nl: "Tulpenmanie", en: "Sell an imaginary tulip bulb to the group like it's 1637. Highest bid wins." },
  { nl: "Doe Maar Gewoon", en: "Say 'Doe maar gewoon, dan doe je al gek genoeg' as dramatically as humanly possible." },
  { nl: "De Zuinige Hollander", en: "Haggle for 15 seconds with the person on your right over one imaginary stroopwafel." },
  { nl: "Oranje Koorts", en: "Chant 'Hup Holland Hup!' three times and run a victory lap." },
  { nl: "Zoute Drop-Gezicht", en: "Make the face of someone eating extremely salty licorice. Hold it 10 seconds." },
  { nl: "NS-Omroeper", en: "Announce a delayed train in a flat monotone: 'Door een seinstoring...'" },
  { nl: "Pieten-Dakpose", en: "Strike the pose of a rooftop gift-delivery acrobat. Hold 10 seconds, no wobbling." },
  { nl: "Kaasboer", en: "Pitch an imaginary piece of Gouda like a market seller: 'Jonge kaas! Belegen!' 15 seconds." },
  { nl: "De Max Verstappen", en: "Make the loudest engine noise possible and take a corner with an imaginary steering wheel." },
  { nl: "Tja...", en: "Reply to everything with only 'Tja...' (the Dutch shrug) until the next round ends." },
  { nl: "Gezellig!", en: "Hug the person on your right and shout 'GEZELLIG!' Both of you. Loudly." },
  { nl: "Fietsenstalling", en: "Stand still, arms out, as a bike rack. Others may 'park' their drinks on you until the next round." },
];

export const GRAND_PUNISHMENTS: Bi[] = [
  { nl: "De Grote Roast", en: "Everyone gets 10 seconds to roast you in Sinterklaas-poem style. You must bow and say 'Dank u, Sint.'" },
  { nl: "De Kaaskop-Kroning", en: "Wear something yellow on your head as a cheese crown for the rest of the evening and answer only to 'Kaaskop'." },
  { nl: "De Oscar-Speech", en: "Give a 30-second tearful speech thanking Sinterklaas, your bike, and your mother." },
  { nl: "Het Fiets-Marathon", en: "Pedal in the air for 30 seconds while singing 'Zie ginds komt de stoomboot' at full volume." },
  { nl: "Het Grote Vonnis", en: "Make the winner a Sinterklaas poem on the spot. If it doesn't rhyme, the winner may demand a re-do." },
];

export const TITLES: Bi[] = [
  { nl: "Sukkel", en: "Dummy" },
  { nl: "Kaaskop", en: "Cheesehead" },
  { nl: "Pannenkoek", en: "Pancake (goof)" },
  { nl: "Kluns", en: "Klutz" },
  { nl: "Mafkees", en: "Nutcase" },
  { nl: "Dropkop", en: "Licorice-head" },
  { nl: "Lulhannes", en: "Silly Johnny" },
  { nl: "Klootviool", en: "Idiot-violin" },
  { nl: "Zeikerd", en: "Whiner" },
  { nl: "Muts", en: "Beanie (dope)" },
  { nl: "Slappeling", en: "Wimp" },
  { nl: "Domoor", en: "Dunce" },
  { nl: "Flapuit", en: "Blabbermouth" },
  { nl: "Stuntelaar", en: "Bungler" },
  { nl: "Zeurpiet", en: "Nag" },
  { nl: "Hagelslag-Hoofd", en: "Sprinkle-head" },
  { nl: "Raar Ei", en: "Weird egg" },
  { nl: "Sufferd", en: "Dimwit" },
];

export const QUIPS: Bi[] = [
  { nl: "{name}, wat een sufferd!", en: "{name}, what a dope!" },
  { nl: "{name}, je bent zo traag als de NS op een sneeuwdag.", en: "{name}, you're as slow as the railways on a snow day." },
  { nl: "Sodemieter nou toch, {name}!", en: "Oh, for crying out loud, {name}!" },
  { nl: "Jeetje mina, {name}, dat was geen Cruijff-niveau.", en: "Oh dear, {name}, that was not Cruijff level." },
  { nl: "Tjonge jonge, {name}, wat een kluns.", en: "Wow, {name}, what a klutz." },
  { nl: "Hè hè, {name} is weer de pineut!", en: "Well well, {name} is the sucker again!" },
  { nl: "Krijg de pip, {name}!", en: "Drat you, {name}!" },
  { nl: "Mallemoer, {name}, schaam je!", en: "Holy moly, {name}, shame on you!" },
  { nl: "{name}, jij bent echt een pannenkoek.", en: "{name}, you're a proper pancake (goof)." },
  { nl: "Verdorie {name}, dat doe je met opzet!", en: "Darn it {name}, you did that on purpose!" },
  { nl: "Ach {name}, doe maar gewoon, dan doe je al gek genoeg.", en: "Oh {name}, just act normal, that's crazy enough." },
  { nl: "{name} heeft geen kaas gegeten van dit spel.", en: "{name} knows nothing about this game." },
  { nl: "Hoge Heren, {name}, wat een drama!", en: "Good heavens, {name}, what a drama!" },
  { nl: "Jemig de pemig, {name}!", en: "Gosh almighty, {name}!" },
];

export const EXCLAMATIONS: string[] = [
  "Hoge Heren!",
  "Potverdorie!",
  "Jemig de pemig!",
  "Sodeju!",
  "Godsamme!",
  "Drommels!",
  "Tjongejonge!",
  "Mallemoer!",
  "Lekker puh!",
  "Hèhè!",
  "Ach joh!",
  "Nou ja!",
];

export const WISDOM: Bi[] = [
  { nl: "Elk nadeel heb z'n voordeel.", en: "Every disadvantage has its advantage. (Johan Cruijff)" },
  { nl: "Je gaat het pas zien als je het door hebt.", en: "You only see it once you get it. (Johan Cruijff)" },
  { nl: "Voetbal is simpel, maar het moeilijkste wat er is, is simpel voetballen.", en: "Football is simple, but the hardest thing is playing simple football. (Johan Cruijff)" },
  { nl: "Doe maar gewoon, dan doe je al gek genoeg.", en: "Just act normal, that's crazy enough already. (Dutch proverb)" },
  { nl: "Een gegeven paard moet je niet in de bek kijken.", en: "Don't look a gift horse in the mouth. (Dutch proverb, Sinterklaas-approved)" },
];
