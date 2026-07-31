/** Ally soldier types and altar summon packages — cheaper for fun pacing */
export const SOLDIERS = {
  swordsman: {
    id: 'swordsman', name: 'Swordsman', icon: '⚔️',
    hp: 110, damage: 16, speed: 4.2, color: 0x4a8acc, scale: 1.0,
    attackRange: 1.6, attackCooldown: 0.85, duration: 60, attackType: 'melee',
  },
  archer: {
    id: 'archer', name: 'Archer', icon: '🏹',
    hp: 70, damage: 14, speed: 3.9, color: 0x55aa55, scale: 0.95,
    attackRange: 9.0, attackCooldown: 1.0, duration: 55, attackType: 'ranged',
  },
  knight: {
    id: 'knight', name: 'Knight', icon: '🛡️',
    hp: 220, damage: 20, speed: 3.3, color: 0x8888aa, scale: 1.15,
    attackRange: 1.8, attackCooldown: 1.1, duration: 65, attackType: 'melee',
  },
  wizard: {
    id: 'wizard', name: 'Wizard', icon: '🔮',
    hp: 75, damage: 26, speed: 3.1, color: 0x8844cc, scale: 1.0,
    attackRange: 10.0, attackCooldown: 1.3, duration: 55, attackType: 'magic',
  },
  priest: {
    id: 'priest', name: 'Priest', icon: '✨',
    hp: 90, damage: 8, speed: 3.5, color: 0xeedd88, scale: 1.0,
    attackRange: 5.0, attackCooldown: 1.8, duration: 60, attackType: 'heal', healAmount: 30,
  },
  giant: {
    id: 'giant', name: 'Giant Golem', icon: '🗿',
    hp: 550, damage: 40, speed: 2.3, color: 0x6a6a70, scale: 1.6,
    attackRange: 2.4, attackCooldown: 1.6, duration: 75, attackType: 'smash',
  },
};

export const ALTAR_PACKAGES = [
  { label: '2 Swordsmen', cost: 35, soldiers: [{ type: 'swordsman', count: 2 }] },
  { label: '3 Archers', cost: 90, soldiers: [{ type: 'archer', count: 3 }] },
  { label: '2 Knights', cost: 180, soldiers: [{ type: 'knight', count: 2 }] },
  { label: '2 Priests', cost: 220, soldiers: [{ type: 'priest', count: 2 }] },
  { label: 'Mixed Squad', cost: 280, soldiers: [
    { type: 'swordsman', count: 2 }, { type: 'archer', count: 1 },
  ]},
  { label: '2 Wizards', cost: 400, soldiers: [{ type: 'wizard', count: 2 }] },
  { label: '1 Giant Golem', cost: 800, soldiers: [{ type: 'giant', count: 1 }] },
];

/** Extra cheap packs reserved for boss-arena altars */
export const BOSS_ALTAR_PACKAGES = [
  { label: 'Emergency Swordsmen', cost: 40, soldiers: [{ type: 'swordsman', count: 3 }] },
  { label: 'Boss Archers', cost: 80, soldiers: [{ type: 'archer', count: 3 }] },
  { label: 'Boss Knights', cost: 150, soldiers: [{ type: 'knight', count: 2 }] },
  { label: 'Raid Squad', cost: 200, soldiers: [
    { type: 'swordsman', count: 2 }, { type: 'priest', count: 1 }, { type: 'archer', count: 1 },
  ]},
];
