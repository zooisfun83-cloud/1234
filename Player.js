import * as THREE from 'three';
import { Entity } from './Entity.js';
import { createHumanoid, animateCharacter } from '../core/MeshFactory.js';
import { WEAPONS } from '../data/Weapons.js';
import { SKILLS, DEFAULT_LOADOUT } from '../data/Skills.js';

export function createRunStats(bonuses = {}) {
  return {
    maxHp: 140 + (bonuses.bonusMaxHp || 0),
    hp: 140 + (bonuses.bonusMaxHp || 0),
    damageMult: 1 + (bonuses.bonusDamageMult || 0),
    attackSpeedMult: 1 + (bonuses.bonusAttackSpeed || 0),
    moveSpeedMult: 1 + (bonuses.bonusMoveSpeed || 0),
    critChance: 0.08 + (bonuses.bonusCrit || 0),
    critDamage: 1.75,
    lifeSteal: 0,
    coinMult: 1 + (bonuses.bonusCoinMult || 0),
    soldierHpMult: 1 + (bonuses.bonusSoldierHp || 0),
    soldierDmgMult: 1 + (bonuses.bonusSoldierDmg || 0),
    skillDmgMult: 1 + (bonuses.bonusSkillDmg || 0),
    cooldownMult: 1,
    dashCooldownMult: 1,
    pickupRange: 3.5,
    damageReduction: 0,
    luck: bonuses.bonusLuck || 0,
    armor: 0,
  };
}

export class Player extends Entity {
  constructor(scene, equipment, bonuses, weaponId = 'sword') {
    const mesh = createHumanoid(0x4ecdc4, 1.05, { accent: 0x2a6a6a, helmet: true, helmetColor: 0x3a8a8a });
    super(mesh, { hp: 100, maxHp: 100, damage: 18, speed: 5.5, radius: 0.55, team: 'player', showHpBar: false });
    this.scene = scene;
    scene.add(mesh);

    this.stats = createRunStats(bonuses);
    this.applyEquipment(equipment);

    this.hp = this.stats.hp;
    this.maxHp = this.stats.maxHp;
    this.weapon = WEAPONS[weaponId] || WEAPONS.sword;
    this.attackTimer = 0;
    this.attacking = false;
    this.attackAnim = 0;
    this.level = 1;
    this.exp = 0;
    this.expToLevel = 40;
    this.coins = 0;
    this.shield = 0;
    this.shieldTimer = 0;
    this.dashing = false;
    this.dashTimer = 0;
    this.dashDir = new THREE.Vector3();
    this.skillCds = [0, 0, 0, 0];
    this.loadout = DEFAULT_LOADOUT.map((id) => SKILLS[id]);
    this.kills = 0;
    this.damageTakenThisBoss = 0;
    this.bossFight = false;
    this.aimPos = new THREE.Vector3();
    this._lastMove = new THREE.Vector3();

    // Weapon visual
    this.weaponMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 1.1),
      new THREE.MeshStandardMaterial({ color: this.weapon.color, flatShading: true, metalness: 0.5, roughness: 0.4 })
    );
    this.weaponMesh.position.set(0.45, 1.1, 0.3);
    mesh.add(this.weaponMesh);

    // Attack range indicator (follows aim / facing)
    this._rebuildRangeIndicator();
  }

  _rebuildRangeIndicator() {
    if (this.rangeIndicator) {
      this.mesh.remove(this.rangeIndicator);
      this.rangeIndicator.geometry.dispose();
      this.rangeIndicator.material.dispose();
    }
    if (this.aimGlow) {
      this.mesh.remove(this.aimGlow);
      this.aimGlow.geometry.dispose();
      this.aimGlow.material.dispose();
    }
    const w = this.weapon;
    const isRanged = w.pattern === 'projectile' || w.pattern === 'orb';
    const arc = isRanged ? Math.PI * 0.25 : (w.arc || Math.PI * 0.7);
    const visualRange = isRanged ? Math.min(w.range || 8, 5) : (w.range || 2.2);
    // Center arc on local +Z (character forward)
    this.rangeIndicator = new THREE.Mesh(
      new THREE.RingGeometry(0.45, visualRange, 48, 1, -Math.PI / 2 - arc * 0.5, arc),
      new THREE.MeshBasicMaterial({
        color: w.trailColor || 0x3ecf8e,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.rangeIndicator.rotation.x = -Math.PI / 2;
    this.rangeIndicator.position.y = 0.1;
    this.mesh.add(this.rangeIndicator);

    this.aimGlow = new THREE.Mesh(
      new THREE.RingGeometry(visualRange * 0.92, visualRange * 1.05, 48, 1, -Math.PI / 2 - arc * 0.5, arc),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.aimGlow.rotation.x = -Math.PI / 2;
    this.aimGlow.position.y = 0.11;
    this.mesh.add(this.aimGlow);
  }

  applyEquipment(equipment) {
    if (!equipment) return;
    for (const slot of Object.keys(equipment)) {
      const item = equipment[slot];
      if (!item?.stats) continue;
      for (const [k, v] of Object.entries(item.stats)) {
        if (k === 'maxHp') { this.stats.maxHp += v; this.stats.hp += v; }
        else if (k === 'damage') this.stats.damageMult += v / 50;
        else if (k === 'armor') this.stats.armor += v;
        else if (k === 'moveSpeed') this.stats.moveSpeedMult += v;
        else if (k === 'critChance') this.stats.critChance += v;
        else if (k === 'critDamage') this.stats.critDamage += v;
        else if (k === 'lifeSteal') this.stats.lifeSteal += v;
        else if (k === 'luck') this.stats.luck += v;
        else if (k === 'coinMult') this.stats.coinMult += v;
        else if (k === 'dodge') this.stats.dodge = (this.stats.dodge || 0) + v;
      }
      if (item.weaponId && slot === 'weapon') {
        this.weapon = WEAPONS[item.weaponId] || this.weapon;
        if (this.rangeIndicator) this._rebuildRangeIndicator();
      }
    }
  }

  get moveSpeed() {
    return this.speed * this.stats.moveSpeedMult;
  }

  get attackDamage() {
    return this.weapon.damage * this.stats.damageMult;
  }

  get attackInterval() {
    return 1 / (this.weapon.attackSpeed * this.stats.attackSpeedMult);
  }

  addExp(amount) {
    this.exp += amount;
    let leveled = 0;
    while (this.exp >= this.expToLevel) {
      this.exp -= this.expToLevel;
      this.level++;
      this.expToLevel = Math.floor(40 * Math.pow(1.35, this.level - 1));
      this.heal(this.maxHp * 0.25);
      leveled++;
    }
    return leveled;
  }

  update(dt, input, dungeon, engine) {
    if (!this.alive) return;

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shield = 0;
    }

    const mapLength = dungeon.mapLength || dungeon.mapSize || 70;
    const mapWidth = dungeon.mapWidth || dungeon.mapSize || 36;
    const halfZ = mapLength * 0.5 - 1;
    const halfX = mapWidth * 0.5 - 1;
    const camera = engine?.camera;

    // Aim toward mouse on desktop
    if (input.hasPointer && engine) {
      const hit = engine.screenToGround(input.pointerX, input.pointerY);
      if (hit) {
        this.aimPos.copy(hit);
        const dx = hit.x - this.pos.x;
        const dz = hit.z - this.pos.z;
        if (dx * dx + dz * dz > 0.04) {
          this.facing = Math.atan2(dx, dz);
          this.mesh.rotation.y = this.facing;
        }
      }
    }

    // Movement (camera-relative — W always goes "up" on screen)
    if (this.dashing) {
      this.dashTimer -= dt;
      this.pos.x = THREE.MathUtils.clamp(this.pos.x + this.dashDir.x * 22 * dt, -halfX, halfX);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z + this.dashDir.z * 22 * dt, -halfZ, halfZ);
      if (this.dashTimer <= 0) this.dashing = false;
    } else if (input.moving && camera) {
      const dir = input.getWorldMove(camera);
      this.pos.x = THREE.MathUtils.clamp(this.pos.x + dir.x * this.moveSpeed * dt, -halfX, halfX);
      this.pos.z = THREE.MathUtils.clamp(this.pos.z + dir.z * this.moveSpeed * dt, -halfZ, halfZ);
      this._lastMove.set(dir.x, 0, dir.z);
      if (!input.hasPointer) {
        this.facing = Math.atan2(dir.x, dir.z);
        this.mesh.rotation.y = this.facing;
      }
    }

    // Keep range indicator visible while aiming
    if (this.rangeIndicator) {
      this.rangeIndicator.material.opacity = this.attacking ? 0.55 : 0.34;
    }
    if (this.aimGlow) {
      this.aimGlow.material.opacity = this.attacking ? 0.35 : 0.16;
    }

    this.attackTimer = Math.max(0, this.attackTimer - dt);
    for (let i = 0; i < 4; i++) {
      this.skillCds[i] = Math.max(0, this.skillCds[i] - dt);
    }

    if (this.attackAnim > 0) {
      this.attackAnim -= dt;
      this.attacking = this.attackAnim > 0;
      if (this.weaponMesh) this.weaponMesh.rotation.x = -Math.sin((1 - this.attackAnim / 0.25) * Math.PI) * 1.2;
    } else if (this.weaponMesh) {
      this.weaponMesh.rotation.x = 0;
    }

    animateCharacter(this.mesh, performance.now() / 1000, input.moving && !this.dashing, this.attacking);
    this.syncMesh(dt);
  }

  tryAttack() {
    if (this.attackTimer > 0 || this.dashing || !this.alive) return false;
    this.attackTimer = this.attackInterval;
    this.attackAnim = 0.25;
    this.attacking = true;
    return true;
  }

  canSkill(i) {
    return this.alive && this.skillCds[i] <= 0;
  }

  useSkill(i) {
    if (!this.canSkill(i)) return null;
    const skill = this.loadout[i];
    let cd = skill.cooldown * this.stats.cooldownMult;
    if (i === 3) cd *= this.stats.dashCooldownMult;
    this.skillCds[i] = cd;
    return skill;
  }

  takeDamage(amount, opts = {}) {
    if (this.stats.dodge && Math.random() < this.stats.dodge) return 0;
    let dmg = amount * (1 - Math.min(0.6, this.stats.damageReduction + this.stats.armor * 0.01));
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, dmg);
      this.shield -= absorbed;
      dmg -= absorbed;
    }
    if (this.bossFight) this.damageTakenThisBoss += dmg;
    return super.takeDamage(dmg, opts);
  }

  startDash(dir) {
    this.dashing = true;
    this.dashTimer = 0.22;
    this.dashDir.copy(dir).setY(0);
    if (this.dashDir.lengthSq() < 0.01) {
      this.dashDir.set(Math.sin(this.facing), 0, Math.cos(this.facing));
    } else {
      this.dashDir.normalize();
    }
    this.invuln = 0.25;
  }
}
