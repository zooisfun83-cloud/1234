import { LEVEL_UPGRADES } from '../data/Skills.js';
import { DUNGEONS } from '../data/Dungeons.js';
import { SLOT_TYPES, RARITY } from '../data/Equipment.js';
import { PERMANENT_UPGRADES, upgradeCost } from '../data/Upgrades.js';
import { ACHIEVEMENTS, COLLECTION } from '../data/Achievements.js';
import { audio } from '../core/Audio.js';

export class UIManager {
  constructor(engine) {
    this.engine = engine;
    this.els = {
      loading: document.getElementById('loading-screen'),
      loadingBar: document.getElementById('loading-bar'),
      loadingText: document.getElementById('loading-text'),
      mainMenu: document.getElementById('main-menu'),
      dungeonSelect: document.getElementById('dungeon-select'),
      dungeonList: document.getElementById('dungeon-list'),
      hud: document.getElementById('hud'),
      hpBar: document.getElementById('hp-bar'),
      hpText: document.getElementById('hp-text'),
      coinCount: document.getElementById('coin-count'),
      questText: document.getElementById('quest-text'),
      bossWrap: document.getElementById('boss-hp-wrap'),
      bossName: document.getElementById('boss-name'),
      bossHp: document.getElementById('boss-hp-bar'),
      minimap: document.getElementById('minimap'),
      btnSummon: document.getElementById('btn-summon'),
      summonCost: document.getElementById('summon-cost'),
      levelup: document.getElementById('levelup-screen'),
      levelupChoices: document.getElementById('levelup-choices'),
      reward: document.getElementById('reward-screen'),
      rewardTitle: document.getElementById('reward-title'),
      rewardList: document.getElementById('reward-list'),
      pause: document.getElementById('pause-screen'),
      equipment: document.getElementById('equipment-screen'),
      equipSlots: document.getElementById('equip-slots'),
      inventoryGrid: document.getElementById('inventory-grid'),
      playerStats: document.getElementById('player-stats'),
      collection: document.getElementById('collection-screen'),
      collectionGrid: document.getElementById('collection-grid'),
      achievements: document.getElementById('achievements-screen'),
      achievementsList: document.getElementById('achievements-list'),
      settings: document.getElementById('settings-screen'),
      upgrade: document.getElementById('upgrade-screen'),
      upgradeList: document.getElementById('upgrade-list'),
      gemCount: document.getElementById('gem-count'),
      toast: document.getElementById('toast'),
      damageLayer: document.getElementById('damage-layer'),
      btnContinue: document.getElementById('btn-continue'),
    };
    this.minimapCtx = this.els.minimap.getContext('2d');
    this.showDamageNumbers = true;
    this.callbacks = {};
  }

  on(event, fn) { this.callbacks[event] = fn; }
  emit(event, data) { this.callbacks[event]?.(data); }

  setLoading(pct, text) {
    this.els.loadingBar.style.width = `${pct}%`;
    if (text) this.els.loadingText.textContent = text;
  }

  hideLoading() {
    this.els.loading.classList.add('hidden');
  }

  showScreen(name) {
    const map = {
      menu: this.els.mainMenu,
      dungeon: this.els.dungeonSelect,
      levelup: this.els.levelup,
      reward: this.els.reward,
      pause: this.els.pause,
      equipment: this.els.equipment,
      collection: this.els.collection,
      achievements: this.els.achievements,
      settings: this.els.settings,
      upgrade: this.els.upgrade,
    };
    for (const [k, el] of Object.entries(map)) {
      if (!el) continue;
      el.classList.toggle('hidden', k !== name);
    }
    this.els.hud.classList.add('hidden');
  }

  showHUD() {
    this.hideOverlays();
    this.els.mainMenu.classList.add('hidden');
    this.els.dungeonSelect.classList.add('hidden');
    this.els.equipment.classList.add('hidden');
    this.els.collection.classList.add('hidden');
    this.els.achievements.classList.add('hidden');
    this.els.settings.classList.add('hidden');
    this.els.upgrade.classList.add('hidden');
    this.els.hud.classList.remove('hidden');
  }

  hideOverlays() {
    this.els.levelup.classList.add('hidden');
    this.els.reward.classList.add('hidden');
    this.els.pause.classList.add('hidden');
  }

  toast(msg, ms = 2000) {
    const t = this.els.toast;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
  }

  updateHUD(player, quest, nearbyAltar) {
    if (!player) return;
    const pct = (player.hp / player.maxHp) * 100;
    this.els.hpBar.style.width = `${pct}%`;
    this.els.hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
    this.els.coinCount.textContent = Math.floor(player.coins);
    if (quest) this.els.questText.textContent = quest;

    // Skill CDs
    document.querySelectorAll('.skill-btn').forEach((btn, i) => {
      const cd = player.skillCds[i];
      const skill = player.loadout[i];
      const maxCd = (skill?.cooldown || 1) * (i === 3 ? player.stats.dashCooldownMult : player.stats.cooldownMult);
      const overlay = btn.querySelector('.cd-overlay');
      if (cd > 0) {
        btn.classList.add('on-cd');
        overlay.style.transform = `scaleY(${cd / maxCd})`;
      } else {
        btn.classList.remove('on-cd');
        overlay.style.transform = 'scaleY(0)';
      }
      const icon = btn.querySelector('.skill-icon');
      if (icon && skill) icon.textContent = skill.icon;
    });

    if (nearbyAltar && !nearbyAltar.used && nearbyAltar.charges > 0) {
      this.els.btnSummon.classList.remove('hidden');
      const charges = nearbyAltar.charges > 1 ? ` ×${nearbyAltar.charges}` : '';
      this.els.summonCost.textContent = `${nearbyAltar.pkg.cost}${charges}`;
      this.els.btnSummon.dataset.cost = nearbyAltar.pkg.cost;
      const canAfford = player.coins >= nearbyAltar.pkg.cost;
      this.els.btnSummon.style.opacity = canAfford ? '1' : '0.5';
    } else {
      this.els.btnSummon.classList.add('hidden');
    }
  }

  updateBossBar(boss) {
    if (!boss || !boss.alive) {
      this.els.bossWrap.classList.add('hidden');
      return;
    }
    this.els.bossWrap.classList.remove('hidden');
    this.els.bossName.textContent = boss.def.name;
    this.els.bossHp.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
  }

  updateMinimap(player, enemies, altars, soldiers, mapSize) {
    const ctx = this.minimapCtx;
    const w = this.els.minimap.width;
    const h = this.els.minimap.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,20,30,0.8)';
    ctx.fillRect(0, 0, w, h);

    const scale = (w * 0.9) / mapSize;
    const cx = w / 2, cy = h / 2;
    const toM = (pos) => ({
      x: cx + pos.x * scale,
      y: cy + pos.z * scale,
    });

    for (const a of altars) {
      if (a.used) continue;
      const p = toM(a.pos);
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const e of enemies) {
      if (!e.alive) continue;
      const p = toM(e.pos);
      ctx.fillStyle = e.isBoss ? '#ff2244' : '#ff8844';
      ctx.fillRect(p.x - 2, p.y - 2, e.isBoss ? 5 : 3, e.isBoss ? 5 : 3);
    }
    for (const s of soldiers) {
      if (!s.alive) continue;
      const p = toM(s.pos);
      ctx.fillStyle = '#4aa8ff';
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    if (player) {
      const p = toM(player.pos);
      ctx.fillStyle = '#3ecf8e';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  spawnDamageNumber(worldPos, amount, opts = {}) {
    if (!this.showDamageNumbers && !opts.heal) return;
    const screen = this.engine.worldToScreen({ x: worldPos.x, y: 1.8, z: worldPos.z });
    const el = document.createElement('div');
    el.className = 'dmg-num' + (opts.crit ? ' crit' : '') + (opts.heal ? ' heal' : '') + (opts.player ? ' player' : '');
    el.textContent = (opts.heal ? '+' : '') + Math.round(amount);
    el.style.left = `${screen.x}px`;
    el.style.top = `${screen.y}px`;
    this.els.damageLayer.appendChild(el);
    setTimeout(() => el.remove(), 850);
  }

  showLevelUp(onChoose) {
    this.els.levelup.classList.remove('hidden');
    const pool = [...LEVEL_UPGRADES].sort(() => Math.random() - 0.5).slice(0, 3);
    this.els.levelupChoices.innerHTML = '';
    pool.forEach((up) => {
      const btn = document.createElement('button');
      btn.className = `upgrade-card rarity-${up.rarity}`;
      btn.innerHTML = `<div class="uc-icon">${up.icon}</div><div class="uc-title">${up.name}</div>`;
      btn.addEventListener('click', () => {
        audio.play('ui');
        this.els.levelup.classList.add('hidden');
        onChoose(up);
      });
      this.els.levelupChoices.appendChild(btn);
    });
  }

  showRewards(title, rewards, onClaim) {
    this.els.rewardTitle.textContent = title;
    this.els.rewardList.innerHTML = '';
    rewards.forEach((r, i) => {
      const div = document.createElement('div');
      div.className = `reward-item rarity-${r.rarity || 'common'}`;
      div.style.animationDelay = `${i * 0.1}s`;
      div.innerHTML = `<div class="ri-icon">${r.icon}</div><div class="ri-name">${r.name}</div>`;
      this.els.rewardList.appendChild(div);
    });
    this.els.reward.classList.remove('hidden');
    const btn = document.getElementById('btn-claim-reward');
    const handler = () => {
      btn.removeEventListener('click', handler);
      this.els.reward.classList.add('hidden');
      onClaim();
    };
    btn.addEventListener('click', handler);
  }

  renderDungeonList(unlocked, onSelect, cleared = []) {
    this.els.dungeonList.innerHTML = '';
    DUNGEONS.forEach((d, i) => {
      const locked = i >= unlocked;
      const done = cleared.includes(d.id);
      const btn = document.createElement('button');
      btn.className = 'dungeon-card' + (locked ? ' locked' : '');
      const stars = '★'.repeat(Math.min(5, d.difficulty)) + '☆'.repeat(Math.max(0, 5 - Math.min(5, d.difficulty)));
      btn.innerHTML = `
        <div class="dungeon-icon" style="background:${locked ? '#333' : 'rgba(62,207,142,0.15)'}">${locked ? '🔒' : d.icon}</div>
        <div class="dungeon-info">
          <h3>${done ? '✓ ' : ''}${d.name} <span style="opacity:.7;font-size:.75em">${stars}</span></h3>
          <p>${locked ? 'Clear previous dungeon to unlock' : d.description}</p>
        </div>`;
      if (!locked) {
        btn.addEventListener('click', () => { audio.play('ui'); onSelect(d); });
      }
      this.els.dungeonList.appendChild(btn);
    });
  }

  renderEquipment(save, onEquip) {
    this.els.equipSlots.innerHTML = '';
    for (const slot of SLOT_TYPES) {
      const item = save.equipment[slot];
      const div = document.createElement('div');
      div.className = 'equip-slot' + (item ? ' filled' : '');
      div.innerHTML = `<div class="es-type">${slot}</div><div class="es-name">${item ? item.icon + ' ' + item.name : 'Empty'}</div>`;
      if (item) {
        div.style.borderColor = RARITY[item.rarity]?.color || '#888';
        div.addEventListener('click', () => onEquip('unequip', slot));
      }
      this.els.equipSlots.appendChild(div);
    }

    this.els.inventoryGrid.innerHTML = '';
    save.inventory.forEach((item, idx) => {
      const div = document.createElement('div');
      div.className = 'inv-item';
      div.style.borderColor = RARITY[item.rarity]?.color || '#888';
      div.innerHTML = `<span class="ii-icon">${item.icon}</span><span>${item.name}</span>`;
      div.title = Object.entries(item.stats).map(([k, v]) => `${k}: ${v}`).join('\n');
      div.addEventListener('click', () => onEquip('equip', idx));
      this.els.inventoryGrid.appendChild(div);
    });

    this.els.playerStats.innerHTML = `
      <div>Weapon: <strong>${save.equipment.weapon?.name || 'None'}</strong></div>
      <div>Items: <strong>${save.inventory.length}</strong></div>
      <div>Gems: <strong>${save.gems}</strong></div>
      <div>Cleared: <strong>${save.cleared.length}/${DUNGEONS.length}</strong></div>`;
  }

  renderCollection(save) {
    this.els.collectionGrid.innerHTML = '';
    COLLECTION.forEach((c) => {
      const unlocked = save.collection.includes(c.id);
      const div = document.createElement('div');
      div.className = 'collection-card' + (unlocked ? '' : ' locked');
      div.innerHTML = `<div class="cc-icon">${unlocked ? c.icon : '❓'}</div><div class="cc-name">${unlocked ? c.name : '???'}</div>`;
      this.els.collectionGrid.appendChild(div);
    });
  }

  renderAchievements(save) {
    const stats = {
      kills: save.kills,
      bossesKilled: save.bossesKilled,
      soldiersSummoned: save.soldiersSummoned,
      totalCoins: save.totalCoins,
      inventoryCount: save.inventory.length + Object.values(save.equipment).filter(Boolean).length,
      mythicFound: save.mythicFound,
      cleared: save.cleared,
      flawlessBoss: save.flawlessBoss,
      golemSummoned: save.golemSummoned,
    };
    this.els.achievementsList.innerHTML = '';
    ACHIEVEMENTS.forEach((a) => {
      const done = save.achievements.includes(a.id) || a.check(stats);
      const div = document.createElement('div');
      div.className = 'achievement-row' + (done ? ' done' : '');
      div.innerHTML = `<div class="ar-icon">${a.icon}</div><div class="ar-info"><div class="ar-title">${a.name}</div><div class="ar-desc">${a.desc}</div></div>${done ? '✓' : ''}`;
      this.els.achievementsList.appendChild(div);
    });
  }

  renderUpgrades(save, onBuy) {
    this.els.gemCount.textContent = save.gems;
    this.els.upgradeList.innerHTML = '';
    PERMANENT_UPGRADES.forEach((up) => {
      const lv = save.permanentLevels[up.id] || 0;
      const cost = upgradeCost(up, lv);
      const maxed = lv >= up.maxLevel;
      const div = document.createElement('div');
      div.className = 'perm-upgrade';
      div.innerHTML = `
        <div class="pu-info">
          <div class="pu-name">${up.icon} ${up.name}</div>
          <div class="pu-level">Lv ${lv}/${up.maxLevel} — ${up.desc}</div>
        </div>
        <button ${maxed || save.gems < cost ? 'disabled' : ''}>${maxed ? 'MAX' : cost + ' 💎'}</button>`;
      const btn = div.querySelector('button');
      if (!maxed) btn.addEventListener('click', () => onBuy(up.id, cost));
      this.els.upgradeList.appendChild(div);
    });
  }

  bindMenus(handlers) {
    const click = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => { audio.play('ui'); fn(); });
    };
    click('btn-start', handlers.start);
    click('btn-continue', handlers.continue);
    click('btn-equipment', handlers.equipment);
    click('btn-collection', handlers.collection);
    click('btn-achievements', handlers.achievements);
    click('btn-settings', handlers.settings);
    click('btn-back-dungeon', handlers.backMenu);
    click('btn-back-equip', handlers.backMenu);
    click('btn-back-collection', handlers.backMenu);
    click('btn-back-achievements', handlers.backMenu);
    click('btn-back-settings', handlers.backMenu);
    click('btn-pause', handlers.pause);
    click('btn-resume', handlers.resume);
    click('btn-save', handlers.save);
    click('btn-quit', handlers.quit);
    click('btn-summon', handlers.summon);
    click('btn-next-dungeon', handlers.nextDungeon);
    click('btn-back-upgrade', handlers.backMenu);
    click('btn-reset-save', handlers.resetSave);
    click('btn-export-save', handlers.exportSave);
    click('btn-import-save', handlers.importSave);

    const volMaster = document.getElementById('vol-master');
    const volMusic = document.getElementById('vol-music');
    const volSfx = document.getElementById('vol-sfx');
    volMaster?.addEventListener('input', () => handlers.settingsChange({ master: +volMaster.value }));
    volMusic?.addEventListener('input', () => handlers.settingsChange({ music: +volMusic.value }));
    volSfx?.addEventListener('input', () => handlers.settingsChange({ sfx: +volSfx.value }));
    document.getElementById('toggle-damage')?.addEventListener('change', (e) => {
      this.showDamageNumbers = e.target.checked;
      handlers.settingsChange({ damageNumbers: e.target.checked });
    });
    document.getElementById('toggle-shake')?.addEventListener('change', (e) => {
      handlers.settingsChange({ screenShake: e.target.checked });
    });
  }
}
