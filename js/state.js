// Central game state creation, recruit generation, and LocalStorage persistence

import { createGladiator } from './gladiator.js';

const SAVE_KEY = 'ludus_sandals_en_save_v1';

export function generateMarketRecruits(day = 1) {
  const scale = Math.floor(day / 5);
  return [0, 1, 2].map(() => {
    const gladiator = createGladiator({
      strength: 5 + scale + Math.floor(Math.random() * 4),
      agility: 4 + scale + Math.floor(Math.random() * 4),
      vitality: 5 + scale + Math.floor(Math.random() * 4),
      charisma: 4 + Math.floor(Math.random() * 5),
      equipment: {
        weapon: 'wooden_gladius',
        chest: 'linen_tunic',
        greaves: 'worn_sandals'
      }
    });
    const price = 85 + (gladiator.strength + gladiator.agility + gladiator.vitality + gladiator.charisma) * 4;
    return { gladiator, price };
  });
}

export function createInitialState() {
  const starter1 = createGladiator({
    name: 'Marcus',
    epithet: 'Garlic-Breath',
    strength: 7,
    agility: 6,
    vitality: 7,
    charisma: 6,
    equipment: {
      weapon: 'rusty_gladius',
      shield: 'pot_lid',
      helmet: null,
      chest: 'linen_tunic',
      greaves: 'worn_sandals',
      trinket: null
    }
  });

  const starter2 = createGladiator({
    name: 'Valeria',
    epithet: 'Sandal-Slinger',
    strength: 5,
    agility: 8,
    vitality: 6,
    charisma: 8,
    appearance: {
      skin: '#e8be9e',
      hair: '#6b3e26',
      beard: false
    },
    equipment: {
      weapon: 'wooden_gladius',
      shield: null,
      helmet: 'bucket_helm',
      chest: 'linen_tunic',
      greaves: 'worn_sandals',
      trinket: null
    }
  });

  return {
    day: 1,
    gold: 240,
    food: 22,
    water: 22,
    magistrateFavor: 50,
    crowdFavor: 50,
    gladiators: [starter1, starter2],
    inventory: ['garlic_necklace'],
    recruits: generateMarketRecruits(1),
    upgrades: {
      kitchen: 0,
      medicus: 0,
      training_yard: 0
    },
    tournamentsWon: 0,
    logs: [
      {
        text: 'You have opened the gates of your Ludus! Two eager gladiators await their first taste of arena glory.',
        type: 'good'
      },
      {
        text: 'Tip: A Regional Tournament is held every 7 days. Keep your roster fed, trained, and well-equipped!',
        type: 'funny'
      }
    ]
  };
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.gladiators)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}
