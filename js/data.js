// Static game catalogs: names, equipment, schedules, arena challengers, random events, and facility upgrades

export const FIRST_NAMES = [
  'Marcus', 'Brutus', 'Gaius', 'Cassius', 'Titus', 'Lucius',
  'Valeria', 'Flavia', 'Decimus', 'Maximus', 'Nero', 'Sextus'
];

export const EPITHETS = [
  'Garlic-Breath', 'Sandal-Slinger', 'Cheese-Cleaver', 'Cauldron-Tipper',
  'Low-Budget', 'Squeaky-Sandal', 'Stale-Bread', 'Lucky-Bucket',
  'Mustachioed Tempest', 'Sleepwalker', 'Fancy-Shield', 'Olive-Pit'
];

export const SKIN_TONES = ['#f0c8a0', '#dfa67b', '#c68655', '#8d5524', '#e8be9e'];
export const HAIR_COLORS = ['#2b1e16', '#6b3e26', '#c9973e', '#8e2d22', '#525252'];

export const ITEMS = {
  // Weapons
  wooden_gladius: {
    id: 'wooden_gladius',
    name: 'Wooden Gladius',
    slot: 'weapon',
    price: 25,
    damage: 7,
    range: 2,
    staminaCost: 0,
    style: 'sword',
    desc: 'A practice sword. Still stings if it leaves a splinter.'
  },
  rusty_gladius: {
    id: 'rusty_gladius',
    name: 'Rusty Gladius',
    slot: 'weapon',
    price: 70,
    damage: 13,
    range: 2,
    staminaCost: 1,
    style: 'sword',
    desc: 'Weathered iron that gets the job done. Tetanus included free of charge.'
  },
  iron_trident: {
    id: 'iron_trident',
    name: 'Iron Trident',
    slot: 'weapon',
    price: 135,
    damage: 17,
    range: 3,
    staminaCost: 2,
    agility: 1,
    style: 'trident',
    desc: 'Extended reach! Keeps eager opponents poked from a safe distance.'
  },
  barbarian_axe: {
    id: 'barbarian_axe',
    name: 'Heavy Battle Axe',
    slot: 'weapon',
    price: 175,
    damage: 24,
    range: 2,
    staminaCost: 4,
    strength: 2,
    style: 'axe',
    desc: 'Pops armor open like a tin can, though swinging it is exhausting.'
  },
  legendary_drumstick: {
    id: 'legendary_drumstick',
    name: 'Giant Turkey Leg',
    slot: 'weapon',
    price: 110,
    damage: 14,
    range: 2,
    charisma: 3,
    style: 'club',
    desc: 'Utterly ridiculous, and the Roman crowd adores every swing! (+3 CHA)'
  },
  imperial_spatha: {
    id: 'imperial_spatha',
    name: 'Imperial Spatha',
    slot: 'weapon',
    price: 260,
    damage: 29,
    range: 2,
    agility: 2,
    charisma: 1,
    style: 'sword',
    desc: 'Favored by grand champions. Its mirror polish blinds rivals.'
  },

  // Shields
  pot_lid: {
    id: 'pot_lid',
    name: 'Copper Pot Lid',
    slot: 'shield',
    price: 30,
    armor: 8,
    charisma: 1,
    desc: 'Stolen straight from the kitchen. Makes a hilarious clang on impact.'
  },
  wood_scutum: {
    id: 'wood_scutum',
    name: 'Wooden Scutum',
    slot: 'shield',
    price: 85,
    armor: 18,
    desc: 'Standard Roman infantry shield built from layered timber.'
  },
  iron_parma: {
    id: 'iron_parma',
    name: 'Iron Parma Shield',
    slot: 'shield',
    price: 155,
    armor: 28,
    agility: 1,
    desc: 'A balanced, iron-rimmed round shield built for agile arena dueling.'
  },

  // Helmets
  bucket_helm: {
    id: 'bucket_helm',
    name: 'Perforated Bucket Helm',
    slot: 'helmet',
    price: 35,
    armor: 9,
    charisma: 1,
    desc: 'Zero peripheral vision, maximum comedic presence.'
  },
  bronze_galea: {
    id: 'bronze_galea',
    name: 'Bronze Galea',
    slot: 'helmet',
    price: 95,
    armor: 18,
    desc: 'Classic gladiator helm with sturdy bronze cheek guards.'
  },
  plumed_murmillo: {
    id: 'plumed_murmillo',
    name: 'Plumed Murmillo Helm',
    slot: 'helmet',
    price: 180,
    armor: 28,
    charisma: 2,
    desc: 'Topped with a bold crimson horsehair crest that thrills the stands.'
  },

  // Chest Armor
  linen_tunic: {
    id: 'linen_tunic',
    name: 'Linen Tunic',
    slot: 'chest',
    price: 20,
    armor: 5,
    desc: 'Barely stops a stiff breeze, let alone steel.'
  },
  leather_cuirass: {
    id: 'leather_cuirass',
    name: 'Hardened Leather Cuirass',
    slot: 'chest',
    price: 90,
    armor: 20,
    vitality: 1,
    desc: 'Supple, dependable boiled-leather protection.'
  },
  lorica_segmentata: {
    id: 'lorica_segmentata',
    name: 'Lorica Segmentata',
    slot: 'chest',
    price: 210,
    armor: 38,
    strength: 1,
    desc: 'Banded legionary steel. Heavy on the shoulders, solid as stone.'
  },

  // Leg Armor
  worn_sandals: {
    id: 'worn_sandals',
    name: 'Worn Leather Sandals',
    slot: 'greaves',
    price: 15,
    armor: 3,
    agility: 1,
    desc: 'Humble footwear carrying the true spirit of arena legends.'
  },
  bronze_greaves: {
    id: 'bronze_greaves',
    name: 'Bronze Greaves',
    slot: 'greaves',
    price: 80,
    armor: 14,
    desc: 'Guards shins and knees against low slashes and dirty kicks.'
  },

  // Absurd Trinkets
  garlic_necklace: {
    id: 'garlic_necklace',
    name: 'Garlic Clove Necklace',
    slot: 'trinket',
    price: 65,
    charisma: 2,
    vitality: 1,
    desc: 'Waters your rival’s eyes from three paces and sharpens every taunt.'
  },
  senator_wig: {
    id: 'senator_wig',
    name: 'Senator’s Powdered Wig',
    slot: 'trinket',
    price: 120,
    charisma: 4,
    desc: 'Billowing curls of pure patrician majesty on the bloody sands.'
  },
  chili_jar: {
    id: 'chili_jar',
    name: 'Jar of Fiery Peppers',
    slot: 'trinket',
    price: 95,
    strength: 2,
    agility: 2,
    desc: 'One spoonful before the gates open unleashes volcanic fury!'
  }
};

export const SLOT_LABELS = {
  weapon: 'Weapon',
  shield: 'Shield',
  helmet: 'Helmet',
  chest: 'Chest',
  greaves: 'Greaves',
  trinket: 'Trinket'
};

export const DAILY_TASKS = [
  { id: 'train_str', label: '🏋️ Strength Drills (+STR, +Fatigue)' },
  { id: 'train_agi', label: '⚡ Agility Course (+AGI, +Fatigue)' },
  { id: 'train_vit', label: '❤️ Endurance Conditioning (+VIT, +Fatigue)' },
  { id: 'train_cha', label: '🎭 Showmanship & Taunts (+CHA, +Morale)' },
  { id: 'rest', label: '🛌 Rest & Medicus (+HP, -Fatigue)' }
];

export const RATIONS = [
  { id: 'scarce', label: 'Meager (1 Food, 1 Water)', food: 1, water: 1, morale: -4, hungerDelta: 12 },
  { id: 'normal', label: 'Standard (2 Food, 2 Water)', food: 2, water: 2, morale: 2, hungerDelta: -12 },
  { id: 'feast', label: 'Feast (4 Food, 3 Water)', food: 4, water: 3, morale: 10, hungerDelta: -30 }
];

export const COMBAT_STANCES = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'aggressive', label: 'Aggressive' },
  { id: 'defensive', label: 'Defensive' },
  { id: 'showman', label: 'Showman' }
];

export const TAUNTS = [
  'My grandmother swings a gladius harder!',
  'You stepped into the arena in THOSE sandals?!',
  'The crowd is yawning—put on a real show!',
  'Is that a blade or a butter knife?!',
  'I ate raw garlic—step closer if you dare!',
  'The senator’s housecat looks fiercer than you!',
  'Tie your sandals first, then try fighting me!',
  'Citizens of Rome, behold this lost tourist!',
  'Nice pot-lid shield—where is the stew?!',
  'You have to catch me before you can hit me!'
];

export const ENEMY_TEMPLATES = [
  {
    id: 'lazy_baker',
    name: 'Flavio the Baker',
    epithet: 'The Stale Loaf',
    level: 1,
    rewardGold: 65,
    rewardFame: 10,
    stats: { strength: 5, agility: 4, vitality: 6, charisma: 4 },
    equipment: { weapon: 'wooden_gladius', shield: 'pot_lid', chest: 'linen_tunic', greaves: 'worn_sandals' },
    desc: 'Thick arms from kneading dough all night, though he only learned swordplay yesterday.'
  },
  {
    id: 'tax_collector',
    name: 'Collector Cassius',
    epithet: 'The Angry Bailiff',
    level: 2,
    rewardGold: 95,
    rewardFame: 15,
    stats: { strength: 6, agility: 6, vitality: 7, charisma: 7 },
    equipment: { weapon: 'rusty_gladius', shield: 'pot_lid', helmet: 'bucket_helm', chest: 'linen_tunic' },
    desc: 'Personally hunts down tax debtors across the arena floor.'
  },
  {
    id: 'garlic_pirate',
    name: 'Corsair Decimus',
    epithet: 'The Garlic King',
    level: 3,
    rewardGold: 135,
    rewardFame: 22,
    stats: { strength: 8, agility: 8, vitality: 8, charisma: 8 },
    equipment: {
      weapon: 'iron_trident',
      shield: 'wood_scutum',
      helmet: 'bronze_galea',
      chest: 'leather_cuirass',
      trinket: 'garlic_necklace'
    },
    desc: 'Controls distance effortlessly with a long trident and weaponized breath.'
  },
  {
    id: 'iron_jaw',
    name: 'Iron-Jaw Maximus',
    epithet: 'Regional Champion',
    level: 4,
    rewardGold: 220,
    rewardFame: 45,
    isBoss: true,
    stats: { strength: 11, agility: 7, vitality: 12, charisma: 9 },
    equipment: {
      weapon: 'barbarian_axe',
      shield: 'iron_parma',
      helmet: 'plumed_murmillo',
      chest: 'lorica_segmentata',
      greaves: 'bronze_greaves'
    },
    desc: 'Reigning Regional Tournament Champion! Clad in heavy plate with a merciless axe.'
  },
  {
    id: 'emperor_cousin',
    name: 'Prince Nero Jr.',
    epithet: 'The Golden-Sandaled',
    level: 6,
    rewardGold: 360,
    rewardFame: 80,
    isBoss: true,
    stats: { strength: 13, agility: 11, vitality: 14, charisma: 14 },
    equipment: {
      weapon: 'imperial_spatha',
      shield: 'iron_parma',
      helmet: 'plumed_murmillo',
      chest: 'lorica_segmentata',
      greaves: 'bronze_greaves',
      trinket: 'senator_wig'
    },
    desc: 'Imperial Grand Finalist. Knock his powdered wig crooked and he flies into a frenzy.'
  }
];

export const RANDOM_EVENTS = [
  {
    id: 'wine_barrel',
    title: '🍷 Wine Cask in the Courtyard',
    text: 'A tipsy senator’s cousin accidentally rolled a massive barrel of fine Falernian wine right up to your ludus gate. Your gladiators cannot take their eyes off it.',
    choices: [
      {
        label: 'Share it with the roster (Let them feast!)',
        desc: 'All living gladiators +15 Morale, +10 Fatigue, +5 Crowd Favor',
        effect: (state) => {
          state.gladiators.forEach((g) => {
            if (g.isAlive) {
              g.morale = Math.min(100, g.morale + 15);
              g.fatigue = Math.min(100, g.fatigue + 10);
            }
          });
          state.crowdFavor = Math.min(100, state.crowdFavor + 5);
          return 'Songs echoed all night! Morale soared, though heads are throbbing at dawn.';
        }
      },
      {
        label: 'Send it as a gift to the Magistrate',
        desc: '+14 Magistrate Favor, roster -5 Morale',
        effect: (state) => {
          state.magistrateFavor = Math.min(100, state.magistrateFavor + 14);
          state.gladiators.forEach((g) => {
            if (g.isAlive) g.morale = Math.max(0, g.morale - 5);
          });
          return 'The Magistrate praised your generosity while your fighters grumbled behind your back.';
        }
      },
      {
        label: 'Sell the cask at the market',
        desc: '+55 Gold',
        effect: (state) => {
          state.gold += 55;
          return 'You flipped the vintage barrel for a tidy profit (+55 Gold).';
        }
      }
    ]
  },
  {
    id: 'tax_visit',
    title: '🏛️ The Magistrate’s Tax Clerk',
    text: 'A stiff-necked clerk arrives at your door demanding 45 Gold for the newly invented "Arena Sand Sweeping Levy."',
    choices: [
      {
        label: 'Pay with a polite smile (45 Gold)',
        desc: '-45 Gold, +10 Magistrate Favor',
        effect: (state) => {
          state.gold = Math.max(0, state.gold - 45);
          state.magistrateFavor = Math.min(100, state.magistrateFavor + 10);
          return 'The clerk departed pleased, noting your ludus in the Magistrate’s good ledger.';
        }
      },
      {
        label: 'Haggle and offer rations instead',
        desc: '-6 Food, +4 Magistrate Favor',
        effect: (state) => {
          state.food = Math.max(0, state.food - 6);
          state.magistrateFavor = Math.min(100, state.magistrateFavor + 4);
          return 'A basket of sausages and warm bread convinced the clerk to look the other way.';
        }
      },
      {
        label: 'Chase him off the doorstep!',
        desc: '-12 Magistrate Favor, +8 Crowd Favor',
        effect: (state) => {
          state.magistrateFavor = Math.max(0, state.magistrateFavor - 12);
          state.crowdFavor = Math.min(100, state.crowdFavor + 8);
          return 'Onlookers in the street cheered wildly, though the Magistrate will remember the snub!';
        }
      }
    ]
  },
  {
    id: 'missing_sandal',
    title: '🩴 Crisis of the Missing Left Sandal',
    text: 'Your fiercest gladiator cannot find a left sandal anywhere and swears rival spies sabotaged the barracks!',
    choices: [
      {
        label: 'Buy a fresh pair to calm everyone down (20 Gold)',
        desc: '-20 Gold, +10 Morale, +1 Agility (first living gladiator)',
        effect: (state) => {
          state.gold = Math.max(0, state.gold - 20);
          const g = state.gladiators.find((x) => x.isAlive);
          if (g) {
            g.morale = Math.min(100, g.morale + 10);
            g.agility += 1;
          }
          return 'Freshly strapped leather sandals put a spring in their footwork (+1 Agility)!';
        }
      },
      {
        label: 'Order barefoot drills on hot sand',
        desc: '+1 Vitality, -8 Morale (first living gladiator)',
        effect: (state) => {
          const g = state.gladiators.find((x) => x.isAlive);
          if (g) {
            g.vitality += 1;
            g.morale = Math.max(0, g.morale - 8);
          }
          return 'Marching across scorching sand toughened their soles and grit (+1 Vitality).';
        }
      }
    ]
  },
  {
    id: 'wandering_merchant',
    title: '🐪 The Mysterious Peddler',
    text: 'A suspiciously fast-talking merchant offers a bottle of "Legendary Titan Elixir" (which smells suspiciously like garlic-infused olive oil).',
    choices: [
      {
        label: 'Buy it for 35 Gold and test it on a fighter',
        desc: '-35 Gold, grants +1 Strength and +1 Charisma to a random living gladiator',
        effect: (state) => {
          if (state.gold < 35) {
            return 'You lacked the 35 Gold, so the peddler shrugged and vanished down the alley.';
          }
          state.gold -= 35;
          const alive = state.gladiators.filter((x) => x.isAlive);
          if (alive.length) {
            const g = alive[Math.floor(Math.random() * alive.length)];
            g.strength += 1;
            g.charisma += 1;
            return `${g.name} downed the elixir in one gulp! Eyes watered, gaining +1 Strength and +1 Charisma.`;
          }
          return 'The peddler pocketed the coins and hurried off.';
        }
      },
      {
        label: 'Politely decline',
        desc: 'No effect',
        effect: () => 'The peddler muttered "Your loss, lanista!" and wandered down the road.'
      }
    ]
  },
  {
    id: 'crowd_gossip',
    title: '🎭 Tavern Tall Tales',
    text: 'An absurd rumor is sweeping Rome’s taverns: locals claim your gladiators wrestle lions bare-handed with wooden spoons!',
    choices: [
      {
        label: 'Fuel the legend (Tip the bards 25 Gold)',
        desc: '-25 Gold, +14 Crowd Favor',
        effect: (state) => {
          state.gold = Math.max(0, state.gold - 25);
          state.crowdFavor = Math.min(100, state.crowdFavor + 14);
          return 'Every tavern in Rome is chanting your ludus’s name (+14 Crowd Favor)!';
        }
      },
      {
        label: 'Stay modest and stick to business',
        desc: '+5 Magistrate Favor, +4 Crowd Favor',
        effect: (state) => {
          state.magistrateFavor = Math.min(100, state.magistrateFavor + 5);
          state.crowdFavor = Math.min(100, state.crowdFavor + 4);
          return 'Your composed professionalism earned quiet respect from nobles and citizens alike.';
        }
      }
    ]
  }
];

export const LUDUS_UPGRADES = [
  {
    id: 'kitchen',
    name: 'Stone Oven & Kitchen',
    maxLevel: 3,
    basePrice: 110,
    desc: 'Reduces daily food consumption at higher levels and grants a daily morale bonus.'
  },
  {
    id: 'medicus',
    name: 'Infirmary (Medicus)',
    maxLevel: 3,
    basePrice: 130,
    desc: 'Resting gladiators recover extra HP each day under skilled medical care.'
  },
  {
    id: 'training_yard',
    name: 'Advanced Training Yard',
    maxLevel: 3,
    basePrice: 150,
    desc: 'Increases daily XP gains and the chance to earn permanent stat boosts during drills.'
  }
];
