// Daily Ludus management: day progression, training, rations, market economy, equipment, and politics

import { ITEMS, RATIONS, RANDOM_EVENTS, LUDUS_UPGRADES } from './data.js';
import { syncGladiatorCaps, grantXp } from './gladiator.js';
import { generateMarketRecruits } from './state.js';

export function addLudusLog(state, text, type = 'normal') {
  state.logs.unshift({ text: `[Day ${state.day}] ${text}`, type });
  if (state.logs.length > 35) {
    state.logs.pop();
  }
}

export function isTournamentDay(day) {
  return day > 0 && day % 7 === 0;
}

export function daysUntilTournament(day) {
  const remaining = 7 - (day % 7);
  return remaining === 7 ? 0 : remaining;
}

export function advanceDay(state) {
  state.day += 1;

  const kitchenLvl = state.upgrades.kitchen || 0;
  const medicusLvl = state.upgrades.medicus || 0;
  const yardLvl = state.upgrades.training_yard || 0;

  const alive = state.gladiators.filter((g) => g.isAlive);
  let totalFoodUsed = 0;
  let totalWaterUsed = 0;

  for (const g of alive) {
    const rationObj = RATIONS.find((r) => r.id === g.ration) || RATIONS[1];
    const foodNeed = Math.max(1, rationObj.food - (kitchenLvl >= 2 ? 1 : 0));
    const waterNeed = rationObj.water;

    // Daily food consumption
    if (state.food >= foodNeed) {
      state.food -= foodNeed;
      totalFoodUsed += foodNeed;
      g.hunger = Math.max(0, Math.min(100, g.hunger + rationObj.hungerDelta));
      g.morale = Math.max(0, Math.min(100, g.morale + rationObj.morale + (kitchenLvl > 0 ? 2 : 0)));
    } else {
      state.food = 0;
      g.hunger = Math.min(100, g.hunger + 24);
      g.morale = Math.max(0, g.morale - 12);
      addLudusLog(state, `${g.name} had no rations to eat and went hungry! (-12 Morale)`, 'bad');
    }

    // Daily water consumption
    if (state.water >= waterNeed) {
      state.water -= waterNeed;
      totalWaterUsed += waterNeed;
      g.thirst = Math.max(0, g.thirst - 18);
    } else {
      state.water = 0;
      g.thirst = Math.min(100, g.thirst + 26);
      g.morale = Math.max(0, g.morale - 10);
      addLudusLog(state, `${g.name} grew exhausted from dehydration! (-10 Morale)`, 'bad');
    }

    // Daily routine: rest or training drills
    const trainChance = 0.55 + yardLvl * 0.14;
    const xpGain = 22 + yardLvl * 10;

    if (g.dailyTask === 'rest') {
      const heal = 22 + medicusLvl * 12;
      g.hp = Math.min(g.maxHp, g.hp + heal);
      g.fatigue = Math.max(0, g.fatigue - 30);
      g.morale = Math.min(100, g.morale + 5);
    } else {
      g.fatigue = Math.min(100, g.fatigue + 16);
      const leveled = grantXp(g, xpGain);
      if (leveled) {
        addLudusLog(state, `🎉 ${g.name} reached Level ${g.level}! (+3 Stat Points)`, 'good');
      }

      if (Math.random() < trainChance) {
        if (g.dailyTask === 'train_str') {
          g.strength += 1;
          addLudusLog(state, `${g.name} trained with heavy wooden posts (+1 Strength).`, 'good');
        } else if (g.dailyTask === 'train_agi') {
          g.agility += 1;
          addLudusLog(state, `${g.name} cleared the agility course (+1 Agility).`, 'good');
        } else if (g.dailyTask === 'train_vit') {
          g.vitality += 1;
          addLudusLog(state, `${g.name} excelled in endurance conditioning (+1 Vitality).`, 'good');
        } else if (g.dailyTask === 'train_cha') {
          g.charisma += 1;
          g.morale = Math.min(100, g.morale + 6);
          addLudusLog(state, `${g.name} rehearsed dramatic battle cries in the mirror (+1 Charisma).`, 'funny');
        }
      }

      // High fatigue carries a risk of minor training sprains
      if (g.fatigue >= 85 && Math.random() < 0.35) {
        g.hp = Math.max(10, g.hp - 10);
        addLudusLog(state, `${g.name} sprained an ankle during drills due to exhaustion (-10 HP).`, 'bad');
      }
    }

    syncGladiatorCaps(g, false);
    g.stamina = g.maxStamina;
  }

  addLudusLog(state, `A new day begins. Consumed: ${totalFoodUsed} Food, ${totalWaterUsed} Water.`);

  // Refresh market recruits every 3 days
  if (state.day % 3 === 1) {
    state.recruits = generateMarketRecruits(state.day);
  }

  // 60% chance of a random event on non-tournament days
  if (!isTournamentDay(state.day) && Math.random() < 0.60) {
    return RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
  }
  return null;
}

export function buySupply(state, type) {
  if (type === 'food') {
    if (state.gold < 30) return { ok: false, msg: 'Not enough gold (30 🪙 required).' };
    state.gold -= 30;
    state.food += 10;
    return { ok: true, msg: '+10 Food added to Ludus stores.' };
  }
  if (type === 'water') {
    if (state.gold < 20) return { ok: false, msg: 'Not enough gold (20 🪙 required).' };
    state.gold -= 20;
    state.water += 10;
    return { ok: true, msg: '+10 Fresh Water added to Ludus stores.' };
  }
  if (type === 'medicine') {
    if (state.gold < 45) return { ok: false, msg: 'Not enough gold (45 🪙 required).' };
    state.gold -= 45;
    state.gladiators.forEach((g) => {
      if (g.isAlive) g.hp = Math.min(g.maxHp, g.hp + 20);
    });
    return { ok: true, msg: 'Healing salve applied! All living gladiators recovered +20 HP.' };
  }
  return { ok: false, msg: 'Unknown supply item.' };
}

export function buyItem(state, itemId) {
  const item = ITEMS[itemId];
  if (!item) return { ok: false, msg: 'Item not found.' };
  if (state.gold < item.price) return { ok: false, msg: `Not enough gold (${item.price} 🪙 required).` };
  state.gold -= item.price;
  state.inventory.push(itemId);
  addLudusLog(state, `Purchased ${item.name} at the market (-${item.price} 🪙).`, 'good');
  return { ok: true, msg: `${item.name} added to inventory!` };
}

export function sellInventoryItem(state, invIndex) {
  const itemId = state.inventory[invIndex];
  const item = ITEMS[itemId];
  if (!item) return { ok: false, msg: 'Item not found.' };
  const refund = Math.max(5, Math.floor(item.price * 0.55));
  state.inventory.splice(invIndex, 1);
  state.gold += refund;
  return { ok: true, msg: `Sold ${item.name} (+${refund} 🪙).` };
}

export function equipItemToGladiator(state, gladId, invIndex) {
  const glad = state.gladiators.find((g) => g.id === gladId && g.isAlive);
  const itemId = state.inventory[invIndex];
  const item = ITEMS[itemId];
  if (!glad || !item) return { ok: false, msg: 'Could not equip item.' };

  const prev = glad.equipment[item.slot];
  glad.equipment[item.slot] = itemId;
  state.inventory.splice(invIndex, 1);
  if (prev) {
    state.inventory.push(prev);
  }

  syncGladiatorCaps(glad, true);
  return { ok: true, msg: `${glad.name} equipped ${item.name}!` };
}

export function unequipSlot(state, gladId, slot) {
  const glad = state.gladiators.find((g) => g.id === gladId && g.isAlive);
  if (!glad || !glad.equipment[slot]) return { ok: false, msg: 'That equipment slot is already empty.' };
  const itemId = glad.equipment[slot];
  glad.equipment[slot] = null;
  state.inventory.push(itemId);
  syncGladiatorCaps(glad, true);
  return { ok: true, msg: `${ITEMS[itemId]?.name || 'Item'} returned to inventory.` };
}

export function recruitGladiator(state, recruitIndex) {
  const rec = state.recruits[recruitIndex];
  if (!rec) return { ok: false, msg: 'Recruit not found.' };
  if (state.gladiators.filter((g) => g.isAlive).length >= 5) {
    return { ok: false, msg: 'Ludus barracks are full (maximum 5 living gladiators).' };
  }
  if (state.gold < rec.price) return { ok: false, msg: `Not enough gold (${rec.price} 🪙 required).` };

  state.gold -= rec.price;
  state.gladiators.push(rec.gladiator);
  state.recruits.splice(recruitIndex, 1);
  addLudusLog(state, `${rec.gladiator.name} "${rec.gladiator.epithet}" joined your Ludus!`, 'good');
  return { ok: true, msg: `${rec.gladiator.name} is now fighting under your banner!` };
}

export function repairAllArmor(state) {
  let missing = 0;
  state.gladiators.forEach((g) => {
    if (g.isAlive && g.armor < g.maxArmor) {
      missing += (g.maxArmor - g.armor);
    }
  });
  if (missing === 0) return { ok: false, msg: 'All equipped armor is already in peak condition!' };

  const cost = Math.max(10, Math.ceil(missing * 0.6));
  if (state.gold < cost) return { ok: false, msg: `Repairing all armor costs ${cost} 🪙.` };

  state.gold -= cost;
  state.gladiators.forEach((g) => {
    if (g.isAlive) g.armor = g.maxArmor;
  });
  return { ok: true, msg: `All armor hammered straight and polished (-${cost} 🪙).` };
}

export function doPoliticsAction(state, action) {
  if (action === 'bribe') {
    if (state.gold < 60) return { ok: false, msg: '60 🪙 required.' };
    state.gold -= 60;
    state.magistrateFavor = Math.min(100, state.magistrateFavor + 15);
    addLudusLog(state, 'Offered a generous "donation" to the Magistrate (+15 Magistrate Favor).', 'good');
    return { ok: true, msg: 'The Magistrate smiled warmly (+15 Magistrate Favor).' };
  }
  if (action === 'banquet') {
    if (state.gold < 50) return { ok: false, msg: '50 🪙 required.' };
    state.gold -= 50;
    state.crowdFavor = Math.min(100, state.crowdFavor + 15);
    state.gladiators.forEach((g) => {
      if (g.isAlive) g.morale = Math.min(100, g.morale + 8);
    });
    addLudusLog(state, 'Distributed free bread and wine to the citizens (+15 Crowd Favor, +8 Morale).', 'good');
    return { ok: true, msg: 'The streets of Rome cheer your name!' };
  }
  if (action === 'bard') {
    if (state.gold < 40) return { ok: false, msg: '40 🪙 required.' };
    state.gold -= 40;
    state.crowdFavor = Math.min(100, state.crowdFavor + 10);
    state.gladiators.forEach((g) => {
      if (g.isAlive) g.fame += 5;
    });
    addLudusLog(state, 'A street bard sang an absurd ballad praising your gladiators (+5 Fame).', 'funny');
    return { ok: true, msg: 'The bard’s ballad is a hit across Rome (+10 Crowd Favor, +5 Fame)!' };
  }
  return { ok: false, msg: 'Unknown political action.' };
}

export function buyLudusUpgrade(state, upgradeId) {
  const def = LUDUS_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, msg: 'Facility not found.' };

  const current = state.upgrades[upgradeId] || 0;
  if (current >= def.maxLevel) return { ok: false, msg: 'This facility is already at maximum level!' };

  const cost = def.basePrice * (current + 1);
  if (state.gold < cost) return { ok: false, msg: `${cost} 🪙 required.` };

  state.gold -= cost;
  state.upgrades[upgradeId] = current + 1;
  addLudusLog(state, `Upgraded ${def.name} to Level ${current + 1}!`, 'good');
  return { ok: true, msg: `${def.name} upgraded (Lv. ${current + 1})!` };
}
