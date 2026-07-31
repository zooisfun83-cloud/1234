import * as THREE from 'three';
import { createHealthBar } from '../core/MeshFactory.js';

let _nextId = 1;

export class Entity {
  constructor(mesh, opts = {}) {
    this.id = _nextId++;
    this.mesh = mesh;
    this.alive = true;
    this.hp = opts.hp ?? 100;
    this.maxHp = opts.maxHp ?? this.hp;
    this.damage = opts.damage ?? 10;
    this.speed = opts.speed ?? 4;
    this.radius = opts.radius ?? 0.5;
    this.team = opts.team ?? 'neutral';
    this.pos = new THREE.Vector3(opts.x || 0, 0, opts.z || 0);
    this.vel = new THREE.Vector3();
    this.facing = 0;
    this.invuln = 0;
    this.slow = 1;
    this.hitFlash = 0;
    this.showHpBar = opts.showHpBar !== false;
    this.hpBar = null;

    if (this.mesh) {
      this.mesh.position.copy(this.pos);
      if (this.showHpBar && this.team !== 'player') {
        this.hpBar = createHealthBar();
        this.hpBar.position.y = (opts.hpBarY || 2.2);
        this.mesh.add(this.hpBar);
      }
    }
  }

  setPosition(x, z) {
    this.pos.set(x, 0, z);
    if (this.mesh) this.mesh.position.set(x, 0, z);
  }

  takeDamage(amount, opts = {}) {
    if (!this.alive || this.invuln > 0) return 0;
    const dmg = Math.max(1, Math.round(amount));
    this.hp -= dmg;
    this.hitFlash = 0.15;
    this.updateHpBar();
    if (opts.knockback && opts.from) {
      const dir = this.pos.clone().sub(opts.from).setY(0);
      if (dir.lengthSq() > 0.01) {
        dir.normalize().multiplyScalar(opts.knockback);
        this.pos.add(dir);
      }
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.alive = false;
      this.onDeath();
    }
    return dmg;
  }

  heal(amount) {
    if (!this.alive) return 0;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.updateHpBar();
    return this.hp - before;
  }

  updateHpBar() {
    if (!this.hpBar) return;
    const ratio = Math.max(0, this.hp / this.maxHp);
    const fill = this.hpBar.userData.fill;
    if (fill) {
      fill.scale.x = Math.max(0.01, ratio);
      fill.position.x = -0.58 * (1 - ratio);
      fill.material.color.setHex(ratio > 0.5 ? 0x44cc55 : ratio > 0.25 ? 0xcccc44 : 0xcc3333);
    }
    this.hpBar.visible = ratio < 1;
  }

  onDeath() {}

  distanceTo(other) {
    return this.pos.distanceTo(other.pos);
  }

  lookAt(target) {
    const dx = target.x - this.pos.x;
    const dz = target.z - this.pos.z;
    if (dx * dx + dz * dz > 0.001) {
      this.facing = Math.atan2(dx, dz);
      if (this.mesh) this.mesh.rotation.y = this.facing;
    }
  }

  moveToward(target, speed, dt, mapSize, mapWidth) {
    const dx = target.x - this.pos.x;
    const dz = target.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return false;
    const sp = speed * this.slow * dt;
    const nx = this.pos.x + (dx / dist) * Math.min(sp, dist);
    const nz = this.pos.z + (dz / dist) * Math.min(sp, dist);
    const halfZ = (mapSize || 50) * 0.5 - 1;
    const halfX = ((mapWidth || mapSize || 50) * 0.5) - 1;
    this.pos.x = THREE.MathUtils.clamp(nx, -halfX, halfX);
    this.pos.z = THREE.MathUtils.clamp(nz, -halfZ, halfZ);
    this.lookAt(target);
    return true;
  }

  syncMesh(dt, time) {
    if (!this.mesh) return;
    this.mesh.position.x = this.pos.x;
    this.mesh.position.z = this.pos.z;
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.mesh.traverse((c) => {
        if (c.isMesh && c.material && c.material.emissive) {
          if (c.userData.baseEmissive === undefined) {
            c.userData.baseEmissive = c.material.emissive.getHex();
            c.userData.baseEmissiveIntensity = c.material.emissiveIntensity ?? 0;
          }
          if (this.hitFlash > 0) {
            c.material.emissive.setHex(0xff2222);
            c.material.emissiveIntensity = Math.max(c.userData.baseEmissiveIntensity, 0.6);
          } else {
            c.material.emissive.setHex(c.userData.baseEmissive);
            c.material.emissiveIntensity = c.userData.baseEmissiveIntensity;
          }
        }
      });
    }
    if (this.hpBar) {
      this.hpBar.quaternion.copy(this.mesh.parent?.parent?.quaternion || new THREE.Quaternion());
      // Face camera roughly — billboard via engine later; simple up-facing
      this.hpBar.lookAt(
        this.mesh.position.x + 20,
        this.mesh.position.y + 24,
        this.mesh.position.z + 20
      );
    }
    if (this.invuln > 0) this.invuln -= dt;
  }

  dispose(scene) {
    if (this.mesh && scene) scene.remove(this.mesh);
    this.alive = false;
  }
}
