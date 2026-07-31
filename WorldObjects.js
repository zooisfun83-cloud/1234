import * as THREE from 'three';
import { createCoin, createAltar, createProjectile, createChest } from '../core/MeshFactory.js';
import { ALTAR_PACKAGES } from '../data/Soldiers.js';

export class Coin {
  constructor(scene, x, z, value = 1) {
    this.scene = scene;
    this.mesh = createCoin();
    this.pos = new THREE.Vector3(x, 0, z);
    this.mesh.position.set(x, 0.4, z);
    this.value = value;
    this.alive = true;
    this.magnet = false;
    this.bob = Math.random() * Math.PI * 2;
    scene.add(this.mesh);
  }

  update(dt, player) {
    if (!this.alive) return;
    this.bob += dt * 4;
    this.mesh.position.y = 0.4 + Math.sin(this.bob) * 0.15;
    this.mesh.rotation.z += dt * 3;

    const dist = this.pos.distanceTo(player.pos);
    if (dist < player.stats.pickupRange) this.magnet = true;

    if (this.magnet) {
      const dir = player.pos.clone().sub(this.pos).setY(0);
      const len = dir.length() || 1;
      const speed = 14 + (player.stats.pickupRange - dist);
      this.pos.x += (dir.x / len) * speed * dt;
      this.pos.z += (dir.z / len) * speed * dt;
      this.mesh.position.x = this.pos.x;
      this.mesh.position.z = this.pos.z;
      if (dist < 0.8) {
        this.alive = false;
        player.coins += this.value;
        this.cleanup();
        return this.value;
      }
    }
    return 0;
  }

  cleanup() {
    if (this.mesh) this.scene.remove(this.mesh);
  }
}

export class Altar {
  constructor(scene, x, z, packageIndex, opts = {}) {
    this.pkg = opts.pkg || ALTAR_PACKAGES[packageIndex % ALTAR_PACKAGES.length];
    this.mesh = createAltar(packageIndex);
    this.pos = new THREE.Vector3(x, 0, z);
    this.mesh.position.set(x, 0, z);
    this.used = false;
    this.charges = opts.charges ?? 1;
    this.maxCharges = this.charges;
    this.bossAltar = !!opts.bossAltar;
    this.scene = scene;
    scene.add(this.mesh);
  }

  inRange(player) {
    return !this.used && this.charges > 0 && this.pos.distanceTo(player.pos) < 3.8;
  }

  update(time) {
    if (this.used) return;
    const gem = this.mesh.getObjectByName('gem');
    const ring = this.mesh.getObjectByName('ring');
    if (gem) {
      gem.position.y = 1.55 + Math.sin(time * 2) * 0.12;
      gem.rotation.y = time;
    }
    if (ring) ring.rotation.z = time * 0.6;
  }

  consumeCharge() {
    this.charges = Math.max(0, this.charges - 1);
    if (this.charges <= 0) {
      this.markUsed();
    } else {
      // Pulse remaining charge — keep usable
      const gem = this.mesh.getObjectByName('gem');
      if (gem?.material) {
        gem.material = gem.material.clone();
        gem.material.emissiveIntensity = 0.4 + this.charges * 0.2;
      }
    }
  }

  markUsed() {
    this.used = true;
    this.charges = 0;
    this.mesh.traverse((c) => {
      if (c.isMesh && c.material) {
        c.material = c.material.clone();
        c.material.color?.multiplyScalar?.(0.4);
        if (c.material.emissive) c.material.emissiveIntensity = 0;
      }
    });
  }

  cleanup() {
    this.scene.remove(this.mesh);
  }
}

export class Projectile {
  constructor(scene, from, to, damage, color, speed, team) {
    this.mesh = createProjectile(color, 0.18);
    this.pos = from.clone();
    this.pos.y = 1.0;
    this.mesh.position.copy(this.pos);
    const dir = to.clone().sub(from).setY(0).normalize();
    this.vel = dir.multiplyScalar(speed);
    this.damage = damage;
    this.team = team;
    this.alive = true;
    this.life = 2.5;
    this.scene = scene;
    this.pierce = 0;
    scene.add(this.mesh);
  }

  update(dt) {
    if (!this.alive) return;
    this.life -= dt;
    this.pos.addScaledVector(this.vel, dt);
    this.mesh.position.copy(this.pos);
    this.mesh.position.y = 1.0 + Math.sin(this.life * 10) * 0.05;
    if (this.life <= 0) this.alive = false;
  }

  cleanup() {
    this.scene.remove(this.mesh);
  }
}

export class RewardChest {
  constructor(scene, x, z) {
    this.mesh = createChest();
    this.pos = new THREE.Vector3(x, 0, z);
    this.mesh.position.set(x, 0, z);
    this.opened = false;
    this.scene = scene;
    scene.add(this.mesh);
  }

  open() {
    this.opened = true;
    const lid = this.mesh.getObjectByName('lid');
    if (lid) {
      lid.rotation.x = -1.2;
      lid.position.z = -0.3;
    }
  }

  cleanup() {
    this.scene.remove(this.mesh);
  }
}
