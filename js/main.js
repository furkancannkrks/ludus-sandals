// Main entry point: Ludus state orchestration, 3D Arena match lifecycle, modals, and input bindings

import { ITEMS, SLOT_LABELS, ENEMY_TEMPLATES } from './data.js';
import { sound } from './audio.js';
import {
  computeDerivedStats,
  syncGladiatorCaps,
  grantXp,
  spendStatPoint,
  createEnemyFromTemplate
} from './gladiator.js';
import { createInitialState, saveGame, loadGame, clearSave } from './state.js';
import {
  addLudusLog,
  advanceDay,
  buySupply,
  buyItem,
  sellInventoryItem,
  equipItemToGladiator,
  unequipSlot,
  recruitGladiator,
  repairAllArmor,
  doPoliticsAction,
  buyLudusUpgrade
} from './ludus.js';
import { CombatEngine } from './combat.js';
import { ArenaRenderer } from './renderer.js';
import {
  showToast,
  openModal,
  closeModal,
  renderHud,
  renderRoster,
  renderArenaTab,
  renderMarketTab,
  renderPoliticsTab,
  renderCombatHud
} from './ui.js';

let state = loadGame() || createInitialState();
let combat = null;
let renderer = null;
let rafId = null;
let lastTs = 0;
let judgmentTimer = null;
let judgmentPending = false;

function stopCombatLoop() {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (judgmentTimer) {
    clearTimeout(judgmentTimer);
    judgmentTimer = null;
  }
  judgmentPending = false;
}

function renderAllLudus() {
  renderHud(state);
  renderRoster(state);
  renderArenaTab(state);
  renderMarketTab(state);
  renderPoliticsTab(state);
  saveGame(state);
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
  sound.click();
}

function openEquipmentModal(gladId) {
  const glad = state.gladiators.find((g) => g.id === gladId);
  if (!glad) return;

  const equippedRows = Object.keys(SLOT_LABELS).map((slot) => {
    const itemId = glad.equipment[slot];
    const item = itemId ? ITEMS[itemId] : null;
    return `
      <div class="shop-row">
        <div>
          <strong>${SLOT_LABELS[slot]}:</strong> ${item ? item.name : '<span class="muted">Empty</span>'}
        </div>
        ${item ? `<button class="secondary-btn" data-unequip-slot="${slot}" type="button">Unequip</button>` : ''}
      </div>
    `;
  }).join('');

  const invRows = state.inventory.length
    ? state.inventory.map((id, idx) => {
        const it = ITEMS[id];
        if (!it) return '';
        return `
          <div class="shop-row">
            <div>
              <strong>${it.name}</strong> <span class="badge">${SLOT_LABELS[it.slot]}</span>
              <div class="shop-meta">${it.desc}</div>
            </div>
            <button class="primary-btn" data-equip-inv="${idx}" type="button">Equip</button>
          </div>
        `;
      }).join('')
    : '<p class="muted">No items in inventory to equip.</p>';

  openModal(
    `🛡️ ${glad.name} — Equipment`,
    `<div><h3>Currently Equipped</h3><div class="inventory-list">${equippedRows}</div></div>
     <div><h3>Equip from Inventory</h3><div class="inventory-list">${invRows}</div></div>`,
    [{ label: 'Close', className: 'secondary-btn', onClick: closeModal }]
  );

  const body = document.getElementById('modal-body');
  body.querySelectorAll('[data-equip-inv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = equipItemToGladiator(state, gladId, Number(btn.dataset.equipInv));
      showToast(res.msg);
      sound.click();
      renderAllLudus();
      openEquipmentModal(gladId);
    });
  });

  body.querySelectorAll('[data-unequip-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = unequipSlot(state, gladId, btn.dataset.unequipSlot);
      showToast(res.msg);
      sound.click();
      renderAllLudus();
      openEquipmentModal(gladId);
    });
  });
}

function openLevelModal(gladId) {
  const glad = state.gladiators.find((g) => g.id === gladId);
  if (!glad) return;
  const derived = computeDerivedStats(glad);

  const statsInfo = [
    { key: 'strength', label: 'Strength (STR)', val: glad.strength, desc: 'Increases melee strike damage.' },
    { key: 'agility', label: 'Agility (AGI)', val: glad.agility, desc: 'Improves dodge chance, critical rate, and movement speed.' },
    { key: 'vitality', label: 'Vitality (VIT)', val: glad.vitality, desc: 'Boosts maximum HP and maximum Stamina.' },
    { key: 'charisma', label: 'Charisma (CHA)', val: glad.charisma, desc: 'Amplifies battle cries, crowd hype, and mercy appeal.' }
  ];

  const rows = statsInfo.map((s) => `
    <div class="shop-row">
      <div>
        <strong>${s.label}: ${s.val}</strong>
        <div class="shop-meta">${s.desc}</div>
      </div>
      <button class="primary-btn" data-spend-stat="${s.key}" ${glad.unspentPoints <= 0 ? 'disabled' : ''} type="button">+1 Increase</button>
    </div>
  `).join('');

  openModal(
    `⬆️ ${glad.name} — Level ${glad.level} (Points Left: ${glad.unspentPoints})`,
    `<p class="muted">Base Damage: <strong>${derived.baseDamage}</strong> • Dodge: <strong>${Math.round(derived.dodgeChance * 100)}%</strong> • Crit: <strong>${Math.round(derived.critChance * 100)}%</strong></p>
     <div class="inventory-list">${rows}</div>`,
    [{ label: 'Done', className: 'secondary-btn', onClick: closeModal }]
  );

  document.getElementById('modal-body').querySelectorAll('[data-spend-stat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spendStatPoint(glad, btn.dataset.spendStat)) {
        sound.coin();
        renderAllLudus();
        openLevelModal(gladId);
      }
    });
  });
}

function openRandomEventModal(evt) {
  const choicesHtml = evt.choices.map((choice, idx) => `
    <button class="choice-btn" data-evt-choice="${idx}" type="button">
      <strong>${choice.label}</strong>
      <span class="muted">${choice.desc}</span>
    </button>
  `).join('');

  openModal(
    evt.title,
    `<p>${evt.text}</p><div class="inventory-list">${choicesHtml}</div>`,
    [],
    false
  );

  document.getElementById('modal-body').querySelectorAll('[data-evt-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = evt.choices[Number(btn.dataset.evtChoice)];
      const resultMsg = choice.effect(state);
      state.gladiators.forEach((g) => {
        if (g.isAlive) syncGladiatorCaps(g, false);
      });
      addLudusLog(state, `${evt.title}: ${resultMsg}`, 'funny');
      sound.click();
      closeModal();
      renderAllLudus();
      showToast(resultMsg);
    });
  });
}

function startMatch(templateId) {
  const fighterId = document.getElementById('arena-fighter-select').value;
  const fighter = state.gladiators.find((g) => g.id === fighterId && g.isAlive);
  if (!fighter) {
    showToast('Select a living gladiator to enter the arena!');
    return;
  }

  const tpl = ENEMY_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return;

  const enemy = createEnemyFromTemplate(tpl, state.day);
  combat = new CombatEngine(fighter, enemy, tpl, state.crowdFavor);

  document.getElementById('ludus-view').classList.add('hidden');
  document.getElementById('combat-view').classList.remove('hidden');
  document.getElementById('chk-auto-combat').checked = false;

  const canvas = document.getElementById('arena-canvas');
  const overlay = document.getElementById('arena-overlay');
  if (!renderer) {
    renderer = new ArenaRenderer(canvas, overlay);
  } else {
    renderer.resize();
  }

  renderCombatHud(combat);
  startCombatLoop();
  sound.victory();
}

function startCombatLoop() {
  stopCombatLoop();
  lastTs = performance.now();

  const frame = (ts) => {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (combat && renderer) {
      combat.update(dt);
      renderer.render(combat, dt);
      renderCombatHud(combat);
      if (combat.isFinished && !judgmentPending) {
        judgmentPending = true;
        judgmentTimer = setTimeout(() => showJudgmentModal(), 750);
      }
    }
    rafId = requestAnimationFrame(frame);
  };
  rafId = requestAnimationFrame(frame);
}

function showJudgmentModal() {
  const c = combat;
  if (!c) return;

  if (c.winner === 'player') {
    const goldReward = c.matchInfo.rewardGold + Math.round(c.crowdHype * 0.4);
    const fameReward = c.matchInfo.rewardFame;

    openModal(
      '👍👎 Pollice Verso — Verdict of Victory!',
      `<p><strong>${c.player.name}</strong> triumphed over <strong>${c.enemy.name}</strong>!</p>
       <p class="muted">Crowd Hype: <strong>${Math.round(c.crowdHype)}%</strong> • Gold Earned: <strong>+${goldReward} 🪙</strong></p>
       <p>Decide the fate of your fallen opponent:</p>`,
      [
        {
          label: '👍 Spare (+10 Magistrate, +5 Morale)',
          className: 'secondary-btn',
          onClick: () => finishCombat('spare', goldReward, fameReward)
        },
        {
          label: '👎 Execute (+15 Crowd, +25 Gold, +10 Fame)',
          className: 'danger-btn',
          onClick: () => finishCombat('execute', goldReward + 25, fameReward + 10)
        }
      ],
      false
    );
  } else {
    const survivalChance = Math.min(
      0.95,
      (state.crowdFavor * 0.5 + state.magistrateFavor * 0.5 + c.player.charisma * 2) / 115
    );
    const pct = Math.round(survivalChance * 100);

    openModal(
      '⚖️ Pollice Verso — Appeal for Mercy',
      `<p><strong>${c.player.name}</strong> was defeated in the arena!</p>
       <p>Based on Crowd Favor (${state.crowdFavor}) and Magistrate Favor (${state.magistrateFavor}), survival chance is: <strong>${pct}%</strong></p>`,
      [
        {
          label: '🙏 Plead for Mercy (Await Verdict)',
          className: 'primary-btn',
          onClick: () => {
            const survived = Math.random() < survivalChance;
            finishCombat(survived ? 'survived_loss' : 'died', 15, 0);
          }
        }
      ],
      false
    );
  }
}

function finishCombat(outcome, goldReward, fameReward) {
  const c = combat;
  closeModal();
  stopCombatLoop();
  if (!c) return;

  state.gold += goldReward;

  if (outcome === 'spare' || outcome === 'execute') {
    c.player.wins += 1;
    c.player.fame += fameReward;
    c.player.morale = Math.min(100, c.player.morale + 10);
    if (outcome === 'spare') {
      c.player.morale = Math.min(100, c.player.morale + 5);
      state.magistrateFavor = Math.min(100, state.magistrateFavor + 10);
      addLudusLog(
        state,
        `🏆 ${c.player.name} defeated ${c.enemy.name} and spared their life (+${goldReward} 🪙).`,
        'good'
      );
    } else {
      c.player.kills += 1;
      state.crowdFavor = Math.min(100, state.crowdFavor + 15);
      addLudusLog(
        state,
        `⚔️ ${c.player.name} claimed a ruthless victory over ${c.enemy.name} (+${goldReward} 🪙)!`,
        'good'
      );
    }

    if (c.matchInfo.isBoss) {
      state.tournamentsWon += 1;
      showToast('🏆 YOU WON THE REGIONAL TOURNAMENT!');
    }

    const leveled = grantXp(c.player, 65 + c.enemy.level * 15);
    if (leveled) {
      showToast(`🎉 ${c.player.name} leveled up! (+3 Stat Points)`);
    }
  } else if (outcome === 'survived_loss') {
    c.player.hp = 12;
    c.player.morale = Math.max(0, c.player.morale - 15);
    addLudusLog(
      state,
      `🙏 ${c.player.name} was defeated, yet the Magistrate and crowd spared their life!`,
      'funny'
    );
    showToast('The crowd and Magistrate granted mercy! Your gladiator survived.');
  } else {
    c.player.hp = 0;
    c.player.isAlive = false;
    addLudusLog(state, `💀 ${c.player.name} perished upon the arena sands...`, 'bad');
    showToast(`${c.player.name} fell in the arena...`);
  }

  combat = null;
  document.getElementById('combat-view').classList.add('hidden');
  document.getElementById('ludus-view').classList.remove('hidden');
  renderAllLudus();
}

function bindEvents() {
  // Navigation tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Advance day
  document.getElementById('btn-next-day').addEventListener('click', () => {
    sound.click();
    const evt = advanceDay(state);
    renderAllLudus();
    if (evt) {
      openRandomEventModal(evt);
    } else {
      showToast(`Day ${state.day} has begun!`);
    }
  });

  // Repair all equipped armor
  document.getElementById('btn-repair-all').addEventListener('click', () => {
    const res = repairAllArmor(state);
    showToast(res.msg);
    if (res.ok) sound.coin();
    renderAllLudus();
  });

  // Toggle audio mute
  document.getElementById('btn-mute').addEventListener('click', (e) => {
    const muted = sound.toggleMute();
    e.currentTarget.textContent = muted ? '🔇' : '🔊';
    showToast(muted ? 'Sound muted.' : 'Sound unmuted.');
  });

  // Start new game confirmation modal (cleans up active combat loop/timer if running)
  document.getElementById('btn-reset').addEventListener('click', () => {
    openModal(
      '↺ Start New Game',
      '<p>Your current Ludus progress will be erased and reset back to Day 1. Are you sure?</p>',
      [
        { label: 'Cancel', className: 'secondary-btn', onClick: closeModal },
        {
          label: 'Reset & Start',
          className: 'danger-btn',
          onClick: () => {
            stopCombatLoop();
            clearSave();
            state = createInitialState();
            closeModal();
            if (combat) {
              combat = null;
              document.getElementById('combat-view').classList.add('hidden');
              document.getElementById('ludus-view').classList.remove('hidden');
            }
            renderAllLudus();
            showToast('A new Ludus adventure begins!');
          }
        }
      ]
    );
  });

  // Close modal button
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);

  // Roster schedule, ration, and combat stance selectors
  document.getElementById('roster-grid').addEventListener('change', (e) => {
    const sel = e.target.closest('[data-glad-field]');
    if (!sel) return;
    const glad = state.gladiators.find((g) => g.id === sel.dataset.gladId);
    if (!glad) return;
    glad[sel.dataset.gladField] = sel.value;
    saveGame(state);
    sound.click();
  });

  // Roster equipment and stat allocation buttons
  document.getElementById('roster-grid').addEventListener('click', (e) => {
    const gearBtn = e.target.closest('[data-open-gear]');
    if (gearBtn) {
      openEquipmentModal(gearBtn.dataset.openGear);
      return;
    }
    const lvlBtn = e.target.closest('[data-open-level]');
    if (lvlBtn) {
      openLevelModal(lvlBtn.dataset.openLevel);
    }
  });

  // Launch 3D Arena match
  document.getElementById('arena-matches-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-start-match]');
    if (btn && !btn.disabled) {
      startMatch(btn.dataset.startMatch);
    }
  });

  // Market purchases, inventory sales, and recruiting
  document.getElementById('tab-market').addEventListener('click', (e) => {
    const supBtn = e.target.closest('[data-buy-supply]');
    if (supBtn) {
      const res = buySupply(state, supBtn.dataset.buySupply);
      showToast(res.msg);
      if (res.ok) sound.coin();
      renderAllLudus();
      return;
    }

    const itemBtn = e.target.closest('[data-buy-item]');
    if (itemBtn) {
      const res = buyItem(state, itemBtn.dataset.buyItem);
      showToast(res.msg);
      if (res.ok) sound.coin();
      renderAllLudus();
      return;
    }

    const sellBtn = e.target.closest('[data-sell-inv]');
    if (sellBtn) {
      const res = sellInventoryItem(state, Number(sellBtn.dataset.sellInv));
      showToast(res.msg);
      if (res.ok) sound.coin();
      renderAllLudus();
      return;
    }

    const recBtn = e.target.closest('[data-recruit-idx]');
    if (recBtn) {
      const res = recruitGladiator(state, Number(recBtn.dataset.recruitIdx));
      showToast(res.msg);
      if (res.ok) sound.coin();
      renderAllLudus();
    }
  });

  // Political maneuvers
  document.getElementById('btn-bribe-magistrate').addEventListener('click', () => {
    const res = doPoliticsAction(state, 'bribe');
    showToast(res.msg);
    if (res.ok) sound.coin();
    renderAllLudus();
  });

  document.getElementById('btn-host-banquet').addEventListener('click', () => {
    const res = doPoliticsAction(state, 'banquet');
    showToast(res.msg);
    if (res.ok) sound.coin();
    renderAllLudus();
  });

  document.getElementById('btn-hire-bard').addEventListener('click', () => {
    const res = doPoliticsAction(state, 'bard');
    showToast(res.msg);
    if (res.ok) sound.coin();
    renderAllLudus();
  });

  // Ludus facility upgrades
  document.getElementById('upgrades-list').addEventListener('click', (e) => {
    const upBtn = e.target.closest('[data-buy-upgrade]');
    if (!upBtn || upBtn.disabled) return;
    const res = buyLudusUpgrade(state, upBtn.dataset.buyUpgrade);
    showToast(res.msg);
    if (res.ok) sound.coin();
    renderAllLudus();
  });

  // On-screen tactical combat buttons
  const btnGrid = document.getElementById('combat-btn-grid');
  btnGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled || !combat) return;
    const act = btn.dataset.action;
    if (act === 'quickAttack') combat.triggerAttack('player', 'quick');
    else if (act === 'heavyAttack') combat.triggerAttack('player', 'heavy');
    else if (act === 'dodge') combat.triggerDodge('player');
    else if (act === 'taunt') combat.triggerTaunt('player');
    else if (act === 'surrender') combat.surrender();
  });

  // Hold-to-block button (mouse and touch)
  const blockBtn = btnGrid.querySelector('[data-action="block"]');
  if (blockBtn) {
    const setBlock = (val) => {
      if (combat) combat.input.block = val;
    };
    blockBtn.addEventListener('mousedown', () => setBlock(true));
    blockBtn.addEventListener('mouseup', () => setBlock(false));
    blockBtn.addEventListener('mouseleave', () => setBlock(false));
    blockBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      setBlock(true);
    });
    blockBtn.addEventListener('touchend', () => setBlock(false));
  }

  // Semi-auto combat toggle
  document.getElementById('chk-auto-combat').addEventListener('change', (e) => {
    if (!combat) return;
    combat.autoMode = e.target.checked;
    renderCombatHud(combat);
  });

  // Real-time keyboard controls (WASD / Arrows + Space dodge + Shift block + Q taunt)
  window.addEventListener('keydown', (e) => {
    if (!combat || combat.isFinished) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') combat.input.up = true;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') combat.input.down = true;
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') combat.input.left = true;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') combat.input.right = true;
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') combat.input.block = true;
    else if (e.code === 'Space' && !combat.autoMode) {
      const dx = (combat.input.right ? 1 : 0) - (combat.input.left ? 1 : 0);
      const dz = (combat.input.down ? 1 : 0) - (combat.input.up ? 1 : 0);
      combat.triggerDodge('player', dx, dz);
    } else if (e.code === 'KeyQ' && !combat.autoMode) {
      combat.triggerTaunt('player');
    }
  });

  window.addEventListener('keyup', (e) => {
    if (!combat) return;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') combat.input.up = false;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') combat.input.down = false;
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') combat.input.left = false;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') combat.input.right = false;
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') combat.input.block = false;
  });

  // Mouse ground aiming and melee attacks (Left Click = Quick, Shift+Left / Right Click = Heavy)
  const arenaCanvas = document.getElementById('arena-canvas');
  arenaCanvas.addEventListener('mousemove', (e) => {
    if (!combat || !renderer || combat.isFinished) return;
    const pt = renderer.screenToGround(e.clientX, e.clientY);
    if (pt) {
      combat.input.aimX = pt.x;
      combat.input.aimZ = pt.z;
      combat.input.hasAim = true;
    }
  });

  arenaCanvas.addEventListener('mouseleave', () => {
    if (combat) combat.input.hasAim = false;
  });

  arenaCanvas.addEventListener('mousedown', (e) => {
    if (!combat || combat.isFinished || combat.autoMode) return;
    if (e.button === 0) {
      combat.triggerAttack('player', e.shiftKey ? 'heavy' : 'quick');
    } else if (e.button === 2) {
      combat.triggerAttack('player', 'heavy');
    }
  });

  arenaCanvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  // Camera mode toggle
  const camBtn = document.getElementById('btn-cam-mode');
  if (camBtn) {
    camBtn.addEventListener('click', () => {
      if (!renderer) return;
      camBtn.textContent = renderer.cycleCameraMode();
      sound.click();
    });
  }

  // Responsive canvas resize
  window.addEventListener('resize', () => {
    if (renderer) renderer.resize();
  });
}

function init() {
  bindEvents();
  renderAllLudus();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
