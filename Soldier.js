import * as THREE from 'three';
import { Entity } from './Entity.js';
import { createSoldierMesh, animateCharacter, createProjectile } from '../core/MeshFactory.js';
import { SOLDIERS } from '../data/Soldiers.js';

export class Soldier extends Entity {
  constructor(scene, typeId, x, z, mults = {}) {
    const def = SOLDIERS[typeId];
    const hp = Math.floor(def.hp * (mults.hp || 1));
    const mesh = createSoldierMesh(typeId, def.color, def.scale);
    super(mesh, {
      hp, maxHp: hp,
      damage: Math.floor(def.damage * (mults.dmg || 1)),
      speed: def.speed,
      radius: 0.45 * def.scale,
      team: 'ally',
      x, z,
      hpBarY: 2.0 * def.scale,
    });
    this.def = def;
    this.typeId = typeId;
    this.scene = scene;
    this.attackRange = def.attackRange;
    this.attackCd = 0;
    this.attackCooldown = def.attackCooldown;
    this.lifetime = def.duration;
    this.followOffset = new THREE.Vector3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3);
    scene.add(mesh);
    this.setPosition(x, z);
  }

  update(dt, player, enemies, mapSize, combat, mapWidth) {
    if (!this.alive) return;
    this.lifetime -= dt;
    if (this.lifetime <= 0) {
      this.alive = false;
      return;
    }
    this.attackCd = Math.max(0, this.attackCd - dt);
    const mw = mapWidth || mapSize;

    let nearest = null;
    let nearestDist = Infinity;
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = this.distanceTo(e);
      if (d < nearestDist && d < 14) {
        nearestDist = d;
        nearest = e;
      }
    }

    if (nearest && nearestDist < 12) {
      if (nearestDist > this.attackRange * 0.85) {
        this.moveToward(nearest.pos, this.speed, dt, mapSize, mw);
      } else {
        this.lookAt(nearest.pos);
        this._attack(nearest, combat, player);
      }
    } else {
      const target = player.pos.clone().add(this.followOffset);
      const d = this.pos.distanceTo(target);
      if (d > 1.5) this.moveToward(target, this.speed, dt, mapSize, mw);
    }

    animateCharacter(this.mesh, performance.now() / 1000, true, this.attackCd > this.attackCooldown * 0.6);
    this.syncMesh(dt);

    // Fade when about to expire
    if (this.lifetime < 3 && this.mesh) {
      this.mesh.traverse((c) => {
        if (c.isMesh && c.material) {
          c.material.transparent = true;
          c.material.opacity = Math.max(0.2, this.lifetime / 3);
        }
      });
    }
  }

  _attack(target, combat, player) {
    if (this.attackCd > 0) return;
    this.attackCd = this.attackCooldown;
    const type = this.def.attackType;

    if (type === 'heal') {
      const healed = player.heal(this.def.healAmount || 20);
      if (healed > 0) combat.showHeal(player, healed);
      // Also heal nearby allies slightly via combat callback
      combat.soldierHeal?.(this.def.healAmount * 0.5);
      return;
    }

    if (type === 'ranged' || type === 'magic') {
      const color = type === 'magic' ? 0xaa66ff : 0x80ff80;
      combat.spawnProjectile(this, target.pos, this.damage, color, type === 'magic' ? 12 : 18);
      return;
    }

    if (type === 'smash') {
      combat.damageEntity(target, this.damage, { from: this.pos, knockback: 2.5 });
      combat.spawnAoeFx(this.pos.x, this.pos.z, 2.5, 0xaaaa66);
      // Splash
      for (const e of combat.getEnemies?.() || []) {
        if (e !== target && e.alive && this.distanceTo(e) < 2.5) {
          combat.damageEntity(e, this.damage * 0.5, { from: this.pos, knockback: 1 });
        }
      }
      return;
    }

    // melee
    combat.damageEntity(target, this.damage, { from: this.pos, knockback: 1 });
  }

  cleanup() {
    if (this.mesh) this.scene.remove(this.mesh);
  }
}
