import * as THREE from 'three';
import { Entity } from './Entity.js';
import { createMonsterMesh, animateCharacter, createWarningCircle } from '../core/MeshFactory.js';
import { MONSTERS, BOSSES, MINI_BOSSES } from '../data/Monsters.js';
import { skillMeta } from '../data/BossSkills.js';

export function getMonsterDef(id) {
  return MONSTERS[id] || MINI_BOSSES[id] || BOSSES[id];
}

export class Monster extends Entity {
  constructor(scene, typeId, x, z, difficultyScale = 1) {
    const def = getMonsterDef(typeId);
    if (!def) throw new Error('Unknown monster ' + typeId);
    const mesh = createMonsterMesh(typeId, def);
    const hp = Math.floor(def.hp * difficultyScale);
    super(mesh, {
      hp, maxHp: hp,
      damage: Math.floor(def.damage * (0.85 + difficultyScale * 0.15)),
      speed: def.speed,
      radius: 0.5 * (def.scale || 1),
      team: 'enemy',
      x, z,
      hpBarY: 1.8 * (def.scale || 1) + 0.4,
    });
    this.def = def;
    this.typeId = typeId;
    this.scene = scene;
    this.ai = def.ai;
    this.attackRange = def.attackRange;
    this.attackCd = 0;
    this.attackCooldown = def.attackCooldown;
    this.aggroRange = def.aggroRange;
    this.state = 'idle';
    this.stateTimer = 0;
    this.patrolTarget = new THREE.Vector3(x + (Math.random() - 0.5) * 8, 0, z + (Math.random() - 0.5) * 8);
    this.chargeTarget = null;
    this.patternIndex = 0;
    this.patternTimer = 0;
    this.warnings = [];
    this.projectiles = [];
    this.isBoss = !!def.patterns;
    this.isElite = !!def.elite;
    this.isMiniBoss = !!def.miniBoss;
    this.xp = def.exp;
    this.coinRange = def.coins;
    scene.add(mesh);
    this.setPosition(x, z);
  }

  update(dt, player, allies, mapSize, combat, mapWidth) {
    if (!this.alive) return;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.stateTimer -= dt;
    this.patternTimer -= dt;

    const dist = this.distanceTo(player);
    const aggro = dist < this.aggroRange || this.isBoss;
    const mw = mapWidth || mapSize;

    if (this.isBoss) {
      this._updateBoss(dt, player, mapSize, combat, mw);
    } else {
      switch (this.ai) {
        case 'wander_chase': this._aiWanderChase(dt, player, dist, aggro, mapSize, combat, mw); break;
        case 'flank': this._aiFlank(dt, player, dist, aggro, mapSize, combat, mw); break;
        case 'ranged_kite': this._aiRanged(dt, player, dist, aggro, mapSize, combat, mw); break;
        case 'swarm': this._aiSwarm(dt, player, dist, aggro, mapSize, combat, mw); break;
        case 'charge': this._aiCharge(dt, player, dist, aggro, mapSize, combat, mw); break;
        case 'caster': this._aiCaster(dt, player, dist, aggro, mapSize, combat, mw); break;
        default: this._aiWanderChase(dt, player, dist, aggro, mapSize, combat, mw);
      }
    }

    // Update warnings
    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const w = this.warnings[i];
      w.timer -= dt;
      if (w.mesh) w.mesh.material.opacity = 0.3 + Math.sin(w.timer * 12) * 0.25;
      if (w.timer <= 0) {
        if (w.onTrigger) w.onTrigger();
        if (w.mesh) this.scene.remove(w.mesh);
        this.warnings.splice(i, 1);
      }
    }

    const moving = this.vel.lengthSq() > 0.01 || this.state === 'chase' || this.state === 'charge';
    animateCharacter(this.mesh, performance.now() / 1000, moving, this.attackCd > this.attackCooldown * 0.7);
    this.syncMesh(dt);

    // Boss aura spin
    const aura = this.mesh.getObjectByName('aura');
    if (aura) aura.rotation.z += dt;
  }

  _tryMelee(player, combat) {
    if (this.attackCd > 0) return;
    if (this.distanceTo(player) <= this.attackRange) {
      this.attackCd = this.attackCooldown;
      this.lookAt(player.pos);
      combat.damageEntity(player, this.damage, { from: this.pos, knockback: 0.8, source: 'monster' });
    }
  }

  _aiWanderChase(dt, player, dist, aggro, mapSize, combat, mw) {
    if (aggro) {
      this.state = 'chase';
      if (dist > this.attackRange * 0.85) {
        this.moveToward(player.pos, this.speed, dt, mapSize, mw);
      } else {
        this._tryMelee(player, combat);
      }
    } else {
      this.state = 'patrol';
      if (!this.moveToward(this.patrolTarget, this.speed * 0.5, dt, mapSize, mw) || this.stateTimer <= 0) {
        this.patrolTarget.set(
          this.pos.x + (Math.random() - 0.5) * 10,
          0,
          this.pos.z + (Math.random() - 0.5) * 10
        );
        this.stateTimer = 2 + Math.random() * 2;
      }
    }
  }

  _aiFlank(dt, player, dist, aggro, mapSize, combat, mw) {
    if (!aggro) return this._aiWanderChase(dt, player, dist, aggro, mapSize, combat, mw);
    const angle = Math.atan2(this.pos.x - player.pos.x, this.pos.z - player.pos.z) + 1.2;
    const target = new THREE.Vector3(
      player.pos.x + Math.sin(angle) * this.attackRange * 0.9,
      0,
      player.pos.z + Math.cos(angle) * this.attackRange * 0.9
    );
    if (dist > this.attackRange) this.moveToward(target, this.speed, dt, mapSize, mw);
    else this._tryMelee(player, combat);
  }

  _aiRanged(dt, player, dist, aggro, mapSize, combat, mw) {
    if (!aggro) return;
    if (dist < 4) {
      const away = this.pos.clone().sub(player.pos).setY(0).normalize();
      const flee = this.pos.clone().add(away.multiplyScalar(5));
      this.moveToward(flee, this.speed, dt, mapSize, mw);
    } else if (dist > this.attackRange * 0.9) {
      this.moveToward(player.pos, this.speed * 0.7, dt, mapSize, mw);
    }
    if (this.attackCd <= 0 && dist < this.attackRange) {
      this.attackCd = this.attackCooldown;
      this.lookAt(player.pos);
      combat.spawnProjectile(this, player.pos, this.damage, 0xffcccc, 14);
    }
  }

  _aiSwarm(dt, player, dist, aggro, mapSize, combat, mw) {
    if (!aggro) return this._aiWanderChase(dt, player, dist, false, mapSize, combat, mw);
    this.moveToward(player.pos, this.speed * 1.15, dt, mapSize, mw);
    this._tryMelee(player, combat);
  }

  _aiCharge(dt, player, dist, aggro, mapSize, combat, mw) {
    if (!aggro) return;
    if (this.state === 'charging' && this.chargeTarget) {
      this.moveToward(this.chargeTarget, this.speed * 2.2, dt, mapSize, mw);
      if (this.distanceTo({ pos: this.chargeTarget }) < 1 || this.stateTimer <= 0) {
        this.state = 'chase';
        this._tryMelee(player, combat);
      }
      return;
    }
    if (dist > 6 && this.attackCd <= 0) {
      this.state = 'charging';
      this.chargeTarget = player.pos.clone();
      this.stateTimer = 1.2;
      this.attackCd = this.attackCooldown;
      this._warn(player.pos.x, player.pos.z, 2.0, 0.6);
    } else if (dist > this.attackRange) {
      this.moveToward(player.pos, this.speed, dt, mapSize, mw);
    } else {
      this._tryMelee(player, combat);
    }
  }

  _aiCaster(dt, player, dist, aggro, mapSize, combat, mw) {
    if (!aggro) return;
    if (dist < 5) {
      const away = this.pos.clone().sub(player.pos).normalize();
      this.moveToward(this.pos.clone().add(away.multiplyScalar(4)), this.speed, dt, mapSize, mw);
    } else if (dist > 9) {
      this.moveToward(player.pos, this.speed * 0.6, dt, mapSize, mw);
    }
    if (this.attackCd <= 0 && dist < this.attackRange) {
      this.attackCd = this.attackCooldown;
      this.lookAt(player.pos);
      if (this.def.aoe) {
        const tx = player.pos.x, tz = player.pos.z;
        this._warn(tx, tz, 2.5, 0.9, () => {
          if (player.alive && player.pos.distanceTo(new THREE.Vector3(tx, 0, tz)) < 2.5) {
            combat.damageEntity(player, this.damage * 1.3, { source: 'aoe' });
          }
          combat.spawnAoeFx(tx, tz, 2.5, 0xaa44ff);
        });
      } else {
        combat.spawnProjectile(this, player.pos, this.damage, 0xaa66ff, 12);
      }
    }
  }

  _updateBoss(dt, player, mapSize, combat, mw) {
    if (this.distanceTo(player) > this.attackRange * 0.7) {
      this.moveToward(player.pos, this.speed, dt, mapSize, mw);
    }
    if (this.patternTimer > 0) return;
    const patterns = this.def.patterns || ['slam'];
    const pattern = patterns[this.patternIndex % patterns.length];
    this.patternIndex++;
    this.patternTimer = 2.4 + Math.random() * 1.4;
    const meta = skillMeta(pattern);
    combat.onBossSkill?.(meta.name, this.def.name);
    this._execPattern(pattern, player, combat, mapSize, meta.color);
  }

  _aoeAt(combat, player, x, z, r, dmg, color, knockback = 0) {
    this._warn(x, z, r, 0.85, () => {
      if (player.alive && player.pos.distanceTo(new THREE.Vector3(x, 0, z)) < r) {
        combat.damageEntity(player, dmg, { knockback, from: this.pos });
      }
      combat.spawnAoeFx(x, z, r, color);
      combat.shake(0.35);
    });
  }

  _slowPlayer(player, amount, ms) {
    player.slow = Math.min(player.slow, amount);
    setTimeout(() => { if (player) player.slow = 1; }, ms);
  }

  _ringShots(combat, player, count, color, dmgScale = 0.7, speed = 11) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const t = new THREE.Vector3(
        this.pos.x + Math.sin(a) * 12,
        0,
        this.pos.z + Math.cos(a) * 12
      );
      combat.spawnProjectile(this, t, this.damage * dmgScale, color, speed);
    }
  }

  _fanShots(combat, player, count, color, spread = 0.9) {
    const base = Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * (spread / Math.max(1, count - 1));
      const t = new THREE.Vector3(
        this.pos.x + Math.sin(a) * 14,
        0,
        this.pos.z + Math.cos(a) * 14
      );
      combat.spawnProjectile(this, t, this.damage * 0.75, color, 13);
    }
  }

  _rain(combat, player, n, r, color, delayStep = 0.12) {
    const px = player.pos.x;
    const pz = player.pos.z;
    for (let i = 0; i < n; i++) {
      const tx = px + (Math.random() - 0.5) * 12;
      const tz = pz + (Math.random() - 0.5) * 12;
      this._warn(tx, tz, r, 0.7 + i * delayStep, () => {
        if (player.alive && player.pos.distanceTo(new THREE.Vector3(tx, 0, tz)) < r) {
          combat.damageEntity(player, this.damage * 0.9, {});
        }
        combat.spawnAoeFx(tx, tz, r, color);
      });
    }
  }

  _lineStrike(combat, player, color, width = 1.8) {
    const dx = player.pos.x - this.pos.x;
    const dz = player.pos.z - this.pos.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dx / len;
    const nz = dz / len;
    for (let i = 1; i <= 5; i++) {
      const x = this.pos.x + nx * i * 2.4;
      const z = this.pos.z + nz * i * 2.4;
      this._warn(x, z, width, 0.45 + i * 0.08, () => {
        if (player.alive && player.pos.distanceTo(new THREE.Vector3(x, 0, z)) < width) {
          combat.damageEntity(player, this.damage * 1.1, { knockback: 1.2, from: this.pos });
        }
        combat.spawnAoeFx(x, z, width, color);
      });
    }
  }

  _execPattern(pattern, player, combat, mapSize, color = 0xff6688) {
    const px = player.pos.x;
    const pz = player.pos.z;
    const dmg = this.damage;

    switch (pattern) {
      case 'slam':
      case 'canopy_crush':
      case 'shield_bash':
      case 'freeze_slam':
        this._aoeAt(combat, player, px, pz, pattern === 'freeze_slam' ? 4 : 3.5, dmg * 1.5, color, 2);
        if (pattern === 'freeze_slam') {
          this._warn(px, pz, 4, 1.0, () => this._slowPlayer(player, 0.25, 2500));
        }
        break;

      case 'vine_snare':
      case 'web_trap':
      case 'poison_mire':
      case 'toxic_cloud':
        this._warn(px, pz, 3.2, 1.0, () => {
          if (player.alive && player.pos.distanceTo(new THREE.Vector3(px, 0, pz)) < 3.2) {
            combat.damageEntity(player, dmg * 0.9, {});
            this._slowPlayer(player, pattern === 'web_trap' ? 0.2 : 0.35, 2800);
          }
          combat.spawnAoeFx(px, pz, 3.2, color);
        });
        break;

      case 'root_wave':
      case 'sandstorm':
      case 'blizzard':
      case 'void_nova':
      case 'crystal_nova':
      case 'hellfire_ring':
      case 'jade_pulse':
      case 'crimson_wave':
      case 'thunder_clap': {
        const r = pattern === 'abyss_collapse' ? 7 : pattern === 'void_nova' ? 5.5 : 5;
        this._warn(this.pos.x, this.pos.z, r, 1.15, () => {
          if (this.distanceTo(player) < r) {
            combat.damageEntity(player, dmg * (pattern === 'hellfire_ring' ? 1.35 : 1.05), {});
            if (pattern === 'blizzard' || pattern === 'sandstorm') this._slowPlayer(player, 0.4, 2200);
          }
          combat.spawnAoeFx(this.pos.x, this.pos.z, r, color);
          combat.shake(0.5);
        });
        break;
      }

      case 'abyss_collapse':
        this._warn(this.pos.x, this.pos.z, 7.5, 1.6, () => {
          if (this.distanceTo(player) < 7.5) {
            combat.damageEntity(player, dmg * 1.6, { knockback: 2.5, from: this.pos });
          }
          combat.spawnAoeFx(this.pos.x, this.pos.z, 7.5, color);
          combat.shake(1.0);
        });
        break;

      case 'dash_strike':
        this._warn(px, pz, 2.6, 0.65, () => {
          this.setPosition(px + (Math.random() - 0.5), pz + (Math.random() - 0.5));
          combat.damageEntity(player, dmg * 1.25, { knockback: 1.6, from: this.pos });
          combat.spawnAoeFx(px, pz, 2.6, color);
        });
        break;

      case 'teleport_strike':
      case 'mirror_split': {
        const spots = pattern === 'mirror_split'
          ? [[px + 3, pz], [px - 3, pz], [px, pz]]
          : [[px, pz]];
        spots.forEach(([x, z], i) => {
          this._warn(x, z, 2.2, 0.55 + i * 0.15, () => {
            if (i === spots.length - 1) this.setPosition(x, z);
            if (player.alive && player.pos.distanceTo(new THREE.Vector3(x, 0, z)) < 2.2) {
              combat.damageEntity(player, dmg * 1.15, { knockback: 1.2, from: this.pos });
            }
            combat.spawnAoeFx(x, z, 2.2, color);
          });
        });
        break;
      }

      case 'spore_burst':
      case 'shadow_blades':
      case 'scarab_swarm':
      case 'feather_storm':
      case 'pixie_barrage':
      case 'bone_spiral':
      case 'astral_orbs':
      case 'reflect_shard':
        this._ringShots(combat, player, pattern === 'bone_spiral' ? 8 : 6, color, 0.65, 10);
        break;

      case 'thorn_barrage':
      case 'venom_spit':
      case 'fire_breath':
      case 'hydra_breath':
      case 'curse_beam':
      case 'screech':
        this._fanShots(combat, player, pattern === 'hydra_breath' ? 7 : 5, color, pattern === 'fire_breath' ? 0.7 : 1.0);
        break;

      case 'ice_lance':
      case 'prism_beam':
      case 'heaven_ray':
      case 'tentacle_lash':
      case 'tidal_crash':
      case 'scythe_sweep':
        this._lineStrike(combat, player, color, pattern === 'scythe_sweep' ? 2.4 : 1.7);
        break;

      case 'rock_fall':
      case 'ice_shards':
      case 'lava_pool':
      case 'eruption':
      case 'meteor_rain':
      case 'plague_rain':
      case 'stone_barrage':
      case 'spring_trap':
        this._rain(combat, player, pattern === 'meteor_rain' ? 6 : 4, pattern === 'lava_pool' ? 2.6 : 2.2, color);
        break;

      case 'quake_stomp':
        for (let ring = 1; ring <= 3; ring++) {
          const r = ring * 2.2;
          this._warn(this.pos.x, this.pos.z, r, 0.5 + ring * 0.25, () => {
            const dist = this.distanceTo(player);
            if (dist < r && dist > r - 2.2) {
              combat.damageEntity(player, dmg * 1.1, { knockback: 1.5, from: this.pos });
            }
            combat.spawnAoeFx(this.pos.x, this.pos.z, r, color);
            combat.shake(0.4);
          });
        }
        break;

      case 'whirlpool':
      case 'moon_song':
      case 'idol_curse':
      case 'fairy_dust':
        this._warn(px, pz, 4, 1.1, () => {
          if (player.alive && player.pos.distanceTo(new THREE.Vector3(px, 0, pz)) < 4) {
            combat.damageEntity(player, dmg, {});
            // Pull toward boss
            const pull = this.pos.clone().sub(player.pos).setY(0).normalize().multiplyScalar(1.8);
            player.pos.x += pull.x;
            player.pos.z += pull.z;
            this._slowPlayer(player, pattern === 'fairy_dust' ? 0.45 : 0.3, 2000);
          }
          combat.spawnAoeFx(px, pz, 4, color);
        });
        break;

      case 'desert_tomb':
        for (const [ox, oz] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
          this._aoeAt(combat, player, px + ox, pz + oz, 1.8, dmg * 0.85, color, 0.5);
        }
        break;

      case 'void_rift': {
        const a = Math.random() * Math.PI * 2;
        const x1 = px + Math.cos(a) * 5;
        const z1 = pz + Math.sin(a) * 5;
        const x2 = px - Math.cos(a) * 5;
        const z2 = pz - Math.sin(a) * 5;
        this._aoeAt(combat, player, x1, z1, 2.5, dmg * 1.2, color, 1);
        this._aoeAt(combat, player, x2, z2, 2.5, dmg * 1.2, color, 1);
        break;
      }

      case 'chain_lightning': {
        let tx = px;
        let tz = pz;
        for (let i = 0; i < 4; i++) {
          const x = tx;
          const z = tz;
          this._warn(x, z, 2.0, 0.4 + i * 0.2, () => {
            if (player.alive && player.pos.distanceTo(new THREE.Vector3(x, 0, z)) < 2.5) {
              combat.damageEntity(player, dmg * 0.8, {});
            }
            combat.spawnAoeFx(x, z, 2.0, color);
          });
          tx += (Math.random() - 0.5) * 4;
          tz += (Math.random() - 0.5) * 4;
        }
        break;
      }

      case 'death_bolt':
        combat.spawnProjectile(this, player.pos, dmg * 1.4, color, 9);
        this._fanShots(combat, player, 3, color, 0.5);
        break;

      case 'gear_crush':
        this._warn(px, pz, 3.0, 1.35, () => {
          if (player.alive && player.pos.distanceTo(new THREE.Vector3(px, 0, pz)) < 3) {
            combat.damageEntity(player, dmg * 1.7, { knockback: 2, from: this.pos });
          }
          combat.spawnAoeFx(px, pz, 3, color);
          combat.shake(0.7);
        });
        break;

      case 'iron_volley':
        for (let i = 0; i < 8; i++) {
          setTimeout(() => {
            if (!this.alive || !player.alive) return;
            combat.spawnProjectile(this, player.pos, dmg * 0.55, color, 16);
          }, i * 90);
        }
        break;

      case 'blood_rite':
        this.heal(this.maxHp * 0.04);
        this._warn(this.pos.x, this.pos.z, 4.5, 1.0, () => {
          if (this.distanceTo(player) < 4.5) {
            combat.damageEntity(player, dmg * 1.2, {});
            this.heal(dmg * 0.3);
          }
          combat.spawnAoeFx(this.pos.x, this.pos.z, 4.5, color);
        });
        break;

      case 'summon_slimes':
      case 'mummy_summon':
      case 'summon_knights':
      case 'egg_sac_summon':
        combat.bossSummon(this, pattern);
        break;

      default:
        this._aoeAt(combat, player, px, pz, 3, dmg, color, 1);
    }
  }

  _warn(x, z, radius, delay, onTrigger) {
    const mesh = createWarningCircle(radius);
    mesh.position.set(x, 0.08, z);
    this.scene.add(mesh);
    this.warnings.push({ mesh, timer: delay, onTrigger });
  }

  onDeath() {
    for (const w of this.warnings) {
      if (w.mesh) this.scene.remove(w.mesh);
    }
    this.warnings = [];
  }

  cleanup() {
    this.onDeath();
    if (this.mesh) this.scene.remove(this.mesh);
  }
}
