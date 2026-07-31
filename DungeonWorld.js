import * as THREE from 'three';
import {
  createTree, createRock, createGrassBlade, createCrystal,
  createCactus, createFlower, createBush, animateEnvironment,
} from '../core/MeshFactory.js';
import { Altar } from '../entities/WorldObjects.js';
import { ALTAR_PACKAGES, BOSS_ALTAR_PACKAGES } from '../data/Soldiers.js';
import { getMapBounds } from '../data/Dungeons.js';

/** Linear dungeon corridor with a clear end (boss gate) */
export class DungeonWorld {
  constructor(engine, dungeonDef) {
    this.engine = engine;
    this.def = dungeonDef;
    this.theme = dungeonDef.theme;
    this.bounds = getMapBounds(dungeonDef);
    this.mapSize = this.bounds.length; // Z length for legacy callers
    this.mapWidth = this.bounds.width;
    this.decorations = [];
    this.altars = [];
    this.ground = null;
    this.bossGate = null;
    this._atmosphere = null;
  }

  build() {
    const scene = this.engine.scene;
    this.engine.setTheme(this.theme);
    const { width: w, length: l, halfW, halfL, startZ, endZ } = this.bounds;

    // Elongated ground (width X, length Z)
    const segsX = 28;
    const segsZ = 48;
    const geo = new THREE.PlaneGeometry(w, l, segsX, segsZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    const c1 = new THREE.Color(this.theme.ground);
    const c2 = new THREE.Color(this.theme.groundAlt);
    const path = c1.clone().lerp(new THREE.Color(0xffffff), 0.18);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y =
        Math.sin(x * 0.25) * Math.cos(z * 0.12) * 0.18 +
        Math.sin(z * 0.35) * 0.06;
      pos.setY(i, y);
      // Central path slightly lighter
      const onPath = Math.abs(x) < w * 0.18;
      const mix = (Math.sin(x * 0.4) + Math.cos(z * 0.25)) * 0.2 + 0.5;
      const col = onPath ? path.clone().lerp(c2, 0.3) : c1.clone().lerp(c2, THREE.MathUtils.clamp(mix, 0, 1));
      colors.push(col.r, col.g, col.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    this.ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.88, metalness: 0.02,
    }));
    this.ground.receiveShadow = true;
    scene.add(this.ground);

    const catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.95, l * 0.95),
      new THREE.ShadowMaterial({ opacity: 0.28 })
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = 0.03;
    catcher.receiveShadow = true;
    scene.add(catcher);
    this.decorations.push(catcher);

    this._buildSideWalls(scene, w, l);
    this._buildBossGate(scene, endZ, w);
    this._buildStartMarker(scene, startZ);
    this._scatterDecor(scene, w, l);
    this._placePathAltars(scene, l);
    this._spawnAtmosphere(scene, w, l);
  }

  _buildSideWalls(scene, w, l) {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x5a5a68, roughness: 0.82, flatShading: true,
    });
    const halfW = w / 2;
    const halfL = l / 2;
    // Long side walls
    for (const x of [-halfW, halfW]) {
      const segs = 16;
      for (let i = 0; i < segs; i++) {
        const z = -halfL + (i + 0.5) * (l / segs);
        const h = 1.6 + Math.random() * 0.9;
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, h, l / segs * 0.92), wallMat);
        p.position.set(x, h / 2, z);
        p.castShadow = true;
        p.receiveShadow = true;
        scene.add(p);
        this.decorations.push(p);
      }
    }
    // Start wall (south) with opening feel — low barrier
    const startWall = new THREE.Mesh(
      new THREE.BoxGeometry(w + 2, 1.2, 1.2),
      wallMat
    );
    startWall.position.set(0, 0.6, halfL);
    startWall.castShadow = true;
    scene.add(startWall);
    this.decorations.push(startWall);
  }

  _buildBossGate(scene, endZ, w) {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({
      color: 0x6a6080, roughness: 0.75, metalness: 0.15, flatShading: true,
    });
    const glow = new THREE.MeshStandardMaterial({
      color: 0xaa66ff, emissive: 0x8844ff, emissiveIntensity: 0.9, roughness: 0.4,
    });

    // Twin pillars
    for (const x of [-4.5, 4.5]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6, 1.6), stone);
      pillar.position.set(x, 3, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      g.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 2.1), stone);
      cap.position.set(x, 6.2, 0);
      cap.castShadow = true;
      g.add(cap);
    }
    // Arch lintel
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 1.8), stone);
    lintel.position.set(0, 6.5, 0);
    lintel.castShadow = true;
    g.add(lintel);

    // Glowing portal plane (the "end")
    const portal = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 5.5),
      new THREE.MeshBasicMaterial({
        color: 0xaa66ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false,
      })
    );
    portal.position.set(0, 3, 0.2);
    portal.name = 'portal';
    g.add(portal);

    // Floor rune
    const rune = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 4.2, 32),
      new THREE.MeshBasicMaterial({ color: 0xcc88ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.1;
    rune.name = 'rune';
    g.add(rune);

    // Banner text markers
    const torchL = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), glow);
    torchL.position.set(-4.5, 4.5, 1);
    g.add(torchL);
    const torchR = torchL.clone();
    torchR.position.x = 4.5;
    g.add(torchR);

    g.position.set(0, 0, endZ);
    g.userData.isBossGate = true;
    scene.add(g);
    this.decorations.push(g);
    this.bossGate = g;

    // End barrier walls beside gate
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a4060, flatShading: true, roughness: 0.85 });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, 4, 1.5), wallMat);
      wing.position.set(side * (w * 0.35), 2, endZ);
      wing.castShadow = true;
      scene.add(wing);
      this.decorations.push(wing);
    }
  }

  _buildStartMarker(scene, startZ) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x3ecf8e, emissive: 0x2a9d6e, emissiveIntensity: 0.4, flatShading: true,
    });
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.25, 12), mat);
    pad.position.set(0, 0.12, startZ);
    pad.receiveShadow = true;
    scene.add(pad);
    this.decorations.push(pad);
  }

  _scatterDecor(scene, w, l) {
    const theme = this.theme;
    const count = Math.floor(l * 1.1);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * w * 0.85;
      const z = (Math.random() - 0.5) * l * 0.85;
      // Keep central path clearer
      if (Math.abs(x) < 3.5) continue;
      // Keep start/end clear
      if (z > l * 0.4 || z < -l * 0.42) continue;

      let obj = null;
      const r = Math.random();
      if (theme.trees && r < 0.3) {
        obj = createTree(!!theme.pine);
        obj.scale.setScalar(0.8 + Math.random() * 0.6);
      } else if (theme.grass && r < 0.4) {
        obj = createBush();
      } else if (theme.rocks && r < 0.55) {
        obj = createRock();
      } else if (theme.crystals && r < 0.5) {
        obj = createCrystal();
      } else if (theme.cactus && r < 0.45) {
        obj = createCactus();
      } else if (theme.pillars && r < 0.28) {
        const h = 2.5 + Math.random() * 2;
        obj = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.45, h, 8),
          new THREE.MeshStandardMaterial({ color: 0x6a6a78, flatShading: true })
        );
        obj.position.y = h / 2;
        obj.castShadow = true;
      } else if (theme.lava && r < 0.32) {
        obj = new THREE.Mesh(
          new THREE.CircleGeometry(0.8 + Math.random(), 10),
          new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff3300, emissiveIntensity: 1.1 })
        );
        obj.rotation.x = -Math.PI / 2;
        obj.position.y = 0.08;
      }

      if (obj) {
        obj.position.x = x;
        obj.position.z = z;
        scene.add(obj);
        this.decorations.push(obj);
      }
    }

    if (theme.grass) {
      for (let i = 0; i < 220; i++) {
        const g = createGrassBlade();
        g.position.set((Math.random() - 0.5) * w * 0.8, 0, (Math.random() - 0.5) * l * 0.8);
        if (Math.abs(g.position.x) < 2.5) continue;
        scene.add(g);
        this.decorations.push(g);
      }
      for (let i = 0; i < 40; i++) {
        const f = createFlower();
        f.position.set((Math.random() - 0.5) * w * 0.7, 0, (Math.random() - 0.5) * l * 0.7);
        scene.add(f);
        this.decorations.push(f);
      }
    }

    if (theme.snow) {
      for (let i = 0; i < 40; i++) {
        const s = new THREE.Mesh(
          new THREE.CircleGeometry(0.8 + Math.random() * 2, 8),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 })
        );
        s.rotation.x = -Math.PI / 2;
        s.position.set((Math.random() - 0.5) * w * 0.75, 0.09, (Math.random() - 0.5) * l * 0.75);
        s.receiveShadow = true;
        scene.add(s);
        this.decorations.push(s);
      }
    }
  }

  _placePathAltars(scene, l) {
    const n = this.def.altarCount;
    for (let i = 0; i < n; i++) {
      // Spread along path from start toward end (not at boss gate)
      const t = (i + 1) / (n + 1);
      const z = l * 0.35 - t * l * 0.7;
      const x = (i % 2 === 0 ? -1 : 1) * (4 + Math.random() * 2);
      const altar = new Altar(scene, x, z, i % ALTAR_PACKAGES.length, { charges: 1 });
      this.altars.push(altar);
    }
  }

  /** Spawn reusable summon altars at the boss gate — fixes boss-fight summon bug */
  spawnBossAltars(scene) {
    const { endZ } = this.bounds;
    const packs = BOSS_ALTAR_PACKAGES;
    const spots = [
      { x: -6, z: endZ + 8 },
      { x: 6, z: endZ + 8 },
      { x: 0, z: endZ + 12 },
    ];
    for (let i = 0; i < spots.length; i++) {
      const pkg = packs[i % packs.length];
      const altar = new Altar(scene, spots[i].x, spots[i].z, i, {
        pkg,
        charges: 3,
        bossAltar: true,
      });
      this.altars.push(altar);
    }
  }

  _spawnAtmosphere(scene, w, l) {
    const theme = this.theme;
    const count = theme.lava ? 70 : theme.snow ? 100 : theme.crystals ? 45 : 35;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const col = new THREE.Color(
      theme.lava ? 0xff6622 : theme.snow ? 0xffffff : theme.crystals ? 0x88ccff : 0xc8ff88
    );
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * w * 0.9;
      positions[i * 3 + 1] = 0.5 + Math.random() * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * l * 0.9;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      size: theme.snow ? 0.16 : 0.11, vertexColors: true, transparent: true,
      opacity: 0.7, depthWrite: false, sizeAttenuation: true,
    }));
    scene.add(pts);
    this.decorations.push(pts);
    this._atmosphere = pts;
  }

  update(time) {
    for (const d of this.decorations) {
      if (d.userData?.isBossGate) {
        const portal = d.getObjectByName('portal');
        const rune = d.getObjectByName('rune');
        if (portal) portal.material.opacity = 0.35 + Math.sin(time * 2) * 0.15;
        if (rune) rune.rotation.z = time * 0.4;
      } else {
        animateEnvironment(d, time);
      }
    }
    for (const a of this.altars) a.update(time);

    if (this._atmosphere) {
      const arr = this._atmosphere.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] += Math.sin(time * 1.4 + i) * 0.008;
        if (arr[i + 1] > 9) arr[i + 1] = 0.4;
      }
      this._atmosphere.geometry.attributes.position.needsUpdate = true;
    }
  }

  destroy() {
    const scene = this.engine.scene;
    for (const d of this.decorations) scene.remove(d);
    for (const a of this.altars) a.cleanup();
    if (this.ground) scene.remove(this.ground);
    this.decorations = [];
    this.altars = [];
    this.bossGate = null;
    this._atmosphere = null;
  }
}
