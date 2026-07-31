import * as THREE from 'three';
import { decorateBossUnique } from './BossMeshes.js';

// ── Cached geometries ──────────────────────────────────────────────
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 6, 6),
  cone: new THREE.ConeGeometry(1, 1, 5),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 6),
  plane: new THREE.PlaneGeometry(1, 1),
  circle: new THREE.CircleGeometry(1, 8),
  ring: new THREE.RingGeometry(0.85, 1, 12),
  octa: new THREE.OctahedronGeometry(1, 0),
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: opts.roughness ?? 0.82,
    metalness: opts.metalness ?? 0.08,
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

function darker(hex, f = 0.7) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return c.getHex();
}

function addShadows(group) {
  group.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return group;
}

// ── Humanoid base ────────────────────────────────────────────────────
export function createHumanoid(color, scale = 1, opts = {}) {
  const g = new THREE.Group();
  const accent = opts.accent ?? darker(color, 0.55);
  const s = scale;

  const torso = mesh(GEO.box, color);
  torso.scale.set(0.55 * s, 0.75 * s, 0.35 * s);
  torso.position.y = 1.05 * s;
  g.add(torso);

  const head = mesh(GEO.box, accent);
  head.scale.set(0.42 * s, 0.42 * s, 0.42 * s);
  head.position.y = 1.72 * s;
  g.add(head);

  if (opts.helmet) {
    const helm = mesh(GEO.box, opts.helmetColor ?? accent, { metalness: 0.35 });
    helm.scale.set(0.48 * s, 0.28 * s, 0.48 * s);
    helm.position.y = 1.95 * s;
    g.add(helm);
  }

  const legL = mesh(GEO.box, darker(color, 0.65));
  legL.name = 'legL';
  legL.scale.set(0.22 * s, 0.55 * s, 0.22 * s);
  legL.position.set(-0.16 * s, 0.42 * s, 0);
  g.add(legL);

  const legR = legL.clone();
  legR.name = 'legR';
  legR.position.x = 0.16 * s;
  g.add(legR);

  const armL = mesh(GEO.box, accent);
  armL.name = 'armL';
  armL.scale.set(0.18 * s, 0.5 * s, 0.18 * s);
  armL.position.set(-0.42 * s, 1.1 * s, 0);
  g.add(armL);

  const armR = armL.clone();
  armR.name = 'armR';
  armR.position.x = 0.42 * s;
  g.add(armR);

  g.userData.parts = { torso, head, legL, legR, armL, armR };
  g.add(createContactShadow(0.5 * s));
  return addShadows(g);
}

function glowMesh(geo, color, intensity = 0.55) {
  return mesh(geo, color, {
    emissive: color,
    emissiveIntensity: intensity,
    metalness: 0.15,
    roughness: 0.35,
  });
}

function addEyePair(g, y, z, spread, size, color = 0xff3344) {
  const eyeL = glowMesh(GEO.sphere, color, 0.9);
  eyeL.scale.setScalar(size);
  eyeL.position.set(-spread, y, z);
  g.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = spread;
  g.add(eyeR);
  return { eyeL, eyeR };
}

function bossAura(g, color, scale, radius = 2.4) {
  const aura = mesh(GEO.ring, color, {
    transparent: true,
    opacity: 0.42,
    emissive: color,
    emissiveIntensity: 0.55,
    side: THREE.DoubleSide,
  });
  aura.name = 'aura';
  aura.rotation.x = -Math.PI / 2;
  aura.scale.set(radius * scale, radius * scale, 1);
  aura.position.y = 0.08;
  aura.castShadow = false;
  g.add(aura);

  const aura2 = mesh(GEO.ring, darker(color, 0.6), {
    transparent: true,
    opacity: 0.22,
    emissive: color,
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  aura2.name = 'auraInner';
  aura2.rotation.x = -Math.PI / 2;
  aura2.scale.set(radius * 0.55 * scale, radius * 0.55 * scale, 1);
  aura2.position.y = 0.1;
  aura2.castShadow = false;
  g.add(aura2);
  return aura;
}

function bossLimbs(g, color, scale, opts = {}) {
  const legSpread = opts.legSpread ?? 0.55;
  const armSpread = opts.armSpread ?? 1.05;
  const armY = opts.armY ?? 1.35;
  const skipLegs = opts.skipLegs;
  const skipArms = opts.skipArms;

  let legL = null;
  let legR = null;
  let armL = null;
  let armR = null;

  if (!skipLegs) {
    legL = mesh(GEO.box, darker(color, 0.55), { roughness: 0.9 });
    legL.name = 'legL';
    legL.scale.set(0.38 * scale, 0.75 * scale, 0.38 * scale);
    legL.position.set(-legSpread * scale, 0.48 * scale, 0);
    g.add(legL);
    legR = legL.clone();
    legR.name = 'legR';
    legR.position.x = legSpread * scale;
    g.add(legR);
  }
  if (!skipArms) {
    armL = mesh(GEO.box, darker(color, 0.65), { roughness: 0.85 });
    armL.name = 'armL';
    armL.scale.set(0.32 * scale, 0.95 * scale, 0.32 * scale);
    armL.position.set(-armSpread * scale, armY * scale, 0);
    g.add(armL);
    armR = armL.clone();
    armR.name = 'armR';
    armR.position.x = armSpread * scale;
    g.add(armR);
  }
  return { legL, legR, armL, armR };
}

// ── Monsters ─────────────────────────────────────────────────────────
export function createSlime(color = 0x44cc66, scale = 1) {
  const g = new THREE.Group();
  const body = mesh(GEO.sphere, color, {
    roughness: 0.35,
    metalness: 0.05,
    emissive: color,
    emissiveIntensity: 0.18,
  });
  body.name = 'slimeBody';
  body.scale.set(0.95 * scale, 0.68 * scale, 0.95 * scale);
  body.position.y = 0.48 * scale;
  g.add(body);

  const blob = mesh(GEO.sphere, darker(color, 0.75), {
    roughness: 0.3,
    transparent: true,
    opacity: 0.55,
    emissive: color,
    emissiveIntensity: 0.25,
  });
  blob.scale.set(0.55 * scale, 0.4 * scale, 0.55 * scale);
  blob.position.set(0.15 * scale, 0.72 * scale, 0.2 * scale);
  g.add(blob);

  const core = glowMesh(GEO.octa, 0xffffff, 0.35);
  core.material.color.setHex(0xeeffee);
  core.scale.set(0.18 * scale, 0.22 * scale, 0.18 * scale);
  core.position.set(0, 0.5 * scale, 0.15 * scale);
  g.add(core);

  addEyePair(g, 0.62 * scale, 0.42 * scale, 0.22 * scale, 0.1 * scale, 0x111118);
  const pupilL = mesh(GEO.sphere, 0xffffff);
  pupilL.scale.setScalar(0.035 * scale);
  pupilL.position.set(-0.22 * scale, 0.64 * scale, 0.5 * scale);
  g.add(pupilL);
  const pupilR = pupilL.clone();
  pupilR.position.x = 0.22 * scale;
  g.add(pupilR);

  g.userData.parts = { body, torso: body, legL: body, legR: body, armL: body, armR: body };
  g.userData.isSlime = true;
  g.add(createContactShadow(0.6 * scale));
  return addShadows(g);
}

export function createWolf(color = 0x888899, scale = 1) {
  const g = new THREE.Group();
  const fur = darker(color, 0.85);
  const dark = darker(color, 0.55);

  const body = mesh(GEO.box, color, { roughness: 0.88 });
  body.scale.set(0.48 * scale, 0.42 * scale, 1.15 * scale);
  body.position.y = 0.62 * scale;
  g.add(body);

  const chest = mesh(GEO.box, fur);
  chest.scale.set(0.4 * scale, 0.35 * scale, 0.45 * scale);
  chest.position.set(0, 0.68 * scale, 0.35 * scale);
  g.add(chest);

  const head = mesh(GEO.box, dark);
  head.scale.set(0.38 * scale, 0.36 * scale, 0.42 * scale);
  head.position.set(0, 0.78 * scale, 0.72 * scale);
  g.add(head);

  const snout = mesh(GEO.box, darker(color, 0.45));
  snout.scale.set(0.22 * scale, 0.16 * scale, 0.32 * scale);
  snout.position.set(0, 0.68 * scale, 1.05 * scale);
  g.add(snout);

  const jaw = mesh(GEO.box, 0x222228);
  jaw.scale.set(0.18 * scale, 0.08 * scale, 0.2 * scale);
  jaw.position.set(0, 0.58 * scale, 1.0 * scale);
  g.add(jaw);

  for (const side of [-1, 1]) {
    const ear = mesh(GEO.cone, dark);
    ear.scale.set(0.1 * scale, 0.28 * scale, 0.08 * scale);
    ear.position.set(side * 0.16 * scale, 1.05 * scale, 0.62 * scale);
    ear.rotation.z = side * -0.25;
    g.add(ear);
  }

  addEyePair(g, 0.82 * scale, 0.9 * scale, 0.12 * scale, 0.06 * scale, 0xff4422);

  const makeLeg = (x, z) => {
    const leg = mesh(GEO.box, dark);
    leg.name = z > 0 ? (x < 0 ? 'legL' : 'legR') : undefined;
    leg.scale.set(0.12 * scale, 0.48 * scale, 0.12 * scale);
    leg.position.set(x * scale, 0.28 * scale, z * scale);
    g.add(leg);
    return leg;
  };
  const legL = makeLeg(-0.18, 0.35);
  legL.name = 'legL';
  const legR = makeLeg(0.18, 0.35);
  legR.name = 'legR';
  makeLeg(-0.18, -0.35);
  makeLeg(0.18, -0.35);

  const tail = mesh(GEO.cone, color);
  tail.scale.set(0.12 * scale, 0.55 * scale, 0.12 * scale);
  tail.rotation.x = Math.PI / 2.4;
  tail.position.set(0, 0.7 * scale, -0.7 * scale);
  g.add(tail);

  const mane = mesh(GEO.cone, fur);
  mane.scale.set(0.28 * scale, 0.35 * scale, 0.2 * scale);
  mane.rotation.x = 0.6;
  mane.position.set(0, 0.95 * scale, 0.35 * scale);
  g.add(mane);

  g.userData.parts = { body, head, legL, legR, armL: head, armR: head };
  g.add(createContactShadow(0.65 * scale));
  return addShadows(g);
}

export function createSkeleton(color = 0xddddcc, scale = 1) {
  const g = createHumanoid(color, scale, { accent: 0xb8b8a8 });
  const bone = 0xf2f0e4;
  const darkBone = 0xc8c4b4;

  const skull = mesh(GEO.sphere, bone, { roughness: 0.7 });
  skull.scale.set(0.26 * scale, 0.28 * scale, 0.26 * scale);
  skull.position.y = 1.88 * scale;
  g.add(skull);

  const jaw = mesh(GEO.box, darkBone);
  jaw.scale.set(0.2 * scale, 0.08 * scale, 0.16 * scale);
  jaw.position.set(0, 1.7 * scale, 0.08 * scale);
  g.add(jaw);

  addEyePair(g, 1.9 * scale, 0.18 * scale, 0.09 * scale, 0.055 * scale, 0x66ffaa);

  for (let i = 0; i < 3; i++) {
    const rib = mesh(GEO.box, bone);
    rib.scale.set(0.42 * scale, 0.06 * scale, 0.28 * scale);
    rib.position.y = (1.05 + i * 0.14) * scale;
    g.add(rib);
  }

  const spine = mesh(GEO.cylinder, darkBone);
  spine.scale.set(0.07 * scale, 0.55 * scale, 0.07 * scale);
  spine.position.y = 1.2 * scale;
  g.add(spine);

  const blade = mesh(GEO.box, 0x9aa0aa, { metalness: 0.55, roughness: 0.35 });
  blade.scale.set(0.08 * scale, 0.7 * scale, 0.22 * scale);
  blade.position.set(0.55 * scale, 1.15 * scale, 0.1 * scale);
  blade.rotation.z = -0.35;
  g.add(blade);

  return g;
}

export function createGoblin(color = 0x55aa44, scale = 1) {
  const g = new THREE.Group();
  const skin = darker(color, 0.9);
  const cloth = 0x5a3a28;

  const body = mesh(GEO.box, cloth, { roughness: 0.9 });
  body.scale.set(0.42 * scale, 0.48 * scale, 0.34 * scale);
  body.position.y = 0.78 * scale;
  g.add(body);

  const belly = mesh(GEO.sphere, skin, { roughness: 0.75 });
  belly.scale.set(0.28 * scale, 0.22 * scale, 0.22 * scale);
  belly.position.set(0, 0.7 * scale, 0.12 * scale);
  g.add(belly);

  const head = mesh(GEO.sphere, skin, { roughness: 0.7 });
  head.scale.set(0.34 * scale, 0.3 * scale, 0.32 * scale);
  head.position.y = 1.28 * scale;
  g.add(head);

  const nose = mesh(GEO.cone, darker(color, 0.7));
  nose.scale.set(0.08 * scale, 0.18 * scale, 0.08 * scale);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.22 * scale, 0.28 * scale);
  g.add(nose);

  for (const side of [-1, 1]) {
    const ear = mesh(GEO.cone, skin);
    ear.scale.set(0.1 * scale, 0.38 * scale, 0.07 * scale);
    ear.rotation.z = side * -0.85;
    ear.position.set(side * 0.32 * scale, 1.42 * scale, 0);
    g.add(ear);
  }

  addEyePair(g, 1.32 * scale, 0.26 * scale, 0.12 * scale, 0.07 * scale, 0xffee44);

  const legL = mesh(GEO.box, darker(color, 0.55));
  legL.name = 'legL';
  legL.scale.set(0.14 * scale, 0.42 * scale, 0.14 * scale);
  legL.position.set(-0.14 * scale, 0.35 * scale, 0);
  g.add(legL);
  const legR = legL.clone();
  legR.name = 'legR';
  legR.position.x = 0.14 * scale;
  g.add(legR);

  const armL = mesh(GEO.box, skin);
  armL.name = 'armL';
  armL.scale.set(0.11 * scale, 0.4 * scale, 0.11 * scale);
  armL.position.set(-0.34 * scale, 0.82 * scale, 0);
  g.add(armL);
  const armR = armL.clone();
  armR.name = 'armR';
  armR.position.x = 0.34 * scale;
  g.add(armR);

  const dagger = mesh(GEO.box, 0xb0b8c8, { metalness: 0.5, roughness: 0.4 });
  dagger.scale.set(0.05 * scale, 0.35 * scale, 0.12 * scale);
  dagger.position.set(0.42 * scale, 0.75 * scale, 0.05 * scale);
  dagger.rotation.z = 0.4;
  g.add(dagger);

  g.userData.parts = { body, head, legL, legR, armL, armR, torso: body };
  g.add(createContactShadow(0.4 * scale));
  return addShadows(g);
}

export function createOrc(color = 0x3a7a3a, scale = 1) {
  const g = createHumanoid(color, scale, { accent: darker(color, 0.65), helmet: false });
  const hide = darker(color, 0.5);

  const jaw = mesh(GEO.box, hide);
  jaw.scale.set(0.4 * scale, 0.18 * scale, 0.28 * scale);
  jaw.position.set(0, 1.52 * scale, 0.14 * scale);
  g.add(jaw);

  for (const side of [-1, 1]) {
    const tusk = mesh(GEO.cone, 0xf0e8d0);
    tusk.scale.set(0.05 * scale, 0.2 * scale, 0.05 * scale);
    tusk.rotation.x = Math.PI;
    tusk.position.set(side * 0.12 * scale, 1.42 * scale, 0.28 * scale);
    g.add(tusk);
  }

  const shoulder = mesh(GEO.box, 0x5a5048, { metalness: 0.25, roughness: 0.75 });
  shoulder.scale.set(0.85 * scale, 0.28 * scale, 0.45 * scale);
  shoulder.position.y = 1.4 * scale;
  g.add(shoulder);

  for (const side of [-1, 1]) {
    const pad = mesh(GEO.sphere, 0x6a6058, { metalness: 0.3, roughness: 0.7 });
    pad.scale.set(0.22 * scale, 0.18 * scale, 0.22 * scale);
    pad.position.set(side * 0.48 * scale, 1.38 * scale, 0);
    g.add(pad);
  }

  addEyePair(g, 1.78 * scale, 0.22 * scale, 0.1 * scale, 0.06 * scale, 0xff6622);

  const club = mesh(GEO.cylinder, 0x5a4030, { roughness: 0.95 });
  club.scale.set(0.1 * scale, 0.7 * scale, 0.1 * scale);
  club.position.set(0.55 * scale, 1.0 * scale, 0);
  club.rotation.z = -0.4;
  g.add(club);
  const clubHead = mesh(GEO.sphere, 0x4a4a52, { metalness: 0.2, roughness: 0.8 });
  clubHead.scale.setScalar(0.22 * scale);
  clubHead.position.set(0.78 * scale, 1.35 * scale, 0);
  g.add(clubHead);

  return g;
}

export function createMage(color = 0x7744cc, scale = 1) {
  const g = createHumanoid(color, scale, { accent: darker(color, 0.7) });

  const robe = mesh(GEO.cone, darker(color, 0.55), { roughness: 0.85 });
  robe.scale.set(0.55 * scale, 0.95 * scale, 0.55 * scale);
  robe.position.y = 0.7 * scale;
  robe.rotation.x = Math.PI;
  g.add(robe);

  const hood = mesh(GEO.cone, darker(color, 0.4));
  hood.scale.set(0.42 * scale, 0.55 * scale, 0.48 * scale);
  hood.position.y = 2.05 * scale;
  g.add(hood);

  const cowl = mesh(GEO.sphere, darker(color, 0.35), { transparent: true, opacity: 0.85 });
  cowl.scale.set(0.38 * scale, 0.28 * scale, 0.35 * scale);
  cowl.position.y = 1.78 * scale;
  g.add(cowl);

  addEyePair(g, 1.78 * scale, 0.2 * scale, 0.1 * scale, 0.055 * scale, 0xcc88ff);

  const staff = mesh(GEO.cylinder, 0x4a3a2a, { roughness: 0.9 });
  staff.scale.set(0.055 * scale, 1.05 * scale, 0.055 * scale);
  staff.position.set(0.5 * scale, 1.05 * scale, 0);
  g.add(staff);

  const orb = glowMesh(GEO.octa, 0xaa66ff, 0.85);
  orb.name = 'mageOrb';
  orb.scale.set(0.14 * scale, 0.18 * scale, 0.14 * scale);
  orb.position.set(0.5 * scale, 1.75 * scale, 0);
  g.add(orb);

  const ring = mesh(GEO.ring, 0xcc88ff, {
    transparent: true,
    opacity: 0.5,
    emissive: 0x8844cc,
    emissiveIntensity: 0.6,
    side: THREE.DoubleSide,
  });
  ring.scale.set(0.28 * scale, 0.28 * scale, 1);
  ring.position.set(0.5 * scale, 1.75 * scale, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);

  return g;
}

// ── Boss ───────────────────────────────────────────────────────────
export function createBoss(color, scale = 2, style = 'default') {
  const g = new THREE.Group();
  let core;
  let headRef = null;
  let limbs = { legL: null, legR: null, armL: null, armR: null };

  switch (style) {
    case 'treant':
    case 'forest': {
      core = mesh(GEO.cylinder, color, { roughness: 0.95 });
      core.scale.set(1.05 * scale, 2.1 * scale, 1.05 * scale);
      core.position.y = 1.35 * scale;
      g.add(core);

      const bark = mesh(GEO.box, darker(color, 0.65), { roughness: 1 });
      bark.scale.set(1.15 * scale, 0.9 * scale, 0.35 * scale);
      bark.position.set(0, 1.5 * scale, 0.45 * scale);
      g.add(bark);

      for (let i = 0; i < 6; i++) {
        const leaf = mesh(GEO.sphere, i % 2 ? 0x3a9a3a : 0x2a7a2a, { roughness: 0.8 });
        const a = (i / 6) * Math.PI * 2;
        leaf.scale.set(0.55 * scale, 0.4 * scale, 0.55 * scale);
        leaf.position.set(Math.cos(a) * 0.7 * scale, (2.4 + (i % 2) * 0.25) * scale, Math.sin(a) * 0.7 * scale);
        g.add(leaf);
      }

      const canopy = mesh(GEO.sphere, 0x2f8a3a, { roughness: 0.75 });
      canopy.scale.set(1.3 * scale, 0.9 * scale, 1.3 * scale);
      canopy.position.y = 2.7 * scale;
      g.add(canopy);
      headRef = canopy;

      addEyePair(g, 2.0 * scale, 0.7 * scale, 0.28 * scale, 0.12 * scale, 0xffee44);

      for (const side of [-1, 1]) {
        const branch = mesh(GEO.cylinder, darker(color, 0.7), { roughness: 0.95 });
        branch.name = side < 0 ? 'armL' : 'armR';
        branch.scale.set(0.18 * scale, 1.2 * scale, 0.18 * scale);
        branch.rotation.z = side * 0.9;
        branch.position.set(side * 1.1 * scale, 1.8 * scale, 0);
        g.add(branch);
        if (side < 0) limbs.armL = branch;
        else limbs.armR = branch;

        const twig = mesh(GEO.cone, 0x3a8a3a);
        twig.scale.set(0.25 * scale, 0.55 * scale, 0.25 * scale);
        twig.position.set(side * 1.7 * scale, 2.3 * scale, 0);
        g.add(twig);
      }

      limbs.legL = mesh(GEO.cylinder, darker(color, 0.55));
      limbs.legL.name = 'legL';
      limbs.legL.scale.set(0.35 * scale, 0.7 * scale, 0.35 * scale);
      limbs.legL.position.set(-0.45 * scale, 0.4 * scale, 0);
      g.add(limbs.legL);
      limbs.legR = limbs.legL.clone();
      limbs.legR.name = 'legR';
      limbs.legR.position.x = 0.45 * scale;
      g.add(limbs.legR);
      break;
    }

    case 'hydra': {
      core = mesh(GEO.sphere, color, { roughness: 0.7, emissive: color, emissiveIntensity: 0.12 });
      core.scale.set(1.3 * scale, 0.85 * scale, 1.3 * scale);
      core.position.y = 0.95 * scale;
      g.add(core);

      const spines = mesh(GEO.cone, darker(color, 0.55));
      spines.scale.set(0.5 * scale, 0.7 * scale, 0.5 * scale);
      spines.position.y = 1.5 * scale;
      g.add(spines);

      const heads = [];
      for (let i = 0; i < 3; i++) {
        const neck = mesh(GEO.cylinder, darker(color, 0.75), { roughness: 0.8 });
        neck.scale.set(0.22 * scale, 1.1 * scale, 0.22 * scale);
        const ox = (i - 1) * 0.65 * scale;
        neck.rotation.z = (i - 1) * -0.35;
        neck.position.set(ox * 0.5, 1.7 * scale, 0.2 * scale);
        g.add(neck);

        const hh = mesh(GEO.sphere, color, { roughness: 0.65 });
        hh.scale.set(0.35 * scale, 0.28 * scale, 0.42 * scale);
        hh.position.set(ox, 2.45 * scale, 0.45 * scale);
        g.add(hh);
        heads.push(hh);

        const fang = mesh(GEO.cone, 0xf0f0e8);
        fang.scale.set(0.06 * scale, 0.18 * scale, 0.06 * scale);
        fang.rotation.x = Math.PI / 2;
        fang.position.set(ox, 2.35 * scale, 0.75 * scale);
        g.add(fang);

        const eye = glowMesh(GEO.sphere, 0xffee44, 0.9);
        eye.scale.setScalar(0.08 * scale);
        eye.position.set(ox, 2.52 * scale, 0.7 * scale);
        g.add(eye);
      }
      headRef = heads[1];

      limbs = bossLimbs(g, color, scale, { legSpread: 0.7, armSpread: 1.2, armY: 1.1 });
      break;
    }

    case 'horror':
    case 'cave': {
      core = mesh(GEO.sphere, color, {
        roughness: 0.55,
        emissive: 0x220033,
        emissiveIntensity: 0.35,
      });
      core.scale.set(1.25 * scale, 1.1 * scale, 1.15 * scale);
      core.position.y = 1.35 * scale;
      g.add(core);

      for (let i = 0; i < 7; i++) {
        const eye = glowMesh(GEO.sphere, 0xff2244, 1.0);
        const a = (i / 7) * Math.PI * 2;
        eye.scale.setScalar((0.08 + (i % 3) * 0.03) * scale);
        eye.position.set(
          Math.cos(a) * 0.7 * scale,
          (1.2 + Math.sin(a * 2) * 0.35) * scale,
          0.55 * scale + Math.sin(a) * 0.25 * scale
        );
        g.add(eye);
      }

      for (let i = 0; i < 5; i++) {
        const tent = mesh(GEO.cylinder, darker(color, 0.6), {
          roughness: 0.7,
          emissive: 0x331144,
          emissiveIntensity: 0.2,
        });
        tent.name = i < 2 ? (i === 0 ? 'armL' : 'armR') : undefined;
        const a = ((i / 5) * Math.PI) - Math.PI / 2;
        tent.scale.set(0.14 * scale, 1.1 * scale, 0.14 * scale);
        tent.rotation.z = a * 0.7;
        tent.position.set(Math.sin(a) * 0.9 * scale, 0.9 * scale, Math.cos(a) * 0.4 * scale);
        g.add(tent);
        if (i === 0) limbs.armL = tent;
        if (i === 1) limbs.armR = tent;
      }

      limbs.legL = mesh(GEO.box, darker(color, 0.5));
      limbs.legL.name = 'legL';
      limbs.legL.scale.set(0.3 * scale, 0.55 * scale, 0.3 * scale);
      limbs.legL.position.set(-0.45 * scale, 0.35 * scale, 0);
      g.add(limbs.legL);
      limbs.legR = limbs.legL.clone();
      limbs.legR.name = 'legR';
      limbs.legR.position.x = 0.45 * scale;
      g.add(limbs.legR);
      headRef = core;
      break;
    }

    case 'pharaoh': {
      const body = createHumanoid(color, scale * 0.95, {
        accent: darker(color, 0.7),
        helmet: false,
      });
      g.add(body);
      core = body;
      limbs = body.userData.parts;

      const headdress = mesh(GEO.box, 0x2266aa, { metalness: 0.35, roughness: 0.45 });
      headdress.scale.set(0.7 * scale, 0.55 * scale, 0.55 * scale);
      headdress.position.y = 2.05 * scale;
      g.add(headdress);

      const uraeus = glowMesh(GEO.cone, 0xffcc44, 0.7);
      uraeus.scale.set(0.12 * scale, 0.35 * scale, 0.12 * scale);
      uraeus.position.y = 2.5 * scale;
      g.add(uraeus);

      const collar = mesh(GEO.cylinder, 0xccaa44, { metalness: 0.55, roughness: 0.4 });
      collar.scale.set(0.55 * scale, 0.12 * scale, 0.55 * scale);
      collar.position.y = 1.45 * scale;
      g.add(collar);

      const staff = mesh(GEO.cylinder, 0xccaa44, { metalness: 0.5, roughness: 0.4 });
      staff.scale.set(0.07 * scale, 1.3 * scale, 0.07 * scale);
      staff.position.set(0.7 * scale, 1.2 * scale, 0);
      g.add(staff);
      const ankh = glowMesh(GEO.octa, 0xffee88, 0.8);
      ankh.scale.set(0.18 * scale, 0.28 * scale, 0.1 * scale);
      ankh.position.set(0.7 * scale, 2.0 * scale, 0);
      g.add(ankh);

      addEyePair(g, 1.85 * scale, 0.25 * scale, 0.12 * scale, 0.07 * scale, 0x44ddff);
      headRef = headdress;
      break;
    }

    case 'golem':
    case 'stone':
    case 'colossus': {
      core = mesh(GEO.box, color, { roughness: 0.98, metalness: 0.05 });
      core.scale.set(1.5 * scale, 1.7 * scale, 1.1 * scale);
      core.position.y = 1.35 * scale;
      g.add(core);

      for (let i = 0; i < 4; i++) {
        const plate = mesh(GEO.box, darker(color, 0.7 + (i % 2) * 0.1), { roughness: 1 });
        plate.scale.set(0.55 * scale, 0.4 * scale, 0.25 * scale);
        plate.position.set(((i % 2) * 2 - 1) * 0.45 * scale, (1.0 + Math.floor(i / 2) * 0.55) * scale, 0.55 * scale);
        g.add(plate);
      }

      const crack = glowMesh(GEO.box, 0xffaa44, 0.75);
      crack.scale.set(0.12 * scale, 1.2 * scale, 0.08 * scale);
      crack.position.set(0.15 * scale, 1.4 * scale, 0.58 * scale);
      g.add(crack);

      const head = mesh(GEO.box, darker(color, 0.75), { roughness: 0.95 });
      head.scale.set(0.9 * scale, 0.75 * scale, 0.8 * scale);
      head.position.y = 2.5 * scale;
      g.add(head);
      headRef = head;

      addEyePair(g, 2.55 * scale, 0.4 * scale, 0.22 * scale, 0.1 * scale, 0xff8822);

      limbs = bossLimbs(g, color, scale, { legSpread: 0.6, armSpread: 1.15, armY: 1.5 });
      const fistL = mesh(GEO.box, darker(color, 0.55), { roughness: 0.95 });
      fistL.scale.set(0.45 * scale, 0.4 * scale, 0.45 * scale);
      fistL.position.set(-1.15 * scale, 0.85 * scale, 0);
      g.add(fistL);
      const fistR = fistL.clone();
      fistR.position.x = 1.15 * scale;
      g.add(fistR);
      break;
    }

    case 'frost':
    case 'ice': {
      core = mesh(GEO.cylinder, color, {
        metalness: 0.35,
        roughness: 0.25,
        emissive: 0x4488cc,
        emissiveIntensity: 0.25,
      });
      core.scale.set(1.05 * scale, 2.15 * scale, 1.05 * scale);
      core.position.y = 1.4 * scale;
      g.add(core);

      for (let i = 0; i < 8; i++) {
        const spike = glowMesh(GEO.cone, 0xaaddff, 0.45);
        const a = (i / 8) * Math.PI * 2;
        spike.scale.set(0.18 * scale, 0.85 * scale, 0.18 * scale);
        spike.rotation.z = Math.cos(a) * 0.7;
        spike.rotation.x = Math.sin(a) * 0.7;
        spike.position.set(Math.cos(a) * 0.75 * scale, (1.6 + (i % 3) * 0.25) * scale, Math.sin(a) * 0.75 * scale);
        g.add(spike);
      }

      const crown = glowMesh(GEO.cone, 0xddf6ff, 0.7);
      crown.scale.set(0.7 * scale, 0.9 * scale, 0.7 * scale);
      crown.position.y = 2.85 * scale;
      g.add(crown);
      headRef = crown;

      addEyePair(g, 2.2 * scale, 0.55 * scale, 0.25 * scale, 0.1 * scale, 0x88eeff);
      limbs = bossLimbs(g, 0x6a9abb, scale, { legSpread: 0.5, armSpread: 1.1, armY: 1.45 });
      break;
    }

    case 'crystal':
    case 'queen': {
      core = mesh(GEO.octa, color, {
        metalness: 0.4,
        roughness: 0.2,
        emissive: color,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.92,
      });
      core.scale.set(0.95 * scale, 1.6 * scale, 0.95 * scale);
      core.position.y = 1.55 * scale;
      g.add(core);

      for (let i = 0; i < 6; i++) {
        const shard = glowMesh(GEO.octa, i % 2 ? 0xaa88ff : 0x88ccff, 0.65);
        const a = (i / 6) * Math.PI * 2;
        shard.name = 'orbitShard';
        shard.scale.set(0.2 * scale, 0.45 * scale, 0.2 * scale);
        shard.position.set(Math.cos(a) * 1.3 * scale, (1.4 + Math.sin(a) * 0.3) * scale, Math.sin(a) * 1.3 * scale);
        g.add(shard);
      }

      const diadem = glowMesh(GEO.cone, 0xffffff, 0.5);
      diadem.material.color.setHex(0xeeaaff);
      diadem.scale.set(0.45 * scale, 0.55 * scale, 0.45 * scale);
      diadem.position.y = 2.7 * scale;
      g.add(diadem);
      headRef = diadem;

      addEyePair(g, 2.0 * scale, 0.35 * scale, 0.18 * scale, 0.09 * scale, 0xffffff);
      limbs = bossLimbs(g, darker(color, 0.7), scale * 0.85, {
        legSpread: 0.4,
        armSpread: 0.95,
        armY: 1.4,
      });
      break;
    }

    case 'magma':
    case 'fire': {
      core = mesh(GEO.sphere, color, {
        emissive: 0xff2200,
        emissiveIntensity: 0.7,
        roughness: 0.4,
        metalness: 0.15,
      });
      core.scale.set(1.2 * scale, 1.05 * scale, 1.2 * scale);
      core.position.y = 1.35 * scale;
      g.add(core);

      for (let i = 0; i < 6; i++) {
        const rock = mesh(GEO.box, 0x3a2a22, { roughness: 0.95 });
        const a = (i / 6) * Math.PI * 2;
        rock.scale.set(0.45 * scale, 0.35 * scale, 0.3 * scale);
        rock.position.set(Math.cos(a) * 0.85 * scale, (1.1 + (i % 2) * 0.4) * scale, Math.sin(a) * 0.85 * scale);
        g.add(rock);
      }

      for (let i = 0; i < 5; i++) {
        const horn = glowMesh(GEO.cone, 0xff6622, 0.7);
        const a = ((i / 5) * Math.PI) - Math.PI / 2;
        horn.scale.set(0.18 * scale, 0.85 * scale, 0.18 * scale);
        horn.rotation.z = a * 0.45;
        horn.position.set(Math.sin(a) * 0.55 * scale, 2.1 * scale, Math.cos(a) * 0.2 * scale);
        g.add(horn);
      }

      const mouth = glowMesh(GEO.box, 0xffaa00, 0.9);
      mouth.scale.set(0.45 * scale, 0.18 * scale, 0.2 * scale);
      mouth.position.set(0, 1.25 * scale, 0.7 * scale);
      g.add(mouth);
      headRef = core;

      addEyePair(g, 1.7 * scale, 0.65 * scale, 0.28 * scale, 0.11 * scale, 0xffff66);
      limbs = bossLimbs(g, 0x4a2a1a, scale, { legSpread: 0.55, armSpread: 1.15, armY: 1.4 });
      break;
    }

    case 'seraph':
    case 'sky': {
      const body = createHumanoid(color, scale * 0.9, {
        accent: 0xffe8aa,
        helmet: false,
      });
      g.add(body);
      core = body;
      limbs = body.userData.parts;

      for (const side of [-1, 1]) {
        const wing = mesh(GEO.cone, 0xfff6d0, {
          transparent: true,
          opacity: 0.85,
          emissive: 0xffeeaa,
          emissiveIntensity: 0.35,
          roughness: 0.4,
        });
        wing.scale.set(0.15 * scale, 1.6 * scale, 0.7 * scale);
        wing.rotation.z = side * 1.1;
        wing.rotation.y = side * 0.35;
        wing.position.set(side * 0.9 * scale, 1.8 * scale, -0.2 * scale);
        g.add(wing);
      }

      const halo = mesh(GEO.ring, 0xffe066, {
        transparent: true,
        opacity: 0.75,
        emissive: 0xffcc44,
        emissiveIntensity: 0.85,
        side: THREE.DoubleSide,
      });
      halo.name = 'halo';
      halo.rotation.x = -Math.PI / 2;
      halo.scale.set(0.55 * scale, 0.55 * scale, 1);
      halo.position.y = 2.45 * scale;
      g.add(halo);

      const spear = mesh(GEO.cylinder, 0xffe8aa, { metalness: 0.5, roughness: 0.35 });
      spear.scale.set(0.06 * scale, 1.5 * scale, 0.06 * scale);
      spear.position.set(0.65 * scale, 1.3 * scale, 0);
      g.add(spear);
      const tip = glowMesh(GEO.cone, 0xffffff, 0.7);
      tip.scale.set(0.12 * scale, 0.35 * scale, 0.12 * scale);
      tip.position.set(0.65 * scale, 2.2 * scale, 0);
      g.add(tip);

      addEyePair(g, 1.85 * scale, 0.22 * scale, 0.1 * scale, 0.06 * scale, 0x88ccff);
      headRef = halo;
      break;
    }

    case 'wraith':
    case 'shadow':
    case 'king': {
      core = mesh(GEO.octa, color, {
        transparent: true,
        opacity: 0.8,
        emissive: color,
        emissiveIntensity: 0.4,
        roughness: 0.3,
      });
      core.scale.set(0.95 * scale, 1.55 * scale, 0.95 * scale);
      core.position.y = 1.7 * scale;
      g.add(core);

      const cloak = mesh(GEO.cone, darker(color, 0.45), {
        transparent: true,
        opacity: 0.7,
        emissive: 0x220033,
        emissiveIntensity: 0.3,
      });
      cloak.scale.set(1.1 * scale, 1.8 * scale, 1.1 * scale);
      cloak.rotation.x = Math.PI;
      cloak.position.y = 1.1 * scale;
      g.add(cloak);

      if (style === 'king' || style === 'shadow') {
        const crown = glowMesh(GEO.cone, 0xaa44ff, 0.75);
        crown.scale.set(0.55 * scale, 0.45 * scale, 0.55 * scale);
        crown.position.y = 2.85 * scale;
        g.add(crown);
        for (let i = 0; i < 4; i++) {
          const spike = glowMesh(GEO.cone, 0xcc66ff, 0.6);
          const a = (i / 4) * Math.PI * 2;
          spike.scale.set(0.08 * scale, 0.4 * scale, 0.08 * scale);
          spike.position.set(Math.cos(a) * 0.35 * scale, 3.15 * scale, Math.sin(a) * 0.35 * scale);
          g.add(spike);
        }
        const blade = mesh(GEO.box, 0x8866aa, {
          metalness: 0.6,
          roughness: 0.25,
          emissive: 0x6622aa,
          emissiveIntensity: 0.45,
        });
        blade.scale.set(0.1 * scale, 1.4 * scale, 0.28 * scale);
        blade.position.set(0.95 * scale, 1.5 * scale, 0);
        g.add(blade);
      }

      addEyePair(g, 2.05 * scale, 0.3 * scale, 0.18 * scale, 0.1 * scale, 0xaa66ff);
      headRef = core;

      limbs.armL = mesh(GEO.box, darker(color, 0.6), { transparent: true, opacity: 0.75 });
      limbs.armL.name = 'armL';
      limbs.armL.scale.set(0.22 * scale, 1.0 * scale, 0.22 * scale);
      limbs.armL.position.set(-0.85 * scale, 1.5 * scale, 0);
      g.add(limbs.armL);
      limbs.armR = limbs.armL.clone();
      limbs.armR.name = 'armR';
      limbs.armR.position.x = 0.85 * scale;
      g.add(limbs.armR);

      // Floating — tiny stub legs for animation hooks
      limbs.legL = mesh(GEO.box, darker(color, 0.5), { transparent: true, opacity: 0.4 });
      limbs.legL.name = 'legL';
      limbs.legL.scale.set(0.2 * scale, 0.4 * scale, 0.2 * scale);
      limbs.legL.position.set(-0.3 * scale, 0.45 * scale, 0);
      g.add(limbs.legL);
      limbs.legR = limbs.legL.clone();
      limbs.legR.name = 'legR';
      limbs.legR.position.x = 0.3 * scale;
      g.add(limbs.legR);
      g.userData.floatBob = true;
      break;
    }

    default: {
      core = createOrc(color, scale * 0.95);
      g.add(core);
      limbs = core.userData.parts || limbs;
      headRef = core;
      break;
    }
  }

  bossAura(g, color, scale, style === 'hydra' ? 2.8 : 2.45);

  g.userData.parts = {
    body: core,
    head: headRef || core,
    torso: core,
    legL: limbs.legL,
    legR: limbs.legR,
    armL: limbs.armL,
    armR: limbs.armR,
  };
  g.userData.isBoss = true;
  g.add(createContactShadow(1.35 * scale));
  return addShadows(g);
}

// ── Soldiers ─────────────────────────────────────────────────────────
export function createSoldierMesh(type, color, scale = 1) {
  switch (type) {
    case 'archer':
      const archer = createHumanoid(color, scale, { accent: darker(color, 0.6) });
      const bowMesh = mesh(GEO.box, 0x5a4a3a);
      bowMesh.scale.set(0.05 * scale, 0.5 * scale, 0.3 * scale);
      bowMesh.position.set(-0.5 * scale, 1.1 * scale, 0.2 * scale);
      archer.add(bowMesh);
      return archer;
    case 'knight':
      return createHumanoid(color, scale, { accent: 0x666688, helmet: true, helmetColor: 0x8888aa });
    case 'wizard':
      return createMage(color, scale);
    case 'priest':
      const priest = createHumanoid(color, scale, { accent: 0xddcc88 });
      const halo = mesh(GEO.ring, 0xffeeaa, {
        transparent: true,
        opacity: 0.6,
        emissive: 0xffcc44,
        emissiveIntensity: 0.4,
        side: THREE.DoubleSide,
      });
      halo.rotation.x = -Math.PI / 2;
      halo.scale.set(0.5 * scale, 0.5 * scale, 1);
      halo.position.y = 2.2 * scale;
      priest.add(halo);
      return priest;
    case 'giant':
      const giant = createHumanoid(color, scale, { accent: darker(color, 0.7) });
      const block = mesh(GEO.box, darker(color, 0.55), { roughness: 0.95 });
      block.scale.set(1.0 * scale, 0.8 * scale, 0.8 * scale);
      block.position.set(0.7 * scale, 1.0 * scale, 0);
      giant.add(block);
      return giant;
    default:
      return createHumanoid(color, scale, { accent: darker(color, 0.55), helmet: false });
  }
}

// ── Monster mesh router ──────────────────────────────────────────────
const BOSS_STYLES = {
  forest_guardian: 'forest',
  cave_horror: 'horror',
  swamp_hydra: 'hydra',
  desert_pharaoh: 'pharaoh',
  ruin_colossus: 'colossus',
  frost_titan: 'frost',
  crystal_queen: 'crystal',
  magma_lord: 'magma',
  sky_seraph: 'seraph',
  dark_king: 'king',
  thorn_matriarch: 'treant',
  spider_queen: 'horror',
  coral_leviathan: 'hydra',
  sandworm_emperor: 'default',
  jungle_idol: 'golem',
  bone_lich: 'wraith',
  thunder_drake: 'seraph',
  clockwork_tyrant: 'colossus',
  plague_doctor: 'wraith',
  iron_warden: 'golem',
  moon_siren: 'crystal',
  fairy_monarch: 'seraph',
  mirror_doppel: 'crystal',
  blood_cardinal: 'king',
  night_reaper: 'shadow',
  void_herald: 'wraith',
  demon_overlord: 'magma',
  astral_colossus: 'colossus',
  abyss_sovereign: 'king',
  mini_treant: 'treant',
  mini_golem: 'golem',
  mini_wraith: 'wraith',
};

export function createMonsterMesh(type, def) {
  const color = def.color ?? 0x888888;
  const scale = def.scale ?? 1;

  switch (type) {
    case 'slime':
      return createSlime(color, scale);
    case 'wolf':
      return createWolf(color, scale);
    case 'skeleton':
      return createSkeleton(color, scale);
    case 'goblin':
      return createGoblin(color, scale);
    case 'orc':
      return createOrc(color, scale);
    case 'mage':
      return createMage(color, scale);
    case 'elite_slime': {
      const elite = createSlime(color, scale);
      const crown = glowMesh(GEO.cone, 0xffcc44, 0.55);
      crown.scale.set(0.22 * scale, 0.32 * scale, 0.22 * scale);
      crown.position.y = 1.05 * scale;
      elite.add(crown);
      const ring = mesh(GEO.ring, 0xffee88, {
        transparent: true,
        opacity: 0.45,
        emissive: 0xffaa00,
        emissiveIntensity: 0.5,
        side: THREE.DoubleSide,
      });
      ring.rotation.x = -Math.PI / 2;
      ring.scale.set(0.9 * scale, 0.9 * scale, 1);
      ring.position.y = 0.08;
      elite.add(ring);
      return elite;
    }
    case 'elite_orc': {
      const eliteOrc = createOrc(color, scale);
      const axe = mesh(GEO.box, 0xa0a8b8, { metalness: 0.55, roughness: 0.35 });
      axe.scale.set(0.12 * scale, 0.75 * scale, 0.45 * scale);
      axe.position.set(0.7 * scale, 1.25 * scale, 0);
      eliteOrc.add(axe);
      const hornL = glowMesh(GEO.cone, 0xff6644, 0.4);
      hornL.scale.set(0.08 * scale, 0.28 * scale, 0.08 * scale);
      hornL.position.set(-0.18 * scale, 2.15 * scale, 0);
      eliteOrc.add(hornL);
      const hornR = hornL.clone();
      hornR.position.x = 0.18 * scale;
      eliteOrc.add(hornR);
      return eliteOrc;
    }
    default:
      if (BOSS_STYLES[type] || def.patterns || def.miniBoss) {
        const style = BOSS_STYLES[type] ?? 'default';
        const boss = createBoss(color, scale, style);
        decorateBossUnique(boss, type, color, scale);
        return boss;
      }
      return createGoblin(color, scale);
  }
}

// ── Environment ──────────────────────────────────────────────────────
export function createTree(pine = false) {
  const g = new THREE.Group();
  const trunkColor = 0x6b4a32;
  const leafColor = pine ? 0x2f7a45 : 0x3f9a4e;
  const leafHi = pine ? 0x3a9a55 : 0x55b866;

  const trunk = mesh(GEO.cylinder, trunkColor, { roughness: 0.95 });
  trunk.scale.set(0.28, 1.35, 0.28);
  trunk.position.y = 0.65;
  g.add(trunk);

  if (pine) {
    for (let i = 0; i < 4; i++) {
      const layer = mesh(GEO.cone, i % 2 ? leafHi : leafColor, { roughness: 0.78 });
      const s = 1.35 - i * 0.22;
      layer.scale.set(s, 0.95, s);
      layer.position.y = 1.05 + i * 0.7;
      layer.name = 'foliage';
      g.add(layer);
    }
  } else {
    const canopy = mesh(GEO.sphere, leafColor, { roughness: 0.75 });
    canopy.scale.set(1.55, 1.15, 1.55);
    canopy.position.y = 1.85;
    canopy.name = 'foliage';
    g.add(canopy);
    const canopy2 = mesh(GEO.sphere, leafHi, { roughness: 0.72 });
    canopy2.scale.set(1.15, 0.95, 1.15);
    canopy2.position.set(0.35, 2.15, 0.15);
    canopy2.name = 'foliage';
    g.add(canopy2);
    const canopy3 = mesh(GEO.sphere, darker(leafColor, 0.9), { roughness: 0.8 });
    canopy3.scale.set(0.9, 0.75, 0.9);
    canopy3.position.set(-0.4, 1.7, -0.2);
    canopy3.name = 'foliage';
    g.add(canopy3);
  }

  // Soft contact blob under tree
  const shadow = createContactShadow(1.1);
  g.add(shadow);

  g.userData.envType = 'tree';
  g.userData.isTree = true;
  return addShadows(g);
}

export function createRock() {
  const g = new THREE.Group();
  const baseColor = 0x7a7a84;
  const rock = mesh(GEO.octa, baseColor, { roughness: 0.95 });
  rock.scale.set(0.85 + Math.random() * 0.5, 0.55 + Math.random() * 0.35, 0.85 + Math.random() * 0.5);
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  rock.position.y = 0.35;
  g.add(rock);
  const pebble = mesh(GEO.sphere, darker(baseColor, 0.85), { roughness: 0.95 });
  pebble.scale.setScalar(0.25 + Math.random() * 0.18);
  pebble.position.set(0.45, 0.12, 0.25);
  g.add(pebble);
  g.add(createContactShadow(0.7));
  g.userData.envType = 'rock';
  return addShadows(g);
}

export function createGrassBlade() {
  const g = new THREE.Group();
  const greens = [0x4aaa48, 0x3d9a40, 0x58b850];
  const c = greens[Math.floor(Math.random() * greens.length)];
  const blade = mesh(GEO.box, c, { roughness: 0.7 });
  blade.scale.set(0.05, 0.4 + Math.random() * 0.25, 0.02);
  blade.position.y = 0.2;
  blade.castShadow = false;
  g.add(blade);
  const blade2 = mesh(GEO.box, darker(c, 0.85), { roughness: 0.7 });
  blade2.scale.set(0.04, 0.32, 0.02);
  blade2.position.set(0.06, 0.16, 0.02);
  blade2.rotation.z = 0.25;
  blade2.castShadow = false;
  g.add(blade2);
  g.userData.envType = 'grass';
  g.userData.isGrass = true;
  return g;
}

export function createBush() {
  const g = new THREE.Group();
  const c = 0x3a8a45;
  for (let i = 0; i < 3; i++) {
    const ball = mesh(GEO.sphere, i === 1 ? darker(c, 0.85) : c, { roughness: 0.8 });
    ball.scale.setScalar(0.45 + Math.random() * 0.2);
    ball.position.set((i - 1) * 0.35, 0.35, (Math.random() - 0.5) * 0.3);
    ball.name = 'foliage';
    g.add(ball);
  }
  g.add(createContactShadow(0.6));
  g.userData.envType = 'bush';
  return addShadows(g);
}

export function createFlower() {
  const g = new THREE.Group();
  const stem = mesh(GEO.box, 0x3a8a40);
  stem.scale.set(0.04, 0.35, 0.04);
  stem.position.y = 0.18;
  stem.castShadow = false;
  g.add(stem);
  const petals = [0xff6688, 0xffcc44, 0xaa66ff, 0x66ccff];
  const pc = petals[Math.floor(Math.random() * petals.length)];
  const head = mesh(GEO.sphere, pc, { emissive: pc, emissiveIntensity: 0.15 });
  head.scale.setScalar(0.12);
  head.position.y = 0.4;
  head.castShadow = false;
  g.add(head);
  g.userData.envType = 'flower';
  return g;
}

export function createContactShadow(radius = 0.55) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 16),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  m.receiveShadow = false;
  m.castShadow = false;
  m.name = 'contactShadow';
  return m;
}

export function createCrystal() {
  const g = new THREE.Group();
  const colors = [0x66ccff, 0xaa66ff, 0x44ffaa];
  const c = colors[Math.floor(Math.random() * colors.length)];
  const crystal = mesh(GEO.octa, c, {
    emissive: c,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.35,
  });
  crystal.scale.set(0.28, 0.7 + Math.random() * 0.35, 0.28);
  crystal.position.y = 0.4;
  g.add(crystal);
  const crystal2 = mesh(GEO.octa, darker(c, 0.7), {
    emissive: c,
    emissiveIntensity: 0.25,
  });
  crystal2.scale.set(0.15, 0.45, 0.15);
  crystal2.position.set(0.25, 0.3, 0.1);
  crystal2.rotation.z = 0.3;
  g.add(crystal2);
  const base = mesh(GEO.cylinder, 0x5a5a68, { roughness: 0.9 });
  base.scale.set(0.35, 0.12, 0.35);
  base.position.y = 0.06;
  g.add(base);
  g.add(createContactShadow(0.5));
  g.userData.envType = 'crystal';
  return addShadows(g);
}

export function createCactus() {
  const g = new THREE.Group();
  const c = 0x3f9a4c;
  const main = mesh(GEO.cylinder, c, { roughness: 0.85 });
  main.scale.set(0.32, 1.15, 0.32);
  main.position.y = 0.55;
  g.add(main);
  const armL = mesh(GEO.cylinder, c, { roughness: 0.85 });
  armL.scale.set(0.2, 0.55, 0.2);
  armL.rotation.z = Math.PI / 2.4;
  armL.position.set(-0.4, 0.75, 0);
  g.add(armL);
  const armR = mesh(GEO.cylinder, c, { roughness: 0.85 });
  armR.scale.set(0.18, 0.45, 0.18);
  armR.rotation.z = -Math.PI / 2.6;
  armR.position.set(0.38, 0.55, 0);
  g.add(armR);
  g.add(createContactShadow(0.45));
  g.userData.envType = 'cactus';
  return addShadows(g);
}

// ── World objects ────────────────────────────────────────────────────
export function createAltar(tier = 0) {
  const g = new THREE.Group();
  const tierColors = [0x6a5a4a, 0x7a6a5a, 0x8a7a6a, 0x9a8a7a, 0xaa9a8a, 0xbbab9b, 0xccbcac];
  const gemColors = [0x44ccff, 0x66ff88, 0xffaa44, 0xaa66ff, 0xff6688, 0xffee44, 0xffffff];
  const baseColor = tierColors[tier % tierColors.length];
  const gemColor = gemColors[tier % gemColors.length];

  const base = mesh(GEO.box, baseColor, { roughness: 0.9 });
  base.scale.set(2.2, 0.4, 2.2);
  base.position.y = 0.2;
  g.add(base);

  const pillar = mesh(GEO.cylinder, darker(baseColor, 0.85));
  pillar.scale.set(0.5, 0.8, 0.5);
  pillar.position.y = 0.8;
  g.add(pillar);

  const top = mesh(GEO.box, darker(baseColor, 0.75));
  top.scale.set(1.4, 0.15, 1.4);
  top.position.y = 1.25;
  g.add(top);

  const gem = mesh(GEO.octa, gemColor, {
    emissive: gemColor,
    emissiveIntensity: 0.85,
    metalness: 0.35,
    roughness: 0.25,
  });
  gem.name = 'gem';
  gem.scale.setScalar(0.3);
  gem.position.y = 1.55;
  g.add(gem);

  const ring = mesh(GEO.ring, gemColor, {
    transparent: true,
    opacity: 0.55,
    emissive: gemColor,
    emissiveIntensity: 0.5,
    side: THREE.DoubleSide,
  });
  ring.name = 'ring';
  ring.rotation.x = -Math.PI / 2;
  ring.scale.set(1.7, 1.7, 1);
  ring.position.y = 0.06;
  ring.castShadow = false;
  g.add(ring);

  g.add(createContactShadow(1.3));
  g.userData.isAltar = true;
  return addShadows(g);
}

export function createCoin() {
  const g = new THREE.Group();
  const coin = mesh(GEO.cylinder, 0xffcc44, { metalness: 0.6, roughness: 0.35 });
  coin.scale.set(0.35, 0.06, 0.35);
  coin.rotation.x = Math.PI / 2;
  g.add(coin);
  const shine = mesh(GEO.ring, 0xffee88, {
    transparent: true,
    opacity: 0.5,
    emissive: 0xffcc00,
    emissiveIntensity: 0.3,
    side: THREE.DoubleSide,
  });
  shine.scale.set(0.3, 0.3, 1);
  shine.rotation.x = Math.PI / 2;
  g.add(shine);
  return g;
}

export function createChest() {
  const g = new THREE.Group();
  const wood = 0x6a4a2a;
  const metal = 0x888899;

  const body = mesh(GEO.box, wood);
  body.scale.set(0.9, 0.55, 0.65);
  body.position.y = 0.35;
  g.add(body);

  const lid = mesh(GEO.box, darker(wood, 0.85));
  lid.name = 'lid';
  lid.scale.set(0.92, 0.25, 0.68);
  lid.position.set(0, 0.72, 0.05);
  g.add(lid);

  const band = mesh(GEO.box, metal, { metalness: 0.5 });
  band.scale.set(0.95, 0.08, 0.7);
  band.position.y = 0.55;
  g.add(band);

  const lock = mesh(GEO.box, metal, { metalness: 0.6 });
  lock.scale.set(0.12, 0.15, 0.08);
  lock.position.set(0, 0.55, 0.38);
  g.add(lock);

  return g;
}

export function createProjectile(color = 0xffffff, size = 0.2) {
  const g = new THREE.Group();
  const core = mesh(GEO.sphere, color, {
    emissive: color,
    emissiveIntensity: 0.5,
    metalness: 0.1,
  });
  core.scale.setScalar(size);
  g.add(core);
  const trail = mesh(GEO.cone, color, { transparent: true, opacity: 0.5 });
  trail.scale.set(size * 1.5, size * 3, size * 1.5);
  trail.rotation.x = Math.PI;
  trail.position.z = -size * 2;
  g.add(trail);
  return g;
}

export function createWarningCircle(radius = 2) {
  const meshObj = new THREE.Mesh(
    GEO.circle,
    new THREE.MeshBasicMaterial({
      color: 0xff4422,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  meshObj.rotation.x = -Math.PI / 2;
  meshObj.scale.set(radius, radius, 1);
  meshObj.position.y = 0.08;
  return meshObj;
}

export function createHealthBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(
    GEO.box,
    new THREE.MeshBasicMaterial({ color: 0x222228, transparent: true, opacity: 0.8 })
  );
  bg.scale.set(1.2, 0.14, 0.01);
  g.add(bg);

  const fill = new THREE.Mesh(
    GEO.box,
    new THREE.MeshBasicMaterial({ color: 0x44cc55 })
  );
  fill.scale.set(1.16, 0.1, 0.01);
  fill.position.x = 0;
  g.add(fill);

  g.userData.fill = fill;
  return g;
}

// ── Animation ────────────────────────────────────────────────────────
export function animateCharacter(mesh, time, moving, attacking) {
  if (!mesh) return;

  const parts = mesh.userData.parts;
  const legL = parts?.legL ?? mesh.getObjectByName('legL');
  const legR = parts?.legR ?? mesh.getObjectByName('legR');
  const armL = parts?.armL ?? mesh.getObjectByName('armL');
  const armR = parts?.armR ?? mesh.getObjectByName('armR');

  if (mesh.userData.isSlime && parts?.body) {
    const squash = 1 + Math.sin(time * (moving ? 10 : 3)) * (moving ? 0.12 : 0.05);
    const stretch = 1 / Math.sqrt(squash);
    const s = parts.body.scale;
    if (!parts.body.userData.baseScale) {
      parts.body.userData.baseScale = s.clone();
    }
    const b = parts.body.userData.baseScale;
    parts.body.scale.set(b.x * stretch, b.y * squash, b.z * stretch);
    return;
  }

  const walkSpeed = moving ? 10 : 2;
  const walkAmp = moving ? 0.45 : 0.05;
  const swing = Math.sin(time * walkSpeed) * walkAmp;

  if (legL) legL.rotation.x = swing;
  if (legR) legR.rotation.x = -swing;
  if (armL) armL.rotation.x = attacking ? -1.2 : -swing * 0.6;
  if (armR) armR.rotation.x = attacking ? -1.4 : swing * 0.6;

  if (attacking && parts?.torso?.rotation) {
    parts.torso.rotation.x = -0.15;
  } else if (parts?.torso?.rotation) {
    parts.torso.rotation.x = 0;
  }

  const aura = mesh.getObjectByName('aura');
  if (aura) aura.rotation.z = time * 0.6;
  const auraInner = mesh.getObjectByName('auraInner');
  if (auraInner) auraInner.rotation.z = -time * 0.9;

  const halo = mesh.getObjectByName('halo');
  if (halo) halo.rotation.z = time * 0.8;

  if (mesh.userData.floatBob) {
    if (mesh.userData.baseY === undefined) mesh.userData.baseY = mesh.position.y || 0;
    mesh.position.y = mesh.userData.baseY + Math.sin(time * 2.2) * 0.18;
  }

  mesh.traverse((c) => {
    if (c.name === 'orbitShard') {
      c.rotation.y = time * 1.4;
      c.rotation.z = Math.sin(time + c.position.x) * 0.3;
    }
    if (c.name === 'mageOrb') {
      if (!c.userData.baseY) c.userData.baseY = c.position.y;
      c.rotation.y = time * 2;
      c.position.y = c.userData.baseY + Math.sin(time * 4) * 0.08;
    }
  });
}

export function animateEnvironment(obj, time) {
  if (!obj) return;
  const type = obj.userData?.envType;

  if (obj.userData?.isTree || type === 'tree') {
    obj.rotation.z = Math.sin(time * 0.7 + obj.position.x) * 0.035;
    obj.traverse((c) => {
      if (c.name === 'foliage') c.rotation.y = Math.sin(time * 0.55 + obj.position.z) * 0.06;
    });
    return;
  }

  switch (type) {
    case 'grass':
      obj.rotation.z = Math.sin(time * 3.2 + obj.position.x * 2) * 0.22;
      break;
    case 'bush':
      obj.rotation.z = Math.sin(time * 1.2 + obj.position.x) * 0.04;
      break;
    case 'flower':
      obj.rotation.z = Math.sin(time * 2.5 + obj.position.z) * 0.12;
      break;
    case 'crystal': {
      const crystal = obj.children[0];
      if (crystal) {
        crystal.position.y = 0.4 + Math.sin(time * 2) * 0.06;
        crystal.rotation.y = time * 0.6;
      }
      break;
    }
    case 'cactus':
      break;
    default:
      break;
  }
}
