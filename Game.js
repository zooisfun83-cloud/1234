import * as THREE from 'three';
import { Engine } from '../core/Engine.js';
import { InputManager } from '../core/Input.js';
import { audio } from '../core/Audio.js';
import { SaveSystem } from '../core/Save.js';
import { applyAllPermanent } from '../data/Upgrades.js';
import { rollItem } from '../data/Equipment.js';
import { ACHIEVEMENTS } from '../data/Achievements.js';
import { getDungeon, getMapBounds, DUNGEONS } from '../data/Dungeons.js';
import { MONSTERS, BOSSES, MINI_BOSSES } from '../data/Monsters.js';
import { Player } from '../entities/Player.js';
import { Monster } from '../entities/Monster.js';
import { Soldier } from '../entities/Soldier.js';
import { Coin, RewardChest } from '../entities/WorldObjects.js';
import { DungeonWorld } from '../world/DungeonWorld.js';
import { MenuScene } from '../world/MenuScene.js';
import { CombatSystem } from '../systems/Combat.js';
import { executeSkill, executeWeaponAttack } from '../systems/Skills.js';
import { UIManager } from '../ui/UIManager.js';

const STATE = {
  LOADING: 'loading',
  MENU: 'menu',
  PLAYING: 'playing',
  LEVELUP: 'levelup',
  PAUSED: 'paused',
  REWARD: 'reward',
  DEAD: 'dead',
};

export class Game {
  constructor(canvas) {
    this.engine = new Engine(canvas);
    this.input = new InputManager();
    this.ui = new UIManager(this.engine);
    this.combat = new CombatSystem(this.engine, this.ui);
    this.save = SaveSystem.load();
    this.state = STATE.LOADING;
    this.menuScene = null;
    this.world = null;
    this.player = null;
    this.enemies = [];
    this.soldiers = [];
    this.coins = [];
    this.chest = null;
    this.dungeon = null;
    this.wave = 0;
    this.waveTimer = 0;
    this.enemiesRemaining = 0;
    this.boss = null;
    this.miniBossSpawned = false;
    this.phase = 'waves'; // waves | miniboss | boss | clear
    this.nearbyAltar = null;
    this.pendingLevelUps = 0;
    this.screenShakeEnabled = true;
    this._boundLoop = (t) => this.loop(t);
    this._lastTime = 0;
  }

  async init() {
    this.ui.setLoading(10, 'Loading engine...');
    this.input.init();
    this.ui.setLoading(30, 'Loading audio...');
    await audio.resume().catch(() => {});
    audio.setMaster(this.save.settings.master / 100);
    audio.setMusic(this.save.settings.music / 100);
    audio.setSfx(this.save.settings.sfx / 100);
    this.ui.showDamageNumbers = this.save.settings.damageNumbers !== false;
    this.screenShakeEnabled = this.save.settings.screenShake !== false;

    this.ui.setLoading(60, 'Building world...');
    this._bindUI();
    this.combat.setEnemySource(() => this.enemies);
    this.combat.bossSummon = (boss, pattern) => this._bossSummon(boss, pattern);
    this.combat.onBossSkill = (skillName, bossName) => {
      this.ui.toast(`${bossName}: ${skillName}`, 1400);
    };
    this.combat.soldierHeal = (amt) => {
      for (const s of this.soldiers) {
        if (s.alive) s.heal(amt);
      }
    };

    this.ui.setLoading(90, 'Almost ready...');
    this._refreshContinueButton();
    this.ui.setLoading(100, 'Done!');
    await new Promise((r) => setTimeout(r, 400));
    this.ui.hideLoading();
    this.showMainMenu();
    requestAnimationFrame(this._boundLoop);
  }

  _bindUI() {
    this.ui.bindMenus({
      start: () => this.openDungeonSelect(),
      continue: () => this.continueRun(),
      equipment: () => {
        this.ui.showScreen('equipment');
        this.ui.renderEquipment(this.save, (action, arg) => this._equipAction(action, arg));
      },
      collection: () => {
        this.ui.showScreen('collection');
        this.ui.renderCollection(this.save);
      },
      achievements: () => {
        this._checkAchievements();
        this.ui.showScreen('achievements');
        this.ui.renderAchievements(this.save);
      },
      settings: () => {
        this.ui.showScreen('settings');
        document.getElementById('vol-master').value = this.save.settings.master;
        document.getElementById('vol-music').value = this.save.settings.music;
        document.getElementById('vol-sfx').value = this.save.settings.sfx;
        const stamp = document.getElementById('save-stamp');
        if (stamp) stamp.textContent = `Last saved: ${SaveSystem.formatSavedAt(this.save)}`;
      },
      backMenu: () => this.showMainMenu(),
      pause: () => this.pause(),
      resume: () => this.resume(),
      save: () => this.manualSave(),
      quit: () => this.quitToMenu(),
      summon: () => this.trySummon(),
      nextDungeon: () => this.openDungeonSelect(),
      exportSave: () => this.exportSave(),
      importSave: () => this.importSave(),
      resetSave: () => {
        if (confirm('Reset all save data?')) {
          SaveSystem.clear();
          this.save = SaveSystem.load();
          this._refreshContinueButton();
          this.ui.toast('Save data reset');
          this.showMainMenu();
        }
      },
      settingsChange: (partial) => {
        Object.assign(this.save.settings, partial);
        if (partial.master != null) audio.setMaster(partial.master / 100);
        if (partial.music != null) audio.setMusic(partial.music / 100);
        if (partial.sfx != null) audio.setSfx(partial.sfx / 100);
        if (partial.screenShake != null) this.screenShakeEnabled = partial.screenShake;
        SaveSystem.save(this.save);
      },
    });
  }

  _refreshContinueButton() {
    const btn = this.ui.els.btnContinue;
    if (!btn) return;
    btn.disabled = !SaveSystem.hasContinue(this.save);
    btn.textContent = SaveSystem.continueLabel(this.save);
  }

  showMainMenu() {
    this._cleanupRun(false);
    this.state = STATE.MENU;
    this.engine.clearScene();
    // Re-add lights after clear — Engine.clearScene keeps lights
    this.menuScene = new MenuScene(this.engine);
    this.menuScene.build();
    this.ui.showScreen('menu');
    this._refreshContinueButton();
    audio.playMusic('menu');
  }

  openDungeonSelect() {
    this.ui.showScreen('dungeon');
    this.ui.renderDungeonList(this.save.unlockedDungeon, (d) => this.startDungeon(d.id), this.save.cleared);
  }

  startDungeon(dungeonId, opts = {}) {
    this._cleanupRun(false);
    this.menuScene?.destroy();
    this.menuScene = null;
    this.engine.clearScene();

    this.dungeon = getDungeon(dungeonId);
    this.world = new DungeonWorld(this.engine, this.dungeon);
    this.world.build();

    const bonuses = applyAllPermanent(this.save.permanentLevels);
    const weaponId = this.save.equipment.weapon?.weaponId || 'sword';
    this.player = new Player(this.engine.scene, this.save.equipment, bonuses, weaponId);
    const bounds = getMapBounds(this.dungeon);
    this.player.setPosition(0, bounds.startZ);
    this.player.coins = 40; // starting coins so early summon is possible

    this.enemies = [];
    this.soldiers = [];
    this.coins = [];
    this.wave = 0;
    this.waveTimer = 1.5;
    this.phase = 'waves';
    this.boss = null;
    this.miniBossSpawned = false;
    this.pendingLevelUps = 0;
    this.nearbyAltar = null;

    this.state = STATE.PLAYING;
    this.ui.showHUD();
    this.ui.updateBossBar(null);
    audio.playMusic('battle');
    this.ui.toast(`${this.dungeon.name}`, 2000);
    if (!opts.resume) {
      this._snapshotRun();
      SaveSystem.save(this.save);
    }
  }

  continueRun() {
    const run = this.save.runInProgress;
    if (!run?.dungeonId) return this.openDungeonSelect();

    this.startDungeon(run.dungeonId, { resume: true });
    if (!this.player) return;

    this.player.coins = run.coins ?? this.player.coins;
    this.player.level = run.level || 1;
    this.player.exp = run.exp || 0;
    this.player.expToLevel = run.expToLevel || this.player.expToLevel;
    if (run.maxHp) {
      this.player.maxHp = run.maxHp;
      this.player.stats.maxHp = run.maxHp;
    }
    this.player.hp = Math.min(run.hp ?? this.player.maxHp, this.player.maxHp);
    if (run.x != null && run.z != null) this.player.setPosition(run.x, run.z);

    this.wave = run.wave || 0;
    this.phase = run.phase || 'waves';
    this.miniBossSpawned = !!run.miniBossSpawned;

    // Restore allied soldiers
    this.soldiers = [];
    const mults = {
      hp: this.player.stats.soldierHpMult,
      dmg: this.player.stats.soldierDmgMult,
    };
    for (const s of run.soldiers || []) {
      try {
        const soldier = new Soldier(this.engine.scene, s.type, s.x || 0, s.z || 0, mults);
        if (s.hp != null) soldier.hp = Math.min(s.hp, soldier.maxHp);
        if (s.lifetime != null) soldier.lifetime = s.lifetime;
        this.soldiers.push(soldier);
      } catch (_) { /* */ }
    }

    // Resume phase without replaying finished waves
    if (this.phase === 'boss') {
      this.waveTimer = 999;
      this._spawnBoss();
    } else if (this.phase === 'miniboss') {
      this.waveTimer = 999;
      this._spawnMiniBoss();
    } else if (this.wave > 0) {
      this.waveTimer = 2.0; // next wave soon; cleared enemies are not restored
      this.ui.toast(`Resumed · Wave ${this.wave}/${this.dungeon.waves}`);
    }

    this._snapshotRun();
    SaveSystem.save(this.save);
  }

  pause() {
    if (this.state !== STATE.PLAYING) return;
    this.state = STATE.PAUSED;
    this._snapshotRun();
    SaveSystem.save(this.save);
    this.ui.els.pause.classList.remove('hidden');
  }

  resume() {
    if (this.state !== STATE.PAUSED) return;
    this.state = STATE.PLAYING;
    this.ui.els.pause.classList.add('hidden');
  }

  manualSave() {
    this._snapshotRun();
    const ok = SaveSystem.save(this.save);
    this._refreshContinueButton();
    this.ui.toast(ok ? 'Game Saved' : 'Save failed');
    const stamp = document.getElementById('save-stamp');
    if (stamp) stamp.textContent = `Last saved: ${SaveSystem.formatSavedAt(this.save)}`;
  }

  exportSave() {
    const raw = SaveSystem.exportString(this.save);
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dungeon-legion-save-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.ui.toast('Save exported');
  }

  importSave() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        this.save = SaveSystem.importString(text);
        this._refreshContinueButton();
        this.ui.toast('Save imported');
        this.showMainMenu();
      } catch {
        this.ui.toast('Import failed');
      }
    };
    input.click();
  }

  quitToMenu() {
    this._snapshotRun();
    SaveSystem.save(this.save);
    this.showMainMenu();
  }

  _snapshotRun() {
    if (!this.player || !this.dungeon) return;
    this.save.runInProgress = {
      dungeonId: this.dungeon.id,
      coins: this.player.coins,
      level: this.player.level,
      exp: this.player.exp,
      expToLevel: this.player.expToLevel,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      wave: this.wave,
      phase: this.phase,
      miniBossSpawned: this.miniBossSpawned,
      x: this.player.pos.x,
      z: this.player.pos.z,
      soldiers: this.soldiers.filter((s) => s.alive).map((s) => ({
        type: s.typeId,
        hp: s.hp,
        lifetime: s.lifetime,
        x: s.pos.x,
        z: s.pos.z,
      })),
      savedAt: Date.now(),
    };
  }

  trySummon() {
    if (!this.nearbyAltar || this.nearbyAltar.used || !this.player) return;
    const pkg = this.nearbyAltar.pkg;
    if (this.player.coins < pkg.cost) {
      this.ui.toast('Not enough coins!');
      return;
    }
    this.player.coins -= pkg.cost;
    this.nearbyAltar.consumeCharge();
    audio.play('summon');

    const mults = {
      hp: this.player.stats.soldierHpMult,
      dmg: this.player.stats.soldierDmgMult,
    };
    for (const entry of pkg.soldiers) {
      for (let i = 0; i < entry.count; i++) {
        const ox = (Math.random() - 0.5) * 2;
        const oz = (Math.random() - 0.5) * 2;
        const s = new Soldier(
          this.engine.scene, entry.type,
          this.player.pos.x + ox, this.player.pos.z + oz, mults
        );
        this.soldiers.push(s);
        this.save.soldiersSummoned++;
        if (!this.save.collection.includes(entry.type)) this.save.collection.push(entry.type);
        if (entry.type === 'giant') this.save.golemSummoned = true;
      }
    }
    this.ui.toast(`Summoned ${pkg.label}!${this.nearbyAltar?.charges > 0 ? ` (${this.nearbyAltar.charges} left)` : ''}`);
    this.nearbyAltar = null;
    SaveSystem.save(this.save);
  }

  loop(time) {
    requestAnimationFrame(this._boundLoop);
    const dt = Math.min(0.05, (time - this._lastTime) / 1000 || 0.016);
    this._lastTime = time;
    const t = time / 1000;

    if (this.state === STATE.MENU && this.menuScene) {
      this.menuScene.update(dt, t);
      this.engine.render();
      return;
    }

    if (this.state === STATE.PAUSED || this.state === STATE.LEVELUP || this.state === STATE.REWARD) {
      this.engine.render();
      return;
    }

    if (this.state === STATE.PLAYING) {
      this._updateGameplay(dt, t);
    }

    this.engine.render();
  }

  _updateGameplay(dt, t) {
    this.input.update();
    const player = this.player;
    if (!player || !player.alive) {
      if (this.state === STATE.PLAYING) this._onPlayerDeath();
      return;
    }

    player.update(dt, this.input, this.dungeon, this.engine);

    // Auto attack
    if (player.tryAttack()) {
      executeWeaponAttack(player, this.enemies, this.combat);
    }

    // Skills
    for (let i = 0; i < 4; i++) {
      if (this.input.skills[i] && player.canSkill(i)) {
        const skill = player.useSkill(i);
        executeSkill(skill, player, this.enemies, this.combat, this.dungeon.mapLength || this.dungeon.mapSize);
      }
    }

    // Waves / spawning
    this._updateWaves(dt);

    const mapL = this.dungeon.mapLength || this.dungeon.mapSize;
    const mapW = this.dungeon.mapWidth || this.dungeon.mapSize;

    // Enemies
    for (const e of this.enemies) {
      if (e.alive) e.update(dt, player, this.soldiers, mapL, this.combat, mapW);
    }

    // Soldiers
    for (const s of this.soldiers) {
      if (s.alive) s.update(dt, player, this.enemies, mapL, this.combat, mapW);
    }

    // Coins
    for (const c of this.coins) {
      const gained = c.update(dt, player);
      if (gained > 0) {
        audio.play('coin');
        this.save.totalCoins += gained;
      }
    }

    this.combat.update(dt, player, this.soldiers);
    this.world?.update(t);

    // Cleanup dead
    this._cleanupDead();

    // Altar proximity
    this.nearbyAltar = null;
    for (const a of this.world.altars) {
      if (a.inRange(player)) { this.nearbyAltar = a; break; }
    }

    // Camera
    this.engine.follow(player.pos, dt);
    if (!this.screenShakeEnabled) this.engine.shake = 0;

    // HUD
    const quest = this._questText();
    this.ui.updateHUD(player, quest, this.nearbyAltar);
    this.ui.updateBossBar(this.boss);
    this.ui.updateMinimap(player, this.enemies, this.world.altars, this.soldiers, this.dungeon.mapLength || this.dungeon.mapSize);

    // Level ups
    if (this.pendingLevelUps > 0 && this.state === STATE.PLAYING) {
      this._showNextLevelUp();
    }

    // Auto-save periodically
    if (!this._saveAcc) this._saveAcc = 0;
    this._saveAcc += dt;
    if (this._saveAcc > 15) {
      this._saveAcc = 0;
      this._snapshotRun();
      SaveSystem.save(this.save);
    }
  }

  _showNextLevelUp() {
    if (this.pendingLevelUps <= 0) {
      this.state = STATE.PLAYING;
      return;
    }
    this.state = STATE.LEVELUP;
    audio.play('levelup');
    this.ui.showLevelUp((up) => {
      up.apply(this.player.stats);
      this.player.maxHp = this.player.stats.maxHp;
      if (this.player.stats.hp > this.player.hp) this.player.hp = this.player.stats.hp;
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
      this.player.stats.hp = this.player.hp;
      this.pendingLevelUps--;
      this.ui.toast(up.name);
      if (this.pendingLevelUps > 0) {
        this._showNextLevelUp();
      } else {
        this.state = STATE.PLAYING;
      }
    });
  }

  _questText() {
    if (this.phase === 'waves') {
      const left = this.enemies.filter((e) => e.alive).length;
      return `Wave ${this.wave}/${this.dungeon.waves} · Advance to the Gate (${left} foes)`;
    }
    if (this.phase === 'miniboss') return 'Defeat the Mini-Boss!';
    if (this.phase === 'boss') return 'Boss Gate — Summon soldiers & defeat the Boss!';
    return 'Claim your rewards!';
  }

  _updateWaves(dt) {
    if (this.phase === 'clear') return;

    if (this.phase === 'waves') {
      this.waveTimer -= dt;
      // Spawn next wave, then stop — do not also treat this frame as "cleared"
      // (alive count was taken before spawn and would falsely reset the timer).
      if (this.waveTimer <= 0 && this.wave < this.dungeon.waves) {
        this.wave++;
        this._spawnWave(this.wave);
        this.waveTimer = 999; // wait until cleared
        this.ui.toast(`Wave ${this.wave}`);
        return;
      }

      const aliveEnemies = this.enemies.filter((e) => e.alive).length;
      if (this.wave > 0 && this.waveTimer > 10 && aliveEnemies === 0) {
        // Mid-dungeon mini-boss after half the waves
        if (!this.miniBossSpawned && this.wave === Math.ceil(this.dungeon.waves / 2)) {
          this.phase = 'miniboss';
          this._spawnMiniBoss();
          return;
        }
        if (this.wave >= this.dungeon.waves) {
          if (!this.miniBossSpawned) {
            this.phase = 'miniboss';
            this._spawnMiniBoss();
          } else {
            this.phase = 'boss';
            this._spawnBoss();
          }
        } else {
          this.waveTimer = 2.5;
        }
      }
    } else if (this.phase === 'miniboss') {
      const aliveEnemies = this.enemies.filter((e) => e.alive).length;
      if (aliveEnemies === 0) {
        this.miniBossSpawned = true;
        if (this.wave >= this.dungeon.waves) {
          this.phase = 'boss';
          this._spawnBoss();
        } else {
          this.phase = 'waves';
          this.waveTimer = 2;
        }
      }
    } else if (this.phase === 'boss') {
      if (this.boss && !this.boss.alive) {
        this._onBossDefeated();
      }
    }
  }

  _spawnWave(waveNum) {
    const count = 3 + waveNum; // easier: fewer enemies
    const scale = 0.85 + (this.dungeon.difficulty - 1) * 0.12 + waveNum * 0.04;
    const types = this.dungeon.enemies;
    const bounds = getMapBounds(this.dungeon);
    const pz = this.player?.pos.z ?? bounds.startZ;

    for (let i = 0; i < count; i++) {
      const type = types[Math.floor(Math.random() * types.length)];
      // Spawn ahead toward the boss gate (more negative Z)
      const x = (Math.random() - 0.5) * bounds.width * 0.55;
      let z = pz - (10 + Math.random() * 14);
      z = Math.max(z, bounds.endZ + 14);
      try {
        const m = new Monster(this.engine.scene, type, x, z, scale);
        this.enemies.push(m);
        if (!this.save.collection.includes(type)) this.save.collection.push(type);
      } catch (_) { /* */ }
    }

    if (waveNum >= 3 && Math.random() < 0.3 && this.dungeon.elites?.length) {
      const et = this.dungeon.elites[Math.floor(Math.random() * this.dungeon.elites.length)];
      const m = new Monster(
        this.engine.scene, et,
        (Math.random() - 0.5) * 10, pz - 12, scale
      );
      this.enemies.push(m);
    }
  }

  _spawnMiniBoss() {
    const id = this.dungeon.miniBoss;
    const bounds = getMapBounds(this.dungeon);
    audio.play('boss');
    this.ui.toast('Mini-Boss Incoming!');
    const m = new Monster(
      this.engine.scene, id,
      0, Math.max(this.player.pos.z - 14, bounds.endZ + 16),
      0.85 + this.dungeon.difficulty * 0.08
    );
    this.enemies.push(m);
    this.miniBossSpawned = true;
  }

  _spawnBoss() {
    const id = this.dungeon.boss;
    const bounds = getMapBounds(this.dungeon);
    audio.play('boss');
    audio.playMusic('boss');
    this.ui.toast('BOSS GATE — Summon your legion!', 2800);
    this.boss = new Monster(this.engine.scene, id, 0, bounds.endZ + 4, 0.9);
    this.enemies.push(this.boss);
    this.player.bossFight = true;
    this.player.damageTakenThisBoss = 0;
    // Critical fix: fresh multi-charge altars at the boss arena
    this.world.spawnBossAltars(this.engine.scene);
    this.ui.toast('Boss Altars appeared! (3 charges each)', 2500);
    if (!this.save.collection.includes(id)) this.save.collection.push(id);
  }

  _bossSummon(boss, pattern) {
    const types = pattern.includes('slime') || pattern.includes('egg')
      ? ['slime', 'slime', 'goblin']
      : pattern.includes('knight')
        ? ['skeleton', 'orc']
        : pattern.includes('mummy')
          ? ['skeleton', 'skeleton']
          : ['skeleton', 'goblin'];
    for (const t of types) {
      const x = boss.pos.x + (Math.random() - 0.5) * 6;
      const z = boss.pos.z + (Math.random() - 0.5) * 6;
      try {
        this.enemies.push(new Monster(this.engine.scene, t, x, z, 1 + this.dungeon.difficulty * 0.1));
      } catch (_) { /* */ }
    }
    this.ui.toast('Minions summoned!', 1000);
  }

  _cleanupDead() {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        this._onEnemyKilled(e);
        e.cleanup();
        this.enemies.splice(i, 1);
      }
    }
    for (let i = this.soldiers.length - 1; i >= 0; i--) {
      if (!this.soldiers[i].alive) {
        this.soldiers[i].cleanup();
        this.soldiers.splice(i, 1);
      }
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      if (!this.coins[i].alive) this.coins.splice(i, 1);
    }
  }

  _onEnemyKilled(e) {
    this.save.kills++;
    this.player.kills++;
    const leveled = this.player.addExp(e.xp || 10);
    this.pendingLevelUps += leveled;

    const [cmin, cmax] = e.coinRange || [2, 5];
    const count = Math.floor(cmin + Math.random() * (cmax - cmin + 1));
    const coinValue = Math.max(1, Math.round(count * this.player.stats.coinMult));
    // Drop several coin pickups
    const drops = Math.min(8, Math.max(1, Math.floor(coinValue / 2)));
    const each = Math.max(1, Math.floor(coinValue / drops));
    for (let i = 0; i < drops; i++) {
      const ox = (Math.random() - 0.5) * 2;
      const oz = (Math.random() - 0.5) * 2;
      this.coins.push(new Coin(this.engine.scene, e.pos.x + ox, e.pos.z + oz, each));
    }
    audio.play('death');
  }

  _onBossDefeated() {
    this.phase = 'clear';
    this.save.bossesKilled++;
    if (this.player.damageTakenThisBoss <= 0) this.save.flawlessBoss = true;

    if (!this.save.cleared.includes(this.dungeon.id)) {
      this.save.cleared.push(this.dungeon.id);
    }
    const dungeonIndex = DUNGEONS.findIndex((d) => d.id === this.dungeon.id);
    if (dungeonIndex + 1 >= this.save.unlockedDungeon) {
      this.save.unlockedDungeon = Math.min(DUNGEONS.length, dungeonIndex + 2);
    }

    // Spawn chest
    this.chest = new RewardChest(this.engine.scene, this.boss?.pos.x || 0, this.boss?.pos.z || 0);
    this.chest.open();

    audio.play('victory');
    audio.playMusic('menu');

    const rewards = this._generateRewards();
    this.state = STATE.REWARD;
    this.save.runInProgress = null;

    this.ui.showRewards('VICTORY!', rewards, () => {
      this._applyRewards(rewards);
      this._checkAchievements();
      SaveSystem.save(this.save);
      this.ui.showScreen('upgrade');
      this.ui.renderUpgrades(this.save, (id, cost) => this._buyUpgrade(id, cost));
      this.state = STATE.MENU;
      this._cleanupRun(false);
      this.engine.clearScene();
      this.menuScene = new MenuScene(this.engine);
      this.menuScene.build();
    });
  }

  _generateRewards() {
    const rewards = [];
    const coinReward = Math.floor((80 + this.dungeon.difficulty * 40 + this.player.level * 10) * this.player.stats.coinMult);
    rewards.push({ type: 'coins', name: `${coinReward} Coins`, icon: '🪙', rarity: 'common', amount: coinReward });

    const gemReward = 1 + Math.floor(this.dungeon.difficulty / 2) + (Math.random() < 0.3 ? 1 : 0);
    rewards.push({ type: 'gems', name: `${gemReward} Rare Gems`, icon: '💎', rarity: 'epic', amount: gemReward });

    const materials = Math.floor(3 + this.dungeon.difficulty * 2);
    rewards.push({ type: 'materials', name: `${materials} Materials`, icon: '📦', rarity: 'rare', amount: materials });

    // Equipment drops
    const drops = 1 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < drops; i++) {
      const item = rollItem(this.player.stats.luck);
      rewards.push({ type: 'item', name: item.name, icon: item.icon, rarity: item.rarity, item });
      if (item.rarity === 'mythic') this.save.mythicFound = true;
    }
    return rewards;
  }

  _applyRewards(rewards) {
    for (const r of rewards) {
      if (r.type === 'coins') this.save.totalCoins += r.amount;
      if (r.type === 'gems') this.save.gems += r.amount;
      if (r.type === 'item' && r.item) this.save.inventory.push(r.item);
    }
  }

  _buyUpgrade(id, cost) {
    if (this.save.gems < cost) return;
    const lv = this.save.permanentLevels[id] || 0;
    this.save.gems -= cost;
    this.save.permanentLevels[id] = lv + 1;
    SaveSystem.save(this.save);
    audio.play('levelup');
    this.ui.renderUpgrades(this.save, (i, c) => this._buyUpgrade(i, c));
    this.ui.toast('Upgraded!');
  }

  _equipAction(action, arg) {
    if (action === 'equip') {
      const item = this.save.inventory[arg];
      if (!item) return;
      const prev = this.save.equipment[item.slot];
      this.save.equipment[item.slot] = item;
      this.save.inventory.splice(arg, 1);
      if (prev) this.save.inventory.push(prev);
      SaveSystem.save(this.save);
      this.ui.renderEquipment(this.save, (a, b) => this._equipAction(a, b));
      this.ui.toast(`Equipped ${item.name}`);
    } else if (action === 'unequip') {
      const item = this.save.equipment[arg];
      if (!item) return;
      this.save.equipment[arg] = null;
      this.save.inventory.push(item);
      SaveSystem.save(this.save);
      this.ui.renderEquipment(this.save, (a, b) => this._equipAction(a, b));
    }
  }

  _checkAchievements() {
    const stats = {
      kills: this.save.kills,
      bossesKilled: this.save.bossesKilled,
      soldiersSummoned: this.save.soldiersSummoned,
      totalCoins: this.save.totalCoins,
      inventoryCount: this.save.inventory.length + Object.values(this.save.equipment).filter(Boolean).length,
      mythicFound: this.save.mythicFound,
      cleared: this.save.cleared,
      flawlessBoss: this.save.flawlessBoss,
      golemSummoned: this.save.golemSummoned,
    };
    for (const a of ACHIEVEMENTS) {
      if (!this.save.achievements.includes(a.id) && a.check(stats)) {
        this.save.achievements.push(a.id);
        this.ui.toast(`Achievement: ${a.name}`);
        this.save.gems += 1;
      }
    }
  }

  _onPlayerDeath() {
    this.state = STATE.DEAD;
    audio.play('death');
    const coinsKept = Math.floor((this.player?.coins || 0) * 0.3);
    this.save.totalCoins += coinsKept;
    this.save.runInProgress = null;
    SaveSystem.save(this.save);

    this.ui.showRewards('DEFEATED', [
      { name: `${coinsKept} Coins Kept`, icon: '🪙', rarity: 'common' },
      { name: 'Return stronger!', icon: '💪', rarity: 'rare' },
    ], () => {
      this.showMainMenu();
    });
  }

  _cleanupRun(keepSave = true) {
    this.combat.clear();
    for (const e of this.enemies) e.cleanup?.();
    for (const s of this.soldiers) s.cleanup?.();
    for (const c of this.coins) c.cleanup?.();
    this.chest?.cleanup?.();
    this.world?.destroy?.();
    this.enemies = [];
    this.soldiers = [];
    this.coins = [];
    this.player = null;
    this.boss = null;
    this.world = null;
    this.chest = null;
  }
}
