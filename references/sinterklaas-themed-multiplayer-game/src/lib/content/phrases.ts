// Dutch phrases for the "Zeg Wat?" bluff round, plus poem prompts, insults and exclamations.

export type Phrase = { nl: string; literal: string; meaning: string };

export const PHRASES: Phrase[] = [
  { nl: "Met Sint-Juttemis", literal: "On Saint Juttemis (a saint who does not exist)", meaning: "Never, when pigs fly" },
  { nl: "De zak krijgen", literal: "To get the sack", meaning: "To get fired or dumped" },
  { nl: "Zo gek als een deur", literal: "As crazy as a door", meaning: "Completely bonkers" },
  { nl: "Dat is andere koek", literal: "That is different cake", meaning: "That is a different matter altogether" },
  { nl: "Appeltje eitje", literal: "Little apple, little egg", meaning: "Piece of cake, very easy" },
  { nl: "Het zal me worst wezen", literal: "It will be sausage to me", meaning: "I could not care less" },
  { nl: "De kat uit de boom kijken", literal: "To watch the cat out of the tree", meaning: "To wait and see before acting" },
  { nl: "Er zit een luchtje aan", literal: "There is a little smell attached", meaning: "Something is fishy" },
  { nl: "Ik zie de bui al hangen", literal: "I already see the shower hanging", meaning: "I can see trouble coming" },
  { nl: "Boter aan de galg smeren", literal: "To butter the gallows", meaning: "To waste effort on a lost cause" },
  { nl: "Als de kat van huis is, dansen de muizen op tafel", literal: "When the cat is away the mice dance on the table", meaning: "When the boss is gone, everyone goes wild" },
  { nl: "Doe maar gewoon, dan doe je al gek genoeg", literal: "Just act normal, that is crazy enough", meaning: "Do not stand out, the national motto of modesty" },
  { nl: "Hoge bomen vangen veel wind", literal: "Tall trees catch a lot of wind", meaning: "Successful people attract lots of criticism" },
  { nl: "Een slag om de arm houden", literal: "To keep a blow around the arm", meaning: "To keep your options open, to stay vague" },
  { nl: "Met de deur in huis vallen", literal: "To fall into the house with the door", meaning: "To blurt something out without warning" },
  { nl: "Over de rooie gaan", literal: "To go over the red", meaning: "To lose it, to burn out" },
  { nl: "Uit je dak gaan", literal: "To go out of your roof", meaning: "To go wild at a party" },
  { nl: "Ik kan de boom in", literal: "I can go into the tree", meaning: "Get lost, go jump in a lake" },
  { nl: "Alle gekheid op een stokje", literal: "All silliness on a little stick", meaning: "Joking aside" },
  { nl: "Geen hout van kunnen maken", literal: "Cannot make wood out of it", meaning: "Cannot make sense of it" },
];

export const POEM_PROMPTS: string[] = [
  "Write a 2-line roast poem about {target}. Rhyme if you dare.",
  "Write a 2-line Sinterklaas gedicht about {target} losing their bike (again).",
  "Write a 2-line poem about what {target} would do on a stolen canal boat.",
  "Write a 2-line poem about {target}'s worst habit. Be kind. Be lying.",
  "Write a 2-line poem about {target} meeting Sint at the intocht.",
  "Write a 2-line poem about {target} getting thrown in the zak to Spain.",
  "Write a 2-line poem about {target} at an Amsterdam borrel at 3 AM.",
  "Write a 2-line poem about {target} trying to eat a herring the proper way.",
];

export type Insult = { nl: string; en: string };

export const INSULTS_FAMILY: Insult[] = [
  { nl: "Sukkel", en: "Sucker / dummy" },
  { nl: "Mafkees", en: "Nutcase" },
  { nl: "Koekwaus", en: "Silly goose (cookie-whatever)" },
  { nl: "Flapdrol", en: "Ninny" },
  { nl: "Lummel", en: "Oaf" },
  { nl: "Kneus", en: "Wimp (literally: bruise)" },
  { nl: "Slappeling", en: "Weakling" },
  { nl: "Sufferd", en: "Dolt" },
  { nl: "Eikel", en: "Jerk (literally: acorn)" },
  { nl: "Hufter", en: "Lout" },
  { nl: "Domkop", en: "Dumb-head" },
  { nl: "Kluns", en: "Klutz" },
  { nl: "Pannenkoek", en: "Pancake (a dope)" },
  { nl: "Zeikerd", en: "Whiner" },
  { nl: "Stuk chagrijn", en: "Piece of grump" },
  { nl: "Lamlendig stuk drop", en: "Pathetic lump of liquorice" },
  { nl: "Bietenbrij-brein", en: "Beet-mash brain" },
  { nl: "Slome duikelaar", en: "Slow tumbler" },
  { nl: "Smeerlap", en: "Dirty rascal" },
  { nl: "Stoute schoen", en: "Naughty shoe" },
];

export const INSULTS_SPICY: Insult[] = [
  { nl: "Klootzak", en: "Scoundrel (literally: ball-sack)" },
  { nl: "Lul", en: "Dork (very rude, said with love)" },
  { nl: "Etterbak", en: "Nasty piece of work" },
  { nl: "Stuk verdriet", en: "Piece of misery" },
  { nl: "Krent", en: "Cheapskate (literally: currant)" },
  { nl: "Rotzak", en: "Rotten sack" },
  { nl: "Tyfuslijer", en: "Typhus sufferer (old-school Dutch curse)" },
  { nl: "Klojo", en: "Loser" },
  { nl: "Gladjakker", en: "Slimy smoothie" },
  { nl: "Zak met stront", en: "Bag of... you know" },
];

export const CURSES_SPICY: Insult[] = [
  { nl: "Godverdomme!", en: "Goddammit!" },
  { nl: "Tering!", en: "Bloody hell! (from tuberculosis)" },
  { nl: "Krijg de tyfus!", en: "Catch typhus! (a classic)" },
  { nl: "Flikker op!", en: "Piss off!" },
  { nl: "Lazer op!", en: "Get lost!" },
  { nl: "Barst!", en: "Burst! / Drop dead!" },
  { nl: "Verdomme!", en: "Damn it!" },
  { nl: "Kutweer!", en: "Crappy weather!" },
  { nl: "Hou je kop!", en: "Shut it!" },
  { nl: "Rot toch op!", en: "Just rot off!" },
];

export const EXCLAMATIONS_FAMILY: Insult[] = [
  { nl: "Jeetje!", en: "Gee!" },
  { nl: "Potverdorie!", en: "Well, I'll be darned!" },
  { nl: "Nou nou!", en: "Well well!" },
  { nl: "Hè bah!", en: "Yuck!" },
  { nl: "Jakkes!", en: "Ew!" },
  { nl: "Ach, joh!", en: "Aw, come on!" },
  { nl: "Allemachtig!", en: "Almighty!" },
  { nl: "Lieve help!", en: "Dear heavens!" },
  { nl: "Gossie!", en: "Gosh!" },
  { nl: "Sapperdeflap!", en: "Goodness gracious!" },
  { nl: "Doe normaal!", en: "Act normal!" },
  { nl: "Lekker puh!", en: "Take that!" },
  { nl: "Gezellig!", en: "Cosy!" },
  { nl: "Houdoe!", en: "Bye!" },
  { nl: "Hoera!", en: "Hooray!" },
];

export type Dare = { nl: string; en: string };

export const DARES: Dare[] = [
  { nl: "Zeg 'Gezellig!' met een zwaar Brabants accent.", en: "Say 'Gezellig!' in a heavy Brabant accent." },
  { nl: "Doe 10 seconden Wim Hof-ademhaling.", en: "Do 10 seconds of Wim Hof breathing." },
  { nl: "Bel als een fietsbel: kring kring!", en: "Ring like a bike bell: kring kring!" },
  { nl: "Zing 'Zie ginds komt de stoomboot' als opera.", en: "Sing 'Zie ginds komt de stoomboot' as an opera." },
  { nl: "Doe ter plekke de Cruijff-draai.", en: "Do the Cruijff turn on the spot." },
  { nl: "Eet je volgende hapje als een haring: hoofd achterover.", en: "Eat your next bite like a herring: head back." },
  { nl: "Noem drie Nederlandse kazen, of neem een slok water.", en: "Name three Dutch cheeses, or take a sip of water." },
  { nl: "Praat een minuut als een Amsterdammer: 'Ouwe, wat een gekke boel!'", en: "Talk like an Amsterdammer for a minute." },
  { nl: "Zeg alles de volgende ronde met 'Nou ja, doe maar gewoon' erachter.", en: "End every sentence next round with 'Nou ja, doe maar gewoon'." },
  { nl: "Roep driemaal 'Oranje boven!' en zwaai met een sok.", en: "Shout 'Oranje boven!' three times while waving a sock." },
  { nl: "Beschrijf je dag als een Sinterklaasjournaal-verslaggever.", en: "Describe your day like a Sinterklaasjournaal reporter." },
  { nl: "Geef iedereen een compliment in het Nederlands, of in gebarentaal.", en: "Give everyone a compliment in Dutch, or in mime." },
];
