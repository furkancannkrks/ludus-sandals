// Gladiator data model, derived combat statistics, and leveling mechanics

import { FIRST_NAMES, EPITHETS, SKIN_TONES, HAIR_COLORS, ITEMS } from './data.js';

let uidCounter = 1;

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function createGladiator(overrides = {}) {
  const id = overrides.id || `glad_${Date.now()}_${uidCounter++}`;
  const strength = overrides.strength ?? (5 + Math.floor(Math.random() * 4));
  const agility = overrides.agility ?? (4 + Math.floor(Math.random() * 4));
  const vitality = overrides.vitality ?? (5 + Math.floor(Math.random() * 4));
  const charisma = overrides.charisma ?? (4 + Math.floor(Math.random() * 4));

  const glad = {
    id,
    name: overrides.name || pick(FIRST_NAMES),
    epithet: overrides.epithet || pick(EPITHETS),
    level: overrides.level || 1,
    xp: overrides.xp || 0,
    unspentPoints: overrides.unspentPoints || 0,
    fame: overrides.fame || 0,

    appearance: overrides.appearance || {
      skin: pick(SKIN_TONES),
      hair: pick(HAIR_COLORS),
      beard: Math.random() > 0.45
    },

    // Core attributes
    strength,
    agility,
    vitality,
    charisma,

    // Ludus condition meters (0-100)
    morale: overrides.morale ?? 75,
    hunger: overrides.hunger ?? 15,
    thirst: overrides.thirst ?? 15,
    fatigue: overrides.fatigue ?? 10,

    // Equipped items by slot
    equipment: {
      weapon: 'wooden_gladius',
      shield: null,
      helmet: null,
      chest: 'linen_tunic',
      greaves: 'worn_sandals',
      trinket: null,
      ...(overrides.equipment || {})
    },

    // Daily ludus routine and AI combat preference
    dailyTask: overrides.dailyTask || 'train_str',
    ration: overrides.ration || 'normal',
    combatStance: overrides.combatStance || 'balanced',

    // Arena career record
    isAlive: overrides.isAlive !== undefined ? overrides.isAlive : true,
    wins: overrides.wins || 0,
    kills: overrides.kills || 0,

    // Combat resources (populated from derived stats below)
    hp: 0,
    maxHp: 0,
    stamina: 0,
    maxStamina: 0,
    armor: 0,
    maxArmor: 0
  };

  const derived = computeDerivedStats(glad);
  glad.maxHp = derived.maxHp;
  glad.hp = overrides.hp ?? derived.maxHp;
  glad.maxStamina = derived.maxStamina;
  glad.stamina = overrides.stamina ?? derived.maxStamina;
  glad.maxArmor = derived.maxArmor;
  glad.armor = overrides.armor ?? derived.maxArmor;

  return glad;
}

export function computeDerivedStats(glad) {
  let bonusStr = 0;
  let bonusAgi = 0;
  let bonusVit = 0;
  let bonusCha = 0;
  let weaponDmg = 5;
  let weaponRange = 2;
  let weaponStam = 0;
  let totalArmor = 0;

  for (const slot of Object.keys(glad.equipment || {})) {
    const itemId = glad.equipment[slot];
    if (!itemId || !ITEMS[itemId]) continue;
    const item = ITEMS[itemId];
    if (item.strength) bonusStr += item.strength;
    if (item.agility) bonusAgi += item.agility;
    if (item.vitality) bonusVit += item.vitality;
    if (item.charisma) bonusCha += item.charisma;
    if (item.armor) totalArmor += item.armor;
    if (slot === 'weapon') {
      weaponDmg = item.damage || 6;
      weaponRange = item.range || 2;
      weaponStam = item.staminaCost || 0;
    }
  }

  // Condition modifiers from hunger, thirst, and morale
  const hungerPenalty = glad.hunger > 65 ? 0.82 : (glad.hunger > 40 ? 0.92 : 1);
  const thirstPenalty = glad.thirst > 65 ? 0.80 : (glad.thirst > 40 ? 0.92 : 1);
  const moraleMult = glad.morale >= 80 ? 1.08 : (glad.morale <= 25 ? 0.88 : 1);

  const effStr = Math.max(1, Math.round((glad.strength + bonusStr) * hungerPenalty * moraleMult));
  const effAgi = Math.max(1, Math.round((glad.agility + bonusAgi) * thirstPenalty));
  const effVit = Math.max(1, glad.vitality + bonusVit);
  const effCha = Math.max(1, glad.charisma + bonusCha);

  const maxHp = 45 + effVit * 10 + (glad.level - 1) * 8;
  const maxStamina = Math.max(30, Math.round((50 + effVit * 4 + effAgi * 3) * thirstPenalty));
  const maxArmor = totalArmor;

  const baseDamage = Math.round(weaponDmg + effStr * 1.45);
  const dodgeChance = Math.min(0.40, 0.05 + effAgi * 0.018);
  const critChance = Math.min(0.45, 0.06 + effAgi * 0.015 + (glad.morale >= 80 ? 0.05 : 0));

  return {
    effStr,
    effAgi,
    effVit,
    effCha,
    maxHp,
    maxStamina,
    maxArmor,
    baseDamage,
    weaponRange,
    weaponStam,
    dodgeChance,
    critChance
  };
}

export function syncGladiatorCaps(glad, healArmor = false) {
  const derived = computeDerivedStats(glad);
  glad.maxHp = derived.maxHp;
  glad.hp = Math.min(glad.hp, glad.maxHp);
  glad.maxStamina = derived.maxStamina;
  glad.stamina = Math.min(glad.stamina, glad.maxStamina);
  glad.maxArmor = derived.maxArmor;
  if (healArmor) {
    glad.armor = glad.maxArmor;
  } else {
    glad.armor = Math.min(glad.armor, glad.maxArmor);
  }
  return derived;
}

export function xpForNextLevel(level) {
  return level * 100;
}

export function grantXp(glad, amount) {
  if (!glad.isAlive) return false;
  glad.xp += amount;
  let leveledUp = false;
  while (glad.xp >= xpForNextLevel(glad.level)) {
    glad.xp -= xpForNextLevel(glad.level);
    glad.level += 1;
    glad.unspentPoints += 3;
    syncGladiatorCaps(glad, false);
    glad.hp = Math.min(glad.maxHp, glad.hp + 15);
    leveledUp = true;
  }
  return leveledUp;
}

export function spendStatPoint(glad, statKey) {
  if (glad.unspentPoints <= 0) return false;
  if (!['strength', 'agility', 'vitality', 'charisma'].includes(statKey)) return false;
  glad[statKey] += 1;
  glad.unspentPoints -= 1;
  syncGladiatorCaps(glad, false);
  if (statKey === 'vitality') {
    glad.hp = Math.min(glad.maxHp, glad.hp + 10);
  }
  return true;
}

export function createEnemyFromTemplate(template, dayScale = 0) {
  const bonus = Math.floor(dayScale / 6);
  const enemy = createGladiator({
    id: `enemy_${template.id}_${Date.now()}`,
    name: template.name,
    epithet: template.epithet,
    level: template.level + bonus,
    strength: template.stats.strength + bonus,
    agility: template.stats.agility + Math.floor(bonus / 2),
    vitality: template.stats.vitality + bonus,
    charisma: template.stats.charisma,
    equipment: { ...template.equipment },
    morale: 75,
    hunger: 10,
    thirst: 10
  });
  syncGladiatorCaps(enemy, true);
  enemy.hp = enemy.maxHp;
  enemy.stamina = enemy.maxStamina;
  return enemy;
}
