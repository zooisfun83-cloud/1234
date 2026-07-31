import * as THREE from 'three';

/** Extra silhouette pieces so each boss reads uniquely even with shared cores */

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 6, 6),
  cone: new THREE.ConeGeometry(1, 1, 5),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 6),
  octa: new THREE.OctahedronGeometry(1, 0),
  torus: new THREE.TorusGeometry(1, 0.25, 6, 10),
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: opts.roughness ?? 0.75,
    metalness: opts.metalness ?? 0.1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side,
  });
}

function mesh(geo, color, opts = {}) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function glow(geo, color, intensity = 0.6) {
  return mesh(geo, color, { emissive: color, emissiveIntensity: intensity, roughness: 0.35 });
}

function darker(hex, f = 0.7) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return c.getHex();
}

/**
 * Mutates boss group with type-specific silhouette pieces.
 * Called after the shared createBoss core so every boss looks distinct.
 */
export function decorateBossUnique(g, typeId, color, scale = 2) {
  const s = scale;

  switch (typeId) {
    case 'forest_guardian': {
      for (let i = 0; i < 4; i++) {
        const root = mesh(GEO.cylinder, darker(color, 0.6), { roughness: 0.95 });
        const a = (i / 4) * Math.PI * 2;
        root.scale.set(0.12 * s, 0.9 * s, 0.12 * s);
        root.rotation.z = Math.cos(a) * 0.9;
        root.position.set(Math.cos(a) * 0.9 * s, 0.5 * s, Math.sin(a) * 0.9 * s);
        g.add(root);
      }
      break;
    }
    case 'thorn_matriarch': {
      for (let i = 0; i < 12; i++) {
        const thorn = glow(GEO.cone, 0x66aa33, 0.25);
        const a = (i / 12) * Math.PI * 2;
        thorn.scale.set(0.1 * s, 0.55 * s, 0.1 * s);
        thorn.position.set(Math.cos(a) * 1.1 * s, (1.2 + (i % 3) * 0.35) * s, Math.sin(a) * 1.1 * s);
        thorn.rotation.z = Math.cos(a) * 0.8;
        g.add(thorn);
      }
      break;
    }
    case 'spider_queen': {
      // Clear shared arms/legs look by adding spider legs + abdomen
      const abdomen = mesh(GEO.sphere, darker(color, 0.75), { roughness: 0.55 });
      abdomen.scale.set(1.1 * s, 0.7 * s, 1.3 * s);
      abdomen.position.set(0, 0.9 * s, -0.9 * s);
      g.add(abdomen);
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const idx = i % 4;
        const leg = mesh(GEO.cylinder, darker(color, 0.55));
        leg.scale.set(0.07 * s, 1.3 * s, 0.07 * s);
        leg.rotation.z = side * (0.9 + idx * 0.15);
        leg.rotation.x = (idx - 1.5) * 0.25;
        leg.position.set(side * 0.9 * s, 0.85 * s, (idx - 1.5) * 0.35 * s);
        g.add(leg);
      }
      const fangs = glow(GEO.cone, 0x88ff44, 0.5);
      fangs.scale.set(0.12 * s, 0.35 * s, 0.12 * s);
      fangs.rotation.x = Math.PI / 2;
      fangs.position.set(0, 1.1 * s, 0.9 * s);
      g.add(fangs);
      break;
    }
    case 'cave_horror': {
      for (let i = 0; i < 6; i++) {
        const t = mesh(GEO.cylinder, darker(color, 0.5), {
          emissive: 0x220033, emissiveIntensity: 0.25, roughness: 0.6,
        });
        const a = (i / 6) * Math.PI * 2;
        t.scale.set(0.12 * s, 1.4 * s, 0.12 * s);
        t.rotation.z = Math.sin(a) * 0.8;
        t.position.set(Math.cos(a) * 1.2 * s, 0.7 * s, Math.sin(a) * 0.6 * s);
        g.add(t);
      }
      break;
    }
    case 'swamp_hydra': {
      // Extra 4th/5th head stubs
      for (const ox of [-1.1, 1.1]) {
        const neck = mesh(GEO.cylinder, darker(color, 0.7));
        neck.scale.set(0.18 * s, 0.9 * s, 0.18 * s);
        neck.rotation.z = ox > 0 ? -0.5 : 0.5;
        neck.position.set(ox * 0.4 * s, 2.0 * s, -0.2 * s);
        g.add(neck);
        const h = mesh(GEO.sphere, color);
        h.scale.set(0.28 * s, 0.22 * s, 0.35 * s);
        h.position.set(ox * 0.9 * s, 2.6 * s, 0.1 * s);
        g.add(h);
      }
      break;
    }
    case 'coral_leviathan': {
      for (let i = 0; i < 10; i++) {
        const coral = glow(GEO.cone, i % 2 ? 0xff6688 : 0x44ddaa, 0.35);
        const a = (i / 10) * Math.PI * 2;
        coral.scale.set(0.15 * s, 0.5 * s, 0.15 * s);
        coral.position.set(Math.cos(a) * 1.2 * s, (0.8 + (i % 3) * 0.3) * s, Math.sin(a) * 1.2 * s);
        g.add(coral);
      }
      const fin = mesh(GEO.cone, 0x2288aa);
      fin.scale.set(0.15 * s, 1.2 * s, 0.5 * s);
      fin.position.set(0, 1.6 * s, -1.1 * s);
      g.add(fin);
      break;
    }
    case 'desert_pharaoh': {
      const staff = glow(GEO.octa, 0xffee88, 0.7);
      staff.scale.set(0.25 * s, 0.4 * s, 0.15 * s);
      staff.position.set(0.8 * s, 2.2 * s, 0);
      g.add(staff);
      break;
    }
    case 'sandworm_emperor': {
      for (let i = 0; i < 5; i++) {
        const seg = mesh(GEO.sphere, darker(color, 0.85 - i * 0.05), { roughness: 0.8 });
        seg.scale.set((1.1 - i * 0.12) * s, (0.7 - i * 0.05) * s, (1.1 - i * 0.12) * s);
        seg.position.set(0, (0.7 + i * 0.05) * s, -i * 0.85 * s);
        g.add(seg);
      }
      const maw = glow(GEO.cone, 0x442200, 0.4);
      maw.scale.set(0.7 * s, 0.6 * s, 0.7 * s);
      maw.rotation.x = Math.PI / 2;
      maw.position.set(0, 0.9 * s, 1.0 * s);
      g.add(maw);
      break;
    }
    case 'jungle_idol': {
      const mask = mesh(GEO.box, 0x3a5a2a, { metalness: 0.2, roughness: 0.7 });
      mask.scale.set(0.9 * s, 1.1 * s, 0.25 * s);
      mask.position.set(0, 2.3 * s, 0.55 * s);
      g.add(mask);
      const gem = glow(GEO.octa, 0x44ff88, 0.8);
      gem.scale.set(0.2 * s, 0.3 * s, 0.15 * s);
      gem.position.set(0, 2.5 * s, 0.7 * s);
      g.add(gem);
      break;
    }
    case 'ruin_colossus': {
      const pillar = mesh(GEO.cylinder, darker(color, 0.7), { roughness: 1 });
      pillar.scale.set(0.35 * s, 1.6 * s, 0.35 * s);
      pillar.position.set(1.3 * s, 1.2 * s, -0.3 * s);
      g.add(pillar);
      break;
    }
    case 'bone_lich': {
      for (let i = 0; i < 4; i++) {
        const skull = mesh(GEO.sphere, 0xf0eee0, { roughness: 0.6 });
        const a = (i / 4) * Math.PI * 2;
        skull.scale.set(0.2 * s, 0.22 * s, 0.2 * s);
        skull.position.set(Math.cos(a) * 1.2 * s, 2.0 * s, Math.sin(a) * 1.2 * s);
        skull.name = 'orbitShard';
        g.add(skull);
      }
      const staff = mesh(GEO.cylinder, 0x6a5a4a);
      staff.scale.set(0.06 * s, 1.4 * s, 0.06 * s);
      staff.position.set(0.9 * s, 1.3 * s, 0);
      g.add(staff);
      const orb = glow(GEO.octa, 0x66ffaa, 0.9);
      orb.scale.set(0.2 * s, 0.25 * s, 0.2 * s);
      orb.position.set(0.9 * s, 2.2 * s, 0);
      g.add(orb);
      break;
    }
    case 'frost_titan': {
      for (let i = 0; i < 6; i++) {
        const ice = glow(GEO.cone, 0xddf6ff, 0.55);
        ice.scale.set(0.2 * s, 1.0 * s, 0.2 * s);
        ice.position.set((i - 2.5) * 0.35 * s, 2.9 * s, 0);
        g.add(ice);
      }
      break;
    }
    case 'thunder_drake': {
      for (const side of [-1, 1]) {
        const wing = mesh(GEO.cone, 0x445588, {
          transparent: true, opacity: 0.75, emissive: 0x6688ff, emissiveIntensity: 0.3,
        });
        wing.scale.set(0.12 * s, 1.5 * s, 0.9 * s);
        wing.rotation.z = side * 1.2;
        wing.position.set(side * 1.0 * s, 1.7 * s, -0.2 * s);
        g.add(wing);
      }
      const horn = glow(GEO.cone, 0xffee66, 0.6);
      horn.scale.set(0.15 * s, 0.7 * s, 0.15 * s);
      horn.position.set(0, 2.8 * s, 0.2 * s);
      g.add(horn);
      break;
    }
    case 'crystal_queen': {
      const crown = glow(GEO.octa, 0xffaaff, 0.7);
      crown.scale.set(0.5 * s, 0.7 * s, 0.5 * s);
      crown.position.y = 3.0 * s;
      g.add(crown);
      break;
    }
    case 'clockwork_tyrant': {
      for (let i = 0; i < 3; i++) {
        const gear = mesh(GEO.torus, 0xccaa66, { metalness: 0.7, roughness: 0.35 });
        gear.scale.set(0.4 * s, 0.4 * s, 0.4 * s);
        gear.rotation.x = Math.PI / 2;
        gear.position.set((i - 1) * 0.7 * s, (1.6 + i * 0.2) * s, 0.7 * s);
        gear.name = 'orbitShard';
        g.add(gear);
      }
      const chimney = mesh(GEO.cylinder, 0x4a3a2a);
      chimney.scale.set(0.2 * s, 0.7 * s, 0.2 * s);
      chimney.position.set(0, 2.8 * s, -0.3 * s);
      g.add(chimney);
      break;
    }
    case 'plague_doctor': {
      const beak = mesh(GEO.cone, 0x3a3a2a, { roughness: 0.8 });
      beak.scale.set(0.18 * s, 0.7 * s, 0.18 * s);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 1.9 * s, 0.7 * s);
      g.add(beak);
      const hat = mesh(GEO.cylinder, 0x2a2a22);
      hat.scale.set(0.45 * s, 0.35 * s, 0.45 * s);
      hat.position.y = 2.55 * s;
      g.add(hat);
      const brim = mesh(GEO.cylinder, 0x2a2a22);
      brim.scale.set(0.7 * s, 0.06 * s, 0.7 * s);
      brim.position.y = 2.35 * s;
      g.add(brim);
      break;
    }
    case 'magma_lord': {
      const crack = glow(GEO.box, 0xffaa00, 0.95);
      crack.scale.set(0.15 * s, 1.4 * s, 0.08 * s);
      crack.position.set(0.2 * s, 1.4 * s, 0.7 * s);
      g.add(crack);
      break;
    }
    case 'iron_warden': {
      const shield = mesh(GEO.box, 0x8899aa, { metalness: 0.65, roughness: 0.35 });
      shield.scale.set(0.15 * s, 1.3 * s, 0.9 * s);
      shield.position.set(-1.2 * s, 1.4 * s, 0.2 * s);
      g.add(shield);
      const crest = glow(GEO.cone, 0xffcc66, 0.4);
      crest.scale.set(0.2 * s, 0.45 * s, 0.2 * s);
      crest.position.y = 2.9 * s;
      g.add(crest);
      break;
    }
    case 'moon_siren': {
      const moon = glow(GEO.sphere, 0xc8d8ff, 0.55);
      moon.scale.setScalar(0.45 * s);
      moon.position.set(0, 2.9 * s, -0.2 * s);
      moon.name = 'orbitShard';
      g.add(moon);
      const veil = mesh(GEO.cone, 0x6688cc, { transparent: true, opacity: 0.5 });
      veil.scale.set(0.9 * s, 1.5 * s, 0.9 * s);
      veil.rotation.x = Math.PI;
      veil.position.y = 1.0 * s;
      g.add(veil);
      break;
    }
    case 'sky_seraph': {
      const secondHalo = mesh(new THREE.RingGeometry(0.7, 0.9, 16), 0xffe066, {
        transparent: true, opacity: 0.5, emissive: 0xffcc44, emissiveIntensity: 0.6,
        side: THREE.DoubleSide,
      });
      secondHalo.rotation.y = Math.PI / 2;
      secondHalo.scale.set(s, s, s);
      secondHalo.position.set(0, 1.8 * s, 0);
      secondHalo.name = 'halo';
      g.add(secondHalo);
      break;
    }
    case 'fairy_monarch': {
      for (let i = 0; i < 4; i++) {
        const wing = mesh(GEO.cone, 0xffccff, {
          transparent: true, opacity: 0.7, emissive: 0xff88ff, emissiveIntensity: 0.4,
        });
        const a = (i / 4) * Math.PI * 2;
        wing.scale.set(0.1 * s, 1.0 * s, 0.45 * s);
        wing.rotation.z = Math.cos(a) * 1.1;
        wing.position.set(Math.cos(a) * 0.7 * s, 1.8 * s, Math.sin(a) * 0.3 * s);
        g.add(wing);
      }
      break;
    }
    case 'mirror_doppel': {
      for (const side of [-1, 1]) {
        const pane = mesh(GEO.box, 0xc8e0f0, {
          metalness: 0.85, roughness: 0.15, transparent: true, opacity: 0.75,
          emissive: 0x88aacc, emissiveIntensity: 0.25,
        });
        pane.scale.set(0.08 * s, 1.8 * s, 1.0 * s);
        pane.position.set(side * 1.1 * s, 1.6 * s, 0);
        g.add(pane);
      }
      break;
    }
    case 'blood_cardinal': {
      const crossV = glow(GEO.box, 0xff2244, 0.7);
      crossV.scale.set(0.12 * s, 0.9 * s, 0.08 * s);
      crossV.position.set(0, 2.0 * s, 0.55 * s);
      g.add(crossV);
      const crossH = glow(GEO.box, 0xff2244, 0.7);
      crossH.scale.set(0.55 * s, 0.12 * s, 0.08 * s);
      crossH.position.set(0, 2.15 * s, 0.55 * s);
      g.add(crossH);
      const mitre = mesh(GEO.cone, 0x661122);
      mitre.scale.set(0.4 * s, 0.7 * s, 0.35 * s);
      mitre.position.y = 2.85 * s;
      g.add(mitre);
      break;
    }
    case 'night_reaper': {
      const hood = mesh(GEO.cone, 0x1a1020, { roughness: 0.9 });
      hood.scale.set(0.55 * s, 0.7 * s, 0.55 * s);
      hood.position.y = 2.6 * s;
      g.add(hood);
      const pole = mesh(GEO.cylinder, 0x3a3040);
      pole.scale.set(0.06 * s, 1.8 * s, 0.06 * s);
      pole.position.set(1.0 * s, 1.5 * s, 0);
      pole.rotation.z = -0.3;
      g.add(pole);
      const blade = glow(GEO.cone, 0x8866aa, 0.5);
      blade.scale.set(0.15 * s, 0.9 * s, 0.35 * s);
      blade.rotation.z = Math.PI / 2;
      blade.position.set(1.5 * s, 2.3 * s, 0);
      g.add(blade);
      break;
    }
    case 'void_herald': {
      for (let i = 0; i < 3; i++) {
        const ring = mesh(new THREE.RingGeometry(0.6 + i * 0.25, 0.75 + i * 0.25, 12), 0x8844cc, {
          transparent: true, opacity: 0.45, emissive: 0x6622aa, emissiveIntensity: 0.5,
          side: THREE.DoubleSide,
        });
        ring.rotation.x = Math.PI / 2 + i * 0.2;
        ring.position.y = (1.4 + i * 0.35) * s;
        ring.scale.set(s, s, s);
        ring.name = 'orbitShard';
        g.add(ring);
      }
      break;
    }
    case 'demon_overlord': {
      for (const side of [-1, 1]) {
        const wing = mesh(GEO.cone, 0x4a1010, {
          emissive: 0xff2200, emissiveIntensity: 0.25, roughness: 0.7,
        });
        wing.scale.set(0.2 * s, 1.8 * s, 1.0 * s);
        wing.rotation.z = side * 1.15;
        wing.position.set(side * 1.1 * s, 1.9 * s, -0.3 * s);
        g.add(wing);
        const horn = glow(GEO.cone, 0xff4400, 0.7);
        horn.scale.set(0.15 * s, 0.8 * s, 0.15 * s);
        horn.position.set(side * 0.35 * s, 2.9 * s, 0.1 * s);
        horn.rotation.z = side * -0.35;
        g.add(horn);
      }
      break;
    }
    case 'dark_king': {
      const cape = mesh(GEO.cone, 0x220033, { transparent: true, opacity: 0.8 });
      cape.scale.set(1.4 * s, 2.0 * s, 1.4 * s);
      cape.rotation.x = Math.PI;
      cape.position.y = 1.0 * s;
      g.add(cape);
      break;
    }
    case 'astral_colossus': {
      for (let i = 0; i < 8; i++) {
        const star = glow(GEO.octa, i % 2 ? 0x88aaff : 0xffe088, 0.7);
        const a = (i / 8) * Math.PI * 2;
        star.scale.set(0.18 * s, 0.3 * s, 0.18 * s);
        star.position.set(Math.cos(a) * 1.6 * s, (1.5 + Math.sin(a) * 0.5) * s, Math.sin(a) * 1.6 * s);
        star.name = 'orbitShard';
        g.add(star);
      }
      break;
    }
    case 'abyss_sovereign': {
      const core = glow(GEO.sphere, 0x5500aa, 1.0);
      core.scale.setScalar(0.55 * s);
      core.position.y = 1.8 * s;
      g.add(core);
      for (let i = 0; i < 6; i++) {
        const tendril = mesh(GEO.cylinder, 0x1a0030, {
          emissive: 0x440066, emissiveIntensity: 0.35, roughness: 0.5,
        });
        const a = (i / 6) * Math.PI * 2;
        tendril.scale.set(0.1 * s, 1.5 * s, 0.1 * s);
        tendril.rotation.z = Math.cos(a) * 0.9;
        tendril.position.set(Math.cos(a) * 1.0 * s, 1.0 * s, Math.sin(a) * 1.0 * s);
        g.add(tendril);
      }
      break;
    }
    default:
      break;
  }

  // Nameplate glow ring under unique bosses
  const tag = glow(GEO.octa, color, 0.35);
  tag.scale.set(0.2 * s, 0.12 * s, 0.2 * s);
  tag.position.y = 0.15 * s;
  tag.name = 'bossTag';
  g.add(tag);

  return g;
}
