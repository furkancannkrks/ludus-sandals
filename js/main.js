// Main entry point: Ludus state orchestration, modals, and UI event bindings

import { ITEMS, SLOT_LABELS } from './data.js';
import { sound } from './audio.js';
import { computeDerivedStats, syncGladiatorCaps, spendStatPoint } from './gladiator.js';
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
import {
  showToast,
  openModal,
  closeModal,
  renderHud,
  renderRoster,
  renderArenaTab,
  renderMarketTab,
  renderPoliticsTab
} from './ui.js';

let state = loadGame() || createInitialState();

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

  // Start new game confirmation modal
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
            clearSave();
            state = createInitialState();
            closeModal();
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

  // Arena match placeholder until 3D Arena step
  document.getElementById('arena-matches-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-start-match]');
    if (!btn || btn.disabled) return;
    sound.click();
    showToast('3D Arena will be added in the next step.');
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
