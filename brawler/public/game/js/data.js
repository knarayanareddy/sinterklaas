/* Pakjesavond Pandemonium - game data (phrases, classes, powers, cards, maps, quests, arena) */
(function () {
  const PG = (window.PG = window.PG || {});
  PG.VIEW_W = 960;
  PG.VIEW_H = 540;
  PG.GROUND = 440;
  PG.VERSION = 1;

  // ---------- helpers ----------
  PG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  PG.rand = (a, b) => a + Math.random() * (b - a);
  PG.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  PG.hash = function (a, b, c) {
    let h = (a | 0) ^ Math.imul((b | 0) + 0x9e3779b9, 0x85ebca6b) ^ Math.imul((c | 0) + 0x7f4a7c15, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return (h ^ (h >>> 15)) >>> 0;
  };
  PG.mulberry = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  PG.xpNeed = (lvl) => 25 + lvl * 25;
  PG.MAX_LEVEL = 15;

  // ---------- Dutch phrases: [dutch, english, spicy?] ----------
  // spicy = 1 -> only in "Amsterdams" (spicy) mode. {name} is replaced for roasts.
  PG.PHRASES = {
    hurt: [
      ["Au, mijn kont!", "Ouch, my butt!"],
      ["Jeetje mina!", "Goodness gracious!"],
      ["Nou breekt mijn klomp!", "Well, break my clog!"],
      ["Verdorie!", "Darn it!"],
      ["Allemachtig, dat deed pijn!", "Almighty, that hurt!"],
      ["Tering, dat deed pijn!", "Damn, that hurt!", 1],
      ["Godverdomme!", "Goddammit!", 1],
      ["Kut!", "Crap!", 1],
      ["Klote!", "Sucks!", 1],
    ],
    kill: [
      ["Lekker bezig!", "Nicely done!"],
      ["Gezellig!", "How cozy!"],
      ["Weg ermee!", "Away with it!"],
      ["Dat is andere koek!", "That's a different cookie!"],
      ["Flikker op, kutfiets!", "Get lost, crappy bike!", 1],
      ["Smeerlap, dat heb je gehad!", "Scoundrel, you had it coming!", 1],
    ],
    plons: [
      ["Plons! De gracht in!", "Splash! Into the canal!"],
      ["Hup, een duik in de gracht!", "Hup, a dip in the canal!"],
      ["Natte voeten, sukkel.", "Wet feet, dummy."],
      ["Gadverdamme, dat is koud!", "Yuck, that's cold!"],
      ["Godverdomme, ik ben nat!", "Goddammit, I'm wet!", 1],
    ],
    levelup: [
      ["Ik word er helemaal blij van!", "It makes me totally happy!"],
      ["Niet geschoten is altijd mis!", "You miss every shot you don't take!"],
      ["Wie zoet is krijgt lekkers!", "Whoever is sweet gets treats!"],
      ["Tjonge jonge, wat ben ik sterk!", "Wow, look how strong I am!"],
    ],
    cast_pepernoten: [
      ["Pepernoten!", "Spiced cookies!"],
      ["Strooi maar raak!", "Scatter 'em!"],
      ["Eet pepernoten, lul!", "Eat pepernoten, dummy!", 1],
    ],
    cast_bel: [
      ["Opzij, opzij!", "Out of the way!"],
      ["Ring ring!", "Ring ring!"],
      ["Aan de kant, toerist!", "Move aside, tourist!"],
      ["Rot op de fietspad!", "Get off the bike path!", 1],
    ],
    cast_wafel: [
      ["Lekker, een stroopwafel!", "Yum, a stroopwafel!"],
      ["Even bijtanken!", "Quick refuel!"],
    ],
    cast_klomp: [
      ["Nou breekt mijn klomp!", "Well, break my clog!"],
      ["Klompenstamp!", "Clog stomp!"],
      ["Stamp de pest eruit!", "Stomp the pest out!"],
    ],
    cast_haring: [
      ["Haring happen!", "Herring hit!"],
      ["Rauwe haring, stinkerd!", "Raw herring, stinker!"],
      ["Ruik die haring, klootzak!", "Smell that herring, jerk!", 1],
    ],
    cast_ult: [
      ["Dit is voor Sinterklaas!", "This one's for Sinterklaas!"],
      ["Doe maar gewoon, dan doe je al gek genoeg!", "Act normal, that's already crazy enough!"],
      ["Krijg de pip, allemaal!", "Get lost, all of you!", 1],
    ],
    taunt_kutfiets: [
      ["Ring ring, opzij, sukkel!", "Ring ring, move it, dummy!"],
      ["Ik rij je plat!", "I'll ride you flat!"],
      ["Wat een lul op twee benen!", "What a dork on two legs!", 1],
      ["Ik ben geen kutfiets, ik ben een racemonster!", "I'm no crappy bike, I'm a race monster!", 1],
    ],
    taunt_pest: [
      ["Pepernoot, pepernoot, jij bent dood!", "Pepernoot, pepernoot, you're dead!"],
      ["Ik ben knapperig én gemeen!", "I'm crunchy and mean!"],
      ["Eet mij, als je durft!", "Eat me, if you dare!"],
    ],
    taunt_meeuw: [
      ["Mijn patatje!", "My fries!"],
      ["Kiek-kiek-kiek! Geef die frietjes!", "Squawk! Hand over the fries!"],
      ["Ik poep op je hoofd, eikel!", "I poop on your head, dork!", 1],
    ],
    taunt_toerist: [
      ["Waar is het Heineken museum?", "Where is the Heineken museum?"],
      ["Mag ik een selfie, alsjeblieft?", "May I get a selfie, please?"],
      ["Is dit de Anne Frank-koffieshop?", "Is this the... coffee shop?"],
      ["Sorry, ik sta even in de weg.", "Sorry, I'm in the way."],
    ],
    taunt_meeuwenkoning: [
      ["IK BEN DE KONING VAN DE GRACHT!", "I AM THE KING OF THE CANAL!"],
      ["Jullie frietjes zijn van mij, sukkels!", "Your fries are mine, you dummies!"],
      ["Krijg de tering, nietige mens!", "Get the plague, puny human!", 1],
      ["Kiek-kiek-kiek! Ik kap je in stukken!", "Squawk! I'll chop you up!"],
    ],
    taunt_frits: [
      ["Mijn fiets, mijn regels, mijn pakjes!", "My bike, my rules, my presents!"],
      ["Wie zoet is krijgt lekkers, ik krijg alles!", "Sweet kids get treats, I get everything!"],
      ["Hou je bek en geef die fiets!", "Shut your trap and give me that bike!", 1],
      ["Je kunt me nooit pakken, klootzak!", "You'll never catch me, jerk!", 1],
      ["Ik heb je fiets al gejat!", "I already nicked your bike!"],
    ],
    sint: [
      ["Zo, zo, zo, wat hebben we daar?", "Well well well, what do we have here?"],
      ["Wie zoet is krijgt lekkers, wie stout is de roe.", "Whoever is sweet gets treats, whoever is naughty gets the rod."],
      ["Mijn paard Amerigo heeft honger.", "My horse Amerigo is hungry."],
      ["Pieten, pak aan!", "Helpers, take this!"],
      ["Zet je schoen en wees lief!", "Put out your shoe and be nice!"],
    ],
    oma: [
      ["Neem een stroopwafel, schat.", "Take a stroopwafel, dear."],
      ["Vroeger was alles beter, behalve de fietsen.", "Everything was better back then, except the bikes."],
      ["Hou je haaks, jongen!", "Stay strong, kid!"],
      ["Gezellig dat je er bent!", "So cozy that you're here!"],
    ],
    henk: [
      ["Haring, haring, vers van de gracht!", "Herring, herring, fresh from the canal!"],
      ["Een haring in je hand is er geen in de gracht!", "A herring in the hand is none in the canal!"],
      ["Met uitjes of zonder, gast?", "With onions or without, dude?"],
      ["Die meeuwen zijn kutbeesten, hoor.", "Those gulls are rotten beasts, you know.", 1],
    ],
    piet: [
      ["Kom maar op met die pakjes!", "Bring on those presents!"],
      ["Pepernoten, pepernoten, nog een zak vol!", "Pepernoten, a whole bag more!"],
      ["Niet zeuren, gewoon doen!", "Don't whine, just do it!"],
    ],
    gift: [
      ["Een pakje!", "A present!"],
      ["Mooi zo!", "Nice!"],
      ["Lekker puh!", "Lekker, huh!"],
      ["Pakjesavond!", "Present night!"],
    ],
    gold: [
      ["Hoera, een gouden pakje!", "Hooray, a golden present!"],
      ["Jackpot, joh!", "Jackpot, mate!"],
      ["Gouden pakje, ja!", "Golden present, yes!"],
    ],
    card_got: [
      ["Strafkaart! Daar gaan we!", "Punishment card! Here we go!"],
      ["Oei oei oei, dit wordt gemeen.", "Oh dear, this is gonna get mean."],
      ["Wie zoet is... ik ben stout!", "Whoever is sweet... I'm naughty!"],
    ],
    ko: [
      ["Ik ben KO, godverdomme!", "I'm KO'd, goddammit!", 1],
      ["Ik zie sterretjes, jeetje!", "I see little stars, jeez!"],
      ["Dat was een tegenvaller.", "That was a setback."],
    ],
    win: [
      ["Ik ben de koning van de pakjes!", "I'm the king of the presents!"],
      ["Neem een pepernoot, verliezers!", "Have a pepernoot, losers!"],
      ["Zo gek als een deur, maar ik win!", "Crazy as a door, but I win!"],
    ],
    lose: [
      ["Volgende keer beter, sukkel.", "Better luck next time, dummy."],
      ["Ach joh, het is maar een spelletje.", "Oh come on, it's just a game."],
      ["Dat zal mij een worst wezen!", "I couldn't care less!"],
    ],
    ready: [
      ["Op uw plaatsen, klaar... pakken maar!", "On your marks, ready... grab 'em!"],
    ],
    // reactions when a punishment card hits you
    card_slip: [
      ["Oei, het is spekglad!", "Whoa, it's slippery as lard!"],
      ["Gladde Gracht! Ik schaats!", "Slippery Canal! I'm skating!"],
    ],
    card_reverse: [
      ["Wat? Mijn fiets rijdt achteruit!", "What? My bike rides backwards!"],
      ["Links is rechts, dat kan toch niet?", "Left is right, that can't be?"],
    ],
    card_soot: [
      ["Roet in het eten, gadverdamme!", "Soot in the food, yuck!"],
      ["Ik zie niks, die schoorsteen!", "I can't see, that chimney!"],
    ],
    card_roast: [
      ["Hou je kop, ik ben gevoelig!", "Shut it, I'm sensitive!"],
    ],
    card_poop: [
      ["Gadverdamme, paardenpoep!", "Yuck, horse poop!"],
      ["Amerigo, niet op mijn schoen!", "Amerigo, not on my shoe!"],
    ],
    card_bomb: [
      ["Tik tik tik! Geef door!", "Tick tick tick! Pass it on!"],
      ["Een pakketbom, schiet op!", "A parcel bomb, hurry!"],
    ],
    card_steal: [
      ["Mijn pakjes! Zakkenroller!", "My presents! Pickpocket!"],
      ["Hé, dat is mijn zak!", "Hey, that's my bag!"],
    ],
    card_rod: [
      ["Aah, de roe! Ik was toch lief?", "Aah, the rod! But I was good?"],
      ["Wie stout is krijgt de roe, hè.", "Naughty kids get the rod, huh."],
    ],
    // roasts are spoken by TTS to the victim: {name}
    roast: [
      ["{name}, je fietst als een toerist op de rand van de gracht.", "{name}, you cycle like a tourist on the edge of the canal."],
      ["{name}, je hebt minder richtingsgevoel dan een toerist in de Jordaan.", "{name}, you have less sense of direction than a tourist in the Jordaan."],
      ["{name}, zelfs mijn fietsslot heeft meer ruggengraat.", "{name}, even my bike lock has more backbone."],
      ["{name}, je bent zo traag dat de pakjesboot jou inhaalt.", "{name}, you're so slow the gift boat overtakes you."],
      ["{name}, je speelt als een haring zonder kop.", "{name}, you play like a herring without a head."],
      ["{name}, zelfs de meeuwen lachen je uit.", "{name}, even the seagulls are laughing at you."],
      ["{name}, je bent dommer dan een pepernoot zonder kruiden.", "{name}, you're dumber than a pepernoot without spice."],
      ["{name}, wie zoet is krijgt lekkers. En jij? Jij krijgt de roe.", "{name}, sweet kids get treats. And you? You get the rod."],
      ["{name}, ga maar lekker zwemmen in de gracht, sukkel.", "{name}, go have a nice swim in the canal, dummy."],
      ["{name}, jij hebt de stroopwafel niet uitgevonden, hè?", "{name}, you didn't invent the stroopwafel, did you?"],
      ["{name}, wat een lul ben jij vandaag.", "{name}, what a doofus you are today.", 1],
      ["{name}, je bent een klootzak met een heel slechte timing.", "{name}, you're a jerk with really bad timing.", 1],
      ["{name}, je hebt het talent van een kutfiets: veel lawaai, geen vooruitgang.", "{name}, you have the talent of a crappy bike: lots of noise, no progress.", 1],
      ["{name}, krijg de tering met je gepruts.", "{name}, get lost with your fumbling.", 1],
      ["{name}, flikker op met die pakjes, hufter.", "{name}, beat it with those presents, jerk.", 1],
    ],
    // short insults sent along when you hit a rival
    tease: [
      ["Pech gehad, hè!", "Tough luck, huh!"],
      ["Gezellig, hè?", "Cozy, isn't it?"],
      ["Doe maar normaal, joh!", "Just act normal, mate!"],
      ["Ach, wat sneu.", "Aw, how sad."],
      ["Sukkel!", "Dummy!"],
      ["Eikel!", "Dork!", 1],
      ["Val dood, hufter!", "Drop dead, jerk!", 1],
    ],
    countdown: [["Drie, twee, één, GO!", "Three, two, one, GO!"]],
    story_end: [
      ["Hoera! Sinterklaas is gered!", "Hooray! Sinterklaas is saved!"],
    ],
  };

  // ---------- voices (speechSynthesis params) ----------
  PG.VOICES = {
    sint: { pitch: 0.45, rate: 0.85 },
    piet: { pitch: 1.6, rate: 1.15 },
    oma: { pitch: 1.25, rate: 0.9 },
    henk: { pitch: 0.75, rate: 1.0 },
    hero: { pitch: 1.0, rate: 1.05 },
    kutfiets: { pitch: 0.6, rate: 1.2 },
    pest: { pitch: 1.9, rate: 1.3 },
    meeuw: { pitch: 1.8, rate: 1.35 },
    toerist: { pitch: 0.9, rate: 0.85 },
    meeuwenkoning: { pitch: 0.3, rate: 0.8 },
    frits: { pitch: 0.55, rate: 1.0 },
    roast: { pitch: 0.7, rate: 1.0 },
    rival: { pitch: 1.3, rate: 1.1 },
    narrator: { pitch: 1.0, rate: 1.0 },
  };

  // ---------- classes ----------
  PG.CLASSES = {
    fietsenmaker: {
      id: "fietsenmaker", name: "Fietsenmaker", en: "Bike Mechanic",
      blurb: "Sturdy bruiser with a giant wrench. Ultimate: Kutfiets Charge, a runaway bike.",
      color: "#ee7a2c", accent: "#ffd23f", hat: "helm",
      hp: 150, mp: 50, atk: 14, spd: 215, hpG: 14, mpG: 5, atkG: 2,
      basic: "melee", reach: 66, basicCd: 0.38,
      ult: { nl: "Kutfiets Charge", en: "A runaway bike plows through everything" },
    },
    tovenaar: {
      id: "tovenaar", name: "Stroopwafel Tovenaar", en: "Stroopwafel Wizard",
      blurb: "Glass cannon who throws sticky waffle discs. Ultimate: Mijterstraal beam.",
      color: "#8b5cf6", accent: "#f2b84b", hat: "wizard",
      hp: 100, mp: 90, atk: 11, spd: 205, hpG: 9, mpG: 9, atkG: 2,
      basic: "ranged", reach: 0, basicCd: 0.45,
      ult: { nl: "Mijterstraal", en: "A holy beam of bishop-power" },
    },
    haring: {
      id: "haring", name: "Haringhooligan", en: "Herring Hooligan",
      blurb: "Fast, cheeky street fighter with a herring. Ultimate: Haringregen.",
      color: "#2fa4c9", accent: "#ffffff", hat: "cap",
      hp: 120, mp: 65, atk: 12, spd: 245, hpG: 11, mpG: 6, atkG: 2,
      basic: "melee", reach: 52, basicCd: 0.27,
      ult: { nl: "Haringregen", en: "It's raining herring, hallelujah" },
    },
  };

  // ---------- powers ----------
  PG.POWERS = [
    { id: "pepernoten", key: "1", nl: "Pepernoot Storm", en: "Fan of spicy cookies", mp: 12, cd: 1.1, unlock: 1, color: "#b5651d" },
    { id: "bel", key: "2", nl: "Fietsbel Dash", en: "Dash + invulnerable for a blink", mp: 8, cd: 2.2, unlock: 1, color: "#ffd23f" },
    { id: "wafel", key: "3", nl: "Stroopwafel Heal", en: "Heal 35% of your health", mp: 22, cd: 7, unlock: 2, color: "#e9a23b" },
    { id: "klomp", key: "4", nl: "Klompenstamp", en: "Shockwave that stuns everyone near", mp: 18, cd: 5, unlock: 3, color: "#c98a3b" },
    { id: "haring", key: "5", nl: "Haringhaak", en: "Stinky herring: slows + poisons", mp: 14, cd: 3.5, unlock: 4, color: "#7fc4d8" },
    { id: "ult", key: "6", nl: "Ultimate", en: "Class ultimate", mp: 50, cd: 25, unlock: 5, color: "#ff3b5c" },
  ];

  // ---------- punishment cards ----------
  PG.CARDS = {
    slip: { id: "slip", nl: "Gladde Gracht", en: "Target slides like on ice (6s)", icon: "🧊", color: "#6ec6ff", dur: 6 },
    reverse: { id: "reverse", nl: "Omgekeerde Fiets", en: "Left is right! Controls reversed (5s)", icon: "🔄", color: "#ff9bd2", dur: 5 },
    soot: { id: "soot", nl: "Roet in het Eten", en: "Soot cloud blinds the target (6s)", icon: "🌫️", color: "#8d8d99", dur: 6 },
    roast: { id: "roast", nl: "De Grote Roast", en: "A spoken Dutch insult + stun", icon: "🗣️", color: "#ff7a3d", dur: 1.2 },
    poop: { id: "poop", nl: "Paardenpoep", en: "Amerigo's gift: slow + stinky (5s)", icon: "💩", color: "#9a6b3c", dur: 5 },
    bomb: { id: "bomb", nl: "Pakketbom", en: "Hot parcel! Touch someone to pass it on", icon: "📦", color: "#ff3b5c", dur: 5 },
    steal: { id: "steal", nl: "Zakkenroller", en: "Steal 2 gifts from the target", icon: "🧤", color: "#c47bff", dur: 0 },
    rod: { id: "rod", nl: "De Roe", en: "Whack! Damage + knockback", icon: "🌿", color: "#7ac943", dur: 0 },
  };
  PG.CARD_IDS = Object.keys(PG.CARDS);

  // ---------- enemies ----------
  PG.ENEMIES = {
    kutfiets: { name: "Kutfiets", hp: 34, dmg: 12, xp: 12, gold: 3, w: 62, h: 38, speed: 85, charge: 270 },
    pest: { name: "Pepernoot Pest", hp: 20, dmg: 8, xp: 7, gold: 2, w: 30, h: 30, speed: 70 },
    meeuw: { name: "Amsterdamse Meeuw", hp: 16, dmg: 7, xp: 9, gold: 2, w: 40, h: 26, speed: 120, fly: true },
    toerist: { name: "Verdwaalde Toerist", hp: 72, dmg: 10, xp: 16, gold: 5, w: 36, h: 58, speed: 45 },
    meeuwenkoning: { name: "De Meeuwenkoning", hp: 420, dmg: 16, xp: 160, gold: 60, w: 120, h: 96, speed: 140, boss: true, fly: true },
    frits: { name: "Fietsendief Frits", hp: 760, dmg: 18, xp: 300, gold: 120, w: 130, h: 98, speed: 160, boss: true },
  };

  // ---------- items / shop ----------
  PG.ITEMS = {
    stroopwafel: { id: "stroopwafel", name: "Stroopwafel", desc: "Restore 60 HP (Z)", price: 8, kind: "potion" },
    chocomel: { id: "chocomel", name: "Chocomel", desc: "Restore 45 MP (X)", price: 8, kind: "potion" },
    pepernoten: { id: "pepernoten", name: "Zak Pepernoten", desc: "+30% damage for 60s (V)", price: 22, kind: "potion" },
  };
  PG.GEAR = [
    { id: "bel", name: "Fietsbel Deluxe", desc: "+4 attack", price: 55, stat: { atk: 4 } },
    { id: "klompen", name: "Klompen van Staal", desc: "+25 max HP", price: 60, stat: { hp: 25 } },
    { id: "sjaal", name: "Warme Sjaal", desc: "+20 max MP", price: 50, stat: { mp: 20 } },
    { id: "rolschaatsen", name: "Rolschaatsen", desc: "+25 move speed", price: 70, stat: { spd: 25 } },
    { id: "mijter", name: "Sint-Mijter Replica", desc: "+7 attack, +15 HP", price: 140, stat: { atk: 7, hp: 15 } },
  ];

  // ---------- NPCs ----------
  PG.NPCS = {
    sint: { id: "sint", name: "Sinterklaas", voice: "sint", look: "sint" },
    piet: { id: "piet", name: "Pepijn de Piet", voice: "piet", look: "piet", shop: true },
    oma: { id: "oma", name: "Oma Truus", voice: "oma", look: "oma" },
    henk: { id: "henk", name: "Henk van de Haring", voice: "henk", look: "henk" },
  };

  // ---------- quests (linear chain) ----------
  // goal types: talk(target npc), kill(target enemy), item(target item id), boss(target boss id)
  PG.QUESTS = [
    {
      id: "q1", name: "De Zak is Weg!", giver: "sint",
      desc: "Sinterklaas' sack of presents was nicked! Go ask Pepijn the Piet for supplies.",
      goal: { type: "talk", target: "piet", n: 1 }, reward: { xp: 40, gold: 15 },
      start: [
        ["sint", "Mijn goede vriend! Fietsendief Frits heeft mijn zak met pakjes gejat!", "My good friend! Bike thief Frits has nicked my sack of presents!"],
        ["sint", "Ga naar Pepijn de Piet, hij heeft spullen voor je. Gezellig, hè?", "Go to Pepijn the Piet, he has supplies for you. Cozy, huh?"],
        ["hero", "Komt goed, Sint. Ik regel het!", "Leave it to me, Sint. I'll handle it!"],
      ],
      done: [
        ["sint", "Zo, zo, zo! Piet heeft je geholpen. Nu moet je kutfietsen verslaan in de grachten!", "Well well! Piet helped you. Now go smash some rogue bikes in the canals!"],
      ],
    },
    {
      id: "q2", name: "Kutfiets Kwaad", giver: "piet",
      desc: "Rogue bikes terrorize the Grachtengordel. Smash 5 Kutfietsen.",
      goal: { type: "kill", target: "kutfiets", n: 5 }, reward: { xp: 90, gold: 30, card: true },
      start: [
        ["piet", "Hihihi! De fietsen zijn gek geworden. Ze rijden iedereen plat!", "Hehehe! The bikes have gone mad. They're running everybody over!"],
        ["piet", "Sloop er vijf in de Grachtengordel. Niet zeuren, gewoon doen!", "Smash five in the Grachtengordel. Don't whine, just do it!"],
      ],
      done: [
        ["piet", "Lekker bezig! Hier, een strafkaart en wat stuivers.", "Nicely done! Here, a punishment card and some coins."],
      ],
    },
    {
      id: "q3", name: "Oma's Wafelijzers", giver: "oma",
      desc: "Gulls stole Oma Truus' waffle irons. Find 3 in the Grachtengordel.",
      goal: { type: "item", target: "wafelijzer", n: 3 }, reward: { xp: 110, gold: 40 },
      start: [
        ["oma", "Ach, jongen. De meeuwen hebben mijn wafelijzers gejat!", "Oh, dear. The gulls have nicked my waffle irons!"],
        ["oma", "Zonder wafelijzer geen stroopwafel. Vind er drie, dan krijg je lekkers.", "No waffle iron, no stroopwafel. Find three and you get a treat."],
      ],
      done: [
        ["oma", "Mijn wafelijzers! Gezellig! Hier, neem wat van Oma.", "My waffle irons! How cozy! Here, take something from Oma."],
      ],
    },
    {
      id: "q4", name: "Verdwaalde Toeristen", giver: "henk",
      desc: "Tourists block Henk's herring stall at Albert Cuyp. Shoo away 4 Toeristen.",
      goal: { type: "kill", target: "toerist", n: 4 }, reward: { xp: 140, gold: 50, card: true },
      start: [
        ["henk", "Ey gast! Al die toeristen staan voor mijn kraam te selfieën!", "Hey dude! All those tourists are taking selfies in front of my stall!"],
        ["henk", "Jaag er vier weg. Die kutbeesten kopen toch alleen maar een magneetje.", "Chase four away. They only buy a fridge magnet anyway."],
      ],
      done: [
        ["henk", "Top, joh! Hier is wat voor je, met uitjes en al!", "Top, mate! Here's something for you, onions and all!"],
      ],
    },
    {
      id: "q5", name: "De Meeuwenkoning", giver: "henk",
      desc: "Defeat the Meeuwenkoning at the far end of the market.",
      goal: { type: "boss", target: "meeuwenkoning", n: 1 }, reward: { xp: 200, gold: 80 },
      start: [
        ["henk", "De Meeuwenkoning heeft mijn patatje en Sint's boot geblokkeerd!", "The Gull King took my fries and blocked Sint's boat!"],
        ["henk", "Hij zit achterin de markt. Hou je haaks, jongen!", "He's at the back of the market. Stay strong, kid!"],
      ],
      done: [
        ["henk", "Dat is andere koek! De boot kan weer varen.", "Now that's different cookies! The boat can sail again."],
      ],
    },
    {
      id: "q6", name: "Fietsendief Frits", giver: null,
      desc: "Face Fietsendief Frits on the Pakjesboot and rescue the sack!",
      goal: { type: "boss", target: "frits", n: 1 }, reward: { xp: 400, gold: 200 },
      start: [], done: [],
    },
  ];

  // ---------- maps ----------
  // ground: solid segments [x0,x1] at y=GROUND, plats: one-way [x,y,w,kind]
  PG.MAPS = {
    station: {
      id: "station", name: "Amsterdam Centraal Kade", w: 2400, theme: "station", music: "hub", safe: true,
      ground: [[0, 2400]],
      plats: [[260, 365, 130, "awning"], [560, 360, 150, "cart"], [880, 370, 120, "awning"], [1250, 350, 160, "awning"], [1300, 265, 100, "awning"], [1700, 365, 140, "awning"], [2000, 350, 150, "awning"]],
      npcs: [{ id: "sint", x: 470 }, { id: "piet", x: 800 }, { id: "oma", x: 1150 }],
      enemies: [{ t: "pest", x: 1750 }, { t: "pest", x: 1950 }, { t: "pest", x: 2150 }],
      coins: [[325, 335], [635, 330], [940, 340], [1330, 320], [1350, 235], [1770, 335], [2075, 320]],
      portals: [{ x: 2340, to: "canal", tx: 120, label: "Grachtengordel →" }],
      start: 160,
    },
    canal: {
      id: "canal", name: "De Grachtengordel", w: 3600, theme: "canal", music: "battle",
      ground: [[0, 880], [1010, 1650], [1790, 2420], [2560, 3600]],
      plats: [[860, 340, 180, "bridge"], [1620, 340, 200, "bridge"], [2400, 340, 180, "bridge"], [300, 360, 140, "awning"], [560, 300, 110, "awning"], [1200, 360, 150, "awning"], [1420, 290, 120, "awning"], [1900, 360, 140, "awning"], [2100, 285, 110, "awning"], [2750, 355, 150, "awning"], [3000, 285, 130, "awning"], [3250, 360, 140, "awning"]],
      npcs: [],
      enemies: [
        { t: "kutfiets", x: 420 }, { t: "kutfiets", x: 700 }, { t: "kutfiets", x: 1250 }, { t: "kutfiets", x: 1950 }, { t: "kutfiets", x: 2650 }, { t: "kutfiets", x: 3100 },
        { t: "pest", x: 1300 }, { t: "pest", x: 2000 }, { t: "pest", x: 2900 },
        { t: "meeuw", x: 600 }, { t: "meeuw", x: 1500 }, { t: "meeuw", x: 2300 }, { t: "meeuw", x: 3200 },
      ],
      coins: [[370, 330], [610, 270], [950, 310], [1260, 330], [1480, 260], [1700, 310], [1960, 330], [2150, 255], [2470, 310], [2820, 325], [3060, 255], [3310, 330]],
      items: [{ t: "wafelijzer", x: 1480, y: 262, quest: "q3" }, { t: "wafelijzer", x: 2160, y: 257, quest: "q3" }, { t: "wafelijzer", x: 3060, y: 257, quest: "q3" }],
      portals: [{ x: 40, to: "station", tx: 2250, label: "← Centraal" }, { x: 3540, to: "market", tx: 150, label: "Albert Cuyp →" }],
      start: 120,
    },
    market: {
      id: "market", name: "Albert Cuypmarkt", w: 3800, theme: "market", music: "battle",
      ground: [[0, 1500], [1630, 3800]],
      plats: [[250, 360, 160, "awning"], [520, 300, 120, "awning"], [820, 365, 150, "awning"], [1100, 350, 140, "awning"], [1130, 265, 90, "awning"], [1450, 340, 200, "bridge"], [1800, 360, 140, "awning"], [2100, 350, 160, "awning"], [2150, 270, 100, "awning"], [2450, 365, 150, "awning"], [2750, 350, 140, "awning"], [3100, 350, 130, "awning"], [3500, 350, 130, "awning"], [3300, 270, 120, "awning"]],
      npcs: [{ id: "henk", x: 220 }],
      enemies: [
        { t: "toerist", x: 700 }, { t: "toerist", x: 1000 }, { t: "toerist", x: 1900 }, { t: "toerist", x: 2300 },
        { t: "kutfiets", x: 450 }, { t: "kutfiets", x: 1300 }, { t: "kutfiets", x: 2000 }, { t: "kutfiets", x: 2600 },
        { t: "meeuw", x: 600 }, { t: "meeuw", x: 1200 }, { t: "meeuw", x: 2200 }, { t: "meeuw", x: 2800 },
      ],
      coins: [[320, 330], [580, 270], [890, 335], [1160, 320], [1170, 235], [1550, 310], [1860, 330], [2180, 320], [2210, 240], [2520, 335], [2820, 320], [3160, 320], [3360, 240], [3560, 320]],
      boss: { id: "meeuwenkoning", x: 3450, trigX: 3000, wallX: 2960, quest: "q5" },
      portals: [{ x: 40, to: "canal", tx: 3400, label: "← Grachtengordel" }, { x: 3740, to: "boat", tx: 120, label: "Pakjesboot →", req: "meeuwenkoningDead" }],
      start: 150,
    },
    boat: {
      id: "boat", name: "De Pakjesboot", w: 2000, theme: "boat", music: "boss",
      ground: [[0, 2000]],
      plats: [[300, 350, 150, "wood"], [600, 300, 120, "wood"], [900, 360, 140, "wood"], [1250, 330, 130, "wood"], [1600, 350, 140, "wood"]],
      npcs: [],
      enemies: [],
      coins: [[370, 320], [650, 270], [960, 330], [1310, 300], [1670, 320]],
      boss: { id: "frits", x: 1450, trigX: 650, wallX: 560, quest: "q6" },
      portals: [{ x: 40, to: "market", tx: 3600, label: "← Markt" }],
      start: 120,
    },
  };

  // ---------- multiplayer arena: De Pakjesjacht ----------
  (function () {
    const plats = [
      // tier 1
      [120, 355, 140, "awning"], [420, 350, 110, "awning"], [720, 355, 150, "awning"], [1000, 350, 130, "awning"], [1300, 355, 150, "awning"], [1700, 355, 140, "awning"], [2000, 350, 130, "awning"],
      // tier 2
      [260, 270, 120, "awning"], [560, 265, 110, "awning"], [860, 270, 140, "awning"], [1150, 265, 120, "awning"], [1450, 270, 120, "awning"], [1850, 270, 140, "awning"],
      // tier 3
      [420, 185, 130, "bridge"], [1000, 180, 170, "bridge"], [1620, 185, 130, "bridge"],
      // boats in the canal gaps
      [575, 428, 60, "boat"], [1575, 428, 60, "boat"],
    ];
    const giftSlots = [];
    plats.forEach((p) => { if (p[3] !== "boat" && p[1] > 190 && !(p[0] === 860 && p[1] === 270)) giftSlots.push([p[0] + p[2] / 2, p[1] - 24]); });
    giftSlots.push([300, 416], [1100, 416], [1900, 416], [2150, 416]);
    PG.ARENA = {
      id: "arena", name: "De Pakjesjacht", w: 2200, theme: "canal", music: "party", safe: false,
      ground: [[0, 520], [680, 1520], [1680, 2200]],
      plats,
      giftSlots,
      cardSlots: [[485, 161], [1085, 156], [1685, 161], [930, 246]],
      spawns: [[100, 420], [400, 420], [800, 420], [1100, 420], [1800, 420], [2080, 420]],
      bikes: [
        { a: 20, b: 500, spd: 210, ph: 0 }, { a: 700, b: 1500, spd: 260, ph: 300 },
        { a: 1700, b: 2180, spd: 230, ph: 100 }, { a: 900, b: 1300, spd: 170, ph: 60 },
      ],
      giftCycle: 10000, cardCycle: 14000,
      start: 100,
    };
    PG.bikePos = function (b, tMs) {
      const L = b.b - b.a;
      const s = (((tMs / 1000) * b.spd + b.ph) % (2 * L) + 2 * L) % (2 * L);
      return s < L ? { x: b.a + s, dir: 1 } : { x: b.a + 2 * L - s, dir: -1 };
    };
  })();

  // ---------- map lookup ----------
  PG.getMap = (id) => (id === "arena" ? PG.ARENA : PG.MAPS[id]);

  // ---------- difficulty ----------
  PG.DIFFS = {
    gezellig: { name: "Gezellig", hpMul: 0.75, dmgMul: 0.7, en: "Cozy" },
    normaal: { name: "Normaal", hpMul: 1, dmgMul: 1, en: "Normal" },
    pittig: { name: "Pittig", hpMul: 1.35, dmgMul: 1.4, en: "Spicy-hard" },
  };
})();
