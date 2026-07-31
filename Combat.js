import * as THREE from 'three';
import { Projectile } from '../entities/WorldObjects.js';
import { audio } from '../core/Audio.js';

/** Combat resolution, projectiles, polished VFX */
export class CombatSystem {
  constructor(engine, ui) {
    this.engine = engine;
    this.ui = ui;
    this.projectiles = [];
    this.fx = [];
    this._enemiesRef = () => [];
    this.soldierHeal = null;
    this.onPlayerDamaged = null;
  }

  setEnemySource(fn) { this._enemiesRef = fn; }
  getEnemies() { return this._enemiesRef(); }

  damageEntity(entity, amount, opts = {}) {
    if (!entity?.alive) return 0;
    const attacker = opts.attacker;
    let dmg = amount;
    let crit = false;

    if (attacker?.stats) {
      crit = Math.random() < attacker.stats.critChance;
      if (crit) dmg *= attacker.stats.critDamage;
      if (attacker.stats.skillDmgMult && opts.skill) dmg *= attacker.stats.skillDmgMult;
    }

    const dealt = entity.takeDamage(dmg, opts);
    if (dealt <= 0) return 0;

    if (opts.source === 'monster' || entity.team === 'player') {
      audio.play(entity.team === 'player' ? 'hurt' : 'hit');
      if (entity.team === 'player') this.engine.addShake(0.35);
    } else {
      audio.play(crit ? 'crit' : 'hit');
      this.spawnHitSparks(entity.pos, crit ? 0xffcc44 : 0xffffff, crit ? 10 : 5);
    }

    this.ui?.spawnDamageNumber?.(entity.pos, dealt, {
      crit,
      heal: false,
      player: entity.team === 'player',
    });

    if (attacker?.stats?.lifeSteal && entity.team === 'enemy') {
      const heal = Math.floor(dealt * attacker.stats.lifeSteal);
      if (heal > 0) {
        attacker.heal(heal);
        this.ui?.spawnDamageNumber?.(attacker.pos, heal, { heal: true });
      }
    }

    return dealt;
  }

  showHeal(entity, amount) {
    this.ui?.spawnDamageNumber?.(entity.pos, amount, { heal: true });
    audio.play('heal');
    this.spawnHitSparks(entity.pos, 0x44ff88, 8);
  }

  spawnProjectile(owner, targetPos, damage, color, speed) {
    const proj = new Projectile(
      this.engine.scene,
      owner.pos.clone(),
      targetPos.clone(),
      damage,
      color,
      speed,
      owner.team
    );
    this.projectiles.push(proj);
    return proj;
  }

  spawnAoeFx(x, z, radius, color) {
    // Expanding ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.2, radius, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.15, z);
    this.engine.scene.add(ring);
    this.fx.push({ mesh: ring, life: 0.45, max: 0.45, grow: 1.35 });

    // Flash disc
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.55, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(x, 0.12, z);
    this.engine.scene.add(disc);
    this.fx.push({ mesh: disc, life: 0.25, max: 0.25 });

    this.spawnHitSparks(new THREE.Vector3(x, 0, z), color, 12);
  }

  spawnSlashFx(pos, facing, color, range) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.4, range, 24, 1, -Math.PI / 2 - 0.9, 1.8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.55, pos.z);
    // Align with facing (arc centered on +Z after RingGeometry setup)
    mesh.rotation.z = facing;
    this.engine.scene.add(mesh);
    this.fx.push({ mesh, life: 0.18, max: 0.18, grow: 1.15 });

    // Secondary trailing slash
    const trail = mesh.clone();
    trail.material = mesh.material.clone();
    trail.material.opacity = 0.35;
    trail.position.y = 0.35;
    trail.scale.setScalar(0.92);
    this.engine.scene.add(trail);
    this.fx.push({ mesh: trail, life: 0.28, max: 0.28 });
  }

  spawnHitSparks(pos, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.06 + Math.random() * 0.06, 5, 5),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
      );
      spark.position.set(pos.x, 1.0 + Math.random() * 0.4, pos.z);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        2 + Math.random() * 4,
        (Math.random() - 0.5) * 6
      );
      this.engine.scene.add(spark);
      this.fx.push({ mesh: spark, life: 0.35 + Math.random() * 0.2, max: 0.45, vel, gravity: 12 });
    }
  }

  shake(amount) {
    this.engine.addShake(amount);
  }

  update(dt, player) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt);
      if (!p.alive) {
        p.cleanup();
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.team === 'enemy' || p.team === 'neutral') {
        if (player.alive && p.pos.distanceTo(player.pos) < 0.9) {
          this.damageEntity(player, p.damage, { source: 'projectile' });
          this.spawnHitSparks(p.pos, 0xff6688, 4);
          p.alive = false;
        }
      } else {
        for (const e of this.getEnemies()) {
          if (!e.alive) continue;
          if (p.pos.distanceTo(e.pos) < 0.9 + e.radius) {
            this.damageEntity(e, p.damage, { attacker: player });
            p.alive = false;
            break;
          }
        }
      }
    }

    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.life -= dt;
      const t = Math.max(0, f.life / f.max);

      if (f.vel) {
        f.mesh.position.addScaledVector(f.vel, dt);
        f.vel.y -= (f.gravity || 10) * dt;
      }
      if (f.grow) {
        const s = 1 + (1 - t) * (f.grow - 1);
        f.mesh.scale.setScalar(s);
      }
      if (f.mesh.material) {
        f.mesh.material.opacity = t * (f.mesh.material.opacity > 0.5 ? 0.85 : 0.45);
      }

      if (f.life <= 0) {
        this.engine.scene.remove(f.mesh);
        f.mesh.geometry?.dispose?.();
        f.mesh.material?.dispose?.();
        this.fx.splice(i, 1);
      }
    }
  }

  clear() {
    for (const p of this.projectiles) p.cleanup();
    for (const f of this.fx) this.engine.scene.remove(f.mesh);
    this.projectiles = [];
    this.fx = [];
  }

  bossSummon() {}
}
