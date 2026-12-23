// DOM rendering helpers for Ludus views, 3D combat HUD, modals, and toast notifications

import {
  ITEMS,
  SLOT_LABELS,
  DAILY_TASKS,
  RATIONS,
  COMBAT_STANCES,
  ENEMY_TEMPLATES,
  LUDUS_UPGRADES
} from './data.js';
import { computeDerivedStats, xpForNextLevel } from './gladiator.js';
import { isTournamentDay, daysUntilTournament } from './ludus.js';

export function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3000);
}

export function openModal(title, bodyHtml, footerButtons = [], allowClose = true) {
  const backdrop = document.getElementById('modal-backdrop');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const footerEl = document.getElementById('modal-footer');
  const closeBtn = document.getElementById('modal-close-btn');

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  footerEl.innerHTML = '';

  closeBtn.style.display = allowClose ? 'inline-flex' : 'none';

  footerButtons.forEach((btn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = btn.className || 'secondary-btn';
    b.textContent = btn.label;
    b.addEventListener('click', () => {
      if (btn.onClick) btn.onClick();
    });
    footerEl.appendChild(b);
  });

  backdrop.classList.remove('hidden');
}

export function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

export function renderHud(state) {
  const daysLeft = daysUntilTournament(state.day);
  const tourneyTxt = isTournamentDay(state.day)
    ? '🏆 TOURNAMENT DAY!'
    : `${daysLeft} ${daysLeft === 1 ? 'Day' : 'Days'} to Tournament`;

  document.getElementById('hud-day-info').textContent = `Day ${state.day} • ${tourneyTxt}`;
  document.getElementById('res-gold').textContent = state.gold;
  document.getElementById('res-food').textContent = state.food;
  document.getElementById('res-water').textContent = state.water;
  document.getElementById('res-magistrate').textContent = state.magistrateFavor;
  document.getElementById('res-crowd').textContent = state.crowdFavor;

  const banner = document.getElementById('tournament-banner');
  if (isTournamentDay(state.day)) {
    banner.classList.remove('hidden');
    banner.innerHTML = '<span>🏆 REGIONAL TOURNAMENT DAY! Challenge a tournament champion in the Arena tab to claim grand prizes!</span>';
  } else {
    banner.classList.add('hidden');
  }
}

export function renderRoster(state) {
  const grid = document.getElementById('roster-grid');
  grid.innerHTML = '';

  state.gladiators.forEach((g) => {
    const d = computeDerivedStats(g);
    const card = document.createElement('div');
    card.className = `glad-card${g.isAlive ? '' : ' dead'}`;

    const taskOptions = DAILY_TASKS.map((t) =>
      `<option value="${t.id}" ${g.dailyTask === t.id ? 'selected' : ''}>${t.label}</option>`
    ).join('');

    const rationOptions = RATIONS.map((r) =>
      `<option value="${r.id}" ${g.ration === r.id ? 'selected' : ''}>${r.label}</option>`
    ).join('');

    const stanceOptions = COMBAT_STANCES.map((s) =>
      `<option value="${s.id}" ${g.combatStance === s.id ? 'selected' : ''}>${s.label}</option>`
    ).join('');

    const weaponName = ITEMS[g.equipment.weapon]?.name || 'Bare Fists';
    const armorPct = g.maxArmor > 0 ? Math.round((g.armor / g.maxArmor) * 100) : 0;
    const hpPct = Math.round((g.hp / Math.max(1, g.maxHp)) * 100);
    const winLabel = g.wins === 1 ? 'Win' : 'Wins';

    card.innerHTML = `
      <div class="glad-head">
        <div>
          <div class="glad-name">${g.name} ${g.isAlive ? '' : '💀'}</div>
          <div class="glad-epithet">"${g.epithet}" • Lv.${g.level} (${g.xp}/${xpForNextLevel(g.level)} XP)</div>
        </div>
        <span class="badge ${g.unspentPoints > 0 ? 'success' : ''}">
          ${g.unspentPoints > 0 ? `+${g.unspentPoints} Pts!` : `🏆 ${g.wins} ${winLabel}`}
        </span>
      </div>

      <div class="stat-chips">
        <div class="stat-chip"><span>STR</span><strong>${d.effStr}</strong></div>
        <div class="stat-chip"><span>AGI</span><strong>${d.effAgi}</strong></div>
        <div class="stat-chip"><span>VIT</span><strong>${d.effVit}</strong></div>
        <div class="stat-chip"><span>CHA</span><strong>${d.effCha}</strong></div>
      </div>

      <div class="bar-group">
        <div class="bar-row"><span>HP</span><div class="bar-track"><div class="bar-fill hp" style="width:${hpPct}%"></div></div><span>${g.hp}/${g.maxHp}</span></div>
        <div class="bar-row"><span>Armor</span><div class="bar-track"><div class="bar-fill armor" style="width:${armorPct}%"></div></div><span>${g.armor}/${g.maxArmor}</span></div>
        <div class="bar-row"><span>Morale</span><div class="bar-track"><div class="bar-fill morale" style="width:${g.morale}%"></div></div><span>${g.morale}%</span></div>
        <div class="bar-row"><span>Hunger</span><div class="bar-track"><div class="bar-fill hunger" style="width:${g.hunger}%"></div></div><span>${g.hunger}%</span></div>
      </div>

      <div class="muted">🗡️ ${weaponName} • ⭐ Fame: ${g.fame} • 💧 Thirst: ${g.thirst}% • 😓 Fatigue: ${g.fatigue}%</div>

      ${g.isAlive ? `
      <div class="glad-controls">
        <div class="control-field">
          <label>Daily Routine</label>
          <select class="select-input" data-glad-field="dailyTask" data-glad-id="${g.id}">${taskOptions}</select>
        </div>
        <div class="control-field">
          <label>Ration Share</label>
          <select class="select-input" data-glad-field="ration" data-glad-id="${g.id}">${rationOptions}</select>
        </div>
      </div>

      <div class="control-field">
        <label>Semi-Auto Combat Stance</label>
        <select class="select-input" data-glad-field="combatStance" data-glad-id="${g.id}">${stanceOptions}</select>
      </div>

      <div class="glad-footer-btns">
        <button class="secondary-btn" data-open-gear="${g.id}" type="button">🛡️ Equipment</button>
        <button class="${g.unspentPoints > 0 ? 'primary-btn' : 'secondary-btn'}" data-open-level="${g.id}" type="button">
          ⬆️ Stats ${g.unspentPoints > 0 ? `(${g.unspentPoints})` : ''}
        </button>
      </div>
      ` : '<div class="muted">Fell with honor upon the arena sands.</div>'}
    `;

    grid.appendChild(card);
  });

  const logEl = document.getElementById('ludus-log-list');
  logEl.innerHTML = state.logs.map((l) => `<li class="${l.type || ''}">${l.text}</li>`).join('');
}

export function renderArenaTab(state) {
  const select = document.getElementById('arena-fighter-select');
  const alive = state.gladiators.filter((g) => g.isAlive);
  const prevVal = select.value;

  select.innerHTML = alive.length
    ? alive.map((g) => `<option value="${g.id}">${g.name} "${g.epithet}" (HP ${g.hp}/${g.maxHp})</option>`).join('')
    : '<option value="">No living gladiators!</option>';

  if (prevVal && alive.some((g) => g.id === prevVal)) {
    select.value = prevVal;
  }

  const grid = document.getElementById('arena-matches-grid');
  grid.innerHTML = '';

  const tourneyToday = isTournamentDay(state.day);
  ENEMY_TEMPLATES.forEach((tpl) => {
    const isBoss = Boolean(tpl.isBoss);
    const locked = isBoss && !tourneyToday && state.day < 7;
    const card = document.createElement('div');
    card.className = `match-card${isBoss ? ' tournament' : ''}`;
    card.innerHTML = `
      <div>
        <div class="glad-head">
          <strong>${tpl.name}</strong>
          <span class="badge ${isBoss ? 'danger' : ''}">${isBoss ? '🏆 TOURNAMENT' : `Lv. ${tpl.level}`}</span>
        </div>
        <div class="glad-epithet">"${tpl.epithet}"</div>
        <p class="muted" style="margin:0.45rem 0;">${tpl.desc}</p>
        <div class="shop-meta">Reward: <strong>${tpl.rewardGold} 🪙</strong> • <strong>+${tpl.rewardFame} Fame</strong></div>
      </div>
      <button class="${isBoss ? 'primary-btn' : 'secondary-btn'}" data-start-match="${tpl.id}" ${alive.length === 0 || locked ? 'disabled' : ''} type="button">
        ${locked ? 'Unlocks on Day 7' : '⚔️ Enter Arena!'}
      </button>
    `;
    grid.appendChild(card);
  });
}

export function renderMarketTab(state) {
  const invEl = document.getElementById('inventory-list');
  if (!state.inventory.length) {
    invEl.innerHTML = '<p class="muted">Your inventory is empty. Purchase gear from the equipment stall.</p>';
  } else {
    invEl.innerHTML = state.inventory.map((itemId, idx) => {
      const it = ITEMS[itemId];
      if (!it) return '';
      const refund = Math.max(5, Math.floor(it.price * 0.55));
      return `
        <div class="shop-row">
          <div>
            <strong>${it.name}</strong> <span class="badge">${SLOT_LABELS[it.slot]}</span>
            <div class="shop-meta">${it.desc}</div>
          </div>
          <button class="secondary-btn" data-sell-inv="${idx}" type="button">Sell (+${refund} 🪙)</button>
        </div>
      `;
    }).join('');
  }

  const shopEl = document.getElementById('market-items-list');
  shopEl.innerHTML = Object.values(ITEMS).map((it) => {
    const bonuses = [];
    if (it.damage) bonuses.push(`+${it.damage} Dmg`);
    if (it.armor) bonuses.push(`+${it.armor} Armor`);
    if (it.strength) bonuses.push(`+${it.strength} STR`);
    if (it.agility) bonuses.push(`+${it.agility} AGI`);
    if (it.vitality) bonuses.push(`+${it.vitality} VIT`);
    if (it.charisma) bonuses.push(`+${it.charisma} CHA`);
    return `
      <div class="shop-row">
        <div>
          <strong>${it.name}</strong> <span class="badge">${SLOT_LABELS[it.slot]}</span>
          <div class="shop-meta">${bonuses.join(' • ')} — ${it.desc}</div>
        </div>
        <button class="secondary-btn" data-buy-item="${it.id}" ${state.gold < it.price ? 'disabled' : ''} type="button">
          Buy (${it.price} 🪙)
        </button>
      </div>
    `;
  }).join('');

  const recEl = document.getElementById('market-recruits-list');
  if (!state.recruits.length) {
    recEl.innerHTML = '<p class="muted">No recruits available right now. Fresh prospects arrive every few days.</p>';
  } else {
    recEl.innerHTML = state.recruits.map((r, idx) => {
      const g = r.gladiator;
      return `
        <div class="shop-row">
          <div>
            <strong>${g.name} "${g.epithet}"</strong>
            <div class="shop-meta">STR ${g.strength} • AGI ${g.agility} • VIT ${g.vitality} • CHA ${g.charisma}</div>
          </div>
          <button class="primary-btn" data-recruit-idx="${idx}" ${state.gold < r.price ? 'disabled' : ''} type="button">
            Hire (${r.price} 🪙)
          </button>
        </div>
      `;
    }).join('');
  }
}

export function renderPoliticsTab(state) {
  const upEl = document.getElementById('upgrades-list');
  upEl.innerHTML = LUDUS_UPGRADES.map((u) => {
    const lvl = state.upgrades[u.id] || 0;
    const maxed = lvl >= u.maxLevel;
    const cost = u.basePrice * (lvl + 1);
    return `
      <div class="action-row">
        <div>
          <strong>${u.name} (Lv. ${lvl}/${u.maxLevel})</strong>
          <p class="muted">${u.desc}</p>
        </div>
        <button class="secondary-btn" data-buy-upgrade="${u.id}" ${maxed || state.gold < cost ? 'disabled' : ''} type="button">
          ${maxed ? 'Max Level' : `Upgrade (${cost} 🪙)`}
        </button>
      </div>
    `;
  }).join('');
}

export function renderCombatHud(combat) {
  const p = combat.player;
  const e = combat.enemy;

  document.getElementById('c-player-name').textContent = `${p.name} "${p.epithet}"`;
  const stanceObj = COMBAT_STANCES.find((s) => s.id === p.combatStance);
  document.getElementById('c-player-stance').textContent = stanceObj ? stanceObj.label : 'Balanced';

  document.getElementById('c-enemy-name').textContent = `${e.name} "${e.epithet}"`;
  document.getElementById('c-enemy-level').textContent = `Lv. ${e.level}`;

  const setBar = (barId, txtId, val, max) => {
    const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((val / max) * 100))) : 0;
    document.getElementById(barId).style.width = `${pct}%`;
    document.getElementById(txtId).textContent = `${val}/${max}`;
  };

  setBar('c-p-hp', 'c-p-hp-txt', Math.round(p.hp), p.maxHp);
  setBar('c-p-arm', 'c-p-arm-txt', Math.round(p.armor), p.maxArmor);
  setBar('c-p-stm', 'c-p-stm-txt', Math.round(p.stamina), p.maxStamina);

  setBar('c-e-hp', 'c-e-hp-txt', Math.round(e.hp), e.maxHp);
  setBar('c-e-arm', 'c-e-arm-txt', Math.round(e.armor), e.maxArmor);
  setBar('c-e-stm', 'c-e-stm-txt', Math.round(e.stamina), e.maxStamina);

  document.getElementById('c-round-txt').textContent = `${Math.floor(combat.elapsed)}s • Distance: ${combat.getDistance().toFixed(1)}m`;
  document.getElementById('c-hype-txt').textContent = `${Math.round(combat.crowdHype)}%`;
  document.getElementById('c-hype-bar').style.width = `${Math.round(combat.crowdHype)}%`;

  const turnTxt = document.getElementById('c-turn-txt');
  if (combat.isFinished) {
    turnTxt.textContent = combat.winner === 'player' ? '🏆 VICTORY!' : '💀 DEFEAT';
    turnTxt.style.color = combat.winner === 'player' ? '#f4d35e' : '#ff8e8e';
  } else if (combat.autoMode) {
    turnTxt.textContent = '🤖 Semi-Auto Active';
    turnTxt.style.color = '#f4d35e';
  } else {
    turnTxt.textContent = '⚔️ REAL-TIME COMBAT';
    turnTxt.style.color = '#96e6ad';
  }

  const btns = document.querySelectorAll('#combat-btn-grid button');
  btns.forEach((b) => {
    const isSurrender = b.dataset.action === 'surrender';
    b.disabled = combat.isFinished || (combat.autoMode && !isSurrender);
  });

  const logEl = document.getElementById('combat-log-list');
  const logHtml = combat.logs.map((l) => `<li class="${l.type || ''}">${l.text}</li>`).join('');
  if (logEl.dataset.lastHtml !== logHtml) {
    logEl.innerHTML = logHtml;
    logEl.dataset.lastHtml = logHtml;
  }
}
