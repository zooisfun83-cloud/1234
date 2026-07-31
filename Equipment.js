/** Equipment rarities, item generation, and base item templates */

export const RARITY = {
  common: { id: 'common', name: 'Common', color: '#9ca3af', weight: 50 },
  rare: { id: 'rare', name: 'Rare', color: '#3b82f6', weight: 28 },
  epic: { id: 'epic', name: 'Epic', color: '#a855f7', weight: 14 },
  legendary: { id: 'legendary', name: 'Legendary', color: '#f59e0b', weight: 6 },
  mythic: { id: 'mythic', name: 'Mythic', color: '#ef4444', weight: 2 },
};

export const SLOT_TYPES = ['helmet', 'armor', 'boots', 'weapon', 'ring', 'necklace'];

const RARITY_MULT = {
  common: 1,
  rare: 1.4,
  epic: 1.9,
  legendary: 2.6,
  mythic: 3.5,
};

let _itemId = 1;

export function createItem(base, rarity = 'common') {
  const mult = RARITY_MULT[rarity] || 1;
  const stats = {};
  for (const [k, v] of Object.entries(base.stats || {})) {
    stats[k] = typeof v === 'number' ? Math.round(v * mult * 10) / 10 : v;
  }
  return {
    id: `item_${_itemId++}`,
    name: `${RARITY[rarity]?.name || 'Common'} ${base.name}`,
    icon: base.icon,
    slot: base.slot,
    rarity,
    stats,
    weaponId: base.weaponId || null,
  };
}

function rollRarity(luck = 0) {
  const entries = Object.entries(RARITY);
  let total = 0;
  const weights = entries.map(([id, r]) => {
    let w = r.weight;
    if (id !== 'common') w += luck * 100;
    if (id === 'mythic') w += luck * 50;
    total += w;
    return { id, w };
  });
  let roll = Math.random() * total;
  for (const { id, w } of weights) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return 'common';
}

export function rollItem(luck = 0) {
  const bases = Object.values(BASE_ITEMS);
  const base = bases[Math.floor(Math.random() * bases.length)];
  const rarity = rollRarity(luck);
  return createItem(base, rarity);
}

export function starterEquipment() {
  return {
    helmet: createItem(BASE_ITEMS.iron_helm, 'common'),
    armor: createItem(BASE_ITEMS.leather_armor, 'common'),
    boots: createItem(BASE_ITEMS.travel_boots, 'common'),
    weapon: createItem(BASE_ITEMS.training_sword, 'common'),
    ring: null,
    necklace: null,
  };
}

export const BASE_ITEMS = {
  iron_helm: {
    name: 'Iron Helm',
    icon: '⛑️',
    slot: 'helmet',
    stats: { maxHp: 10, armor: 3 },
  },
  steel_helm: {
    name: 'Steel Helm',
    icon: '🪖',
    slot: 'helmet',
    stats: { maxHp: 18, armor: 6 },
  },
  crown: {
    name: 'Crown',
    icon: '👑',
    slot: 'helmet',
    stats: { maxHp: 8, luck: 0.03, critChance: 0.04 },
  },
  leather_armor: {
    name: 'Leather Armor',
    icon: '🦺',
    slot: 'armor',
    stats: { maxHp: 20, armor: 5 },
  },
  plate_armor: {
    name: 'Plate Armor',
    icon: '🛡️',
    slot: 'armor',
    stats: { maxHp: 35, armor: 12, moveSpeed: -0.05 },
  },
  mage_robe: {
    name: 'Mage Robe',
    icon: '🧥',
    slot: 'armor',
    stats: { maxHp: 12, critChance: 0.06 },
  },
  travel_boots: {
    name: 'Travel Boots',
    icon: '👢',
    slot: 'boots',
    stats: { moveSpeed: 0.08 },
  },
  swift_boots: {
    name: 'Swift Boots',
    icon: '👟',
    slot: 'boots',
    stats: { moveSpeed: 0.14, dodge: 0.04 },
  },
  iron_boots: {
    name: 'Iron Boots',
    icon: '🥾',
    slot: 'boots',
    stats: { armor: 4, maxHp: 8 },
  },
  training_sword: {
    name: 'Training Sword',
    icon: '⚔️',
    slot: 'weapon',
    weaponId: 'sword',
    stats: { damage: 5 },
  },
  battle_axe: {
    name: 'Battle Axe',
    icon: '🪓',
    slot: 'weapon',
    weaponId: 'axe',
    stats: { damage: 8 },
  },
  longbow: {
    name: 'Longbow',
    icon: '🏹',
    slot: 'weapon',
    weaponId: 'bow',
    stats: { damage: 6, critChance: 0.05 },
  },
  arcane_staff: {
    name: 'Arcane Staff',
    icon: '🔮',
    slot: 'weapon',
    weaponId: 'staff',
    stats: { damage: 4, critChance: 0.08 },
  },
  war_hammer: {
    name: 'War Hammer',
    icon: '🔨',
    slot: 'weapon',
    weaponId: 'hammer',
    stats: { damage: 10 },
  },
  spear: {
    name: 'Iron Spear',
    icon: '🗡️',
    slot: 'weapon',
    weaponId: 'spear',
    stats: { damage: 6, moveSpeed: 0.04 },
  },
  copper_ring: {
    name: 'Copper Ring',
    icon: '💍',
    slot: 'ring',
    stats: { critChance: 0.04, damage: 3 },
  },
  gold_ring: {
    name: 'Gold Ring',
    icon: '💫',
    slot: 'ring',
    stats: { coinMult: 0.1, luck: 0.02 },
  },
  ruby_ring: {
    name: 'Ruby Ring',
    icon: '❤️‍🔥',
    slot: 'ring',
    stats: { critDamage: 0.15, damage: 5 },
  },
  silver_necklace: {
    name: 'Silver Necklace',
    icon: '📿',
    slot: 'necklace',
    stats: { maxHp: 15, lifeSteal: 0.03 },
  },
  jade_necklace: {
    name: 'Jade Necklace',
    icon: '🟢',
    slot: 'necklace',
    stats: { armor: 5, maxHp: 10 },
  },
  amulet: {
    name: 'Amulet of Fortune',
    icon: '🔯',
    slot: 'necklace',
    stats: { luck: 0.05, coinMult: 0.08 },
  },
};
